// First-person controller: walking with collision against double-sided proxy meshes, step-up onto
// stairs and armour, ledge climbing (mantle) onto the hull, turret and through hatches, ladders,
// automatic crouch under low ceilings, footsteps by surface.
import * as THREE from 'three';
import { clamp, damp } from './util.js';

const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0), _dir = new THREE.Vector3();
const R = 0.28, STAND = 1.72, CROUCH = 1.06, STEP = 0.42, EYE_OFF = 0.1;
const MINH = 0.9, LOW = 0.92; // smallest crouch; headroom below LOW is too low to pass under (step over instead)

export class Player {
	constructor(camera, colliders, audio) {
		this.cam = camera; this.colliders = colliders; this.audio = audio;
		this.pos = new THREE.Vector3(2.6, 0, 13.5); this.vel = new THREE.Vector3();
		this.yaw = Math.PI * 0.94; this.pitch = -0.06;
		this.height = STAND; this.wantCrouch = false; this.onGround = true; this.groundObj = null;
		this.mode = 'walk'; this.anim = null; this.ladder = null; this.ladders = [];
		this.ray = new THREE.Raycaster(); this.ray.firstHitOnly = true;
		this.keys = {}; this.stepAcc = 0; this.bob = 0; this.smoothY = 0; this.sens = 1;
		this.inside = false; this.lastSurface = 'concrete';
		this._v = new THREE.Vector3(); this._o = new THREE.Vector3();
		this.speedMul = 1;
		this.safe = null; this.safeOld = null; this.safeT = 0; // where we last stood on solid ground (to recover from falling out of the world)
		this.home = new THREE.Vector3(2.6, 0, 13.5);
	}

	// Pushed from outside (the hose pulling back): moves only where we could walk, never through a wall or off a ledge.
	shove(dx, dz) {
		const L = Math.hypot(dx, dz); if (L < 1e-5 || this.mode !== 'walk') return false;
		const d = this._v.set(dx / L, 0, dz / L);
		for (const h of [STEP + 0.04, Math.min(1.0, this.height * 0.55)]) if (this.cast(this._o.set(this.pos.x, this.pos.y + h, this.pos.z), d, R + L)) return false;
		const g = this.groundAt(this.pos.x + dx, this.pos.y, this.pos.z + dz);
		if (!g || Math.abs(g.point.y - this.pos.y) > 0.3) return false;
		this.pos.x += dx; this.pos.z += dz; this.resolve(); return true;
	}

	placed() { this.safe = null; this.safeOld = null; this.safeT = 0; } // after a teleport: old footing no longer counts

	// Back to the last solid footing from a little while ago (or the hall door if there is none).
	recover() {
		this.pos.copy(this.safeOld || this.safe || (this.homeAt ? this.homeAt() : this.home)); this.vel.set(0, 0, 0);
		this.mode = 'walk'; this.anim = null; this.ladder = null; this.onGround = true;
		const g = this.groundAt(this.pos.x, this.pos.y + 0.3, this.pos.z); if (g) this.pos.y = g.point.y;
	}

	cast(origin, dir, far) {
		this.ray.set(origin, dir); this.ray.near = 0; this.ray.far = far;
		const h = this.ray.intersectObjects(this.colliders, false);
		return h.length ? h[0] : null;
	}
	castAll(origin, dir, far) {
		this.ray.firstHitOnly = false; this.ray.set(origin, dir); this.ray.near = 0; this.ray.far = far;
		const h = this.ray.intersectObjects(this.colliders, false); this.ray.firstHitOnly = true; return h;
	}

	forward(out = new THREE.Vector3()) { return out.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); }
	lookDir(out = new THREE.Vector3()) { const cp = Math.cos(this.pitch); return out.set(-Math.sin(this.yaw) * cp, Math.sin(this.pitch), -Math.cos(this.yaw) * cp); }
	eye(out = new THREE.Vector3()) { return out.copy(this.pos).addScaledVector(UP, this.height - EYE_OFF); }

	look(dx, dy) {
		if (this.mode === 'climb') { dx *= 0.4; dy *= 0.4; }
		this.yaw -= dx * 0.0022 * this.sens; this.pitch = clamp(this.pitch - dy * 0.0022 * this.sens, -1.5, 1.5);
	}

	groundAt(x, y, z) { // highest walkable surface below y + STEP
		const o = this._o.set(x, y + STEP + 0.05, z);
		const hits = this.castAll(o, DOWN, 60);
		for (const h of hits) {
			const n = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : UP;
			if (n.y > 0.55) return h; // a down-facing face is a ceiling seen from above (inside the armour): never ground
		}
		return null;
	}
	headroom(x, y, z) {
		const h = this.cast(this._o.set(x, y + 0.2, z), UP, 3);
		return h ? h.distance + 0.2 : 9;
	}

	tryMantle() {
		// standing right under an open hatch: climb out rather than onto nearby kit
		if (this.tryHatchExit(0.05)) return true;
		const f = this.forward();
		const eye = this.eye();
		for (const d of [0.42, 0.62, 0.85]) {
			const top = this.pos.y + 1.95;
			const o = new THREE.Vector3(this.pos.x + f.x * d, top, this.pos.z + f.z * d);
			const hits = this.castAll(o, DOWN, 2.0);
			const h = hits.find((hh) => { const n = hh.face.normal.clone().transformDirection(hh.object.matrixWorld); return n.y > 0.6; });
			if (!h) continue;
			const ly = h.point.y; const rise = ly - this.pos.y;
			if (rise < STEP - 0.02 || rise > 1.85) continue;
			// space to stand (crouched) at the target
			if (this.cast(new THREE.Vector3(h.point.x, ly + 0.05, h.point.z), UP, LOW)) continue;
			// head clear while pulling up
			const need = ly + CROUCH - eye.y; if (need > 0 && this.cast(eye, UP, need + 0.05)) continue;
			// nothing between us and the ledge at the top
			const mid = new THREE.Vector3(this.pos.x, ly + 0.35, this.pos.z);
			const toT = new THREE.Vector3(h.point.x - mid.x, 0, h.point.z - mid.z); const L = toT.length();
			if (L > 0.01 && this.cast(mid, toT.normalize(), L)) continue;
			// land a little past the edge only if there is room and footing there (a step beside the pit wall must not drop us into the ground)
			let nudge = 0.12;
			if (this.cast(new THREE.Vector3(h.point.x, ly + 0.3, h.point.z), f, nudge + R)) nudge = 0;
			else { const g2 = this.groundAt(h.point.x + f.x * nudge, ly, h.point.z + f.z * nudge); if (!g2 || Math.abs(g2.point.y - ly) > 0.1) nudge = 0; }
			const p1 = new THREE.Vector3(this.pos.x, ly + 0.08, this.pos.z), p2 = new THREE.Vector3(h.point.x + f.x * nudge, ly, h.point.z + f.z * nudge);
			this.anim = { pts: [this.pos.clone(), p1, p2], t: 0, dur: 0.45 + rise * 0.35, h0: this.height };
			this.mode = 'climb'; this.vel.set(0, 0, 0);
			this.audio && this.audio.oneShot('climb', p2, h.object.userData.surface || 'metal');
			return true;
		}
		return this.tryHatchExit();
	}

	// Climb up and out through an open hatch or engine cover directly above.
	tryHatchExit(reach = 0.35) {
		if (!this.openings) return false;
		const f = this.forward();
		for (const op of this.openings()) {
			const dh = Math.hypot(op.x - this.pos.x, op.z - this.pos.z);
			const rise = op.y - this.pos.y;
			if (dh > op.r + reach || rise < 0.5 || rise > 2.6) continue;
			// the way up must be clear, from whatever stands under the opening (seat, shelf) or from our own height
			const fl = this.cast(new THREE.Vector3(op.x, op.y - 0.15, op.z), DOWN, rise + 0.3);
			const y0 = Math.max(this.pos.y, fl ? fl.point.y : this.pos.y) + 0.1;
			if (this.cast(new THREE.Vector3(op.x, y0, op.z), UP, Math.max(0.05, op.y - y0 - 0.1))) continue;
			// landing spot next to the opening: prefer the facing direction
			for (const a of [Math.atan2(f.z, f.x), Math.atan2(f.z, f.x) + Math.PI / 2, Math.atan2(f.z, f.x) - Math.PI / 2, Math.atan2(f.z, f.x) + Math.PI]) {
				const L = op.r + 0.42;
				const tx = op.x + Math.cos(a) * L, tz = op.z + Math.sin(a) * L;
				const g = this.cast(new THREE.Vector3(tx, op.y + 1.2, tz), DOWN, 1.6);
				if (!g || Math.abs(g.point.y - op.y) > 0.35) continue;
				if (this.cast(new THREE.Vector3(tx, g.point.y + 0.05, tz), UP, LOW)) continue;
				const p1 = new THREE.Vector3(op.x, op.y + 0.1, op.z), p2 = new THREE.Vector3(tx, g.point.y, tz);
				this.anim = { pts: [this.pos.clone(), p1, p2], t: 0, dur: 0.6 + rise * 0.3, h0: this.height };
				this.mode = 'climb'; this.vel.set(0, 0, 0);
				this.audio && this.audio.oneShot('climb', p2, 'metal');
				return true;
			}
		}
		return false;
	}

	// Step over a low thin obstacle (the gun barrel over the deck or the scaffold, pipes, beams) that is
	// too low to pass under: lift over its top and land on the far side at about the same floor height.
	tryVault(dir, nx, ny, nz) {
		const p = this.pos;
		const bx = p.x - dir.x * 0.18, bz = p.z - dir.z * 0.18; // lift from a little behind: our centre may already be at its edge
		{
			// the thing overhead at the next step, and its top
			const hb = this.cast(new THREE.Vector3(nx, ny + 0.2, nz), UP, 3);
			if (!hb) return false;
			const ox = hb.point.x, oz = hb.point.z;
			const th = this.cast(new THREE.Vector3(ox, p.y + 1.5, oz), DOWN, 1.5 - 0.05);
			if (!th) return false;
			const top = th.point.y, rise = top - p.y;
			if (rise < STEP || rise > 1.25) return false;
			const over = top + 0.12;
			// room to lift ourselves here and to move across above the top
			if (this.cast(new THREE.Vector3(bx, p.y + 0.2, bz), UP, over - p.y - 0.2 + 0.3)) return false;
			if (this.cast(new THREE.Vector3(ox, top + 0.02, oz), UP, 0.5)) return false;
			for (const d of [0.55, 0.75, 0.95, 1.15, 1.35]) {
				const lx = p.x + dir.x * d, lz = p.z + dir.z * d;
				if (this.cast(new THREE.Vector3(bx, over, bz), dir, d + 0.18)) break; // something else in the way above it
				const g = this.cast(new THREE.Vector3(lx, over, lz), DOWN, over - p.y + 0.45);
				if (!g || !g.face) continue;
				const n = g.face.normal.clone().transformDirection(g.object.matrixWorld);
				if (n.y < 0.6 || Math.abs(g.point.y - p.y) > 0.35) continue; // still on the obstacle, or no floor to land on
				if (this.headroom(lx, g.point.y, lz) < CROUCH) continue;
				// only obstacles that float above the floor (barrel, pipe, beam): open space under it at knee height
				if (this.cast(new THREE.Vector3(p.x, p.y + 0.25, p.z), dir, d)) return false;
				const p1 = new THREE.Vector3(p.x + dir.x * d * 0.5, over, p.z + dir.z * d * 0.5), p2 = new THREE.Vector3(lx, g.point.y, lz);
				this.anim = { pts: [p.clone(), p1, p2], t: 0, dur: 0.5 + rise * 0.25, h0: this.height, vault: true };
				this.mode = 'climb'; this.vel.set(0, 0, 0);
				this.audio && this.audio.oneShot('climb', p1, th.object.userData.surface || 'metal');
				return true;
			}
			return false;
		}
	}

	nearLadderTop() {
		for (const L of this.ladders) {
			const d = Math.hypot(L.exit.x - this.pos.x, L.exit.z - this.pos.z);
			if (d < 0.6 && Math.abs(L.exit.y - this.pos.y) < 0.35) return L;
		}
		return null;
	}

	nearLadder() {
		for (const L of this.ladders) {
			if (this.pos.y > L.top.y - 0.6) continue; // standing at the top: not from here
			const ab = new THREE.Vector3().subVectors(L.top, L.bottom); const ap = new THREE.Vector3().subVectors(this.pos, L.bottom);
			const t = clamp(ap.dot(ab) / ab.lengthSq());
			const c = L.bottom.clone().addScaledVector(ab, t);
			const dh = Math.hypot(c.x - this.pos.x, c.z - this.pos.z);
			if (dh < 0.75 && Math.abs(c.y - this.pos.y) < 0.9) return { L, t };
		}
		return null;
	}

	update(dt, input) {
		if (this.mode === 'climb') { this.updateClimb(dt); this.applyCamera(dt); return; }
		if (this.mode === 'ladder') { this.updateLadder(dt, input); this.applyCamera(dt); return; }

		// ---- intent
		const f = this.forward(); const r = new THREE.Vector3(-f.z, 0, f.x);
		const wish = new THREE.Vector3();
		if (input.f) wish.add(f); if (input.b) wish.sub(f); if (input.r) wish.add(r); if (input.l) wish.sub(r);
		if (wish.lengthSq() > 0) wish.normalize();
		const crouching = this.height < STAND - 0.2;
		const speed = (input.run && !crouching ? 4.2 : crouching ? 1.35 : 2.4) * this.speedMul;
		const accel = this.onGround ? 12 : 2.5;
		this.vel.x = damp(this.vel.x, wish.x * speed, accel, dt);
		this.vel.z = damp(this.vel.z, wish.z * speed, accel, dt);

		// ladders: walk into one while facing it
		if (input.f && this.onGround) {
			const nl = this.nearLadder();
			if (nl && f.dot(nl.L.dir) > 0.3) { this.mode = 'ladder'; this.ladder = nl.L; this.ladderT = nl.t; this.vel.set(0, 0, 0); return; }
			// from the top: walk back onto the ladder facing away from it
			const tl = this.nearLadderTop();
			if (tl && f.dot(tl.dir) < -0.3) {
				this.mode = 'climb'; this.vel.set(0, 0, 0); this.ladderDown = tl;
				const hang = tl.top.clone().addScaledVector(tl.dir, -0.38);
				this.anim = { pts: [this.pos.clone(), tl.top.clone().add(new THREE.Vector3(0, 0.15, 0)), hang], t: 0, dur: 0.8, h0: this.height };
				return;
			}
		}

		// ---- horizontal move with collision, in substeps
		const move = new THREE.Vector3(this.vel.x * dt, 0, this.vel.z * dt);
		const steps = Math.max(1, Math.ceil(move.length() / 0.08));
		move.divideScalar(steps);
		const hrHere = this.headroom(this.pos.x, this.pos.y, this.pos.z), roomHere = hrHere >= LOW;
		for (let s = 0; s < steps; s++) {
			if (this.onGround) {
				const nx = this.pos.x + move.x, nz = this.pos.z + move.z;
				const ng = this.groundAt(nx, this.pos.y, nz); const ny = ng ? ng.point.y : this.pos.y;
				const hrNew = ny > this.pos.y - 0.6 ? this.headroom(nx, ny, nz) : 9;
				if (roomHere && hrNew < LOW) {
					// too low to pass under: step over it if it is a thin obstacle, otherwise stop here
					if (wish.lengthSq() > 0 && this.tryVault(_dir.set(move.x, 0, move.z).normalize(), nx, ny, nz)) { this.applyCamera(dt); return; }
					this.vel.x = 0; this.vel.z = 0; break;
				}
				// already under something low (landed there): only moves that do not go in deeper
				if (!roomHere && hrNew < hrHere - 0.02) { this.vel.x = 0; this.vel.z = 0; break; }
			}
			this.pos.add(move);
			this.resolve();
		}

		// ---- vertical
		const g = this.groundAt(this.pos.x, this.pos.y, this.pos.z);
		const gy = g ? g.point.y : -100;
		if (this.onGround && g && this.pos.y - gy < 0.3 && this.vel.y <= 0.01) {
			if (gy > this.pos.y) this.smoothY -= gy - this.pos.y; // step up smoothing for the camera
			else this.smoothY += this.pos.y - gy;
			this.pos.y = gy; this.vel.y = 0; this.onGround = true; this.groundObj = g.object;
		} else {
			this.vel.y -= 17 * dt; this.pos.y += this.vel.y * dt;
			if (this.vel.y > 0) { const hr = this.headroom(this.pos.x, this.pos.y, this.pos.z); if (hr < this.height) { this.vel.y = 0; } }
			if (this.pos.y <= gy) {
				if (this.vel.y < -4) this.audio && this.audio.oneShot('land', this.pos, g && g.object.userData.surface);
				this.pos.y = gy; this.vel.y = 0; this.onGround = true; this.groundObj = g && g.object;
			} else this.onGround = false;
		}
		// nothing walkable anywhere below us: we slipped into the ground or out of the world
		if (!g || this.pos.y < -8) this.recover();
		else if (this.onGround) {
			this.safeT += dt;
			if (!this.safe) this.safe = this.pos.clone();
			if (this.safeT > 0.5) { this.safeT = 0; this.safeOld = (this.safeOld || new THREE.Vector3()).copy(this.safe); this.safe.copy(this.pos); }
		}

		// ---- jump / mantle
		if (input.jump) {
			input.jump = false;
			if (!this.tryMantle() && this.onGround) { this.vel.y = 3.2; this.onGround = false; }
		}

		// ---- crouch and headroom
		const hr = this.headroom(this.pos.x, this.pos.y, this.pos.z);
		let target = input.crouch ? CROUCH : STAND;
		target = Math.min(target, hr - 0.06);
		this.height = damp(this.height, Math.max(MINH, target), 10, dt);

		// ---- footsteps
		const hs = Math.hypot(this.vel.x, this.vel.z);
		if (this.onGround && hs > 0.4) {
			this.stepAcc += hs * dt; this.bob += hs * dt * 6.2;
			const stride = input.run ? 0.85 : crouching ? 0.55 : 0.7;
			if (this.stepAcc > stride) { this.stepAcc = 0; this.lastSurface = (this.groundObj && this.groundObj.userData.surface) || 'concrete'; this.audio && this.audio.oneShot('step', this.pos, this.lastSurface, crouching ? 0.45 : input.run ? 1.2 : 0.85); }
		}
		this.applyCamera(dt);
	}

	resolve() {
		const heights = [STEP + 0.04, Math.min(1.0, this.height * 0.55), this.height - 0.12];
		const dirs = 12;
		const o = new THREE.Vector3(), d = new THREE.Vector3(), best = new THREE.Vector3();
		for (let it = 0; it < 4; it++) {
			// find the deepest wall contact, push out of it, then look again
			let bestPen = 0;
			for (const hgt of heights) {
				o.set(this.pos.x, this.pos.y + hgt, this.pos.z);
				for (let i = 0; i < dirs; i++) {
					const a = i / dirs * Math.PI * 2; d.set(Math.cos(a), 0, Math.sin(a));
					const h = this.cast(o, d, R);
					if (!h) continue;
					const n = h.face.normal.clone().transformDirection(h.object.matrixWorld);
					if (n.y > 0.6) continue; // floor, not a wall
					// a ceiling that slopes down in front of us counts as a wall (pushed back along its horizontal part)
					n.y = 0; if (n.lengthSq() < 1e-4) continue; n.normalize();
					if (n.dot(d) > 0) n.negate(); // double sided: push away from the hit
					// penetration measured along the wall normal, not along the ray
					const pen = (R - h.distance) * Math.max(0.2, -n.dot(d));
					if (pen > bestPen) { bestPen = pen; best.copy(n); }
				}
			}
			if (bestPen <= 0) break;
			const push = Math.min(bestPen + 0.002, 0.12);
			this.pos.addScaledVector(best, push);
			const vn = this.vel.x * best.x + this.vel.z * best.z; if (vn < 0) { this.vel.x -= best.x * vn; this.vel.z -= best.z * vn; }
		}
	}

	updateClimb(dt) {
		const A = this.anim; A.t += dt / A.dur; const t = Math.min(1, A.t);
		const k = t * t * (3 - 2 * t);
		const [p0, p1, p2] = A.pts; const s = 0.62;
		if (k < s) this.pos.lerpVectors(p0, p1, k / s); else this.pos.lerpVectors(p1, p2, (k - s) / (1 - s));
		this.height = damp(this.height, CROUCH, 8, dt);
		if (t >= 1) {
			this.anim = null; this.vel.set(0, 0, 0);
			if (this.ladderDown) { // finished swinging onto the ladder from the top
				const L = this.ladderDown; this.ladderDown = null;
				this.mode = 'ladder'; this.ladder = L; this.ladderT = 1; this.holdF = true;
				this.yaw = Math.atan2(-L.dir.x, -L.dir.z);
			} else { this.mode = 'walk'; this.onGround = true; this.resolve(); }
		}
	}

	updateLadder(dt, input) {
		const L = this.ladder; const len = L.top.distanceTo(L.bottom);
		if (!input.f) this.holdF = false;
		const up = input.f && !this.holdF;
		const dir = (up ? 1 : 0) - (input.b ? 1 : 0);
		this.ladderT = clamp(this.ladderT + dir * dt * 1.1 / len, 0, 1);
		const target = L.bottom.clone().lerp(L.top, this.ladderT).addScaledVector(L.dir, -0.38);
		this.pos.lerp(target, 1 - Math.exp(-14 * dt));
		this.height = damp(this.height, STAND, 6, dt);
		if (dir) { this.stepAcc += dt; if (this.stepAcc > 0.42) { this.stepAcc = 0; this.audio && this.audio.oneShot('rung', this.pos, 'metal'); } }
		if (this.ladderT >= 1 && up) {
			this.mode = 'climb'; this.anim = { pts: [this.pos.clone(), L.top.clone().add(new THREE.Vector3(0, 0.15, 0)), L.exit.clone()], t: 0, dur: 0.8 }; this.ladder = null;
		} else if ((this.ladderT <= 0 && input.b) || input.jump) {
			input.jump = false; this.mode = 'walk'; this.ladder = null; this.pos.addScaledVector(L.dir, -0.25);
		}
	}

	applyCamera(dt) {
		this.smoothY = damp(this.smoothY, 0, 12, dt);
		const bobY = this.onGround && this.mode === 'walk' ? Math.sin(this.bob) * 0.022 * Math.min(1, Math.hypot(this.vel.x, this.vel.z) / 2.4) : 0;
		const bobX = this.mode === 'walk' ? Math.cos(this.bob * 0.5) * 0.012 * Math.min(1, Math.hypot(this.vel.x, this.vel.z) / 2.4) : 0;
		this.cam.position.set(this.pos.x, this.pos.y + this.height - EYE_OFF + this.smoothY + bobY, this.pos.z);
		const r = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
		this.cam.position.addScaledVector(r, bobX);
		this.cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
	}
}
