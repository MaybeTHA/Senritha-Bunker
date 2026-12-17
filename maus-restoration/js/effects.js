// Particle effects (water jets, splashes, foam, mud chunks, drips, dust) and atmosphere
// (sun shafts through the windows, dust motes floating in the light).
import * as THREE from 'three';
import { SUN_DIR, WINDOWS_E, WIN_Y0, WIN_Y1, WIN_W } from './garage.js';

const TYPES = {
	water: { col: [0.78, 0.86, 0.92, 0.55], size: 0.03, g: 9.8, drag: 0.2 },
	mist: { col: [0.88, 0.92, 0.95, 0.16], size: 0.18, g: 1.0, drag: 2.5 },
	splash: { col: [0.8, 0.88, 0.94, 0.5], size: 0.035, g: 9.8, drag: 0.6 },
	foam: { col: [0.96, 0.97, 0.98, 0.85], size: 0.05, g: 4.0, drag: 1.2 },
	mud: { col: [0.3, 0.22, 0.14, 1.0], size: 0.035, g: 9.8, drag: 0.1 },
	mudwater: { col: [0.42, 0.34, 0.24, 0.6], size: 0.03, g: 9.8, drag: 0.3 },
	drip: { col: [0.75, 0.82, 0.88, 0.7], size: 0.022, g: 9.8, drag: 0.0 },
	dust: { col: [0.7, 0.66, 0.58, 0.28], size: 0.06, g: -0.1, drag: 1.8 },
	degr: { col: [0.7, 0.9, 0.75, 0.35], size: 0.05, g: 2.0, drag: 1.5 },
	spark: { col: [1.0, 0.9, 0.7, 0.8], size: 0.012, g: 3.0, drag: 1.0 },
	paint: { col: [1, 1, 1, 0.55], size: 0.022, g: 1.5, drag: 2.2 },
	sparkG: { col: [1.0, 0.72, 0.3, 1.0], size: 0.011, g: 9.8, drag: 0.35 },
	gel: { col: [0.85, 0.55, 0.18, 0.6], size: 0.04, g: 3.0, drag: 1.4 },
	smoke: { col: [0.5, 0.5, 0.48, 0.14], size: 0.32, g: -0.45, drag: 1.4 },
	arc: { col: [0.8, 0.9, 1.0, 1.0], size: 0.06, g: 0, drag: 0 },
};

export class Particles {
	constructor(scene, max = 2600) {
		this.max = max; this.n = 0;
		this.p = new Float32Array(max * 3); this.v = new Float32Array(max * 3); this.life = new Float32Array(max); this.age = new Float32Array(max);
		this.type = new Array(max); this.sz = new Float32Array(max); this.tint = new Array(max).fill(null);
		const g = new THREE.BufferGeometry();
		this.aPos = new THREE.BufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
		this.aCol = new THREE.BufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
		this.aSize = new THREE.BufferAttribute(new Float32Array(max), 1).setUsage(THREE.DynamicDrawUsage);
		g.setAttribute('position', this.aPos); g.setAttribute('color', this.aCol); g.setAttribute('size', this.aSize);
		g.setDrawRange(0, 0);
		const m = new THREE.ShaderMaterial({
			transparent: true, depthWrite: false,
			uniforms: { uScale: { value: 600 } },
			vertexShader: `attribute float size; attribute vec4 color; varying vec4 vC; uniform float uScale;
				void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(size * uScale / -mv.z, 1.0, 90.0); }`,
			fragmentShader: `varying vec4 vC; void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d,d) * 4.0; if (r > 1.0) discard; gl_FragColor = vec4(vC.rgb, vC.a * (1.0 - r * r)); }`,
		});
		this.points = new THREE.Points(g, m); this.points.frustumCulled = false; this.points.renderOrder = 5;
		scene.add(this.points);
		this.onLand = null; // (type, position) when a particle reaches the floor
	}
	spawn(type, x, y, z, vx, vy, vz, life, size = 1, tint = null) {
		if (this.n >= this.max) return;
		const i = this.n++;
		this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z;
		this.v[i * 3] = vx; this.v[i * 3 + 1] = vy; this.v[i * 3 + 2] = vz;
		this.life[i] = life; this.age[i] = 0; this.type[i] = type; this.sz[i] = size; this.tint[i] = tint;
	}
	update(dt) {
		let w = 0;
		for (let i = 0; i < this.n; i++) {
			const t = TYPES[this.type[i]];
			this.age[i] += dt;
			if (this.age[i] >= this.life[i]) continue;
			let vx = this.v[i * 3], vy = this.v[i * 3 + 1], vz = this.v[i * 3 + 2];
			const k = Math.exp(-t.drag * dt); vx *= k; vy *= k; vz *= k; vy -= t.g * dt;
			let x = this.p[i * 3] + vx * dt, y = this.p[i * 3 + 1] + vy * dt, z = this.p[i * 3 + 2] + vz * dt;
			const floorY = (Math.abs(x) < 0.55 && z > -7 && z < 3.6) ? -1.5 : 0;
			if (y < floorY + 0.01 && vy < 0) {
				if (this.onLand && (this.type[i] === 'mud' || this.type[i] === 'drip' || this.type[i] === 'water' || this.type[i] === 'mudwater')) this.onLand(this.type[i], x, floorY, z);
				if (this.type[i] === 'water' || this.type[i] === 'mud') { y = floorY + 0.01; vy = -vy * 0.15; vx *= 0.3; vz *= 0.3; this.life[i] = Math.min(this.life[i], this.age[i] + 0.25); }
				else continue;
			}
			// compact
			this.p[w * 3] = x; this.p[w * 3 + 1] = y; this.p[w * 3 + 2] = z;
			this.v[w * 3] = vx; this.v[w * 3 + 1] = vy; this.v[w * 3 + 2] = vz;
			this.life[w] = this.life[i]; this.age[w] = this.age[i]; this.type[w] = this.type[i]; this.sz[w] = this.sz[i]; this.tint[w] = this.tint[i];
			w++;
		}
		this.n = w;
		const P = this.aPos.array, C = this.aCol.array, S = this.aSize.array;
		for (let i = 0; i < w; i++) {
			const t = TYPES[this.type[i]]; const f = this.age[i] / this.life[i];
			P[i * 3] = this.p[i * 3]; P[i * 3 + 1] = this.p[i * 3 + 1]; P[i * 3 + 2] = this.p[i * 3 + 2];
			const fade = f < 0.1 ? f / 0.1 : 1 - Math.max(0, (f - 0.6) / 0.4);
			const tc = this.tint[i] || t.col;
			C[i * 4] = tc[0]; C[i * 4 + 1] = tc[1]; C[i * 4 + 2] = tc[2]; C[i * 4 + 3] = t.col[3] * fade;
			S[i] = t.size * this.sz[i] * (this.type[i] === 'mist' || this.type[i] === 'dust' ? 1 + f * 2 : 1);
		}
		this.aPos.needsUpdate = this.aCol.needsUpdate = this.aSize.needsUpdate = true;
		this.points.geometry.setDrawRange(0, w);
	}
	resize(h) { this.points.material.uniforms.uScale.value = h * 0.9; }
}

// ---------------------------------------------------------------- sun shafts and motes
export function buildAtmosphere(scene, Q) {
	const group = new THREE.Group(); scene.add(group); const shafts = [];
	// light shafts: one parallelepiped per east window along the sun direction. The shader works out how far
	// the view ray runs inside the beam (above the floor) and integrates the haze along it, so the beam has
	// soft edges and depth instead of flat faces; the window bars cut it into panes that blur with distance.
	const L = 17;
	const shaftMat = new THREE.ShaderMaterial({
		transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
		uniforms: { uTime: { value: 0 }, uStrength: { value: Q.ao ? 0.085 : 0.065 }, uSun: { value: SUN_DIR.clone() }, uZc: { value: 0 } },
		vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
		fragmentShader: `uniform float uTime; uniform float uStrength; uniform vec3 uSun; uniform float uZc; varying vec3 vW;
			float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
			float n3(vec3 p){ vec3 i=floor(p); vec3 f=fract(p); f=f*f*(3.0-2.0*f);
				return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
			vec3 sp(vec3 p){ float t = (p.x - 15.0) / uSun.x; return vec3(p.z - uSun.z * t, p.y - uSun.y * t, t); }
			vec3 sd(vec3 d){ float t = d.x / uSun.x; return vec3(d.z - uSun.z * t, d.y - uSun.y * t, t); }
			void slab(float o, float d, float lo, float hi, inout float a, inout float b){
				if (abs(d) < 1e-5) { if (o < lo || o > hi) { a = 1e9; b = -1e9; } return; }
				float s0 = (lo - o) / d, s1 = (hi - o) / d; a = max(a, min(s0, s1)); b = min(b, max(s0, s1)); }
			void main(){
				vec3 o = cameraPosition; vec3 d = normalize(vW - o); float sf = length(vW - o);
				vec3 mo = sp(o), md = sd(d);
				float a = 0.0, b = 1e9;
				slab(mo.x, md.x, uZc - ${(WIN_W / 2).toFixed(2)}, uZc + ${(WIN_W / 2).toFixed(2)}, a, b);
				slab(mo.y, md.y, ${WIN_Y0.toFixed(2)}, ${WIN_Y1.toFixed(2)}, a, b);
				slab(mo.z, md.z, 0.0, ${L.toFixed(1)}, a, b);
				slab(o.y, d.y, 0.02, 20.0, a, b);
				slab(o.x, d.x, -14.9, 14.95, a, b);
				float s0, s1;
				if (abs(sf - a) < abs(sf - b)) { s0 = sf; s1 = b; } else { if (a > 0.02) discard; s0 = 0.0; s1 = min(sf, b); }
				float len = max(s1 - s0, 0.0); if (len < 1e-3) discard;
				vec3 mid = o + d * (s0 + s1) * 0.5; vec3 m = sp(mid); float along = clamp(m.z / ${L.toFixed(1)}, 0.0, 1.0);
				// window bars: four panes across, three up; the bar shadows soften further from the glass
				float pu = (m.x - (uZc - ${(WIN_W / 2).toFixed(2)})) / ${(WIN_W / 4).toFixed(3)}, pv = (m.y - ${WIN_Y0.toFixed(2)}) / ${((WIN_Y1 - WIN_Y0) / 3).toFixed(3)};
				float bw = 0.05 + along * 0.22;
				float mask = smoothstep(0.0, bw, fract(pu)) * smoothstep(1.0, 1.0 - bw, fract(pu)) * smoothstep(0.0, bw, fract(pv)) * smoothstep(1.0, 1.0 - bw, fract(pv));
				mask = mix(0.35, 1.0, mask);
				float n = n3(mid * 0.9 + vec3(uTime*0.05, uTime*0.02, 0.0)) * 0.6 + n3(mid * 2.7 - vec3(0.0, uTime*0.04, uTime*0.03)) * 0.4;
				float k = uStrength * 0.75 * (1.0 - exp(-len * 0.9)) * (1.0 - along * 0.75) * (0.5 + 0.9 * n) * mask * smoothstep(0.0, 0.06, along);
				gl_FragColor = vec4(vec3(1.0, 0.86, 0.64) * k, 1.0); }`,
	});
	for (const zc of WINDOWS_E) {
		const corners = [[15, WIN_Y0, zc - WIN_W / 2], [15, WIN_Y0, zc + WIN_W / 2], [15, WIN_Y1, zc + WIN_W / 2], [15, WIN_Y1, zc - WIN_W / 2]].map((a) => new THREE.Vector3(...a));
		const far = corners.map((c) => c.clone().addScaledVector(SUN_DIR, L));
		const pos = [];
		const quad = (a, b, c, d) => { pos.push(...a.toArray(), ...b.toArray(), ...c.toArray(), ...a.toArray(), ...c.toArray(), ...d.toArray()); };
		for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(corners[i], corners[j], far[j], far[i]); }
		quad(far[0], far[1], far[2], far[3]);
		const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
		const mat = shaftMat.clone(); mat.uniforms = { ...shaftMat.uniforms, uZc: { value: zc } };
		const m = new THREE.Mesh(g, mat); m.renderOrder = 4; m.frustumCulled = false; m.userData.noAO = true; group.add(m); shafts.push(mat);
	}
	// motes: bright inside the sun shafts, faint elsewhere
	const N = Q.motes;
	const pos = new Float32Array(N * 3); const seed = new Float32Array(N);
	for (let i = 0; i < N; i++) {
		const inShaft = i < N * 0.6;
		if (inShaft) { const zc = WINDOWS_E[i % WINDOWS_E.length]; const t = Math.random() * 15; const p = new THREE.Vector3(15, WIN_Y0 + Math.random() * (WIN_Y1 - WIN_Y0), zc + (Math.random() - 0.5) * WIN_W).addScaledVector(SUN_DIR, t); pos.set([p.x, p.y, p.z], i * 3); }
		else pos.set([(Math.random() - 0.5) * 12, 0.3 + Math.random() * 4, (Math.random() - 0.5) * 14], i * 3);
		seed[i] = Math.random() * 100;
	}
	const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); mg.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
	const wz = WINDOWS_E.map((z) => z.toFixed(2)).join(',');
	const motes = new THREE.Points(mg, new THREE.ShaderMaterial({
		transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
		uniforms: { uTime: { value: 0 }, uSun: { value: SUN_DIR.clone() } },
		vertexShader: `attribute float seed; uniform float uTime; uniform vec3 uSun; varying float vB;
			const float WZ[${WINDOWS_E.length}] = float[${WINDOWS_E.length}](${wz});
			void main(){ vec3 p = position; p.x += sin(uTime*0.11 + seed) * 0.35; p.y += sin(uTime*0.07 + seed*1.7) * 0.3; p.z += cos(uTime*0.09 + seed*0.6) * 0.35;
				float t = (p.x - 15.0) / uSun.x; vec3 q = p - uSun * t; float b = 0.0;
				for (int i = 0; i < ${WINDOWS_E.length}; i++) { if (abs(q.z - WZ[i]) < ${(WIN_W / 2).toFixed(2)} && q.y > ${WIN_Y0.toFixed(2)} && q.y < ${WIN_Y1.toFixed(2)}) b = 1.0; }
				vB = mix(0.06, 1.0, b) * (0.5 + 0.5 * sin(uTime * 0.8 + seed * 3.0));
				vec4 mv = modelViewMatrix * vec4(p,1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(18.0 / -mv.z, 1.0, 6.0); }`,
			fragmentShader: `varying float vB; void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d,d)*4.0; if (r>1.0) discard; gl_FragColor = vec4(vec3(1.0,0.95,0.85) * vB * (1.0 - r) * 0.9, 1.0); }`,
	}));
	motes.frustumCulled = false; group.add(motes);
	return {
		group,
		update(t) { shaftMat.uniforms.uTime.value = t; motes.material.uniforms.uTime.value = t; },
		setStrength(v) { shaftMat.uniforms.uStrength.value = v; },
	};
}
