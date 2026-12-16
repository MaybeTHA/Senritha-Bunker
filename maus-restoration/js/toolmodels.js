// Detailed tool models: real proportions and parts (moulded grips, couplings, nozzles, bristle tufts,
// knurling, labels), built from lathes, extruded side profiles and merged tufts. Every model points
// along -Z with the hand at the origin; the anchors (nozzle, head, hoseAt) match the gameplay code.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { merge, cyl, boxMM, tube } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- textures (canvas, cached)
const TEX = {};
function canvasTex(key, w, h, draw, { srgb = true, rep = null } = {}) {
	if (TEX[key]) return TEX[key];
	const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
	const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
	if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
	return (TEX[key] = t);
}
const rnd = (() => { let s = 12345; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
// diamond knurl (bump)
const knurl = (rx = 6, ry = 2) => canvasTex('knurl' + rx + ry, 128, 128, (x, w, h) => {
	x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); x.strokeStyle = '#202020'; x.lineWidth = 3;
	for (let i = -h; i < w + h; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.stroke(); x.beginPath(); x.moveTo(i, h); x.lineTo(i + h, 0); x.stroke(); }
}, { srgb: false, rep: [rx, ry] });
// moulded grip ribs (bump)
const ribs = (n = 10) => canvasTex('ribs' + n, 64, 256, (x, w, h) => {
	const g = x.createLinearGradient(0, 0, 0, h / n); g.addColorStop(0, '#303030'); g.addColorStop(0.5, '#d0d0d0'); g.addColorStop(1, '#303030');
	for (let i = 0; i < n; i++) { x.save(); x.translate(0, i * h / n); x.fillStyle = g; x.fillRect(0, 0, w, h / n); x.restore(); }
}, { srgb: false });
// fine rubber / plastic texture (bump)
const grain = () => canvasTex('grain', 128, 128, (x, w, h) => {
	const d = x.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = 110 + rnd() * 40; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; } x.putImageData(d, 0, 0);
}, { srgb: false, rep: [4, 4] });
// woven microfibre (bump)
const weave = () => canvasTex('weave', 128, 128, (x, w, h) => {
	x.fillStyle = '#7a7a7a'; x.fillRect(0, 0, w, h);
	for (let i = 0; i < 2600; i++) { const v = 60 + rnd() * 140; x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.arc(rnd() * w, rnd() * h, 1 + rnd() * 2.2, 0, 7); x.fill(); }
}, { srgb: false, rep: [6, 6] });
// beech wood grain
const wood = () => canvasTex('wood', 256, 64, (x, w, h) => {
	x.fillStyle = '#b8875a'; x.fillRect(0, 0, w, h);
	for (let i = 0; i < 70; i++) { const y = rnd() * h; x.strokeStyle = `rgba(${90 + rnd() * 40},${55 + rnd() * 25},${30},${0.15 + rnd() * 0.25})`; x.lineWidth = 0.6 + rnd() * 1.8; x.beginPath(); x.moveTo(0, y); for (let k = 0; k <= 8; k++) x.lineTo(k * w / 8, y + Math.sin(k * 0.9 + i) * 2.5 * rnd()); x.stroke(); }
	for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(70,40,20,0.25)'; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 2 + rnd() * 5, 1, 0, 0, 7); x.fill(); }
}, { rep: [1, 1] });
// flap disc face: overlapping abrasive flaps
const flaps = () => canvasTex('flaps', 256, 256, (x, w, h) => {
	x.fillStyle = '#2a2622'; x.fillRect(0, 0, w, h); const cx = w / 2, cy = h / 2;
	for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; x.save(); x.translate(cx, cy); x.rotate(a);
		const g = x.createLinearGradient(0, 0, 0, 22); g.addColorStop(0, '#5f4632'); g.addColorStop(1, '#3a2c20'); x.fillStyle = g;
		x.beginPath(); x.moveTo(44, -2); x.lineTo(128, -12); x.lineTo(128, 16); x.lineTo(44, 10); x.closePath(); x.fill();
		x.fillStyle = 'rgba(255,255,255,0.06)'; for (let k = 0; k < 40; k++) x.fillRect(44 + rnd() * 84, -10 + rnd() * 24, 1, 1); x.restore(); }
	x.fillStyle = '#1a1a1a'; x.beginPath(); x.arc(cx, cy, 44, 0, 7); x.fill(); x.fillStyle = '#c9c1a8'; x.font = 'bold 13px Arial'; x.textAlign = 'center'; x.fillText('Z 60', cx, cy - 26); x.fillText('125', cx, cy + 34);
});
// printed label strip
function label(key, { w = 512, h = 128, bg = '#f0eee8', fg = '#141414', band = null, lines = [], small = '' }) {
	return canvasTex(key, w, h, (x) => {
		x.fillStyle = bg; x.fillRect(0, 0, w, h);
		if (band) { x.fillStyle = band; x.fillRect(0, h * 0.68, w, h * 0.12); x.fillRect(0, h * 0.06, w, h * 0.06); }
		x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
		lines.forEach((l, i) => { x.font = `${l.b ? 800 : 600} ${l.s}px "Barlow Condensed", "Arial Narrow", Arial, sans-serif`; x.fillText(l.t, w * (l.x ?? 0.5), h * l.y, w * 0.9); });
		if (small) { x.font = '500 13px Arial'; x.globalAlpha = 0.75; x.fillText(small, w / 2, h * 0.9, w * 0.95); x.globalAlpha = 1; }
	});
}

// ---------------------------------------------------------------- materials
const STD = (o) => new THREE.MeshStandardMaterial(o);
const MATS = {};
function mats() {
	if (MATS.ready) return MATS;
	Object.assign(MATS, {
		ready: true,
		blackPlastic: STD({ color: 0x18191a, roughness: 0.5, metalness: 0.05, bumpMap: grain(), bumpScale: 0.25 }),
		rubber: STD({ color: 0x141414, roughness: 0.88, metalness: 0, bumpMap: grain(), bumpScale: 0.6 }),
		gripRubber: STD({ color: 0x1b1c1d, roughness: 0.82, metalness: 0, bumpMap: ribs(14), bumpScale: 1.2 }),
		yellowPlastic: STD({ color: 0xf0b51c, roughness: 0.42, metalness: 0.02 }),
		redPlastic: STD({ color: 0xb3221a, roughness: 0.4, metalness: 0.02 }),
		greenPlastic: STD({ color: 0x2f7a3a, roughness: 0.42, metalness: 0.02 }),
		bluePlastic: STD({ color: 0x1e5ea6, roughness: 0.38, metalness: 0.05 }),
		greyPlastic: STD({ color: 0x8c9092, roughness: 0.5, metalness: 0.05 }),
		orangePlastic: STD({ color: 0xe07018, roughness: 0.45, metalness: 0.02 }),
		whitePlastic: STD({ color: 0xeceae4, roughness: 0.4, metalness: 0 }),
		stainless: STD({ color: 0xc7cbce, roughness: 0.22, metalness: 1 }),
		chrome: STD({ color: 0xf0f2f4, roughness: 0.06, metalness: 1 }),
		zinc: STD({ color: 0xa9adb0, roughness: 0.38, metalness: 0.9 }),
		alu: STD({ color: 0xb9bdc0, roughness: 0.32, metalness: 0.95 }),
		castAlu: STD({ color: 0x9fa3a6, roughness: 0.55, metalness: 0.8, bumpMap: grain(), bumpScale: 0.4 }),
		brass: STD({ color: 0xc49a44, roughness: 0.28, metalness: 1 }),
		copper: STD({ color: 0xc0703f, roughness: 0.3, metalness: 1 }),
		blackAnod: STD({ color: 0x202224, roughness: 0.34, metalness: 0.65 }),
		knurlAnod: STD({ color: 0x232527, roughness: 0.42, metalness: 0.6, bumpMap: knurl(10, 3), bumpScale: 2.2 }),
		knurlSteel: STD({ color: 0xb4b8bb, roughness: 0.3, metalness: 1, bumpMap: knurl(8, 2), bumpScale: 2 }),
		beech: STD({ map: wood(), roughness: 0.62, metalness: 0 }),
		tampico: STD({ color: 0xb89a6a, roughness: 0.9, metalness: 0 }),
		wire: STD({ color: 0xbfc2c4, roughness: 0.35, metalness: 1 }),
		ceramic: STD({ color: 0xe6dccb, roughness: 0.55, metalness: 0 }),
		glassClear: new THREE.MeshPhysicalMaterial({ color: 0xf4fbf6, roughness: 0.08, metalness: 0, transmission: 0, transparent: true, opacity: 0.32, depthWrite: false }),
		reflector: STD({ color: 0xffffff, roughness: 0.04, metalness: 1 }),
		cable: STD({ color: 0x111111, roughness: 0.62, metalness: 0 }),
		foam: STD({ color: 0xf2b23a, roughness: 0.95, metalness: 0, bumpMap: grain(), bumpScale: 1.4 }),
		cardboard: STD({ color: 0xc8a676, roughness: 0.92, metalness: 0 }),
	});
	return MATS;
}

const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; return o; };
// LatheGeometry faces point outward only when the profile runs counter clockwise in the (r, axis) plane;
// close the profile through the axis and flip it if its signed area is negative.
function orient(points) {
	const q = [...points, [0, points[points.length - 1][1]], [0, points[0][1]]]; let a = 0;
	for (let i = 0; i < q.length; i++) { const [r0, y0] = q[i], [r1, y1] = q[(i + 1) % q.length]; a += r0 * y1 - r1 * y0; }
	return a < 0 ? points.slice().reverse() : points;
}
// lathe along Z: points are [r, z]
function latheZ(points, segs = 24) {
	const g = new THREE.LatheGeometry(orient(points.map(([r, z]) => [r, -z])).map(([r, z]) => new THREE.Vector2(Math.max(r, 0.00001), z)), segs);
	g.rotateX(-Math.PI / 2); return g;
}
// lathe along Y: points are [r, y]
function latheY(points, segs = 24) { return new THREE.LatheGeometry(orient(points).map(([r, y]) => new THREE.Vector2(Math.max(r, 0.00001), y)), segs); }
// side profile in the (z, y) plane extruded across x, centred, with rounded edges; smooth = spline the outline
function sideProfile(pts, width, { bevel = 0.004, smooth = true, holes = [], div = 48 } = {}) {
	const toV2 = (p) => new THREE.Vector2(-p[0], p[1]);
	let outline = pts.map(toV2);
	if (smooth) { const c = new THREE.CatmullRomCurve3(pts.map((p) => V(-p[0], p[1], 0)), true, 'centripetal'); outline = c.getPoints(div).map((v) => new THREE.Vector2(v.x, v.y)); outline.pop(); }
	const s = new THREE.Shape(outline);
	for (const h of holes) { const p = new THREE.Path(); p.absellipse(-h[0], h[1], h[2], h[2], 0, Math.PI * 2, false); s.holes.push(p); }
	const d = Math.max(0.0005, width - 2 * bevel);
	const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.9, bevelSegments: 5, curveSegments: 10 });
	g.translate(0, 0, -d / 2); g.rotateY(Math.PI / 2); g.computeVertexNormals();
	return g;
}
// orient a Y-axis geometry along a direction and move it
function along(g, dir, at) { const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()); g.applyQuaternion(q); g.translate(at.x, at.y, at.z); return g; }
const rbox = (w, h, d, r = 0.004, s = 3) => new RoundedBoxGeometry(w, h, d, s, r);
// a field of bristle tufts on a rectangle (x by z), hanging down from y0 by len
function tufts(nx, nz, w, d, y0, len, r, jitter = 0.12) {
	const list = [];
	for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
		const x = (nx === 1 ? 0 : -w / 2 + w * i / (nx - 1)) + (k % 2 ? w / (nx - 1) / 2 : 0) * (nx > 1 ? 1 : 0);
		if (Math.abs(x) > w / 2 + 1e-6) continue;
		const z = nz === 1 ? 0 : -d / 2 + d * k / (nz - 1);
		const L = len * (1 - jitter / 2 + rnd() * jitter);
		const g = new THREE.CylinderGeometry(r * 1.25, r, L, 7, 1, false); g.translate(x, y0 - L / 2, z);
		list.push(g);
	}
	return merge(list);
}

// ---------------------------------------------------------------- the models
export function buildToolModel(id, { lens } = {}) {
	const M = mats();
	const g = new THREE.Group();
	const add = (geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };

	if (id === 'washer') {
		// high pressure trigger gun with insulated lance and quick-change nozzle
		add(sideProfile([[-0.078, 0.024], [0.02, 0.03], [0.098, 0.026], [0.112, 0.0], [0.1, -0.04], [0.112, -0.17], [0.1, -0.192], [0.062, -0.19], [0.05, -0.07], [0.02, -0.045], [-0.05, -0.034], [-0.078, -0.012]], 0.04, { bevel: 0.007 }), M.blackPlastic);
		add(sideProfile([[0.048, -0.075], [0.112, -0.082], [0.118, -0.17], [0.1, -0.186], [0.064, -0.184]], 0.043, { bevel: 0.006 }), M.gripRubber);
		add(sideProfile([[0.03, -0.044], [0.04, -0.06], [0.036, -0.12], [0.024, -0.13], [0.016, -0.1], [0.02, -0.05]], 0.016, { bevel: 0.003 }), M.yellowPlastic);
		add(tube([[0.052, -0.13], [0.0, -0.135], [-0.035, -0.12], [-0.045, -0.05]], 0.0055, 8, 24), M.blackPlastic);
		add(sideProfile([[0.06, 0.03], [0.09, 0.03], [0.095, 0.042], [0.066, 0.042]], 0.012, { bevel: 0.002, smooth: false }), M.yellowPlastic);
		for (const s of [-1, 1]) { const p = add(new THREE.PlaneGeometry(0.07, 0.022), STD({ map: label('wlab', { w: 256, h: 80, bg: '#141414', fg: '#f0b51c', lines: [{ t: 'AQUAPRO 250 bar', s: 36, y: 0.5, b: true }] }), roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }), s * 0.0202, 0.002, 0.03, 0, s * Math.PI / 2); p.castShadow = false; }
		// swivel inlet with hex nut
		add(cyl(0.012, 0.012, 0.012, 6), M.zinc, 0, -0.198, 0.08);
		add(cyl(0.0085, 0.0085, 0.03, 16), M.stainless, 0, -0.218, 0.08);
		add(cyl(0.011, 0.011, 0.01, 18), M.brass, 0, -0.236, 0.08);
		// front coupler, lance, insulating sleeve
		add(latheZ([[0, -0.07], [0.0125, -0.07], [0.0125, -0.1], [0.01, -0.104], [0.007, -0.104]]), M.stainless);
		add(cyl(0.0065, 0.0065, 0.83, 16, 'z'), M.stainless, 0, 0, -0.515);
		add(latheZ([[0.0068, -0.115], [0.015, -0.12], [0.017, -0.135], [0.016, -0.15], [0.017, -0.165], [0.016, -0.18], [0.017, -0.195], [0.016, -0.21], [0.017, -0.225], [0.016, -0.24], [0.017, -0.255], [0.015, -0.29], [0.0068, -0.296]], 24), M.rubber);
		add(latheZ([[0.0068, -0.905], [0.01, -0.905], [0.0115, -0.915], [0.0115, -0.93]], 6), M.brass);
		add(latheZ([[0, -0.97], [0.005, -0.97], [0.009, -0.962], [0.0095, -0.94], [0.0115, -0.93]], 20), M.redPlastic);
		g.userData.nozzle = V(0, 0, -0.97); g.userData.hoseAt = V(0, -0.24, 0.08);
	} else if (id === 'hose') {
		// garden spray pistol: metal body with rubber overmould, pattern dial, lever trigger and click-on connector
		add(sideProfile([[-0.15, 0.02], [0.03, 0.024], [0.07, 0.012], [0.085, -0.02], [0.088, -0.13], [0.07, -0.15], [0.042, -0.146], [0.036, -0.03], [-0.02, -0.018], [-0.15, -0.018]], 0.036, { bevel: 0.008 }), M.greenPlastic);
		add(sideProfile([[0.05, -0.04], [0.09, -0.04], [0.093, -0.13], [0.074, -0.148], [0.046, -0.144]], 0.04, { bevel: 0.007 }), M.gripRubber);
		add(sideProfile([[0.03, -0.026], [0.038, -0.034], [0.036, -0.12], [0.03, -0.136], [0.018, -0.132], [0.02, -0.06], [0.02, -0.03]], 0.018, { bevel: 0.004 }), M.blackPlastic);
		add(cyl(0.004, 0.004, 0.024, 10, 'x'), M.stainless, 0, -0.03, 0.028);
		add(latheZ([[0.0, -0.15], [0.019, -0.15], [0.03, -0.154], [0.031, -0.158], [0.031, -0.178], [0.026, -0.186], [0.0, -0.186]], 36), STD({ color: 0x1d1e1f, roughness: 0.6, bumpMap: ribs(36), bumpScale: 1.5 }));
		for (const [i, c] of [0xf2f2f2, 0xf0b51c, 0xd93a2a, 0x3c7fd6].entries()) { const a = -Math.PI / 2 + (i - 1.5) * 0.5; add(cyl(0.0035, 0.0035, 0.002, 12, 'z'), STD({ color: c, roughness: 0.5 }), Math.cos(a) * 0.022, Math.sin(a) * 0.022 + 0.0, -0.1865); }
		add(latheZ([[0.0, -0.22], [0.006, -0.22], [0.01, -0.21], [0.013, -0.185]], 20), M.brass);
		add(cyl(0.014, 0.014, 0.03, 20), M.greyPlastic, 0, -0.16, 0.058);
		add(cyl(0.017, 0.017, 0.014, 20), M.orangePlastic, 0, -0.18, 0.058);
		g.userData.nozzle = V(0, 0, -0.22); g.userData.hoseAt = V(0, -0.19, 0.058);
	} else if (id === 'foam') {
		// snow foam gun: pistol head, brass mix knob, translucent bottle with shampoo, flat fan nozzle
		add(sideProfile([[-0.08, 0.022], [0.06, 0.03], [0.09, 0.01], [0.085, -0.03], [0.1, -0.15], [0.08, -0.17], [0.055, -0.165], [0.045, -0.05], [-0.05, -0.04], [-0.08, -0.02]], 0.038, { bevel: 0.007 }), M.blackPlastic);
		add(sideProfile([[0.052, -0.06], [0.092, -0.06], [0.1, -0.15], [0.082, -0.166], [0.058, -0.16]], 0.041, { bevel: 0.006 }), M.gripRubber);
		add(sideProfile([[0.03, -0.042], [0.04, -0.06], [0.034, -0.11], [0.022, -0.118], [0.016, -0.08], [0.02, -0.045]], 0.015, { bevel: 0.003 }), M.redPlastic);
		add(latheY([[0, 0.03], [0.012, 0.03], [0.012, 0.05], [0.016, 0.052], [0.016, 0.062], [0.0, 0.064]], 18), M.brass, 0, 0, -0.03);
		const bz = -0.12;
		add(latheY([[0.024, -0.03], [0.026, -0.05], [0.04, -0.07], [0.042, -0.08], [0.042, -0.21], [0.04, -0.222], [0.0, -0.225]], 28), M.glassClear, 0, 0, bz);
		add(latheY([[0.0, -0.11], [0.039, -0.11], [0.039, -0.208], [0.036, -0.219], [0.0, -0.221]], 24), STD({ color: 0xe25da0, roughness: 0.25, transparent: true, opacity: 0.75 }), 0, 0, bz);
		add(latheY([[0.027, -0.012], [0.027, -0.04], [0.0, -0.04]], 24), M.blackPlastic, 0, 0, bz);
		add(cyl(0.003, 0.003, 0.18, 8), M.whitePlastic, 0, -0.12, bz);
		add(latheZ([[0.012, -0.08], [0.02, -0.1], [0.022, -0.17], [0.026, -0.2], [0.0, -0.2]], 20), M.blackPlastic);
		add(rbox(0.05, 0.012, 0.03, 0.004), M.blackPlastic, 0, 0, -0.205);
		add(boxMM(-0.016, -0.002, -0.222, 0.016, 0.002, -0.218), M.brass);
		g.userData.nozzle = V(0, 0, -0.22); g.userData.hoseAt = V(0, -0.16, 0.08);
	} else if (id === 'degreaser' || id === 'sootgel') {
		// 1 l trigger spray bottle: blown bottle, ribbed closure, trigger head with on/off nozzle
		const gel = id === 'sootgel';
		const bottleMat = gel ? STD({ color: 0xe8a030, roughness: 0.45, metalness: 0 }) : M.glassClear;
		const prof = [[0.0, -0.245], [0.04, -0.245], [0.046, -0.238], [0.047, -0.2], [0.047, -0.08], [0.044, -0.055], [0.03, -0.035], [0.017, -0.025], [0.017, -0.015]];
		add(latheY(prof, 32), bottleMat);
		if (!gel) add(latheY([[0.0, -0.24], [0.043, -0.24], [0.043, -0.12], [0.0, -0.12]], 28), STD({ color: 0x6fc48a, roughness: 0.2, transparent: true, opacity: 0.8 }));
		add(new THREE.CylinderGeometry(0.0475, 0.0475, 0.085, 32, 1, true).translate(0, -0.16, 0), STD({ map: label(gel ? 'lab_gel' : 'lab_deg', { w: 512, h: 160, bg: gel ? '#1a1a1a' : '#f2f0ea', fg: gel ? '#f2a233' : '#1a3d24', band: gel ? '#f2a233' : '#2f8a4c', lines: gel ? [{ t: 'RUSSLÖSER', s: 54, y: 0.36, b: true }, { t: 'Gel 1 l', s: 30, y: 0.56 }] : [{ t: 'ENTFETTER', s: 54, y: 0.36, b: true }, { t: 'Kaltreiniger 1 l', s: 30, y: 0.56 }], small: 'Werkstattbedarf' }), roughness: 0.5, transparent: !gel, alphaTest: 0 }));
		add(cyl(0.0025, 0.0025, 0.22, 8), M.whitePlastic, 0, -0.13, 0.008);
		const head = gel ? M.orangePlastic : M.whitePlastic, trig = gel ? M.blackPlastic : M.greenPlastic;
		add(latheY([[0.019, -0.03], [0.021, -0.028], [0.021, 0.0], [0.016, 0.004]], 28), M.blackPlastic);
		add(merge(Array.from({ length: 20 }, (_, i) => { const a = i / 20 * Math.PI * 2; return boxMM(-0.0012, -0.028, -0.0012, 0.0012, -0.002, 0.0012).translate(Math.cos(a) * 0.021, 0, Math.sin(a) * 0.021); })), M.blackPlastic);
		add(sideProfile([[0.03, 0.0], [0.032, 0.05], [0.01, 0.068], [-0.04, 0.064], [-0.068, 0.052], [-0.072, 0.034], [-0.04, 0.028], [-0.02, 0.008], [-0.02, 0.0]], 0.034, { bevel: 0.009 }), head);
		add(sideProfile([[-0.044, 0.03], [-0.05, 0.0], [-0.06, -0.045], [-0.054, -0.06], [-0.042, -0.058], [-0.04, -0.02], [-0.032, 0.03]], 0.024, { bevel: 0.004 }), trig);
		add(rbox(0.018, 0.018, 0.014, 0.003), trig, 0, 0.044, -0.08);
		add(cyl(0.0022, 0.0022, 0.004, 10, 'z'), M.blackPlastic, 0, 0.044, -0.0875);
		g.userData.nozzle = V(0, 0.044, -0.09);
	} else if (id === 'brushL') {
		// deck scrubber: beech block with tampico tufts, steel handle socket, lacquered handle with hang cap
		const hz = -0.88;
		add(cyl(0.0135, 0.0135, 1.0, 16, 'z'), M.beech, 0, 0.012, -0.33);
		add(latheZ([[0.0136, 0.17], [0.016, 0.172], [0.016, 0.19], [0.009, 0.196], [0, 0.196]], 18), M.redPlastic, 0, 0.012, 0);
		add(cyl(0.0035, 0.0035, 0.04, 8, 'x'), M.redPlastic, 0, 0.012, 0.188);
		add(rbox(0.32, 0.042, 0.09, 0.012), M.beech, 0, -0.024, hz);
		const sock = new THREE.CylinderGeometry(0.0165, 0.02, 0.07, 18); along(sock, V(0, -0.45, -1), V(0, 0.01, hz + 0.045));
		add(sock, M.zinc);
		add(boxMM(-0.03, -0.004, -0.03, 0.03, 0.002, 0.03), M.zinc, 0, 0.0, hz + 0.015);
		add(tufts(16, 4, 0.29, 0.07, -0.044, 0.058, 0.0062, 0.15), M.tampico, 0, 0, hz);
		g.userData.head = V(0, -0.1, hz);
	} else if (id === 'brushS') {
		// hand wire brush with a curved beech handle (steel wire tufts, three rows)
		add(sideProfile([[0.15, 0.002], [0.13, 0.014], [0.03, 0.012], [-0.04, 0.008], [-0.125, 0.008], [-0.13, -0.004], [-0.125, -0.014], [-0.04, -0.014], [0.03, -0.006], [0.13, -0.008]], 0.026, { bevel: 0.006, holes: [[0.128, 0.002, 0.0045]] }), M.beech);
		add(tufts(3, 11, 0.016, 0.075, -0.012, 0.034, 0.0028, 0.1), M.wire, 0, 0, -0.085);
		g.userData.head = V(0, -0.05, -0.09);
	} else if (id === 'cloth') {
		// folded microfibre cloth: soft, slightly lumpy layers with sheen and a stitched edge
		const fabric = new THREE.MeshPhysicalMaterial({ color: 0x2a66c4, roughness: 0.95, metalness: 0, sheen: 1, sheenColor: new THREE.Color(0x9cc2ff), sheenRoughness: 0.6, bumpMap: weave(), bumpScale: 1.5 });
		const soft = (w, h, d, y, seed) => { const b = new RoundedBoxGeometry(w, h, d, 4, h * 0.48); const p = b.attributes.position;
			for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, p.getY(i) + Math.sin(x * 55 + seed) * 0.0022 + Math.cos(z * 47 + seed * 2) * 0.0018); }
			b.computeVertexNormals(); b.translate(0, y, 0); return b; };
		add(soft(0.165, 0.016, 0.165, -0.008, 1), fabric, 0, 0, -0.03);
		add(soft(0.158, 0.015, 0.1, 0.008, 2), fabric, 0.002, 0, -0.06, 0, 0.04);
		add(tube([[-0.08, 0.0, 0.05], [0.08, 0.0, 0.05]], 0.0028, 6, 8), STD({ color: 0x1b4590, roughness: 0.9 }), 0, -0.008, 0.002);
		g.userData.head = V(0, -0.02, -0.04);
	} else if (id === 'polish') {
		// foam applicator puck with strap, and the polish tin beside it
		add(latheY([[0, -0.06], [0.06, -0.06], [0.066, -0.054], [0.067, -0.035], [0.063, -0.028], [0, -0.028]], 32), M.foam, 0, 0, -0.05);
		add(latheY([[0, -0.028], [0.06, -0.028], [0.06, -0.018], [0.056, -0.014], [0, -0.014]], 32), M.blackPlastic, 0, 0, -0.05);
		add(tube([[-0.05, -0.014, -0.05], [-0.04, 0.02, -0.05], [0, 0.03, -0.05], [0.04, 0.02, -0.05], [0.05, -0.014, -0.05]], 0.0035, 6, 24), M.rubber);
		const tin = new THREE.Group(); tin.position.set(0.12, -0.075, 0.05); g.add(tin);
		const tm = (geo, m) => { const o = mesh(geo, m); tin.add(o); return o; };
		tm(latheY([[0, 0], [0.046, 0], [0.048, 0.003], [0.048, 0.04], [0.0, 0.04]], 36), M.stainless);
		tm(new THREE.CylinderGeometry(0.0482, 0.0482, 0.028, 36, 1, true).translate(0, 0.02, 0), STD({ map: label('lab_pol', { w: 512, h: 96, bg: '#1d2a5c', fg: '#f6d35a', lines: [{ t: 'METALLPOLITUR', s: 44, y: 0.45, b: true }], small: 'für Stahl, Messing, Chrom' }), roughness: 0.35, metalness: 0.4 }));
		tm(latheY([[0, 0.052], [0.05, 0.052], [0.05, 0.036], [0.0495, 0.034], [0.047, 0.036], [0.047, 0.05], [0.0, 0.05]], 36), M.stainless);
		g.userData.head = V(0, -0.06, -0.05);
	} else if (id === 'vacuum') {
		// wet & dry vacuum: curved handle with air slider, two-piece alu wand, wide floor nozzle with squeegees and wheels
		add(tube([[0, 0.0, 0.12], [0, 0.03, 0.06], [0, 0.03, 0.0], [0, 0.0, -0.06]], 0.021, 16, 24), M.greyPlastic);
		add(tube([[0, 0.033, 0.07], [0, 0.04, 0.02], [0, 0.034, -0.02]], 0.0235, 16, 16), M.gripRubber);
		add(rbox(0.012, 0.006, 0.03, 0.002), M.redPlastic, 0, 0.056, 0.0);
		add(latheZ([[0.021, 0.12], [0.025, 0.122], [0.025, 0.15], [0.0, 0.15]], 20), M.blackPlastic);
		add(cyl(0.0185, 0.0185, 0.42, 20, 'z'), M.alu, 0, 0, -0.27);
		add(latheZ([[0.0185, -0.475], [0.022, -0.48], [0.022, -0.51], [0.0185, -0.515]], 20), M.blackPlastic);
		add(cyl(0.0175, 0.0175, 0.33, 20, 'z'), M.alu, 0, 0, -0.68);
		add(tube([[0, 0, -0.84], [0, -0.012, -0.87], [0, -0.03, -0.89]], 0.02, 14, 10), M.blackPlastic);
		const hz = -0.92;
		add(sideProfile([[-0.036, -0.072], [0.036, -0.072], [0.04, -0.062], [0.03, -0.05], [0.016, -0.04], [-0.016, -0.04], [-0.032, -0.052], [-0.04, -0.064]], 0.29, { bevel: 0.006, smooth: false }), M.greyPlastic, 0, 0, hz);
		add(latheY([[0.024, -0.05], [0.022, -0.03], [0.021, -0.022]], 24), M.greyPlastic, 0, 0, hz + 0.004);
		add(new THREE.PlaneGeometry(0.1, 0.022), STD({ map: label('vlab', { w: 256, h: 56, bg: '#8c9092', fg: '#1b1b1b', lines: [{ t: 'NASS / TROCKEN', s: 30, y: 0.5, b: true }] }), roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }), 0, -0.0525, hz + 0.0395, -0.69, 0, 0).castShadow = false;
		add(boxMM(-0.14, -0.08, -0.034, 0.14, -0.072, -0.03), M.rubber, 0, 0, hz);
		add(boxMM(-0.14, -0.08, 0.03, 0.14, -0.072, 0.034), M.rubber, 0, 0, hz);
		for (const s of [-1, 1]) add(cyl(0.011, 0.011, 0.012, 16, 'x'), M.blackPlastic, s * 0.125, -0.07, hz + 0.038);
		g.userData.head = V(0, -0.05, hz); g.userData.hoseAt = V(0, 0, 0.15);
	} else if (id === 'flashlight') {
		// aluminium inspection torch: knurled barrel, flared head with crenellated bezel, reflector, tail switch, clip
		add(latheZ([[0, 0.095], [0.009, 0.095], [0.011, 0.09], [0.0175, 0.088], [0.0175, 0.065], [0.0158, 0.062]], 28), M.blackAnod);
		add(latheZ([[0, 0.097], [0.0085, 0.097], [0.0085, 0.094], [0, 0.094]], 20), M.rubber);
		add(latheZ([[0.0158, 0.062], [0.016, 0.06], [0.016, -0.035], [0.0158, -0.037]], 28), M.knurlAnod);
		add(latheZ([[0.0158, -0.037], [0.0162, -0.045], [0.019, -0.06], [0.026, -0.085], [0.0265, -0.108], [0.024, -0.112]], 32), M.blackAnod);
		add(latheZ([[0.0265, -0.104], [0.0275, -0.106], [0.0275, -0.114], [0.0225, -0.115], [0.0222, -0.11]], 36), M.stainless);
		add(rbox(0.012, 0.004, 0.016, 0.0018), M.rubber, 0, 0.0172, -0.045);
		add(latheZ([[0.022, -0.106], [0.006, -0.09], [0.0035, -0.088]], 28), M.reflector);
		add(cyl(0.0225, 0.0225, 0.002, 28, 'z'), lens || STD({ color: 0xffffff }), 0, 0, -0.108);
		add(boxMM(-0.004, 0.0162, -0.02, 0.004, 0.0172, 0.07), M.stainless);
	} else if (id === 'grinder') {
		// 125 mm angle grinder: slim motor housing with vents and slide switch, cast gear head, guard, flap disc, side handle
		const body = M.bluePlastic;
		add(latheZ([[0, 0.205], [0.008, 0.205], [0.012, 0.19], [0.016, 0.17]], 18), M.rubber);
		add(latheZ([[0.016, 0.17], [0.026, 0.16], [0.029, 0.12], [0.03, 0.05], [0.035, 0.0], [0.036, -0.06], [0.037, -0.1], [0.033, -0.11]], 32), body);
		add(latheZ([[0.0292, 0.135], [0.031, 0.13], [0.031, 0.06], [0.0292, 0.055]], 32), M.gripRubber);
		add(merge(Array.from({ length: 7 }, (_, i) => { const a = Math.PI * (0.2 + 0.1 * i); return boxMM(-0.0016, -0.0006, -0.017, 0.0016, 0.0006, 0.017).rotateZ(a - Math.PI / 2).translate(Math.cos(a) * 0.0366, Math.sin(a) * 0.0366, -0.04); })), M.blackPlastic);
		add(rbox(0.016, 0.01, 0.05, 0.004), M.blackPlastic, 0, 0.035, 0.04);
		add(latheZ([[0.033, -0.104], [0.036, -0.112], [0.036, -0.12], [0.0, -0.12]], 32), M.castAlu);
		add(sideProfile([[-0.112, 0.03], [-0.175, 0.03], [-0.196, 0.018], [-0.2, -0.004], [-0.19, -0.03], [-0.15, -0.036], [-0.118, -0.03], [-0.112, 0.0]], 0.06, { bevel: 0.012 }), M.castAlu);
		add(latheY([[0.0, -0.03], [0.027, -0.03], [0.027, -0.042], [0.022, -0.048], [0.0, -0.048]], 28), M.castAlu, 0, 0, -0.17);
		add(cyl(0.0065, 0.0065, 0.008, 14), M.redPlastic, 0, 0.033, -0.16);
		add(cyl(0.008, 0.008, 0.022, 18), M.stainless, 0, -0.058, -0.17);
		const guardM = M.zinc.clone(); guardM.side = THREE.DoubleSide;
		add(new THREE.CylinderGeometry(0.07, 0.07, 0.022, 48, 1, true, -Math.PI * 0.62, Math.PI * 1.24), guardM, 0, -0.063, -0.17);
		add(new THREE.RingGeometry(0.024, 0.07, 48, 1, Math.PI * 0.88, Math.PI * 1.24).rotateX(-Math.PI / 2), guardM, 0, -0.052, -0.17);
		add(new THREE.TorusGeometry(0.07, 0.0018, 6, 48, Math.PI * 1.24).rotateX(-Math.PI / 2).rotateY(Math.PI * 0.88), M.zinc, 0, -0.074, -0.17);
		add(latheY([[0.024, -0.046], [0.031, -0.046], [0.031, -0.054], [0.024, -0.054]], 28), M.zinc, 0, 0, -0.17);
		add(boxMM(0.028, -0.054, -0.004, 0.04, -0.046, 0.004), M.zinc, 0, 0, -0.17).rotation.y = Math.PI * 0.25;
		const disc = new THREE.CylinderGeometry(0.0625, 0.0625, 0.008, 48);
		add(disc, [STD({ color: 0x5a4330, roughness: 0.95 }), STD({ color: 0x2b2b2b, roughness: 0.8 }), STD({ map: flaps(), roughness: 0.92 })], 0, -0.074, -0.17);
		add(cyl(0.011, 0.011, 0.005, 6), M.stainless, 0, -0.08, -0.17);
		add(latheX([[0, 0.035], [0.011, 0.035], [0.013, 0.045], [0.014, 0.12], [0.012, 0.135], [0, 0.135]], 18), M.gripRubber, 0, 0.0, -0.165);
		add(new THREE.PlaneGeometry(0.06, 0.016), STD({ map: label('glab', { w: 256, h: 64, bg: '#1e5ea6', fg: '#ffffff', lines: [{ t: 'WS 125 | 1400 W', s: 30, y: 0.5, b: true }] }), roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 }), 0.0352, 0.004, 0.0, 0, Math.PI / 2).castShadow = false;
		g.userData.head = V(0, -0.08, -0.17);
	} else if (id === 'template') {
		// stiff card with traced outline, steel rule and a knurled carbide scriber
		const card = STD({ map: canvasTex('tcard', 256, 256, (x, w, h) => {
			x.fillStyle = '#d6bb8a'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(80,60,30,0.25)'; x.lineWidth = 1;
			for (let i = 0; i <= w; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); }
			x.strokeStyle = '#1b1b1b'; x.lineWidth = 3; x.setLineDash([]); x.beginPath(); for (let i = 0; i <= 9; i++) { const a = i / 9 * Math.PI * 2, r = 70 + Math.sin(i * 2.3) * 10; x[i ? 'lineTo' : 'moveTo'](w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } x.stroke();
			x.fillStyle = '#1b1b1b'; x.font = 'bold 16px Arial'; x.fillText('SCHABLONE', 10, 22); x.font = '12px Arial'; x.fillText('Wanne li. 3', 10, 240);
		}), roughness: 0.9 });
		add(rbox(0.26, 0.003, 0.26, 0.0012, 2), card, 0, 0, 0);
		add(boxMM(-0.124, 0.0015, 0.1, 0.124, 0.0028, 0.12), M.stainless);
		add(cyl(0.0042, 0.0042, 0.07, 14, 'z'), M.knurlSteel, 0.1, 0.008, 0.06);
		add(latheZ([[0.0042, 0.025], [0.0035, 0.015], [0.0022, -0.07], [0.0006, -0.1], [0, -0.102]], 14), M.stainless, 0.1, 0.008, 0);
		g.userData.head = V(0, 0, -0.14);
	} else if (id === 'plasma') {
		// hand plasma torch: ribbed handle, 75 degree head, ribbed retaining cup, shield cup over the copper tip, trigger with safety latch
		add(latheZ([[0, 0.135], [0.011, 0.135], [0.0125, 0.12], [0.014, 0.1], [0.017, 0.085], [0.019, 0.07]], 24), M.rubber);
		add(merge(Array.from({ length: 7 }, (_, i) => new THREE.TorusGeometry(0.0128 + i * 0.0008, 0.0013, 6, 20).translate(0, 0, 0.118 - i * 0.006))), M.rubber);
		add(latheZ([[0.019, 0.07], [0.0215, 0.055], [0.022, 0.02], [0.021, -0.02], [0.0195, -0.04], [0.0185, -0.05]], 32), M.gripRubber);
		const d = V(0, -0.5, -0.86).normalize(), base = V(0, -0.004, -0.05);
		add(new THREE.SphereGeometry(0.0188, 24, 16), M.blackPlastic, 0, 0, -0.05);
		const at = (k) => base.clone().addScaledVector(d, k);
		add(along(latheY([[0.0185, -0.02], [0.019, 0.0], [0.0185, 0.02], [0.017, 0.022]], 28), d, at(0.0)), M.blackPlastic);
		add(along(latheY([[0.017, -0.003], [0.0172, 0.0], [0.0172, 0.016], [0.0155, 0.02]], 28), d, at(0.022)), M.blackAnod);
		add(along(merge(Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; return boxMM(-0.0013, 0, -0.0007, 0.0013, 0.015, 0.0007).translate(Math.cos(a) * 0.0172, 0, Math.sin(a) * 0.0172); })), d, at(0.024)), M.blackAnod);
		add(along(latheY([[0.0155, 0.0], [0.0145, 0.006], [0.0125, 0.016], [0.009, 0.024], [0.0065, 0.026]], 28), d, at(0.042)), M.chrome);
		add(along(latheY([[0.0035, -0.002], [0.0042, 0.0], [0.0035, 0.004], [0.0016, 0.0045]], 16), d, at(0.068)), M.copper);
		add(sideProfile([[0.026, -0.019], [0.022, -0.03], [-0.026, -0.032], [-0.032, -0.022], [-0.02, -0.018]], 0.011, { bevel: 0.003 }), M.redPlastic);
		add(sideProfile([[0.034, -0.017], [0.038, -0.024], [0.03, -0.027], [0.0, -0.028], [-0.004, -0.021]], 0.006, { bevel: 0.0015 }), M.yellowPlastic, 0, -0.002, 0.0);
		g.userData.nozzle = at(0.073); g.userData.hoseAt = V(0, 0, 0.13);
	} else if (id === 'welder') {
		// MIG gun: ribbed handle, spring strain relief, insulated swan neck, copper nozzle with contact tip
		add(latheZ([[0, 0.14], [0.012, 0.14], [0.014, 0.12], [0.018, 0.1]], 18), M.rubber);
		add(merge(Array.from({ length: 6 }, (_, i) => new THREE.TorusGeometry(0.0145, 0.0018, 6, 18).translate(0, 0, 0.105 + i * 0.006))), M.stainless);
		add(latheZ([[0.018, 0.1], [0.024, 0.09], [0.025, 0.04], [0.023, -0.02], [0.019, -0.045], [0.014, -0.05]], 28), M.gripRubber);
		add(latheZ([[0.014, -0.05], [0.016, -0.052], [0.016, -0.065], [0.011, -0.068]], 18), M.brass);
		const neck = [[0, 0, -0.065], [0, -0.004, -0.12], [0, -0.028, -0.18], [0, -0.058, -0.207]];
		add(tube(neck, 0.0098, 14, 24), M.blackPlastic);
		const nd = V(0, -0.6, -0.8).normalize(), np = V(0, -0.058, -0.207);
		add(along(new THREE.CylinderGeometry(0.0085, 0.0125, 0.042, 24, 1, true), nd, np.clone().addScaledVector(nd, 0.021)), M.copper);
		add(along(new THREE.CylinderGeometry(0.003, 0.004, 0.012, 12), nd, np.clone().addScaledVector(nd, 0.038)), M.copper);
		add(sideProfile([[0.03, -0.022], [0.026, -0.036], [-0.025, -0.032], [-0.028, -0.02]], 0.012, { bevel: 0.003 }), M.yellowPlastic);
		g.userData.nozzle = np.clone().addScaledVector(nd, 0.044); g.userData.hoseAt = V(0, 0, 0.14);
	} else if (id === 'patch') {
		const pm = mesh(cyl(0.12, 0.12, 0.012, 8), STD({ color: 0x9a9ea2, roughness: 0.38, metalness: 0.95, bumpMap: grain(), bumpScale: 0.6 })); pm.name = 'patchMesh'; g.add(pm);
		g.userData.head = V(0, 0, -0.1);
	} else if (id === 'stickers') {
		return null; // keeps its own model (tools.js)
	}
	return g;
}

// lathe along X: points are [r, x]
function latheX(points, segs = 24) { const g = new THREE.LatheGeometry(orient(points.map(([r, x]) => [r, -x])).map(([r, x]) => new THREE.Vector2(Math.max(r, 0.00001), x)), segs); g.rotateZ(Math.PI / 2); return g; }
