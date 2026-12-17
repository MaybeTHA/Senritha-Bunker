// Detailed workshop and yard props, second pass: roller cabinets, cardboard boxes, crates, cable reels,
// scissor lift table, bottle jacks, parts washer, road wheels, spill bin, wheelie bins, engine hoist,
// compressor, lockers, shipping container, guard hut, floodlight heads, bench vise and hand tools.
// Every builder takes an adder A(material, geometry) that places geometry in the caller's frame, so
// one builder can be reused rotated or moved (see adder()).
import * as THREE from 'three';
import { boxMM, cyl, tube } from './util.js';
import { rbox, latheO, prismXY, prismZY, rod, extra } from './detailprops.js';

export const adder = (k, xf = null) => (m, g) => k.add(m, xf ? xf(g) : g);
const R = (g, rx = 0, ry = 0, rz = 0) => { g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); return g; };

let Y = null;
export function mats2() {
	if (Y) return Y;
	const M = (c, r, m, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o });
	const cv = document.createElement('canvas'); cv.width = cv.height = 32; const x = cv.getContext('2d');
	x.fillStyle = '#8a7656'; x.fillRect(0, 0, 32, 32); x.fillStyle = '#2a2219'; x.beginPath(); x.arc(16, 16, 5, 0, Math.PI * 2); x.fill();
	x.fillStyle = 'rgba(255,240,210,0.18)'; x.beginPath(); x.arc(15, 15, 5, Math.PI, Math.PI * 1.5); x.lineTo(15, 15); x.fill();
	const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(120, 30); t.anisotropy = 8;
	const cp = document.createElement('canvas'); cp.width = cp.height = 128; const c2 = cp.getContext('2d');
	for (let i = 0; i < 4; i++) {
		c2.fillStyle = ['#a8875a', '#9c7c50', '#b08f60', '#a2814f'][i]; c2.fillRect(0, i * 32, 128, 32);
		c2.strokeStyle = 'rgba(70,50,30,0.25)'; for (let j = 0; j < 6; j++) { c2.beginPath(); c2.moveTo(0, i * 32 + 4 + j * 5); c2.bezierCurveTo(40, i * 32 + 2 + j * 5, 80, i * 32 + 7 + j * 5, 128, i * 32 + 4 + j * 5); c2.stroke(); }
		c2.fillStyle = '#3a2a1a'; c2.fillRect(0, i * 32, 128, 2);
	}
	const tp = new THREE.CanvasTexture(cp); tp.colorSpace = THREE.SRGBColorSpace; tp.anisotropy = 8;
	// sandwich panel cabin wall: vertical ribs, weathered streaks running down, grime splashed up from the ground
	const cc = document.createElement('canvas'); cc.width = cc.height = 256; const c3 = cc.getContext('2d');
	c3.fillStyle = '#c9cbc6'; c3.fillRect(0, 0, 256, 256);
	for (let i = 0; i < 12; i++) { const x0 = i * 256 / 12; c3.fillStyle = 'rgba(255,255,255,0.35)'; c3.fillRect(x0 + 2, 0, 3, 256); c3.fillStyle = 'rgba(60,62,60,0.35)'; c3.fillRect(x0 + 6, 0, 2, 256); }
	let sd = 7; const rr = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
	for (let i = 0; i < 70; i++) { const x0 = rr() * 256, len = 30 + rr() * 150; const g = c3.createLinearGradient(0, 0, 0, len); g.addColorStop(0, 'rgba(80,72,60,0.16)'); g.addColorStop(1, 'rgba(80,72,60,0)'); c3.fillStyle = g; c3.fillRect(x0, 0, 1 + rr() * 3, len); }
	const gb = c3.createLinearGradient(0, 200, 0, 256); gb.addColorStop(0, 'rgba(70,60,45,0)'); gb.addColorStop(1, 'rgba(70,60,45,0.55)'); c3.fillStyle = gb; c3.fillRect(0, 200, 256, 56);
	const tc = new THREE.CanvasTexture(cc); tc.colorSpace = THREE.SRGBColorSpace; tc.anisotropy = 8;
	Y = {
		cabin: M(0xffffff, 0.62, 0.3, { map: tc }),
		crate: M(0xffffff, 0.85, 0.0, { map: tp }),
		tape: M(0xc9a66b, 0.35, 0.0), label: M(0xf0ede4, 0.75, 0.0), concrete: M(0x9b9890, 0.95, 0.0), pegboard: M(0xffffff, 0.85, 0.0, { map: t }),
		jaw: M(0x3a3c3e, 0.5, 0.8), cast: M(0x2f5f9e, 0.45, 0.3), lens: M(0xdfe6ea, 0.1, 0.2, { emissive: 0xfff2d8, emissiveIntensity: 1.6 }),
		cable: M(0x161616, 0.7, 0.0), grip: M(0xc23a22, 0.6, 0.0),
	};
	return Y;
}

// ---------------------------------------------------------------- small parts
export function caster(A, P, x, z, r = 0.05, y0 = 0) {
	const E = extra();
	A(E.tyre, latheO([[r * 0.55, -0.016], [r * 0.9, -0.018], [r, -0.008], [r, 0.008], [r * 0.9, 0.018], [r * 0.55, 0.016]], 16, 'x').translate(x, y0 + r, z));
	A(P.greyLight, cyl(r * 0.55, r * 0.55, 0.03, 12, 'x').translate(x, y0 + r, z));
	for (const s of [-1, 1]) A(P.steel, boxMM(x + s * 0.02 - 0.002, y0 + r * 0.7, z - 0.022, x + s * 0.02 + 0.002, y0 + 2 * r + 0.012, z + 0.022));
	A(P.steel, rbox(x - 0.032, y0 + 2 * r + 0.01, z - 0.032, x + 0.032, y0 + 2 * r + 0.02, z + 0.032, 0.004));
	return y0 + 2 * r + 0.02;
}
const sphere = (r, x, y, z) => new THREE.SphereGeometry(r, 10, 8).translate(x, y, z);

// ---------------------------------------------------------------- roller cabinet: front +z, base at 0
// w along x, d along z, h total; n drawers; header: a plain strip at the top for a label
export function rollerCab(A, P, { w = 0.9, d = 0.6, h = 1.0, n = 6, body = P.red, front = P.redDark, casters = true, header = 0, mat = true } = {}) {
	const y0 = casters ? 0.12 : 0.05;
	if (casters) for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) caster(A, P, px * (w / 2 - 0.07), pz * (d / 2 - 0.07), 0.05);
	else A(P.dark, rbox(-w / 2 + 0.02, 0, -d / 2 + 0.02, w / 2 - 0.02, y0, d / 2 - 0.04, 0.005));
	const top = mat ? h - 0.025 : h;
	A(body, rbox(-w / 2, y0, -d / 2, w / 2, top, d / 2, 0.018, 3));
	if (mat) A(P.black, rbox(-w / 2 + 0.004, top - 0.004, -d / 2 + 0.004, w / 2 - 0.004, h, d / 2 - 0.004, 0.008));
	const wts = Array.from({ length: n }, (_, i) => 1 + Math.max(0, i - n + 3) * 0.45);
	const sum = wts.reduce((a, b) => a + b, 0); let y = top - 0.02 - header; const span = y - y0 - 0.02;
	for (let i = 0; i < n; i++) {
		const hh = span * wts[i] / sum; const ya = y - hh, yb = y;
		A(front, rbox(-w / 2 + 0.025, ya + 0.005, d / 2 - 0.01, w / 2 - 0.025, yb - 0.005, d / 2 + 0.012, 0.006));
		A(P.alu, rbox(-w / 2 + 0.05, yb - 0.04, d / 2 + 0.012, w / 2 - 0.05, yb - 0.02, d / 2 + 0.03, 0.007));
		A(P.black, boxMM(-w / 2 + 0.05, yb - 0.045, d / 2 + 0.012, w / 2 - 0.05, yb - 0.04, d / 2 + 0.022));
		y = ya;
	}
	A(P.chrome, cyl(0.012, 0.012, 0.012, 12, 'z').translate(w / 2 - 0.06, top - 0.012 - header / 2, d / 2 + 0.006));
	for (let i = 0; i < 6; i++) A(P.black, boxMM(-w / 2 - 0.002, y0 + 0.1 + i * 0.03, -d / 4, -w / 2 + 0.002, y0 + 0.112 + i * 0.03, d / 4));
	return { y0, top, front: d / 2 + 0.012 };
}
// top chest with a hinged lid and a side handle, standing on a cabinet at y
export function topChest(A, P, { w = 0.86, d = 0.5, y = 1.0, h = 0.4, z0 = -0.05, body = P.red, front = P.redDark } = {}) {
	const zc = z0;
	A(body, rbox(-w / 2, y, zc - d / 2, w / 2, y + h - 0.08, zc + d / 2, 0.015, 3));
	A(body, rbox(-w / 2, y + h - 0.085, zc - d / 2, w / 2, y + h, zc + d / 2, 0.03, 3));
	A(P.black, boxMM(-w / 2 - 0.001, y + h - 0.087, zc - d / 2 - 0.001, w / 2 + 0.001, y + h - 0.082, zc + d / 2 + 0.001));
	const n = 3, hh = (h - 0.12) / n;
	for (let i = 0; i < n; i++) { const ya = y + 0.02 + i * hh; A(front, rbox(-w / 2 + 0.025, ya + 0.004, zc + d / 2 - 0.01, w / 2 - 0.025, ya + hh - 0.004, zc + d / 2 + 0.01, 0.005)); A(P.alu, rbox(-w / 2 + 0.06, ya + hh - 0.03, zc + d / 2 + 0.01, w / 2 - 0.06, ya + hh - 0.015, zc + d / 2 + 0.025, 0.006)); }
	for (const s of [-1, 1]) A(P.chrome, tube([[s * w / 2, y + h - 0.12, zc - 0.08], [s * (w / 2 + 0.035), y + h - 0.12, zc - 0.07], [s * (w / 2 + 0.035), y + h - 0.12, zc + 0.07], [s * w / 2, y + h - 0.12, zc + 0.08]], 0.01, 6, 10));
	A(P.chrome, rbox(-0.05, y + h - 0.075, zc + d / 2, 0.05, y + h - 0.045, zc + d / 2 + 0.012, 0.004));
}
// wall cabinet with two doors (front +z)
export function wallCab(A, P, { w = 1.8, d = 0.4, y0 = 1.1, h = 0.8, body = P.red, front = P.redDark } = {}) {
	A(body, rbox(-w / 2, y0, -d / 2, w / 2, y0 + h, d / 2, 0.015, 3));
	for (const s of [-1, 1]) {
		A(front, rbox(s > 0 ? 0.006 : -w / 2 + 0.02, y0 + 0.02, d / 2 - 0.01, s > 0 ? w / 2 - 0.02 : -0.006, y0 + h - 0.02, d / 2 + 0.012, 0.008));
		A(P.alu, rbox(s * 0.04 - 0.008, y0 + h * 0.35, d / 2 + 0.012, s * 0.04 + 0.008, y0 + h * 0.65, d / 2 + 0.03, 0.006));
		for (const yy of [y0 + 0.08, y0 + h - 0.12]) A(P.steel, cyl(0.007, 0.007, 0.05, 8).translate(s * (w / 2 - 0.015), yy + 0.025, d / 2 + 0.008));
		for (let i = 0; i < 5; i++) A(P.black, boxMM(s * w / 4 - 0.15, y0 + h - 0.2 + i * 0.025, d / 2 + 0.012, s * w / 4 + 0.15, y0 + h - 0.19 + i * 0.025, d / 2 + 0.014));
	}
	A(P.chrome, cyl(0.01, 0.01, 0.012, 10, 'z').translate(0.04, y0 + h * 0.72, d / 2 + 0.018));
}

// ---------------------------------------------------------------- boxes, crates, reels
export function cardboardBox(A, P, x, y, z, sx, sy, sz, ry = 0, labels = true) {
	const Y2 = mats2(); const g = (m, geo) => A(m, geo.rotateY(ry).translate(x, y, z));
	g(P.card, rbox(-sx / 2, 0, -sz / 2, sx / 2, sy, sz / 2, 0.006, 2));
	g(P.woodDark, boxMM(-sx / 2 + 0.005, sy - 0.0005, -0.002, sx / 2 - 0.005, sy + 0.0005, 0.002)); // flap seam
	g(Y2.tape, boxMM(-sx / 2 - 0.0015, sy - 0.0005, -0.035, sx / 2 + 0.0015, sy + 0.0015, 0.035));
	for (const s of [-1, 1]) g(Y2.tape, boxMM(s > 0 ? sx / 2 - 0.0005 : -sx / 2 - 0.0015, sy - Math.min(0.14, sy * 0.3), -0.035, s > 0 ? sx / 2 + 0.0015 : -sx / 2 + 0.0005, sy, 0.035));
	if (labels) {
		g(Y2.label, boxMM(-sx * 0.35, sy * 0.4, sz / 2 - 0.0005, -sx * 0.05, sy * 0.6, sz / 2 + 0.0015));
		for (let i = 0; i < 3; i++) g(P.black, boxMM(-sx * 0.32, sy * 0.44 + i * sy * 0.045, sz / 2 + 0.0015, -sx * 0.1 - i * 0.02, sy * 0.455 + i * sy * 0.045, sz / 2 + 0.002));
		for (const s of [-1, 1]) g(P.black, prismXY([[sx * 0.2 + s * 0.03, sy * 0.72], [sx * 0.2 + s * 0.03 + 0.012, sy * 0.72], [sx * 0.2 + s * 0.03 + 0.012, sy * 0.8], [sx * 0.2 + s * 0.03 + 0.03, sy * 0.8], [sx * 0.2 + s * 0.03 + 0.006, sy * 0.86], [sx * 0.2 + s * 0.03 - 0.018, sy * 0.8], [sx * 0.2 + s * 0.03, sy * 0.8]], sz / 2 + 0.0005, sz / 2 + 0.0015));
	}
}
export function woodCrate(A, P, x0, y0, z0, x1, y1, z1) {
	const t = 0.022;
	A(mats2().crate, rbox(x0 + t, y0, z0 + t, x1 - t, y1, z1 - t, 0.004));
	for (const zz of [z0, z1 - t]) {
		for (const yy of [y0, y1 - 0.07]) A(P.woodDark, boxMM(x0, yy, zz, x1, yy + 0.07, zz + t));
		for (const xx of [x0, x1 - 0.07]) A(P.woodDark, boxMM(xx, y0, zz, xx + 0.07, y1, zz + t));
		const L = Math.hypot(x1 - x0 - 0.14, y1 - y0 - 0.14); const a = Math.atan2(y1 - y0 - 0.14, x1 - x0 - 0.14);
		A(P.woodDark, R(boxMM(-L / 2, -0.03, 0, L / 2, 0.03, t), 0, 0, a).translate((x0 + x1) / 2, (y0 + y1) / 2, zz));
	}
	for (const xx of [x0 + t, x1 - 2 * t]) for (const yy of [y0, y1 - 0.07]) A(P.woodDark, boxMM(xx, yy, z0 + t, xx + t, yy + 0.07, z1 - t));
	for (const xx of [x0 + 0.04, x1 - 0.04]) for (const yy of [y0 + 0.035, y1 - 0.035]) for (const zz of [z0 - 0.001, z1 + 0.001]) A(P.steel, cyl(0.006, 0.006, 0.004, 6, 'z').translate(xx, yy, zz));
}
// cable reel standing on its flanges, axis along z
export function cableReel(A, P, x, y, z, Rr = 0.36, w = 0.5) {
	const Y2 = mats2();
	for (const s of [-1, 1]) {
		A(P.woodDark, cyl(Rr, Rr, 0.035, 28, 'z').translate(x, y + Rr, z + s * (w / 2 - 0.018)));
		for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; A(P.steel, cyl(0.012, 0.012, 0.04, 6, 'z').translate(x + Math.cos(a) * Rr * 0.55, y + Rr + Math.sin(a) * Rr * 0.55, z + s * (w / 2 - 0.018))); }
	}
	A(Y2.cable, latheO([[Rr * 0.4, -w / 2 + 0.04], [Rr * 0.74, -w / 2 + 0.04], [Rr * 0.76, -w / 4], [Rr * 0.75, 0], [Rr * 0.76, w / 4], [Rr * 0.74, w / 2 - 0.04], [Rr * 0.4, w / 2 - 0.04]], 28, 'z').translate(x, y + Rr, z));
	for (let i = 0; i < 9; i++) A(Y2.cable, new THREE.TorusGeometry(Rr * 0.755, 0.012, 5, 28).translate(x, y + Rr, z - w / 2 + 0.07 + i * (w - 0.14) / 8));
	A(P.steel, cyl(0.05, 0.05, w + 0.02, 14, 'z').translate(x, y + Rr, z));
	A(Y2.cable, tube([[x + Rr * 0.75, y + Rr, z + 0.1], [x + Rr * 0.9, y + Rr * 0.5, z + 0.12], [x + Rr * 0.85, y + 0.02, z + 0.2], [x + Rr * 0.4, y + 0.012, z + 0.35]], 0.012, 6, 12));
}

// ---------------------------------------------------------------- mobile scissor lift table (centre 0, front +x with the handle)
export function liftTable(A, P, top = 0.6) {
	const L = 0.6, D = 0.4;
	for (const s of [-1, 1]) A(P.yellow, rbox(-L, 0.07, s * D - 0.03, L, 0.14, s * D + 0.03, 0.006));
	for (const xx of [-L + 0.03, L - 0.03]) A(P.yellow, rbox(xx - 0.03, 0.07, -D, xx + 0.03, 0.13, D, 0.006));
	for (const [px, pz] of [[-L + 0.08, -D + 0.08], [-L + 0.08, D - 0.08]]) caster(A, P, px, pz, 0.035);
	for (const s of [-1, 1]) { A(extra().tyre, latheO([[0.03, -0.02], [0.055, -0.02], [0.06, 0], [0.055, 0.02], [0.03, 0.02]], 16, 'z').translate(L - 0.08, 0.06, s * (D - 0.02))); A(P.greyLight, cyl(0.03, 0.03, 0.045, 10, 'z').translate(L - 0.08, 0.06, s * (D - 0.02))); }
	A(P.yellow, rbox(-L, top - 0.07, -D, L, top, D, 0.012, 3));
	A(P.dark, boxMM(-L + 0.02, top - 0.075, -D + 0.02, L - 0.02, top - 0.07, D - 0.02));
	// scissor arms: two flat bars per side crossing at a pin, with rollers in the rails
	const yb = 0.14, yt = top - 0.075, xa = -L + 0.12, xb = L - 0.18; const len = Math.hypot(xb - xa, yt - yb); const ang = Math.atan2(yt - yb, xb - xa);
	for (const s of [-1, 1]) for (const [ox, a] of [[0, ang], [0, -ang]]) {
		const zz = s * (D - 0.09) + (a > 0 ? 0 : s * 0.025);
		A(P.yellow, R(rbox(-len / 2, -0.025, -0.01, len / 2, 0.025, 0.01, 0.006), 0, 0, a).translate((xa + xb) / 2 + ox, (yb + yt) / 2, zz));
	}
	A(P.steel, cyl(0.016, 0.016, 2 * D - 0.1, 10, 'z').translate((xa + xb) / 2, (yb + yt) / 2, 0));
	for (const [xx, yy] of [[xa, yb], [xb, yb], [xa, yt], [xb, yt]]) A(P.steel, cyl(0.02, 0.02, 2 * D - 0.12, 10, 'z').translate(xx, yy, 0));
	// hydraulic cylinder, pump and the push handle with the foot pedal
	A(P.dark, rod([-0.25, 0.16, 0], [0.12, 0.3, 0], 0.035, 12)); A(P.chrome, rod([0.12, 0.3, 0], [0.26, 0.36, 0], 0.018, 10));
	A(P.dark, rbox(L - 0.2, 0.13, -0.09, L - 0.05, 0.3, 0.09, 0.015));
	A(P.dark, rod([L - 0.12, 0.2, 0.05], [L + 0.14, 0.12, 0.05], 0.012, 8)); A(P.rubber, rbox(L + 0.1, 0.1, -0.01, L + 0.2, 0.13, 0.11, 0.01));
	for (const s of [-1, 1]) A(P.yellow, tube([[L - 0.02, 0.12, s * (D - 0.04)], [L + 0.05, 0.6, s * (D - 0.04)], [L + 0.12, 0.98, s * (D - 0.04)]], 0.016, 8, 10));
	A(P.black, rod([L + 0.12, 0.98, -D + 0.02], [L + 0.12, 0.98, D - 0.02], 0.02, 10));
	A(P.ledR, boxMM(L - 0.04, top - 0.06, -0.1, L + 0.001, top - 0.04, 0.1));
}
// olive steel transport box with handles and latches (base at y)
export function steelBox(A, P, x0, y, z0, x1, h, z1) {
	A(P.olive, rbox(x0, y, z0, x1, y + h - 0.05, z1, 0.012));
	A(P.olive, rbox(x0 - 0.004, y + h - 0.055, z0 - 0.004, x1 + 0.004, y + h, z1 + 0.004, 0.015));
	for (const s of [-1, 1]) { const xx = s > 0 ? x1 : x0; A(P.dark, tube([[xx, y + h * 0.6, -0.08], [xx + s * 0.03, y + h * 0.62, -0.07], [xx + s * 0.03, y + h * 0.62, 0.07], [xx, y + h * 0.6, 0.08]], 0.008, 6, 10)); }
	for (const xx of [x0 + 0.12, x1 - 0.12]) A(P.steel, rbox(xx - 0.025, y + h - 0.1, z1, xx + 0.025, y + h - 0.03, z1 + 0.012, 0.004));
	A(P.white, boxMM(-0.1, y + h * 0.3, z1, 0.1, y + h * 0.42, z1 + 0.002));
}
// hydraulic bottle jack (base at 0) with the pump bar lying beside it
export function bottleJack(A, P) {
	A(P.red, rbox(-0.12, 0, -0.1, 0.16, 0.04, 0.1, 0.01));
	A(P.red, latheO([[0.0, 0.04], [0.095, 0.04], [0.1, 0.06], [0.1, 0.33], [0.092, 0.35], [0.075, 0.36], [0.075, 0.38], [0, 0.38]], 22));
	A(P.chrome, cyl(0.055, 0.055, 0.12, 18).translate(0, 0.44, 0)); A(P.steel, cyl(0.035, 0.035, 0.06, 14).translate(0, 0.53, 0));
	A(P.dark, latheO([[0, 0.56], [0.045, 0.56], [0.045, 0.58], [0.035, 0.585], [0.0, 0.585]], 14));
	A(P.red, rbox(0.09, 0.05, -0.03, 0.17, 0.11, 0.03, 0.008)); A(P.steel, cyl(0.016, 0.016, 0.06, 10).translate(0.15, 0.14, 0));
	A(P.chrome, cyl(0.008, 0.008, 0.03, 8, 'z').translate(0.0, 0.07, 0.11));
	A(P.red, rod([0.25, 0.012, 0.16], [0.82, 0.012, 0.02], 0.012, 8)); A(P.black, rod([0.7, 0.012, 0.05], [0.82, 0.012, 0.02], 0.016, 8));
	A(P.white, boxMM(-0.05, 0.18, 0.099, 0.05, 0.24, 0.101));
}

// ---------------------------------------------------------------- parts washer: solvent sink on a drum cabinet (front -z, splash back +z)
export function partsWasher(A, P, signMat) {
	const E = extra();
	A(P.red, rbox(-0.48, 0.05, -0.32, 0.48, 0.74, 0.32, 0.02, 3)); A(P.dark, rbox(-0.46, 0, -0.3, 0.46, 0.05, 0.3, 0.005));
	A(P.redDark, rbox(-0.4, 0.12, -0.333, 0.4, 0.66, -0.318, 0.01)); A(P.alu, rbox(0.3, 0.36, -0.35, 0.33, 0.5, -0.333, 0.006));
	for (let i = 0; i < 5; i++) A(P.black, boxMM(-0.3, 0.55 + i * 0.02, -0.336, -0.05, 0.558 + i * 0.02, -0.333));
	// sink: rim and an open basin
	const y = 0.76, d = 0.19;
	A(P.stainless, boxMM(-0.5, y, -0.34, 0.5, y + 0.03, -0.28)); A(P.stainless, boxMM(-0.5, y, 0.26, 0.5, y + 0.03, 0.34));
	A(P.stainless, boxMM(-0.5, y, -0.28, -0.44, y + 0.03, 0.26)); A(P.stainless, boxMM(0.44, y, -0.28, 0.5, y + 0.03, 0.26));
	const by = y - d, cx = 0, cz = -0.01, wx = 0.88, wz = 0.54;
	A(P.stainless, new THREE.PlaneGeometry(wx, wz).rotateX(-Math.PI / 2).translate(cx, by, cz));
	A(P.stainless, new THREE.PlaneGeometry(wx, d).translate(cx, by + d / 2, cz - wz / 2)); A(P.stainless, new THREE.PlaneGeometry(wx, d).rotateY(Math.PI).translate(cx, by + d / 2, cz + wz / 2));
	A(P.stainless, new THREE.PlaneGeometry(wz, d).rotateY(Math.PI / 2).translate(cx - wx / 2, by + d / 2, cz)); A(P.stainless, new THREE.PlaneGeometry(wz, d).rotateY(-Math.PI / 2).translate(cx + wx / 2, by + d / 2, cz));
	A(new THREE.MeshStandardMaterial({ color: 0x5a4a22, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.8 }), new THREE.PlaneGeometry(wx - 0.01, wz - 0.01).rotateX(-Math.PI / 2).translate(cx, by + 0.06, cz));
	for (let i = 0; i < 9; i++) A(P.steel, boxMM(-0.43, by + 0.1, -0.27 + i * 0.065, 0.43, by + 0.11, -0.262 + i * 0.065));
	// lid propped open against the splash back, fusible link arm
	A(P.red, R(rbox(-0.5, 0, -0.66, 0.5, 0.025, 0.0, 0.012), 1.75, 0, 0).translate(0, y + 0.03, 0.34));
	A(P.red, rbox(-0.5, y + 0.03, 0.34, 0.5, y + 0.12, 0.38, 0.01));
	A(P.steel, rod([0.46, y + 0.03, 0.3], [0.46, y + 0.45, 0.4], 0.006, 6));
	// flexible nozzle, flow-through brush, pump and the TEILEWASCHER label
	const pts = [[0.34, y + 0.03, 0.24], [0.34, y + 0.32, 0.22], [0.26, y + 0.42, 0.1], [0.12, y + 0.36, -0.02], [0.05, y + 0.2, -0.05]];
	A(P.steel, tube(pts, 0.013, 8, 24)); for (let i = 1; i < 14; i++) { const t = i / 14; const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))); const p = c.getPoint(t), q = c.getTangent(t); const g = new THREE.TorusGeometry(0.0145, 0.003, 4, 10); g.lookAt(q); A(P.steel, g.translate(p.x, p.y, p.z)); }
	A(P.brass, cyl(0.012, 0.008, 0.04, 10).translate(0.05, y + 0.17, -0.05));
	A(E.hdpeBlue, rbox(-0.26, by + 0.08, -0.12, 0.02, by + 0.12, -0.06, 0.012)); A(P.black, rbox(-0.08, by + 0.07, -0.12, 0.02, by + 0.09, -0.06, 0.006));
	A(P.dark, rbox(-0.47, 0.1, 0.32, -0.25, 0.32, 0.42, 0.02)); A(P.dark, cyl(0.07, 0.07, 0.12, 16, 'x').translate(-0.36, 0.22, 0.43));
	A(P.black, tube([[-0.3, 0.3, 0.42], [-0.3, 0.6, 0.42], [0.34, 0.74, 0.36], [0.34, y + 0.03, 0.26]], 0.012, 6, 16));
	if (signMat) A(signMat, new THREE.PlaneGeometry(0.4, 0.1).rotateY(Math.PI).translate(-0.17, 0.42, -0.337));
	A(P.ledG, boxMM(0.36, 0.6, -0.338, 0.39, 0.62, -0.333));
}

// ---------------------------------------------------------------- dished steel road wheel, axis along x through 0
export function roadWheel(A, P, Rr = 0.27, w = 0.12, { rim = P.rubber, disc = P.olive } = {}) {
	A(rim, latheO([[Rr * 0.83, -w / 2], [Rr - 0.012, -w / 2], [Rr, -w / 2 + 0.012], [Rr, w / 2 - 0.012], [Rr - 0.012, w / 2], [Rr * 0.83, w / 2]], 32, 'x'));
	A(disc, latheO([[Rr * 0.86, w * 0.34], [Rr * 0.7, w * 0.22], [Rr * 0.45, w * 0.24], [Rr * 0.32, w * 0.4], [Rr * 0.3, w * 0.42], [0, w * 0.42]], 32, 'x'));
	A(disc, latheO([[Rr * 0.86, -w * 0.34], [Rr * 0.7, -w * 0.22], [Rr * 0.45, -w * 0.24], [Rr * 0.32, -w * 0.4], [Rr * 0.3, -w * 0.42], [0, -w * 0.42]], 32, 'x'));
	A(disc, latheO([[Rr * 0.86, -w * 0.36], [Rr * 0.86, w * 0.36], [Rr * 0.84, w * 0.36], [Rr * 0.84, -w * 0.36]], 32, 'x'));
	A(P.dark, latheO([[0, w * 0.62], [Rr * 0.12, w * 0.62], [Rr * 0.16, w * 0.55], [Rr * 0.18, w * 0.42]], 18, 'x'));
	for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; A(P.steel, cyl(Rr * 0.03, Rr * 0.03, 0.02, 6, 'x').translate(w * 0.43, Math.cos(a) * Rr * 0.24, Math.sin(a) * Rr * 0.24)); }
	for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; A(P.steel, cyl(Rr * 0.022, Rr * 0.022, 0.012, 6, 'x').translate(w * 0.34, Math.cos(a) * Rr * 0.8, Math.sin(a) * Rr * 0.8)); }
}

// ---------------------------------------------------------------- spill kit bin (front +z) and wheelie bin (front +z, wheels at the back)
export function spillBin(A, P, signMat) {
	const E = extra();
	A(E.hdpeYellow, prismZY([[-0.3, 0.06], [0.3, 0.06], [0.34, 0.74], [-0.33, 0.74]], -0.42, 0.42, 0.03));
	A(E.hdpeYellow, rbox(-0.46, 0.72, -0.37, 0.46, 0.77, 0.38, 0.02));
	A(P.dark, rbox(-0.45, 0.77, -0.36, 0.45, 0.82, 0.37, 0.03)); A(P.dark, rbox(-0.3, 0.82, -0.25, 0.3, 0.84, 0.25, 0.02));
	for (const s of [-1, 1]) A(P.dark, tube([[s * 0.45, 0.62, -0.12], [s * 0.49, 0.63, -0.1], [s * 0.49, 0.63, 0.1], [s * 0.45, 0.62, 0.12]], 0.012, 6, 10));
	for (const s of [-1, 1]) { A(E.tyre, latheO([[0.03, -0.025], [0.065, -0.025], [0.07, 0], [0.065, 0.025], [0.03, 0.025]], 16, 'x').translate(s * 0.4, 0.07, -0.3)); }
	A(P.steel, rod([-0.44, 0.07, -0.3], [0.44, 0.07, -0.3], 0.01, 6));
	for (const [px, pz] of [[-0.38, 0.28], [0.38, 0.28]]) A(P.rubber, cyl(0.03, 0.03, 0.06, 10).translate(px, 0.03, pz));
	if (signMat) A(signMat, new THREE.PlaneGeometry(0.5, 0.18).rotateX(-0.06).translate(0, 0.5, 0.342));
	A(P.white, boxMM(-0.3, 0.2, 0.31, 0.3, 0.3, 0.315).rotateX(-0.06));
}
export function wheelieBin(A, P, body) {
	const E = extra();
	A(body, prismZY([[-0.24, 0.06], [0.2, 0.06], [0.27, 0.87], [-0.27, 0.87]], -0.22, 0.22, 0.02));
	A(body, rbox(-0.255, 0.86, -0.3, 0.255, 0.9, 0.3, 0.015));
	A(body, rbox(-0.262, 0.9, -0.31, 0.262, 0.935, 0.315, 0.02)); A(body, rbox(-0.2, 0.92, 0.28, 0.2, 0.935, 0.33, 0.01));
	for (const s of [-1, 1]) A(body, rbox(s * 0.2 - 0.03, 0.85, -0.36, s * 0.2 + 0.03, 0.9, -0.29, 0.01));
	A(body, rod([-0.2, 0.88, -0.35], [0.2, 0.88, -0.35], 0.016, 10));
	for (const s of [-1, 1]) { A(E.tyre, latheO([[0.04, -0.025], [0.09, -0.025], [0.1, 0], [0.09, 0.025], [0.04, 0.025]], 18, 'x').translate(s * 0.26, 0.1, -0.24)); A(P.grey, cyl(0.045, 0.045, 0.052, 12, 'x').translate(s * 0.26, 0.1, -0.24)); }
	A(P.steel, rod([-0.29, 0.1, -0.24], [0.29, 0.1, -0.24], 0.01, 6)); A(body, rbox(-0.2, 0.0, 0.14, 0.2, 0.07, 0.22, 0.015));
}

// ---------------------------------------------------------------- folding engine hoist (legs toward -z, mast at z 0.38)
export function engineHoist(A, P) {
	for (const s of [-1, 1]) { A(P.red, rbox(s * 0.45 - 0.04, 0.08, -0.92, s * 0.45 + 0.04, 0.16, 0.42, 0.008)); caster(A, P, s * 0.45, -0.85, 0.03); caster(A, P, s * 0.45, 0.34, 0.03); A(P.black, rbox(s * 0.45 - 0.035, 0.085, -0.935, s * 0.45 + 0.035, 0.155, -0.915, 0.006)); }
	A(P.red, rbox(-0.5, 0.08, 0.32, 0.5, 0.18, 0.44, 0.008));
	A(P.red, rbox(-0.06, 0.18, 0.32, 0.06, 1.74, 0.44, 0.01)); A(P.red, rbox(-0.08, 1.7, 0.3, 0.08, 1.78, 0.46, 0.01));
	for (const s of [-1, 1]) { A(P.red, rod([s * 0.42, 0.16, 0.02], [s * 0.05, 0.75, 0.36], 0.022, 8)); A(P.steel, cyl(0.012, 0.012, 0.1, 8, 'x').translate(s * 0.45, 0.12, 0.38)); }
	// boom with adjustment holes and an extension, pivot pin at the mast head
	const p0 = new THREE.Vector3(0, 1.72, 0.38), tip = new THREE.Vector3(0, 1.22, -1.0); const dir = tip.clone().sub(p0); const L = dir.length(); dir.normalize();
	const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir); const B = (g) => g.applyQuaternion(q).translate(p0.x, p0.y, p0.z);
	A(P.red, B(rbox(-0.05, -0.06, -0.06, 0.05, 0.06, L * 0.78, 0.01))); A(P.redDark, B(rbox(-0.038, -0.045, L * 0.7, 0.038, 0.045, L + 0.06, 0.008)));
	for (let i = 0; i < 5; i++) for (const s of [-1, 1]) A(P.black, B(cyl(0.012, 0.012, 0.004, 10, 'x').translate(s * 0.051, 0, L * 0.42 + i * 0.07)));
	A(P.steel, B(cyl(0.012, 0.012, 0.13, 10, 'x').translate(0, 0, L * 0.74))); A(P.steel, cyl(0.016, 0.016, 0.16, 10, 'x').translate(0, 1.72, 0.38));
	// hydraulic ram with the pump bar and release knob
	const pm = p0.clone().addScaledVector(dir, L * 0.45); const base = new THREE.Vector3(0, 0.55, 0.26); const mid = base.clone().lerp(pm, 0.62);
	A(P.dark, rod(base.toArray(), mid.toArray(), 0.045, 14)); A(P.chrome, rod(mid.toArray(), pm.toArray(), 0.024, 12));
	A(P.dark, rbox(-0.07, 0.46, 0.18, 0.07, 0.58, 0.32, 0.015)); A(P.red, rod([0.0, 0.62, 0.2], [0.0, 0.95, -0.02], 0.014, 8)); A(P.black, rod([0.0, 0.88, 0.02], [0.0, 0.98, -0.05], 0.02, 8));
	A(P.black, cyl(0.018, 0.018, 0.04, 10, 'x').translate(0.09, 0.5, 0.25));
	// chain and hook from the boom tip
	const tp = p0.clone().addScaledVector(dir, L + 0.02);
	for (let i = 0; i < 8; i++) { const g = new THREE.TorusGeometry(0.018, 0.0045, 5, 10).scale(1, 1.6, 1); if (i % 2) g.rotateY(Math.PI / 2); A(P.steel, g.translate(tp.x, tp.y - 0.06 - i * 0.045, tp.z)); }
	const hy = tp.y - 0.06 - 8 * 0.045; A(P.yellow, new THREE.TorusGeometry(0.045, 0.011, 6, 14, Math.PI * 1.5).rotateZ(Math.PI * 0.9).translate(tp.x, hy - 0.05, tp.z)); A(P.yellow, cyl(0.014, 0.014, 0.06, 8).translate(tp.x, hy + 0.0, tp.z));
}

// ---------------------------------------------------------------- piston compressor on a horizontal tank (tank along x, front +z)
export function compressor(A, P) {
	A(P.red, latheO([[0, -0.6], [0.18, -0.6], [0.26, -0.56], [0.295, -0.48], [0.3, -0.42], [0.3, 0.42], [0.295, 0.48], [0.26, 0.56], [0.18, 0.6], [0, 0.6]], 32, 'x').translate(0, 0.42, 0));
	for (const xx of [-0.42, 0.42]) A(P.redDark, new THREE.TorusGeometry(0.301, 0.004, 4, 32).rotateY(Math.PI / 2).translate(xx, 0.42, 0));
	for (const s of [-1, 1]) { A(P.dark, prismZY([[-0.24, 0.0], [0.24, 0.0], [0.17, 0.2], [-0.17, 0.2]], s * 0.4 - 0.035, s * 0.4 + 0.035, 0.008)); for (const zz of [-0.2, 0.2]) A(P.rubber, cyl(0.035, 0.035, 0.02, 10).translate(s * 0.4, 0.01, zz)); }
	A(P.brass, cyl(0.012, 0.012, 0.05, 8).translate(0.0, 0.1, 0.0)); A(P.red, rbox(0.0, 0.08, -0.01, 0.06, 0.09, 0.01, 0.003));
	A(P.dark, rbox(-0.52, 0.71, -0.22, 0.38, 0.73, 0.22, 0.006));
	// electric motor with cooling ribs and a fan cover
	A(P.blueDark, cyl(0.12, 0.12, 0.3, 22, 'x').translate(-0.3, 0.86, 0.05));
	for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; A(P.blueDark, boxMM(-0.44, -0.008, 0.115, -0.16, 0.008, 0.14).rotateX(a).translate(0, 0.86, 0.05)); }
	A(P.black, latheO([[0, -0.07], [0.1, -0.07], [0.125, -0.04], [0.125, 0.0]], 22, 'x').translate(-0.45, 0.86, 0.05));
	for (let i = 0; i < 4; i++) A(P.dark, new THREE.TorusGeometry(0.03 + i * 0.025, 0.003, 4, 20).rotateY(Math.PI / 2).translate(-0.521, 0.86, 0.05));
	A(P.dark, rbox(-0.36, 0.73, -0.06, -0.24, 0.78, 0.16, 0.01)); A(P.black, rbox(-0.32, 0.97, -0.02, -0.22, 1.02, 0.06, 0.01));
	// V twin pump: crankcase, finned cylinders and heads
	A(P.dark, rbox(0.05, 0.73, -0.12, 0.33, 0.86, 0.12, 0.02));
	for (const s of [-1, 1]) {
		const fins = []; for (let i = 0; i < 8; i++) fins.push([0.062, i * 0.022], [0.062, i * 0.022 + 0.008], [0.05, i * 0.022 + 0.011], [0.05, i * 0.022 + 0.02]);
		const c = (g) => g.rotateX(s * 0.4).translate(0.19, 0.84, s * 0.02);
		A(P.dark, c(latheO([[0, 0], [0.05, 0], ...fins, [0.05, 0.18], [0, 0.18]], 18)));
		A(P.alu, c(rbox(-0.075, 0.18, -0.075, 0.075, 0.23, 0.075, 0.012)));
	}
	// belt guard and pulleys on the wall side, pressure switch, gauges, regulator, safety valve, outlet
	A(P.red, rbox(-0.36, 0.72, -0.27, 0.24, 1.0, -0.17, 0.04, 3)); for (let i = 0; i < 8; i++) A(P.black, boxMM(-0.25 + i * 0.05, 0.78, -0.272, -0.235 + i * 0.05, 0.95, -0.268));
	A(P.dark, rbox(0.38, 0.72, 0.02, 0.5, 0.84, 0.16, 0.012)); A(P.red, cyl(0.02, 0.02, 0.03, 12).translate(0.44, 0.85, 0.09)); A(P.black, tube([[0.5, 0.75, 0.1], [0.58, 0.68, 0.12], [0.62, 0.3, 0.18], [0.7, 0.02, 0.3]], 0.008, 6, 12));
	A(P.chrome, latheO([[0, 0], [0.04, 0], [0.042, 0.008], [0.04, 0.022], [0, 0.024]], 18, 'z').translate(-0.2, 1.0, 0.205));
	A(P.chrome, latheO([[0, 0], [0.035, 0], [0.037, 0.008], [0.035, 0.02], [0, 0.022]], 18, 'z').translate(0.42, 0.62, 0.3));
	A(P.brass, rbox(0.36, 0.55, 0.26, 0.48, 0.62, 0.3, 0.01)); A(P.brass, cyl(0.015, 0.015, 0.06, 10, 'z').translate(0.5, 0.58, 0.31)); A(P.black, cyl(0.022, 0.022, 0.03, 10).translate(0.42, 0.66, 0.28));
	A(P.brass, cyl(0.018, 0.018, 0.06, 10).translate(0.0, 0.99, -0.1)); A(P.brass, new THREE.TorusGeometry(0.02, 0.004, 4, 10).rotateX(Math.PI / 2).translate(0.0, 1.03, -0.1));
	A(P.copper, tube([[0.19, 1.07, 0.03], [0.32, 1.06, 0.08], [0.44, 0.9, 0.12], [0.5, 0.7, 0.14]], 0.011, 6, 14));
	A(P.black, tube([[0.6, 0.48, 0.0], [0.7, 0.75, 0.0], [0.6, 0.92, 0.0]], 0.014, 8, 10)); A(P.black, rod([0.6, 0.92, -0.12], [0.6, 0.92, 0.12], 0.018, 8));
}

// ---------------------------------------------------------------- row of steel lockers with a slatted bench (front +z)
export function lockers(A, P, signFor, n = 6) {
	A(P.dark, rbox(-1.5, 0, -0.25, 1.5, 0.1, 0.25, 0.005));
	for (let i = 0; i < n; i++) {
		const x = -1.5 + i * 0.5, c = x + 0.24;
		A(P.greyLight, rbox(x + 0.005, 0.1, -0.25, x + 0.495, 1.9, 0.25, 0.008));
		A(P.grey, rbox(x + 0.02, 0.13, 0.245, x + 0.48, 1.87, 0.265, 0.008)); A(P.grey, rbox(x + 0.07, 0.5, 0.262, x + 0.43, 1.35, 0.27, 0.02));
		for (const [y0, nn] of [[1.58, 6], [0.2, 5]]) for (let v = 0; v < nn; v++) A(P.black, R(boxMM(-0.11, -0.006, -0.004, 0.11, 0.006, 0.004), 0.55, 0, 0).translate(c, y0 + v * 0.035, 0.268));
		for (const yy of [0.3, 1.0, 1.7]) A(P.steel, cyl(0.009, 0.009, 0.07, 8).translate(x + 0.025, yy, 0.268));
		A(P.black, rbox(x + 0.38, 0.92, 0.262, x + 0.44, 1.1, 0.268, 0.008)); A(P.chrome, rbox(x + 0.395, 0.97, 0.266, x + 0.425, 1.05, 0.28, 0.006));
		A(P.steel, new THREE.TorusGeometry(0.012, 0.0035, 4, 10, Math.PI).translate(x + 0.41, 1.13, 0.285));
		if (signFor) A(signFor(i), new THREE.PlaneGeometry(0.08, 0.06).translate(c, 1.45, 0.2705));
	}
	A(P.greyLight, rbox(-1.5, 1.9, -0.26, 1.5, 1.93, 0.27, 0.01));
	// bench: square tube frame with three wooden slats
	for (const x of [-1.2, 0, 1.2]) { for (const zz of [0.5, 0.7]) A(P.dark, rbox(x - 0.02, 0, zz - 0.02, x + 0.02, 0.4, zz + 0.02, 0.005)); A(P.dark, rbox(x - 0.02, 0.36, 0.46, x + 0.02, 0.4, 0.74, 0.005)); A(P.dark, rbox(x - 0.02, 0.06, 0.48, x + 0.02, 0.09, 0.72, 0.005)); }
	for (const zz of [0.5, 0.6, 0.7]) A(P.woodDark, rbox(-1.4, 0.4, zz - 0.04, 1.4, 0.44, zz + 0.04, 0.012));
}

// ---------------------------------------------------------------- corrugated sheet: u along the length, offset o outwards, v up
function corrug(u0, u1, v0, v1, map, out, pitch = 0.28, depth = 0.035) {
	const pts = []; for (let u = u0; u < u1 - 1e-6; u += pitch) { pts.push([u, 0], [u + pitch * 0.2, depth], [u + pitch * 0.5, depth], [u + pitch * 0.7, 0]); } pts.push([u1, 0]);
	const pos = []; const o = new THREE.Vector3(...out); const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
	const tri = (p, q, r) => { a.set(...p); b.set(...q); c.set(...r); n.subVectors(b, a).cross(c.clone().sub(a)); if (n.dot(o) < 0) pos.push(...p, ...r, ...q); else pos.push(...p, ...q, ...r); };
	for (let i = 0; i < pts.length - 1; i++) { const [ua, oa] = pts[i], [ub, ob] = pts[i + 1]; const p = map(ua, oa, v0), q = map(ub, ob, v0), r = map(ub, ob, v1), s = map(ua, oa, v1); tri(p, q, r); tri(p, r, s); }
	const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
// 20 ft container: length along x (-3.05..3.05), doors at +x, width z +-1.22, height 2.6
export function container(A, P, signMat) {
	const L = 3.05, Wd = 1.2, H = 2.6, body = P.green;
	A(body, boxMM(-L + 0.1, 0.12, -Wd + 0.04, L - 0.1, H - 0.12, Wd - 0.04));
	for (const s of [-1, 1]) A(body, corrug(-L + 0.12, L - 0.12, 0.14, H - 0.12, (u, o, v) => [u, v, s * (Wd - 0.04 + o)], [0, 0, s], 0.28, 0.04));
	A(body, corrug(-Wd + 0.1, Wd - 0.1, 0.14, H - 0.12, (u, o, v) => [-L + 0.06 - o, v, u], [-1, 0, 0], 0.28, 0.04));
	A(body, boxMM(-L + 0.1, H - 0.12, -Wd + 0.05, L - 0.1, H - 0.03, Wd - 0.05));
	for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
		const xa = sx > 0 ? L - 0.14 : -L, xb = xa + 0.14, za = sz > 0 ? Wd - 0.14 : -Wd, zb = za + 0.14;
		A(P.dark, rbox(xa, 0, za, xb, H, zb, 0.006));
		for (const yy of [0, H - 0.12]) {
			const ca = sx > 0 ? L - 0.18 : -L - 0.002, cz0 = sz > 0 ? Wd - 0.16 : -Wd - 0.002;
			A(P.dark, rbox(ca, yy, cz0, ca + 0.182, yy + 0.12, cz0 + 0.162, 0.008));
			A(P.black, boxMM(sx * (L + 0.003) - 0.004, yy + 0.035, sz * (Wd - 0.08) - 0.04, sx * (L + 0.003) + 0.004, yy + 0.085, sz * (Wd - 0.08) + 0.04));
		}
	}
	for (const sz of [-1, 1]) for (const yy of [0, H - 0.12]) A(body, rbox(-L + 0.14, yy, sz * Wd - (sz > 0 ? 0.1 : 0), L - 0.14, yy + 0.12, sz * Wd + (sz > 0 ? 0 : 0.1), 0.008));
	for (const sz of [-1, 1]) for (const xx of [-1.4, 1.4]) A(P.black, boxMM(xx - 0.18, 0.02, sz * Wd - 0.002, xx + 0.18, 0.1, sz * Wd + 0.002 * sz));
	// door end: two leaves, ribbed panels, four locking bars with cam keepers and handles, hinges
	for (const s of [-1, 1]) {
		const z0 = s > 0 ? 0.008 : -Wd + 0.14, z1 = s > 0 ? Wd - 0.14 : -0.008;
		A(body, rbox(L - 0.06, 0.12, z0, L - 0.02, H - 0.12, z1, 0.01));
		for (let i = 0; i < 5; i++) A(body, rbox(L - 0.025, 0.3 + i * 0.45, z0 + 0.04, L, 0.52 + i * 0.45, z1 - 0.04, 0.02));
		for (const bz of [(z0 + z1) / 2 - 0.18, (z0 + z1) / 2 + 0.18]) {
			A(P.steel, cyl(0.016, 0.016, H - 0.2, 10).translate(L + 0.03, H / 2, bz));
			for (const yy of [0.14, H - 0.14]) A(P.dark, rbox(L, yy - 0.04, bz - 0.04, L + 0.06, yy + 0.04, bz + 0.04, 0.008));
			for (const yy of [0.75, 1.9]) A(P.dark, rbox(L, yy - 0.02, bz - 0.025, L + 0.05, yy + 0.02, bz + 0.025, 0.005));
			A(P.steel, rod([L + 0.03, 1.1, bz], [L + 0.05, 1.1, bz + s * 0.22], 0.012, 6)); A(P.dark, rbox(L + 0.02, 1.07, bz + s * 0.2, L + 0.06, 1.14, bz + s * 0.24, 0.006));
		}
		for (const yy of [0.35, 1.3, 2.25]) A(P.dark, rbox(L - 0.02, yy, s * (Wd - 0.16) - 0.04, L + 0.04, yy + 0.1, s * (Wd - 0.16) + 0.04, 0.008));
	}
	A(P.black, boxMM(L - 0.025, 0.12, -0.008, L + 0.002, H - 0.12, 0.008));
	if (signMat) A(signMat, new THREE.PlaneGeometry(0.9, 0.22).rotateY(Math.PI / 2).translate(L + 0.003, 2.2, 0.6));
	A(P.white, new THREE.PlaneGeometry(0.2, 0.14).rotateY(Math.PI / 2).translate(L + 0.003, 1.6, -0.6));
}

// ---------------------------------------------------------------- guard hut: modular booth with a window band, door on +x, sign on -z
export function guardHut(A, P, signMat) {
	const Y2 = mats2(), E = extra();
	A(Y2.concrete, rbox(-1.32, 0, -1.12, 1.32, 0.14, 1.12, 0.02));
	A(Y2.cabin, rbox(-1.2, 0.14, -1.0, 1.2, 2.45, 1.0, 0.05, 3));
	for (const xx of [-0.6, 0.6]) for (const s of [-1, 1]) A(P.grey, boxMM(xx - 0.006, 0.15, s * 1.0 - 0.003, xx + 0.006, 2.44, s * 1.0 + 0.003));
	for (const zz of [-0.5, 0.5]) A(P.grey, boxMM(-1.203, 0.15, zz - 0.006, -1.197, 2.44, zz + 0.006));
	A(P.dark, rbox(-1.22, 0.14, -1.02, 1.22, 0.32, 1.02, 0.02));
	const win = (map, u0, u1) => {
		A(P.dark, map(rbox(u0, 1.02, -0.03, u1, 2.08, 0.025, 0.01)));
		A(E.glass, map(boxMM(u0 + 0.04, 1.08, 0.02, u1 - 0.04, 2.02, 0.03)));
		for (let u = u0 + (u1 - u0) / 3; u < u1 - 0.1; u += (u1 - u0) / 3) A(P.dark, map(boxMM(u - 0.02, 1.08, 0.02, u + 0.02, 2.02, 0.035)));
		A(P.alu, map(rbox(u0 - 0.03, 0.98, -0.01, u1 + 0.03, 1.02, 0.07, 0.008)));
	};
	win((g) => g.rotateY(Math.PI).translate(0, 0, -1.0), -0.95, 0.95);
	win((g) => g.rotateY(-Math.PI / 2).translate(-1.2, 0, 0), -0.75, 0.75);
	win((g) => g.translate(0, 0, 1.0).scale(1, 1, 1), 0.05, 0.95);
	// door on +x with a small window, handle and a light above, step
	A(P.dark, rbox(1.19, 0.32, -0.5, 1.23, 2.15, 0.45, 0.01)); A(P.grey, rbox(1.2, 0.34, -0.47, 1.24, 2.12, 0.42, 0.01));
	A(E.glass, boxMM(1.235, 1.45, -0.3, 1.245, 1.95, 0.25)); A(P.chrome, rbox(1.24, 1.0, 0.28, 1.27, 1.04, 0.38, 0.008)); A(P.chrome, cyl(0.015, 0.015, 0.02, 10, 'x').translate(1.25, 1.12, 0.33));
	A(P.dark, rbox(1.2, 2.25, -0.12, 1.3, 2.35, 0.12, 0.02)); A(P.lampOn, boxMM(1.28, 2.25, -0.1, 1.302, 2.26, 0.1).translate(0, 0, 0));
	A(Y2.concrete, rbox(1.32, 0, -0.55, 1.62, 0.13, 0.5, 0.01));
	// roof with overhang, fascia and gutter, air conditioner on the back wall
	A(P.dark, rbox(-1.4, 2.45, -1.2, 1.4, 2.62, 1.2, 0.02)); A(P.alu, rbox(-1.42, 2.52, -1.22, 1.42, 2.58, 1.22, 0.01));
	A(P.grey, cyl(0.04, 0.04, 2.8, 10, 'x').translate(0, 2.47, 1.24)); A(P.grey, cyl(0.03, 0.03, 2.45, 8).translate(1.36, 1.24, 1.24));
	A(P.white, rbox(-0.9, 1.95, 1.0, -0.2, 2.35, 1.22, 0.03)); for (let i = 0; i < 7; i++) A(P.dark, boxMM(-0.86 + i * 0.09, 2.0, 1.221, -0.82 + i * 0.09, 2.3, 1.224));
	if (signMat) A(signMat, new THREE.PlaneGeometry(0.7, 0.18).rotateY(Math.PI).translate(0, 2.3, -1.013));
}

// ---------------------------------------------------------------- floodlight mast head and base (mast frame: lights aim along local +z)
export function floodMast(A, P, height = 9.5) {
	const Y2 = mats2();
	A(Y2.concrete, rbox(-0.42, -0.05, -0.42, 0.42, 0.22, 0.42, 0.03));
	A(P.grey, latheO([[0, 0.22], [0.26, 0.22], [0.26, 0.25], [0.16, 0.26], [0.14, 0.32], [0, 0.32]], 20));
	for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; A(P.steel, cyl(0.022, 0.022, 0.07, 6).translate(Math.cos(a) * 0.2, 0.27, Math.sin(a) * 0.2)); }
	A(P.grey, latheO([[0, 0.3], [0.13, 0.3], [0.08, height], [0, height]], 16));
	A(P.dark, rbox(-0.05, 0.75, 0.095, 0.05, 1.1, 0.125, 0.01)); A(P.black, cyl(0.012, 0.012, height - 1.2, 6).translate(0.0, 1.1 + (height - 1.2) / 2, -0.11));
	A(P.grey, rbox(-0.75, height - 0.12, -0.06, 0.75, height - 0.02, 0.06, 0.012));
	for (const s of [-0.45, 0.45]) {
		const piv = new THREE.Vector3(s, height - 0.36, 0.06); const H = (g) => g.rotateX(0.95).translate(piv.x, piv.y, piv.z);
		A(P.dark, rod([s - 0.25, height - 0.12, 0.0], [s - 0.25, height - 0.36, 0.06], 0.012, 6)); A(P.dark, rod([s + 0.25, height - 0.12, 0.0], [s + 0.25, height - 0.36, 0.06], 0.012, 6));
		A(P.dark, H(rbox(-0.23, -0.16, -0.05, 0.23, 0.16, 0.05, 0.02)));
		for (let i = 0; i < 9; i++) A(P.dark, H(boxMM(-0.2 + i * 0.05 - 0.006, -0.14, -0.11, -0.2 + i * 0.05 + 0.006, 0.14, -0.05)));
		A(Y2.lens, H(boxMM(-0.2, -0.13, 0.05, 0.2, 0.13, 0.054)));
		for (const sx of [-1, 1]) A(P.steel, H(cyl(0.02, 0.02, 0.03, 10, 'x').translate(sx * 0.245, 0, 0)));
	}
}

// ---------------------------------------------------------------- bench vise: jaws parallel to the bench front, screw toward +x (front)
export function benchVise(A, P, x, y, z) {
	const Y2 = mats2(); const v = (g) => g.translate(x, y, z);
	A(Y2.cast, v(latheO([[0, 0], [0.085, 0], [0.09, 0.012], [0.08, 0.028], [0, 0.03]], 22)));
	A(P.black, v(cyl(0.012, 0.012, 0.05, 8, 'z').translate(0.0, 0.015, 0.1)));
	A(Y2.cast, v(rbox(-0.1, 0.03, -0.075, 0.06, 0.14, 0.075, 0.018))); A(Y2.cast, v(rbox(-0.14, 0.12, -0.05, -0.06, 0.16, 0.05, 0.01)));
	A(Y2.cast, v(rbox(0.04, 0.06, -0.1, 0.085, 0.19, 0.1, 0.01))); A(Y2.jaw, v(boxMM(0.085, 0.11, -0.095, 0.093, 0.185, 0.095)));
	A(Y2.cast, v(rbox(0.105, 0.06, -0.1, 0.17, 0.19, 0.1, 0.01))); A(Y2.jaw, v(boxMM(0.097, 0.11, -0.095, 0.105, 0.185, 0.095)));
	for (let i = 0; i < 8; i++) for (const xx of [0.093, 0.097]) A(P.black, v(boxMM(xx - 0.0008, 0.115 + i * 0.009, -0.094, xx + 0.0008, 0.118 + i * 0.009, 0.094)));
	A(P.dark, v(rbox(-0.06, 0.05, -0.035, 0.17, 0.09, 0.035, 0.008)));
	A(P.chrome, v(cyl(0.012, 0.012, 0.1, 10, 'x').translate(0.21, 0.09, 0))); A(Y2.cast, v(cyl(0.025, 0.025, 0.03, 12, 'x').translate(0.18, 0.09, 0)));
	A(P.chrome, v(rod([0.26, 0.09, -0.13], [0.26, 0.09, 0.11], 0.007, 8))); A(P.black, v(sphere(0.014, 0.26, 0.09, -0.135))); A(P.black, v(sphere(0.014, 0.26, 0.09, 0.115)));
}
// open-ended combination spanner hanging from a hook: ring end up, length l, centred at (x, y top, z), in the plane y-z
export function spanner(A, P, x, yTop, z, l) {
	const r = 0.01 + l * 0.04;
	A(P.chrome, new THREE.TorusGeometry(r, r * 0.38, 6, 16).rotateY(Math.PI / 2).translate(x, yTop - r, z));
	A(P.chrome, rbox(x - 0.004, yTop - l + r * 1.2, z - r * 0.45, x + 0.004, yTop - r * 1.6, z + r * 0.45, 0.003));
	A(P.chrome, prismZY([[z - r * 1.2, yTop - l - r * 0.2], [z - r * 0.4, yTop - l - r * 0.2], [z - r * 0.4, yTop - l + r * 0.8], [z + r * 0.4, yTop - l + r * 0.8], [z + r * 0.4, yTop - l - r * 0.2], [z + r * 1.2, yTop - l - r * 0.2], [z + r * 1.0, yTop - l + r * 1.4], [z, yTop - l + r * 1.9], [z - r * 1.0, yTop - l + r * 1.4]], x - 0.004, x + 0.004));
}
export function screwdriver(A, mat, P, x, y, z, l = 0.2) {
	A(mat, latheO([[0, 0], [0.012, 0], [0.014, 0.02], [0.013, 0.08], [0.009, 0.1], [0.004, 0.104], [0, 0.104]], 10).translate(x, y - 0.104, z));
	A(P.chrome, cyl(0.003, 0.003, l - 0.104, 6).translate(x, y - 0.104 - (l - 0.104) / 2, z));
}
