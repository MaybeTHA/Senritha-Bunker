// Hose physics: a light Verlet chain that pays out from its station, sags gently, glides along the
// floor, drapes over edges, catches on obstacles and pulls tight at full length.
// Drawn as a smooth tube rebuilt in place every frame.
import * as THREE from 'three';

// light hose: falls and settles gently, slides along the floor instead of sticking
const G = -9.81 * 0.55, H = 1 / 60;
const DOWN = new THREE.Vector3(0, -1, 0);
const _o = new THREE.Vector3(), _d = new THREE.Vector3(), _n = new THREE.Vector3();

export class Rope {
	// camera for the on-screen minimum thickness: pos, and k = metres per pixel at 1 m distance
	static view = { pos: new THREE.Vector3(), k: 0 };
	// len: full hose length (m); seg: rest length of one link; radius: hose radius; cast(origin, dir, far) -> hit
	constructor({ len, seg = 0.32, radius = 0.014, material, cast, sides = 7, sub = 3 }) {
		this.len = len; this.seg = seg; this.r = radius; this.cast = cast;
		this.max = Math.ceil(len / seg) + 1;
		const N = this.max;
		this.p = new Float32Array(N * 3); this.q = new Float32Array(N * 3); // position, previous position
		this.gy = new Float32Array(N).fill(-1e9); this.gq = new Float32Array(N * 3).fill(1e9); // cached ground height, where it was sampled
		this.onG = new Uint8Array(N);
		this.n = 2; this.s0 = 0.05; // nodes in use, rest length of the first link (the part leaving the station)
		this.free = false; this.acc = 0; this.taut = false; this.stretch = 0; this.pull = new THREE.Vector3(); this.sleep = 0;
		this.a = new THREE.Vector3(); this.b = new THREE.Vector3(); this._lastB = new THREE.Vector3(1e9, 0, 0);
		// tube mesh
		this.sides = sides; this.sub = sub;
		const rings = (N - 1) * sub + 1; this.rings = rings;
		const pos = new Float32Array(rings * sides * 3), nrm = new Float32Array(rings * sides * 3);
		const idx = [];
		for (let i = 0; i < rings - 1; i++) for (let j = 0; j < sides; j++) {
			const a = i * sides + j, b = i * sides + (j + 1) % sides, c = a + sides, d = b + sides;
			idx.push(a, c, b, b, c, d);
		}
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
		g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3).setUsage(THREE.DynamicDrawUsage));
		g.setIndex(idx); g.setDrawRange(0, 0);
		this.mesh = new THREE.Mesh(g, material); this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
		this._pts = new Float32Array(rings * 3);
	}

	// lay the hose out straight from a to b (used when a tool is moved without simulation, e.g. on load)
	reset(a, b, keep = false) {
		this.a.copy(a); this.b.copy(b);
		const d = a.distanceTo(b); const need = Math.min(this.len, Math.max(d * 1.08, this.seg * 2));
		const n = Math.min(this.max, Math.max(2, Math.ceil(need / this.seg) + 1));
		if (keep && n <= this.n) return;
		this.n = n; this.s0 = need - (n - 2) * this.seg; if (this.s0 <= 0.02) this.s0 = 0.02;
		for (let i = 0; i < n; i++) {
			const t = i / (n - 1); const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; let y = a.y + (b.y - a.y) * t;
			if (i > 0 && i < n - 1) { const g = this.ground(i, x, Math.max(y, a.y, b.y) + 0.3, z); if (g > -1e8) y = Math.min(y, g + this.r); else y = Math.min(y, 0.0); }
			this.set(i, x, y, z);
		}
		this.sleep = 0;
	}
	set(i, x, y, z) { const k = i * 3; this.p[k] = this.q[k] = x; this.p[k + 1] = this.q[k + 1] = y; this.p[k + 2] = this.q[k + 2] = z; }
	restLen(i) { return i === 0 ? this.s0 : this.seg; } // link i joins node i and i+1
	length() { return this.s0 + (this.n - 2) * this.seg; }

	// highest walkable surface under a node (cached while the node stays put)
	ground(i, x, y, z) {
		const k = i * 3; const gq = this.gq;
		if (Math.abs(gq[k] - x) < 0.05 && Math.abs(gq[k + 2] - z) < 0.05 && Math.abs(gq[k + 1] - y) < 0.12) return this.gy[i];
		gq[k] = x; gq[k + 1] = y; gq[k + 2] = z;
		const h = this.cast(_o.set(x, y + 0.22, z), DOWN, 3.5);
		let g = -1e9;
		// only a surface facing up carries the hose; a face seen from behind means the node is inside a solid: let it drop out
		if (h) { _n.copy(h.face.normal).transformDirection(h.object.matrixWorld); if (_n.y > 0.25) g = h.point.y; }
		this.gy[i] = g; return g;
	}

	// a: station outlet (pinned); b: far end (hand or dropped tool); feed: allow paying out; reel: wind slack back in
	update(dt, a, b, { feed = true, reel = false, rate = 0.06 } = {}) {
		this.rate = rate;
		this.a.copy(a); this.b.copy(b);
		const moved = this._lastB.distanceToSquared(b) > 1e-6; this._lastB.copy(b);
		if (moved || reel) this.sleep = 0;
		if (this.sleep > 40) { this.draw(); return; } // asleep: still redrawn, the on-screen thickness follows the camera
		this.acc = Math.min(this.acc + dt, H * 3);
		while (this.acc >= H) { this.acc -= H; this.step(feed, reel); }
		this.draw();
	}

	step(feed, reel) {
		const { p, q, seg } = this; let n = this.n;
		// pay out at the station when the first link is pulled tight, reel slack back in when asked
		{
			const dx = p[3] - this.a.x, dy = p[4] - this.a.y, dz = p[5] - this.a.z; const d = Math.hypot(dx, dy, dz);
			if (feed && d > this.s0 * 0.98 && this.length() < this.len - 1e-4) {
				this.s0 = Math.min(this.s0 + Math.min(0.09, (d - this.s0 * 0.98) + 0.03), seg * 1.999, this.s0 + (this.len - this.length()));
				if (this.s0 > seg && n < this.max) {
					// split the first link: a new node appears just outside the station
					p.copyWithin(6, 3, n * 3); q.copyWithin(6, 3, n * 3); this.gy.copyWithin(2, 1, n); this.gq.copyWithin(6, 3, n * 3); this.onG.copyWithin(2, 1, n);
					const f = (this.s0 - seg) / this.s0; n = ++this.n;
					const x = this.a.x + (p[6] - this.a.x) * f, y = this.a.y + (p[7] - this.a.y) * f, z = this.a.z + (p[8] - this.a.z) * f;
					this.set(1, x, y, z); this.gq[3] = 1e9; this.s0 -= seg;
				}
			} else if (reel && n > 2) {
				this.s0 -= this.rate || 0.06;
				if (this.s0 <= 0.02) {
					if (n > 2) { p.copyWithin(3, 6, n * 3); q.copyWithin(3, 6, n * 3); this.gy.copyWithin(1, 2, n); this.gq.copyWithin(3, 6, n * 3); this.onG.copyWithin(1, 2, n); n = --this.n; this.s0 += seg; }
					else this.s0 = 0.02;
				}
			}
		}
		// pinned ends
		const last = (n - 1) * 3, free = this.free, hi = free ? n : n - 1; // a free far end is simulated like the rest
		p[0] = q[0] = this.a.x; p[1] = q[1] = this.a.y; p[2] = q[2] = this.a.z;
		if (!free) { p[last] = this.b.x; p[last + 1] = this.b.y; p[last + 2] = this.b.z; q[last] = p[last]; q[last + 1] = p[last + 1]; q[last + 2] = p[last + 2]; }
		// integrate
		let maxMove = 0;
		const full = this.length() >= this.len - 1e-3;
		const tense = full && this.stretch > 0.05 ? 0.4 : 1; // pulled tight at full length: calm it instead of letting the solver ring
		for (let i = 1; i < hi; i++) {
			const k = i * 3;
			let vx = (p[k] - q[k]) * tense, vy = (p[k + 1] - q[k + 1]) * tense, vz = (p[k + 2] - q[k + 2]) * tense;
			if (this.onG[i]) {
				// smooth floor: the hose glides when pulled and only rests once it has nearly stopped
				const hv = Math.hypot(vx, vz);
				if (hv < 0.0003) { vx = 0; vz = 0; } else { vx *= 0.9; vz *= 0.9; }
				vy *= 0.5;
			} else { vx *= 0.985; vy *= 0.985; vz *= 0.985; } // air drag: light hose, no whipping
			q[k] = p[k]; q[k + 1] = p[k + 1]; q[k + 2] = p[k + 2];
			p[k] += vx; p[k + 1] += vy + G * H * H; p[k + 2] += vz;
		}
		// links keep their length; every other node pair resists sharp kinks (hose wall stiffness)
		const it = full ? 24 : 14; // a tight hose needs more passes to settle
		for (let r = 0; r < it; r++) {
			for (let j = 0; j < n - 1; j++) {
				const i = r & 1 ? n - 2 - j : j; // alternate sweeps so a pull travels the whole hose quickly
				const a = i * 3, b = a + 3; const L = this.restLen(i);
				const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2]; const d = Math.hypot(dx, dy, dz) || 1e-6;
				const wa = i === 0 ? 0 : 1, wb = i + 1 === n - 1 && !free ? 0 : 1; const w = wa + wb; if (!w) continue;
				const c = (d - L) / d / w;
				p[a] += dx * c * wa; p[a + 1] += dy * c * wa; p[a + 2] += dz * c * wa;
				p[b] -= dx * c * wb; p[b + 1] -= dy * c * wb; p[b + 2] -= dz * c * wb;
			}
			if (r % 2 === 0) for (let i = 1; i < n - 2; i++) {
				const a = (i - 1) * 3, b = (i + 1) * 3; const L = seg * 1.55;
				const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2]; const d = Math.hypot(dx, dy, dz) || 1e-6;
				if (d >= L) continue;
				const wa = i - 1 === 0 ? 0 : 1, wb = i + 1 === n - 1 && !free ? 0 : 1; const w = wa + wb; if (!w) continue;
				const c = (d - L) / d / w * 0.15;
				p[a] += dx * c * wa; p[a + 1] += dy * c * wa; p[a + 2] += dz * c * wa;
				p[b] -= dx * c * wb; p[b + 1] -= dy * c * wb; p[b + 2] -= dz * c * wb;
			}
		}
		// collisions: walls and kit in the way of a moving node, then the surface underneath
		for (let i = 1; i < hi; i++) {
			const k = i * 3;
			// a hose never whips faster than ~9 m/s: caps the energy a hard pull or a snag can feed in
			{ const vx = p[k] - q[k], vy = p[k + 1] - q[k + 1], vz = p[k + 2] - q[k + 2]; const v = Math.hypot(vx, vy, vz); const vm = 0.15; if (v > vm) { const f = vm / v; q[k] = p[k] - vx * f; q[k + 1] = p[k + 1] - vy * f; q[k + 2] = p[k + 2] - vz * f; } }
			const mx = p[k] - q[k], my = p[k + 1] - q[k + 1], mz = p[k + 2] - q[k + 2];
			const mh = Math.hypot(mx, mz); maxMove = Math.max(maxMove, mh + Math.abs(my));
			const near = Math.hypot(p[k] - this.a.x, p[k + 2] - this.a.z) < 0.5; // leaving the station: no snagging on its own frame
			if (mh > 0.004 && !near) {
				_d.set(mx / mh, 0, mz / mh);
				const h = this.cast(_o.set(q[k], q[k + 1] + this.r * 0.5, q[k + 2]), _d, mh + this.r);
				if (h) {
					_n.copy(h.face.normal).transformDirection(h.object.matrixWorld);
					// walls only stop a node from the front; from behind (node already inside a solid) it is let out
					if (Math.abs(_n.y) < 0.7 && _n.x * _d.x + _n.z * _d.z < 0) {
						_n.y = 0; _n.normalize();
						const back = Math.max(0, h.distance - this.r);
						p[k] = q[k] + _d.x * back; p[k + 2] = q[k + 2] + _d.z * back;
						// slide along the wall with what is left of the move
						const rest = mh - back; const t = _d.x * _n.z - _d.z * _n.x;
						p[k] += -_n.z * t * rest * 0.5; p[k + 2] += _n.x * t * rest * 0.5;
						// rubber against a wall: the hit eats the sideways speed instead of bouncing back
						q[k] = p[k]; q[k + 2] = p[k + 2];
					}
				}
			}
			const g = this.ground(i, p[k], Math.max(p[k + 1], q[k + 1]), p[k + 2]);
			const top = g + this.r;
			if (p[k + 1] <= top + 0.004) {
				if (p[k + 1] < top) { p[k + 1] = top; if (q[k + 1] < top) q[k + 1] = top; }
				this.onG[i] = 1;
			} else this.onG[i] = 0;
		}
		// tension: how far the solved hose is stretched past its length
		let st = 0;
		for (let i = 0; i < n - 1; i++) { const a = i * 3, b = a + 3; st += Math.max(0, Math.hypot(p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]) - this.restLen(i)); }
		this.stretch = st;
		this.taut = this.length() >= this.len - 1e-3 && st > 0.12;
		const pk = Math.max(0, n - 2) * 3; this.pull.set(p[pk] - this.b.x, 0, p[pk + 2] - this.b.z); if (this.pull.lengthSq() > 1e-8) this.pull.normalize();
		if (maxMove < 0.0006) this.sleep++; else this.sleep = 0;
	}

	// smooth tube through the nodes (Catmull-Rom), rings oriented with parallel transport
	draw() {
		const { p, n, sub, sides, r } = this; const pts = this._pts;
		const V = Rope.view, minK = V.k * 1.6; // never thinner than about 1.6 px on screen, so a far hose does not break up
		let m = 0;
		const P = (i, c) => p[Math.max(0, Math.min(n - 1, i)) * 3 + c];
		for (let i = 0; i < n - 1; i++) for (let s = 0; s < sub; s++) {
			const t = s / sub, t2 = t * t, t3 = t2 * t;
			for (let c = 0; c < 3; c++) {
				const p0 = P(i - 1, c), p1 = P(i, c), p2 = P(i + 1, c), p3 = P(i + 2, c);
				pts[m * 3 + c] = 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
			}
			m++;
		}
		for (let c = 0; c < 3; c++) pts[m * 3 + c] = p[(n - 1) * 3 + c]; m++;
		const pos = this.mesh.geometry.attributes.position.array, nrm = this.mesh.geometry.attributes.normal.array;
		const T = new THREE.Vector3(), N = new THREE.Vector3(0, 1, 0), B = new THREE.Vector3(), prevT = new THREE.Vector3(1, 0, 0), tmp = new THREE.Vector3();
		for (let i = 0; i < m; i++) {
			const a = Math.max(0, i - 1), b = Math.min(m - 1, i + 1);
			T.set(pts[b * 3] - pts[a * 3], pts[b * 3 + 1] - pts[a * 3 + 1], pts[b * 3 + 2] - pts[a * 3 + 2]);
			if (T.lengthSq() < 1e-12) T.copy(prevT); T.normalize();
			if (i === 0) { N.set(0, 1, 0); if (Math.abs(T.y) > 0.9) N.set(1, 0, 0); }
			else { tmp.crossVectors(prevT, T); const sl = tmp.length(); if (sl > 1e-6) { tmp.divideScalar(sl); N.applyAxisAngle(tmp, Math.asin(Math.min(1, sl))); } }
			N.addScaledVector(T, -N.dot(T)).normalize(); B.crossVectors(T, N);
			prevT.copy(T);
			const px = pts[i * 3], py = pts[i * 3 + 1], pz = pts[i * 3 + 2];
			const rr = minK ? Math.max(r, Math.hypot(px - V.pos.x, py - V.pos.y, pz - V.pos.z) * minK) : r;
			for (let j = 0; j < sides; j++) {
				const ang = j / sides * Math.PI * 2; const cs = Math.cos(ang), sn = Math.sin(ang);
				const nx = N.x * cs + B.x * sn, ny = N.y * cs + B.y * sn, nz = N.z * cs + B.z * sn;
				const o = (i * sides + j) * 3;
				pos[o] = px + nx * rr; pos[o + 1] = py + ny * rr; pos[o + 2] = pz + nz * rr;
				nrm[o] = nx; nrm[o + 1] = ny; nrm[o + 2] = nz;
			}
		}
		const g = this.mesh.geometry;
		g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
		g.setDrawRange(0, (m - 1) * sides * 6);
	}

	serialize() { return { n: this.n, s0: this.s0, p: Array.from(this.p.subarray(0, this.n * 3), (v) => Math.round(v * 1000) / 1000) }; }
	load(d) {
		if (!d || !d.p || d.n < 2 || d.n > this.max) return false;
		this.n = d.n; this.s0 = d.s0; for (let i = 0; i < d.p.length; i++) this.p[i] = this.q[i] = d.p[i];
		this.gq.fill(1e9); this.sleep = 0; this.draw(); return true;
	}
}
