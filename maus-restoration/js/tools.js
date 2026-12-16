// Cleaning tools: definitions, how each one changes the dirt layers, world props and stations,
// first-person view models with their animations, hoses back to the machines, spray particles.
import * as THREE from 'three';
import { Rope } from './rope.js';
import { cyl, boxMM, lathe, tube, clamp, damp } from './util.js';
import { buildStations } from './props.js';
import { PAINTS, canModel } from './paintshop.js';
import { buildToolModel } from './toolmodels.js';
import { Stickers, DESIGNS, stickerMaterials } from './stickers.js';

export const MAX_HANDS = 3;

// ---------------------------------------------------------------- dirt layer operations
export const REM = { mud: 0, dust: 0, grease: 0, rust: 0, water: 0, soot: 0, grind: 0, any: 0 };
const C0 = (c) => c.C;
// brushing soot: smears without remover, comes off once the gel has soaked in
function soot(c, k, s, withGel) { const E = c.E; const gel = E[k + 2] > 25; const so = sub(E, k, (gel ? withGel : 0.25) * s, gel ? 0 : 0.35); if (gel) sub(E, k + 2, 0.4 * s); return so; }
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
		const E = c.E; const gel = E[k + 2] > 25; sub(E, k + 2, 4.0 * s); const so = sub(E, k, (gel ? 2.6 : 0.25) * s, gel ? 0 : 0.3);
		REM.mud += m; REM.dust += d; REM.grease += g; REM.soot += so; REM.any += m + d + g + so;
	},
	hose(c, k, s) {
		const A = c.A, B = c.B, C = c.C; const foam = B[k + 3] > 25, deg = C[k + 1] > 25;
		const m = sub(A, k, 2.4 * s, foam ? 0.12 : 0.42);
		const d = sub(A, k + 1, 4.5 * s, 0.05);
		const g = sub(A, k + 2, (foam || deg ? 1.6 : 0.06) * s) + sub(A, k + 3, (deg ? 1.3 : 0.04) * s);
		sub(B, k + 1, 2.0 * s); add(B, k + 2, 4.0 * s); sub(B, k + 3, 4.0 * s); sub(C, k + 1, 4.0 * s);
		if (m + d + g > 0) C[k + 2] = 230;
		const E = c.E; const gel = E[k + 2] > 25; sub(E, k + 2, 3.2 * s); const so = sub(E, k, (gel ? 2.0 : 0.1) * s, gel ? 0 : 0.4);
		REM.mud += m; REM.dust += d; REM.grease += g; REM.soot += so; REM.any += m + d + g + so;
	},
	foam(c, k, s) { add(c.B, k + 3, 2.4 * s); add(c.B, k + 2, 0.35 * s); },
	degreaser(c, k, s) { add(c.C, k + 1, 2.2 * s); add(c.B, k + 2, 0.2 * s, 0.6); },
	brushL(c, k, s) {
		const A = c.A, B = c.B, C = c.C; const f = c.narrow ? 0.55 : 1; const wet = B[k + 2] > 35 || B[k + 3] > 25 ? 1.8 : 1; const sol = B[k + 3] > 25 || C[k + 1] > 25;
		const m = sub(A, k, 1.7 * s * f * wet), d = sub(A, k + 1, 1.8 * s * f);
		const g = sub(A, k + 2, (sol ? 1.6 : 0.2) * s * f) + sub(A, k + 3, (C[k + 1] > 25 ? 1.3 : 0.1) * s * f);
		const r = sub(B, k, 0.5 * s * f); sub(B, k + 1, 0.2 * s); sub(C, k, 0.3 * s);
		const so = soot(c, k, s * f, 3.0);
		REM.mud += m; REM.dust += d; REM.grease += g; REM.rust += r; REM.soot += so; REM.any += m + d + g + r + so;
	},
	brushS(c, k, s) {
		const A = c.A, B = c.B, C = c.C; const wet = B[k + 2] > 35 || B[k + 3] > 25 ? 1.7 : 1; const sol = B[k + 3] > 25 || C[k + 1] > 25;
		const m = sub(A, k, 2.0 * s * wet), d = sub(A, k + 1, 2.0 * s);
		const g = sub(A, k + 2, (sol ? 2.0 : 0.35) * s) + sub(A, k + 3, (C[k + 1] > 25 ? 1.6 : 0.15) * s);
		const r = sub(B, k, 1.0 * s); sub(B, k + 1, 0.3 * s); sub(C, k, 0.3 * s);
		const so = soot(c, k, s, 3.8);
		REM.mud += m; REM.dust += d; REM.grease += g; REM.rust += r; REM.soot += so; REM.any += m + d + g + r + so;
	},
	cloth(c, k, s) {
		const A = c.A, B = c.B, C = c.C; const deg = C[k + 1] > 25;
		const d = sub(A, k + 1, 2.6 * s); const res = sub(B, k + 1, 3.2 * s); sub(B, k + 2, 2.6 * s); sub(B, k + 3, 1.6 * s); sub(C, k + 1, 1.2 * s);
		const g = sub(A, k + 2, (deg ? 1.8 : 0.25) * s) + sub(A, k + 3, (deg ? 1.6 : 0.2) * s);
		const m = A[k] < 60 ? sub(A, k, 0.6 * s) : sub(A, k, 0.04 * s);
		const so = soot(c, k, s, 1.2); sub(c.E, k + 2, 1.0 * s);
		REM.dust += d; REM.grease += g; REM.mud += m; REM.soot += so; REM.any += d + g + m + res + so;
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
	// soot remover: alkaline gel that clings to the surface and loosens carbon while it soaks
	sootgel(c, k, s) { add(c.E, k + 2, 2.6 * s); add(c.B, k + 2, 0.15 * s, 0.5); },
	// flap disc: takes burnt paint, soot, rust and paint off down to bright steel
	grinder(c, k, s) {
		const A = c.A, B = c.B, E = c.E, D = c.D;
		const sc = sub(E, k + 1, 2.4 * s), so = sub(E, k, 3.0 * s), r = sub(B, k, 2.4 * s);
		const m = sub(A, k, 3 * s) + sub(A, k + 1, 3 * s) + sub(A, k + 2, 2 * s) + sub(A, k + 3, 2 * s); sub(C0(c), k, 2 * s);
		const a = D[k + 3]; if (a) { const na = Math.max(0, a - Math.ceil(2.4 * s * 255)); const f = na / a; for (let j = 0; j < 4; j++) D[k + j] = Math.round(D[k + j] * f); c.dirtyD = true; }
		add(E, k + 3, 2.2 * s);
		REM.grind += sc + so + r + 0.02 * s; REM.soot += so; REM.rust += r; REM.any += sc + so + r + m;
	},
	// spray paint: premultiplied colour in D.rgb, coverage in D.a
	paint(c, k, s) {
		const D = c.D; const a = D[k + 3] / 255; const t = Math.min(1 - a + 0.02, s * 2.2); if (t <= 0) return;
		const na = Math.min(1, a + t); const w = t / (a + t);
		for (let j = 0; j < 3; j++) { const old = a > 0.004 ? D[k + j] / 255 / a : PCOL[j]; D[k + j] = Math.round((old * (1 - w) + PCOL[j] * w) * na * 255); }
		D[k + 3] = Math.round(na * 255); c.dirtyD = true;
	},
};
const PCOL = [0, 0, 0];
export const PRIMER = { id: 'primer', name: 'Red oxide primer', de: 'GRUNDIERUNG', col: [0.42, 0.17, 0.11] };

// ---------------------------------------------------------------- definitions
export const TOOLS = [
	{ id: 'washer', key: '1', name: 'Pressure Washer', short: 'Washer', type: 'spray', range: 9, rays: 3, spread: 0.035, r0: 0.12, r1: 0.55, speed: 32, station: 'washer', line: 'washerCart', len: 16, hint: 'Blasts loose mud and dust. Stubborn mud needs a brush.' },
	{ id: 'hose', key: '2', name: 'Water Hose', short: 'Hose', type: 'spray', range: 6.5, rays: 2, spread: 0.06, r0: 0.18, r1: 0.6, speed: 12, station: 'hose', line: 'hoseReel', len: 24, hint: 'Gentle rinse: wets surfaces and washes off foam and degreaser.' },
	{ id: 'foam', key: '3', name: 'Foam Sprayer', short: 'Foam', type: 'spray', range: 4.2, rays: 3, spread: 0.09, r0: 0.2, r1: 0.55, speed: 7, station: 'foam', hint: 'Coats grime in foam so brushes and water lift it faster.' },
	{ id: 'brushL', key: '4', name: 'Large Scrubbing Brush', short: 'Big brush', type: 'contact', reach: 2.4, radius: 0.32, station: 'brushL', hint: 'Scrubs stubborn mud and light rust on big plates. Weak in tight spaces.' },
	{ id: 'brushS', key: '5', name: 'Small Detailing Brush', short: 'Detail brush', type: 'contact', reach: 2.0, radius: 0.13, station: 'brushS', hint: 'For tracks, wheels, bolts and corners. Best rust and grease removal.' },
	{ id: 'cloth', key: '6', name: 'Microfiber Cloth', short: 'Cloth', type: 'contact', reach: 2.0, radius: 0.3, station: 'cloth', hint: 'Wipes dust, water spots and degreased grease.' },
	{ id: 'polish', key: '7', name: 'Metal Polish', short: 'Polish', type: 'contact', reach: 2.0, radius: 0.34, station: 'polish', hint: 'Buffs clean, dry surfaces to a deep shine. Removes water spots.' },
	{ id: 'vacuum', key: '8', name: 'Industrial Vacuum', short: 'Vacuum', type: 'contact', reach: 2.5, radius: 0.24, station: 'vacuum', line: 'vacUnit', len: 13, hint: 'Sucks up dry dust and dirt crumbs. Ideal for the interior.' },
	{ id: 'degreaser', key: '9', name: 'Degreaser', short: 'Degreaser', type: 'spray', range: 3.0, rays: 2, spread: 0.07, r0: 0.16, r1: 0.4, speed: 6, station: 'degreaser', hint: 'Dissolves grease and oil. Then scrub, wipe or rinse.' },
	{ id: 'flashlight', key: '0', name: 'Inspection Flashlight', short: 'Flashlight', type: 'light', station: 'flashlight', hint: 'Lights dark areas. Remaining dirt glows in the beam. F toggles it any time.' },
	...PAINTS.map((p) => ({ id: p.id, name: `${p.name} spray can`, short: p.name, type: 'paint', color: p.col, tint: (({ r, g, b }) => [r, g, b])(new THREE.Color().setRGB(...p.col, THREE.SRGBColorSpace)), range: 1.8, rays: 2, spread: 0.03, r0: 0.035, r1: 0.2, speed: 8, station: p.id, paint: true, hint: 'Hold the left button to spray. Paint over dirt comes off when that dirt is cleaned.' })),
	{ id: 'sootgel', name: 'Soot Remover Gel', short: 'Soot gel', type: 'spray', range: 2.6, rays: 2, spread: 0.06, r0: 0.14, r1: 0.36, speed: 5, station: 'sootgel', hint: 'Rußlöser: alkaline gel for soot from blasts and fire. Let it soak, scrub with a brush, rinse off.' },
	{ id: 'grinder', name: 'Angle Grinder', short: 'Grinder', type: 'contact', reach: 1.5, radius: 0.12, station: 'grinder', hint: 'Flap disc: grinds burnt paint, hole edges and weld beads down to bright steel. Bare steel must be primed.' },
	{ id: 'template', name: 'Template Kit', short: 'Template', type: 'job', reach: 1.8, station: 'template', hint: 'Card and scriber: trace a damaged spot, then transfer the shape onto stock plate at the cutting table.' },
	{ id: 'plasma', name: 'Plasma Cutter Torch', short: 'Plasma', type: 'job', reach: 1.4, station: 'plasma', line: 'plasmaUnit', len: 7, hint: 'Cuts steel plate. Hold the torch on the marked line and follow it all the way round.' },
	{ id: 'welder', name: 'MIG Welding Gun', short: 'Welder', type: 'job', reach: 1.4, station: 'welder', line: 'welderUnit', len: 18, hint: 'Tack a patch at four points first, then run a continuous seam all the way round.' },
	{ id: 'patch', name: 'Cut Steel Patch', short: 'Patch', type: 'job', reach: 1.8, station: 'patch', hint: 'Hold it over the prepared hole and click to fit it.' },
	{ id: 'primer', name: 'Red oxide primer', short: 'Primer', type: 'paint', color: PRIMER.col, tint: (({ r, g, b }) => [r, g, b])(new THREE.Color().setRGB(...PRIMER.col, THREE.SRGBColorSpace)), range: 1.8, rays: 2, spread: 0.03, r0: 0.05, r1: 0.22, speed: 8, station: 'primer', hint: 'Seals bare steel against rust after grinding and welding. Spray until it is evenly red.' },
	{ id: 'stickers', name: 'Sticker book', short: 'Stickers', type: 'sticker', reach: 2.8, station: 'stickers', hint: 'Click to stick, R for the next design, right click peels a sticker off.' },
];
export const TOOL_BY_ID = Object.fromEntries(TOOLS.map((t) => [t.id, t]));

// ---------------------------------------------------------------- models (metres, pointing along -Z)
const M = (color, rough = 0.5, metal = 0.2, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
const MAT = {
	black: M(0x1a1a1a, 0.5, 0.2), yellow: M(0xe0a81a, 0.4, 0.1), steel: M(0xb8bcc0, 0.25, 0.95), brass: M(0xb08d42, 0.3, 0.9), green: M(0x2f6b3a, 0.45, 0.1),
	blue: M(0x2457a8, 0.85, 0.0), white: M(0xe8e8e4, 0.35, 0.0), red: M(0xa82518, 0.4, 0.2), wood: M(0x9a7350, 0.7, 0), bristle: M(0x2a2420, 0.9, 0), orange: M(0xd8681a, 0.6, 0),
	lens: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d0, emissiveIntensity: 0, roughness: 0.1 }), clear: new THREE.MeshStandardMaterial({ color: 0x8fd0a0, roughness: 0.15, transparent: true, opacity: 0.7 }),
	hose: M(0x1d1d1d, 0.7, 0.05), hoseGreen: M(0x2e6a30, 0.55, 0.05), grey: M(0x6a6e70, 0.45, 0.5),
	amber: new THREE.MeshStandardMaterial({ color: 0xd08a28, roughness: 0.2, transparent: true, opacity: 0.8 }), blueTool: M(0x1f5fa8, 0.45, 0.2),
	disc: M(0x6a5a44, 0.85, 0.1), card: M(0xb89466, 0.9, 0), cardDark: M(0x8a6a44, 0.9, 0), copper: M(0xb06a3a, 0.3, 0.9), bare: M(0x9a9da0, 0.35, 0.9),
	cable: M(0x161616, 0.6, 0.05),
};
const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; return o; };

function model(id) {
	const paint = id === 'primer' ? PRIMER : PAINTS.find((p) => p.id === id); if (paint) { const g = canModel(paint, mesh); g.userData.nozzle = new THREE.Vector3(0, 0.195, -0.012); return g; }
	const detailed = buildToolModel(id, { lens: MAT.lens }); if (detailed) return detailed;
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
	} else if (id === 'sootgel') {
		at(mesh(cyl(0.05, 0.052, 0.22, 18), MAT.amber), 0, -0.14, 0.0);
		at(mesh(cyl(0.02, 0.03, 0.05, 12), MAT.black), 0, -0.01, 0);
		at(mesh(boxMM(-0.024, 0.015, -0.07, 0.024, 0.065, 0.03), MAT.black));
		at(mesh(boxMM(-0.009, -0.045, -0.065, 0.009, 0.015, -0.045), MAT.orange), 0, 0, 0, -0.2);
		at(mesh(cyl(0.009, 0.009, 0.025, 8, 'z'), MAT.black), 0, 0.045, -0.085);
		g.userData.nozzle = new THREE.Vector3(0, 0.045, -0.1);
	} else if (id === 'grinder') {
		at(mesh(cyl(0.036, 0.034, 0.24, 16, 'z'), MAT.blueTool), 0, 0, -0.02);
		at(mesh(cyl(0.03, 0.026, 0.07, 14, 'z'), MAT.black), 0, 0, 0.13);
		at(mesh(boxMM(-0.035, -0.04, -0.2, 0.035, 0.03, -0.13), MAT.grey));
		at(mesh(cyl(0.012, 0.012, 0.03, 8), MAT.steel), 0, -0.055, -0.17);
		at(mesh(cyl(0.0625, 0.0625, 0.01, 28), MAT.disc), 0, -0.075, -0.17);
		at(mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.025, 24, 1, true, Math.PI * 0.2, Math.PI * 1.2), MAT.steel), 0, -0.062, -0.17);
		at(mesh(cyl(0.012, 0.014, 0.11, 10, 'x'), MAT.black), 0.075, 0, -0.16);
		g.userData.head = new THREE.Vector3(0, -0.08, -0.17);
	} else if (id === 'template') {
		at(mesh(boxMM(-0.13, -0.002, -0.13, 0.13, 0.002, 0.13), MAT.card));
		at(mesh(boxMM(-0.06, 0.002, -0.07, 0.07, 0.003, 0.06), MAT.cardDark));
		at(mesh(cyl(0.004, 0.004, 0.16, 8, 'z'), MAT.steel), 0.1, 0.012, -0.02);
		at(mesh(cyl(0.007, 0.007, 0.08, 8, 'z'), MAT.yellow), 0.1, 0.012, 0.06);
		g.userData.head = new THREE.Vector3(0, 0, -0.14);
	} else if (id === 'plasma') {
		at(mesh(cyl(0.02, 0.022, 0.16, 12, 'z'), MAT.black), 0, 0, 0.02);
		at(mesh(cyl(0.016, 0.02, 0.07, 12, 'z'), MAT.black), 0, -0.012, -0.08, -0.5);
		at(mesh(cyl(0.012, 0.016, 0.03, 12, 'z'), MAT.copper), 0, -0.035, -0.115, -0.5);
		at(mesh(boxMM(-0.006, -0.03, -0.01, 0.006, -0.018, 0.04), MAT.red));
		g.userData.nozzle = new THREE.Vector3(0, -0.045, -0.13); g.userData.hoseAt = new THREE.Vector3(0, 0, 0.1);
	} else if (id === 'welder') {
		at(mesh(cyl(0.021, 0.024, 0.16, 12, 'z'), MAT.black), 0, 0, 0.03);
		at(mesh(tube([[0, 0, -0.05], [0, -0.005, -0.12], [0, -0.03, -0.18], [0, -0.06, -0.21]], 0.009, 8, 12), MAT.black));
		at(mesh(cyl(0.008, 0.013, 0.04, 12, 'z'), MAT.copper), 0, -0.07, -0.225, -0.9);
		at(mesh(boxMM(-0.006, -0.032, -0.02, 0.006, -0.018, 0.03), MAT.yellow));
		g.userData.nozzle = new THREE.Vector3(0, -0.085, -0.24); g.userData.hoseAt = new THREE.Vector3(0, 0, 0.11);
	} else if (id === 'patch') {
		const pm = mesh(cyl(0.12, 0.12, 0.012, 8), MAT.bare); pm.name = 'patchMesh'; at(pm);
		g.userData.head = new THREE.Vector3(0, 0, -0.1);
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
	} else if (id === 'stickers') {
		// ring binder with a sticker sheet showing on the cover
		const sm = stickerMaterials();
		at(mesh(boxMM(-0.12, 0, -0.16, 0.12, 0.028, 0.16), new THREE.MeshStandardMaterial({ color: 0x22282b, roughness: 0.6 })));
		at(mesh(boxMM(-0.112, 0.028, -0.152, 0.112, 0.03, 0.152), MAT.white));
		const ds = ['kreuz', 'maus', 'logo', 'wappen'];
		ds.forEach((d, i) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.09), sm[d]); q.rotation.x = -Math.PI / 2; q.position.set(-0.05 + (i % 2) * 0.1, 0.031, -0.06 + Math.floor(i / 2) * 0.12); g.add(q); });
		for (let i = 0; i < 3; i++) at(mesh(cyl(0.012, 0.012, 0.01, 10, 'x'), MAT.steel), -0.125, 0.014, -0.1 + i * 0.1);
		g.userData.head = new THREE.Vector3(0, 0, -0.2);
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
	hose: { p: [0.2, -0.165, -0.36], r: [0, 0.06, 0] },
	foam: { p: [0.2, -0.17, -0.38], r: [0, 0.06, 0] },
	degreaser: { p: [0.22, -0.13, -0.42], r: [0, 0.2, 0] },
	brushL: { p: [0.2, -0.29, -0.2], r: [-0.22, -0.12, 0] },
	brushS: { p: [0.2, -0.18, -0.38], r: [-0.25, 0.15, 0] },
	cloth: { p: [0.17, -0.2, -0.42], r: [-0.2, 0.2, 0] },
	polish: { p: [0.18, -0.18, -0.42], r: [-0.25, 0.1, 0] },
	vacuum: { p: [0.2, -0.28, -0.25], r: [-0.2, -0.1, 0] },
	flashlight: { p: [0.2, -0.18, -0.36], r: [0, 0.04, 0] },
	stickers: { p: [0.24, -0.29, -0.4], r: [1.05, -0.4, 0.12] },
	sootgel: { p: [0.22, -0.13, -0.42], r: [0, 0.2, 0] },
	grinder: { p: [0.17, -0.2, -0.34], r: [0.25, 0.05, 0.1] },
	template: { p: [0.14, -0.22, -0.42], r: [1.15, 0.1, 0.05] },
	plasma: { p: [0.17, -0.15, -0.36], r: [0.1, 0.08, 0] },
	welder: { p: [0.17, -0.14, -0.36], r: [0.12, 0.08, 0] },
	patch: { p: [0.12, -0.24, -0.4], r: [1.2, 0.0, 0.1] },
	primer: { p: [0.2, -0.27, -0.4], r: [0, 0.1, 0] },
};
for (const p of PAINTS) VIEW[p.id] = { p: [0.2, -0.27, -0.4], r: [0, 0.1, 0] };

// ---------------------------------------------------------------- tool system
export class ToolSystem {
	constructor(ctx) {
		Object.assign(this, ctx); // scene, viewScene, viewCam, camera, player, audio, particles, stations, colliders, paintTargets, T, ui, sys
		this.owned = new Set(); this.slots = new Array(MAX_HANDS).fill(null); this.active = 0; this.current = null; this.flashOn = false; this.lowered = false;
		this.props = {}; this.views = {};
		this.ray = new THREE.Raycaster(); this.ray.firstHitOnly = true;
		this.phase = 0; this.useT = 0; this.swap = 0; this.mouseScrub = 0; this.lastHit = null; this.aim = null;
		this.taut = null;
		this.stickers = new Stickers(); this.design = 0; this._stickCd = 0;
		// tool sites: the garage, and the outdoor training area used before the garage opens
		if (!this.sites) this.sites = { garage: { st: this.stations, opts: {} } };
		this.stationColliders = []; this.tables = {};
		for (const [name, S] of Object.entries(this.sites)) {
			const cols = buildStations(this.scene, this.colliders, this.T, S.st, S.opts);
			for (const m of cols) { m.geometry.computeBoundsTree && m.geometry.computeBoundsTree(); this.stationColliders.push(m); }
			if (cols.table) this.tables[name] = cols.table;
		}
		this.site = this.site || 'garage'; this.stations = this.sites[this.site].st;
		this.propGroup = new THREE.Group(); this.scene.add(this.propGroup);
		for (const t of TOOLS) {
			const home = this.homeFor(t.id, this.site);
			const p = model(t.id); p.position.copy(home.pos); p.rotation.copy(home.rot);
			p.userData.tool = t.id; p.traverse((m) => { if (m.isMesh) m.userData.tool = t.id; });
			this.propGroup.add(p);
			this.props[t.id] = { obj: p, state: t.id === 'patch' ? 'away' : 'station', home };
			if (t.id === 'patch') p.visible = false;
			const v = model(t.id); v.visible = false; v.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; } });
			this.viewScene.add(v); this.views[t.id] = v;
		}
		// flashlight beam
		this.spot = new THREE.SpotLight(0xfff1dc, 0, 22, 0.42, 0.55, 1.4);
		this.spot.castShadow = !!ctx.Q.flashShadow; this.spot.shadow.mapSize.set(512, 512); this.spot.shadow.camera.near = 0.1; this.spot.shadow.bias = -0.0008;
		this.camera.add(this.spot); this.spot.position.set(0.15, -0.12, 0.05); this.spot.target.position.set(0.05, -0.05, -5); this.camera.add(this.spot.target);
		// hoses: each line tool hangs on a simulated hose that pays out from its station
		this.ropes = {};
		for (const t of TOOLS) if (t.line) {
			const R = new Rope({ len: t.len, radius: t.id === 'hose' ? 0.016 : t.id === 'vacuum' ? 0.019 : 0.011, material: t.id === 'hose' ? MAT.hoseGreen : MAT.hose, cast: (o, d, f) => this.player.cast(o, d, f) });
			this.scene.add(R.mesh); this.ropes[t.id] = R;
		}
		this.resetRopes();
		// sticker placement preview: a flat ghost of the design at the crosshair
		this.ghost = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6 }));
		this.ghost.visible = false; this.ghost.renderOrder = 6; this.scene.add(this.ghost);
	}

	serialize() {
		const o = {}; for (const [id, p] of Object.entries(this.props)) o[id] = { state: p.state, pos: p.obj.position.toArray(), rot: [p.obj.rotation.x, p.obj.rotation.y, p.obj.rotation.z] };
		return { props: o, slots: this.slots.slice(), active: this.active, flash: this.flashOn, stickers: this.stickers.serialize(), design: this.design, site: this.site };
	}
	load(d) {
		if (!d) return;
		const held = [];
		if (d.site && this.sites[d.site] && d.site !== this.site) this.setSite(d.site);
		for (const [id, s] of Object.entries(d.props || {})) {
			const p = this.props[id]; if (!p) continue;
			p.state = s.state; p.obj.position.fromArray(s.pos); p.obj.rotation.set(...s.rot);
			if (s.state === 'reeling') { p.state = 'station'; p.obj.position.copy(p.home.pos); p.obj.rotation.copy(p.home.rot); }
			if (s.state === 'held') held.push(id); else p.obj.visible = s.state !== 'away';
			if (id === 'patch' && s.state === 'station') p.home = { pos: p.obj.position.clone(), rot: p.obj.rotation.clone() };
		}
		// older saves carried every tool at once: keep the selected one and two more, the rest go home
		let order = d.slots ? d.slots.filter((id) => id && held.includes(id)) : [d.current, ...held.filter((id) => id !== d.current)].filter((id) => id && held.includes(id));
		order = order.slice(0, MAX_HANDS);
		for (const id of held) if (!order.includes(id)) { const p = this.props[id]; p.state = 'station'; p.obj.position.copy(p.home.pos); p.obj.rotation.copy(p.home.rot); p.obj.visible = true; }
		this.slots.fill(null);
		if (d.slots) d.slots.forEach((id, i) => { if (id && order.includes(id)) this.slots[i] = id; });
		else order.forEach((id, i) => (this.slots[i] = id));
		this.owned = new Set(this.slots.filter(Boolean));
		for (const id of this.owned) this.props[id].obj.visible = false;
		this.design = (d.design | 0) % DESIGNS.length;
		this.selectSlot(d.slots ? d.active | 0 : 0, true);
		this.flashOn = !!d.flash && this.owned.has('flashlight');
		if (d.stickers && this.sys) { this.scene.updateMatrixWorld(true); this.stickers.load(d.stickers, this.sys); }
		this.resetRopes();
	}

	homeFor(id, site) {
		const key = TOOL_BY_ID[id].station; const s = this.sites[site].st[key] || this.sites.garage.st[key];
		return { pos: s.pos.clone(), rot: new THREE.Euler(s.rotX || 0, s.rotY || 0, 0, 'YXZ') };
	}
	// move every tool to the stations of a site (the crew carries the kit); tools in hand are put back
	setSite(site) {
		this.site = site; this.stations = this.sites[site].st;
		for (const R of Object.values(this.ropes || {})) R.free = false;
		for (const [id, p] of Object.entries(this.props)) {
			if (p.state === 'held') this._release(id);
			p.home = this.homeFor(id, site);
			if (id === 'patch') { p.state = 'away'; p.obj.visible = false; continue; }
			p.obj.position.copy(p.home.pos); p.obj.rotation.copy(p.home.rot); p.state = 'station'; p.obj.visible = true;
		}
		if (this.audio.moveStation) { this.audio.moveStation('washer', this.stations.washerCart.pos); this.audio.moveStation('vacuum', this.stations.vacUnit ? this.stations.vacUnit.pos : this.sites.garage.st.vacUnit.pos); }
		this.resetRopes(); this._show();
	}
	// an item used up by a job (the patch once it is fitted)
	consume(id) {
		const p = this.props[id]; if (p.state === 'held') this._release(id);
		p.state = 'away'; p.obj.visible = false; this._show();
	}
	// make an item appear somewhere (the patch on the cutting table once it is cut free)
	place(id, pos, rotY = 0) {
		const p = this.props[id]; p.obj.position.copy(pos); p.obj.rotation.set(0, rotY, 0, 'YXZ'); p.state = 'station'; p.obj.visible = true;
		p.home = { pos: pos.clone(), rot: p.obj.rotation.clone() };
	}

	_show() {
		const id = this.lowered ? null : this.current;
		for (const [k, v] of Object.entries(this.views)) v.visible = k === id;
		this.ui.setHands(this.slots, this.active, this.current ? TOOL_BY_ID[this.current] : null, this.current === 'stickers' ? DESIGNS[this.design] : null);
	}
	selectSlot(i, silent = false) {
		this.active = (i + MAX_HANDS) % MAX_HANDS; this.current = this.slots[this.active]; this.swap = 1; this.lowered = false;
		if (!silent) this.audio.oneShot('equip', null);
		this._show();
	}
	cycle(dir) { this.selectSlot(this.active + (dir > 0 ? 1 : -1)); }
	// push/climb: hands busy, tool goes down without leaving the slot
	lower(on) { this.lowered = on; this.swap = 1; this._show(); }
	// legacy entry point (select by tool id or null)
	select(id, silent = false) {
		if (!id) { this.lower(true); return; }
		const i = this.slots.indexOf(id); if (i >= 0) this.selectSlot(i, silent);
	}
	pickUp(id) {
		if (this.owned.has(id)) return false;
		let i = this.slots[this.active] ? this.slots.indexOf(null) : this.active;
		if (i < 0) { this.ui.toast('Hands full: put an item down with G first (max 3)', 'warn'); this.audio.oneShot('click', null); return false; }
		const p = this.props[id]; if (this.ropes[id]) this.ropes[id].free = false;
		p.state = 'held'; p.obj.visible = false; this.slots[i] = id; this.owned.add(id);
		this.audio.oneShot('pickup', p.obj.position);
		this.ui.toast(`${TOOL_BY_ID[id].name} picked up  [${i + 1}]`);
		this.selectSlot(i, true);
		if (id === 'flashlight') this.ui.toast('Press F to switch the flashlight on or off', 'info');
		if (TOOL_BY_ID[id].line) this.ui.toast(`Hose length ${TOOL_BY_ID[id].len} m | E on its base reels it back in`, 'info');
		return true;
	}
	// put the held item down: back on its station when close, otherwise on the floor in front
	drop() {
		const id = this.current; if (!id || this.lowered) return;
		const p = this.props[id]; const home = p.home;
		const nearHome = home.pos.distanceTo(this.player.pos) < 2.4;
		if (nearHome) { p.obj.position.copy(home.pos); p.obj.rotation.copy(home.rot); p.state = 'station'; }
		else this._toFloor(id, this.player.pos.clone().addScaledVector(this.player.forward(), 0.7));
		this._release(id);
		this.audio.oneShot('drop', p.obj.position);
		this.ui.toast(nearHome ? `${TOOL_BY_ID[id].name} put back` : `${TOOL_BY_ID[id].name} put down`);
	}
	_toFloor(id, at) {
		const p = this.props[id]; const o = at.clone(); o.y += 1.0;
		const h = this.player.cast(o, new THREE.Vector3(0, -1, 0), 4);
		p.obj.position.set(o.x, h ? h.point.y + 0.03 : this.player.pos.y + 0.03, o.z);
		if (id === 'washer' || id === 'vacuum' || id === 'brushL') p.obj.rotation.set(-Math.PI / 2 * 0.98, this.player.yaw, 0, 'YXZ'); else p.obj.rotation.set(0, this.player.yaw, 0, 'YXZ');
		p.state = 'dropped';
	}
	_release(id) {
		const p = this.props[id]; p.obj.visible = true; this.owned.delete(id);
		const i = this.slots.indexOf(id); if (i >= 0) this.slots[i] = null;
		if (id === 'flashlight') this.flashOn = false;
		this.audio.tool(id, false);
		if (this.current === id) this.current = null;
		this._show();
	}
	toggleFlash() {
		if (!this.owned.has('flashlight')) { this.ui.toast('Pick up the inspection flashlight first', 'warn'); return; }
		this.flashOn = !this.flashOn; this.audio.oneShot('click', null);
	}
	nextDesign() {
		if (this.current !== 'stickers' || this.lowered) return false;
		this.design = (this.design + 1) % DESIGNS.length; this.audio.oneShot('click', null);
		this.ui.toast(`Sticker: ${DESIGNS[this.design].name}`, 'info', 1800); this._show(); return true;
	}
	// right click with the sticker book: peel the sticker under the crosshair
	peel() {
		if (this.current !== 'stickers' || this.lowered) return false;
		const eye = this.camera.getWorldPosition(new THREE.Vector3()), look = this.camera.getWorldDirection(new THREE.Vector3());
		this.ray.set(eye, look); this.ray.far = 3; this.ray.firstHitOnly = false;
		const h = this.ray.intersectObjects(this.stickers.meshes(), false); this.ray.firstHitOnly = true;
		if (!h.length) return false;
		const rec = this.stickers.find(h[0].object); if (rec) { this.stickers.remove(rec); this.audio.oneShot('cloth', h[0].point); this.ui.toast('Sticker peeled off', 'info', 1500); return true; }
		return false;
	}

	// hoses have a fixed length: once the hose is paid out and pulled tight the player cannot walk further
	// away. No yank, no dropped tool: walking outward is simply stopped. The direction follows the hose,
	// so it also holds when it wraps around the tank.
	tether(dt, input) {
		this.taut = null;
		for (const id of this.slots) {
			const t = id && TOOL_BY_ID[id]; const R = t && this.ropes[id]; if (!R || !R.taut) continue;
			if (this.player.mode !== 'walk') continue;
			this.taut = id;
			const ux = -R.pull.x, uz = -R.pull.z; // outward, away from the hose
			const ex = Math.min(0.06, Math.max(0, R.stretch - 0.15) * 0.6); // eases the player back to the hose's reach, no yank
			this.player.shove(-ux * ex, -uz * ex); // never through a wall or into the pit
			const vo = this.player.vel.x * ux + this.player.vel.z * uz; if (vo > 0) { this.player.vel.x -= ux * vo; this.player.vel.z -= uz * vo; }
			break;
		}
	}

	// where the hose ends: the fitting on the gun in hand, at the hip when the hands are busy, or on the tool lying somewhere
	ropeEnd(id) {
		const p = this.props[id];
		if (p.state === 'held') {
			if (this.current === id && !this.lowered) { const v = this.views[id]; const ha = v.userData.hoseAt || new THREE.Vector3(0, 0, 0.1); return ha.clone().applyMatrix4(v.matrix).applyMatrix4(this.camera.matrixWorld); }
			const f = this.player.forward(); return this.player.pos.clone().add(new THREE.Vector3(-f.z * 0.22, 0.92, f.x * 0.22));
		}
		p.obj.updateMatrixWorld();
		const ha = p.obj.userData.hoseAt; return ha ? p.obj.localToWorld(ha.clone()) : p.obj.position.clone();
	}
	// where a tool's hose starts: its unit at the current site, or the one in the hall
	lineSt(id) { const k = TOOL_BY_ID[id].line; return this.stations[k] || this.sites.garage.st[k]; }
	resetRopes() {
		if (!this.ropes) return;
		for (const [id, R] of Object.entries(this.ropes)) { const st = this.lineSt(id); R.reset(st.outlet, this.ropeEnd(id)); R.mesh.visible = this.props[id].state !== 'away'; }
	}
	// E on a hose unit: the reel winds the hose in and drags the gun or head back home along the floor
	reelIn(id) {
		const p = this.props[id]; const t = TOOL_BY_ID[id];
		if (p.state === 'station') { this.ui.toast(`The ${t.name} is already on its base`, 'info', 2200); return; }
		if (p.state === 'reeling') return;
		if (p.state === 'held') this._release(id);
		p.state = 'reeling'; p.reelT = 0; p.obj.visible = true; this.ropes[id].free = true;
		this.audio.oneShot('click', p.obj.position);
		this.ui.toast(`Reeling the ${t.name} back in`, 'info', 2200);
	}
	_reelStep(id, R, st, dt) {
		const p = this.props[id]; p.reelT += dt;
		const k = (R.n - 1) * 3; p.obj.position.set(R.p[k], R.p[k + 1], R.p[k + 2]);
		const home = Math.hypot(R.p[k] - st.outlet.x, R.p[k + 2] - st.outlet.z) < 0.7 && R.n <= 4;
		if (home || p.reelT > 10) { // home, or snagged for too long: the crew lifts it back
			R.free = false; p.state = 'station'; p.obj.position.copy(p.home.pos); p.obj.rotation.copy(p.home.rot);
			R.reset(st.outlet, this.ropeEnd(id)); this.audio.oneShot('drop', p.obj.position);
		}
	}
	// put every tool back on its station: the reset button on the wall
	resetAll() {
		for (const [id, p] of Object.entries(this.props)) {
			if (p.state === 'away') continue;
			if (p.state === 'held') this._release(id);
			p.obj.position.copy(p.home.pos); p.obj.rotation.copy(p.home.rot); p.state = 'station'; p.obj.visible = true;
		}
		for (const R of Object.values(this.ropes)) R.free = false;
		this.flashOn = false; this.resetRopes(); this._show();
	}
	updateRopes(dt) {
		const cam = this.camera; Rope.view.pos.setFromMatrixPosition(cam.matrixWorld);
		Rope.view.k = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) / Math.max(1, innerHeight);
		for (const [id, R] of Object.entries(this.ropes)) {
			const p = this.props[id]; R.mesh.visible = p.state !== 'away'; if (!R.mesh.visible) continue;
			const st = this.lineSt(id); const end = this.ropeEnd(id);
			if (p.state === 'reeling') { R.update(dt, st.outlet, end, { feed: false, reel: true, rate: 0.075 }); this._reelStep(id, R, st, dt); continue; }
			const reel = p.state === 'station' && R.length() > st.outlet.distanceTo(end) + 0.9;
			R.update(dt, st.outlet, end, { feed: p.state === 'held', reel });
		}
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
		const { p, n: rn } = comp.toRest(h.object, h.point, n, h.face);
		comp.paint(p, rn, radius, OPS[op || tool], strength);
		return { comp, p, n: rn, nw: n };
	}

	update(dt, input, time) {
		const t = this.current && !this.lowered ? TOOL_BY_ID[this.current] : null;
		const eye = this.camera.getWorldPosition(new THREE.Vector3());
		const look = this.camera.getWorldDirection(new THREE.Vector3());
		for (const k in REM) REM[k] = 0;
		this.mouseScrub = damp(this.mouseScrub, Math.min(1, input.mouseSpeed / 900), 6, dt);
		const using = !!(t && input.use && t.type !== 'light' && this.player.mode === 'walk');
		this.using = using;
		let hitInfo = null;

		// aim readout (what the crosshair is on)
		const reach = t ? (t.type === 'spray' || t.type === 'paint' ? t.range : t.reach || 3) : 3;
		const ah = this.hit(eye, look, Math.max(reach, 3));
		this.aim = ah && ah.object.userData.comp ? { comp: ah.object.userData.comp, hit: ah, dist: ah.distance, inReach: ah.distance <= reach } : null;

		this._stickCd = Math.max(0, this._stickCd - dt);
		this.ghost.visible = false;
		// repair jobs watch every tool in hand (grinder, template, plasma, welder, patch, primer)
		if (t && this.repair) this.repair.frame(t, using, eye, look, dt, time);
		if (t && t.type === 'sticker' && this.player.mode === 'walk') {
			const h = this.aim && this.aim.inReach ? this.aim.hit : null;
			if (h) {
				const d = DESIGNS[this.design]; const n = h.face.normal.clone().transformDirection(h.object.matrixWorld);
				const up = Math.abs(n.y) > 0.8 ? new THREE.Vector3(look.x, 0, look.z).normalize() : new THREE.Vector3(0, 1, 0);
				const m = new THREE.Matrix4().lookAt(h.point.clone().add(n), h.point, up);
				this.ghost.quaternion.setFromRotationMatrix(m); this.ghost.position.copy(h.point).addScaledVector(n, 0.01); this.ghost.scale.set(d.w, d.h, 1);
				const sm = stickerMaterials()[d.id]; if (this.ghost.material.map !== sm.map) { this.ghost.material.map = sm.map; this.ghost.material.needsUpdate = true; }
				this.ghost.visible = true;
				if (input.use && this._stickCd <= 0) {
					input.use = false; this._stickCd = 0.25;
					const rec = this.stickers.place(h, d.id, look);
					if (rec) { this.audio.oneShot('stick', h.point); this.onSticker && this.onSticker(); } else this.ui.toast('The sticker does not hold here', 'warn', 1500);
				}
			}
		} else if (using && t.type === 'paint') {
			PCOL[0] = t.color[0]; PCOL[1] = t.color[1]; PCOL[2] = t.color[2];
			const right = new THREE.Vector3().crossVectors(look, this.camera.up).normalize(); const up = new THREE.Vector3().crossVectors(right, look).normalize();
			const nozzle = this.nozzleWorld(t.id);
			for (let i = 0; i < t.rays; i++) {
				const a = time * 13 + i * Math.PI; const d = look.clone().addScaledVector(right, Math.cos(a) * t.spread).addScaledVector(up, Math.sin(a) * t.spread).normalize();
				const h = this.hit(eye, d, t.range); const dist = h ? h.distance : t.range;
				for (let j = 0; j < 3; j++) {
					const sp = t.speed * (0.85 + Math.random() * 0.3); const jd = d.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.12)).normalize();
					this.particles.spawn('paint', nozzle.x, nozzle.y, nozzle.z, jd.x * sp, jd.y * sp, jd.z * sp, Math.min(dist / sp, 0.5), 1, t.tint);
				}
				if (!h) continue;
				const rad = THREE.MathUtils.lerp(t.r0, t.r1, dist / t.range);
				const res = this.paintHit(h, t.id, rad, dt * (1 - 0.5 * dist / t.range) * 3.2 / (rad * 6), 'paint');
				if (res) hitInfo = hitInfo || { point: h.point, comp: res.comp, dist };
			}
			this.audio.tool('foam', true, hitInfo ? hitInfo.point : null, 0);
		} else if (using && t.type === 'spray') {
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
				const circ = t.id === 'polish' || t.id === 'cloth' || t.id === 'grinder';
				const o = circ ? t1.clone().multiplyScalar(Math.cos(this.phase) * t.radius * (t.id === 'grinder' ? 0.3 : 0.5)).addScaledVector(t2, Math.sin(this.phase) * t.radius * 0.5) : t1.clone().multiplyScalar(Math.sin(this.phase) * t.radius * 0.6).addScaledVector(t2, Math.sin(this.phase * 0.5) * t.radius * 0.25);
				const hp = { point: h.point.clone().add(o), face: h.face, object: h.object };
				const scrub = 0.75 + 0.6 * this.mouseScrub;
				const res = this.paintHit(hp, t.id, t.radius, dt * scrub * 1.3);
				if (res) hitInfo = { point: hp.point, comp: res.comp, dist: h.distance };
				// feedback particles
				if (hitInfo) {
					const P = hitInfo.point;
					if ((t.id === 'brushL' || t.id === 'brushS') && REM.mud + REM.rust > 0.002) for (let i = 0; i < 2; i++) this.particles.spawn('mud', P.x + n.x * 0.03, P.y + n.y * 0.03, P.z + n.z * 0.03, n.x + (Math.random() - 0.5), n.y + Math.random() * 0.6, n.z + (Math.random() - 0.5), 1.6, 0.5);
					if (t.id === 'grinder') for (let i = 0; i < 5; i++) { const sp = 3 + Math.random() * 5; const v = t1.clone().multiplyScalar((Math.random() - 0.5) * 2).addScaledVector(t2, -0.6 - Math.random()).addScaledVector(n, 0.4 + Math.random() * 0.6).normalize().multiplyScalar(sp); this.particles.spawn('sparkG', P.x + n.x * 0.02, P.y + n.y * 0.02, P.z + n.z * 0.02, v.x, v.y, v.z, 0.35 + Math.random() * 0.5, 0.8 + Math.random() * 0.6); }
					if (t.id === 'vacuum' && REM.any > 0.001) { const e = eye.clone().addScaledVector(look, 0.4); for (let i = 0; i < 2; i++) { const s = P.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4)); const v = e.clone().sub(s).multiplyScalar(2.5); this.particles.spawn('dust', s.x, s.y, s.z, v.x, v.y, v.z, 0.35, 0.6); } }
					if ((t.id === 'brushL' || t.id === 'brushS') && res && res.comp.B) { const k = 0; void k; if (Math.random() < 0.25) this.particles.spawn('foam', P.x + n.x * 0.04, P.y + n.y * 0.04, P.z + n.z * 0.04, (Math.random() - 0.5) * 0.3, 0.2, (Math.random() - 0.5) * 0.3, 0.8, 0.6); }
				}
			}
			this.audio.tool(t.id, true, hitInfo ? hitInfo.point : null, REM.any, !!hitInfo);
		} else {
			if (t && (t.type === 'spray' || t.type === 'contact')) this.audio.tool(t.id, false);
			this.phase += dt * 2;
		}
		const sprayingPaint = using && t.type === 'paint';
		if (!using) for (const id of ['washer', 'hose', 'foam', 'brushL', 'brushS', 'cloth', 'polish', 'vacuum', 'degreaser', 'sootgel', 'grinder', 'plasma', 'welder']) if (id !== (t && t.id) && !(id === 'foam' && sprayingPaint)) this.audio.tool(id, false);
		if (!sprayingPaint && !(using && t.id === 'foam') && this._paintSnd) this.audio.tool('foam', false);
		this._paintSnd = sprayingPaint;
		this.lastHit = hitInfo;

		// flashlight
		const lightOn = this.flashOn && this.owned.has('flashlight');
		this.spot.intensity = damp(this.spot.intensity, lightOn ? 34 : 0, 20, dt);
		MAT.lens.emissiveIntensity = lightOn ? 4 : 0;
		this.flashLit = lightOn;

		this.animateView(dt, input, using, time);
		this.updateRopes(dt);
	}

	lineOk(t) {
		if (!t.line) return true;
		const st = this.lineSt(t.id); const d = st.pos.distanceTo(this.player.pos);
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
		const type = t.id === 'foam' ? 'foam' : t.id === 'degreaser' ? 'degr' : t.id === 'sootgel' ? 'gel' : 'water';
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
		const id = this.current; if (!id || this.lowered) return;
		const v = this.views[id]; const base = VIEW[id];
		const pl = this.player; const sp = Math.hypot(pl.vel.x, pl.vel.z);
		const bob = Math.sin(pl.bob) * 0.008 * Math.min(1, sp / 2.4), bobX = Math.cos(pl.bob * 0.5) * 0.01 * Math.min(1, sp / 2.4);
		let px = base.p[0] + bobX, py = base.p[1] + bob - this.swap * 0.35, pz = base.p[2];
		let rx = base.r[0], ry = base.r[1], rz = base.r[2];
		const t = TOOL_BY_ID[id];
		if (using) {
			if (t.type === 'paint') { px += (Math.random() - 0.5) * 0.002; rx += 0.03; py += 0.01; }
			else if (t.type === 'sticker') { /* held still */ }
			else if (t.type === 'spray') {
				const k = id === 'washer' ? 0.004 : 0.002; px += (Math.random() - 0.5) * k; py += (Math.random() - 0.5) * k; rx += 0.02;
				if (id === 'degreaser' || id === 'sootgel') { const pump = Math.max(0, Math.sin(time * 18)); rx += pump * 0.05; }
			} else if (id === 'cloth' || id === 'polish') {
				px += Math.cos(this.phase) * 0.06; py += Math.sin(this.phase) * 0.05 + 0.04; pz -= 0.12; rz += Math.sin(this.phase) * 0.15;
			} else if (id === 'grinder') {
				px += (Math.random() - 0.5) * 0.004; py += (Math.random() - 0.5) * 0.004 + 0.02; pz -= 0.06; rz += Math.sin(this.phase * 0.5) * 0.05;
			} else if (t.type === 'job') {
				px += (Math.random() - 0.5) * 0.0015; py += 0.01; pz -= 0.04;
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
}
