// Panzer VIII Maus, exterior. Built procedurally from documented dimensions:
// hull 9.03 m long, 3.71 m wide, 10.09 m with gun, 3.63 m tall, 1.10 m tracks, 48 interleaved road wheels,
// rear mounted turret with rounded front, 12.8 cm KwK 44 L/55 with coaxial 7.5 cm KwK 44 L/36.5.
// Tank space: +Z is the front, +Y up, +X is the tank's left side. Ground is y = 0.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { profileSlab, profileLoft, plateXZ, paint, mergePainted, cyl, lathe, boxMM, place, weld, tube, fbm3 } from './util.js';
import { fieldDirt } from './dirt.js';

export const D = {
	HL: 4.517, HW: 1.855, DECK: 2.06, BODY_B: 0.98, CAP: 1.94, TOPW: 1.747,
	OPEN0: 1.0, OPEN1: 2.75, FIRE: 2.8,
	T_BOT: 2.16, T_TOP: 3.34, T_REAR_B: -3.64, T_REAR_T: -3.18,
	GUN_Y: 2.74, GUN_TIP: 5.55,
	TRACK_X: 1.17, TRACK_W: 1.06,
};
export const turretHW = (y) => 1.55 - (y - D.T_BOT) * 0.26;

export const COL = {
	paint: [0.70, 0.62, 0.44], paintDark: [0.5553, 0.4906, 0.3451], steel: [0.36, 0.35, 0.33], dark: [0.07, 0.07, 0.07],
	rubber: [0.08, 0.08, 0.08], ivory: [0.86, 0.81, 0.68],
};
const P = (g, c = COL.paint, r = 0.6, m = 0.08) => paint(g, c, r, m);
const STEEL = (g) => paint(g, COL.steel, 0.42, 0.85);

function hinged(comp, parts, hinge, opts = {}) {
	const g = mergePainted(parts);
	g.translate(-hinge.x, -hinge.y, -hinge.z);
	const pivot = new THREE.Group(); pivot.position.copy(hinge);
	const mesh = comp.add(g, { ...opts, moving: true, matrix: new THREE.Matrix4().makeTranslation(hinge.x, hinge.y, hinge.z) });
	pivot.add(mesh);
	return { pivot, mesh };
}

// Belt path around circles listed counter clockwise in (z, y); returns sampled points with tangents.
function beltPath(circles, step = 0.01) {
	const n = circles.length; const tang = [];
	for (let i = 0; i < n; i++) {
		const a = circles[i], b = circles[(i + 1) % n];
		const dz = b.z - a.z, dy = b.y - a.y; const L = Math.hypot(dz, dy); const dz1 = dz / L, dy1 = dy / L;
		const ca = (a.r - b.r) / L; const sb = Math.sqrt(1 - ca * ca);
		const nz = dz1 * ca + dy1 * sb, ny = dy1 * ca - dz1 * sb; // right side normal
		tang.push({ p1: [a.z + a.r * nz, a.y + a.r * ny], p2: [b.z + b.r * nz, b.y + b.r * ny], ang1: Math.atan2(ny, nz), ang2: Math.atan2(ny, nz) });
	}
	const pts = [];
	for (let i = 0; i < n; i++) {
		const t = tang[i];
		const L = Math.hypot(t.p2[0] - t.p1[0], t.p2[1] - t.p1[1]); const k = Math.max(1, Math.ceil(L / step));
		for (let s = 0; s < k; s++) pts.push([t.p1[0] + (t.p2[0] - t.p1[0]) * s / k, t.p1[1] + (t.p2[1] - t.p1[1]) * s / k]);
		// arc on circle i+1 from t.ang2 to next tangent ang1, going clockwise (belt outside, CCW loop => angle decreases)
		const c = circles[(i + 1) % n]; let a0 = t.ang2, a1 = tang[(i + 1) % n].ang1;
		while (a1 < a0) a1 += Math.PI * 2;
		if (a1 - a0 > Math.PI * 1.999) a1 -= Math.PI * 2;
		const arcL = (a1 - a0) * c.r; const m = Math.max(1, Math.ceil(arcL / step));
		for (let s = 0; s < m; s++) { const a = a0 + (a1 - a0) * s / m; pts.push([c.z + c.r * Math.cos(a), c.y + c.r * Math.sin(a)]); }
	}
	// cumulative length
	const cum = [0]; for (let i = 1; i <= pts.length; i++) { const a = pts[i - 1], b = pts[i % pts.length]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
	const total = cum[pts.length];
	const at = (s) => { // point and tangent at arc length s
		s = ((s % total) + total) % total;
		let lo = 0, hi = pts.length; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cum[mid] <= s) lo = mid; else hi = mid; }
		const a = pts[lo], b = pts[(lo + 1) % pts.length]; const f = (s - cum[lo]) / Math.max(1e-6, cum[lo + 1] - cum[lo]);
		const tz = b[0] - a[0], ty = b[1] - a[1]; const tl = Math.hypot(tz, ty) || 1;
		return { z: a[0] + tz * f, y: a[1] + ty * f, tz: tz / tl, ty: ty / tl };
	};
	return { total, at };
}

export function buildMaus(sys, T) {
	const group = new THREE.Group(); group.name = 'maus';
	const inter = []; // interactive hinged parts
	const { HL, HW, DECK, BODY_B, CAP, TOPW } = D;

	// ------------------------------------------------------------------ components
	const hull = sys.comp('hull', { group: 'hull', label: 'Hull', density: 40, init: fieldDirt({ mudLine: 1.35, mud: 1, dust: 0.95, grease: 0.18, oil: 0.22, rust: 0.55, seed: 1 }) });
	const turret = sys.comp('turret', { group: 'turret', label: 'Turret', density: 44, init: (x, y, z, nx, ny, nz) => { const f = fieldDirt({ mudLine: 2.45, mud: 0.75, dust: 1, grease: 0.12, oil: 0.05, rust: 0.7, seed: 2 })(x, y, z, nx, ny, nz); f[1] = Math.min(1, f[1] + Math.max(0, ny) * 0.3); return f; } });
	const gun = sys.comp('gun', { group: 'gun', label: 'Main gun', density: 70, init: (x, y, z, nx, ny, nz) => { const f = fieldDirt({ mudLine: 2.9, mud: 0.55, dust: 1, grease: 0.25, oil: 0.1, rust: 0.85, seed: 3 })(x, y, z, nx, ny, nz); if (z < 1.3) f[2] = Math.max(f[2], 0.45); return f; } });
	const trackDirt = (seed) => (x, y, z, nx, ny, nz) => { const f = fieldDirt({ mudLine: 1.6, mud: 1.15, dust: 0.6, grease: 0.25, oil: 0.1, rust: 1.1, seed })(x, y, z, nx, ny, nz); f[0] = Math.max(f[0], 0.75); return f; };
	const trackL = sys.comp('trackL', { group: 'tracks', label: 'Left track', density: 56, narrow: true, init: trackDirt(4) });
	const trackR = sys.comp('trackR', { group: 'tracks', label: 'Right track', density: 56, narrow: true, init: trackDirt(5) });
	const suspDirt = (seed) => (x, y, z, nx, ny, nz) => { const f = fieldDirt({ mudLine: 1.3, mud: 1.1, dust: 0.5, grease: 0.55, oil: 0.25, rust: 0.6, seed })(x, y, z, nx, ny, nz); if (ny > -0.5) f[0] *= 0.35 + 0.45 * fbm3(x * 2.3, y * 2.3, z * 2.3 + seed, 2); f[0] = Math.max(f[0], 0.22); return f; }; // patchy, so the wheel shapes read (box projection shares texels across the wheel layers)
	const suspLo = sys.comp('suspLo', { group: 'suspension', label: 'Left running gear', density: 64, narrow: true, init: suspDirt(6) });
	const suspLi = sys.comp('suspLi', { group: 'suspension', label: 'Left bogies', density: 64, narrow: true, init: suspDirt(7) });
	const suspRo = sys.comp('suspRo', { group: 'suspension', label: 'Right running gear', density: 64, narrow: true, init: suspDirt(8) });
	const suspRi = sys.comp('suspRi', { group: 'suspension', label: 'Right bogies', density: 64, narrow: true, init: suspDirt(9) });

	// ------------------------------------------------------------------ hull body
	const bodyProf = [[-HL, BODY_B], [HL, BODY_B], [HL, 1.36], [3.716, CAP], [-3.891, CAP], [-HL, 1.02]];
	hull.add(toCreasedNormals(P(profileLoft(bodyProf, () => HW, { skip: [0, 3] })), 0.3));
	const capW = (y) => HW - (y - CAP) * 0.9;
	hull.add(P(profileLoft([[-3.891, CAP], [3.716, CAP], [3.55, DECK], [-3.81, DECK]], capW, { skip: [0, 2] })));
	// deck plates (holes for hatches, engine opening, turret)
	const hatchZ = 3.15, hatchR = 0.31;
	hull.add(P(plateXZ([[-TOPW, D.OPEN1], [TOPW, D.OPEN1], [TOPW, 3.55], [-TOPW, 3.55]], [{ x: 0.85, z: hatchZ, r: hatchR }, { x: -0.85, z: hatchZ, r: hatchR }], DECK)));
	for (const s of [1, -1]) {
		hull.add(P(plateXZ(s > 0 ? [[1.45, 0.69], [TOPW, 0.69], [TOPW, D.OPEN1], [1.45, D.OPEN1]] : [[-TOPW, 0.69], [-1.45, 0.69], [-1.45, D.OPEN1], [-TOPW, D.OPEN1]], [], DECK)));
		hull.add(P(plateXZ(s > 0 ? [[1.53, -3.81], [TOPW, -3.81], [TOPW, 0.69], [1.53, 0.69]] : [[-TOPW, -3.81], [-1.53, -3.81], [-1.53, 0.69], [-TOPW, 0.69]], [], DECK)));
	}
	hull.add(P(plateXZ([[-1.45, 0.69], [1.45, 0.69], [1.45, D.OPEN0], [-1.45, D.OPEN0]], [], DECK)));
	hull.add(P(plateXZ([[-1.53, -3.81], [1.53, -3.81], [1.53, D.T_REAR_B], [-1.53, D.T_REAR_B]], [], DECK)));
	// engine opening rim (inside lip), visible when panels are open
	for (const [x0, z0, x1, z1] of [[-1.45, D.OPEN0, 1.45, D.OPEN0 + 0.04], [-1.45, D.OPEN1 - 0.04, 1.45, D.OPEN1]]) hull.add(P(boxMM(x0, DECK - 0.12, z0, x1, DECK, z1), COL.paintDark), { track: false });
	// hatch rims
	for (const x of [0.85, -0.85]) hull.add(P(lathe([[hatchR + 0.07, 0], [hatchR + 0.07, 0.025], [hatchR + 0.01, 0.035], [hatchR, 0.0]], 28), COL.paint), { matrix: new THREE.Matrix4().makeTranslation(x, DECK, hatchZ) });

	// side skirts (integral side armour hiding the upper run of the tracks)
	const skirtProf = [[-4.35, 0.52], [4.2, 0.52], [HL, BODY_B], [-HL, BODY_B]];
	hull.add(P(profileSlab(skirtProf, () => 1.72, () => HW, { skip: [2] })));
	hull.add(P(profileSlab(skirtProf, () => -HW, () => -1.72, { skip: [2] })));
	// track tunnel roof (hidden from almost every angle)
	for (const s of [1, -1]) hull.add(P(plateXZ(s > 0 ? [[0.62, -4.4], [1.72, -4.4], [1.72, 4.4], [0.62, 4.4]] : [[-1.72, -4.4], [-0.62, -4.4], [-0.62, 4.4], [-1.72, 4.4]], [], BODY_B, false), COL.paintDark), { track: false });
	// lower hull between the tracks: belly, lower glacis, lower rear
	const lowProf = [[-4.25, 0.5], [3.45, 0.5], [4.25, BODY_B], [-4.4, BODY_B]];
	hull.add(P(profileLoft(lowProf, () => 0.62, { skip: [2], sides: false })));
	hull.add(P(profileLoft(lowProf, () => 0.62, { band: false })), { track: false });

	// rounded hull edges: deck to side slope, body side to cap, deck to upper glacis
	{
		const R = 0.04, h = R * 0.5, rolls = [];
		for (const s of [1, -1]) {
			rolls.push(tube([[s * (TOPW - h), DECK - h, -3.81 + h], [s * (TOPW - h), DECK - h, 3.55 - h]], R, 10, 4));
			rolls.push(tube([[s * (HW - h), CAP - h, -3.891 + h], [s * (HW - h), CAP - h, 3.716 - h]], R, 10, 4));
		}
		rolls.push(tube([[-(TOPW - h), DECK - h, 3.55 - h], [TOPW - h, DECK - h, 3.55 - h]], R, 10, 4));
		hull.add(mergePainted(rolls.map((g) => P(g))));
	}

	// underside of the hull overhang ahead of and behind the belly (closes the open floor of the hull body)
	for (const [z0, z1] of [[4.2, HL], [-HL, -4.35]]) hull.add(P(plateXZ([[-1.72, z0], [1.72, z0], [1.72, z1], [-1.72, z1]], [], BODY_B - 0.002, false), COL.paintDark));

	// welds along main plate joints
	const welds = [];
	for (const s of [1, -1]) {
		welds.push(weld([[s * HW, 1.36, HL], [s * HW, CAP, 3.716]]), weld([[s * HW, BODY_B + 0.02, HL], [s * HW, 1.36, HL]]));
		welds.push(weld([[s * HW, 1.02, -HL], [s * HW, CAP, -3.891]]));
		welds.push(weld([[s * 1.72, 0.53, 4.2], [s * 1.72, BODY_B, HL]]));
	}
	welds.push(weld([[-HW, 1.36, HL + 0.005], [HW, 1.36, HL + 0.005]]), weld([[-TOPW, DECK + 0.005, 3.55], [TOPW, DECK + 0.005, 3.55]]));
	welds.push(weld([[-0.62, BODY_B, 4.26], [0.62, BODY_B, 4.26]]), weld([[-HW, 1.02, -HL - 0.005], [HW, 1.02, -HL - 0.005]]));
	hull.add(P(mergePainted(welds.map((g) => P(g))), COL.paint, 0.75));

	// front fittings: tow shackles, hand rail, driver and radio operator periscopes, headlight bracket
	const front = [];
	for (const s of [1, -1]) {
		front.push(P(boxMM(s * 1.35 - 0.12, 1.02, HL - 0.02, s * 1.35 + 0.12, 1.24, HL + 0.12)));
		const t = new THREE.TorusGeometry(0.1, 0.03, 8, 16, Math.PI); t.rotateZ(Math.PI); place(t, s * 1.35, 1.0, HL + 0.17, 0, 0, 0);
		front.push(STEEL(t));
		front.push(P(boxMM(s * 0.85 - 0.14, DECK, 3.5, s * 0.85 + 0.14, DECK + 0.11, 3.62)));
		front.push(paint(boxMM(s * 0.85 - 0.11, DECK + 0.03, 3.615, s * 0.85 + 0.11, DECK + 0.09, 3.625), COL.dark, 0.08, 0.3));
	}
	front.push(STEEL(tube([[-0.32, DECK, 3.38], [-0.3, DECK + 0.1, 3.4], [0, DECK + 0.12, 3.42], [0.3, DECK + 0.1, 3.4], [0.32, DECK, 3.38]], 0.018, 6, 24)));
	// lifting lugs at deck corners
	for (const [x, z] of [[1.55, 3.4], [-1.55, 3.4], [1.62, -3.7], [-1.62, -3.7]]) {
		const t = new THREE.TorusGeometry(0.06, 0.02, 6, 12, Math.PI); place(t, x, DECK, z, 0, Math.PI / 2, 0); front.push(STEEL(t));
	}
	// headlights on the front deck corners: lamp housing on a bracket, glass lens, cable conduit to the deck
	for (const s of [1, -1]) {
		const x = s * 1.42, z = 3.43;
		front.push(P(boxMM(x - 0.03, DECK, z - 0.04, x + 0.03, DECK + 0.12, z + 0.04)));
		front.push(P(lathe([[0, -0.07], [0.085, -0.07], [0.095, -0.02], [0.095, 0.05], [0.09, 0.06], [0, 0.06]], 18, 'z').translate(x, DECK + 0.2, z + 0.02)));
		front.push(paint(cyl(0.082, 0.082, 0.012, 18, 'z').translate(x, DECK + 0.2, z + 0.083), [0.55, 0.56, 0.52], 0.08, 0.2));
		front.push(paint(tube([[x, DECK + 0.13, z - 0.06], [x - s * 0.02, DECK + 0.03, z - 0.14], [x - s * 0.08, DECK + 0.012, z - 0.4]], 0.012, 6, 10), COL.dark, 0.6, 0.2));
	}
	// bolted inspection plates beside the engine opening: hex bolt heads along the seams
	for (const s of [1, -1]) for (let z = D.OPEN0 + 0.12; z < D.OPEN1 - 0.05; z += 0.22) for (const x of [s * 1.5, s * 1.65]) front.push(STEEL(cyl(0.017, 0.017, 0.014, 6).translate(x, DECK + 0.007, z)));
	for (const s of [1, -1]) for (let x = 0.3; x < 1.45; x += 0.22) front.push(STEEL(cyl(0.017, 0.017, 0.014, 6).translate(s * x, DECK + 0.007, D.OPEN0 - 0.12)));
	hull.add(mergePainted(front));

	// tow cables along both hull sides: laid steel rope in clamps, thimble eyes at the ends
	{
		const ropes = [];
		for (const s of [1, -1]) {
			const x = s * (HW + 0.03), y = 1.58;
			for (const dy of [0, 0.075]) {
				const pts = []; for (let z = -2.9; z <= 2.91; z += 0.29) pts.push([x + s * 0.004 * Math.sin(z * 9 + dy * 40), y + dy + 0.004 * Math.cos(z * 7), z]);
				ropes.push(STEEL(tube(pts, 0.019, 7, 90)));
				for (const ze of [-3.02, 3.02]) { const t = new THREE.TorusGeometry(0.06, 0.016, 6, 14); place(t, x, y + dy, ze, 0, Math.PI / 2, 0); ropes.push(STEEL(t)); }
			}
			for (const z of [-2.4, -0.8, 0.8, 2.4]) { ropes.push(P(boxMM(Math.min(x, s * HW), y - 0.05, z - 0.04, Math.max(x + s * 0.03, s * HW), y + 0.13, z + 0.04))); ropes.push(STEEL(cyl(0.012, 0.012, 0.02, 6, 'x').translate(x + s * 0.03, y + 0.04, z))); }
		}
		hull.add(mergePainted(ropes));
	}

	// rear: exhaust outlets with guards, tow coupling, motor access plates
	const rear = [];
	for (const s of [1, -1]) {
		const y = 1.55, z = -4.517 + (y - 1.02) / 1.04 * 0.707;
		const p = cyl(0.1, 0.1, 0.42, 18, 'z'); place(p, s * 0.55, y + 0.02, z - 0.12, -0.5, 0, 0); rear.push(paint(p, [0.2, 0.17, 0.14], 0.8, 0.4));
		// guard: a solid half pipe (outer and inner skin with closed edges) over the top of the outlet
		const gs = new THREE.Shape(); gs.absarc(0, 0, 0.17, 0, Math.PI, false); gs.absarc(0, 0, 0.145, Math.PI, 0, true); gs.closePath();
		const cap = new THREE.ExtrudeGeometry(gs, { depth: 0.36, bevelEnabled: false, curveSegments: 18 }).translate(0, 0, -0.18);
		cap.rotateX(-0.5).translate(s * 0.55, y + 0.03, z - 0.16); rear.push(P(cap));
		rear.push(P(boxMM(s * 0.55 - 0.2, y - 0.17, z - 0.05, s * 0.55 + 0.2, y - 0.12, z + 0.1)));
		const t = new THREE.TorusGeometry(0.1, 0.03, 8, 16, Math.PI); place(t, s * 1.3, 0.85, -HL - 0.12, 0, 0, Math.PI); rear.push(STEEL(t));
		rear.push(P(boxMM(s * 1.3 - 0.12, 0.86, -HL - 0.1, s * 1.3 + 0.12, 1.02, -HL + 0.02)));
	}
	rear.push(P(boxMM(-0.25, 0.62, -4.45, 0.25, 0.85, -4.25)));
	rear.push(STEEL(cyl(0.05, 0.05, 0.4, 10, 'x').translate(0, 0.74, -4.47)));
	for (const s of [1, -1]) rear.push(P(boxMM(s * 0.35 - 0.5, DECK, -3.79, s * 0.35 + 0.5, DECK + 0.025, -3.66)));
	hull.add(mergePainted(rear));

	// ------------------------------------------------------------------ hatches and engine deck panels (moving)
	const bolts = (list, r = 0.022, h = 0.025) => list.map(([x, y, z]) => STEEL(cyl(r, r, h, 6).translate(x, y + h / 2, z)));
	for (const s of [1, -1]) {
		const x = s * 0.85;
		const parts = [P(cyl(hatchR + 0.05, hatchR + 0.04, 0.06, 28).translate(x, DECK + 0.055, hatchZ))];
		// grab handle on the inner edge, hinge block on the outer edge (the lid swings out over the side,
		// so it never blocks the way onto the hatch from the turret or the front)
		parts.push(STEEL(tube([[x - s * 0.12, DECK + 0.085, hatchZ - 0.12], [x - s * 0.14, DECK + 0.14, hatchZ - 0.1], [x - s * 0.14, DECK + 0.14, hatchZ + 0.1], [x - s * 0.12, DECK + 0.085, hatchZ + 0.12]], 0.014, 6, 16)));
		parts.push(P(boxMM(Math.min(x + s * (hatchR - 0.02), x + s * (hatchR + 0.12)), DECK + 0.03, hatchZ - 0.2, Math.max(x + s * (hatchR - 0.02), x + s * (hatchR + 0.12)), DECK + 0.1, hatchZ + 0.2)));
		parts.push(...bolts(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2; return [x + Math.cos(a) * 0.27, DECK + 0.085, hatchZ + Math.sin(a) * 0.27]; }), 0.016, 0.02));
		// underside (seen from inside)
		parts.push(paint(cyl(hatchR - 0.01, hatchR - 0.01, 0.03, 24).translate(x, DECK + 0.01, hatchZ), COL.ivory, 0.6, 0.05));
		const h = hinged(hull, parts, new THREE.Vector3(x + s * (hatchR + 0.05), DECK + 0.06, hatchZ));
		group.add(h.pivot);
		inter.push({ id: s > 0 ? 'hatchDriver' : 'hatchRadio', label: s > 0 ? "driver's hatch" : "radio operator's hatch", pivot: h.pivot, axis: 'z', open: -s * 1.95, kind: 'hatch', pos: new THREE.Vector3(x, DECK, hatchZ) });
	}
	// engine deck: two intake grilles over the radiators and a split centre engine access cover
	for (const s of [1, -1]) {
		const x0 = s * 0.55, x1 = s * 1.45; const xa = Math.min(x0, x1), xb = Math.max(x0, x1);
		const parts = [];
		parts.push(P(boxMM(xa, DECK + 0.0, D.OPEN0, xb, DECK + 0.06, D.OPEN0 + 0.08)), P(boxMM(xa, DECK, D.OPEN1 - 0.08, xb, DECK + 0.06, D.OPEN1)));
		parts.push(P(boxMM(xa, DECK, D.OPEN0, xa + 0.07, DECK + 0.06, D.OPEN1)), P(boxMM(xb - 0.07, DECK, D.OPEN0, xb, DECK + 0.06, D.OPEN1)));
		for (let i = 1; i < 16; i++) { const z = D.OPEN0 + 0.08 + i * (D.OPEN1 - D.OPEN0 - 0.16) / 16; parts.push(P(boxMM(xa + 0.07, DECK + 0.01, z - 0.018, xb - 0.07, DECK + 0.05, z + 0.018))); }
		parts.push(paint(boxMM(xa + 0.07, DECK - 0.005, D.OPEN0 + 0.08, xb - 0.07, DECK + 0.005, D.OPEN1 - 0.08), [0.12, 0.12, 0.11], 0.7, 0.6));
		parts.push(STEEL(tube([[(xa + xb) / 2 - 0.15, DECK + 0.06, D.OPEN1 - 0.25], [(xa + xb) / 2 - 0.12, DECK + 0.13, D.OPEN1 - 0.25], [(xa + xb) / 2 + 0.12, DECK + 0.13, D.OPEN1 - 0.25], [(xa + xb) / 2 + 0.15, DECK + 0.06, D.OPEN1 - 0.25]], 0.013, 6, 16)));
		const h = hinged(hull, parts, new THREE.Vector3(x1, DECK + 0.03, 0));
		group.add(h.pivot);
		inter.push({ id: s > 0 ? 'grilleL' : 'grilleR', label: s > 0 ? 'left radiator grille' : 'right radiator grille', pivot: h.pivot, axis: 'z', open: s > 0 ? -2.05 : 2.05, kind: 'panel', pos: new THREE.Vector3((xa + xb) / 2, DECK, (D.OPEN0 + D.OPEN1) / 2) });
	}
	for (const s of [1, -1]) {
		const xa = Math.min(0, s * 0.55), xb = Math.max(0, s * 0.55);
		const parts = [P(boxMM(xa + 0.005, DECK, D.OPEN0 + 0.005, xb - 0.005, DECK + 0.06, D.OPEN1 - 0.005))];
		const bl = []; for (let i = 0; i < 9; i++) { const z = D.OPEN0 + 0.08 + i * (D.OPEN1 - D.OPEN0 - 0.16) / 8; bl.push([s * 0.49, DECK + 0.06, z], [s * 0.06, DECK + 0.06, z]); }
		parts.push(...bolts(bl, 0.016, 0.018));
		parts.push(STEEL(tube([[s * 0.3, DECK + 0.06, 1.75], [s * 0.3, DECK + 0.12, 1.78], [s * 0.3, DECK + 0.12, 1.98], [s * 0.3, DECK + 0.06, 2.0]], 0.013, 6, 16)));
		parts.push(paint(boxMM(xa + 0.02, DECK - 0.02, D.OPEN0 + 0.05, xb - 0.02, DECK, D.OPEN1 - 0.05), COL.paintDark, 0.7, 0.05));
		const h = hinged(hull, parts, new THREE.Vector3(s * 0.55, DECK + 0.03, 0));
		group.add(h.pivot);
		inter.push({ id: s > 0 ? 'engineL' : 'engineR', label: s > 0 ? 'left engine cover' : 'right engine cover', pivot: h.pivot, axis: 'z', open: s > 0 ? 2.15 : -2.15, kind: 'panel', pos: new THREE.Vector3(s * 0.27, DECK, (D.OPEN0 + D.OPEN1) / 2) });
	}

	// ------------------------------------------------------------------ turret
	const arc = []; const cz = 0.12, cy = 2.74, cr = 0.81;
	for (let i = 0; i <= 14; i++) { const a = THREE.MathUtils.degToRad(-44 + i * (91 / 14)); arc.push([cz + Math.cos(a) * cr, cy + Math.sin(a) * cr]); }
	const tProf = [[D.T_REAR_B, D.T_BOT], ...arc, [D.T_REAR_T, D.T_TOP]];
	const tTopY = arc[arc.length - 1][1];
	tProf[tProf.length - 1][1] = tTopY;
	const tShell = toCreasedNormals(P(profileSlab(tProf, (y) => -turretHW(y), (y) => turretHW(y), { skip: [0, tProf.length - 2] })), 0.3);
	turret.add(tShell);
	{
		const hw = turretHW(tTopY);
		turret.add(P(plateXZ([[-hw, D.T_REAR_T], [hw, D.T_REAR_T], [hw, arc[arc.length - 1][0]], [-hw, arc[arc.length - 1][0]]], [{ x: -0.7, z: -1.85, r: 0.32 }, { x: 0.45, z: -1.85, r: 0.32 }], tTopY)));
	}
	// turret underside: a frame around the ring opening, so the fighting compartment stays open below
	{
		const zR = D.T_REAR_B, zF = arc[0][0], yF = arc[0][1], hx = turretHW(D.T_BOT), ix = turretHW(DECK) - 0.15, iz0 = -3.45, iz1 = 0.48;
		const yAt = (z) => D.T_BOT + (z - zR) / (zF - zR) * (yF - D.T_BOT);
		const strip = (x0, x1, z0, z1) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([x0, yAt(z0), z0, x1, yAt(z1), z1, x0, yAt(z1), z1, x0, yAt(z0), z0, x1, yAt(z0), z0, x1, yAt(z1), z1], 3)); g.computeVertexNormals(); return g; };
		const under = [strip(-hx, -ix, zR, zF), strip(ix, hx, zR, zF), strip(-ix, ix, zR, iz0), strip(-ix, ix, iz1, zF)];
		turret.add(P(mergePainted(under.map((g) => P(g, COL.paintDark))), COL.paintDark), { track: false });
	}
	// turret ring skirt (closes the gap to the deck; outer faces only)
	turret.add(P(profileLoft([[D.T_REAR_B + 0.08, DECK], [0.6, DECK], [0.6, D.T_BOT], [D.T_REAR_B + 0.08, D.T_BOT]], () => 1.48, { skip: [0, 2] }), COL.paintDark), { track: false });
	// deck lip around the turret ring opening, so no slit shows the interior between deck and skirt
	for (const [x0, z0, x1, z1] of [[-1.53, D.T_REAR_B, 1.53, -3.55], [-1.53, 0.59, 1.53, 0.69], [1.47, -3.55, 1.53, 0.59], [-1.53, -3.55, -1.47, 0.59]]) hull.add(P(plateXZ([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], [], DECK), COL.paintDark), { track: false });
	// rangefinder armoured ends ("ears")
	const tdet = [];
	for (const s of [1, -1]) {
		const y = 3.0, x = s * turretHW(y);
		const sp = new THREE.SphereGeometry(0.19, 20, 12, 0, Math.PI); place(sp, x, y, 0.05, 0, s > 0 ? Math.PI / 2 : -Math.PI / 2, 0); tdet.push(P(sp));
		tdet.push(P(cyl(0.23, 0.23, 0.05, 24, 'x').translate(x + s * 0.01, y, 0.05)));
		tdet.push(paint(cyl(0.045, 0.045, 0.02, 14, 'x').translate(x + s * 0.19, y, 0.05), COL.dark, 0.05, 0.2));
		// grab handles for climbing up the turret sides
		for (const z of [-2.6, -1.6, -0.6]) {
			const yy = 2.62, xx = s * turretHW(yy) + s * 0.012;
			tdet.push(STEEL(tube([[xx, yy - 0.06, z - 0.16], [xx + s * 0.07, yy, z - 0.13], [xx + s * 0.07, yy, z + 0.13], [xx, yy - 0.06, z + 0.16]], 0.014, 6, 14)));
		}
	}
	// roof: commander's periscope cupola, gunner's periscope, ventilator, lifting eyes
	const roofY = tTopY;
	tdet.push(P(cyl(0.3, 0.32, 0.12, 28).translate(0.45, roofY + 0.06, -0.55)));
	tdet.push(P(boxMM(0.32, roofY + 0.12, -0.7, 0.58, roofY + 0.28, -0.42)));
	tdet.push(paint(boxMM(0.34, roofY + 0.15, -0.425, 0.56, roofY + 0.25, -0.415), COL.dark, 0.05, 0.3));
	tdet.push(P(boxMM(0.62, roofY, 0.15, 0.88, roofY + 0.16, 0.38)));
	tdet.push(paint(boxMM(0.64, roofY + 0.04, 0.375, 0.86, roofY + 0.13, 0.385), COL.dark, 0.05, 0.3));
	tdet.push(P(cyl(0.15, 0.17, 0.09, 20).translate(-0.35, roofY + 0.045, -0.15)));
	tdet.push(P(new THREE.SphereGeometry(0.13, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(-0.35, roofY + 0.09, -0.15)));
	for (const [x, z] of [[0, -2.85], [1.0, 0.25], [-1.0, 0.25]]) { const t = new THREE.TorusGeometry(0.075, 0.022, 8, 16, Math.PI); place(t, x, roofY, z, 0, Math.PI / 2, 0); tdet.push(STEEL(t)); tdet.push(P(boxMM(x - 0.05, roofY, z - 0.09, x + 0.05, roofY + 0.03, z + 0.09))); }
	// rear pistol port / ammunition hatch on the rear plate
	{
		const nrm = new THREE.Vector3(0, 0.363, -0.932).normalize(); const c = new THREE.Vector3(0, 2.72, -3.43);
		const g = cyl(0.26, 0.27, 0.05, 26); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), nrm)); g.translate(c.x, c.y, c.z); tdet.push(P(g));
		const g2 = cyl(0.04, 0.04, 0.05, 10); g2.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), nrm)); g2.translate(c.x + 0.15, c.y + 0.02, c.z - 0.03); tdet.push(STEEL(g2));
	}
	// welds
	for (const s of [1, -1]) {
		tdet.push(P(weld([[s * turretHW(roofY), roofY, D.T_REAR_T], [s * turretHW(roofY), roofY, arc[arc.length - 1][0]]]), COL.paint, 0.75));
		tdet.push(P(weld([[s * turretHW(D.T_BOT + 0.01), D.T_BOT + 0.01, D.T_REAR_B], [s * turretHW(roofY), roofY, D.T_REAR_T]]), COL.paint, 0.75));
	}
	// rounded edges: cast and rolled armour has no knife edges, so each plate joint gets a soft roll
	// sitting half inside both faces (hides the hard corner and catches a highlight)
	{
		const R = 0.045, h = R * 0.5, top = roofY, aEnd = arc[arc.length - 1];
		const roll = (pts) => tdet.push(P(tube(pts, R, 10, Math.max(4, pts.length * 4))));
		for (const s of [1, -1]) {
			roll([[s * (turretHW(top) - h), top - h, D.T_REAR_T + h], [s * (turretHW(top) - h), top - h, aEnd[0] - h * 0.5]]);
			roll(arc.map(([z, y]) => { const dz = (z - cz) / cr, dy = (y - cy) / cr; return [s * (turretHW(y) - h), y - h * dy, z - h * dz]; }));
			roll([[s * (turretHW(D.T_BOT + 0.02) - h), D.T_BOT + 0.02, D.T_REAR_B + h], [s * (turretHW(top) - h), top - h, D.T_REAR_T + h]]);
		}
		roll([[-(turretHW(top) - h), top - h, D.T_REAR_T + h], [turretHW(top) - h, top - h, D.T_REAR_T + h]]);
		const dzE = (aEnd[0] - cz) / cr, dyE = (aEnd[1] - cy) / cr;
		roll([[-(turretHW(top) - h), top - h * dyE, aEnd[0] - h * dzE], [turretHW(top) - h, top - h * dyE, aEnd[0] - h * dzE]]);
	}
	turret.add(mergePainted(tdet));
	// turret roof hatches
	const tHatches = [[-0.7, -1.85], [0.45, -1.85]];
	for (const [x, z] of tHatches) {
		const r = 0.32;
		const parts = [P(cyl(r + 0.04, r + 0.03, 0.06, 28).translate(x, roofY + 0.045, z))];
		parts.push(STEEL(tube([[x - 0.12, roofY + 0.075, z + 0.1], [x - 0.1, roofY + 0.13, z + 0.12], [x + 0.1, roofY + 0.13, z + 0.12], [x + 0.12, roofY + 0.075, z + 0.1]], 0.014, 6, 16)));
		parts.push(P(boxMM(x - 0.18, roofY + 0.02, z - r - 0.12, x + 0.18, roofY + 0.09, z - r + 0.02)));
		parts.push(...bolts(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2; return [x + Math.cos(a) * 0.27, roofY + 0.075, z + Math.sin(a) * 0.27]; }), 0.016, 0.02));
		parts.push(paint(cyl(r - 0.01, r - 0.01, 0.03, 24).translate(x, roofY + 0.0, z), COL.ivory, 0.6, 0.05));
		const h = hinged(turret, parts, new THREE.Vector3(x, roofY + 0.05, z - r - 0.05));
		group.add(h.pivot);
		inter.push({ id: x < 0 ? 'hatchLoader' : 'hatchCommander', label: x < 0 ? "loader's hatch" : "commander's hatch", pivot: h.pivot, axis: 'x', open: -1.95, kind: 'hatch', pos: new THREE.Vector3(x, roofY, z) });
	}
	// hatch rims on the roof
	const rims = tHatches.map(([x, z]) => P(lathe([[0.39, 0], [0.39, 0.025], [0.33, 0.035], [0.32, 0]], 28).translate(x, roofY, z)));
	turret.add(mergePainted(rims));

	// ------------------------------------------------------------------ main gun and coaxial gun
	const gy = D.GUN_Y; const gp = [];
	gp.push(P(cyl(0.5, 0.5, 0.14, 40, 'z').translate(0, gy, 0.9)));
	for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; gp.push(STEEL(cyl(0.035, 0.035, 0.06, 6, 'z').translate(Math.cos(a) * 0.42, gy + Math.sin(a) * 0.42, 0.99))); }
	gp.push(P(lathe([[0.31, 0], [0.31, 0.06], [0.29, 0.08], [0.27, 0.3], [0.21, 0.32], [0.2, 0.9], [0.175, 0.92], [0.17, 0.96]], 32, 'z').translate(0, gy, 0.96)));
	gp.push(P(lathe([[0.17, 0], [0.115, 0.03], [0.095, 3.55], [0.118, 3.58], [0.118, 3.7], [0.07, 3.71]], 28, 'z').translate(0, gy, 1.85)));
	gun.add(mergePainted(gp));
	gun.add(paint(cyl(0.066, 0.066, 0.02, 20, 'z').translate(0, gy, D.GUN_TIP - 0.012), [0.02, 0.02, 0.02], 0.4, 0.6), { track: false });
	// coax 7.5 cm on the right of the main gun
	const cx = -0.42, cyy = 2.58; const cp = [];
	cp.push(P(lathe([[0.15, 0], [0.15, 0.2], [0.11, 0.24], [0.085, 0.3]], 24, 'z').translate(cx, cyy, 0.86)));
	cp.push(P(lathe([[0.075, 0], [0.052, 0.02], [0.048, 1.15], [0.06, 1.17], [0.06, 1.24], [0.035, 1.25]], 20, 'z').translate(cx, cyy, 1.14)));
	gun.add(mergePainted(cp));
	gun.add(paint(cyl(0.034, 0.034, 0.01, 14, 'z').translate(cx, cyy, 2.383), [0.02, 0.02, 0.02], 0.4, 0.6), { track: false });

	// ------------------------------------------------------------------ running gear
	const wheelR = 0.24, wheelY = 0.07 + wheelR;
	const wheelGeo = () => {
		const parts = [];
		parts.push(STEEL(lathe([[0.0, -0.065], [0.075, -0.065], [0.075, -0.05], [0.165, -0.035], [0.215, -0.055], [wheelR, -0.055], [wheelR, 0.055], [0.215, 0.055], [0.165, 0.035], [0.075, 0.05], [0.075, 0.065], [0.0, 0.065]], 28, 'x')));
		parts.push(P(lathe([[0.075, -0.051], [0.165, -0.036], [0.166, -0.03], [0.076, -0.045]], 24, 'x')));
		parts.push(P(lathe([[0.075, 0.051], [0.165, 0.036], [0.166, 0.03], [0.076, 0.045]], 24, 'x')));
		for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; for (const s of [1, -1]) parts.push(STEEL(cyl(0.012, 0.012, 0.02, 6, 'x').translate(s * 0.07, Math.cos(a) * 0.055, Math.sin(a) * 0.055))); }
		return mergePainted(parts);
	};
	const wg = wheelGeo();
	const sprocketGeo = () => {
		const parts = []; const teeth = 17; const R = 0.5, r0 = 0.43;
		const sh = new THREE.Shape();
		for (let i = 0; i < teeth; i++) {
			const a0 = i / teeth * Math.PI * 2, a1 = (i + 0.3) / teeth * Math.PI * 2, a2 = (i + 0.55) / teeth * Math.PI * 2, a3 = (i + 0.85) / teeth * Math.PI * 2;
			const pt = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
			if (i === 0) sh.moveTo(...pt(r0, a0)); else sh.lineTo(...pt(r0, a0));
			sh.lineTo(...pt(R, a1)); sh.lineTo(...pt(R, a2)); sh.lineTo(...pt(r0, a3));
		}
		sh.closePath();
		const hole = new THREE.Path(); hole.absarc(0, 0, 0.16, 0, Math.PI * 2, true); sh.holes.push(hole);
		for (const x of [-0.17, 0.17]) { const g = new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: false, curveSegments: 4 }); g.rotateY(Math.PI / 2); g.translate(x - 0.035, 0, 0); parts.push(STEEL(g)); }
		parts.push(P(lathe([[0.0, -0.2], [0.18, -0.2], [0.2, -0.17], [0.2, 0.17], [0.18, 0.2], [0, 0.2]], 24, 'x')));
		parts.push(P(lathe([[0.0, 0.2], [0.11, 0.2], [0.09, 0.32], [0, 0.32]], 20, 'x')));
		return mergePainted(parts);
	};
	const idlerGeo = () => {
		const parts = [];
		for (const x of [-0.17, 0.17]) parts.push(STEEL(lathe([[0.05, -0.04], [0.42, -0.04], [0.42, 0.04], [0.05, 0.04]], 32, 'x').translate(x, 0, 0)));
		parts.push(P(lathe([[0.0, -0.22], [0.13, -0.22], [0.13, 0.22], [0, 0.22]], 20, 'x')));
		parts.push(P(lathe([[0.0, 0.22], [0.1, 0.22], [0.08, 0.34], [0, 0.34]], 18, 'x')));
		return mergePainted(parts);
	};
	const linkGeo = (pitch) => {
		// cast link: plate with chevron grousers outside, interleaving hinge knuckles at both ends with the pin,
		// wheel paths and a tapered guide horn inside, end lugs
		const parts = []; const h = pitch * 0.5;
		parts.push(STEEL(boxMM(-0.53, 0, -h * 0.8, 0.53, 0.032, h * 0.8)));
		for (const s of [1, -1]) {
			const g = boxMM(-0.21, 0, -0.022, 0.21, 0.034, 0.022); g.rotateY(s * 0.32); g.translate(s * 0.27, 0.032, -0.01); parts.push(STEEL(g));
			parts.push(STEEL(boxMM(s * 0.5 - 0.03, 0.0, -h * 0.3, s * 0.5 + 0.03, 0.055, h * 0.3)));
			parts.push(STEEL(boxMM(Math.min(s * 0.5, s * 0.1), -0.018, -h * 0.55, Math.max(s * 0.5, s * 0.1), 0, h * 0.55)));
		}
		for (const x of [-0.45, -0.2, 0.05, 0.3]) parts.push(STEEL(cyl(0.028, 0.028, 0.13, 8, 'x').translate(x + 0.065, 0.016, h * 0.86)));
		for (const x of [-0.32, -0.07, 0.18, 0.43]) parts.push(STEEL(cyl(0.028, 0.028, 0.11, 8, 'x').translate(x - 0.05, 0.016, -h * 0.86)));
		parts.push(STEEL(cyl(0.012, 0.012, 1.08, 6, 'x').translate(0, 0.016, h * 0.98)));
		parts.push(STEEL(boxMM(-0.04, -0.1, -h * 0.5, 0.04, -0.018, h * 0.5)), STEEL(boxMM(-0.026, -0.135, -h * 0.3, 0.026, -0.1, h * 0.3)));
		return mergePainted(parts);
	};

	const circles = [{ z: -3.92, y: 0.5, r: 0.45 }, { z: -2.98, y: wheelY, r: wheelR }, { z: 3.0, y: wheelY, r: wheelR }, { z: 3.95, y: 0.5, r: 0.42 }];
	const belt = beltPath(circles);
	const nLinks = Math.round(belt.total / 0.2); const pitch = belt.total / nLinks;
	const lg = linkGeo(pitch);
	const mat4 = new THREE.Matrix4(); const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
	// link layout for the crane (tracks can be pulled off and laid on the floor): the merged track mesh
	// holds the low links first, then the hidden upper run; order[k] is the belt index of the k-th link block
	const trackInfo = { nLinks, pitch, total: belt.total, at: belt.at, lgPos: lg.attributes.position.array.slice(), lgNrm: lg.attributes.normal.array.slice(), per: lg.attributes.position.count, sides: {} };
	for (const s of [1, -1]) {
		const comp = s > 0 ? trackL : trackR; const xc = s * D.TRACK_X;
		const vis = [], hid = [], ov = [], oh = [];
		for (let i = 0; i < nLinks; i++) {
			const p = belt.at(i * pitch + pitch / 2);
			Z.set(0, p.ty, p.tz); Y.set(0, -p.tz, p.ty); // outward = right side of travel
			X.crossVectors(Y, Z);
			mat4.makeBasis(X, Y, Z).setPosition(xc, p.y, p.z);
			const g = lg.clone().applyMatrix4(mat4);
			if (p.y < 0.72) { vis.push(g); ov.push(i); } else { hid.push(g); oh.push(i); }
		}
		trackInfo.sides[s > 0 ? 'L' : 'R'] = { comp, xc, side: s, order: [...ov, ...oh] };
		comp.add(mergePainted(vis));
		comp.add(mergePainted(hid), { track: false });
		// running gear
		const so = s > 0 ? suspLo : suspRo, si = s > 0 ? suspLi : suspRi;
		const outer = [], inner = [], bog = [];
		for (let i = 0; i < 12; i++) {
			const zo = -2.98 + i * (5.98 / 11.5), zi = zo + 5.98 / 23;
			outer.push(wg.clone().translate(s * 1.45, wheelY, zo));
			inner.push(wg.clone().translate(s * 0.9, wheelY, zi));
			// bogie: arm, axle and volute spring housing
			const zm = (zo + zi) / 2;
			bog.push(P(boxMM(Math.min(s * 0.62, s * 0.82), 0.27, zm - 0.3, Math.max(s * 0.62, s * 0.82), 0.37, zm + 0.3), COL.paintDark));
			bog.push(STEEL(cyl(0.04, 0.04, 0.85, 10, 'x').translate(s * 1.1, wheelY, zo)));
			bog.push(STEEL(cyl(0.04, 0.04, 0.3, 10, 'x').translate(s * 0.75, wheelY, zi)));
			bog.push(P(cyl(0.075, 0.075, 0.42, 14).translate(s * 0.72, 0.6, zm)));
			bog.push(STEEL(cyl(0.05, 0.05, 0.25, 10).translate(s * 0.72, 0.37, zm)));
		}
		so.add(mergePainted(outer));
		const sp = sprocketGeo().translate(xc, 0.5, -3.92); const id = idlerGeo().translate(xc, 0.5, 3.95);
		so.add(mergePainted([sp, id]));
		si.add(mergePainted(inner));
		si.add(mergePainted(bog));
	}

	// ------------------------------------------------------------------ inspection points (checklist for stage 1)
	const inspect = [
		{ id: 'plate', label: 'Hull front plate and tow shackles', pos: new THREE.Vector3(1.62, 1.1, HL + 0.2) },
		{ id: 'tracks', label: 'Left track tension and links', pos: new THREE.Vector3(HW + 0.05, 0.25, -0.5) },
		{ id: 'sprocket', label: 'Right drive sprocket', pos: new THREE.Vector3(-HW - 0.05, 0.45, -3.92) },
		{ id: 'mantlet', label: 'Gun mantlet and bolts', pos: new THREE.Vector3(0.0, D.GUN_Y + 0.45, 1.0) },
		{ id: 'deck', label: 'Engine deck grilles', pos: new THREE.Vector3(1.0, DECK + 0.1, 1.9) },
		{ id: 'roof', label: 'Turret roof and hatches', pos: new THREE.Vector3(-0.1, roofY + 0.1, -1.85) },
		{ id: 'exhaust', label: 'Rear exhaust outlets', pos: new THREE.Vector3(0.55, 1.75, -4.64) },
	];

	return { group, inter, inspect, roofY, trackInfo, wheelY, comps: { hull, turret, gun, trackL, trackR, suspLo, suspLi, suspRo, suspRi } };
}
