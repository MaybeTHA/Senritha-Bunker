// Detailed props built into a Kit (merged per material): forklift, tank transporter, track links,
// V12 engine, welding and plasma units, steel drums, jerrycans, office furniture, cleaning products,
// wash sink and trees. Shapes follow reference photos of the real things; every builder works in the
// Kit's current local frame (k.at) and leaves collision boxes to the caller unless noted.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { boxMM, cyl, tube, place } from './util.js';

// ---------------------------------------------------------------- geometry helpers
// LatheGeometry faces point outward only for a counter clockwise profile: flip when needed
function orient(points) {
	const q = [...points, [0, points[points.length - 1][1]], [0, points[0][1]]]; let a = 0;
	for (let i = 0; i < q.length; i++) { const [r0, y0] = q[i], [r1, y1] = q[(i + 1) % q.length]; a += r0 * y1 - r1 * y0; }
	return a < 0 ? points.slice().reverse() : points;
}
// lathe [r, t] around y, x (t along +x) or z (t along +z)
export function latheO(points, segs = 24, axis = 'y') {
	const pts = axis === 'z' ? points.map(([r, t]) => [r, -t]) : points;
	const g = new THREE.LatheGeometry(orient(pts).map(([r, t]) => new THREE.Vector2(Math.max(r, 1e-5), t)), segs);
	if (axis === 'x') g.rotateZ(-Math.PI / 2);
	if (axis === 'z') g.rotateX(-Math.PI / 2);
	return g;
}
export const rbox = (x0, y0, z0, x1, y1, z1, r = 0.01, s = 2) => {
	const w = x1 - x0, h = y1 - y0, d = z1 - z0; const rr = Math.max(1e-4, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
	return new RoundedBoxGeometry(w, h, d, s, rr).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
};
// outline [[x, y]] extruded from z0 to z1
export function prismXY(pts, z0, z1, bevel = 0) {
	const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
	const d = Math.max(1e-4, z1 - z0 - 2 * bevel);
	return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, z0 + bevel);
}
// outline [[z, y]] extruded from x0 to x1
export function prismZY(pts, x0, x1, bevel = 0) {
	const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(-z, y)));
	const d = Math.max(1e-4, x1 - x0 - 2 * bevel);
	return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, x0 + bevel).rotateY(Math.PI / 2);
}
// round tube between two points
export function rod(a, b, r, segs = 8) {
	const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b); const d = B.clone().sub(A); const L = d.length();
	const g = new THREE.CylinderGeometry(r, r, L, segs, 1, false); g.translate(0, L / 2, 0);
	g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return g.translate(...a);
}
const R = (g, rx = 0, ry = 0, rz = 0) => { g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); return g; };

// extra materials, created once
let X = null;
export function extra() {
	if (X) return X;
	const M = (c, r, m, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o });
	X = {
		tyre: M(0x1b1b1b, 0.92, 0.0), rim: M(0x8d9194, 0.45, 0.8), rust: M(0x5a3a26, 0.85, 0.45), trackSteel: M(0x3a3632, 0.7, 0.75),
		trackWorn: M(0x6a655d, 0.4, 0.85), castIron: M(0x3b3d3f, 0.62, 0.7), alu: M(0xb4b8ba, 0.38, 0.85), seat: M(0x222222, 0.8, 0.0),
		glass: M(0x8fa4ad, 0.05, 0.3, { transparent: true, opacity: 0.55 }), lamp: M(0xf4f1e6, 0.15, 0.2), amber: M(0xe08a1a, 0.3, 0.1),
		redLamp: M(0xa01812, 0.3, 0.1), drumBlue: null,
		hdpeWhite: M(0xe9e6dc, 0.55, 0.0), hdpeBlue: M(0x2d6cb0, 0.5, 0.0), hdpeRed: M(0xc23a22, 0.5, 0.0), hdpeYellow: M(0xe0b828, 0.5, 0.0),
		hdpeGreen: M(0x2f8a4c, 0.5, 0.0), hdpeGrey: M(0x4a4d50, 0.55, 0.0), capBlack: M(0x1c1c1c, 0.6, 0.0),
		needles: M(0xffffff, 0.95, 0.0, { vertexColors: true }), leaves: M(0xffffff, 0.9, 0.0, { vertexColors: true }),
	};
	return X;
}

// ---------------------------------------------------------------- wheels
// tyre with a rim, axis x, centred at (x, y, z)
function wheelX(k, P, x, y, z, Rr, w, { dual = false, rimMat = null, hubMat = null, side = 1 } = {}) {
	const E = extra(); const ri = Rr * 0.62;
	const tyre = [[ri, -w / 2], [Rr - 0.035, -w / 2], [Rr - 0.008, -w / 2 + 0.02], [Rr, -w / 2 + 0.05]];
	for (let i = 0; i < 5; i++) { const t = -w / 2 + 0.05 + (w - 0.1) * (i + 0.5) / 5; tyre.push([Rr, t - 0.012], [Rr - 0.012, t], [Rr, t + 0.012]); }
	tyre.push([Rr, w / 2 - 0.05], [Rr - 0.008, w / 2 - 0.02], [Rr - 0.035, w / 2], [ri, w / 2]);
	const parts = dual ? [-w / 2 - 0.01, w / 2 + 0.01] : [0];
	for (const o of parts) k.add(E.tyre, latheO(tyre, 28, 'x').translate(x + o, y, z));
	const ox = x + side * (dual ? w + 0.01 : w / 2) * 0.98;
	k.add(rimMat || E.rim, latheO([[0, side * -0.0], [ri * 0.45, 0], [ri * 0.55, -side * 0.02], [ri, -side * 0.03], [ri, -side * w * 0.5]].map(([r, t]) => [r, t]), 24, 'x').translate(ox, y, z));
	k.add(hubMat || E.castIron, latheO([[0, 0.035], [ri * 0.28, 0.035], [ri * 0.32, 0.0], [ri * 0.32, -0.02]].map(([r, t]) => [r, side * t]), 16, 'x').translate(ox, y, z));
	for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; k.add(P.steel, cyl(0.012, 0.012, 0.03, 6, 'x').translate(ox + side * 0.02, y + Math.cos(a) * ri * 0.4, z + Math.sin(a) * ri * 0.4)); }
}

// ---------------------------------------------------------------- forklift (forks toward -z)
export function forklift(k, P) {
	const E = extra();
	// chassis, counterweight, hood, cowl
	k.add(P.yellow, rbox(-0.5, 0.2, -0.78, 0.5, 0.64, 0.5, 0.05));
	k.add(E.castIron, prismZY([[0.42, 0.18], [0.82, 0.18], [0.98, 0.3], [1.0, 0.62], [0.95, 0.98], [0.42, 1.02]], -0.6, 0.6, 0.04));
	k.add(P.hazard, place(new THREE.PlaneGeometry(1.0, 0.12), 0, 0.3, 0.995, 0, 0, 0));
	k.add(P.yellow, prismZY([[-0.12, 0.64], [0.46, 0.64], [0.46, 0.98], [0.1, 0.98], [-0.12, 0.86]], -0.47, 0.47, 0.03));
	k.add(P.yellow, prismZY([[-0.8, 0.64], [-0.44, 0.64], [-0.44, 1.02], [-0.56, 1.08], [-0.74, 1.04]], -0.46, 0.46, 0.03));
	k.add(P.dark, boxMM(-0.44, 0.64, -0.44, 0.44, 0.66, -0.1)); // floor plate
	for (let i = 0; i < 6; i++) k.add(P.black, boxMM(-0.4, 0.66, -0.42 + i * 0.05, 0.4, 0.667, -0.4 + i * 0.05));
	// seat and steering
	k.add(E.seat, rbox(-0.24, 0.98, 0.0, 0.24, 1.08, 0.42, 0.04)); k.add(E.seat, R(rbox(-0.23, 0.0, -0.05, 0.23, 0.42, 0.05, 0.04), -0.2, 0, 0).translate(0, 1.06, 0.44));
	k.add(P.dark, rod([0, 1.0, -0.6], [0, 1.3, -0.42], 0.025, 10));
	k.add(P.black, R(new THREE.TorusGeometry(0.16, 0.014, 8, 28), -Math.PI / 2 + 0.95, 0, 0).translate(0, 1.32, -0.4));
	for (const a of [0, 2.1, 4.2]) k.add(P.black, rod([0, 1.32, -0.4], [Math.cos(a) * 0.15, 1.32 + Math.sin(a) * 0.15 * 0.81, -0.4 - Math.sin(a) * 0.15 * 0.58], 0.01, 6));
	for (let i = 0; i < 2; i++) k.add(P.black, rod([-0.1 + i * 0.2, 1.02, -0.58], [-0.1 + i * 0.2, 1.22, -0.5], 0.008, 6)); // levers
	for (let i = 0; i < 2; i++) k.add(P.red, new THREE.SphereGeometry(0.02, 10, 8).translate(-0.1 + i * 0.2, 1.23, -0.5));
	// overhead guard: four posts, a frame and slats
	const top = 2.1;
	for (const s of [-1, 1]) {
		k.add(P.black, tube([[s * 0.44, 1.02, -0.68], [s * 0.44, 1.7, -0.62], [s * 0.44, top, -0.6]], 0.03, 8, 10));
		k.add(P.black, tube([[s * 0.44, 1.0, 0.82], [s * 0.44, 1.8, 0.76], [s * 0.44, top, 0.7]], 0.03, 8, 10));
		k.add(P.black, rod([s * 0.44, top, -0.62], [s * 0.44, top, 0.72], 0.03, 8));
		k.add(E.lamp, latheO([[0, 0.0], [0.05, 0.0], [0.055, 0.05], [0.0, 0.05]], 14, 'z').translate(s * 0.44, top - 0.08, -0.67));
	}
	for (const zz of [-0.6, 0.7]) k.add(P.black, rod([-0.44, top, zz], [0.44, top, zz], 0.03, 8));
	for (let i = 1; i < 7; i++) k.add(P.black, boxMM(-0.44, top - 0.01, -0.6 + i * 0.185 - 0.015, 0.44, top + 0.02, -0.6 + i * 0.185 + 0.015));
	// LPG bottle on the counterweight
	k.add(E.hdpeWhite, latheO([[0, -0.38], [0.1, -0.38], [0.15, -0.3], [0.15, 0.3], [0.1, 0.38], [0, 0.38]], 20, 'x').translate(0, 1.2, 0.8));
	k.add(P.brass, cyl(0.025, 0.025, 0.06, 10, 'x').translate(0.41, 1.2, 0.8));
	for (const x of [-0.25, 0.25]) k.add(P.dark, R(new THREE.TorusGeometry(0.155, 0.012, 6, 20, Math.PI), 0, Math.PI / 2, 0).translate(x, 1.2, 0.8));
	// mast: outer and inner channels, crossbars, lift cylinder, chains, tilt rams
	const mz = -0.86;
	for (const s of [-1, 1]) {
		k.add(P.dark, prismXY([[s * 0.33, 0.1], [s * 0.41, 0.1], [s * 0.41, 2.25], [s * 0.33, 2.25]], mz - 0.06, mz + 0.06));
		k.add(P.dark, boxMM(s * 0.27 - 0.025, 0.18, mz - 0.1, s * 0.27 + 0.025, 2.2, mz - 0.04));
		k.add(E.castIron, cyl(0.035, 0.035, 0.03, 12, 'x').translate(s * 0.31, 2.18, mz - 0.07));
		for (let i = 0; i < 46; i++) k.add(P.black, boxMM(s * 0.18 - 0.012, 0.55 + i * 0.035, mz - 0.03, s * 0.18 + 0.012, 0.575 + i * 0.035, mz - 0.01));
		k.add(E.trackWorn, rod([s * 0.42, 0.7, -0.55], [s * 0.4, 1.2, mz + 0.05], 0.022, 8)); k.add(P.dark, rod([s * 0.42, 0.66, -0.5], [s * 0.41, 0.95, -0.7], 0.035, 10));
	}
	for (const y of [0.3, 1.25, 2.2]) k.add(P.dark, boxMM(-0.41, y - 0.04, mz - 0.05, 0.41, y + 0.04, mz + 0.05));
	k.add(P.dark, cyl(0.05, 0.05, 1.3, 14).translate(0, 0.85, mz + 0.06)); k.add(E.trackWorn, cyl(0.032, 0.032, 0.7, 12).translate(0, 1.85, mz + 0.06));
	// carriage, load backrest, forks
	const cz = mz - 0.12;
	k.add(P.dark, boxMM(-0.5, 0.14, cz - 0.03, 0.5, 0.26, cz + 0.02)); k.add(P.dark, boxMM(-0.5, 0.46, cz - 0.03, 0.5, 0.56, cz + 0.02));
	for (let i = 0; i < 9; i++) { const x = -0.48 + i * 0.12; k.add(P.dark, boxMM(x - 0.012, 0.56, cz - 0.015, x + 0.012, 1.22, cz + 0.005)); }
	k.add(P.dark, boxMM(-0.5, 1.18, cz - 0.02, 0.5, 1.23, cz + 0.01));
	for (const s of [-1, 1]) k.add(E.castIron, prismZY([[cz - 0.03, 0.04], [-2.0, 0.04], [-2.0, 0.06], [-1.9, 0.085], [cz - 0.09, 0.085], [cz - 0.09, 0.58], [cz - 0.03, 0.58]], s * 0.25 - 0.05, s * 0.25 + 0.05));
	// wheels and fenders
	for (const s of [-1, 1]) {
		wheelX(k, P, s * 0.56, 0.29, -0.6, 0.29, 0.2, { side: s, rimMat: P.yellow });
		wheelX(k, P, s * 0.53, 0.22, 0.58, 0.22, 0.16, { side: s, rimMat: P.yellow });
		k.add(P.yellow, R(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 20, 1, true, 0, Math.PI), 0, 0, Math.PI / 2).translate(s * 0.56, 0.3, -0.6));
		k.add(E.amber, rbox(s * 0.5 - 0.02, 0.92, -0.78, s * 0.5 + 0.02, 0.96, -0.74, 0.008));
	}
}

// ---------------------------------------------------------------- tank transporter: cab over tractor (front +z) and low loader
export function transporter(k, P, signMat) {
	const E = extra();
	// tractor chassis and cab
	for (const s of [-1, 1]) k.add(P.dark, boxMM(s * 0.42 - 0.06, 0.55, 2.9, s * 0.42 + 0.06, 0.85, 6.7));
	k.add(P.olive, rbox(-1.25, 1.15, 5.0, 1.25, 3.0, 6.55, 0.12));
	k.add(P.olive, rbox(-1.2, 2.95, 5.05, 1.2, 3.25, 6.2, 0.1)); // roof deflector
	k.add(E.glass, R(rbox(-1.08, -0.38, -0.01, 1.08, 0.38, 0.03, 0.02), -0.08, 0, 0).translate(0, 2.4, 6.56));
	k.add(P.black, R(boxMM(-1.12, -0.42, -0.02, 1.12, 0.42, 0.0), -0.08, 0, 0).translate(0, 2.4, 6.57));
	k.add(P.dark, rbox(-0.95, 1.25, 6.5, 0.95, 1.95, 6.62, 0.02));
	for (let i = 0; i < 6; i++) k.add(P.black, boxMM(-0.88, 1.33 + i * 0.1, 6.6, 0.88, 1.37 + i * 0.1, 6.64));
	k.add(P.dark, rbox(-1.28, 0.5, 6.5, 1.28, 0.95, 6.88, 0.04));
	for (const s of [-1, 1]) {
		k.add(E.lamp, latheO([[0, 0], [0.1, 0], [0.11, 0.02], [0, 0.03]], 18, 'z').translate(s * 0.95, 0.75, 6.88));
		k.add(E.amber, rbox(s * 1.1 - 0.08, 0.68, 6.86, s * 1.1 + 0.08, 0.8, 6.9, 0.01));
		k.add(E.glass, boxMM(s * 1.255 - 0.005, 2.05, 5.6, s * 1.255 + 0.005, 2.75, 6.35)); // side windows
		k.add(P.black, boxMM(s * 1.25 - 0.004, 1.2, 5.45, s * 1.25 + 0.004, 2.85, 5.47)); // door seam
		k.add(P.black, rbox(s * 1.25 - 0.02, 1.85, 5.6, s * 1.25 + 0.02, 1.9, 5.8, 0.008)); // door handle
		k.add(P.dark, rod([s * 1.25, 2.6, 6.3], [s * 1.55, 2.5, 6.4], 0.015, 6)); k.add(P.black, rbox(s * 1.5 - 0.06, 2.1, 6.33, s * 1.5 + 0.06, 2.6, 6.43, 0.02)); // mirror
		for (let i = 0; i < 2; i++) k.add(P.dark, boxMM(s * 1.15 - 0.15, 0.62 + i * 0.3, 5.15, s * 1.15 + 0.15, 0.65 + i * 0.3, 5.45)); // steps
		k.add(P.steel, latheO([[0, -0.4], [0.22, -0.4], [0.24, -0.37], [0.24, 0.37], [0.22, 0.4], [0, 0.4]], 20, 'z').translate(s * 0.95, 0.85, 4.35)); // fuel tank
		k.add(P.olive, R(new THREE.CylinderGeometry(0.62, 0.62, 0.38, 22, 1, true, 0, Math.PI), 0, 0, Math.PI / 2).translate(s * 1.05, 0.55, 5.9));
	}
	k.add(P.chrome, cyl(0.07, 0.07, 1.9, 14).translate(-0.85, 2.15, 4.85)); k.add(P.black, cyl(0.075, 0.075, 0.12, 14).translate(-0.85, 3.12, 4.85));
	k.add(P.dark, cyl(0.55, 0.55, 0.08, 24).translate(0, 1.0, 3.45)); // fifth wheel
	if (signMat) k.add(signMat, place(new THREE.PlaneGeometry(1.6, 0.3), 0, 3.12, 6.21, 0, 0, 0));
	for (const s of [-1, 1]) {
		wheelX(k, P, s * 1.05, 0.52, 5.9, 0.52, 0.34, { side: s, rimMat: P.olive });
		for (const zz of [4.6, 3.55]) wheelX(k, P, s * 0.88, 0.52, zz, 0.52, 0.3, { side: s, dual: true, rimMat: P.olive });
	}
	// low loader: gooseneck, well deck with planks, rear bogie, folded ramps
	k.add(P.olive, prismZY([[1.9, 0.5], [2.3, 0.5], [2.9, 1.08], [4.35, 1.08], [4.35, 1.42], [2.75, 1.42], [1.9, 0.72]], -1.25, 1.25, 0.03));
	for (const s of [-1, 1]) { k.add(P.dark, rod([s * 0.9, 0.75, 2.0], [s * 0.9, 1.3, 2.75], 0.06, 12)); k.add(E.trackWorn, rod([s * 0.9, 1.05, 2.4], [s * 0.9, 1.3, 2.75], 0.035, 10)); }
	k.add(P.dark, boxMM(-1.25, 1.42, 2.75, 1.25, 1.46, 4.35)); k.add(P.hazard, place(new THREE.PlaneGeometry(2.5, 0.2), 0, 1.25, 4.36, 0, 0, 0));
	k.add(P.olive, boxMM(-1.3, 0.5, -4.6, 1.3, 0.62, 2.2));
	for (const s of [-1, 1]) { k.add(P.olive, boxMM(s * 1.3 - 0.08, 0.4, -6.0, s * 1.3, 0.78, 2.2)); for (let i = 0; i < 14; i++) k.add(P.dark, cyl(0.03, 0.03, 0.04, 8, 'x').translate(s * 1.32, 0.68, -5.6 + i * 0.55)); }
	for (let i = 0; i < 16; i++) k.add(P.woodDark, boxMM(-1.2, 0.62, -4.55 + i * 0.42, 1.2, 0.66, -4.2 + i * 0.42));
	k.add(P.olive, boxMM(-1.3, 0.72, -6.0, 1.3, 0.95, -4.6)); // bogie deck
	for (const s of [-1, 1]) {
		k.add(P.olive, R(boxMM(-0.5, 0, -0.04, 0.5, 1.3, 0.04), 0.35, 0, 0).translate(s * 0.75, 0.95, -6.0)); // ramps folded up
		for (const zz of [-5.6, -4.85]) wheelX(k, P, s * 0.88, 0.42, zz, 0.42, 0.26, { side: s, dual: true, rimMat: P.olive });
		k.add(P.black, boxMM(s * 1.1 - 0.2, 0.25, -6.04, s * 1.1 + 0.2, 0.7, -6.0)); // mud flap
		k.add(E.redLamp, rbox(s * 1.05 - 0.1, 0.8, -6.04, s * 1.05 + 0.1, 0.9, -6.0, 0.01));
		for (let i = 0; i < 5; i++) k.add(E.amber, rbox(s * 1.31 - 0.01, 0.55, -5.0 + i * 1.6, s * 1.31 + 0.01, 0.6, -4.92 + i * 1.6, 0.004));
	}
	k.add(P.hazard, place(new THREE.PlaneGeometry(2.4, 0.18), 0, 0.85, -6.005, 0, Math.PI, 0));
}

// ---------------------------------------------------------------- track link: pitch along x, width along z, ground face down
export function trackLink(k, X0, x, y, z, ry = 0, w = 1.06, p = 0.3, horns = [0]) {
	const E = extra(); const mat = X0 || E.trackSteel; const hw = w / 2;
	const add = (m, g) => { g.rotateY(ry); k.add(m, g.translate(x, y, z)); };
	add(mat, rbox(-p / 2, 0.0, -hw, p / 2, 0.05, hw, 0.012));
	for (const s of [-1, 1]) add(E.trackWorn, boxMM(-p / 2 + 0.02, 0.05, s * hw * 0.78 - 0.08, p / 2 - 0.02, 0.058, s * hw * 0.78 + 0.08)); // polished road wheel path
	for (const hz of horns) add(mat, prismXY([[-0.09, 0.05], [0.09, 0.05], [0.05, 0.17], [-0.05, 0.17]], hz - 0.05, hz + 0.05, 0.008)); // guide horns
	const kn = 6;
	for (let i = 0; i < kn; i++) { const z0 = -hw + i * w / kn + 0.01, z1 = -hw + (i + 1) * w / kn - 0.01; const ex = i % 2 ? p / 2 : -p / 2; add(mat, cyl(0.032, 0.032, z1 - z0, 10, 'z').translate(ex, 0.032, (z0 + z1) / 2)); }
	add(E.trackWorn, cyl(0.014, 0.014, w + 0.04, 6, 'z').translate(p / 2, 0.032, 0));
	for (const s of [-1, 1]) add(mat, boxMM(-0.03, -0.03, s * hw * 0.5 - 0.3, 0.03, 0.0, s * hw * 0.5 + 0.3)); // grouser under the shoe
}

// ---------------------------------------------------------------- V12 tank engine on a stand (axis along x, crank at y ~0.75)
export function v12(k, P) {
	const E = extra(); const L = 0.58;
	// crankcase and ribbed sump
	k.add(E.castIron, prismZY([[-0.24, 0.42], [0.24, 0.42], [0.3, 0.55], [0.32, 0.78], [0.2, 0.92], [-0.2, 0.92], [-0.32, 0.78], [-0.3, 0.55]], -L, L, 0.02));
	for (let i = 0; i < 9; i++) k.add(E.castIron, boxMM(-L + 0.1 + i * 0.14, 0.42, -0.245, -L + 0.12 + i * 0.14, 0.6, 0.245));
	for (let i = 0; i < 12; i++) k.add(P.steel, cyl(0.009, 0.009, 0.02, 6, 'z').translate(-L + 0.05 + i * 0.112, 0.6, 0.31)); // pan bolts
	// two banks, 60 degrees: block, head, ribbed valve cover with bolts, plug leads
	for (const s of [-1, 1]) {
		const a = s * 0.52; const q = (g) => { g.rotateX(a); return g.translate(0, 0.86, s * 0.12); };
		k.add(E.castIron, q(rbox(-L + 0.02, 0.0, -0.13, L - 0.02, 0.28, 0.13, 0.015)));
		k.add(E.castIron, q(rbox(-L + 0.04, 0.28, -0.14, L - 0.04, 0.36, 0.14, 0.015)));
		k.add(E.alu, q(rbox(-L + 0.08, 0.36, -0.11, L - 0.08, 0.44, 0.11, 0.035)));
		for (let i = 0; i < 4; i++) k.add(E.alu, q(boxMM(-L + 0.12, 0.43, -0.075 + i * 0.05, L - 0.12, 0.455, -0.065 + i * 0.05)));
		for (let i = 0; i < 8; i++) for (const zz of [-0.1, 0.1]) k.add(P.steel, q(cyl(0.01, 0.01, 0.02, 6).translate(-L + 0.12 + i * 0.16, 0.445, zz)));
		// spark plugs screwed into the outer side of the head, short leads into a harness conduit clipped to the head
		const hz = s * 0.205, hy = 0.255;
		for (let i = 0; i < 6; i++) {
			const xx = -L + 0.13 + i * 0.21;
			k.add(P.black, q(cyl(0.014, 0.014, 0.04, 8, 'z').translate(xx, 0.315, s * 0.16)));
			k.add(P.black, q(tube([[xx, 0.315, s * 0.178], [xx, 0.3, s * 0.2], [xx + 0.02, hy + 0.01, hz]], 0.007, 5, 6)));
		}
		k.add(P.black, q(tube([[-L + 0.02, hy - 0.05, s * 0.14], [-L + 0.08, hy, hz], [L - 0.08, hy, hz], [L - 0.02, hy - 0.05, s * 0.14]], 0.016, 8, 24)));
		for (const xx of [-0.4, 0, 0.4]) k.add(P.steel, q(boxMM(xx - 0.012, hy - 0.012, s > 0 ? 0.13 : -hz, xx + 0.012, hy + 0.012, s > 0 ? hz : -0.13)));
		// exhaust stubs into a log manifold on the outside
		for (let i = 0; i < 6; i++) { const xx = -L + 0.13 + i * 0.21; k.add(E.rust, q(tube([[xx, 0.14, s * 0.13], [xx, 0.12, s * 0.2], [xx, 0.06, s * 0.24]], 0.028, 8, 6))); }
		k.add(E.rust, q(cyl(0.05, 0.05, 2 * L - 0.1, 14, 'x').translate(0, 0.04, s * 0.25)));
		k.add(E.rust, q(tube([[L - 0.05, 0.04, s * 0.25], [L + 0.08, 0.0, s * 0.26], [L + 0.12, -0.12, s * 0.25]], 0.05, 10, 8)));
	}
	// intake log in the valley with runners, carburettors and air filters
	k.add(E.alu, cyl(0.055, 0.055, 2 * L - 0.12, 16, 'x').translate(0, 1.18, 0));
	for (let i = 0; i < 6; i++) for (const s of [-1, 1]) k.add(E.alu, tube([[-L + 0.13 + i * 0.21, 1.18, 0], [-L + 0.13 + i * 0.21, 1.16, s * 0.1], [-L + 0.13 + i * 0.21, 1.1, s * 0.15]], 0.022, 8, 6));
	for (const xx of [-0.28, 0.28]) { k.add(E.alu, cyl(0.05, 0.06, 0.12, 14).translate(xx, 1.28, 0)); k.add(P.olive, latheO([[0, 0.0], [0.15, 0.0], [0.16, 0.02], [0.16, 0.1], [0.12, 0.14], [0.03, 0.15], [0, 0.15]], 22).translate(xx, 1.34, 0)); k.add(P.steel, cyl(0.012, 0.012, 0.04, 8).translate(xx, 1.5, 0)); }
	// front: timing case, crank pulley with belt grooves, fan hub, water pump
	k.add(E.alu, rbox(L - 0.02, 0.5, -0.27, L + 0.08, 1.05, 0.27, 0.04));
	k.add(E.castIron, latheO([[0, 0.0], [0.14, 0.0], [0.15, 0.01], [0.14, 0.02], [0.15, 0.03], [0.14, 0.04], [0.15, 0.05], [0.12, 0.06], [0, 0.06]], 28, 'x').translate(L + 0.08, 0.62, 0));
	k.add(E.castIron, latheO([[0, 0.0], [0.09, 0.0], [0.1, 0.03], [0.09, 0.05], [0, 0.05]], 22, 'x').translate(L + 0.08, 0.98, 0));
	k.add(P.black, tube([[L + 0.11, 0.62, 0.15], [L + 0.11, 0.98, 0.1], [L + 0.11, 0.98, -0.1], [L + 0.11, 0.62, -0.15], [L + 0.11, 0.47, 0], [L + 0.11, 0.62, 0.15]], 0.012, 6, 30));
	k.add(E.castIron, rbox(L + 0.02, 0.78, 0.14, L + 0.14, 0.88, 0.26, 0.02));
	// rear: flywheel bell housing, starter and magnetos
	k.add(E.castIron, latheO([[0.22, 0.0], [0.33, -0.1], [0.34, -0.16], [0.3, -0.18], [0, -0.18]], 32, 'x').translate(-L, 0.72, 0));
	k.add(E.castIron, cyl(0.06, 0.06, 0.22, 14, 'x').translate(-L - 0.02, 0.5, 0.22));
	for (const s of [-1, 1]) { k.add(P.red, cyl(0.05, 0.05, 0.12, 14, 'x').translate(-L + 0.02, 1.06, s * 0.1)); k.add(P.black, latheO([[0, 0], [0.04, 0], [0.04, 0.03], [0, 0.04]], 12, 'x').translate(-L - 0.04, 1.06, s * 0.1)); }
	k.add(P.blueDark, cyl(0.05, 0.05, 0.16, 14).translate(0.3, 0.52, -0.3)); // oil filter
	// stand: tubular frame on casters, mounting plate on the front
	k.add(P.red, rbox(L + 0.14, 0.4, -0.18, L + 0.18, 0.95, 0.18, 0.01));
	k.add(P.red, rod([L + 0.18, 0.72, 0], [L + 0.32, 0.72, 0], 0.045, 14));
	k.add(P.red, rbox(L + 0.28, 0.0, -0.05, L + 0.36, 0.72, 0.05, 0.015));
	k.add(P.red, rbox(-L - 0.3, 0.0, -0.05, -L - 0.22, 0.72, 0.05, 0.015));
	k.add(P.red, rod([-L - 0.26, 0.72, 0], [-L - 0.15, 0.72, 0], 0.04, 12));
}

// ---------------------------------------------------------------- 200 l steel drum (base at 0) with bungs; returns geometries
export function drumGeos() {
	const prof = [[0, 0.012], [0.27, 0.012], [0.285, 0.004], [0.295, 0.0], [0.3, 0.01], [0.296, 0.025], [0.296, 0.27], [0.306, 0.285], [0.306, 0.3], [0.296, 0.315],
		[0.296, 0.585], [0.306, 0.6], [0.306, 0.615], [0.296, 0.63], [0.296, 0.875], [0.3, 0.89], [0.295, 0.9], [0.285, 0.896], [0.27, 0.886], [0, 0.886]];
	const body = latheO(prof, 32);
	const bung = latheO([[0, 0], [0.032, 0], [0.032, 0.012], [0.026, 0.016], [0, 0.016]], 12);
	return { body, bungs: [bung.clone().translate(0.19, 0.886, 0.0), bung.clone().translate(-0.14, 0.886, 0.06).scale(1, 1, 1)] };
}

// ---------------------------------------------------------------- Wehrmacht jerrycan: base at y, width x 0.165, depth z 0.34, spout toward -z
export function jerrycan(k, P, mat, x, y, z) {
	const w = 0.165, d = 0.34, h = 0.47;
	const add = (m, g) => k.add(m, g.translate(x, y, z));
	add(mat, rbox(-w / 2, 0, -d / 2, w / 2, h, d / 2, 0.022, 3));
	add(mat, boxMM(-w / 2 - 0.003, 0.03, -0.004, w / 2 + 0.003, h - 0.02, 0.004)); // welded seam around the middle
	for (const s of [-1, 1]) {
		const fx = s * (w / 2 + 0.002);
		// raised border and the pressed X on both sides
		add(mat, boxMM(fx - 0.003, 0.05, -d / 2 + 0.03, fx + 0.003, 0.07, d / 2 - 0.03)); add(mat, boxMM(fx - 0.003, h - 0.08, -d / 2 + 0.03, fx + 0.003, h - 0.06, d / 2 - 0.03));
		const L = Math.hypot(d - 0.1, h - 0.18); const ang = Math.atan2(h - 0.18, d - 0.1);
		for (const t of [-1, 1]) add(mat, R(boxMM(-0.003, -0.012, -L / 2, 0.003, 0.012, L / 2), t * ang, 0, 0).translate(fx, h / 2 - 0.005, 0));
	}
	// three handles across the top
	for (const zz of [-0.09, 0.0, 0.09]) add(mat, tube([[-0.05, h - 0.005, zz], [-0.045, h + 0.045, zz], [0.045, h + 0.045, zz], [0.05, h - 0.005, zz]], 0.011, 6, 12));
	// spout with cam lever and hinge
	add(mat, cyl(0.024, 0.026, 0.035, 12).translate(0, h + 0.012, -d / 2 + 0.05));
	add(P.dark, R(rbox(-0.012, -0.004, -0.07, 0.012, 0.004, 0.0, 0.003), 0.25, 0, 0).translate(0, h + 0.04, -d / 2 + 0.07));
	add(P.steel, cyl(0.006, 0.006, 0.04, 6, 'x').translate(0, h + 0.03, -d / 2 + 0.075));
}

// ---------------------------------------------------------------- cleaning products on a shelf: [geometry, colourKey] list, base at y 0
export function product(kind, r) {
	const E = extra(); const out = [];
	const cols = ['hdpeBlue', 'hdpeRed', 'hdpeYellow', 'hdpeGreen', 'hdpeWhite', 'hdpeGrey'];
	const col = cols[(r() * cols.length) | 0];
	if (kind === 'jug') { // 5 l canister with a grip handle and cap
		const h = 0.28 + r() * 0.04;
		out.push([rbox(-0.08, 0, -0.1, 0.08, h, 0.1, 0.025, 3), col]);
		out.push([tube([[0, h - 0.01, 0.03], [0, h + 0.04, 0.04], [0, h + 0.04, 0.09], [0, h - 0.02, 0.1]], 0.014, 6, 10), col]);
		out.push([cyl(0.025, 0.025, 0.035, 12).translate(0, h + 0.015, -0.05), 'capBlack']);
		out.push([boxMM(-0.081, h * 0.3, -0.07, 0.081, h * 0.7, 0.07), 'hdpeWhite']);
	} else if (kind === 'spray') { // trigger spray bottle
		out.push([latheO([[0, 0], [0.042, 0], [0.046, 0.008], [0.046, 0.17], [0.03, 0.2], [0.016, 0.21], [0.016, 0.225], [0, 0.225]], 18), col]);
		out.push([rbox(-0.017, 0.225, -0.035, 0.017, 0.27, 0.03, 0.01), 'hdpeWhite']);
		out.push([rbox(-0.008, 0.2, -0.038, 0.008, 0.25, -0.025, 0.004), 'capBlack']);
	} else if (kind === 'bottle') { // round 1 l bottle with screw cap
		out.push([latheO([[0, 0], [0.04, 0], [0.043, 0.01], [0.043, 0.16], [0.035, 0.19], [0.015, 0.21], [0.015, 0.225], [0, 0.225]], 18), col]);
		out.push([cyl(0.018, 0.018, 0.03, 12).translate(0, 0.235, 0), 'capBlack']);
		out.push([cyl(0.044, 0.044, 0.07, 18, 'y', true).translate(0, 0.09, 0), 'hdpeWhite']);
	} else { // bucket with rim bead and wire handle
		const c = ['hdpeBlue', 'hdpeGrey', 'hdpeYellow'][(r() * 3) | 0];
		out.push([latheO([[0, 0.012], [0.13, 0.0], [0.15, 0.005], [0.17, 0.28], [0.18, 0.285], [0.176, 0.295], [0.165, 0.29], [0.146, 0.02], [0, 0.03]], 24), c]);
		out.push([R(new THREE.TorusGeometry(0.17, 0.004, 4, 20, Math.PI), 0, 0, 0).translate(0, 0.28, 0).rotateY(Math.PI / 2), 'capBlack']);
	}
	return out.map(([g, c]) => [g, E[c]]);
}

// ---------------------------------------------------------------- wash sink: stainless bowl and drainer, tap, legs (centre at 0, front +z... wall at -z)
export function sink(k, P) {
	const E = extra(); const y = 0.88;
	// top: rim around the bowl, drainer board with ribs, backsplash
	k.add(P.stainless, boxMM(-0.6, y, -0.3, 0.6, y + 0.03, -0.22)); k.add(P.stainless, boxMM(-0.6, y, 0.2, 0.6, y + 0.03, 0.3));
	k.add(P.stainless, boxMM(-0.6, y, -0.22, -0.45, y + 0.03, 0.2)); k.add(P.stainless, boxMM(0.05, y, -0.22, 0.6, y + 0.03, 0.2));
	for (let i = 0; i < 8; i++) k.add(P.stainless, boxMM(0.1 + i * 0.06, y + 0.03, -0.18, 0.12 + i * 0.06, y + 0.036, 0.17));
	k.add(P.stainless, rbox(-0.6, y, -0.32, 0.6, y + 0.22, -0.29, 0.006));
	k.add(P.stainless, boxMM(-0.6, y - 0.1, 0.29, 0.6, y + 0.03, 0.31)); // apron
	// bowl: open box with faces pointing inward
	const bx0 = -0.45, bx1 = 0.05, bz0 = -0.22, bz1 = 0.2, by = y - 0.2;
	const inner = [];
	inner.push(new THREE.PlaneGeometry(bx1 - bx0, bz1 - bz0).rotateX(-Math.PI / 2).translate((bx0 + bx1) / 2, by, (bz0 + bz1) / 2));
	inner.push(new THREE.PlaneGeometry(bx1 - bx0, 0.23).translate((bx0 + bx1) / 2, by + 0.115, bz0));
	inner.push(new THREE.PlaneGeometry(bx1 - bx0, 0.23).rotateY(Math.PI).translate((bx0 + bx1) / 2, by + 0.115, bz1));
	inner.push(new THREE.PlaneGeometry(bz1 - bz0, 0.23).rotateY(Math.PI / 2).translate(bx0, by + 0.115, (bz0 + bz1) / 2));
	inner.push(new THREE.PlaneGeometry(bz1 - bz0, 0.23).rotateY(-Math.PI / 2).translate(bx1, by + 0.115, (bz0 + bz1) / 2));
	for (const g of inner) k.add(P.stainless, g);
	k.add(P.dark, new THREE.CircleGeometry(0.03, 16).rotateX(-Math.PI / 2).translate(-0.2, by + 0.002, 0));
	k.add(P.steel, new THREE.RingGeometry(0.03, 0.038, 16).rotateX(-Math.PI / 2).translate(-0.2, by + 0.003, 0));
	// mixer tap with two lever handles
	k.add(P.chrome, cyl(0.025, 0.028, 0.08, 14).translate(-0.2, y + 0.07, -0.27));
	k.add(P.chrome, tube([[-0.2, y + 0.1, -0.27], [-0.2, y + 0.3, -0.27], [-0.2, y + 0.34, -0.2], [-0.2, y + 0.28, -0.1]], 0.012, 8, 14));
	for (const s of [-1, 1]) { k.add(P.chrome, cyl(0.016, 0.016, 0.04, 10).translate(-0.2 + s * 0.09, y + 0.05, -0.27)); k.add(s < 0 ? P.blue : P.red, rbox(-0.2 + s * 0.09 - 0.008, y + 0.07, -0.27, -0.2 + s * 0.09 + 0.008, y + 0.08, -0.2, 0.004)); }
	// legs with adjustable feet, under shelf, soap and towel dispensers
	for (const [px, pz] of [[-0.55, -0.25], [0.55, -0.25], [-0.55, 0.25], [0.55, 0.25]]) { k.add(P.stainless, cyl(0.02, 0.02, y - 0.05, 12).translate(px, (y - 0.05) / 2 + 0.03, pz)); k.add(P.dark, latheO([[0, 0], [0.03, 0], [0.025, 0.03], [0, 0.03]], 10).translate(px, 0, pz)); }
	k.add(P.stainless, rbox(-0.56, 0.2, -0.26, 0.56, 0.225, 0.26, 0.005));
	k.add(P.white, rbox(0.3, 1.2, -0.3, 0.52, 1.47, -0.19, 0.02)); k.add(P.dark, boxMM(0.34, 1.21, -0.19, 0.48, 1.22, -0.185));
	k.add(E.hdpeWhite, rbox(-0.5, 1.12, -0.3, -0.4, 1.32, -0.23, 0.015)); k.add(P.dark, boxMM(-0.465, 1.13, -0.235, -0.435, 1.16, -0.21));
}

// ---------------------------------------------------------------- trees: pine and birch crowns with vertex colour shading
function shade(g, base, var_, seed) {
	const p = g.attributes.position, c = new Float32Array(p.count * 3); const b = new THREE.Color(base); g.computeBoundingBox(); const bb = g.boundingBox;
	for (let i = 0; i < p.count; i++) {
		const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const h = (y - bb.min.y) / Math.max(1e-3, bb.max.y - bb.min.y);
		const n = Math.sin(x * 7.1 + seed) * Math.cos(z * 6.3 + y * 2.1) * 0.5 + 0.5; const rr = Math.hypot(x, z);
		const k = 0.55 + 0.35 * h + var_ * (n - 0.5) + Math.min(0.15, rr * 0.05);
		c[i * 3] = b.r * k; c[i * 3 + 1] = b.g * k; c[i * 3 + 2] = b.b * k;
	}
	g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
// pine crown: tiers of drooping, jagged branch skirts (base at 0, about 9 m)
export function pineCrown(lod = 0) {
	const tiers = [];
	const T = lod ? [[2.5, 2.3], [2.0, 3.7], [1.5, 5.0], [1.0, 6.2], [0.5, 7.4]] : [[2.5, 2.2], [2.15, 3.25], [1.8, 4.25], [1.45, 5.15], [1.1, 6.0], [0.75, 6.8], [0.42, 7.55]];
	T.forEach(([rad, y], ti) => {
		const n = lod ? 7 : 9; const pos = []; const idx = [];
		const tipY = y + 1.35; pos.push(0, tipY, 0);
		for (let i = 0; i < n * 2; i++) { // jagged skirt: long and short branch tips, drooping
			const a = i / (n * 2) * Math.PI * 2 + ti * 0.4; const long = i % 2 === 0; const rr = rad * (long ? 1 : 0.72) * (0.92 + 0.16 * Math.sin(i * 2.7 + ti));
			pos.push(Math.cos(a) * rr, y - (long ? 0.32 : 0.12), Math.sin(a) * rr);
		}
		const ring = n * 2; for (let i = 0; i < ring; i++) idx.push(0, 1 + ((i + 1) % ring), 1 + i);
		// underside back to the trunk so the skirt has thickness
		const c = pos.length / 3; pos.push(0, y + 0.35, 0); for (let i = 0; i < ring; i++) idx.push(c, 1 + i, 1 + ((i + 1) % ring));
		const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); tiers.push(g.toNonIndexed());
	});
	const out = mergeAll(tiers); out.computeVertexNormals();
	// soften normals outward so tiers read as foliage, not facets
	const p = out.attributes.position, nrm = out.attributes.normal; const v = new THREE.Vector3();
	for (let i = 0; i < p.count; i++) { v.set(p.getX(i), 0.6, p.getZ(i)).normalize(); const nx = nrm.getX(i) * 0.4 + v.x * 0.6, ny = nrm.getY(i) * 0.4 + v.y * 0.6, nz = nrm.getZ(i) * 0.4 + v.z * 0.6; const l = Math.hypot(nx, ny, nz); nrm.setXYZ(i, nx / l, ny / l, nz / l); }
	return shade(out, 0x34552f, 0.25, 1.3);
}
// birch crown: lumpy leaf clusters with smooth shading
export function birchCrown(lod = 0) {
	const parts = []; const C = [[0, 5.5, 0, 1.55], [0.9, 4.7, 0.35, 1.15], [-0.8, 6.2, -0.25, 1.1], [0.35, 6.7, 0.5, 0.9], [-0.5, 4.8, 0.7, 1.0], [0.5, 5.6, -0.8, 1.0]].slice(0, lod ? 4 : 6);
	C.forEach(([x, y, z, r], ci) => {
		const g = smoothIco(r, 1); const p = g.attributes.position;
		for (let i = 0; i < p.count; i++) { const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i); const n = 1 + 0.16 * Math.sin(vx * 3.1 + ci) * Math.cos(vz * 2.7 + vy * 1.9) + 0.08 * Math.sin(vy * 5.3 + ci * 2); p.setXYZ(i, vx * n, vy * n * 0.9, vz * n); }
		g.computeVertexNormals(); parts.push(g.translate(x, y, z));
	});
	return shade(mergeAll(parts), 0x6a8a3c, 0.3, 2.1);
}
export function bushGeo() {
	const g = smoothIco(0.9, 1); const p = g.attributes.position;
	for (let i = 0; i < p.count; i++) { const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i); const n = 1 + 0.18 * Math.sin(vx * 4.1) * Math.cos(vz * 3.3 + vy * 2.2); p.setXYZ(i, vx * n, vy * n, vz * n); }
	g.computeVertexNormals(); g.translate(0, 0.4, 0); return shade(g, 0x46632f, 0.3, 0.7);
}
const smoothIco = (r, d) => { const g = new THREE.IcosahedronGeometry(r, d); g.deleteAttribute('normal'); g.deleteAttribute('uv'); return mergeVertices(g); };
export const foliageMats = () => ({ needles: extra().needles, leaves: extra().leaves });
function mergeAll(list) {
	const ni = list.map((g) => (g.index ? g.toNonIndexed() : g));
	let n = 0; for (const g of ni) n += g.attributes.position.count;
	const pos = new Float32Array(n * 3); let o = 0;
	for (const g of ni) { pos.set(g.attributes.position.array, o * 3); o += g.attributes.position.count; }
	const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	if (ni.every((g) => g.attributes.normal)) { const nr = new Float32Array(n * 3); o = 0; for (const g of ni) { nr.set(g.attributes.normal.array, o * 3); o += g.attributes.normal.count; } out.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); }
	return out;
}

// ---------------------------------------------------------------- welding and plasma units (in the cutting bay frame, see props.js)
export function migWelder(k, P, wx, signMat) {
	const E = extra();
	// cart: tray, rear axle wheels, front casters, bottle rack
	k.add(P.redDark, rbox(wx - 0.3, 0.12, -0.42, wx + 0.3, 0.2, 0.32, 0.015));
	for (const s of [-1, 1]) { k.add(E.tyre, latheO([[0.05, -0.025], [0.1, -0.025], [0.105, 0], [0.1, 0.025], [0.05, 0.025]], 18, 'x').translate(wx + s * 0.31, 0.105, -0.3)); k.add(E.rim, cyl(0.05, 0.05, 0.04, 12, 'x').translate(wx + s * 0.31, 0.105, -0.3)); }
	k.add(P.dark, rod([wx - 0.34, 0.105, -0.3], [wx + 0.34, 0.105, -0.3], 0.012, 6));
	// cabinet with rounded edges, side louvres, front panel recess, handle bar
	k.add(P.red, rbox(wx - 0.25, 0.2, -0.2, wx + 0.25, 0.76, 0.25, 0.035, 3));
	for (const s of [-1, 1]) for (let i = 0; i < 7; i++) k.add(P.black, boxMM(wx + s * 0.252 - 0.004, 0.32 + i * 0.035, -0.12, wx + s * 0.252 + 0.004, 0.335 + i * 0.035, 0.06));
	k.add(P.black, boxMM(wx - 0.004, 0.22, -0.202, wx + 0.004, 0.74, -0.198)); // door seam at the back
	k.add(P.dark, rbox(wx - 0.22, 0.24, 0.235, wx + 0.22, 0.73, 0.262, 0.012));
	if (signMat) k.add(signMat, place(new THREE.PlaneGeometry(0.16, 0.06), wx - 0.09, 0.66, 0.2625, 0, 0, 0));
	k.add(P.ledG, boxMM(wx + 0.03, 0.635, 0.262, wx + 0.18, 0.685, 0.265));
	for (const xx of [-0.1, 0.1]) { k.add(P.black, latheO([[0, 0], [0.034, 0], [0.036, 0.008], [0.03, 0.028], [0, 0.03]], 18, 'z').translate(wx + xx, 0.54, 0.262)); k.add(P.yellow, boxMM(wx + xx - 0.003, 0.56, 0.288, wx + xx + 0.003, 0.572, 0.293)); }
	k.add(P.brass, latheO([[0.022, 0], [0.032, 0], [0.032, 0.03], [0.022, 0.03]], 18, 'z').translate(wx, 0.5 - 0.0, 0.262)); // euro torch socket (outlet)
	k.add(P.black, latheO([[0, 0], [0.022, 0], [0.02, 0.015], [0, 0.015]], 14, 'z').translate(wx, 0.5, 0.262));
	k.add(P.black, latheO([[0, 0], [0.02, 0], [0.02, 0.025], [0, 0.025]], 12, 'z').translate(wx + 0.15, 0.32, 0.262)); // earth socket
	k.add(P.black, tube([[wx + 0.15, 0.32, 0.29], [wx + 0.17, 0.25, 0.33], [wx + 0.2, 0.14, 0.34], [wx + 0.24, 0.12, 0.3]], 0.012, 6, 12));
	k.add(P.red, rbox(wx + 0.22, 0.1, 0.26, wx + 0.3, 0.14, 0.32, 0.01)); // earth clamp
	k.add(P.dark, tube([[wx - 0.2, 0.76, -0.12], [wx - 0.2, 0.83, -0.12], [wx + 0.2, 0.83, -0.12], [wx + 0.2, 0.76, -0.12]], 0.013, 8, 14));
	k.add(P.black, cyl(0.02, 0.02, 0.24, 10, 'x').translate(wx, 0.83, -0.12));
	// gas bottle in its rack, chain, regulator with two gauges
	k.add(P.green, latheO([[0, 0], [0.1, 0], [0.11, 0.02], [0.11, 1.0], [0.09, 1.1], [0.05, 1.16], [0.03, 1.18], [0, 1.18]], 24).translate(wx, 0.2, -0.32));
	k.add(P.white, cyl(0.112, 0.112, 0.12, 24, 'y', true).translate(wx, 1.18, -0.32));
	k.add(P.brass, cyl(0.022, 0.022, 0.1, 10).translate(wx, 1.43, -0.32)); k.add(P.brass, rbox(wx - 0.04, 1.47, -0.35, wx + 0.06, 1.53, -0.29, 0.01));
	for (const [dx, dz] of [[0.09, 0], [0.03, 0.04]]) { k.add(P.chrome, latheO([[0, 0], [0.032, 0], [0.032, 0.022], [0, 0.022]], 16, 'z').translate(wx + dx, 1.52, -0.32 + dz + 0.03)); k.add(P.white, new THREE.CircleGeometry(0.028, 16).translate(wx + dx, 1.52, -0.32 + dz + 0.053)); }
	k.add(P.black, tube([[wx + 0.06, 1.47, -0.3], [wx + 0.15, 1.3, -0.24], [wx + 0.2, 0.9, -0.2], [wx + 0.22, 0.6, -0.15]], 0.008, 5, 14));
	for (let i = 0; i < 12; i++) { const a = -Math.PI * 0.8 + i * Math.PI * 1.6 / 11; k.add(P.steel, R(new THREE.TorusGeometry(0.018, 0.004, 4, 8), 0, a + (i % 2) * Math.PI / 2, 0).translate(wx + Math.sin(a) * 0.118, 1.0, -0.32 + Math.cos(a) * 0.118)); }
	k.add(P.dark, tube([[wx - 0.3, 0.76, -0.42], [wx - 0.3, 1.1, -0.42], [wx + 0.3, 1.1, -0.42], [wx + 0.3, 0.76, -0.42]], 0.014, 6, 16));
	k.add(P.dark, rbox(wx + 0.25, 0.55, -0.02, wx + 0.29, 0.75, 0.04, 0.006)); k.add(P.dark, tube([[wx + 0.29, 0.74, 0.01], [wx + 0.33, 0.76, 0.01], [wx + 0.34, 0.72, 0.01]], 0.009, 6, 6)); // torch hanger
}
export function plasmaUnit(k, P, x0, signMat) {
	const E = extra(); const cx = x0 + 0.225;
	k.add(P.blue, rbox(x0, 0.03, -0.25, x0 + 0.45, 0.52, 0.2, 0.03, 3));
	for (const [px, pz] of [[x0 + 0.05, -0.2], [x0 + 0.4, -0.2], [x0 + 0.05, 0.15], [x0 + 0.4, 0.15]]) k.add(P.rubber, cyl(0.025, 0.03, 0.03, 10).translate(px, 0.015, pz));
	for (const s of [-1, 1]) { const fx = s < 0 ? x0 - 0.002 : x0 + 0.452; for (let i = 0; i < 8; i++) k.add(P.black, boxMM(fx - 0.004, 0.15 + i * 0.035, -0.16, fx + 0.004, 0.165 + i * 0.035, 0.1)); }
	k.add(P.dark, rbox(x0 + 0.02, 0.06, 0.185, x0 + 0.43, 0.5, 0.212, 0.012));
	if (signMat) k.add(signMat, place(new THREE.PlaneGeometry(0.26, 0.065), cx, 0.2, 0.2125, 0, 0, 0));
	k.add(P.ledG, boxMM(cx - 0.12, 0.4, 0.212, cx - 0.02, 0.45, 0.215));
	k.add(P.black, latheO([[0, 0], [0.032, 0], [0.034, 0.008], [0.028, 0.026], [0, 0.028]], 18, 'z').translate(cx + 0.09, 0.42, 0.212));
	k.add(P.yellow, boxMM(cx + 0.087, 0.44, 0.236, cx + 0.093, 0.452, 0.241));
	k.add(P.dark, latheO([[0.0, 0], [0.034, 0], [0.034, 0.035], [0.026, 0.04], [0, 0.04]], 18, 'z').translate(cx, 0.3, 0.212)); // torch connector (outlet)
	k.add(P.black, latheO([[0, 0], [0.018, 0], [0.018, 0.022], [0, 0.022]], 12, 'z').translate(cx + 0.14, 0.12, 0.212)); // earth socket
	k.add(P.black, tube([[cx + 0.14, 0.12, 0.235], [cx + 0.16, 0.06, 0.28], [cx + 0.2, 0.02, 0.3]], 0.01, 6, 10));
	k.add(P.red, rbox(cx + 0.18, 0.0, 0.28, cx + 0.26, 0.035, 0.34, 0.008));
	// carry handle and the air filter regulator on the back
	for (const xx of [x0 + 0.08, x0 + 0.37]) k.add(P.dark, rbox(xx - 0.02, 0.52, -0.06, xx + 0.02, 0.6, 0.0, 0.008));
	k.add(P.black, cyl(0.02, 0.02, 0.33, 12, 'x').translate(cx, 0.6, -0.03));
	k.add(P.dark, rbox(x0 + 0.15, 0.25, -0.29, x0 + 0.3, 0.33, -0.25, 0.01)); k.add(E.glass, cyl(0.028, 0.025, 0.09, 12).translate(x0 + 0.225, 0.2, -0.29));
	k.add(P.dark, rbox(x0 + 0.4, 0.52, -0.05, x0 + 0.44, 0.75, 0.05, 0.008)); k.add(P.dark, tube([[x0 + 0.44, 0.74, 0], [x0 + 0.49, 0.76, 0], [x0 + 0.5, 0.72, 0]], 0.01, 6, 6)); // torch hanger
}
