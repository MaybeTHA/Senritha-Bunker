// Workshop props: the tool stations (pressure washer, wall hose reel, cleaning trolley, wet and dry
// vacuum, inspection desk, workbench with tool wall) and the general dressing of the hall (tool chests,
// compressor, welding cart, pallet racking, lockers, sink, hoist, cones, bins). Geometry is merged per
// material; every item gets its own invisible collision box so the movable stairs can steer around it.
import * as THREE from 'three';
import { boxMM, cyl, lathe, tube, place, rng } from './util.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { migWelder, plasmaUnit, sink, drumGeos, trackLink, rbox as rboxD, latheO, rod as rod2, prismZY } from './detailprops.js';
import { adder, rollerCab, topChest, wallCab, cardboardBox, woodCrate, cableReel, liftTable, steelBox, bottleJack, partsWasher, roadWheel, spillBin, wheelieBin, engineHoist, compressor, lockers, benchVise, spanner, screwdriver, mats2 } from './detailprops2.js';

const M = (color, rough = 0.5, metal = 0.2, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
let P = null;
export function palette(T) {
	if (P) return P;
	P = {
		red: M(0x9c1f17, 0.42, 0.3), redDark: M(0x5e130e, 0.5, 0.3), yellow: M(0xd9a21a, 0.42, 0.25), orange: M(0xd8681a, 0.5, 0.1),
		blue: M(0x2457a8, 0.45, 0.2), blueDark: M(0x183a70, 0.5, 0.2), green: M(0x2e6a30, 0.5, 0.1), olive: M(0x4b5a3a, 0.6, 0.3),
		steel: M(0xb8bcc0, 0.3, 0.9), stainless: M(0xc4c8cc, 0.3, 0.75), chrome: M(0xe4e4e4, 0.1, 1.0), alu: M(0xc8c8c4, 0.35, 0.85),
		dark: M(0x2a2d30, 0.55, 0.6), black: M(0x1a1a1a, 0.5, 0.2), rubber: M(0x141414, 0.9, 0.0), grey: M(0x6c7075, 0.65, 0.1),
		greyLight: M(0x9a9ea2, 0.6, 0.1), white: M(0xe8e8e4, 0.4, 0.0), wood: M(0x9a7350, 0.72, 0.0), woodDark: M(0x6a4a30, 0.75, 0.0),
		ply: M(0xc8a878, 0.8, 0.0), card: M(0xa07848, 0.92, 0.0), brass: M(0xb08d42, 0.3, 0.9), copper: M(0xb06a3a, 0.35, 0.9),
		hoseG: M(0x2e6a30, 0.55, 0.05), hoseB: M(0x1d1d1d, 0.7, 0.05), hoseR: M(0x8a1a12, 0.6, 0.05), peg: M(0x7a6a52, 0.88, 0.0),
		clear: M(0xd8e8f0, 0.15, 0.0, { transparent: true, opacity: 0.45 }), glassG: M(0x2a3a2a, 0.1, 0.2, { transparent: true, opacity: 0.75 }),
		lampOn: new THREE.MeshStandardMaterial({ color: 0x333333, emissive: 0xfff0d0, emissiveIntensity: 3, roughness: 0.3 }),
		ledG: new THREE.MeshStandardMaterial({ color: 0x113311, emissive: 0x33ff55, emissiveIntensity: 2.5 }),
		ledR: new THREE.MeshStandardMaterial({ color: 0x331111, emissive: 0xff3322, emissiveIntensity: 2.5 }),
		sign: (lines, o) => new THREE.MeshStandardMaterial({ map: T.sign(lines, o), roughness: 0.6 }),
		hazard: new THREE.MeshStandardMaterial({ map: T.hazard, roughness: 0.6 }),
		gauge: (l) => new THREE.MeshStandardMaterial({ map: T.gauge(l), roughness: 0.25 }),
	};
	return P;
}

function clean(g) {
	const n = g.index ? g.toNonIndexed() : g;
	if (!n.attributes.uv) n.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2));
	if (!n.attributes.normal) n.computeVertexNormals();
	for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k);
	return n;
}

// Collects geometry per material in a local frame (x, z, rotY), then merges everything into meshes.
export class Kit {
	constructor(parent, colliders) { this.parent = parent; this.colliders = colliders; this.buckets = new Map(); this.items = []; this.m = new THREE.Matrix4(); this.noShadow = new Set(); }
	at(x, z, rotY = 0, y = 0) { this.m.makeRotationY(rotY).setPosition(x, y, z); this.items.push({ cols: [], surface: 'metal' }); return this; }
	add(mat, geo) { geo.applyMatrix4(this.m); let b = this.buckets.get(mat); if (!b) this.buckets.set(mat, (b = [])); b.push(clean(geo)); return this; }
	box(mat, x0, y0, z0, x1, y1, z1) { return this.add(mat, boxMM(x0, y0, z0, x1, y1, z1)); }
	rbox(mat, x0, y0, z0, x1, y1, z1, r = 0.012) { return this.add(mat, new RoundedBoxGeometry(x1 - x0, y1 - y0, z1 - z0, 3, Math.min(r, (y1 - y0) / 2 - 1e-4, (x1 - x0) / 2 - 1e-4, (z1 - z0) / 2 - 1e-4)).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); }
	cyl(mat, r, h, x, y, z, axis = 'y', segs = 16, r1 = r) { return this.add(mat, cyl(r, r1, h, segs, axis).translate(x, y, z)); }
	tube(mat, pts, r, segs = 6, tub) { return this.add(mat, tube(pts, r, segs, tub)); }
	torus(mat, R, r, x, y, z, rx = 0, ry = 0, rz = 0, arc = Math.PI * 2, seg = 28) { const g = new THREE.TorusGeometry(R, r, 8, seg, arc); place(g, x, y, z, rx, ry, rz); return this.add(mat, g); }
	plane(mat, w, h, x, y, z, ry = 0, rx = 0) { const g = new THREE.PlaneGeometry(w, h); place(g, x, y, z, rx, ry, 0); this.noShadow.add(mat); return this.add(mat, g); }
	col(x0, y0, z0, x1, y1, z1, surface = 'metal') { const g = boxMM(x0, y0, z0, x1, y1, z1); g.applyMatrix4(this.m); const it = this.items[this.items.length - 1]; it.cols.push(clean(g)); it.surface = surface; return this; }
	flush() {
		for (const [mat, list] of this.buckets) {
			const mesh = new THREE.Mesh(mergeGeometries(list, false), mat);
			const flat = this.noShadow.has(mat) || mat.transparent;
			mesh.castShadow = !flat; mesh.receiveShadow = true; this.parent.add(mesh);
		}
		const ghost = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }); const out = [];
		for (const it of this.items) if (it.cols.length) { const m = new THREE.Mesh(mergeGeometries(it.cols, false), ghost); m.userData.surface = it.surface; this.parent.add(m); this.colliders.push(m); out.push(m); }
		this.buckets.clear(); this.items = [];
		return out;
	}
}

// coiled hose: n loops on a drum of radius R, axis along x, centred at (x, y, z)
// floor drain: galvanised frame, dark recess, slotted grate bars (reads as a grate, not a hole)
export function drainGrate(k, x, z, w, d) {
	const hw = w / 2, hd = d / 2, f = 0.035;
	k.box(P.black, x - hw + f, 0.0, z - hd + f, x + hw - f, 0.003, z + hd - f);
	k.rbox(P.steel, x - hw, 0.0, z - hd, x + hw, 0.014, z - hd + f, 0.004); k.rbox(P.steel, x - hw, 0.0, z + hd - f, x + hw, 0.014, z + hd, 0.004);
	k.rbox(P.steel, x - hw, 0.0, z - hd, x - hw + f, 0.014, z + hd, 0.004); k.rbox(P.steel, x + hw - f, 0.0, z - hd, x + hw, 0.014, z + hd, 0.004);
	const n = Math.round((d - 2 * f) / 0.045);
	for (let i = 0; i < n; i++) { const zz = z - hd + f + (i + 0.5) * (d - 2 * f) / n; k.box(P.dark, x - hw + f, 0.002, zz - 0.009, x + hw - f, 0.012, zz + 0.009); }
	k.box(P.dark, x - 0.006, 0.002, z - hd + f, x + 0.006, 0.0125, z + hd - f);
}
function coil(k, mat, R, r, n, w, x, y, z, axis = 'x') {
	for (let i = 0; i < n; i++) { const off = -w / 2 + (i + 0.5) * w / n; const rr = R + (i % 2) * r * 0.6; if (axis === 'x') k.torus(mat, rr, r, x + off, y, z, 0, Math.PI / 2, 0); else k.torus(mat, rr, r, x, y + off, z, Math.PI / 2, 0, 0); }
}
function wheel(k, P, r, w, x, y, z, axis = 'x') {
	k.torus(P.rubber, r - w * 0.35, w * 0.4, x, y, z, 0, axis === 'x' ? Math.PI / 2 : 0, 0, Math.PI * 2, 24);
	k.cyl(P.yellow, r * 0.62, w * 0.8, x, y, z, axis, 18);
	k.cyl(P.steel, r * 0.2, w * 1.1, x, y, z, axis, 10);
}
function caster(k, P, x, z, r = 0.05) {
	k.cyl(P.rubber, r, 0.035, x, r, z, 'x', 14); k.box(P.steel, x - 0.03, r * 0.6, z - 0.025, x + 0.03, r * 2 + 0.03, z + 0.025);
}

// ================================================================ tool stations
// opts: desk / bench positions ([x, z]) or false to leave them out, vac: build the vacuum, reelPost: free-standing hose reel
export function buildStations(group, colliders, T, st, opts = {}) {
	const P = palette(T); const k = new Kit(group, colliders);
	const O = { desk: [2.6, 11.95], bench: [-13.85, 6.0], vac: true, reelPost: false, washer: true, reel: true, trolley: true, ...opts };

	// ---- pressure washer cart (front of it faces +z, toward the hose outlet)
	if (O.washer) {
		const { x, z } = st.washerCart.pos; k.at(x, z, 0);
		// tubular chassis
		for (const s of [-1, 1]) {
			k.tube(P.dark, [[s * 0.33, 0.12, -0.5], [s * 0.33, 0.12, 0.38], [s * 0.33, 0.35, 0.5], [s * 0.3, 1.0, 0.56]], 0.022, 8, 24);
			k.tube(P.dark, [[s * 0.33, 0.12, -0.5], [s * 0.33, 0.55, -0.52]], 0.02, 8, 6);
		}
		k.tube(P.dark, [[-0.3, 1.0, 0.56], [0.3, 1.0, 0.56]], 0.022, 8, 6);
		k.cyl(P.rubber, 0.028, 0.26, -0.17, 1.0, 0.56, 'x', 12); k.cyl(P.rubber, 0.028, 0.26, 0.17, 1.0, 0.56, 'x', 12);
		k.box(P.dark, -0.33, 0.1, -0.5, 0.33, 0.14, 0.38);
		// engine/motor housing with rounded top and cooling slats
		k.box(P.yellow, -0.27, 0.14, -0.45, 0.27, 0.62, 0.05);
		k.add(P.yellow, cyl(0.27, 0.27, 0.5, 24, 'z').scale(1, 0.35, 1).translate(0, 0.62, -0.2));
		for (let i = 0; i < 7; i++) k.box(P.black, 0.271, 0.25 + i * 0.045, -0.4, 0.278, 0.27 + i * 0.045, -0.05);
		for (let i = 0; i < 7; i++) k.box(P.black, -0.278, 0.25 + i * 0.045, -0.4, -0.271, 0.27 + i * 0.045, -0.05);
		k.plane(P.sign(['HOCHDRUCK', '200 BAR'], { w: 256, h: 112 }), 0.34, 0.15, 0.2805, 0.44, -0.22, Math.PI / 2);
		k.plane(P.sign(['HOCHDRUCK', '200 BAR'], { w: 256, h: 112 }), 0.34, 0.15, -0.2805, 0.44, -0.22, -Math.PI / 2);
		// pump head, unloader valve, gauge, outlet
		k.box(P.alu, -0.14, 0.2, 0.05, 0.14, 0.38, 0.24);
		for (let i = 0; i < 3; i++) k.cyl(P.brass, 0.022, 0.05, -0.08 + i * 0.08, 0.4, 0.16, 'y', 10);
		k.cyl(P.red, 0.03, 0.06, 0.1, 0.44, 0.12, 'y', 12);
		k.cyl(P.chrome, 0.045, 0.03, -0.1, 0.48, 0.2, 'z', 18);
		k.plane(P.gauge('BAR'), 0.08, 0.08, -0.1, 0.48, 0.2155, 0);
		k.cyl(P.brass, 0.018, 0.1, 0, 0.4, 0.3, 'z', 10);
		// detergent tank, switch box, power cord
		k.add(P.clear, lathe([[0, 0], [0.09, 0], [0.1, 0.02], [0.1, 0.2], [0.05, 0.24], [0.03, 0.27], [0, 0.27]], 16).translate(0.2, 0.62, 0.22));
		k.cyl(P.blue, 0.032, 0.03, 0.2, 0.905, 0.22, 'y', 12);
		k.box(P.black, -0.26, 0.64, 0.08, -0.12, 0.76, 0.16); k.cyl(P.red, 0.022, 0.02, -0.19, 0.72, 0.17, 'z', 12); k.add(P.ledG, boxMM(-0.15, 0.73, 0.16, -0.13, 0.745, 0.165));
		// hose drum on the back of the handle
		k.cyl(P.dark, 0.2, 0.02, -0.16, 0.78, 0.42, 'x', 22); k.cyl(P.dark, 0.2, 0.02, 0.16, 0.78, 0.42, 'x', 22); k.cyl(P.steel, 0.025, 0.4, 0, 0.78, 0.42, 'x', 10);
		coil(k, P.hoseB, 0.135, 0.012, 9, 0.3, 0, 0.78, 0.42, 'x');
		k.tube(P.dark, [[0.17, 0.78, 0.42], [0.24, 0.78, 0.42], [0.24, 0.7, 0.42], [0.3, 0.7, 0.42]], 0.01, 6, 12);
		// lance holster on the side (the washer gun rests here)
		k.tube(P.dark, [[0.33, 0.62, 0.3], [0.38, 0.65, 0.25], [0.38, 1.0, 0.25]], 0.012, 6, 10);
		k.cyl(P.black, 0.03, 0.12, 0.38, 1.0, 0.25, 'y', 12);
		// big rear wheels, front caster
		wheel(k, P, 0.19, 0.08, -0.42, 0.19, -0.32); wheel(k, P, 0.19, 0.08, 0.42, 0.19, -0.32);
		k.cyl(P.steel, 0.02, 0.92, 0, 0.19, -0.32, 'x', 8);
		caster(k, P, 0, 0.32, 0.06);
		k.col(-0.5, 0, -0.55, 0.5, 1.05, 0.62);
		st.washerCart.outlet = st.washerCart.pos.clone().add(new THREE.Vector3(0, 0.36, 0.32));
		st.washer.pos.set(x + 0.38, 1.12, z + 0.25); st.washer.rotY = Math.PI / 2; st.washer.rotX = -Math.PI / 2;
	}

	// ---- wall hose reel (wall at -x, reel faces +x)
	if (O.reel) {
		const { x, y, z } = st.hoseReel.pos; k.at(x, z, 0);
		if (O.reelPost) { k.box(P.dark, -0.34, 0, -0.12, -0.2, y + 1.7, 0.12); k.box(P.dark, -0.5, 0, -0.3, -0.04, 0.04, 0.3); k.col(-0.5, 0, -0.3, -0.04, y + 1.7, 0.3); }
		k.box(P.red, -0.2, y - 0.45, -0.3, -0.16, y + 0.35, 0.3);
		for (const dz of [-0.24, 0.24]) for (const dy of [-0.38, 0.28]) k.cyl(P.steel, 0.012, 0.02, -0.15, y + dy, dz, 'x', 8);
		k.tube(P.red, [[-0.16, y - 0.3, -0.22], [0.0, y - 0.25, -0.22], [0.05, y, -0.22]], 0.025, 8, 10);
		k.tube(P.red, [[-0.16, y - 0.3, 0.22], [0.0, y - 0.25, 0.22], [0.05, y, 0.22]], 0.025, 8, 10);
		for (const dz of [-0.2, 0.2]) { k.cyl(P.red, 0.34, 0.02, 0.06, y, dz, 'z', 28); k.cyl(P.redDark, 0.06, 0.04, 0.06, y, dz + Math.sign(dz) * 0.02, 'z', 14); }
		for (let i = 0; i < 6; i++) for (const dz of [-0.21, 0.21]) { const sp = boxMM(-0.012, 0, -0.006, 0.012, 0.32, 0.006); place(sp, 0.06, y, dz, 0, 0, i / 6 * Math.PI * 2); k.add(P.red, sp); }
		k.cyl(P.steel, 0.05, 0.42, 0.06, y, 0, 'z', 12);
		for (let i = 0; i < 10; i++) { const off = -0.18 + (i + 0.5) * 0.036; k.torus(P.hoseG, 0.23 + (i % 2) * 0.01, 0.016, 0.06, y, off, 0, 0, 0); }
		k.tube(P.steel, [[0.06, y, 0.22], [0.06, y, 0.32], [0.2, y + 0.15, 0.32]], 0.012, 6, 8); k.cyl(P.black, 0.02, 0.08, 0.2, y + 0.19, 0.32, 'y', 10);
		// supply pipe and valve
		k.cyl(P.steel, 0.025, 2.2, -0.12, y + 1.4, -0.35, 'y', 10);
		k.tube(P.steel, [[-0.12, y + 0.3, -0.35], [-0.12, y + 0.05, -0.35], [0.0, y, -0.28], [0.06, y, -0.22]], 0.02, 8, 12);
		k.torus(P.blue, 0.07, 0.01, -0.03, y + 0.32, -0.35, Math.PI / 2, 0, 0); k.cyl(P.brass, 0.03, 0.1, -0.12, y + 0.3, -0.35, 'y', 10);
		// hook where the hose gun hangs
		k.box(P.dark, -0.18, y - 0.4, 0.46, -0.15, y - 0.25, 0.56); k.tube(P.dark, [[-0.15, y - 0.3, 0.51], [0.0, y - 0.32, 0.51], [0.02, y - 0.26, 0.51]], 0.01, 6, 8);
		k.plane(P.sign(['WASSER', 'WASCHPLATZ'], { bg: '#1d5ea8', fg: '#ffffff', w: 256, h: 128 }), 0.5, 0.25, -0.155, y + 0.62, 0, Math.PI / 2);
		// floor drain gully under the reel
		drainGrate(k, 0.3, 0, 0.6, 0.8);
		k.col(-0.2, y - 0.5, -0.38, 0.4, y + 0.38, 0.38);
		st.hoseReel.outlet = st.hoseReel.pos.clone().add(new THREE.Vector3(0.2, 0.19, 0.32));
		st.hose.pos.set(x + 0.02, y - 0.34, z + 0.51); st.hose.rotY = Math.PI / 2;
	}

	// ---- cleaning trolley
	if (O.trolley) {
		const { x, z } = st.trolley.pos; k.at(x, z, 0);
		for (const y of [0.2, 0.9]) { k.box(P.greyLight, -0.45, y - 0.03, -0.32, 0.45, y, 0.32); k.box(P.greyLight, -0.45, y, -0.32, 0.45, y + 0.04, -0.3); k.box(P.greyLight, -0.45, y, 0.3, 0.45, y + 0.04, 0.32); k.box(P.greyLight, -0.45, y, -0.32, -0.43, y + 0.04, 0.32); k.box(P.greyLight, 0.43, y, -0.32, 0.45, y + 0.04, 0.32); }
		for (const [px, pz] of [[-0.42, -0.29], [0.42, -0.29], [-0.42, 0.29], [0.42, 0.29]]) { k.cyl(P.greyLight, 0.02, 0.75, px, 0.55, pz, 'y', 8); caster(k, P, px, pz); }
		k.tube(P.grey, [[-0.45, 0.85, -0.25], [-0.6, 0.98, -0.25], [-0.6, 0.98, 0.25], [-0.45, 0.85, 0.25]], 0.018, 8, 16);
		// mop bucket with wringer on the lower shelf
		k.add(P.yellow, lathe([[0, 0], [0.15, 0], [0.18, 0.3], [0.17, 0.3], [0.14, 0.02], [0, 0.02]], 18).translate(-0.18, 0.2, 0));
		k.add(P.clear, cyl(0.16, 0.16, 0.01, 18).translate(-0.18, 0.44, 0));
		k.box(P.grey, -0.31, 0.5, -0.1, -0.05, 0.6, 0.1); k.tube(P.steel, [[-0.18, 0.6, 0], [-0.18, 0.85, 0.05], [-0.3, 1.0, 0.05]], 0.012, 6, 8);
		// cloths and spare bottles
		k.box(P.blue, 0.05, 0.2, -0.25, 0.4, 0.26, -0.05); k.box(P.blue, 0.08, 0.26, -0.22, 0.36, 0.29, -0.08);
		for (let i = 0; i < 3; i++) { k.add([P.green, P.orange, P.white][i], lathe([[0, 0], [0.045, 0], [0.045, 0.16], [0.02, 0.2], [0.015, 0.23], [0, 0.23]], 12).translate(0.12 + i * 0.1, 0.2, 0.15)); k.cyl(P.black, 0.016, 0.03, 0.12 + i * 0.1, 0.445, 0.15, 'y', 8); }
		// top shelf: labelled tray positions for the foam sprayer and degreaser
		k.box(P.black, -0.3, 0.94, -0.28, 0.3, 0.95, 0.28);
		k.plane(P.sign(['SCHAUM | ENTFETTER'], { bg: '#22282b', fg: '#e8a714', w: 256, h: 64 }), 0.5, 0.12, 0, 0.83, 0.325, 0);
		k.col(-0.62, 0, -0.34, 0.47, 1.0, 0.34);
		st.foam.pos.set(x - 0.15, 1.08, z - 0.05); st.foam.rotY = 0.3;
		st.degreaser.pos.set(x + 0.18, 1.08, z + 0.05); st.degreaser.rotY = -0.4;
		if (st.sootgel) { st.foam.pos.set(x - 0.25, 1.08, z - 0.05); st.degreaser.pos.set(x + 0.02, 1.08, z + 0.05); st.sootgel.pos.set(x + 0.28, 1.08, z - 0.02); st.sootgel.rotY = 0.2; }
	}

	// ---- wet and dry vacuum on a dolly
	if (O.vac) {
		const { x, z } = st.vacUnit.pos; k.at(x, z, 0);
		k.box(P.dark, -0.36, 0.1, -0.36, 0.36, 0.14, 0.36); for (const [px, pz] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) caster(k, P, px, pz, 0.05);
		k.add(P.stainless, lathe([[0, 0.14], [0.27, 0.14], [0.3, 0.18], [0.3, 0.7], [0.31, 0.72], [0.3, 0.74], [0, 0.74]], 28));
		for (const y of [0.3, 0.55]) k.torus(P.chrome, 0.302, 0.006, 0, y, 0, Math.PI / 2, 0, 0);
		k.add(P.black, lathe([[0, 0.74], [0.31, 0.74], [0.31, 0.8], [0.26, 0.9], [0.12, 0.95], [0, 0.96]], 28));
		k.box(P.black, -0.06, 0.95, -0.08, 0.06, 1.0, 0.08); k.add(P.ledR, boxMM(-0.015, 1.0, 0.02, 0.015, 1.005, 0.05)); k.cyl(P.yellow, 0.025, 0.02, 0, 1.0, -0.04, 'y', 10);
		for (const s of [-1, 1]) k.box(P.yellow, s * 0.31, 0.68, -0.05, s * 0.36, 0.78, 0.05);
		// push handle and accessory rack
		for (const s of [-1, 1]) k.tube(P.dark, [[s * 0.25, 0.14, -0.36], [s * 0.25, 0.9, -0.42], [s * 0.25, 1.15, -0.42]], 0.018, 8, 12);
		k.tube(P.dark, [[-0.25, 1.15, -0.42], [0.25, 1.15, -0.42]], 0.018, 8, 4); k.cyl(P.rubber, 0.025, 0.3, 0, 1.15, -0.42, 'x', 12);
		for (const s of [-1, 1]) { k.cyl(P.grey, 0.02, 0.5, s * 0.14, 0.55, -0.45, 'y', 10); k.box(P.black, s * 0.14 - 0.06, 0.28, -0.47, s * 0.14 + 0.06, 0.32, -0.43); }
		// hose inlet and coiled spare hose, cable wrap
		k.cyl(P.black, 0.05, 0.1, 0.3, 0.5, 0, 'x', 14);
		coil(k, P.grey, 0.16, 0.02, 3, 0.08, 0, 0.98, 0, 'y');
		k.torus(P.black, 0.12, 0.008, 0, 0.6, -0.36, 0, 0, 0);
		k.plane(P.sign(['NASS | TROCKEN', 'SAUGER'], { bg: '#1d5ea8', fg: '#ffffff', w: 256, h: 128 }), 0.24, 0.12, 0, 0.45, 0.303, 0);
		k.col(-0.4, 0, -0.5, 0.4, 1.2, 0.4);
		st.vacUnit.outlet = st.vacUnit.pos.clone().add(new THREE.Vector3(0.35, 0.5, 0));
		st.vacuum.pos.set(x - 0.14, 1.24, z - 0.47); st.vacuum.rotY = Math.PI; st.vacuum.rotX = -Math.PI / 2;
	}

	// ---- inspection desk by the doors (flashlight on its charging dock)
	if (O.desk) {
		const [cx, cz] = O.desk; k.at(cx, cz, 0);
		k.rbox(P.dark, -0.6, 0.76, -0.38, 0.6, 0.8, 0.38, 0.016);
		{ const A = adder(k, (g) => g.rotateY(Math.PI / 2).translate(0.38, 0, 0)); rollerCab(A, P, { w: 0.7, d: 0.4, h: 0.76, n: 3, body: P.grey, front: P.greyLight, casters: false, mat: false }); }
		for (const [px, pz] of [[-0.56, -0.34], [-0.56, 0.34]]) { k.cyl(P.dark, 0.022, 0.74, px, 0.39, pz, 'y', 14); k.cyl(P.rubber, 0.026, 0.02, px, 0.01, pz, 'y', 14); }
		k.cyl(P.dark, 0.016, 0.68, -0.56, 0.14, 0, 'z', 10);
		// charging dock
		k.box(P.black, -0.32, 0.8, -0.12, -0.08, 0.84, 0.06); k.box(P.black, -0.32, 0.8, -0.12, -0.08, 0.9, -0.1);
		k.add(P.ledG, boxMM(-0.3, 0.86, -0.101, -0.28, 0.875, -0.099)); k.add(P.ledG, boxMM(-0.26, 0.86, -0.101, -0.24, 0.875, -0.099));
		// clipboard with the work order, binder, mug, hard hat, glasses, desk lamp
		k.box(P.woodDark, 0.05, 0.8, -0.05, 0.3, 0.808, 0.3); k.box(P.steel, 0.13, 0.808, 0.26, 0.22, 0.818, 0.29);
		k.plane(P.sign(['ARBEITSAUFTRAG', 'PZ VIII MAUS'], { bg: '#e8e4d8', fg: '#22282b', w: 256, h: 320 }), 0.22, 0.3, 0.175, 0.81, 0.12, 0, -Math.PI / 2);
		k.box(P.blue, 0.32, 0.8, -0.3, 0.38, 1.08, -0.06); k.box(P.red, 0.39, 0.8, -0.3, 0.45, 1.05, -0.08);
		k.add(P.white, lathe([[0, 0], [0.04, 0], [0.042, 0.1], [0.037, 0.1], [0.035, 0.005], [0, 0.005]], 14).translate(-0.45, 0.8, 0.2)); k.torus(P.white, 0.025, 0.006, -0.405, 0.85, 0.2, 0, 0, Math.PI / 2, Math.PI);
		k.add(P.yellow, lathe([[0, 0.17], [0.1, 0.14], [0.14, 0.06], [0.15, 0.0], [0.18, 0.0], [0.18, -0.01], [0, -0.01]], 20).translate(-0.4, 0.81, -0.2));
		k.box(P.black, -0.08, 0.8, 0.25, 0.04, 0.815, 0.3);
		k.cyl(P.dark, 0.07, 0.02, 0.5, 0.81, 0.25, 'y', 16); k.tube(P.dark, [[0.5, 0.82, 0.25], [0.48, 1.15, 0.2], [0.35, 1.25, 0.12]], 0.01, 6, 10);
		k.add(P.dark, lathe([[0.0, 0], [0.07, -0.06], [0.07, -0.07], [0, -0.02]], 16).translate(0.33, 1.26, 0.11)); k.cyl(P.lampOn, 0.05, 0.005, 0.33, 1.19, 0.11, 'y', 14);
		k.col(-0.6, 0, -0.38, 0.6, 0.82, 0.38);
		st.flashlight.pos.set(cx - 0.2, 0.875, cz - 0.03); st.flashlight.rotY = 0;
	}

	// ---- workbench along the west wall with tool wall, vise and brush rack
	if (O.bench) {
		const [bx, bz] = O.bench; k.at(bx, bz, 0);
		const hd = 2.6;
		const A = adder(k); const Y2 = mats2();
		k.rbox(P.wood, -0.55, 0.86, -hd, 0.55, 0.92, hd, 0.014);
		for (let i = 0; i < 11; i++) k.add(P.woodDark, boxMM(-0.55, 0.862, -hd + 0.02 + i * 0.47, 0.55, 0.918, -hd + 0.024 + i * 0.47).translate(0.001, 0, 0));
		k.rbox(P.dark, -0.53, 0.8, -hd + 0.02, 0.53, 0.86, hd - 0.02, 0.006);
		for (const pz of [-hd + 0.06, 0, hd - 0.06]) for (const px of [-0.5, 0.5]) { k.rbox(P.dark, px - 0.03, 0.03, pz - 0.03, px + 0.03, 0.8, pz + 0.03, 0.008); k.add(P.rubber, rboxD(px - 0.045, 0, pz - 0.045, px + 0.045, 0.03, pz + 0.045, 0.008)); }
		for (const pz of [-hd + 0.06, 0, hd - 0.06]) for (const px of [-0.5, 0.5]) for (const e of [-1, 1]) if (Math.abs(pz + e * 0.25) < hd) k.add(P.dark, rod2([px, 0.55, pz + e * 0.03], [px, 0.79, pz + e * 0.25], 0.012, 6));
		k.rbox(P.dark, -0.5, 0.12, -hd + 0.06, 0.5, 0.15, hd - 0.06, 0.004);
		for (let i = 0; i < 10; i++) k.add(P.ply, rboxD(-0.48, 0.15, -hd + 0.09 + i * 0.5, 0.48, 0.168, -hd + 0.585 + i * 0.5, 0.004));
		// drawer unit under the top, drawers toward +x
		rollerCab(adder(k, (g) => g.rotateY(Math.PI / 2).translate(0.03, 0.165, -1.1)), P, { w: 1.0, d: 0.9, h: 0.635, n: 4, casters: false, mat: false });
		// bench vise on the front right
		benchVise(A, P, 0.36, 0.92, 1.5);
		// pegboard: perforated hardboard on a frame, with hooks, spanners, screwdrivers, a hammer and pliers
		k.add(Y2.pegboard, boxMM(-1.06, 1.05, -hd + 0.1, -1.045, 2.25, hd - 0.1));
		for (const [y0, y1] of [[1.02, 1.05], [2.25, 2.28]]) k.rbox(P.woodDark, -1.07, y0, -hd + 0.08, -1.03, y1, hd - 0.08, 0.006);
		for (const pz of [-hd + 0.08, hd - 0.08]) k.rbox(P.woodDark, -1.07, 1.02, pz - 0.02, -1.03, 2.28, pz + 0.02, 0.006);
		for (let i = 0; i < 8; i++) { const z = -2.2 + i * 0.16, l = 0.2 + i * 0.025; k.add(P.chrome, rod2([-1.045, 1.97, z], [-1.0, 1.98, z], 0.003, 5)); spanner(A, P, -1.02, 1.985, z, l); }
		for (let i = 0; i < 6; i++) { const z = -0.6 + i * 0.12; screwdriver(A, [P.red, P.yellow, P.blue][i % 3], P, -1.02, 1.7, z, 0.18 + (i % 3) * 0.04); }
		k.rbox(P.dark, -1.045, 1.71, -0.66, -0.99, 1.73, 0.08, 0.004);
		// hammer and pliers
		k.add(P.woodDark, latheO([[0, 0], [0.013, 0], [0.016, 0.1], [0.013, 0.3], [0, 0.3]], 8).translate(-1.015, 1.35, 0.5));
		k.add(P.dark, rboxD(-1.04, 1.64, 0.43, -0.99, 1.68, 0.57, 0.008)); k.add(P.chrome, rod2([-1.045, 1.69, 0.5], [-1.0, 1.7, 0.5], 0.003, 5));
		for (const s2 of [-1, 1]) { k.add(Y2.grip, rod2([-1.02, 1.42, 0.7 + s2 * 0.006], [-1.02, 1.6, 0.7 + s2 * 0.03], 0.008, 6)); k.add(P.dark, rod2([-1.02, 1.6, 0.7 + s2 * 0.03], [-1.02, 1.68, 0.7], 0.007, 6)); }
		// air hose reel
		k.add(P.red, latheO([[0.05, -0.04], [0.15, -0.04], [0.155, -0.03], [0.07, -0.03], [0.07, 0.03], [0.155, 0.03], [0.15, 0.04], [0.05, 0.04]], 24, 'x').translate(-0.97, 1.8, 1.4));
		k.add(P.hoseB || P.black, latheO([[0.075, -0.028], [0.13, -0.028], [0.13, 0.028], [0.075, 0.028]], 24, 'x').translate(-0.97, 1.8, 1.4)); k.rbox(P.dark, -1.04, 1.7, 1.32, -0.99, 1.9, 1.48, 0.006);
		// shelf above: board on steel brackets, jars with lids
		k.rbox(P.woodDark, -1.05, 2.3, -hd + 0.1, -0.8, 2.33, hd - 0.1, 0.006);
		for (const pz of [-2.4, -1.2, 0, 1.2, 2.4]) { k.add(P.dark, boxMM(-1.045, 2.1, pz - 0.012, -1.035, 2.3, pz + 0.012)); k.add(P.dark, rod2([-1.04, 2.12, pz], [-0.84, 2.295, pz], 0.008, 6)); k.add(P.dark, boxMM(-1.04, 2.285, pz - 0.012, -0.82, 2.3, pz + 0.012)); }
		const r = rng(41); for (let i = 0; i < 14; i++) { const z = -2.3 + i * 0.34 + r() * 0.05; const h = 0.12 + r() * 0.1; k.add([P.clear, P.glassG, P.orange, P.blue][i % 4], latheO([[0, 0], [0.042, 0], [0.045, 0.01], [0.045, h - 0.02], [0.035, h - 0.01], [0, h - 0.01]], 14).translate(-0.93, 2.33, z)); k.add([P.red, P.dark, P.white][i % 3], cyl(0.036, 0.036, 0.022, 14).translate(-0.93, 2.33 + h - 0.001, z)); }
		for (const pz of [-1.6, 0.6]) { k.rbox(P.dark, -1.0, 2.0, pz - 0.6, -0.9, 2.04, pz + 0.6, 0.008); k.add(P.lampOn, boxMM(-0.97, 1.995, pz - 0.55, -0.93, 2.0, pz + 0.55)); for (const e of [-1, 1]) k.add(P.dark, rod2([-0.95, 2.04, pz + e * 0.5], [-0.95, 2.3, pz + e * 0.5], 0.003, 4)); }
		// brush rack, cloth tray, polish shelf on the bench
		k.box(P.dark, -0.5, 0.92, -2.45, -0.44, 1.5, -2.05); for (const pz of [-2.38, -2.12]) k.tube(P.chrome, [[-0.44, 1.35, pz], [-0.3, 1.36, pz], [-0.28, 1.42, pz]], 0.008, 6, 8);
		k.box(P.grey, -0.15, 0.92, -0.38, 0.25, 0.95, 0.02); k.box(P.grey, -0.15, 0.95, -0.38, 0.25, 0.97, -0.36); k.box(P.grey, -0.15, 0.95, 0.0, 0.25, 0.97, 0.02);
		k.box(P.black, 0.2, 0.92, 0.45, 0.45, 0.93, 0.75);
		k.plane(P.sign(['BÜRSTEN | TÜCHER | POLITUR'], { bg: '#22282b', fg: '#e8a714', w: 512, h: 96 }), 1.6, 0.28, -1.035, 2.5, -0.6, Math.PI / 2);
		// marked tool spots (shadow board style): rubber mat with a yellow border and a label on the bench edge
		const spot = (x0, z0, x1, z1, label) => {
			k.box(P.rubber, x0, 0.92, z0, x1, 0.926, z1);
			for (const [a, b, c, d] of [[x0, z0, x1, z0 + 0.015], [x0, z1 - 0.015, x1, z1], [x0, z0, x0 + 0.015, z1], [x1 - 0.015, z0, x1, z1]]) k.box(P.yellow, a, 0.92, b, c, 0.929, d);
			k.plane(P.sign([label], { bg: '#e8a714', fg: '#1a1a1a', w: 256, h: 64 }), Math.min(0.42, z1 - z0), 0.06, 0.556, 0.89, (z0 + z1) / 2, Math.PI / 2);
		};
		spot(-0.05, -1.32, 0.42, -0.78, 'KLEINE BÜRSTE');
		spot(-0.2, -0.43, 0.3, 0.07, 'TUCH');
		spot(0.14, 0.38, 0.52, 0.82, 'POLITUR');
		k.plane(P.sign(['GROSSE BÜRSTE'], { bg: '#e8a714', fg: '#1a1a1a', w: 256, h: 64 }), 0.36, 0.09, -0.435, 1.55, -2.25, Math.PI / 2);
		k.col(-0.55, 0, -hd, 0.55, 0.92, hd, 'wood');
		st.brushL.pos.set(bx - 0.32, 1.9, bz - 2.25); st.brushL.rotY = -Math.PI / 2; st.brushL.rotX = -Math.PI / 2 + 0.06;
		st.brushS.pos.set(bx + 0.15, 0.96, bz - 1.05); st.brushS.rotY = -0.3;
		st.cloth.pos.set(bx + 0.05, 0.99, bz - 0.18); st.cloth.rotY = 0.4;
		st.polish.pos.set(bx + 0.32, 0.98, bz + 0.6); st.polish.rotY = 0;
	}
	const table = O.repair ? buildRepairBay(k, P, st, ...O.repair) : null;
	const cols = k.flush();
	if (table) { group.add(table.plate); cols.table = table; }
	return cols;
}

// ================================================================ repair bay: cutting table with plasma cutter, MIG welder,
// tool cabinet with angle grinder, template kit and primer. x, z: centre; rotY 0 means the table front faces +z.
function buildRepairBay(k, P, st, x, z, rotY = 0) {
	const c = Math.cos(rotY), s = Math.sin(rotY);
	const W = (lx, ly, lz) => new THREE.Vector3(x + lx * c + lz * s, ly, z - lx * s + lz * c);
	k.at(x, z, rotY);
	// cutting table: frame, slat grid, water tray, stock plate rests on the slats
	const tw = 1.4, td = 0.9, th = 0.82;
	for (const sz of [-1, 1]) k.rbox(P.dark, -tw / 2, th - 0.2, sz * td / 2 - 0.04 * (sz > 0 ? 1 : 0), tw / 2, th - 0.02, sz * td / 2 + 0.04 * (sz < 0 ? 1 : 0), 0.004);
	for (const sx of [-1, 1]) k.rbox(P.dark, sx * tw / 2 - (sx > 0 ? 0.04 : 0), th - 0.2, -td / 2, sx * tw / 2 + (sx < 0 ? 0.04 : 0), th - 0.02, td / 2, 0.004);
	for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
		const lx = px * (tw / 2 - 0.05), lz = pz * (td / 2 - 0.05);
		k.rbox(P.dark, lx - 0.03, 0.02, lz - 0.03, lx + 0.03, th - 0.2, lz + 0.03, 0.005);
		k.add(P.steel, cyl(0.045, 0.045, 0.012, 12).translate(lx, 0.006, lz)); k.add(P.steel, cyl(0.008, 0.008, 0.05, 6).translate(lx, 0.035, lz));
	}
	for (const pz of [-1, 1]) k.add(P.dark, rod2([-tw / 2 + 0.05, 0.3, pz * (td / 2 - 0.05)], [tw / 2 - 0.05, 0.3, pz * (td / 2 - 0.05)], 0.018));
	for (const px of [-1, 1]) k.add(P.dark, rod2([px * (tw / 2 - 0.05), 0.3, -td / 2 + 0.05], [px * (tw / 2 - 0.05), 0.3, td / 2 - 0.05], 0.018));
	k.rbox(P.grey, -tw / 2 + 0.06, 0.32, -td / 2 + 0.06, tw / 2 - 0.06, 0.34, td / 2 - 0.06, 0.004);
	k.box(P.black, -tw / 2 + 0.04, th - 0.19, -td / 2 + 0.04, tw / 2 - 0.04, th - 0.12, td / 2 - 0.04);
	// replaceable saw-tooth slats, worn and slag-crusted on the top edge
	for (let i = 0; i < 12; i++) {
		const lx = -tw / 2 + 0.08 + i * (tw - 0.16) / 11, pts = []; const n = 14, L = td - 0.08;
		for (let j = 0; j <= n; j++) { const zz = -L / 2 + j * L / n; pts.push([zz, th - (j % 2 ? 0.0 : 0.018)]); }
		pts.push([L / 2, th - 0.12], [-L / 2, th - 0.12]);
		k.add(i % 4 === 1 ? P.dark : P.steel, prismZY(pts, lx - 0.003, lx + 0.003));
	}
	k.add(P.black, cyl(0.02, 0.02, 0.06, 10, 'z').translate(tw / 2 - 0.12, th - 0.17, td / 2 + 0.02));
	k.plane(P.sign(['BRENNSCHNEIDTISCH'], { bg: '#22282b', fg: '#e8a714', w: 512, h: 96 }), 0.7, 0.13, 0, th - 0.05, td / 2 + 0.002, 0);
	k.col(-tw / 2, 0, -td / 2, tw / 2, th, td / 2);
	// plasma cutter unit beside the table
	k.at(x, z, rotY);
	plasmaUnit(k, P, tw / 2 + 0.1, P.sign(['PLASMA 60'], { bg: '#1d3d64', fg: '#ffffff', w: 256, h: 64 }));
	k.col(tw / 2 + 0.1, 0, -0.25, tw / 2 + 0.55, 0.75, 0.2);
	st.plasmaUnit = { pos: W(tw / 2 + 0.33, 0, 0), outlet: W(tw / 2 + 0.33, 0.3, 0.21) };
	st.plasma = { pos: W(tw / 2 + 0.6, 0.66, 0.0), rotY: rotY + Math.PI / 2, rotX: -Math.PI / 2 + 0.1 };
	// MIG welder on its cart with a gas bottle
	const wx = -tw / 2 - 0.75;
	migWelder(k, P, wx, P.sign(['MIG/MAG 250'], { bg: '#5e130e', fg: '#ffffff', w: 256, h: 64 }));
	k.col(wx - 0.32, 0, -0.42, wx + 0.32, 1.45, 0.34);
	st.welderUnit = { pos: W(wx, 0, 0), outlet: W(wx, 0.5, 0.27) };
	st.welder = { pos: W(wx + 0.34, 0.68, 0.0), rotY: rotY - Math.PI / 2, rotX: -Math.PI / 2 + 0.15 };
	// tool cabinet: grinder, template kit, primer
	const cx = -tw / 2 - 0.2, cz = -td / 2 - 0.55;
	rollerCab(adder(k, (g) => g.translate(cx, 0, cz)), P, { w: 0.9, d: 0.5, h: 0.85, n: 3, body: P.greyLight, front: P.grey, casters: false, header: 0.08, mat: true });
	k.add(P.dark, rboxD(cx - 0.47, 0.85, cz - 0.27, cx + 0.47, 0.88, cz + 0.27, 0.006));
	k.plane(P.sign(['SCHLEIFEN | SCHABLONE | GRUNDIERUNG'], { bg: '#e8a714', fg: '#1a1a1a', w: 512, h: 64 }), 0.7, 0.055, cx - 0.04, 0.765, cz + 0.264, 0);
	k.col(cx - 0.47, 0, cz - 0.27, cx + 0.47, 0.88, cz + 0.27);
	st.grinder = { pos: W(cx - 0.25, 0.93, cz), rotY: rotY + 0.4 };
	st.template = { pos: W(cx + 0.05, 0.89, cz + 0.02), rotY: rotY - 0.2 };
	st.primer = { pos: W(cx + 0.32, 0.88, cz - 0.05), rotY };
	st.patch = { pos: W(0, th + 0.032, 0.05), rotY };
	// the stock plate on the table: its own mesh, so the marking and the cut can be aimed at
	const plate = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.02, 0.5, 2, 0.004), new THREE.MeshStandardMaterial({ color: 0x8a8d90, roughness: 0.45, metalness: 0.85 }));
	plate.position.copy(W(0, th + 0.01, 0.05)); plate.rotation.y = rotY; plate.castShadow = true; plate.receiveShadow = true;
	return { plate, top: th + 0.02, center: W(0, th + 0.02, 0.05), rotY };
}

// ================================================================ hall dressing
export function buildDressing(group, colliders, T) {
	const P = palette(T); const k = new Kit(group, colliders);
	const r = rng(77);

	// red tool cabinets with a wall hutch on the west wall (fronts toward +x)
	for (const z of [9.4, 10.4]) { k.at(-14.225, z, Math.PI / 2); rollerCab(adder(k), P, { w: 0.88, d: 0.74, h: 1.05, n: 6 }); k.col(-0.45, 0, -0.375, 0.45, 1.05, 0.375); }
	k.at(-14.4, 9.9, Math.PI / 2); { const A = adder(k); wallCab(A, P, { w: 1.8, d: 0.4, y0: 1.15, h: 0.75 }); for (const s of [-1, 1]) A(P.dark, rboxD(s * 0.86 - 0.02, 1.05, -0.2, s * 0.86 + 0.02, 1.15, 0.0, 0.004)); }
	k.col(-0.9, 1.05, -0.2, 0.9, 1.9, 0.2);
	// wooden crates in the south-west corner
	for (const [x, z, y, s] of [[-12, -16, 0, 1.1], [-10.7, -16.2, 0, 1.0], [-11.5, -16.1, 1.1, 0.9], [-12.2, -14.6, 0, 0.8]]) {
		k.at(x, z, 0); woodCrate(adder(k), P, -s / 2, y, -s / 2, s / 2, y + s, s / 2); k.col(-s / 2, y, -s / 2, s / 2, y + s, s / 2, 'wood');
	}
	// hydraulic bottle jacks and a scissor lift table with a steel parts box
	for (const [x, z, ry] of [[2.6, -3.0, 0.3], [-2.6, 2.6, 2.2], [-2.6, 0.2, -1.1]]) { k.at(x, z, ry); bottleJack(adder(k), P); k.col(-0.12, 0, -0.1, 0.16, 0.58, 0.1); }
	k.at(6.1, -2.8, 0); { const A = adder(k); liftTable(A, P, 0.6); steelBox(A, P, -0.4, 0.6, -0.3, 0.4, 0.25, 0.3); }
	k.col(-0.6, 0, -0.4, 0.6, 0.85, 0.4);

	// rolling tool chests
	for (const [x, z, ry] of [[6.2, -6.4, -0.3], [-6.4, 9.6, 0.4], [13.6, -2.6, -Math.PI / 2]]) {
		k.at(x, z, ry);
		const A = adder(k); rollerCab(A, P, { w: 0.82, d: 0.6, h: 1.0, n: 6 }); topChest(A, P, { w: 0.8, d: 0.42, y: 1.0, h: 0.42, z0: -0.08 });
		A(P.black, boxMM(-0.2, 1.42, 0.0, 0.05, 1.46, 0.18)); A(P.chrome, cyl(0.01, 0.01, 0.25, 8, 'x').translate(0.2, 1.43, 0.08));
		k.col(-0.45, 0, -0.32, 0.45, 1.44, 0.32);
	}

	// air compressor on the east wall
	{
		k.at(13.9, 3.4, -Math.PI / 2);
		compressor(adder(k), P); k.plane(P.gauge('BAR'), 0.06, 0.06, -0.2, 1.0, 0.23, 0);
		k.col(-0.62, 0, -0.3, 0.62, 1.05, 0.3);
	}

	// welding cart with gas bottles
	{
		k.at(13.7, 6.4, -Math.PI / 2);
		k.box(P.dark, -0.3, 0.1, -0.25, 0.3, 0.14, 0.25); k.box(P.dark, -0.3, 0.75, -0.25, 0.3, 0.78, 0.25);
		for (const [px, pz] of [[-0.28, -0.23], [0.28, -0.23], [-0.28, 0.23], [0.28, 0.23]]) k.cyl(P.dark, 0.015, 0.68, px, 0.44, pz, 'y', 6);
		k.box(P.blue, -0.22, 0.78, -0.2, 0.22, 1.1, 0.2); k.plane(P.gauge('A'), 0.1, 0.1, 0, 0.98, 0.201, 0); k.cyl(P.black, 0.025, 0.03, 0.12, 0.86, 0.215, 'z', 12);
		wheel(k, P, 0.12, 0.05, -0.34, 0.12, -0.15); wheel(k, P, 0.12, 0.05, 0.34, 0.12, -0.15);
		for (const [px, col] of [[-0.12, P.olive], [0.12, P.greyLight]]) { k.add(col, lathe([[0, 0], [0.11, 0], [0.11, 1.15], [0.08, 1.25], [0.03, 1.3], [0, 1.3]], 18).translate(px, 0.14, -0.38)); k.cyl(P.brass, 0.025, 0.08, px, 1.48, -0.38, 'y', 10); }
		k.tube(P.black, [[-0.1, 1.5, -0.35], [0.0, 1.3, -0.1], [0.2, 0.85, 0.15]], 0.008, 6, 12);
		coil(k, P.black, 0.15, 0.01, 4, 0.05, 0.31, 0.6, 0, 'x');
		k.col(-0.4, 0, -0.52, 0.4, 1.55, 0.28);
	}

	// pallet racking along the north wall with crates, boxes and drums
	{
		for (let bay = 0; bay < 3; bay++) {
			const x0 = -7.5 + bay * 2.8; k.at(x0, -19.0, 0);
			for (const px of [0, 2.7]) for (const pz of [-0.45, 0.45]) k.box(P.blue, px - 0.04, 0, pz - 0.04, px + 0.04, 4.2, pz + 0.04);
			for (const px of [0, 2.7]) for (let i = 0; i < 8; i++) { const y = 0.3 + i * 0.5; const d = boxMM(-0.012, -0.012, -0.45, 0.012, 0.012, 0.45); place(d, px, y + 0.25, 0, (i % 2 ? 1 : -1) * 0.5, 0, 0); k.add(P.blue, d); }
			for (const y of [0.12, 1.5, 2.9]) for (const pz of [-0.45, 0.45]) k.box(P.orange, 0.04, y, pz - 0.05, 2.66, y + 0.1, pz + 0.05);
			for (const y of [0.22, 1.6, 3.0]) {
				for (let p = 0; p < 2; p++) {
					const px = 0.15 + p * 1.25;
					for (let s = 0; s < 3; s++) k.box(P.woodDark, px, y, -0.4 + s * 0.38, px + 1.15, y + 0.025, -0.32 + s * 0.38);
					k.box(P.wood, px, y + 0.025, -0.42, px + 1.15, y + 0.12, 0.42);
					const kind = (bay * 7 + p * 3 + Math.round(y)) % 4;
					if (kind === 0) { for (let i = 0; i < 4; i++) cardboardBox(adder(k), P, px + 0.3 + (i % 2) * 0.55, y + 0.12 + Math.floor(i / 2) * 0.41, 0, 0.5, 0.4, 0.76, (r() - 0.5) * 0.06); }
					else if (kind === 1) { woodCrate(adder(k), P, px + 0.05, y + 0.12, -0.4, px + 1.1, y + 0.95, 0.4); k.plane(P.sign(['ERSATZTEILE'], { bg: '#c8a878', fg: '#2a2a2a', w: 256, h: 96 }), 0.5, 0.18, px + 0.57, y + 0.62, 0.4235, 0); }
					else if (kind === 2) { for (let i = 0; i < 2; i++) { const dg = drumGeos(); const ry = r() * 6; k.add([P.blue, P.olive][i], dg.body.rotateY(ry).translate(px + 0.28 + i * 0.6, y + 0.12, 0)); for (const b of dg.bungs) k.add(P.steel, b.rotateY(ry).translate(px + 0.28 + i * 0.6, y + 0.12, 0)); } }
					else { cableReel(adder(k), P, px + 0.57, y + 0.12, 0, 0.36, 0.5); }
				}
			}
			k.col(-0.05, 0, -0.5, 2.75, 4.2, 0.5);
		}
	}

	// lockers by the doors (east wall)
	{
		k.at(14.6, 15.0, -Math.PI / 2);
		lockers(adder(k), P, (i) => P.sign([String(i + 1)], { bg: '#e8e4d8', fg: '#22282b', w: 64, h: 48 }));
		k.col(-1.5, 0, -0.25, 1.5, 1.9, 0.78);
	}

	// wash sink with drying rack (west wall)
	{
		k.at(-14.55, -9.2, Math.PI / 2);
		sink(k, P); k.plane(P.sign(['HÄNDE WASCHEN'], { bg: '#2a8a3a', fg: '#ffffff', w: 256, h: 64 }), 0.5, 0.12, 0, 1.6, -0.29, 0);
		k.col(-0.6, 0, -0.3, 0.6, 0.9, 0.3);
	}

	// engine hoist (folding shop crane)
	{
		k.at(8.0, 6.0, Math.PI);
		engineHoist(adder(k), P);
		k.col(-0.55, 0, -1.1, 0.55, 1.8, 0.48);
	}

	// spare running gear: road wheel stand and a stack of track links on a pallet
	{
		k.at(11.6, -9.0, 0);
		k.add(P.dark, rboxD(-0.6, 0, -0.45, 0.6, 0.05, 0.45, 0.01));
		for (const s of [-1, 1]) { k.add(P.dark, rod2([s * 0.56, 0.05, -0.35], [s * 0.56, 0.7, 0], 0.022)); k.add(P.dark, rod2([s * 0.56, 0.05, 0.35], [s * 0.56, 0.7, 0], 0.022)); k.add(P.dark, rboxD(s * 0.56 - 0.03, 0.66, -0.05, s * 0.56 + 0.03, 0.72, 0.05, 0.008)); }
		k.cyl(P.steel, 0.03, 1.22, 0, 0.7, 0, 'x', 12);
		for (let i = 0; i < 4; i++) roadWheel(adder(k, (g) => g.translate(-0.39 + i * 0.26, 0.7, 0)), P, 0.27, 0.12);
		k.col(-0.62, 0, -0.5, 0.62, 0.95, 0.5);
		k.at(12.2, -11.2, 0.2);
		for (let s = 0; s < 3; s++) k.box(P.woodDark, -0.6, 0, -0.5 + s * 0.45, 0.6, 0.12, -0.4 + s * 0.45);
		for (let i = 0; i < 7; i++) k.box(P.wood, -0.6, 0.12, -0.52 + i * 0.155, 0.6, 0.14, -0.42 + i * 0.155);
		for (let i = 0; i < 8; i++) { const lv = i >> 2; trackLink(k, null, 0, 0.17 + lv * 0.2, -0.36 + (i % 4) * 0.24 + lv * 0.06, Math.PI / 2, 1.06, 0.2, [-0.26, 0.26]); }
		k.col(-0.62, 0, -0.55, 0.62, 0.55, 0.55);
	}

	// safety: cones, barrier chain round the pit, fire points, spill kit, bins, first aid, clock
	{
		const cone = (x, z) => { k.at(x, z, 0); k.box(P.black, -0.17, 0, -0.17, 0.17, 0.03, 0.17); k.add(P.orange, lathe([[0.14, 0.03], [0.03, 0.7], [0, 0.7]], 16)); k.add(P.white, lathe([[0.105, 0.22], [0.08, 0.36], [0.079, 0.36], [0.104, 0.22]], 16)); k.col(-0.17, 0, -0.17, 0.17, 0.7, 0.17); };
		cone(-0.9, -7.6); cone(0.9, -7.6); cone(5.2, 9.5); cone(-5.0, -10.5);
		k.at(0, 0, 0);
		for (const s of [-1, 1]) { k.cyl(P.yellow, 0.025, 0.9, s * 0.9, 0.45, -7.6, 'y', 8); }
		const links = []; for (let i = 0; i <= 12; i++) { const t = i / 12; links.push([-0.9 + 1.8 * t, 0.85 - Math.sin(t * Math.PI) * 0.15, -7.6]); }
		k.tube(P.yellow, links, 0.012, 6, 30); k.tube(P.red, links.map(([x, y, z]) => [x, y - 0.002, z + 0.004]), 0.0125, 6, 30);
		const fire = (x, z, ry) => { k.at(x, z, ry); k.box(P.red, -0.3, 1.5, -0.05, 0.3, 2.1, 0.0); k.plane(P.sign(['FEUERLÖSCHER'], { bg: '#b01c14', fg: '#ffffff', w: 256, h: 96 }), 0.5, 0.18, 0, 1.85, 0.005, 0); k.add(P.red, lathe([[0, 0], [0.08, 0], [0.08, 0.5], [0.05, 0.56], [0, 0.57]], 16).translate(-0.12, 0.85, 0.12)); k.cyl(P.black, 0.02, 0.08, -0.12, 1.45, 0.12, 'y', 8); k.add(P.red, lathe([[0, 0], [0.08, 0], [0.08, 0.5], [0.05, 0.56], [0, 0.57]], 16).translate(0.12, 0.85, 0.12)); k.box(P.dark, -0.25, 0.8, 0.0, 0.25, 0.85, 0.22); k.col(-0.3, 0.8, 0, 0.3, 1.45, 0.25); };
		fire(14.9, -4.0, -Math.PI / 2); fire(-14.9, 2.0, Math.PI / 2); fire(-4.0, -19.9, 0);
		k.at(10.0, -18.9, 0); spillBin(adder(k), P, P.sign(['ÖLBINDER'], { bg: '#e8c21a', fg: '#141414', w: 256, h: 96 })); k.col(-0.47, 0, -0.37, 0.47, 0.84, 0.37);
		for (const [x, z, c] of [[-13.6, -12.5, P.green], [-13.6, -13.4, P.blue], [9.0, 14.2, P.dark]]) { k.at(x, z, x < 0 ? Math.PI / 2 : Math.PI); wheelieBin(adder(k), P, c); k.col(-0.3, 0, -0.36, 0.3, 0.95, 0.33); }
		k.at(-14.93, 4.5 - 7.4, Math.PI / 2); k.box(P.white, -0.2, 1.6, -0.03, 0.2, 1.9, 0.0); k.plane(P.sign(['+'], { bg: '#2a8a3a', fg: '#ffffff', w: 64, h: 64 }), 0.12, 0.12, 0, 1.75, 0.003, 0);
		k.at(0, -19.95, 0); k.cyl(P.white, 0.25, 0.05, 0, 6.2, 0, 'z', 28); k.cyl(P.black, 0.27, 0.04, 0, 6.2, -0.01, 'z', 28); k.box(P.black, -0.01, 6.2, 0.03, 0.01, 6.38, 0.035); k.box(P.black, -0.012, 6.2, 0.035, 0.11, 6.215, 0.04);
	}

	// cable reels, hose runs on the floor, a pallet jack and a parts washer
	{
		k.at(9.5, 11.0, 0.6);
		for (const s of [-1, 1]) k.box(P.dark, s * 0.06 - 0.02, 0.0, 0.25, s * 0.06 + 0.02, 0.1, 1.45);
		k.box(P.dark, -0.32, 0.0, -0.2, 0.32, 0.1, 0.3); k.box(P.orange, -0.32, 0.1, -0.2, 0.32, 0.18, 0.15);
		k.tube(P.dark, [[0, 0.18, -0.15], [0, 0.9, -0.3], [0, 1.15, -0.32]], 0.02, 8, 10); k.tube(P.black, [[-0.2, 1.15, -0.32], [0.2, 1.15, -0.32]], 0.025, 8, 4);
		k.cyl(P.rubber, 0.08, 0.06, 0, 0.08, -0.05, 'x', 14);
		k.col(-0.35, 0, -0.35, 0.35, 1.2, 1.48);
		k.at(-11.8, -6.2, Math.PI / 2);
		partsWasher(adder(k), P, P.sign(['TEILEWASCHER'], { bg: '#22282b', fg: '#e8a714', w: 256, h: 64 }));
		k.col(-0.5, 0, -0.35, 0.5, 1.5, 0.36);
		// floor hose runs (air line, water line) are drawn as hoses: see service.js buildFloorHoses
	}
	// floor drains in the work area
	k.at(0, 0, 0);
	for (const [x, z] of [[2.8, 5.2], [-2.8, -5.5], [3, -6]]) drainGrate(k, x, z, 0.6, 0.6);
	return k.flush();
}
