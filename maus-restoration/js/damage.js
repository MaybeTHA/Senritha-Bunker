// Battle damage: blast marks (soot and burnt paint painted into the dirt atlas) and armour piercing
// holes with the full repair sequence: grind the hole edge, take a template, mark stock plate, cut the
// patch with the plasma torch, fit it, tack weld four points, weld the seam all round, grind the
// bead flush and prime the bare steel.
import * as THREE from 'three';
import { rng } from './util.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const STEPS = [
	{ id: 'grind', tool: 'grinder', text: 'Grind the torn edge of the hole back to clean steel' },
	{ id: 'template', tool: 'template', text: 'Trace the hole with the template kit' },
	{ id: 'mark', tool: 'template', text: 'Transfer the template onto the stock plate at the cutting table' },
	{ id: 'cut', tool: 'plasma', text: 'Cut the patch out along the marked line with the plasma torch' },
	{ id: 'take', tool: null, text: 'Pick up the cut patch from the cutting table' },
	{ id: 'fit', tool: 'patch', text: 'Hold the patch over the hole and fit it' },
	{ id: 'tack', tool: 'welder', text: 'Tack weld the patch at the four marked points' },
	{ id: 'weld', tool: 'welder', text: 'Weld the seam all the way round the patch' },
	{ id: 'flush', tool: 'grinder', text: 'Grind the weld bead flush' },
	{ id: 'prime', tool: 'primer', text: 'Prime the bare steel with red oxide primer' },
	{ id: 'done', tool: null, text: 'Repaired' },
];
// ricochet gouge: a round glanced off and scooped steel out of the face; the scoop is filled with weld
export const GSTEPS = [
	{ id: 'ggrind', tool: 'grinder', text: 'Grind the gouge and its torn lip back to clean steel' },
	{ id: 'gfill', tool: 'welder', text: 'Fill the gouge with weld beads until it stands proud' },
	{ id: 'gflush', tool: 'grinder', text: 'Grind the weld flush with the armour' },
	{ id: 'gprime', tool: 'primer', text: 'Prime the bare steel with red oxide primer' },
	{ id: 'done', tool: null, text: 'Repaired' },
];
const SLOTS = [[-0.15, -0.11], [0.15, -0.11], [-0.15, 0.12], [0.15, 0.12]];
const Z = new THREE.Vector3(0, 0, 1), UP = new THREE.Vector3(0, 1, 0);
const PRIMER_RGB = [0.42, 0.17, 0.11];

// ---------------------------------------------------------------- textures
let TEX = null;
function holeTextures() {
	if (TEX) return TEX;
	const mk = (prepared) => {
		const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
		const C = S / 2, R = S / 4; // hole radius = a quarter of the decal
		const r = rng(prepared ? 7 : 3);
		// torn lip: steel pushed out and smeared, molten droplets; after grinding a clean bevel
		x.save(); x.translate(C, C);
		if (!prepared) {
			x.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2; const rr = R * (1.38 + (r() - 0.5) * 0.35 + 0.12 * Math.sin(a * 3 + 1)); x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
			x.closePath(); const g = x.createRadialGradient(0, 0, R * 0.9, 0, 0, R * 1.5); g.addColorStop(0, '#8a8580'); g.addColorStop(0.6, '#5b544c'); g.addColorStop(1, 'rgba(40,34,28,0.0)'); x.fillStyle = g; x.fill();
			for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, d = R * (1.15 + r() * 0.7); x.fillStyle = `rgba(${150 + r() * 60 | 0},${140 + r() * 50 | 0},${120 + r() * 40 | 0},0.9)`; x.beginPath(); x.arc(Math.cos(a) * d, Math.sin(a) * d, 1 + r() * 3, 0, Math.PI * 2); x.fill(); }
			x.strokeStyle = 'rgba(20,16,12,0.7)'; x.lineWidth = 1.5; for (let i = 0; i < 9; i++) { const a = r() * Math.PI * 2; x.beginPath(); x.moveTo(Math.cos(a) * R, Math.sin(a) * R); x.lineTo(Math.cos(a + (r() - 0.5) * 0.3) * R * (1.4 + r() * 0.5), Math.sin(a + (r() - 0.5) * 0.3) * R * (1.4 + r() * 0.5)); x.stroke(); }
		} else {
			x.beginPath(); x.arc(0, 0, R * 1.28, 0, Math.PI * 2); const g = x.createRadialGradient(0, 0, R, 0, 0, R * 1.28); g.addColorStop(0, '#d6d6d2'); g.addColorStop(1, '#8e8f8d'); x.fillStyle = g; x.fill();
		}
		// the hole: inner wall of the armour falling away into darkness
		x.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2; const rr = prepared ? R : R * (1 + (r() - 0.5) * 0.12); x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.closePath();
		const h = x.createRadialGradient(-R * 0.15, -R * 0.12, R * 0.05, 0, 0, R); h.addColorStop(0, '#000'); h.addColorStop(0.55, '#050403'); h.addColorStop(0.85, '#2c2722'); h.addColorStop(1, prepared ? '#6a6864' : '#47403a'); x.fillStyle = h; x.fill();
		// the bore itself is 3D (see holeParts): only a thin dark rim of the decal stays over its edge
		x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(0, 0, R * 0.97, 0, Math.PI * 2); x.fill(); x.globalCompositeOperation = 'source-over';
		x.restore();
		const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
	};
	TEX = { raw: mk(false), prep: mk(true) };
	return TEX;
}

// outline of the patch: a smooth, slightly irregular shape a few centimetres larger than the hole
function patchOutline(r, seed, n = 64) {
	const R = r + 0.062; const q = rng(seed); const ph = [q() * 6, q() * 6, q() * 6];
	const pts = [];
	for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; const k = 1 + 0.06 * Math.sin(a * 2 + ph[0]) + 0.035 * Math.sin(a * 3 + ph[1]) + 0.02 * Math.sin(a * 5 + ph[2]); pts.push(new THREE.Vector2(Math.cos(a) * R * k, Math.sin(a) * R * k)); }
	return pts;
}


// ---------------------------------------------------------------- 3D bores and scoops seen through a stencil portal
// A flat mask on the armour face marks the stencil (only where it is in view); the bore or scoop behind
// it is drawn only there, with depth test off, so it reads as a real cavity in the plate.
const STENCIL = { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc, stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.KeepStencilOp, stencilZPass: THREE.KeepStencilOp };
function maskMesh(geo) {
	const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
	m.renderOrder = 3; m.userData.noAO = true; m.raycast = () => {}; return m;
}
function inner(geo, mat, order = 4) { Object.assign(mat, STENCIL); mat.depthTest = false; mat.depthWrite = false; const m = new THREE.Mesh(geo, mat); m.renderOrder = order; m.userData.noAO = true; m.raycast = () => {}; return m; }
let STREAK = null;
function streakTex() {
	if (STREAK) return STREAK;
	const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); const r = rng(5);
	x.fillStyle = '#c4c2bb'; x.fillRect(0, 0, 256, 128);
	for (let i = 0; i < 140; i++) { const y = r() * 128, l = 30 + r() * 200, x0 = r() * 256 - 40; const v = 120 + r() * 120 | 0; x.strokeStyle = `rgba(${v},${v - 4},${v - 10},${0.25 + r() * 0.45})`; x.lineWidth = 0.6 + r() * 2.2; x.beginPath(); x.moveTo(x0, y); x.lineTo(x0 + l, y + (r() - 0.5) * 4); x.stroke(); }
	for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(40,34,28,${0.3 + r() * 0.5})`; x.fillRect(r() * 256, r() * 128, 1 + r() * 6, 1 + r() * 2); }
	STREAK = new THREE.CanvasTexture(c); STREAK.colorSpace = THREE.SRGBColorSpace; STREAK.anisotropy = 4; return STREAK;
}
// raised lip of pushed-out steel: a ring sector from r0(a) out to r1(a), highest at the inner edge
function lipGeo(r0f, r1f, h, a0, a1, seed, petals = 6, env = null) {
	const q = rng(seed); const ph = [q() * 6, q() * 6, q() * 6]; const na = 64, nr = 6;
	const pos = [], col = [], idx = [];
	for (let i = 0; i <= na; i++) {
		const a = a0 + (a1 - a0) * i / na; const e = env ? env(a) : 1;
		const n = 0.6 + 0.25 * Math.sin(a * petals + ph[0]) + 0.15 * Math.sin(a * (petals * 2 + 1) + ph[1]);
		const r0 = r0f(a), r1 = r1f(a) * (1 + 0.12 * Math.sin(a * 3 + ph[2]) * e);
		for (let j = 0; j <= nr; j++) {
			const tt = j === 0 ? 0 : (j - 1) / (nr - 1); const rr = j === 0 ? r0 * 0.995 : r0 + (r1 - r0) * tt;
			const z = j === 0 ? -0.002 : h * e * n * Math.pow(1 - tt, 1.7);
			pos.push(Math.cos(a) * rr, Math.sin(a) * rr, z);
			const b = j === 0 ? 0.25 : 0.78 - 0.5 * tt; col.push(b, b * 0.98, b * 0.94);
		}
	}
	for (let i = 0; i < na; i++) for (let j = 0; j < nr; j++) { const A = i * (nr + 1) + j, B = A + nr + 1; idx.push(A, B, A + 1, B, B + 1, A + 1); }
	const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const lipMat = () => new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xb0aea8, roughness: 0.4, metalness: 0.85 });
// armour piercing bore: mask, ragged tapering wall lit bright at the lip and black inside, dark exit
function holeParts(r, seed, L = 0.16) {
	const q = rng(seed + 50); const ph = [q() * 6, q() * 6];
	const wall = new THREE.CylinderGeometry(r, r * 0.76, L, 32, 8, true);
	const p = wall.attributes.position; const col = [];
	for (let i = 0; i < p.count; i++) {
		const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const t = (y + L / 2) / L; const a = Math.atan2(z, x);
		const k = 1 + 0.05 * Math.sin(a * 5 + ph[0]) * t + 0.03 * Math.sin(a * 9 + ph[1]);
		p.setXYZ(i, x * k, y, z * k);
		const b = (0.03 + 0.4 * Math.pow(t, 2.6)) * (0.85 + 0.15 * Math.sin(a * 17 + y * 90)); col.push(b, b * 0.97, b * 0.92);
	}
	wall.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
	wall.rotateX(Math.PI / 2).translate(0, 0, -L / 2); wall.computeVertexNormals();
	const g = new THREE.Group();
	const mask = maskMesh(new THREE.CircleGeometry(r * 1.01, 40)); mask.position.z = 0.002; g.add(mask);
	g.add(inner(new THREE.CircleGeometry(r * 0.8, 24).translate(0, 0, -L), new THREE.MeshBasicMaterial({ color: 0x050403 }), 4));
	g.add(inner(wall, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.BackSide }), 5)); // Lambert: no specular, grazing Fresnel would light the bore up like a mirror
	const lip = new THREE.Mesh(lipGeo(() => r, () => r * 1.5, 0.007, -Math.PI, Math.PI, seed + 3, 6), lipMat()); lip.receiveShadow = true; lip.raycast = () => {};
	return { g, lip };
}
// gouge outline: an egg drawn out along +x (the way the round went), squashed on the upstream side
const gK = (a) => 1 + 0.07 * Math.sin(5 * a + 1.3) + 0.045 * Math.sin(9 * a + 0.4) + 0.03 * Math.sin(15 * a + 2.1);
const gShape = (A, B) => (a) => { const c = Math.cos(a), k = gK(a); return [c * (c > 0 ? 1.35 : 0.8) * A * k, Math.sin(a) * B * k]; };
const gRad = (A, B) => (a) => { const [x, y] = gShape(A, B)(a); return Math.hypot(x, y); };
function gougeParts(A, B, D, seed) {
	const S = gShape(A, B);
	const g = new THREE.Group();
	const outline = []; for (let i = 0; i < 48; i++) { const [x, y] = S(i / 48 * Math.PI * 2); outline.push(new THREE.Vector2(x, y)); }
	const mask = maskMesh(new THREE.ShapeGeometry(new THREE.Shape(outline))); mask.position.z = 0.002; g.add(mask);
	const bowl = new THREE.SphereGeometry(1, 36, 12, 0, Math.PI * 2, 0, Math.PI / 2); bowl.rotateX(-Math.PI / 2);
	const p = bowl.attributes.position, uv = bowl.attributes.uv; const bc = [];
	for (let i = 0; i < p.count; i++) {
		const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = gK(Math.atan2(y, x)); const X = x * (x > 0 ? 1.35 : 0.8) * A * k, Y = y * B * k;
		// the round dug deepest where it struck, shallower as it left; torn, faceted floor
		const bump = 1 + 0.1 * Math.sin(X * 260 + Y * 90) * Math.sin(Y * 310 - X * 40) * 0.7;
		const Zd = z * D * (x > 0 ? 1 - 0.35 * x : 1) * bump;
		p.setXYZ(i, X, Y, Zd); uv.setXY(i, X / (3 * A) + 0.5, Y / (2 * B) + 0.5);
		const dep = -z; const b = (0.42 + 0.5 * (1 - dep) + 0.18 * Math.max(0, x)) * (0.85 + 0.15 * Math.sin(X * 400 + Y * 700)); bc.push(b, b * 0.98, b * 0.95);
	}
	bowl.setAttribute('color', new THREE.Float32BufferAttribute(bc, 3));
	bowl.computeVertexNormals();
	const bowlMat = new THREE.MeshStandardMaterial({ map: streakTex(), vertexColors: true, color: 0xd2cfc8, roughness: 0.5, metalness: 0.5, envMapIntensity: 0.5, side: THREE.BackSide });
	const bowlM = inner(bowl, bowlMat, 4); g.add(bowlM);
	// pushed-up steel at the far end of the scoop
	const env = (a) => 0.25 + 0.75 * Math.max(0, Math.cos(a)) ** 1.3;
	const lip = new THREE.Mesh(lipGeo(gRad(A, B), (a) => gRad(A, B)(a) + B * (0.5 + 0.35 * Math.max(0, Math.cos(a))), 0.009, -1.5, 1.5, seed + 4, 7, env), lipMat()); lip.raycast = () => {}; lip.receiveShadow = true;
	// weld fill: beads laid in rows across the scoop, revealed one by one
	const beads = []; const rows = 5; const q = rng(seed + 8);
	for (let rI = 0; rI < rows; rI++) {
		const yv = (-0.78 + 1.56 * rI / (rows - 1)) * B; const span = Math.sqrt(Math.max(0, 1 - (yv / B) ** 2));
		const x0 = -0.8 * A * span * 0.95, x1 = 1.35 * A * span * 0.95; const br = B * 0.26; const n = Math.max(3, Math.round((x1 - x0) / (br * 0.55)));
		const row = []; for (let k = 0; k <= n; k++) row.push(x0 + (x1 - x0) * k / n);
		if (rI % 2) row.reverse();
		for (const bx of row) { const s = new THREE.SphereGeometry(1, 8, 5); s.scale(br * (1.0 + q() * 0.15), br * (1.25 + q() * 0.15), br * 0.42); s.translate(bx, yv + (q() - 0.5) * br * 0.2, 0.0032 - br * 0.42); beads.push(s); }
	}
	const per = beads[0].index.count; const beadGeo = mergeGeometries(beads); beadGeo.setDrawRange(0, 0);
	const beadMat = new THREE.MeshStandardMaterial({ color: 0x5e5d5a, roughness: 0.55, metalness: 0.8, emissive: 0xff6a10, emissiveIntensity: 0 });
	const beadM = new THREE.Mesh(beadGeo, beadMat); beadM.raycast = () => {}; beadM.receiveShadow = true;
	const beadG = new THREE.Group(); beadG.add(beadM);
	// ground flush: a flat bright patch in the outline once the beads are taken down
	const fillMat = new THREE.MeshStandardMaterial({ color: 0xa4a6a8, roughness: 0.35, metalness: 0.85, polygonOffset: true, polygonOffsetFactor: -2 });
	const fillM = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(outline.map((v) => v.clone().multiplyScalar(1.04)))), fillMat); fillM.position.z = 0.0012; fillM.raycast = () => {}; fillM.receiveShadow = true;
	beadG.add(fillM);
	return { g, mask, bowlM, bowlMat, lip, beadG, beadM, beadMat, fillM, fillMat, per, nBeads: beads.length, ext: 1.35 * A };
}
let GTEX = null;
// gouge decal: torn rim, splashes of molten steel thrown on along the line of flight, a ground halo after grinding
function gougeTextures() {
	if (GTEX) return GTEX;
	const mk = (prepared) => {
		const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); const r = rng(prepared ? 61 : 60);
		const ax = W / 6, by = H / 4, cx = 2 * ax, cy = H / 2;
		const path = (k) => { x.beginPath(); for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2, co = Math.cos(a), g = gK(a); x.lineTo(cx + co * (co > 0 ? 1.35 : 0.8) * ax * k * g, cy + Math.sin(a) * by * k * g); } x.closePath(); };
		if (!prepared) {
			path(1.45); const g = x.createRadialGradient(cx + ax * 0.3, cy, ax * 0.5, cx + ax * 0.3, cy, ax * 1.8); g.addColorStop(0, 'rgba(46,40,34,0.75)'); g.addColorStop(1, 'rgba(46,40,34,0)'); x.fillStyle = g; x.fill();
			path(1.07); x.fillStyle = '#8f8c85'; x.fill(); x.strokeStyle = 'rgba(25,22,18,0.8)'; x.lineWidth = 2; path(1.0); x.stroke();
			// molten splashes: teardrops streaking away downstream, a few thrown sideways
			for (let i = 0; i < 70; i++) {
				const t = r(); const dx = ax * (1.4 + t * 2.5); const dy = (r() - 0.5) * by * (0.6 + t * 2.6); const l = 3 + r() * (6 + t * 10), w = 1.5 + r() * 3;
				const ang = Math.atan2(dy, dx) * 0.6 + (r() - 0.5) * 0.3;
				x.save(); x.translate(cx + dx, cy + dy); x.rotate(ang);
				x.fillStyle = 'rgba(30,26,22,0.55)'; x.beginPath(); x.ellipse(0.8, 0.9, l, w, 0, 0, Math.PI * 2); x.fill();
				{ const v = 150 + r() * 45 | 0; x.fillStyle = `rgb(${v},${v - 2},${v - 8})`; } x.beginPath(); x.ellipse(0, 0, l, w, 0, 0, Math.PI * 2); x.fill();
				x.fillStyle = 'rgba(225,224,218,0.45)'; x.beginPath(); x.ellipse(-l * 0.3, -w * 0.3, l * 0.3, w * 0.3, 0, 0, Math.PI * 2); x.fill();
				x.restore();
			}
			for (let i = 0; i < 12; i++) { const a = Math.PI * (0.6 + r() * 0.8), d = 1.2 + r() * 0.6; x.fillStyle = 'rgba(205,203,196,0.9)'; x.beginPath(); x.arc(cx + Math.cos(a) * ax * 0.8 * d, cy + Math.sin(a) * by * d, 1 + r() * 2.5, 0, Math.PI * 2); x.fill(); }
		} else {
			path(1.6); const g = x.createRadialGradient(cx + ax * 0.2, cy, ax * 0.6, cx + ax * 0.2, cy, ax * 1.75); g.addColorStop(0, 'rgba(205,206,203,1)'); g.addColorStop(0.75, 'rgba(160,161,158,0.9)'); g.addColorStop(1, 'rgba(140,140,136,0)'); x.fillStyle = g; x.fill();
			x.strokeStyle = 'rgba(120,120,118,0.35)'; for (let i = 0; i < 40; i++) { x.beginPath(); x.arc(cx + (r() - 0.3) * ax, cy + (r() - 0.5) * by, ax * (0.4 + r() * 0.9), r() * 6, r() * 6 + 1.2); x.stroke(); }
		}
		x.globalCompositeOperation = 'destination-out'; path(0.97); x.fill(); x.globalCompositeOperation = 'source-over';
		const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
	};
	GTEX = { raw: mk(false), prep: mk(true) };
	return GTEX;
}

export class Repair {
	constructor({ scene, tools, player, particles, audio, ui }) {
		Object.assign(this, { scene, tools, player, particles, audio, ui });
		this.jobs = []; this.byId = {}; this.gouges = []; this.gById = {};
		this.ray = new THREE.Raycaster(); this.ray.firstHitOnly = true;
		this.prompt = ''; this.templateJob = null; this.onStep = null;
		this.tables = tools.tables; // site -> { plate, top, center, rotY }
		this.tableMarks = {}; // site -> group of lines and cut-outs on the stock plate
		for (const [site, tb] of Object.entries(this.tables)) { const g = new THREE.Group(); g.position.copy(tb.center); g.rotation.y = tb.rotY; this.scene.add(g); this.tableMarks[site] = g; tb.used = 0; }
		this.lineMat = new THREE.MeshBasicMaterial({ color: 0xf2f2ea }); this.kerfMat = new THREE.MeshBasicMaterial({ color: 0x0a0908 });
		this.cutMat = new THREE.MeshBasicMaterial({ color: 0x050505 });
		this._v = new THREE.Vector3();
	}

	// ------------------------------------------------------------ damage on the armour
	// soot fans out around the impact, the paint near the centre is burnt; mud and dust were blown off
	addBlast(mesh, point, normal, { r = 0.6, scorch = 0.26, seed = 1, soot = 1 } = {}) {
		const comp = mesh.userData.comp; const { p, n } = comp.toRest(mesh, point, normal);
		const q = rng(seed); const t1 = new THREE.Vector3().crossVectors(n, Math.abs(n.y) < 0.9 ? UP : new THREE.Vector3(1, 0, 0)).normalize(); const t2 = new THREE.Vector3().crossVectors(n, t1);
		const opSoot = (amt) => (c, k, s) => { const E = c.E; E[k] = Math.max(E[k], Math.min(255, s * 255 * amt)); c.A[k] = Math.max(0, c.A[k] - s * 200); c.A[k + 1] = Math.max(0, c.A[k + 1] - s * 160); };
		const opScorch = (c, k, s) => { const E = c.E; E[k + 1] = Math.max(E[k + 1], Math.min(255, s * 290)); E[k] = Math.max(E[k], Math.min(255, s * 255)); c.A[k] = 0; c.A[k + 1] = Math.max(0, c.A[k + 1] - 200); };
		comp.paint(p, n, r * 0.75, opSoot(0.85 * soot), 1);
		for (let i = 0; i < 11; i++) {
			const a = q() * Math.PI * 2, d = r * (0.25 + q() * 0.65); const o = p.clone().addScaledVector(t1, Math.cos(a) * d).addScaledVector(t2, Math.sin(a) * d);
			comp.paint(o, n, r * (0.18 + q() * 0.22) * (1.1 - d / r * 0.6), opSoot((0.5 + q() * 0.5) * soot), 1);
		}
		if (scorch > 0) {
			comp.paint(p, n, scorch, opScorch, 1);
			for (let i = 0; i < 5; i++) { const a = q() * Math.PI * 2, d = scorch * (0.4 + q() * 0.5); comp.paint(p.clone().addScaledVector(t1, Math.cos(a) * d).addScaledVector(t2, Math.sin(a) * d), n, scorch * (0.3 + q() * 0.3), opScorch, 0.8); }
		}
		comp.statsDirty = true;
	}

	// armour piercing hole: decal, patch, weld bead and tack points live on an anchor that follows the part
	addHole(id, mesh, point, normal, { r = 0.055, site = 'garage', label = 'Hole', seed = 1 } = {}) {
		const comp = mesh.userData.comp;
		const anchor = new THREE.Group(); mesh.updateMatrixWorld(true);
		const lp = mesh.worldToLocal(point.clone()); const ln = normal.clone().transformDirection(new THREE.Matrix4().copy(mesh.matrixWorld).invert()).normalize();
		anchor.position.copy(lp).addScaledVector(ln, 0.002);
		// orient: local +z along the surface normal, +y as close to world up as the surface allows
		const up = Math.abs(ln.y) > 0.9 ? new THREE.Vector3(0, 0, 1) : UP;
		const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), ln.clone().negate(), up); anchor.quaternion.setFromRotationMatrix(m);
		mesh.add(anchor);
		const T = holeTextures();
		const decal = new THREE.Mesh(new THREE.PlaneGeometry(r * 4, r * 4), new THREE.MeshStandardMaterial({ map: T.raw, transparent: true, depthWrite: false, roughness: 0.75, metalness: 0.5, polygonOffset: true, polygonOffsetFactor: -4 }));
		decal.position.z = 0.002; decal.renderOrder = 2; anchor.add(decal);
		const h3 = holeParts(r, seed); anchor.add(h3.g); anchor.add(h3.lip);
		const outline = patchOutline(r, seed);
		const shape = new THREE.Shape(outline);
		const pg = new THREE.ExtrudeGeometry(shape, { depth: 0.011, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.002, bevelSegments: 1, curveSegments: 4 });
		const patchMat = new THREE.MeshStandardMaterial({ color: 0x909396, roughness: 0.42, metalness: 0.88 });
		const patch = new THREE.Mesh(pg, patchMat); patch.position.z = 0.0; patch.castShadow = true; patch.receiveShadow = true; patch.visible = false; anchor.add(patch);
		// weld bead around the edge, drawn as it is laid
		const curve = new THREE.CatmullRomCurve3(outline.map((v) => new THREE.Vector3(v.x * 1.01, v.y * 1.01, 0.004)), true);
		const bg = new THREE.TubeGeometry(curve, 128, 0.0058, 6, true);
		const beadMat = new THREE.MeshStandardMaterial({ color: 0x5e5d5a, roughness: 0.55, metalness: 0.8, emissive: 0xff6a10, emissiveIntensity: 0 });
		const beadG = new THREE.Group(); anchor.add(beadG);
		const bead = new THREE.Mesh(bg, beadMat); bead.geometry.setDrawRange(0, 0); beadG.add(bead);
		const tackPts = [0, 16, 32, 48].map((i) => new THREE.Vector3(outline[i].x * 1.01, outline[i].y * 1.01, 0.005));
		const tacks = tackPts.map((p) => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 10, 6), beadMat); s.position.copy(p); s.scale.z = 0.6; s.visible = false; beadG.add(s); return s; });
		const markMat = new THREE.MeshBasicMaterial({ color: 0xffa020, transparent: true, opacity: 0.85, depthTest: false });
		const markers = tackPts.map((p) => { const s = new THREE.Mesh(new THREE.RingGeometry(0.012, 0.017, 16), markMat); s.position.copy(p).setZ(0.016); s.visible = false; s.renderOrder = 8; anchor.add(s); return s; });
		const seamMark = new THREE.Mesh(new THREE.RingGeometry(0.012, 0.018, 16), markMat); seamMark.visible = false; seamMark.renderOrder = 8; anchor.add(seamMark);
		const job = { id, comp, mesh, anchor, r, site, label, seed, outline, decal, h3, patch, patchMat, bead, beadG, beadMat, curve, tackPts, tacks, markers, seamMark,
			stage: 0, prog: 0, tack: [0, 0, 0, 0], seam: 0, flush: 0, prime: 0, slot: -1, heat: 0 };
		this.jobs.push(job); this.byId[id] = job;
		// a small burn ring and soot smear around the entry
		this.addBlast(mesh, point, normal, { r: r * 3.2, scorch: r * 1.7, seed: seed + 9, soot: 0.8 });
		return job;
	}

	// ------------------------------------------------------------ ricochet gouges
	anchorAt(mesh, point, normal) {
		const anchor = new THREE.Group(); mesh.updateMatrixWorld(true);
		const lp = mesh.worldToLocal(point.clone()); const ln = normal.clone().transformDirection(new THREE.Matrix4().copy(mesh.matrixWorld).invert()).normalize();
		anchor.position.copy(lp).addScaledVector(ln, 0.002);
		const up = Math.abs(ln.y) > 0.9 ? new THREE.Vector3(0, 0, 1) : UP;
		anchor.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(), ln.clone().negate(), up));
		mesh.add(anchor); anchor.updateWorldMatrix(true, false); return anchor;
	}
	// dir: the way the round went on after it struck (world space), laid into the armour face
	addGouge(id, mesh, point, normal, { dir = [1, 0, 0], A = 0.045, B = 0.03, D = 0.022, site = 'garage', label = 'Ricochet gouge', seed = 1 } = {}) {
		const comp = mesh.userData.comp; const anchor = this.anchorAt(mesh, point, normal);
		const ld = new THREE.Vector3(...dir).applyQuaternion(anchor.getWorldQuaternion(new THREE.Quaternion()).invert());
		const sub = new THREE.Group(); sub.rotation.z = Math.atan2(ld.y, ld.x); anchor.add(sub);
		const p = gougeParts(A, B, D, seed); sub.add(p.g, p.lip, p.beadG);
		const T = gougeTextures();
		const decal = new THREE.Mesh(new THREE.PlaneGeometry(6 * A, 4 * B).translate(A, 0, 0), new THREE.MeshStandardMaterial({ map: T.raw, transparent: true, depthWrite: false, roughness: 0.55, metalness: 0.5, polygonOffset: true, polygonOffsetFactor: -4 }));
		decal.position.z = 0.002; decal.renderOrder = 2; decal.raycast = () => {}; sub.add(decal);
		// where each bead goes, for the arc while filling
		const pts = []; { const pos = p.beadM.geometry.attributes.position, idx = p.beadM.geometry.index; for (let b = 0; b < p.nBeads; b++) { const v = new THREE.Vector3(); for (let k = 0; k < p.per; k += 6) { v.x += pos.getX(idx.getX(b * p.per + k)); v.y += pos.getY(idx.getX(b * p.per + k)); } v.multiplyScalar(6 / p.per); v.z = 0.004; pts.push(v); } }
		const job = { kind: 'gouge', id, comp, mesh, anchor, sub, p, decal, pts, site, label, seed, r: p.ext, ext: p.ext, stage: 0, prog: 0, fill: 0, flush: 0, prime: 0, heat: 0 };
		this.gouges.push(job); this.gById[id] = job; this.applyG(job);
		return job;
	}
	gDone(site) { return this.gouges.filter((j) => (!site || j.site === site) && j.stage >= 4).length; }
	gCount(site) { return this.gouges.filter((j) => !site || j.site === site).length; }
	setG(job, st, quiet = false) {
		job.stage = st; job.prog = 0; this.applyG(job);
		if (!quiet) {
			this.audio.oneShot('tick', null);
			if (st < 4) this.ui.toast(`${job.label}: ${GSTEPS[st].text}`, 'info', 4200); else { this.ui.toast(`${job.label} repaired`, 'stage', 4200); this.audio.oneShot('chime', null); }
			this.onStep && this.onStep(job);
		}
	}
	applyG(job) {
		const st = job.stage, p = job.p; const T = gougeTextures();
		job.decal.visible = st <= 1; job.decal.material.map = st >= 1 ? T.prep : T.raw; job.decal.material.needsUpdate = true;
		p.g.visible = st <= 1; p.lip.visible = st === 0;
		p.bowlMat.color.set(st >= 1 ? 0xf0eee8 : 0xd2cfc8); p.bowlMat.roughness = st >= 1 ? 0.38 : 0.5;
		p.beadG.visible = st >= 1;
		p.beadM.geometry.setDrawRange(0, st === 1 ? Math.floor(job.fill * p.nBeads + 0.0001) * p.per : st >= 2 ? p.nBeads * p.per : 0);
		p.beadG.scale.z = st >= 3 ? 1 : st === 2 ? 1 - 0.8 * job.flush : 1;
		p.beadM.visible = st <= 2; p.fillM.visible = st >= 3 || (st === 2 && job.flush > 0.6);
		const prim = new THREE.Color().setRGB(...PRIMER_RGB, THREE.SRGBColorSpace); const pr = st >= 4 ? 1 : st === 3 ? job.prime : 0;
		const ground = st >= 3 || (st === 2 && job.flush > 0.5);
		p.beadMat.color.set(ground ? 0xa4a6a8 : 0x5e5d5a).lerp(prim, pr); p.beadMat.roughness = ground ? 0.35 + pr * 0.4 : 0.55; p.beadMat.metalness = 0.85 - pr * 0.75;
		p.fillMat.color.set(0xa4a6a8).lerp(prim, pr); p.fillMat.roughness = 0.35 + pr * 0.4; p.fillMat.metalness = 0.85 - pr * 0.75;
	}
	gougeFrame(id, using, eye, look, dt, reach, t) {
		if (!['grinder', 'welder', 'primer'].includes(id) || !this.gouges.length) return false;
		const far = id === 'primer' ? t.range : reach; const h = this.aimHit(eye, look, far); if (!h) return false;
		const j = this.gouges.find((g) => g.stage < 4 && h.point.distanceTo(this.center(g, this._v)) < g.ext + 0.07); if (!j) return false;
		const need = GSTEPS[j.stage].tool;
		if (need !== id) { this.prompt = `${GSTEPS[j.stage].text} (${j.label})`; return false; }
		const pct = (v) => Math.round(v * 100);
		if (j.stage === 0) {
			this.prompt = `Grind the gouge <b>${pct(j.prog)}%</b>`;
			if (using) { j.prog += dt / 3.0; if (j.prog >= 1) { this.prepEdge(j, j.ext * 1.25); this.setG(j, 1); } }
		} else if (j.stage === 1) {
			this.prompt = `Welding the gouge full <b>${pct(j.fill)}%</b>`;
			if (using) {
				const bi = Math.min(j.pts.length - 1, Math.floor(j.fill * j.p.nBeads)); const wp = j.sub.localToWorld(j.pts[bi].clone());
				this.weldFx(wp, j, dt); j.fill = Math.min(1, j.fill + dt / 7); j.heat = 1; this.applyG(j);
				if (j.fill >= 1) { this.audio.tool('welder', false); this.setG(j, 2); }
			} else this.audio.tool('welder', false);
		} else if (j.stage === 2) {
			this.prompt = `Grind the weld flush <b>${pct(j.flush)}%</b>`;
			if (using) { j.flush = Math.min(1, j.flush + dt / 4.0); this.applyG(j); if (j.flush >= 1) this.setG(j, 3); }
		} else if (j.stage === 3) {
			this.prompt = `Priming the repair <b>${pct(j.prime)}%</b>`;
			if (using) { j.prime = Math.min(1, j.prime + dt / 2.6); this.applyG(j); if (j.prime >= 1) { this.primeAround(j, j.ext * 1.35); this.setG(j, 4); } }
		}
		return true;
	}

	center(job, out = new THREE.Vector3()) { job.anchor.updateWorldMatrix(true, false); return job.anchor.getWorldPosition(out); }
	normal(job, out = new THREE.Vector3()) { return out.copy(Z).applyQuaternion(job.anchor.getWorldQuaternion(new THREE.Quaternion())); }
	local(job, v, out = new THREE.Vector3()) { return job.anchor.localToWorld(out.copy(v)); }
	open() { return this.jobs.filter((j) => j.stage < 10); }
	done(site) { return this.jobs.filter((j) => (!site || j.site === site) && j.stage >= 10).length; }
	count(site) { return this.jobs.filter((j) => !site || j.site === site).length; }

	// ------------------------------------------------------------ stage changes and their visuals
	setStage(job, st, quiet = false) {
		job.stage = st; job.prog = 0;
		this.applyVisuals(job);
		if (!quiet) {
			this.audio.oneShot('tick', null);
			if (st < 10) this.ui.toast(`${job.label}: ${STEPS[st].text}`, 'info', 4200); else { this.ui.toast(`${job.label} repaired`, 'stage', 4200); this.audio.oneShot('chime', null); }
			this.onStep && this.onStep(job);
		}
	}
	applyVisuals(job) {
		const st = job.stage; const T = holeTextures();
		job.decal.visible = st < 6; job.decal.material.map = st >= 1 ? T.prep : T.raw; job.decal.material.needsUpdate = true;
		job.patch.visible = st >= 6; job.h3.g.visible = st < 6; job.h3.lip.visible = st < 1;
		job.tacks.forEach((s, i) => (s.visible = st >= 6 && (st > 6 || job.tack[i] >= 1)));
		job.markers.forEach((s, i) => (s.visible = st === 6 && job.tack[i] < 1));
		job.seamMark.visible = st === 7;
		const segs = 128 * 6 * 6;
		job.bead.geometry.setDrawRange(0, st >= 8 ? segs : st === 7 ? Math.floor(job.seam * 128) * 36 : 0);
		job.beadG.scale.z = st >= 9 ? 0.28 : st === 8 ? 1 - 0.72 * job.flush : 1;
		const bare = new THREE.Color(0x9a9da0), prim = new THREE.Color().setRGB(...PRIMER_RGB, THREE.SRGBColorSpace);
		const ground = st >= 9; const pr = st >= 10 ? 1 : st === 9 ? job.prime : 0;
		job.patchMat.color.copy(bare).lerp(prim, pr); job.patchMat.roughness = 0.4 + pr * 0.35; job.patchMat.metalness = 0.88 - pr * 0.8;
		job.beadMat.color.set(ground ? 0xa4a6a8 : 0x5e5d5a).lerp(prim, pr); job.beadMat.roughness = ground ? 0.35 + pr * 0.4 : 0.55; job.beadMat.metalness = 0.85 - pr * 0.75;
		// table marks for this job
		this.tableVisuals(job.site);
	}
	tableVisuals(site) {
		const g = this.tableMarks[site]; if (!g) return;
		for (const c of [...g.children]) { g.remove(c); c.geometry.dispose(); }
		const tb = this.tables[site];
		for (const job of this.jobs) {
			if (job.site !== site || job.slot < 0) continue;
			const [sx, sz] = SLOTS[job.slot % 4]; const y = 0.0012;
			const pts = job.outline.map((v) => new THREE.Vector3(sx + v.x, y, sz - v.y));
			if (job.stage === 3) {
				g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 96, 0.0016, 4, true), this.lineMat));
				if (job.prog > 0) { const kg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 96, 0.0032, 4, true); kg.setDrawRange(0, Math.floor(job.prog * 96) * 24); const km = new THREE.Mesh(kg, this.kerfMat); km.position.y = 0.0004; g.add(km); job._kerf = km; }
			}
			if (job.stage >= 4) { const sg = new THREE.ShapeGeometry(new THREE.Shape(job.outline.map((v) => new THREE.Vector2(sx + v.x, -(sz - v.y))))); sg.rotateX(-Math.PI / 2); const cm = new THREE.Mesh(sg, this.cutMat); cm.position.y = 0.0006; g.add(cm); }
		}
		void tb;
	}
	// patch geometry for the item in hand and on the table (lying flat)
	patchItemGeometry(job) {
		const g = new THREE.ExtrudeGeometry(new THREE.Shape(job.outline), { depth: 0.011, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.002, bevelSegments: 1, curveSegments: 4 });
		g.rotateX(-Math.PI / 2); return g;
	}
	setPatchItem(job) {
		const geo = this.patchItemGeometry(job);
		for (const o of [this.tools.props.patch.obj, this.tools.views.patch]) o.traverse((m) => { if (m.name === 'patchMesh') { m.geometry = geo; } });
		this.patchJob = job;
	}

	// ------------------------------------------------------------ per frame, with the tool in hand
	aimHit(eye, look, far) { return this.tools.hit(eye, look, far); }
	// is the crosshair on this job's hole? returns the hit point distance to the centre or -1
	onHole(job, eye, look, far, extra = 0) {
		const h = this.aimHit(eye, look, far); if (!h) return -1;
		const c = this.center(job, this._v); const d = h.point.distanceTo(c);
		return d < job.r + 0.09 + extra ? d : -1;
	}
	nearestJob(eye, look, far, stage, extra = 0) {
		for (const j of this.jobs) if ((Array.isArray(stage) ? stage.includes(j.stage) : j.stage === stage) && this.onHole(j, eye, look, far, extra) >= 0) return j;
		return null;
	}
	tableHit(eye, look) {
		const site = this.tools.site; const tb = this.tables[site]; if (!tb) return null;
		this.ray.set(eye, look); this.ray.far = 2.2; const h = this.ray.intersectObject(tb.plate, false)[0];
		if (!h) return null; const b = this.aimHit(eye, look, h.distance - 0.02); if (b && b.object !== tb.plate) return null;
		return { h, site, tb };
	}
	slotPoint(job, u, out = new THREE.Vector3()) {
		const tb = this.tables[job.site]; const [sx, sz] = SLOTS[job.slot % 4]; const o = job.outline; const n = o.length;
		const f = (u % 1) * n; const i = Math.floor(f), t = f - i; const a = o[i], b = o[(i + 1) % n];
		const lx = sx + a.x + (b.x - a.x) * t, lz = sz - (a.y + (b.y - a.y) * t);
		const c = Math.cos(tb.rotY), s = Math.sin(tb.rotY);
		return out.set(tb.center.x + lx * c + lz * s, tb.top + 0.001, tb.center.z - lx * s + lz * c);
	}
	seamPoint(job, u, out = new THREE.Vector3()) { return this.local(job, job.curve.getPointAt(u % 1, out), out); }

	frame(t, using, eye, look, dt, time) {
		this.prompt = '';
		const id = t.id; let handled = false;
		if (!['grinder', 'template', 'plasma', 'welder', 'patch', 'primer'].includes(id)) return false;
		const reach = t.reach || t.range || 1.6;
		const P = this.particles;
		if (this.gougeFrame(id, using, eye, look, dt, reach, t)) return true;
		// --- grinder: hole edge, then weld beads
		if (id === 'grinder') {
			let j = this.nearestJob(eye, look, reach, 0);
			if (j) {
				this.prompt = `Grind the hole edge <b>${Math.round(j.prog * 100)}%</b>`;
				if (using) { j.prog += dt / 3.0; if (j.prog >= 1) { this.prepEdge(j); this.setStage(j, 1); } }
				handled = true;
			} else if ((j = this.nearestJob(eye, look, reach, 8, 0.06))) {
				this.prompt = `Grind the weld bead flush <b>${Math.round(j.flush * 100)}%</b>`;
				if (using) { j.flush = Math.min(1, j.flush + dt / 4.0); this.applyVisuals(j); if (j.flush >= 1) this.setStage(j, 9); }
				handled = true;
			}
		}
		// --- template: trace the hole, then mark the plate
		else if (id === 'template') {
			const j = this.nearestJob(eye, look, reach, 1);
			const th = this.tableHit(eye, look);
			if (j) {
				this.prompt = `Tracing the hole with the template <b>${Math.round(j.prog * 100)}%</b>`;
				if (using) { j.prog += dt / 1.5; this.audio.tool('cloth', true, this.center(j), 0.01, true); if (j.prog >= 1) { this.templateJob = j; this.setStage(j, 2); } }
				handled = true;
			} else if (th) {
				const tj = this.templateJob && this.templateJob.stage === 2 && this.templateJob.site === th.site ? this.templateJob : this.jobs.find((x) => x.stage === 2 && x.site === th.site);
				if (tj) {
					this.prompt = `Scribing the outline onto the plate <b>${Math.round(tj.prog * 100)}%</b>`;
					if (using) {
						tj.prog += dt / 1.6; this.audio.tool('cloth', true, th.h.point, 0.01, true);
						if (tj.prog >= 1) { if (tj.slot < 0) { tj.slot = th.tb.used++ % 4; } this.setStage(tj, 3); }
					}
				} else this.prompt = 'Trace a prepared hole first (template on the hole)';
				handled = true;
			} else if (this.jobs.some((x) => x.stage === 2 && x.site === this.tools.site)) this.prompt = 'Take the template to the cutting table and aim at the stock plate';
		}
		// --- plasma torch: follow the marked line
		else if (id === 'plasma') {
			const th = this.tableHit(eye, look);
			const j = th && this.jobs.find((x) => x.stage === 3 && x.site === th.site);
			if (j) {
				const target = this.slotPoint(j, j.prog);
				const d = th.h.point.distanceTo(target);
				const near = d < 0.045;
				this.prompt = near ? `Cutting <b>${Math.round(j.prog * 100)}%</b>: follow the line` : 'Put the torch on the line where the cut ends (orange spark)';
				if (using) {
					this.audio.tool('plasma', true, target, near ? 0.05 : 0);
					if (near) {
						j.prog = Math.min(1, j.prog + dt * 0.1);
						for (let i = 0; i < 4; i++) P.spawn('sparkG', target.x, target.y - 0.02, target.z, (Math.random() - 0.5) * 1.5, -2 - Math.random() * 3, (Math.random() - 0.5) * 1.5, 0.4 + Math.random() * 0.4, 1);
						P.spawn('arc', target.x, target.y + 0.005, target.z, 0, 0, 0, 0.05, 1);
						if (Math.random() < 0.3) P.spawn('smoke', target.x, target.y + 0.02, target.z, 0, 0.3, 0, 1.6, 0.6);
						if (Math.random() < 0.2) this.tableVisuals(j.site);
						if (j.prog >= 1) { this.audio.tool('plasma', false); this.cutFree(j); }
					}
				} else this.audio.tool('plasma', false);
				if (!near || !using) { const tp = this.slotPoint(j, j.prog); if (Math.random() < 0.5) P.spawn('sparkG', tp.x, tp.y + 0.004, tp.z, 0, 0.15, 0, 0.12, 0.8); }
				handled = true;
			} else { this.audio.tool('plasma', false); if (this.jobs.some((x) => x.stage === 3 && x.site === this.tools.site)) this.prompt = 'Aim the torch at the marked line on the stock plate'; }
		}
		// --- patch: fit it over a prepared hole
		else if (id === 'patch') {
			const pj = this.patchJob || this.jobs.find((x) => x.stage === 5);
			if (pj) {
				const ok = this.onHole(pj, eye, look, reach, 0.05) >= 0;
				const other = !ok && this.nearestJob(eye, look, reach, [0, 1, 2, 3, 4, 5], 0.05);
				this.prompt = ok ? `Fitting the patch <b>${Math.round(pj.prog * 100)}%</b>` : other ? 'This patch was cut for another hole' : `Fit the patch over: ${pj.label}`;
				if (ok && using) { pj.prog += dt / 0.9; if (pj.prog >= 1) { this.tools.consume('patch'); this.audio.oneShot('clunk', this.center(pj), 'metal', 0.5); this.patchJob = null; this.setStage(pj, 6); } }
				handled = true;
			}
		}
		// --- welder: tacks, then the seam
		else if (id === 'welder') {
			let j = this.nearestJob(eye, look, reach, 6, 0.06);
			if (j) {
				const h = this.aimHit(eye, look, reach); let best = -1, bd = 1e9;
				for (let i = 0; i < 4; i++) { if (j.tack[i] >= 1) continue; const d = h ? h.point.distanceTo(this.local(j, j.tackPts[i], this._v)) : 1e9; if (d < bd) { bd = d; best = i; } }
				const left = j.tack.filter((x) => x < 1).length;
				if (best >= 0 && bd < 0.035) {
					this.prompt = `Tack weld ${5 - left} of 4 <b>${Math.round(j.tack[best] * 100)}%</b>`;
					if (using) {
						const p = this.local(j, j.tackPts[best], new THREE.Vector3()); this.weldFx(p, j, dt);
						j.tack[best] += dt / 0.7; if (j.tack[best] >= 1) { j.tack[best] = 1; this.audio.oneShot('tack', p, 'metal'); j.heat = 1; this.applyVisuals(j); if (j.tack.every((x) => x >= 1)) this.setStage(j, 7); }
					} else this.audio.tool('welder', false);
				} else { this.prompt = `Aim at a tack mark (${4 - left} of 4 done)`; this.audio.tool('welder', false); }
				handled = true;
			} else if ((j = this.nearestJob(eye, look, reach, 7, 0.06))) {
				const h = this.aimHit(eye, look, reach); const target = this.seamPoint(j, j.seam, new THREE.Vector3());
				const near = h && h.point.distanceTo(target) < 0.04;
				j.seamMark.position.copy(j.curve.getPointAt(j.seam % 1, this._v)).setZ(0.016);
				this.prompt = near ? `Welding the seam <b>${Math.round(j.seam * 100)}%</b>: follow the edge` : 'Start the arc where the bead ends (orange ring)';
				if (using && near) {
					this.weldFx(target, j, dt); j.seam = Math.min(1, j.seam + dt * 0.075); j.heat = 1; this.applyVisuals(j);
					if (j.seam >= 1) { this.audio.tool('welder', false); this.setStage(j, 8); }
				} else this.audio.tool('welder', false);
				handled = true;
			} else this.audio.tool('welder', false);
		}
		// --- primer: cover the patch and the ground steel round it
		else if (id === 'primer') {
			const j = this.nearestJob(eye, look, t.range, 9, 0.12);
			if (j) {
				this.prompt = `Priming the repair <b>${Math.round(j.prime * 100)}%</b>`;
				if (using) { j.prime = Math.min(1, j.prime + dt / 2.6); this.applyVisuals(j); if (j.prime >= 1) { this.primeAround(j); this.setStage(j, 10); } }
				handled = true;
			}
		}
		if (!handled && !this.prompt) { const j = this.open().find((x) => STEPS[x.stage].tool === id && x.site === this.tools.site && this.onHole(x, eye, look, 4, 0.45) >= 0); if (j) this.prompt = `${STEPS[j.stage].text} (${j.label})`; }
		void time;
		return handled;
	}

	weldFx(p, job, dt) {
		const P = this.particles; const n = this.normal(job, new THREE.Vector3());
		this.audio.tool('welder', true, p, 0.05);
		P.spawn('arc', p.x + n.x * 0.01, p.y + n.y * 0.01, p.z + n.z * 0.01, 0, 0, 0, 0.04, 1.4);
		for (let i = 0; i < 3; i++) { const v = n.clone().multiplyScalar(1 + Math.random() * 2).add(new THREE.Vector3((Math.random() - 0.5) * 3, Math.random() * 1.5, (Math.random() - 0.5) * 3)); P.spawn('sparkG', p.x, p.y, p.z, v.x, v.y, v.z, 0.3 + Math.random() * 0.5, 0.9); }
		if (Math.random() < dt * 14) P.spawn('smoke', p.x + n.x * 0.05, p.y + 0.05, p.z + n.z * 0.05, n.x * 0.2, 0.4, n.z * 0.2, 2.2, 0.8);
	}
	// grinding the edge: a ring of bright steel round the hole, burnt paint and soot gone
	prepEdge(job, rad = job.r + 0.095) {
		const c = this.center(job); const n = this.normal(job); const { p, n: rn } = job.comp.toRest(job.mesh, c, n);
		job.comp.paint(p, rn, rad, (cc, k, s) => { if (s < 0.05) return; const E = cc.E; E[k + 3] = Math.max(E[k + 3], Math.min(255, s * 400)); E[k] = Math.max(0, E[k] - s * 400); E[k + 1] = Math.max(0, E[k + 1] - s * 400); cc.B[k] = 0; cc.A[k] = 0; cc.A[k + 1] = 0; const a = cc.D[k + 3]; if (a) { const f = Math.max(0, 1 - s * 2); for (let i = 0; i < 4; i++) cc.D[k + i] = Math.round(cc.D[k + i] * f); cc.dirtyD = true; } }, 1);
	}
	primeAround(job, rad = job.r + 0.11) {
		const c = this.center(job); const n = this.normal(job); const { p, n: rn } = job.comp.toRest(job.mesh, c, n);
		job.comp.paint(p, rn, rad, (cc, k, s) => { if (cc.E[k + 3] < 8) return; const D = cc.D; const a = Math.max(D[k + 3] / 255, Math.min(1, s * 3)); D[k] = Math.round(PRIMER_RGB[0] * a * 255); D[k + 1] = Math.round(PRIMER_RGB[1] * a * 255); D[k + 2] = Math.round(PRIMER_RGB[2] * a * 255); D[k + 3] = Math.round(a * 255); cc.dirtyD = true; }, 1);
	}
	cutFree(job) {
		const tb = this.tables[job.site]; const [sx, sz] = SLOTS[job.slot % 4];
		const c = Math.cos(tb.rotY), s = Math.sin(tb.rotY);
		const pos = new THREE.Vector3(tb.center.x + sx * c + sz * s, tb.top + 0.003, tb.center.z - sx * s + sz * c);
		this.setPatchItem(job);
		this.tools.place('patch', pos, tb.rotY);
		this.audio.oneShot('clunk', pos, 'metal', 0.4);
		this.setStage(job, 4);
	}

	update(dt) {
		for (const g of this.gouges) if (g.heat > 0) { g.heat = Math.max(0, g.heat - dt * 0.35); g.p.beadMat.emissiveIntensity = g.stage <= 2 ? g.heat * g.heat * 2.2 : 0; }
		// the patch item picked up: next step
		for (const j of this.jobs) {
			if (j.stage === 4 && this.tools.owned.has('patch') && this.patchJob === j) this.setStage(j, 5);
			if (j.heat > 0) { j.heat = Math.max(0, j.heat - dt * 0.35); j.beadMat.emissiveIntensity = j.stage <= 8 ? j.heat * j.heat * 2.2 : 0; }
			if (j.stage === 6) for (const m of j.markers) if (m.visible) m.material.opacity = 0.55 + 0.4 * Math.sin(performance.now() * 0.008);
		}
	}

	serialize() { return { gouges: this.gouges.map((g) => ({ id: g.id, stage: g.stage, prog: g.prog, fill: g.fill, flush: g.flush, prime: g.prime })), jobs: this.jobs.map((j) => ({ id: j.id, stage: j.stage, prog: j.prog, tack: j.tack, seam: j.seam, flush: j.flush, prime: j.prime, slot: j.slot })), patch: this.patchJob ? this.patchJob.id : null, tmpl: this.templateJob ? this.templateJob.id : null, used: Object.fromEntries(Object.entries(this.tables).map(([k, v]) => [k, v.used])) }; }
	load(d) {
		if (!d) return;
		for (const s of d.gouges || []) { const g = this.gById[s.id]; if (!g) continue; Object.assign(g, { stage: s.stage, prog: s.prog || 0, fill: s.fill || 0, flush: s.flush || 0, prime: s.prime || 0 }); this.applyG(g); }
		for (const s of d.jobs || []) { const j = this.byId[s.id]; if (!j) continue; Object.assign(j, { stage: s.stage, prog: s.prog || 0, tack: s.tack || [0, 0, 0, 0], seam: s.seam || 0, flush: s.flush || 0, prime: s.prime || 0, slot: s.slot ?? -1 }); this.applyVisuals(j); }
		for (const [k, v] of Object.entries(d.used || {})) if (this.tables[k]) this.tables[k].used = v;
		if (d.patch && this.byId[d.patch]) this.setPatchItem(this.byId[d.patch]);
		if (d.tmpl && this.byId[d.tmpl]) this.templateJob = this.byId[d.tmpl];
	}
}
