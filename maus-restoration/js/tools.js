// Cleaning tools: definitions, how each one changes the dirt layers, world props and stations,
// first-person view models with their animations, hoses back to the machines, spray particles.
import * as THREE from 'three';
import { cyl, boxMM, lathe, tube, clamp, damp } from './util.js';

// ---------------------------------------------------------------- dirt layer operations
export const REM = { mud: 0, dust: 0, grease: 0, rust: 0, water: 0, any: 0 };
const rnd = Math.random;
function sub(arr, i, amt, floor = 0) {
	const v = arr[i]; const f = floor * 255; if (v <= f || amt <= 0) return 0;
	const nv = Math.max(f, v - Math.floor(amt * 255 + rnd())); arr[i] = nv; return (v - nv) / 255;
}
function add(arr, i, amt, max = 1) { const v = arr[i]; arr[i] = Math.min(max * 255, v + Math.floor(amt * 255 + rnd())); }

const OPS = {
	washer(c, k, s) {
		const A = c.A, B = c.B, C = c.C; const foam = B[k + 3] > 25, deg = C[k + 1] > 25;
		const m = sub(A, k, 5.5 * s, foam ? 0.06 : 0.28);
		const d = sub(A, k + 1, 7.0 * s, 0.03);
		const g = sub(A, k + 2, (foam || deg ? 3.0 : 0.15) * s) + sub(A, k + 3, (deg ? 2.6 : 0.1) * s);
		sub(B, k + 1, 3.0 * s); add(B, k + 2, 5.0 * s); sub(B, k + 3, 5.0 * s); sub(C, k + 1, 5.0 * s); sub(C, k, 0.12 * s);
		if (m + d + g > 0) C[k + 2] = 230;
		REM.mud += m; REM.dust += d; REM.grease += g; REM.any += m + d + g;
	},
	hose(c, k, s) {
		const A = c.A, B = c.B, C = c.C; const foam = B[k + 3] > 25, deg = C[k + 1] > 25;
		const m = sub(A, k, 2.4 * s, foam ? 0.12 : 0.42);
		const d = sub(A, k + 1, 4.5 * s, 0.05);
		const g = sub(A, k + 2, (foam || deg ? 1.6 : 0.06) * s) + sub(A, k + 3, (deg ? 1.3 : 0.04) * s);
		sub(B, k + 1, 2.0 * s); add(B, k + 2, 4.0 * s); sub(B, k + 3, 4.0 * s); sub(C, k + 1, 4.0 * s);
		if (m + d + g > 0) C[k + 2] = 230;
		REM.mud += m; REM.dust += d; REM.grease += g; REM.any += m + d + g;
	},
	foam(c, k, s) { add(c.B, k + 3, 2.4 * s); add(c.B, k + 2, 0.35 * s); },
	degreaser(c, k, s) { add(c.C, k + 1, 2.2 * s); add(c.B, k + 2, 0.2 * s, 0.6); },
	brushL(c, k, s) {
		const A = c.A, B = c.B, C = c.C; const f = c.narrow ? 0.55 : 1; const wet = B[k + 2] > 35 || B[k + 3] > 25 ? 1.8 : 1; const sol = B[k + 3] > 25 || C[k + 1] > 25;
		const m = sub(A, k, 1.7 * s * f * wet), d = sub(A, k + 1, 1.8 * s * f);
		const g = sub(A, k + 2, (sol ? 1.6 : 0.2) * s * f) + sub(A, k + 3, (C[k + 1] > 25 ? 1.3 : 0.1) * s * f);
		const r = sub(B, k, 0.5 * s * f); sub(B, k + 1, 0.2 * s); sub(C, k, 0.3 * s);
		REM.mud += m; REM.dust += d; REM.grease += g; REM.rust += r; REM.any += m + d + g + r;
	},
	brushS(c, k, s) {
		const A = c.A, B = c.B, C = c.C; const wet = B[k + 2] > 35 || B[k + 3] > 25 ? 1.7 : 1; const sol = B[k + 3] > 25 || C[k + 1] > 25;
		const m = sub(A, k, 2.0 * s * wet), d = sub(A, k + 1, 2.0 * s);
		const g = sub(A, k + 2, (sol ? 2.0 : 0.35) * s) + sub(A, k + 3, (C[k + 1] > 25 ? 1.6 : 0.15) * s);
		const r = sub(B, k, 1.0 * s); sub(B, k + 1, 0.3 * s); sub(C, k, 0.3 * s);
		REM.mud += m; REM.dust += d; REM.grease += g; REM.rust += r; REM.any += m + d + g + r;
	},
	cloth(c, k, s) {
		const A = c.A, B = c.B, C = c.C; const deg = C[k + 1] > 25;
		const d = sub(A, k + 1, 2.6 * s); const res = sub(B, k + 1, 3.2 * s); sub(B, k + 2, 2.6 * s); sub(B, k + 3, 1.6 * s); sub(C, k + 1, 1.2 * s);
		const g = sub(A, k + 2, (deg ? 1.8 : 0.25) * s) + sub(A, k + 3, (deg ? 1.6 : 0.2) * s);
		const m = A[k] < 60 ? sub(A, k, 0.6 * s) : sub(A, k, 0.04 * s);
		REM.dust += d; REM.grease += g; REM.mud += m; REM.any += d + g + m + res;
	},
	polish(c, k, s) {
		const A = c.A, B = c.B, C = c.C;
		const res = sub(B, k + 1, 1.6 * s); let r = 0;
		if (B[k] < 70) r = sub(B, k, 0.25 * s);
		const dirt = Math.max(A[k], A[k + 1], A[k + 2], A[k + 3], B[k]) / 255;
		if (dirt < 0.09 && B[k + 2] < 90) add(C, k, 1.6 * s);
		REM.any += res + r;
	},
	vacuum(c, k, s) {
		const A = c.A, B = c.B; const dry = B[k + 2] < 50;
		const d = sub(A, k + 1, (dry ? 3.8 : 0.4) * s);
		const m = sub(A, k, (dry ? (A[k] < 120 ? 1.6 : 0.25) : 0.05) * s);
		REM.dust += d; REM.mud += m; REM.any += d + m;
	},
	streak(c, k, s) { add(c.B, k + 2, 1.6 * s); },
};

// ---------------------------------------------------------------- definitions
export const TOOLS = [
	{ id: 'washer', key: '1', name: 'Pressure Washer', short: 'Washer', type: 'spray', range: 9, rays: 3, spread: 0.035, r0: 0.12, r1: 0.55, speed: 32, station: 'washer', line: 'washerCart', hint: 'Blasts loose mud and dust. Stubborn mud needs a brush.' },
	{ id: 'hose', key: '2', name: 'Water Hose', short: 'Hose', type: 'spray', range: 6.5, rays: 2, spread: 0.06, r0: 0.18, r1: 0.6, speed: 12, station: 'hose', line: 'hoseReel', hint: 'Gentle rinse: wets surfaces and washes off foam and degreaser.' },
	{ id: 'foam', key: '3', name: 'Foam Sprayer', short: 'Foam', type: 'spray', range: 4.2, rays: 3, spread: 0.09, r0: 0.2, r1: 0.55, speed: 7, station: 'foam', hint: 'Coats grime in foam so brushes and water lift it faster.' },
	{ id: 'brushL', key: '4', name: 'Large Scrubbing Brush', short: 'Big brush', type: 'contact', reach: 2.4, radius: 0.32, station: 'brushL', hint: 'Scrubs stubborn mud and light rust on big plates. Weak in tight spaces.' },
	{ id: 'brushS', key: '5', name: 'Small Detailing Brush', short: 'Detail brush', type: 'contact', reach: 2.0, radius: 0.13, station: 'brushS', hint: 'For tracks, wheels, bolts and corners. Best rust and grease removal.' },
	{ id: 'cloth', key: '6', name: 'Microfiber Cloth', short: 'Cloth', type: 'contact', reach: 2.0, radius: 0.3, station: 'cloth', hint: 'Wipes dust, water spots and degreased grease.' },
	{ id: 'polish', key: '7', name: 'Metal Polish', short: 'Polish', type: 'contact', reach: 2.0, radius: 0.34, station: 'polish', hint: 'Buffs clean, dry surfaces to a deep shine. Removes water spots.' },
	{ id: 'vacuum', key: '8', name: 'Industrial Vacuum', short: 'Vacuum', type: 'contact', reach: 2.5, radius: 0.24, station: 'vacuum', line: 'vacUnit', hint: 'Sucks up dry dust and dirt crumbs. Ideal for the interior.' },
	{ id: 'degreaser', key: '9', name: 'Degreaser', short: 'Degreaser', type: 'spray', range: 3.0, rays: 2, spread: 0.07, r0: 0.16, r1: 0.4, speed: 6, station: 'degreaser', hint: 'Dissolves grease and oil. Then scrub, wipe or rinse.' },
	{ id: 'flashlight', key: '0', name: 'Inspection Flashlight', short: 'Flashlight', type: 'light', station: 'flashlight', hint: 'Lights dark areas. Remaining dirt glows in the beam. F toggles it any time.' },
];
export const TOOL_BY_ID = Object.fromEntries(TOOLS.map((t) => [t.id, t]));

// ---------------------------------------------------------------- models (metres, pointing along -Z)
const M = (color, rough = 0.5, metal = 0.2, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
const MAT = {
	black: M(0x1a1a1a, 0.5, 0.2), yellow: M(0xe0a81a, 0.4, 0.1), steel: M(0xb8bcc0, 0.25, 0.95), brass: M(0xb08d42, 0.3, 0.9), green: M(0x2f6b3a, 0.45, 0.1),
	blue: M(0x2457a8, 0.85, 0.0), white: M(0xe8e8e4, 0.35, 0.0), red: M(0xa82518, 0.4, 0.2), wood: M(0x9a7350, 0.7, 0), bristle: M(0x2a2420, 0.9, 0), orange: M(0xd8681a, 0.6, 0),
	lens: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d0, emissiveIntensity: 0, roughness: 0.1 }), clear: new THREE.MeshStandardMaterial({ color: 0x8fd0a0, roughness: 0.15, transparent: true, opacity: 0.7 }),
	hose: M(0x1d1d1d, 0.7, 0.05), hoseGreen: M(0x2e6a30, 0.55, 0.05), grey: M(0x6a6e70, 0.45, 0.5),
};
const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; return o; };

function model(id) {
	const g = new THREE.Group();
	const at = (o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
	if (id === 'washer') {
		at(mesh(boxMM(-0.022, -0.05, -0.06, 0.022, 0.03, 0.1), MAT.black));
		at(mesh(boxMM(-0.018, -0.17, 0.03, 0.018, -0.04, 0.08), MAT.black), 0, 0, 0, 0.25);
		at(mesh(boxMM(-0.006, -0.1, -0.02, 0.006, -0.05, 0.02), MAT.yellow));
		at(mesh(cyl(0.011, 0.011, 0.85, 10, 'z'), MAT.steel), 0, 0.0, -0.48);
		at(mesh(cyl(0.02, 0.016, 0.06, 10, 'z'), MAT.yellow), 0, 0, -0.93);
		at(mesh(cyl(0.017, 0.017, 0.1, 10, 'z'), MAT.black), 0, 0, -0.16);
		at(mesh(cyl(0.01, 0.01, 0.08, 8), MAT.steel), 0, -0.2, 0.06);
		g.userData.nozzle = new THREE.Vector3(0, 0, -0.97); g.userData.hoseAt = new THREE.Vector3(0, -0.24, 0.06);
	} else if (id === 'hose') {
		at(mesh(cyl(0.02, 0.026, 0.22, 12, 'z'), MAT.green), 0, 0, -0.06);
		at(mesh(cyl(0.016, 0.012, 0.05, 12, 'z'), MAT.brass), 0, 0, -0.19);
		at(mesh(boxMM(-0.016, -0.13, 0.0, 0.016, -0.01, 0.05), MAT.green), 0, 0, 0, 0.2);
		at(mesh(boxMM(-0.005, -0.1, -0.035, 0.005, -0.02, -0.005), MAT.yellow));
		g.userData.nozzle = new THREE.Vector3(0, 0, -0.22); g.userData.hoseAt = new THREE.Vector3(0, -0.02, 0.06);
	} else if (id === 'foam' || id === 'degreaser') {
		if (id === 'foam') {
			at(mesh(boxMM(-0.02, -0.04, -0.05, 0.02, 0.03, 0.08), MAT.black));
			at(mesh(boxMM(-0.016, -0.16, 0.03, 0.016, -0.03, 0.075), MAT.black), 0, 0, 0, 0.25);
			at(mesh(cyl(0.055, 0.055, 0.2, 18), MAT.white), 0, -0.13, -0.12);
			at(mesh(cyl(0.02, 0.02, 0.05, 10), MAT.blue), 0, -0.01, -0.12);
			at(mesh(cyl(0.022, 0.03, 0.14, 12, 'z'), MAT.red), 0, 0, -0.14);
			g.userData.nozzle = new THREE.Vector3(0, 0, -0.22);
		} else {
			at(mesh(cyl(0.045, 0.048, 0.2, 18), MAT.clear), 0, -0.13, 0.0);
			at(mesh(cyl(0.02, 0.028, 0.05, 12), MAT.white), 0, -0.01, 0);
			at(mesh(boxMM(-0.022, 0.015, -0.06, 0.022, 0.06, 0.03), MAT.white));
			at(mesh(boxMM(-0.008, -0.04, -0.06, 0.008, 0.015, -0.04), MAT.white), 0, 0, 0, -0.2);
			at(mesh(cyl(0.008, 0.008, 0.02, 8, 'z'), MAT.black), 0, 0.04, -0.07);
			g.userData.nozzle = new THREE.Vector3(0, 0.04, -0.08);
		}
	} else if (id === 'brushL') {
		at(mesh(cyl(0.015, 0.015, 1.05, 10, 'z'), MAT.wood), 0, 0, -0.35);
		at(mesh(boxMM(-0.16, -0.03, -0.05, 0.16, 0.02, 0.05), MAT.wood), 0, -0.02, -0.88);
		at(mesh(boxMM(-0.15, -0.09, -0.045, 0.15, -0.03, 0.045), MAT.bristle), 0, -0.02, -0.88);
		g.userData.head = new THREE.Vector3(0, -0.1, -0.88);
	} else if (id === 'brushS') {
		at(mesh(boxMM(-0.012, -0.008, -0.05, 0.012, 0.008, 0.14), MAT.red));
		at(mesh(boxMM(-0.016, -0.012, -0.12, 0.016, 0.01, -0.05), MAT.wood));
		at(mesh(boxMM(-0.014, -0.05, -0.115, 0.014, -0.012, -0.055), MAT.bristle));
		g.userData.head = new THREE.Vector3(0, -0.05, -0.09);
	} else if (id === 'cloth') {
		const c = mesh(boxMM(-0.08, -0.015, -0.11, 0.08, 0.015, 0.05), MAT.blue); at(c);
		at(mesh(boxMM(-0.075, 0.012, -0.1, 0.07, 0.028, 0.0), MAT.blue), 0.005, 0, 0, 0, 0.1);
		g.userData.head = new THREE.Vector3(0, -0.02, -0.04);
	} else if (id === 'polish') {
		at(mesh(cyl(0.07, 0.07, 0.035, 22), MAT.orange), 0, -0.04, -0.05);
		at(mesh(cyl(0.06, 0.07, 0.03, 22), MAT.black), 0, -0.01, -0.05);
		at(mesh(boxMM(-0.03, 0.0, -0.08, 0.03, 0.05, 0.02), MAT.black));
		at(mesh(cyl(0.05, 0.05, 0.05, 20), MAT.steel), 0.12, -0.05, 0.05);
		g.userData.head = new THREE.Vector3(0, -0.06, -0.05);
	} else if (id === 'vacuum') {
		at(mesh(cyl(0.022, 0.022, 0.9, 12, 'z'), MAT.grey), 0, 0, -0.42);
		at(mesh(boxMM(-0.12, -0.03, -0.06, 0.12, 0.02, 0.02), MAT.black), 0, -0.02, -0.9, 0.4);
		at(mesh(cyl(0.03, 0.03, 0.12, 12, 'z'), MAT.black), 0, 0, 0.06);
		g.userData.head = new THREE.Vector3(0, -0.05, -0.92); g.userData.hoseAt = new THREE.Vector3(0, 0, 0.12);
	} else if (id === 'flashlight') {
		at(mesh(cyl(0.02, 0.02, 0.17, 14, 'z'), MAT.black));
		at(mesh(cyl(0.032, 0.022, 0.05, 16, 'z'), MAT.black), 0, 0, -0.1);
		at(mesh(cyl(0.029, 0.029, 0.005, 16, 'z'), MAT.lens), 0, 0, -0.126);
		at(mesh(boxMM(-0.006, 0.018, 0.0, 0.006, 0.026, 0.03), MAT.yellow));
	}
	return g;
}

// view model placement per tool (camera space) and use animation
const VIEW = {
	washer: { p: [0.2, -0.26, -0.38], r: [0, 0.05, 0] },
	hose: { p: [0.2, -0.22, -0.34], r: [0, 0.05, 0] },
	foam: { p: [0.2, -0.2, -0.36], r: [0, 0.05, 0] },
	degreaser: { p: [0.22, -0.16, -0.36], r: [0, 0.1, 0] },
	brushL: { p: [0.18, -0.3, -0.2], r: [-0.35, 0.1, 0] },
	brushS: { p: [0.2, -0.18, -0.38], r: [-0.25, 0.15, 0] },
	cloth: { p: [0.17, -0.2, -0.42], r: [-0.2, 0.2, 0] },
	polish: { p: [0.18, -0.18, -0.42], r: [-0.25, 0.1, 0] },
	vacuum: { p: [0.18, -0.3, -0.25], r: [-0.3, 0.08, 0] },
	flashlight: { p: [0.2, -0.18, -0.36], r: [0, 0.04, 0] },
};

// ---------------------------------------------------------------- station equipment (static props)
function stationEquipment(st, scene, colliders, T) {
	const objs = [];
	const addCol = (o, surface = 'metal') => { o.traverse((m) => { if (m.isMesh) { m.userData.surface = surface; colliders.push(m); } }); };
	{ // pressure washer cart
		const g = new THREE.Group(); g.position.copy(st.washerCart.pos);
		g.add(mesh(boxMM(-0.35, 0.18, -0.45, 0.35, 0.24, 0.45), MAT.yellow));
		g.add(mesh(boxMM(-0.3, 0.24, -0.35, 0.3, 0.62, 0.2), MAT.yellow));
		g.add(mesh(boxMM(-0.22, 0.62, -0.3, 0.22, 0.8, 0.1), MAT.black));
		g.add(mesh(cyl(0.12, 0.12, 0.3, 16, 'x'), MAT.grey).translateY(0.4).translateZ(0.32));
		for (const x of [-0.38, 0.38]) { const w = mesh(cyl(0.17, 0.17, 0.08, 20, 'x'), MAT.black); w.position.set(x, 0.17, -0.3); g.add(w); }
		g.add(mesh(tube([[-0.25, 0.24, 0.45], [-0.25, 1.0, 0.5], [0.25, 1.0, 0.5], [0.25, 0.24, 0.45]], 0.015, 6, 20), MAT.black));
		g.add(mesh(lathe([[0.18, -0.12], [0.2, -0.12], [0.2, 0.12], [0.18, 0.12]], 18, 'x'), MAT.hose).translateY(0.85).translateZ(0.3));
		const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.15), new THREE.MeshStandardMaterial({ map: T.sign(['HIGH PRESSURE'], { w: 256, h: 96 }) })); sign.position.set(0.301, 0.45, -0.1); sign.rotation.y = Math.PI / 2; g.add(sign);
		scene.add(g); addCol(g); objs.push(g);
		st.washerCart.outlet = st.washerCart.pos.clone().add(new THREE.Vector3(0, 0.4, 0.47));
	}
	{ // wall hose reel
		const g = new THREE.Group(); g.position.copy(st.hoseReel.pos);
		g.add(mesh(boxMM(-0.18, -0.4, -0.35, -0.12, 0.4, 0.35), MAT.red));
		g.add(mesh(cyl(0.3, 0.3, 0.22, 24, 'x'), MAT.red).translateX(0.05));
		g.add(mesh(cyl(0.27, 0.27, 0.2, 24, 'x'), MAT.hoseGreen).translateX(0.05));
		g.add(mesh(cyl(0.03, 0.03, 0.5, 8), MAT.steel).translateY(0.6).translateX(-0.1));
		scene.add(g); addCol(g); objs.push(g);
		st.hoseReel.outlet = st.hoseReel.pos.clone().add(new THREE.Vector3(0.2, -0.3, 0.2));
	}
	{ // cleaning trolley
		const g = new THREE.Group(); g.position.copy(st.trolley.pos);
		for (const y of [0.25, 0.9]) g.add(mesh(boxMM(-0.4, y - 0.03, -0.3, 0.4, y, 0.3), MAT.grey));
		for (const [x, z] of [[-0.38, -0.28], [0.38, -0.28], [-0.38, 0.28], [0.38, 0.28]]) g.add(mesh(cyl(0.015, 0.015, 0.9, 6).translate(x, 0.45, z), MAT.steel));
		g.add(mesh(lathe([[0, 0], [0.13, 0], [0.16, 0.28], [0.15, 0.28], [0.12, 0.02], [0, 0.02]], 16), MAT.blue).translateY(0.25).translateX(-0.2));
		g.add(mesh(cyl(0.06, 0.06, 0.25, 12), MAT.yellow).translateY(0.375).translateX(0.15));
		scene.add(g); addCol(g); objs.push(g);
	}
	{ // vacuum canister
		const g = new THREE.Group(); g.position.copy(st.vacUnit.pos);
		g.add(mesh(lathe([[0, 0.08], [0.28, 0.08], [0.3, 0.12], [0.3, 0.65], [0.26, 0.7], [0, 0.7]], 22), MAT.blue));
		g.add(mesh(lathe([[0, 0.7], [0.27, 0.7], [0.22, 0.84], [0, 0.86]], 22), MAT.black));
		g.add(mesh(tube([[-0.2, 0.84, 0], [0, 1.0, 0], [0.2, 0.84, 0]], 0.015, 6, 12), MAT.black));
		for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; g.add(mesh(cyl(0.04, 0.04, 0.04, 10, 'x').translate(Math.cos(a) * 0.24, 0.04, Math.sin(a) * 0.24), MAT.black)); }
		scene.add(g); addCol(g); objs.push(g);
		st.vacUnit.outlet = st.vacUnit.pos.clone().add(new THREE.Vector3(0.3, 0.45, 0));
	}
	return objs;
}

// ---------------------------------------------------------------- tool system
export class ToolSystem {
	constructor(ctx) {
		Object.assign(this, ctx); // scene, viewScene, viewCam, camera, player, audio, particles, stations, colliders, paintTargets, T, ui
		this.owned = new Set(); this.current = null; this.flashOn = false;
		this.props = {}; this.views = {};
		this.ray = new THREE.Raycaster(); this.ray.firstHitOnly = true;
		this.phase = 0; this.useT = 0; this.swap = 0; this.mouseScrub = 0; this.lastHit = null; this.aim = null;
		this.hoses = {}; this._hoseT = 0;
		stationEquipment(this.stations, this.scene, this.colliders, this.T);
		this.propGroup = new THREE.Group(); this.scene.add(this.propGroup);
		for (const t of TOOLS) {
			const s = this.stations[t.station];
			const p = model(t.id); p.position.copy(s.pos); p.rotation.y = s.rotY || 0;
			if (t.id === 'washer' || t.id === 'vacuum' || t.id === 'brushL') p.rotation.x = -Math.PI / 2 * 0.98;
			p.userData.tool = t.id; p.traverse((m) => { if (m.isMesh) m.userData.tool = t.id; });
			this.propGroup.add(p);
			this.props[t.id] = { obj: p, state: 'station', home: { pos: p.position.clone(), rot: p.rotation.clone() } };
			const v = model(t.id); v.visible = false; v.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; } });
			this.viewScene.add(v); this.views[t.id] = v;
		}
		// flashlight beam
		this.spot = new THREE.SpotLight(0xfff1dc, 0, 22, 0.42, 0.55, 1.4);
		this.spot.castShadow = !!ctx.Q.flashShadow; this.spot.shadow.mapSize.set(512, 512); this.spot.shadow.camera.near = 0.1; this.spot.shadow.bias = -0.0008;
		this.camera.add(this.spot); this.spot.position.set(0.15, -0.12, 0.05); this.spot.target.position.set(0.05, -0.05, -5); this.camera.add(this.spot.target);
		// hose lines
		for (const id of ['washer', 'hose', 'vacuum']) {
			const m = new THREE.Mesh(new THREE.BufferGeometry(), id === 'hose' ? MAT.hoseGreen : MAT.hose); m.castShadow = true; m.frustumCulled = false; this.scene.add(m); this.hoses[id] = m;
		}
	}

	serialize() { const o = {}; for (const [id, p] of Object.entries(this.props)) o[id] = { state: p.state, pos: p.obj.position.toArray(), rot: [p.obj.rotation.x, p.obj.rotation.y, p.obj.rotation.z] }; return { props: o, current: this.current, flash: this.flashOn }; }
	load(d) {
		if (!d) return;
		for (const [id, s] of Object.entries(d.props || {})) {
			const p = this.props[id]; if (!p) continue;
			p.state = s.state; p.obj.position.fromArray(s.pos); p.obj.rotation.set(...s.rot);
			if (s.state === 'held') { this.owned.add(id); p.obj.visible = false; } else p.obj.visible = true;
		}
		if (d.current && this.owned.has(d.current)) this.select(d.current, true);
		this.flashOn = !!d.flash && this.owned.has('flashlight');
	}

	select(id, silent = false) {
		if (id && !this.owned.has(id)) { this.ui.toast(`Pick up the ${TOOL_BY_ID[id].name} first`, 'warn'); return; }
		if (id === this.current) id = null;
		this.current = id; this.swap = 1;
		for (const [k, v] of Object.entries(this.views)) v.visible = k === id;
		if (!silent) this.audio.oneShot('equip', null);
		this.ui.setTool(id ? TOOL_BY_ID[id] : null, this.owned);
	}
	pickUp(id) {
		const p = this.props[id]; p.state = 'held'; p.obj.visible = false; this.owned.add(id);
		this.audio.oneShot('pickup', p.obj.position);
		this.ui.toast(`${TOOL_BY_ID[id].name} picked up  [${TOOL_BY_ID[id].key}]`);
		this.select(id, true); this.ui.setTool(TOOL_BY_ID[id], this.owned);
		if (id === 'flashlight') this.ui.toast('Press F to switch the flashlight on or off', 'info');
	}
	drop() {
		const id = this.current; if (!id) return;
		const p = this.props[id]; const home = p.home;
		const nearHome = home.pos.distanceTo(this.player.pos) < 2.4;
		if (nearHome) { p.obj.position.copy(home.pos); p.obj.rotation.copy(home.rot); }
		else {
			const f = this.player.forward(); const o = this.player.pos.clone().addScaledVector(f, 0.7); o.y += 1.0;
			const h = this.player.cast(o, new THREE.Vector3(0, -1, 0), 4);
			p.obj.position.set(o.x, h ? h.point.y + 0.03 : this.player.pos.y + 0.03, o.z); p.obj.rotation.set(-Math.PI / 2 * 0.98, this.player.yaw, 0);
			if (id === 'washer' || id === 'vacuum' || id === 'brushL') p.obj.rotation.set(-Math.PI / 2 * 0.98, this.player.yaw, 0, 'YXZ'); else p.obj.rotation.set(0, this.player.yaw, 0);
		}
		p.state = nearHome ? 'station' : 'dropped'; p.obj.visible = true; this.owned.delete(id);
		if (id === 'flashlight') this.flashOn = false;
		this.audio.oneShot('drop', p.obj.position);
		this.ui.toast(nearHome ? `${TOOL_BY_ID[id].name} put back` : `${TOOL_BY_ID[id].name} put down`);
		this.current = null; for (const v of Object.values(this.views)) v.visible = false; this.ui.setTool(null, this.owned);
	}
	toggleFlash() {
		if (!this.owned.has('flashlight')) { this.ui.toast('Pick up the inspection flashlight first', 'warn'); return; }
		this.flashOn = !this.flashOn; this.audio.oneShot('click', null);
	}

	// hit test against everything that can block or receive the tool
	hit(origin, dir, far) {
		this.ray.set(origin, dir); this.ray.far = far; this.ray.near = 0.05;
		const h = this.ray.intersectObjects(this.paintTargets, false);
		return h.length ? h[0] : null;
	}
	paintHit(h, tool, radius, strength, op) {
		const comp = h.object.userData.comp; if (!comp) return false;
		const n = h.face.normal.clone().transformDirection(h.object.matrixWorld);
		const { p, n: rn } = comp.toRest(h.object, h.point, n);
		comp.paint(p, rn, radius, OPS[op || tool], strength);
		return { comp, p, n: rn, nw: n };
	}

	update(dt, input, time) {
		const t = this.current ? TOOL_BY_ID[this.current] : null;
		const eye = this.camera.getWorldPosition(new THREE.Vector3());
		const look = this.camera.getWorldDirection(new THREE.Vector3());
		for (const k in REM) REM[k] = 0;
		this.mouseScrub = damp(this.mouseScrub, Math.min(1, input.mouseSpeed / 900), 6, dt);
		const using = !!(t && input.use && t.type !== 'light' && this.player.mode === 'walk');
		this.using = using;
		let hitInfo = null;

		// aim readout (what the crosshair is on)
		const reach = t ? (t.type === 'spray' ? t.range : t.reach || 3) : 3;
		const ah = this.hit(eye, look, Math.max(reach, 3));
		this.aim = ah && ah.object.userData.comp ? { comp: ah.object.userData.comp, hit: ah, dist: ah.distance, inReach: ah.distance <= reach } : null;

		if (using && t.type === 'spray') {
			const lineOk = this.lineOk(t);
			if (lineOk) {
				const right = new THREE.Vector3().crossVectors(look, this.camera.up).normalize(); const up = new THREE.Vector3().crossVectors(right, look).normalize();
				const nozzle = this.nozzleWorld(t.id);
				let hits = 0;
				for (let i = 0; i < t.rays; i++) {
					const a = time * 9 + i * (Math.PI * 2 / t.rays); const sp = t.spread * (i === 0 && t.id === 'washer' ? 0.2 : 1);
					const d = look.clone().addScaledVector(right, Math.cos(a) * sp).addScaledVector(up, Math.sin(a) * sp).normalize();
					const h = this.hit(eye, d, t.range);
					const dist = h ? h.distance : t.range;
					this.emitSpray(t, nozzle, h ? h.point : eye.clone().addScaledVector(d, t.range), dist, d, h);
					if (!h) continue;
					const f = 1 - Math.pow(dist / t.range, 2);
					const rad = THREE.MathUtils.lerp(t.r0, t.r1, dist / t.range);
					const res = this.paintHit(h, t.id, rad, dt * f * (1.4 / t.rays) * 1.6);
					if (res) {
						hits++; hitInfo = hitInfo || { point: h.point, comp: res.comp, dist };
						// water runs down vertical faces
						if ((t.id === 'washer' || t.id === 'hose') && Math.abs(res.n.y) < 0.6) {
							for (let s = 1; s <= 4; s++) res.comp.paint(res.p.clone().add(new THREE.Vector3(0, -0.14 * s, 0)), res.n, rad * (1 - s * 0.15), OPS.streak, dt * f * 0.8);
						}
					}
				}
				this.audio.tool(t.id, true, hitInfo ? hitInfo.point : null, REM.any);
				// mud chunks and dirty water fall from the surface
				if (hitInfo && REM.mud > 0.004 && Math.random() < 0.8) {
					const n = Math.min(6, 1 + Math.floor(REM.mud * 30));
					for (let i = 0; i < n; i++) this.particles.spawn(Math.random() < 0.5 ? 'mud' : 'mudwater', hitInfo.point.x, hitInfo.point.y, hitInfo.point.z, (Math.random() - 0.5) * 1.5, Math.random() * 1.2, (Math.random() - 0.5) * 1.5, 2.5, 0.7 + Math.random());
				}
			} else this.audio.tool(t.id, false);
		} else if (using && t.type === 'contact') {
			const h = this.aim && this.aim.inReach ? this.aim.hit : null;
			this.phase += dt * (t.id === 'polish' || t.id === 'cloth' ? 7 : 13);
			if (h) {
				const n = h.face.normal.clone().transformDirection(h.object.matrixWorld);
				const t1 = new THREE.Vector3().crossVectors(n, Math.abs(n.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).normalize();
				const t2 = new THREE.Vector3().crossVectors(n, t1);
				const circ = t.id === 'polish' || t.id === 'cloth';
				const o = circ ? t1.clone().multiplyScalar(Math.cos(this.phase) * t.radius * 0.5).addScaledVector(t2, Math.sin(this.phase) * t.radius * 0.5) : t1.clone().multiplyScalar(Math.sin(this.phase) * t.radius * 0.6).addScaledVector(t2, Math.sin(this.phase * 0.5) * t.radius * 0.25);
				const hp = { point: h.point.clone().add(o), face: h.face, object: h.object };
				const scrub = 0.75 + 0.6 * this.mouseScrub;
				const res = this.paintHit(hp, t.id, t.radius, dt * scrub * 1.3);
				if (res) hitInfo = { point: hp.point, comp: res.comp, dist: h.distance };
				// feedback particles
				if (hitInfo) {
					const P = hitInfo.point;
					if ((t.id === 'brushL' || t.id === 'brushS') && REM.mud + REM.rust > 0.002) for (let i = 0; i < 2; i++) this.particles.spawn('mud', P.x + n.x * 0.03, P.y + n.y * 0.03, P.z + n.z * 0.03, n.x + (Math.random() - 0.5), n.y + Math.random() * 0.6, n.z + (Math.random() - 0.5), 1.6, 0.5);
					if (t.id === 'vacuum' && REM.any > 0.001) { const e = eye.clone().addScaledVector(look, 0.4); for (let i = 0; i < 2; i++) { const s = P.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4)); const v = e.clone().sub(s).multiplyScalar(2.5); this.particles.spawn('dust', s.x, s.y, s.z, v.x, v.y, v.z, 0.35, 0.6); } }
					if ((t.id === 'brushL' || t.id === 'brushS') && res && res.comp.B) { const k = 0; void k; if (Math.random() < 0.25) this.particles.spawn('foam', P.x + n.x * 0.04, P.y + n.y * 0.04, P.z + n.z * 0.04, (Math.random() - 0.5) * 0.3, 0.2, (Math.random() - 0.5) * 0.3, 0.8, 0.6); }
				}
			}
			this.audio.tool(t.id, true, hitInfo ? hitInfo.point : null, REM.any, !!hitInfo);
		} else {
			if (t && t.type !== 'light') this.audio.tool(t.id, false);
			this.phase += dt * 2;
		}
		if (!using) for (const id of ['washer', 'hose', 'foam', 'brushL', 'brushS', 'cloth', 'polish', 'vacuum', 'degreaser']) if (id !== (t && t.id)) this.audio.tool(id, false);
		this.lastHit = hitInfo;

		// flashlight
		const lightOn = this.flashOn && this.owned.has('flashlight');
		this.spot.intensity = damp(this.spot.intensity, lightOn ? 34 : 0, 20, dt);
		MAT.lens.emissiveIntensity = lightOn ? 4 : 0;
		this.flashLit = lightOn;

		this.animateView(dt, input, using, time);
		this._hoseT -= dt; if (this._hoseT <= 0) { this._hoseT = 0.08; this.updateHoses(); }
	}

	lineOk(t) {
		if (!t.line) return true;
		const st = this.stations[t.line]; const d = st.pos.distanceTo(this.player.pos);
		if (d > 30) { if (!this._warned) { this.ui.toast('The hose does not reach this far', 'warn'); this._warned = true; setTimeout(() => (this._warned = false), 4000); } return false; }
		return true;
	}

	nozzleWorld(id) {
		const v = this.views[id]; const n = v.userData.nozzle || v.userData.head || new THREE.Vector3(0, 0, -0.3);
		// view model space -> world (view camera sits at origin looking -z, same as main camera)
		const local = n.clone().applyMatrix4(v.matrix);
		return local.applyMatrix4(this.camera.matrixWorld);
	}

	emitSpray(t, nozzle, end, dist, dir, hit) {
		const P = this.particles; const n = t.id === 'washer' ? 5 : t.id === 'hose' ? 4 : 2;
		const type = t.id === 'foam' ? 'foam' : t.id === 'degreaser' ? 'degr' : 'water';
		for (let i = 0; i < n; i++) {
			const sp = t.speed * (0.9 + Math.random() * 0.2); const j = t.id === 'washer' ? 0.012 : 0.05;
			const d = dir.clone().add(new THREE.Vector3((Math.random() - 0.5) * j, (Math.random() - 0.5) * j, (Math.random() - 0.5) * j)).normalize();
			const life = Math.min(dist / sp, 1.4);
			const st = Math.random() * 0.5;
			P.spawn(type, nozzle.x + d.x * sp * st * 0.02, nozzle.y + d.y * sp * st * 0.02, nozzle.z + d.z * sp * st * 0.02, d.x * sp, d.y * sp, d.z * sp, life, t.id === 'washer' ? 0.7 : 1);
		}
		if (hit) {
			const nn = hit.face.normal.clone().transformDirection(hit.object.matrixWorld); const p = hit.point;
			const m = t.id === 'washer' ? 4 : 2;
			for (let i = 0; i < m; i++) {
				const v = nn.clone().multiplyScalar(1 + Math.random() * 2.5).add(new THREE.Vector3((Math.random() - 0.5) * 3, (Math.random() - 0.2) * 2, (Math.random() - 0.5) * 3));
				P.spawn(type === 'water' ? 'splash' : type, p.x, p.y, p.z, v.x, v.y, v.z, 0.5 + Math.random() * 0.4, 1);
			}
			if (type === 'water' && Math.random() < (t.id === 'washer' ? 0.6 : 0.3)) P.spawn('mist', p.x, p.y, p.z, nn.x * 0.8, nn.y * 0.8 + 0.2, nn.z * 0.8, 1.2, 1);
			if (type === 'water' && Math.abs(nn.y) < 0.7 && Math.random() < 0.35) P.spawn('drip', p.x + nn.x * 0.02, p.y - 0.1 - Math.random() * 0.3, p.z + nn.z * 0.02, 0, -0.2, 0, 2.5, 1);
		}
	}

	animateView(dt, input, using, time) {
		this.swap = Math.max(0, this.swap - dt * 4);
		const id = this.current; if (!id) return;
		const v = this.views[id]; const base = VIEW[id];
		const pl = this.player; const sp = Math.hypot(pl.vel.x, pl.vel.z);
		const bob = Math.sin(pl.bob) * 0.008 * Math.min(1, sp / 2.4), bobX = Math.cos(pl.bob * 0.5) * 0.01 * Math.min(1, sp / 2.4);
		let px = base.p[0] + bobX, py = base.p[1] + bob - this.swap * 0.35, pz = base.p[2];
		let rx = base.r[0], ry = base.r[1], rz = base.r[2];
		const t = TOOL_BY_ID[id];
		if (using) {
			if (t.type === 'spray') {
				const k = id === 'washer' ? 0.004 : 0.002; px += (Math.random() - 0.5) * k; py += (Math.random() - 0.5) * k; rx += 0.02;
				if (id === 'degreaser') { const pump = Math.max(0, Math.sin(time * 18)); rx += pump * 0.05; }
			} else if (id === 'cloth' || id === 'polish') {
				px += Math.cos(this.phase) * 0.06; py += Math.sin(this.phase) * 0.05 + 0.04; pz -= 0.12; rz += Math.sin(this.phase) * 0.15;
			} else if (id === 'vacuum') {
				px += Math.sin(this.phase * 0.4) * 0.08; ry += Math.sin(this.phase * 0.4) * 0.12;
			} else {
				const s = Math.sin(this.phase); px += s * (id === 'brushL' ? 0.07 : 0.05); pz -= 0.1 + Math.abs(Math.cos(this.phase)) * 0.03; py += 0.03; rz += s * 0.12;
			}
			// pull the contact tool toward the surface when it is in reach
			if (t.type === 'contact' && this.aim && this.aim.inReach) { pz -= Math.min(0.18, Math.max(0, (t.reach - this.aim.dist) * 0.06)); }
		}
		v.position.set(damp(v.position.x, px, 18, dt), damp(v.position.y, py, 18, dt), damp(v.position.z, pz, 18, dt));
		v.rotation.set(damp(v.rotation.x, rx, 14, dt), damp(v.rotation.y, ry, 14, dt), damp(v.rotation.z, rz, 14, dt));
		v.updateMatrix();
	}

	updateHoses() {
		for (const [id, mesh] of Object.entries(this.hoses)) {
			const t = TOOL_BY_ID[id]; const st = this.stations[t.line]; const p = this.props[id];
			const start = st.outlet.clone();
			let end;
			if (p.state === 'held' && this.current === id) end = this.nozzleWorld(id).clone().lerp(this.camera.getWorldPosition(new THREE.Vector3()), 0.55).add(new THREE.Vector3(0, -0.35, 0));
			else if (p.state === 'held') end = this.player.pos.clone().add(new THREE.Vector3(0.2, 0.9, 0));
			else end = p.obj.position.clone();
			const d = end.distanceTo(start);
			if (p.state === 'station' && d < 1.5) { mesh.visible = false; continue; }
			mesh.visible = true;
			const pts = [start];
			const fy = (x, z) => (Math.abs(x) < 0.55 && z > -7 && z < 3.6) ? -1.48 : 0.03;
			const s1 = start.clone().lerp(end, 0.12); s1.y = fy(s1.x, s1.z); pts.push(s1);
			const n = Math.max(2, Math.floor(d / 2.5));
			for (let i = 1; i < n; i++) { const q = start.clone().lerp(end, 0.12 + 0.76 * i / n); q.x += Math.sin(i * 1.7) * 0.4; q.z += Math.cos(i * 1.3) * 0.4; q.y = fy(q.x, q.z); pts.push(q); }
			const s2 = start.clone().lerp(end, 0.9); s2.y = Math.max(fy(s2.x, s2.z), Math.min(end.y - 0.6, this.player.pos.y + 0.03)); pts.push(s2);
			pts.push(end);
			mesh.geometry.dispose();
			mesh.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), Math.min(80, 12 + n * 6), id === 'hose' ? 0.016 : 0.012, 5, false);
		}
	}
}
