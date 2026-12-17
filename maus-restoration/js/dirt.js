// Surface dirt simulation. Every cleanable component of the tank owns three RGBA atlases that store
// ten dirt layers per texel. The atlas is a box projection in six directions (+X, -X, +Y, -Y, +Z, -Z):
// a surface reads the tile its normal faces, so cleaning one side never touches the other side.
// Layers:  A = mud, dust, grease, oil   B = rust, water residue, wetness, foam   C = polish, degreaser
// The shader blends the layers over the base paint with procedural noise so dirt breaks up in
// patches as it thins, gets glossy when wet and reveals the paint underneath as it is removed.
import * as THREE from 'three';
import { clamp, fbm3, vnoise3 } from './util.js';

export const CH = { mud: 0, dust: 1, grease: 2, oil: 3, rust: 4, residue: 5, wet: 6, foam: 7, polish: 8, degr: 9, soot: 10, scorch: 11, gel: 12, bare: 13 };
export const CH_NAMES = ['Mud', 'Dust', 'Grease', 'Oil', 'Rust', 'Water spots', 'Wet', 'Foam', 'Polish', 'Degreaser', 'Soot', 'Burnt paint', 'Soot remover', 'Bare steel'];

const TILE_AXES = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]];
// uv axes per tile: X tiles use (z, y); Y tiles use (x, z); Z tiles use (x, y)
const UV_AXES = [[2, 1], [2, 1], [0, 2], [0, 2], [0, 1], [0, 1]];
const W_MIN = 0.3;

const shaderUniformsShared = {
	uNoise: { value: null },
	uSteel: { value: null },
	uTime: { value: 0 },
	uFlashPos: { value: new THREE.Vector3() },
	uFlashDir: { value: new THREE.Vector3(0, 0, -1) },
	uFlashOn: { value: 0 },
	// base coat swap: vertex colours with the chroma of the factory paint are recoloured to uBaseCol
	uBaseCol: { value: new THREE.Vector3(1, 1, 1) }, uPaintChroma: { value: new THREE.Vector3() }, uPaintLum: { value: 1 },
};
const _lin = (c) => new THREE.Color().setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace);
// src: the sRGB paint the model was built with; dst: the sRGB base coat to show instead
export function setBaseCoat(src, dst) {
	const a = _lin(src), b = _lin(dst); const l = a.r + a.g + a.b;
	shaderUniformsShared.uPaintChroma.value.set(a.r / l, a.g / l, a.b / l); shaderUniformsShared.uPaintLum.value = l;
	shaderUniformsShared.uBaseCol.value.set(b.r, b.g, b.b);
}
export const dirtShared = shaderUniformsShared;

const VERT_HEAD = /* glsl */`
attribute vec3 dpos; attribute vec3 dnrm; attribute vec2 dmat;
varying vec3 vDP; varying vec3 vDN; varying vec2 vMat; varying vec3 vWP;
`;
const FRAG_HEAD = /* glsl */`
uniform sampler2D uA; uniform sampler2D uB; uniform sampler2D uC; uniform sampler2D uD; uniform sampler2D uE; uniform sampler2D uNoise; uniform sampler2D uSteel;
uniform vec4 uTile[6]; uniform vec3 uBoxMin; uniform vec3 uBoxSize; uniform float uTime;
uniform vec3 uFlashPos; uniform vec3 uFlashDir; uniform float uFlashOn; uniform float uPaintRestore; uniform float uDirect; uniform float uIndirect; uniform vec3 uBaseCol; uniform vec3 uPaintChroma; uniform float uPaintLum; uniform float uSwap;
varying vec3 vDP; varying vec3 vDN; varying vec2 vMat; varying vec3 vWP;
vec3 dW; vec3 dBC;
vec3 SL(vec3 c){ return pow(c, vec3(2.2)); }
vec4 atlasSample(sampler2D s, int t, vec2 uv){ vec4 r = uTile[t]; return texture2D(s, r.xy + clamp(uv,0.0,1.0) * r.zw); }
void sampleDirt(out vec4 A, out vec4 B, out vec4 C, out vec4 Dp, out vec4 E){
	vec3 n = vDN / max(length(vDN), 1e-5); vec3 an = abs(n);
	vec3 w = max(an - ${W_MIN.toFixed(2)}, 0.0); w *= w; w /= (w.x + w.y + w.z + 1e-5); dW = w;
	dBC = (vDP - uBoxMin) / uBoxSize;
	A = vec4(0.0); B = vec4(0.0); C = vec4(0.0); Dp = vec4(0.0); E = vec4(0.0);
	if (w.x > 0.0) { int t = n.x > 0.0 ? 0 : 1; vec2 uv = dBC.zy; A += atlasSample(uA,t,uv)*w.x; B += atlasSample(uB,t,uv)*w.x; C += atlasSample(uC,t,uv)*w.x; Dp += atlasSample(uD,t,uv)*w.x; E += atlasSample(uE,t,uv)*w.x; }
	if (w.y > 0.0) { int t = n.y > 0.0 ? 2 : 3; vec2 uv = dBC.xz; A += atlasSample(uA,t,uv)*w.y; B += atlasSample(uB,t,uv)*w.y; C += atlasSample(uC,t,uv)*w.y; Dp += atlasSample(uD,t,uv)*w.y; E += atlasSample(uE,t,uv)*w.y; }
	if (w.z > 0.0) { int t = n.z > 0.0 ? 4 : 5; vec2 uv = dBC.xy; A += atlasSample(uA,t,uv)*w.z; B += atlasSample(uB,t,uv)*w.z; C += atlasSample(uC,t,uv)*w.z; Dp += atlasSample(uD,t,uv)*w.z; E += atlasSample(uE,t,uv)*w.z; }
}
vec4 triN(vec3 p){ return texture2D(uNoise, p.zy) * dW.x + texture2D(uNoise, p.xz) * dW.y + texture2D(uNoise, p.xy) * dW.z; }
float cover(float amount, float n, float sharp){ return clamp((amount * 1.25 - n) * sharp + 0.5, 0.0, 1.0) * step(0.008, amount); }
vec3 dBump(vec3 surf_pos, vec3 surf_norm, float h, float fd){
	vec3 sx = dFdx(surf_pos); vec3 sy = dFdy(surf_pos);
	vec3 R1 = cross(sy, surf_norm); vec3 R2 = cross(surf_norm, sx);
	float det = dot(sx, R1) * fd;
	vec3 grad = sign(det) * (dFdx(h) * R1 + dFdy(h) * R2);
	vec3 r = abs(det) * surf_norm - grad; float l2 = dot(r, r);
	return l2 > 1e-24 ? r * inversesqrt(l2) : surf_norm;
}
`;
const FRAG_DIRT = /* glsl */`
	vec4 dA, dB, dC, dD, dE; sampleDirt(dA, dB, dC, dD, dE);
	float mud = dA.r, dust = dA.g, grease = dA.b, oil = dA.a, rust = dB.r, resid = dB.g, wet = dB.b, foam = dB.a, polish = dC.r, degr = dC.g, soot = dE.r, scorch = dE.g, gel = dE.b, bare = dE.a;
	vec4 n1 = triN(vDP * 0.55); vec4 n2 = triN(vDP * 2.3); vec4 n3 = triN(vDP * 7.0);
	vec3 col = diffuseColor.rgb;
	float rough = vMat.x; float metal = vMat.y;
	{ float l0 = col.r + col.g + col.b; float isP = uSwap * (1.0 - smoothstep(0.004, 0.009, distance(col / max(l0, 1e-4), uPaintChroma)));
	  col = mix(col, uBaseCol * (l0 / uPaintLum), isP); }
	// base paint wear: chipped and faded paint is restored as rust and grime are cleaned
	vec4 st = triN(vDP * 1.3);
	rough *= mix(0.85, 1.15, texture2D(uSteel, vDP.zy * 0.7).r * dW.x + texture2D(uSteel, vDP.xz * 0.7).r * dW.y + texture2D(uSteel, vDP.xy * 0.7).r * dW.z);
	float fade = clamp((1.0 - uPaintRestore) * 0.25 * (n1.g), 0.0, 0.25);
	col = mix(col, col * vec3(0.8, 0.77, 0.7) + 0.01, fade);
	// cast and rolled armour is never one flat tone: broad mottling in the paint, faint mill scale under it
	col *= mix(0.9, 1.07, n1.r * 0.65 + st.g * 0.35);
	float h = (n3.r - 0.5) * 0.0006;
	// rust (patches + streaks below them)
	float rN = mix(n1.b, n2.g, 0.45); float rc = cover(rust, rN, 7.0);
	float streak = cover(rust * 0.8, mix(n2.a, 1.0, 0.25), 4.0) * 0.6;
	rc = max(rc, streak * step(0.5, dW.x + dW.z));
	vec3 rustCol = mix(SL(vec3(0.20, 0.075, 0.03)), SL(vec3(0.47, 0.20, 0.07)), n3.g);
	col = mix(col, rustCol, rc); rough = mix(rough, 0.93, rc); metal = mix(metal, 0.05, rc); h += rc * n3.r * 0.0025;
	// oil stains: dark, glossy, soft blotches
	float oc = cover(oil, mix(n1.b, n2.r, 0.3), 3.0);
	col = mix(col, SL(vec3(0.035, 0.03, 0.022)), oc * 0.92); rough = mix(rough, 0.16, oc); metal = mix(metal, 0.0, oc * 0.5);
	// grease: thick dark brown film
	float gc = cover(grease, mix(n2.g, n3.r, 0.35), 5.0);
	col = mix(col, mix(SL(vec3(0.07, 0.055, 0.035)), SL(vec3(0.13, 0.1, 0.06)), n3.g), gc * 0.95); rough = mix(rough, 0.42, gc); metal = mix(metal, 0.0, gc); h += gc * n3.g * 0.0018;
	// bare steel from the grinder: bright, fine circular scratches
	float bc = smoothstep(0.08, 0.3, bare);
	col = mix(col, SL(vec3(0.54, 0.54, 0.53)) * (0.86 + 0.24 * n3.g), bc); rough = mix(rough, 0.26 + n3.r * 0.12, bc); metal = mix(metal, 0.95, bc);
	rc *= 1.0 - bc; h += bc * (n3.b - 0.5) * 0.0004;
	// burnt paint from blasts and fire: blistered, cracked, brown to black, with a heat stained rim
	float sN = mix(n1.g, n2.b, 0.5);
	float rim = smoothstep(0.04, 0.22, scorch) * (1.0 - smoothstep(0.3, 0.6, scorch));
	col = mix(col, col * SL(vec3(0.72, 0.55, 0.38)), rim * 0.8);
	float sch = cover(scorch, sN, 5.0);
	float blis = smoothstep(0.55, 0.75, n3.b);
	col = mix(col, mix(SL(vec3(0.16, 0.1, 0.06)), SL(vec3(0.04, 0.035, 0.03)), clamp(scorch * 1.2 - 0.1 + n2.r * 0.3, 0.0, 1.0)) * (1.0 - blis * 0.35), sch);
	rough = mix(rough, 0.88, sch); metal = mix(metal, 0.0, sch); h += sch * (blis * 0.0025 + n3.r * 0.0008);
	// soot: velvety black carbon, thinning out in fans and running down vertical faces
	float soN = mix(n2.r, n3.g, 0.35);
	float sootc = clamp((soot * 1.35 - soN * 0.45) * 2.2, 0.0, 1.0);
	float sootStreak = cover(soot * 0.7, mix(n2.a, 1.0, 0.3), 3.0) * 0.5 * step(0.5, dW.x + dW.z);
	sootc = max(sootc, sootStreak);
	col = mix(col, SL(vec3(0.025, 0.024, 0.022)) * (0.8 + 0.4 * n3.r), sootc * 0.96); rough = mix(rough, 0.97, sootc); metal = mix(metal, 0.0, sootc);
	// dust: soft film that thickens on upward facing surfaces
	float dc = clamp(dust * (0.75 + 0.5 * n3.r) * 0.95, 0.0, 1.0);
	col = mix(col, SL(vec3(0.53, 0.505, 0.455)) * (0.92 + 0.16 * n2.r), dc * 0.58); rough = mix(rough, 1.0, dc); metal = mix(metal, 0.0, dc);
	// mud: thick, lumpy, cracked when dry
	float mN = mix(n1.b, n2.g, 0.5) * 0.85 + n3.r * 0.15;
	float mc = cover(mud, mN, 6.0);
	float crack = smoothstep(0.47, 0.5, n3.a) * smoothstep(0.53, 0.5, n3.a) * (1.0 - wet);
	// dried mud: grey brown, darker and redder where it is thick, a pale dry crust on top, spatter at the edges
	vec3 mudCol = mix(SL(vec3(0.25, 0.205, 0.15)), SL(vec3(0.38, 0.33, 0.255)), n2.r * 0.7 + n3.g * 0.3);
	mudCol = mix(mudCol, SL(vec3(0.2, 0.15, 0.1)), clamp(mud - 0.6, 0.0, 0.4) * 1.2 * n1.g);
	mudCol = mix(mudCol, SL(vec3(0.47, 0.43, 0.36)), clamp(vDN.y, 0.0, 1.0) * 0.35 * (1.0 - wet)) * (1.0 - crack * 0.45);
	float spat = cover(mud * 0.55, n3.b * 0.7 + n3.r * 0.3, 14.0) * (1.0 - mc);
	mc = max(mc, spat * 0.85);
	col = mix(col, mudCol, mc); rough = mix(rough, 0.96, mc); metal = mix(metal, 0.0, mc);
	h += mc * (0.0025 + mud * 0.0055) * (0.4 + n2.g + n3.r * 0.6) - crack * mc * 0.0016;
	// water spots left after drying
	float sc = cover(resid, n3.r * 0.9 + 0.08, 9.0) * 0.55;
	col = mix(col, SL(vec3(0.78, 0.77, 0.73)), sc); rough = mix(rough, 0.85, sc * 0.6);
	// spray paint sits on top of whatever is on the surface; dirt cleaned off takes the paint with it
	float pc = cover(dD.a, n3.g * 0.35 + 0.3, 9.0) * smoothstep(0.02, 0.2, dD.a);
	col = mix(col, SL(dD.rgb / max(dD.a, 1e-3)) * (0.96 + 0.08 * n3.r), pc); rough = mix(rough, 0.48, pc); metal = mix(metal, 0.02, pc); h = mix(h, h * 0.6, pc);
	mc *= 1.0 - pc; dc *= 1.0 - pc; gc *= 1.0 - pc; rc *= 1.0 - pc;
	// polish: deeper colour and gloss on cleaned paint, bright on bare steel
	float pol = polish * (1.0 - max(max(mc, dc), max(gc, rc)));
	rough = mix(rough, rough * 0.28 + 0.04, pol); col = mix(col, col * 1.05, pol * 0.5); metal = mix(metal, metal + 0.12 * step(0.5, metal), pol);
	// soot remover gel: thick glossy amber film that turns grey as it lifts the soot
	float gl = smoothstep(0.05, 0.35, gel);
	col = mix(col, mix(SL(vec3(0.62, 0.46, 0.16)), SL(vec3(0.2, 0.19, 0.17)), clamp(soot * 1.5, 0.0, 1.0)) * (0.85 + 0.2 * n3.g), gl * 0.72); rough = mix(rough, 0.12, gl); metal = mix(metal, 0.0, gl); h += gl * (n3.r - 0.5) * 0.001;
	// degreaser film
	col = mix(col, col * SL(vec3(0.9, 0.96, 1.0)), degr * 0.5); rough = mix(rough, 0.25, degr * 0.5);
	// wet surfaces darken and turn glossy; water runs down vertical faces
	float porous = max(max(mc, dc), 0.25);
	col *= mix(1.0, 0.55, clamp(wet, 0.0, 1.0) * porous * 1.4);
	rough = mix(rough, 0.05, clamp(wet * 1.15, 0.0, 0.95));
	float vert = 1.0 - dW.y;
	vec4 flow = triN(vec3(vDP.x * 2.5, vDP.y * 0.6 + uTime * 0.35, vDP.z * 2.5));
	h += wet * vert * (flow.r - 0.5) * 0.0018 + wet * (1.0 - vert) * (n3.g - 0.5) * 0.0004;
	// foam: bubbly white layer that dissolves into lace as it thins
	float fc = cover(foam, n3.r * 0.75 + n2.b * 0.2, 6.0);
	col = mix(col, SL(vec3(0.93, 0.94, 0.95)) * (0.9 + 0.1 * n3.g), fc); rough = mix(rough, 0.5, fc); metal = mix(metal, 0.0, fc); h += fc * 0.003 * n3.b;
	diffuseColor.rgb = col;
	float dTotal = max(max(max(mud, dust * 0.9), max(grease, oil)), max(max(rust, resid * 0.7), max(soot, scorch)));
	// inspection flashlight: remaining dirt glows faintly orange inside the beam
	vec3 toF = vWP - uFlashPos; float fd = length(toF);
	float inBeam = uFlashOn * smoothstep(0.9, 0.97, dot(toF / max(fd, 1e-3), uFlashDir)) * smoothstep(9.0, 2.0, fd);
	vec3 dEmis = SL(vec3(1.0, 0.45, 0.08)) * inBeam * smoothstep(0.05, 0.35, dTotal) * 0.22;
	float dH = h;
`;

function patchMaterial(mat, uniforms) {
	mat.onBeforeCompile = (sh) => {
		Object.assign(sh.uniforms, uniforms, shaderUniformsShared);
		sh.vertexShader = VERT_HEAD + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
		vDP = dpos; vDN = dnrm; vMat = dmat;`).replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
		vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
		sh.fragmentShader = FRAG_HEAD + sh.fragmentShader
			.replace('#include <color_fragment>', '#include <color_fragment>\n' + FRAG_DIRT)
			.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(rough, 0.03, 1.0);')
			.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = clamp(metal, 0.0, 1.0);')
			.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = dBump(-vViewPosition, normal, dH, faceDirection);')
			.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += dEmis;')
			.replace('#include <aomap_fragment>', `
	reflectedLight.directDiffuse *= uDirect; reflectedLight.directSpecular *= uDirect;
	reflectedLight.indirectDiffuse *= uIndirect; reflectedLight.indirectSpecular *= uIndirect;
	if (uDirect < 0.99 && uFlashOn > 0.5) {
		// enclosed spaces: hall lights are blocked by the hull, so the hand lamp is added here directly
		vec3 fL = uFlashPos - vWP; float fD = length(fL); fL /= max(fD, 1e-3);
		float fCone = smoothstep(0.86, 0.97, dot(-fL, uFlashDir));
		vec3 fLv = normalize((viewMatrix * vec4(fL, 0.0)).xyz);
		float fN = max(dot(normal, fLv), 0.0);
		vec3 fH = normalize(fLv + normalize(vViewPosition));
		float fS = pow(max(dot(normal, fH), 0.0), mix(8.0, 90.0, 1.0 - material.roughness)) * (1.0 - material.roughness) * 0.6;
		vec3 fC = vec3(1.0, 0.95, 0.85) * fCone * 1.5 / (fD * fD + 0.5);
		reflectedLight.directDiffuse += material.diffuseColor * fN * fC;
		reflectedLight.directSpecular += mix(vec3(0.04), material.diffuseColor + 0.3, 0.5) * fS * fN * fC;
	}
	#include <aomap_fragment>`);
	};
	mat.customProgramCacheKey = () => 'maus-dirt-v7';
}

export class DirtSystem {
	constructor(textures) {
		shaderUniformsShared.uNoise.value = textures.noise;
		shaderUniformsShared.uSteel.value = textures.steelRough;
		this.comps = []; this.byId = {};
		this._rr = 0;
	}
	comp(id, opts) { const c = new DirtComponent(this, id, opts); this.comps.push(c); this.byId[id] = c; return c; }
	finalizeAll() { for (const c of this.comps) c.finalize(); }
	update(dt, time) {
		shaderUniformsShared.uTime.value = time;
		// transient layers (wet, foam, degreaser) evolve on one ready component per frame
		for (const c of this.comps) if (c.active) c._acc += dt;
		const ready = this.comps.filter((c) => c.active && c._acc >= 0.35);
		if (ready.length) { const c = ready[this._rr++ % ready.length]; c.decay(Math.min(c._acc, 2)); c._acc = 0; }
		for (const c of this.comps) c.upload();
	}
}

export class DirtComponent {
	constructor(sys, id, { group = id, density = 48, narrow = false, init = null, label = id, envI = 1, uv = false, direct = 1, indirect = 1, swap = 1 } = {}) {
		this.keepUV = uv; this.sys = sys; this.id = id; this.group = group; this.density = density; this.narrow = narrow; this.label = label;
		this.initFn = init || (() => [0, 0, 0, 0, 0]);
		this.parts = [];
		this.uniforms = {
			uA: { value: null }, uB: { value: null }, uC: { value: null }, uD: { value: null }, uE: { value: null }, uSwap: { value: swap },
			uTile: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) },
			uBoxMin: { value: new THREE.Vector3() }, uBoxSize: { value: new THREE.Vector3(1, 1, 1) },
			uPaintRestore: { value: 0 }, uDirect: { value: direct }, uIndirect: { value: indirect },
		};
		this.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: envI });
		patchMaterial(this.material, this.uniforms);
		this.meshes = [];
		this.active = false; this._acc = 0;
		this.stats = { clean: 0, polish: 0, mud: 0, dust: 0, grease: 0, oil: 0, rust: 0, resid: 0, soot: 0, scorch: 0, bare: 0, raw: 0 };
		this.statsDirty = true; this.dirtyA = this.dirtyB = this.dirtyC = this.dirtyD = this.dirtyE = false;
		this.lastTouched = 0;
	}

	// geo: geometry in its own space; matrix: rest world matrix of the mesh (defaults identity).
	// moving: returns its own mesh (for hatches and panels); static parts are merged.
	add(geo, { color = [0.5, 0.5, 0.5], rough = 0.6, metal = 0.2, track = true, matrix = null, moving = false, shadow = true, name = '' } = {}) {
		let g = geo.index ? geo.toNonIndexed() : geo;
		if (!moving && matrix) { g.applyMatrix4(matrix); matrix = null; }
		for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'dmat'].includes(k) && !(this.keepUV && k === 'uv')) g.deleteAttribute(k);
		if (!g.attributes.normal) g.computeVertexNormals();
		const n = g.attributes.position.count;
		if (!g.attributes.color) {
			const c = new Float32Array(n * 3); const cc = new THREE.Color().setRGB(...color, THREE.SRGBColorSpace);
			for (let i = 0; i < n; i++) { c[i * 3] = cc.r; c[i * 3 + 1] = cc.g; c[i * 3 + 2] = cc.b; }
			g.setAttribute('color', new THREE.BufferAttribute(c, 3));
		}
		if (!g.attributes.dmat) {
			const dm = new Float32Array(n * 2); for (let i = 0; i < n; i++) { dm[i * 2] = rough; dm[i * 2 + 1] = metal; }
			g.setAttribute('dmat', new THREE.BufferAttribute(dm, 2));
		}
		const m = matrix || new THREE.Matrix4();
		const dp = g.attributes.position.clone().applyMatrix4(m);
		const dn = g.attributes.normal.clone().applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(m));
		g.setAttribute('dpos', dp); g.setAttribute('dnrm', dn);
		const part = { g, track, moving, shadow, name };
		this.parts.push(part);
		if (moving) {
			const mesh = new THREE.Mesh(g, this.material);
			mesh.castShadow = shadow; mesh.receiveShadow = true;
			mesh.userData.comp = this; mesh.userData.restMatrix = m.clone();
			part.mesh = mesh; this.meshes.push(mesh);
			return mesh;
		}
		return null;
	}

	finalize() {
		// bounds from rest positions
		const box = new THREE.Box3();
		for (const p of this.parts) { const a = p.g.attributes.dpos; for (let i = 0; i < a.count; i++) box.expandByPoint(new THREE.Vector3(a.getX(i), a.getY(i), a.getZ(i))); }
		box.expandByScalar(0.02);
		this.box = box; this.bmin = box.min.clone(); this.bsize = box.getSize(new THREE.Vector3());
		const S = [this.bsize.x, this.bsize.y, this.bsize.z]; const den = this.density;
		// tiles
		const tiles = TILE_AXES.map((ax, t) => {
			const [ua, va] = UV_AXES[t];
			return { t, w: Math.max(4, Math.ceil(S[ua] * den)), h: Math.max(4, Math.ceil(S[va] * den)), ua, va };
		});
		const pad = 2; const area = tiles.reduce((s, t) => s + (t.w + pad) * (t.h + pad), 0);
		let W = Math.max(Math.max(...tiles.map((t) => t.w + pad)), Math.ceil(Math.sqrt(area * 1.2)));
		const order = [...tiles].sort((a, b) => b.h - a.h);
		let x = 0, y = 0, rowH = 0;
		for (const t of order) {
			if (x + t.w + pad > W) { x = 0; y += rowH; rowH = 0; }
			t.x = x; t.y = y; x += t.w + pad; rowH = Math.max(rowH, t.h + pad);
		}
		const H = y + rowH;
		this.W = W; this.H = H; this.tiles = tiles;
		for (const t of tiles) this.uniforms.uTile.value[t.t].set((t.x + 0.5) / W, (t.y + 0.5) / H, (t.w - 1) / W, (t.h - 1) / H);
		this.uniforms.uBoxMin.value.copy(this.bmin); this.uniforms.uBoxSize.value.copy(this.bsize);
		const N = W * H;
		this.A = new Uint8Array(N * 4); this.B = new Uint8Array(N * 4); this.C = new Uint8Array(N * 4); this.D = new Uint8Array(N * 4); this.E = new Uint8Array(N * 4);
		this.mask = new Uint8Array(N); const seen = new Uint8Array(N);
		this._rasterize(seen);
		this._dilate(seen, 3);
		const list = []; for (let i = 0; i < N; i++) if (this.mask[i]) list.push(i);
		this.maskList = Int32Array.from(list);
		const mk = (arr) => { const t = new THREE.DataTexture(arr, W, H, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; };
		this.texA = mk(this.A); this.texB = mk(this.B); this.texC = mk(this.C); this.texD = mk(this.D); this.texE = mk(this.E);
		this.uniforms.uA.value = this.texA; this.uniforms.uB.value = this.texB; this.uniforms.uC.value = this.texC; this.uniforms.uD.value = this.texD; this.uniforms.uE.value = this.texE;
		this.initial = { A: this.A.slice(), B: this.B.slice() };
		// static merged mesh
		const stat = this.parts.filter((p) => !p.moving);
		if (stat.length) {
			const geos = stat.map((p) => p.g);
			const mg = mergeAll(geos, this.keepUV);
			const mesh = new THREE.Mesh(mg, this.material);
			mesh.castShadow = stat.some((p) => p.shadow); mesh.receiveShadow = true;
			mesh.userData.comp = this; mesh.userData.restMatrix = new THREE.Matrix4();
			this.staticMesh = mesh; this.meshes.push(mesh);
		}
		this.computeStats();
		this.statsDirty = false;
	}

	_tileCoord(t, p) { // p: [x,y,z] rest space -> texel coords in tile t (float)
		const T = this.tiles[t]; const b = [this.bmin.x, this.bmin.y, this.bmin.z]; const s = [this.bsize.x, this.bsize.y, this.bsize.z];
		return [(p[T.ua] - b[T.ua]) / s[T.ua] * (T.w - 1), (p[T.va] - b[T.va]) / s[T.va] * (T.h - 1)];
	}

	_rasterize(seen) {
		const { W } = this; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3();
		const cache = new Map();
		const evalInit = (px, py, pz, nx, ny, nz) => this.initFn(px, py, pz, nx, ny, nz);
		for (const part of this.parts) {
			const P = part.g.attributes.dpos;
			for (let i = 0; i < P.count; i += 3) {
				a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2);
				e1.subVectors(b, a); e2.subVectors(c, a); n.crossVectors(e1, e2);
				const len = n.length(); if (len < 1e-10) continue; n.divideScalar(len);
				const nn = [n.x, n.y, n.z];
				for (let t = 0; t < 6; t++) {
					const [axis, sign] = TILE_AXES[t];
					if (nn[axis] * sign <= W_MIN - 0.02) continue;
					const T = this.tiles[t];
					const A2 = this._tileCoord(t, [a.x, a.y, a.z]), B2 = this._tileCoord(t, [b.x, b.y, b.z]), C2 = this._tileCoord(t, [c.x, c.y, c.z]);
					const minX = Math.max(0, Math.floor(Math.min(A2[0], B2[0], C2[0]) - 0.5)), maxX = Math.min(T.w - 1, Math.ceil(Math.max(A2[0], B2[0], C2[0]) + 0.5));
					const minY = Math.max(0, Math.floor(Math.min(A2[1], B2[1], C2[1]) - 0.5)), maxY = Math.min(T.h - 1, Math.ceil(Math.max(A2[1], B2[1], C2[1]) + 0.5));
					const den = (B2[1] - C2[1]) * (A2[0] - C2[0]) + (C2[0] - B2[0]) * (A2[1] - C2[1]);
					const degenerate = Math.abs(den) < 1e-9;
					for (let ty = minY; ty <= maxY; ty++) for (let tx = minX; tx <= maxX; tx++) {
						let l1, l2, l3;
						if (degenerate) { l1 = l2 = l3 = 1 / 3; } else {
							l1 = ((B2[1] - C2[1]) * (tx - C2[0]) + (C2[0] - B2[0]) * (ty - C2[1])) / den;
							l2 = ((C2[1] - A2[1]) * (tx - C2[0]) + (A2[0] - C2[0]) * (ty - C2[1])) / den;
							l3 = 1 - l1 - l2;
							const eps = -0.7 / Math.max(1, Math.sqrt(Math.abs(den)));
							if (l1 < eps || l2 < eps || l3 < eps) continue;
							l1 = Math.max(0, l1); l2 = Math.max(0, l2); l3 = Math.max(0, l3); const s = l1 + l2 + l3; l1 /= s; l2 /= s; l3 /= s;
						}
						const idx = (T.y + ty) * W + (T.x + tx);
						const px = a.x * l1 + b.x * l2 + c.x * l3, py = a.y * l1 + b.y * l2 + c.y * l3, pz = a.z * l1 + b.z * l2 + c.z * l3;
						if (part.track) this.mask[idx] = 1;
						if (seen[idx] === 2) continue;
						const v = evalInit(px, py, pz, n.x, n.y, n.z);
						const k = idx * 4;
						this.A[k] = Math.max(this.A[k], clamp(v[0]) * 255); this.A[k + 1] = Math.max(this.A[k + 1], clamp(v[1]) * 255);
						this.A[k + 2] = Math.max(this.A[k + 2], clamp(v[2]) * 255); this.A[k + 3] = Math.max(this.A[k + 3], clamp(v[3]) * 255);
						this.B[k] = Math.max(this.B[k], clamp(v[4]) * 255);
						seen[idx] = seen[idx] ? 2 : 1;
					}
				}
			}
		}
	}

	_dilate(seen, iters) {
		const { W, H } = this;
		for (let it = 0; it < iters; it++) {
			const add = [];
			for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
				const i = y * W + x; if (seen[i]) continue;
				let best = -1;
				if (x > 0 && seen[i - 1]) best = i - 1; else if (x < W - 1 && seen[i + 1]) best = i + 1; else if (y > 0 && seen[i - W]) best = i - W; else if (y < H - 1 && seen[i + W]) best = i + W;
				if (best >= 0) add.push(i, best);
			}
			for (let k = 0; k < add.length; k += 2) {
				const i = add[k], j = add[k + 1];
				for (let c = 0; c < 4; c++) { this.A[i * 4 + c] = this.A[j * 4 + c]; this.B[i * 4 + c] = this.B[j * 4 + c]; }
				seen[i] = 1;
			}
		}
	}

	// Convert a world hit on one of this component's meshes to rest space.
	toRest(mesh, pWorld, nWorld, face = null) {
		const inv = new THREE.Matrix4().copy(mesh.matrixWorld).invert();
		if (mesh.userData.deformed && face) {
			// bent geometry (a track laid on the floor): interpolate the rest position inside the hit triangle
			const g = mesh.geometry, P = g.attributes.position, R = g.attributes.dpos, Nn = g.attributes.dnrm;
			const lp = pWorld.clone().applyMatrix4(inv);
			const a = new THREE.Vector3().fromBufferAttribute(P, face.a), b = new THREE.Vector3().fromBufferAttribute(P, face.b), c = new THREE.Vector3().fromBufferAttribute(P, face.c);
			const bc = THREE.Triangle.getBarycoord(lp, a, b, c, new THREE.Vector3());
			if (bc) {
				const p = new THREE.Vector3(), t = new THREE.Vector3();
				p.addScaledVector(t.fromBufferAttribute(R, face.a), bc.x).addScaledVector(t.fromBufferAttribute(R, face.b), bc.y).addScaledVector(t.fromBufferAttribute(R, face.c), bc.z);
				const n = new THREE.Vector3().fromBufferAttribute(Nn, face.a).normalize();
				return { p, n };
			}
		}
		const M = new THREE.Matrix4().multiplyMatrices(mesh.userData.restMatrix, inv);
		const p = pWorld.clone().applyMatrix4(M);
		const n = nWorld.clone().transformDirection(M);
		return { p, n };
	}

	// Paint a soft disk at rest point p with normal n. op(comp, texelIndex, strength) applies the tool.
	paint(p, n, radius, op, strength = 1) {
		const nn = [n.x, n.y, n.z]; const pp = [p.x, p.y, p.z];
		let touched = false;
		for (let t = 0; t < 6; t++) {
			const [axis, sign] = TILE_AXES[t];
			const wt = nn[axis] * sign; if (wt <= W_MIN - 0.05) continue;
			const w = Math.min(1, (wt - W_MIN + 0.1) / 0.5);
			const T = this.tiles[t];
			const [cx, cy] = this._tileCoord(t, pp);
			const rx = radius / this.bsize.getComponent(T.ua) * (T.w - 1), ry = radius / this.bsize.getComponent(T.va) * (T.h - 1);
			const x0 = Math.max(0, Math.floor(cx - rx - 1)), x1 = Math.min(T.w - 1, Math.ceil(cx + rx + 1));
			const y0 = Math.max(0, Math.floor(cy - ry - 1)), y1 = Math.min(T.h - 1, Math.ceil(cy + ry + 1));
			for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
				const dx = (x - cx) / Math.max(rx, 0.5), dy = (y - cy) / Math.max(ry, 0.5); const d = Math.sqrt(dx * dx + dy * dy);
				if (d > 1) continue;
				const f = d < 0.45 ? 1 : 1 - (d - 0.45) / 0.55;
				const k = ((T.y + y) * this.W + (T.x + x)) * 4; const A = this.A;
				if (this.D[k + 3]) {
					const E = this.E; const b0 = A[k] + A[k + 1] + A[k + 2] + A[k + 3] + this.B[k] + E[k] + E[k + 1];
					op(this, k, f * f * w * strength);
					const lost = b0 - (A[k] + A[k + 1] + A[k + 2] + A[k + 3] + this.B[k] + E[k] + E[k + 1]);
					if (lost > 0) { const a = this.D[k + 3], na = Math.max(0, a - Math.ceil(lost * 2.5)); const sc = a ? na / a : 0; for (let c = 0; c < 4; c++) this.D[k + c] = Math.round(this.D[k + c] * sc); this.dirtyD = true; }
				} else op(this, k, f * f * w * strength);
				touched = true;
			}
		}
		if (touched) { this.dirtyA = this.dirtyB = this.dirtyC = this.dirtyE = true; this.active = true; this.statsDirty = true; this.lastTouched = performance.now(); }
		return touched;
	}

	// Read the layers at a rest point (for the aim readout).
	sample(p, n) {
		const nn = [n.x, n.y, n.z]; let best = -1, bw = 0;
		for (let t = 0; t < 6; t++) { const [axis, sign] = TILE_AXES[t]; const w = nn[axis] * sign; if (w > bw) { bw = w; best = t; } }
		if (best < 0) return null;
		const T = this.tiles[best]; const [cx, cy] = this._tileCoord(best, [p.x, p.y, p.z]);
		const k = ((T.y + clamp(Math.round(cy), 0, T.h - 1)) * this.W + (T.x + clamp(Math.round(cx), 0, T.w - 1))) * 4;
		return [this.A[k], this.A[k + 1], this.A[k + 2], this.A[k + 3], this.B[k], this.B[k + 1], this.B[k + 2], this.B[k + 3], this.C[k], this.C[k + 1], this.E[k], this.E[k + 1], this.E[k + 2], this.E[k + 3], this.D[k + 3]].map((v) => v / 255);
	}

	decay(dt) {
		if (dt <= 0) return;
		const { A, B, C, E } = this; const N = this.W * this.H;
		let any = false;
		const sr = (x) => Math.floor(x + Math.random());
		const wetD = sr(0.032 * dt * 255), foamD = sr(0.028 * dt * 255), degD = sr(0.022 * dt * 255), gelD = sr(0.009 * dt * 255);
		for (let i = 0; i < N; i++) {
			const k = i * 4;
			const wet = B[k + 2], foam = B[k + 3], deg = C[k + 1], gel = E[k + 2];
			if (!(wet | foam | deg | gel)) continue;
			if (gel) {
				// the gel dries out slowly and softens the soot underneath while it sits
				E[k + 2] = gel - Math.min(gel, gelD);
				if (E[k]) E[k] = Math.max(0, E[k] - Math.floor(gel / 255 * dt * 10 + Math.random()));
			}
			any = true;
			if (wet) {
				const d = Math.min(wet, wetD); B[k + 2] = wet - d;
				// drying water leaves faint spots where it ran over cleaned paint
				if (C[k + 2] > 0) B[k + 1] = Math.min(70, B[k + 1] + d * 0.22 * (C[k + 2] / 255));
			}
			if (foam) {
				const d = Math.min(foam, foamD); B[k + 3] = foam - d;
				// foam softens grime while it sits
				const soft = foam / 255 * dt;
				A[k + 2] = Math.max(0, A[k + 2] - soft * 3); A[k + 3] = Math.max(0, A[k + 3] - soft * 2);
			}
			if (deg) {
				const d = Math.min(deg, degD); C[k + 1] = deg - d;
				const s = deg / 255 * dt;
				A[k + 2] = Math.max(0, A[k + 2] - s * 9); A[k + 3] = Math.max(0, A[k + 3] - s * 8);
			}
			if (!B[k + 2] && !B[k + 3] && !C[k + 1] && !E[k + 2]) C[k + 2] = 0;
		}
		this.dirtyA = this.dirtyB = this.dirtyC = this.dirtyE = true; this.statsDirty = true;
		if (!any) this.active = false;
	}

	upload() {
		if (this.dirtyA) { this.texA.needsUpdate = true; this.dirtyA = false; }
		if (this.dirtyB) { this.texB.needsUpdate = true; this.dirtyB = false; }
		if (this.dirtyC) { this.texC.needsUpdate = true; this.dirtyC = false; }
		if (this.dirtyD) { this.texD.needsUpdate = true; this.dirtyD = false; }
		if (this.dirtyE) { this.texE.needsUpdate = true; this.dirtyE = false; }
	}

	computeStats() {
		const { A, B, C, D, E, maskList } = this; const n = maskList.length || 1;
		let clean = 0, pol = 0, mud = 0, dust = 0, gr = 0, oil = 0, rust = 0, res = 0, heavy = 0, soot = 0, sch = 0, bare = 0;
		for (let j = 0; j < maskList.length; j++) {
			const k = maskList[j] * 4;
			const m = A[k], d = A[k + 1], g = A[k + 2], o = A[k + 3], r = B[k], s = B[k + 1];
			// bare steel counts as unfinished until it is primed or painted over
			const so = E[k], sc = E[k + 1], bu = E[k + 3] * (1 - D[k + 3] / 255);
			if (m > 90) heavy++; mud += m; dust += d; gr += g; oil += o; rust += r; res += s; pol += C[k]; soot += so; sch += sc; bare += bu;
			const dirt = Math.max(m, d * 0.9, g, o, r, s * 0.6, so, sc, bu * 0.8) / 255;
			clean += dirt <= 0.05 ? 1 : Math.max(0, 1 - (dirt - 0.05) / 0.45) * 0.85;
		}
		const st = this.stats;
		st.raw = clean / n; st.heavy = heavy / n; st.n = maskList.length;
		st.clean = Math.min(1, st.raw / 0.975);
		st.polish = pol / n / 255;
		st.mud = mud / n / 255; st.dust = dust / n / 255; st.grease = gr / n / 255; st.oil = oil / n / 255; st.rust = rust / n / 255; st.resid = res / n / 255; st.soot = soot / n / 255; st.scorch = sch / n / 255; st.bare = bare / n / 255;
		this.uniforms.uPaintRestore.value = st.clean;
		this.statsDirty = false;
		return st;
	}

	serialize() { return { W: this.W, H: this.H, A: this.A, B: this.B, C: this.C, D: this.D, E: this.E }; }
	load(d) {
		if (!d || d.W !== this.W || d.H !== this.H) return false;
		this.A.set(d.A); this.B.set(d.B); this.C.set(d.C); if (d.D) this.D.set(d.D); if (d.E) this.E.set(d.E);
		this.dirtyA = this.dirtyB = this.dirtyC = this.dirtyD = this.dirtyE = true; this.active = true; this.computeStats();
		return true;
	}
}

function mergeAll(geos, uv = false) {
	let total = 0; for (const g of geos) total += g.attributes.position.count;
	const out = new THREE.BufferGeometry();
	const list = [['position', 3], ['normal', 3], ['color', 3], ['dmat', 2], ['dpos', 3], ['dnrm', 3]];
	if (uv) list.push(['uv', 2]);
	for (const [name, size] of list) {
		const arr = new Float32Array(total * size); let o = 0;
		for (const g of geos) { const a = g.attributes[name]; if (a) arr.set(a.array.subarray(0, a.count * size), o); o += g.attributes.position.count * size; }
		out.setAttribute(name, new THREE.BufferAttribute(arr, size));
	}
	return out;
}

// ---------------------------------------------------------------- initial dirt helpers
// Typical field neglect: mud thrown up from the tracks on low surfaces, dust settled on top,
// grease and oil around mechanical joints, rust where paint was chipped and water pooled.
export function fieldDirt(opts = {}) {
	const { mudLine = 1.25, mud = 1, dust = 1, grease = 0.15, oil = 0.1, rust = 0.5, seed = 0 } = opts;
	return (x, y, z, nx, ny, nz) => {
		const n1 = fbm3(x * 0.9 + seed, y * 0.9, z * 0.9, 3);
		const n2 = vnoise3(x * 3.1, y * 3.1 + seed, z * 3.1);
		const low = clamp((mudLine - y) / mudLine * 1.4 + (n1 - 0.5) * 0.9);
		const splat = clamp((n2 - 0.55) * 3) * clamp((mudLine + 0.7 - y) / 1.2);
		let m = clamp(Math.max(low, splat * 0.9) * mud * (ny < -0.5 ? 1.2 : 1));
		const up = Math.max(0, ny);
		let d = clamp((0.35 + up * 0.6 + (n1 - 0.5) * 0.5) * dust);
		let r = clamp((fbm3(x * 1.7, y * 1.7 + 3, z * 1.7 + seed, 3) - 0.48) * 3.2 * rust);
		let g = clamp((vnoise3(x * 1.3 + 7, y * 1.3, z * 1.3) - 0.5) * 2.5 * grease + grease * 0.25);
		let o = clamp((fbm3(x * 0.7 + 11, y * 0.7, z * 0.7 + seed, 3) - 0.55) * 4 * oil);
		return [m, d, g, o, r];
	};
}
