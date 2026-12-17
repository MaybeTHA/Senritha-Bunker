// Hall dressing, second pass: 12.8 cm ammunition (rack, crates, a brass bin and spent cases on the
// floor, a cutaway display), a spare engine on a stand, an office corner, floodlights on tripods,
// jerrycans, gas bottles, a spare track run, wall conduits, a blueprint, a chalkboard and posters.
// Everything is merged per material through the Kit from props.js; items get collision boxes.
import * as THREE from 'three';
import { boxMM, cyl, lathe, tube, place, rng, clamp } from './util.js';
import { Kit, palette } from './props.js';
import { v12, jerrycan, trackLink, rbox, latheO, rod } from './detailprops.js';
import { adder, roadWheel } from './detailprops2.js';

// ---------------------------------------------------------------- canvas textures
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(c, srgb = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

function planks(base, n, seed, worn = 0) {
	const w = 256, h = 256, c = cv(w, h), x = c.getContext('2d'); const r = rng(seed);
	x.fillStyle = base; x.fillRect(0, 0, w, h);
	const bh = h / n;
	for (let i = 0; i < n; i++) {
		const y0 = i * bh;
		x.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.08})`; x.fillRect(0, y0, w, bh);
		for (let k = 0; k < 26; k++) { x.strokeStyle = `rgba(${r() < 0.5 ? '40,25,10' : '255,240,210'},${0.05 + r() * 0.07})`; x.lineWidth = 1 + r() * 1.5; x.beginPath(); const yy = y0 + r() * bh; x.moveTo(0, yy); x.bezierCurveTo(w * 0.3, yy + (r() - 0.5) * 6, w * 0.7, yy + (r() - 0.5) * 6, w, yy + (r() - 0.5) * 4); x.stroke(); }
		if (r() < 0.6) { x.fillStyle = 'rgba(50,30,15,0.35)'; x.beginPath(); x.ellipse(r() * w, y0 + bh * (0.3 + r() * 0.4), 4 + r() * 5, 2 + r() * 2, 0, 0, 7); x.fill(); }
		x.fillStyle = 'rgba(15,10,5,0.75)'; x.fillRect(0, y0, w, 2);
		for (const nx of [10, w - 12]) { x.fillStyle = 'rgba(30,30,30,0.8)'; x.beginPath(); x.arc(nx, y0 + bh / 2, 2.2, 0, 7); x.fill(); }
	}
	if (worn) for (let k = 0; k < 140 * worn; k++) { x.fillStyle = `rgba(${150 + r() * 40},${115 + r() * 30},${70 + r() * 20},${0.4 + r() * 0.5})`; const s = 1 + r() * 7; x.fillRect(r() * w, r() * h, s * (1 + r() * 3), s); }
	const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

function stencil(lines, colour = 'rgba(235,228,205,0.9)', w = 512, h = 192) {
	const c = cv(w, h), x = c.getContext('2d'); x.fillStyle = colour; x.textAlign = 'center'; x.textBaseline = 'middle';
	const fs = h / (lines.length + 0.6);
	lines.forEach((l, i) => { x.font = `700 ${fs * (i === 0 ? 1 : 0.7)}px "Courier New", monospace`; x.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * fs, w - 30); });
	// stencil bridges and wear
	x.globalCompositeOperation = 'destination-out'; const r = rng(lines.join('').length);
	for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(0,0,0,${0.3 + r() * 0.7})`; x.fillRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 3); }
	return tex(c);
}

function blueprint() {
	const w = 1024, h = 576, c = cv(w, h), x = c.getContext('2d');
	x.fillStyle = '#1e3f6e'; x.fillRect(0, 0, w, h);
	x.strokeStyle = 'rgba(200,220,255,0.12)'; x.lineWidth = 1;
	for (let i = 0; i < w; i += 24) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); }
	for (let i = 0; i < h; i += 24) { x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); }
	x.strokeStyle = '#e8f0ff'; x.lineWidth = 3; x.fillStyle = '#e8f0ff';
	const S = 80, ox = 150, oy = 420; // 1 m = 80 px, ground line at oy
	const P = (z, y) => [ox + (z + 5) * S, oy - y * S];
	const poly = (pts) => { x.beginPath(); pts.forEach(([z, y], i) => { const [a, b] = P(z, y); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); x.stroke(); };
	poly([[-4.52, 0.98], [4.52, 0.98], [4.52, 1.36], [3.72, 1.94], [3.55, 2.06], [-3.81, 2.06], [-3.89, 1.94], [-4.52, 1.02]]);
	poly([[-3.64, 2.16], [0.7, 2.18], [0.93, 2.74], [0.8, 3.2], [0.4, 3.34], [-3.18, 3.34]]);
	poly([[0.9, 2.7], [5.55, 2.7], [5.55, 2.78], [0.9, 2.78]]);
	poly([[-4.6, 0.05], [4.6, 0.05], [4.75, 0.55], [4.4, 1.0], [-4.4, 1.0], [-4.75, 0.55]]);
	for (let i = 0; i < 12; i++) { const [a, b] = P(-3.9 + i * 0.71, 0.42); x.beginPath(); x.arc(a, b, 0.28 * S, 0, 7); x.stroke(); }
	x.lineWidth = 1.5; x.setLineDash([8, 6]);
	x.beginPath(); x.moveTo(...P(-4.52, -0.4)); x.lineTo(...P(4.52, -0.4)); x.stroke(); x.setLineDash([]);
	x.font = '600 22px "Courier New", monospace'; x.textAlign = 'center';
	x.fillText('10 090 mm', ...P(0, -0.6));
	x.textAlign = 'left'; x.font = '700 34px "Courier New", monospace';
	x.fillText('Pz.Kpfw. VIII MAUS', 40, 60); x.font = '500 20px "Courier New", monospace';
	x.fillText('SEITENANSICHT  |  MASSSTAB 1:20  |  BLATT 3 VON 14', 40, 92);
	x.strokeRect(w - 300, h - 120, 270, 95);
	x.fillText('WERKSTATT 3', w - 285, h - 90); x.fillText('INSTANDSETZUNG', w - 285, h - 62); x.fillText('GEPRÜFT: ______', w - 285, h - 36);
	return tex(c);
}

function chalkboard() {
	const w = 768, h = 512, c = cv(w, h), x = c.getContext('2d');
	x.fillStyle = '#26352b'; x.fillRect(0, 0, w, h);
	const r = rng(77); for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(255,255,255,${r() * 0.04})`; x.fillRect(r() * w, r() * h, 30 + r() * 120, 2 + r() * 8); }
	x.fillStyle = 'rgba(240,240,230,0.88)'; x.font = '700 44px "Comic Sans MS", "Segoe Print", cursive'; x.fillText('ARBEITSPLAN', 40, 70);
	x.font = '28px "Comic Sans MS", "Segoe Print", cursive';
	const lines = ['1  Sichtprüfung rundum', '2  Laufwerk abspritzen', '3  Motorraum entfetten', '4  Wanne und Turm', '5  Ketten und Laufrollen', '6  Innenraum saugen', '7  Feinarbeit mit Pinsel', '8  Polieren, Endkontrolle'];
	lines.forEach((l, i) => x.fillText(l, 50, 130 + i * 44, 400));
	x.strokeStyle = 'rgba(240,240,230,0.7)'; x.lineWidth = 3; x.beginPath(); x.moveTo(40, 88); x.lineTo(420, 88); x.stroke();
	x.fillText('Ketten: 2 x 48 Glieder', 470, 160, 280); x.fillText('Gewicht: 188 t', 470, 204, 280); x.fillText('Kran max. 20 t !', 470, 248, 280);
	x.strokeStyle = 'rgba(230,200,90,0.8)'; x.beginPath(); x.arc(560, 240, 70, 0.2, 2.6); x.stroke();
	return tex(c);
}

function poster(title, sub, bg, fg, seed) {
	const w = 384, h = 544, c = cv(w, h), x = c.getContext('2d'); const r = rng(seed);
	x.fillStyle = bg; x.fillRect(0, 0, w, h);
	x.fillStyle = fg; x.fillRect(24, 24, w - 48, 300);
	x.fillStyle = bg; x.globalAlpha = 0.85;
	for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(24 + r() * 300, 324); x.lineTo(60 + r() * 280, 60 + r() * 200); x.lineTo(80 + r() * 260, 324); x.fill(); }
	x.globalAlpha = 1; x.fillStyle = fg; x.textAlign = 'center';
	x.font = '800 46px "Barlow Condensed", Arial Narrow, sans-serif'; x.fillText(title, w / 2, 395, w - 40);
	x.font = '500 24px "Barlow Condensed", Arial Narrow, sans-serif'; sub.forEach((l, i) => x.fillText(l, w / 2, 440 + i * 30, w - 40));
	for (let i = 0; i < 1200; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,250,230'},${r() * 0.08})`; x.fillRect(r() * w, r() * h, 2, 2); }
	return tex(c);
}

function corkboard() {
	const w = 512, h = 384, c = cv(w, h), x = c.getContext('2d'); const r = rng(5);
	x.fillStyle = '#a2794b'; x.fillRect(0, 0, w, h);
	for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '70,45,20' : '200,160,110'},${0.25 + r() * 0.3})`; x.fillRect(r() * w, r() * h, 2, 2); }
	x.strokeStyle = '#5a3a1e'; x.lineWidth = 18; x.strokeRect(0, 0, w, h);
	for (let i = 0; i < 9; i++) {
		const pw = 70 + r() * 60, ph = 80 + r() * 70, px = 20 + r() * (w - pw - 40), py = 20 + r() * (h - ph - 40);
		x.save(); x.translate(px + pw / 2, py + ph / 2); x.rotate((r() - 0.5) * 0.2);
		x.fillStyle = ['#efe9d8', '#f3e6a8', '#ffffff', '#d8e6ef'][i % 4]; x.fillRect(-pw / 2, -ph / 2, pw, ph);
		x.fillStyle = 'rgba(40,40,40,0.55)'; for (let l = 0; l < 7; l++) x.fillRect(-pw / 2 + 8, -ph / 2 + 12 + l * 10, pw * (0.4 + r() * 0.45), 3);
		x.fillStyle = ['#c22', '#26c', '#2a2', '#ca2'][i % 4]; x.beginPath(); x.arc(0, -ph / 2 + 6, 5, 0, 7); x.fill(); x.restore();
	}
	return tex(c);
}

// ---------------------------------------------------------------- 12.8 cm ammunition (y up, base at 0)
const CASE = [[0, 0], [0.094, 0], [0.094, 0.012], [0.086, 0.018], [0.086, 0.8], [0.078, 0.84], [0.072, 0.87], [0, 0.87]];
const CASE_OPEN = [[0, 0], [0.094, 0], [0.094, 0.012], [0.086, 0.018], [0.086, 0.8], [0.078, 0.84], [0.072, 0.87], [0.067, 0.87], [0.073, 0.84], [0.081, 0.8], [0.081, 0.025], [0, 0.025]];
const SHOT = [[0, 0], [0.058, 0], [0.064, 0.012], [0.064, 0.3], [0.06, 0.37], [0.05, 0.44], [0.034, 0.5], [0.016, 0.54], [0, 0.56]];
const caseGeo = (open = false, seg = 16) => lathe(open ? CASE_OPEN : CASE, seg);
const shotGeo = (seg = 16) => lathe(SHOT, seg);
function shell(k, P, kind, x, y, z, rx = 0, ry = 0, rz = 0) {
	// kind: 'ap' black armour piercing, 'he' field grey high explosive, 'case' brass case, 'spent' empty case
	if (kind === 'case' || kind === 'spent') { k.add(P.brassOld || P.brass, place(caseGeo(kind === 'spent', kind === 'spent' ? 12 : 16), x, y, z, rx, ry, rz)); return; }
	k.add(kind === 'ap' ? P.black : P.olive, place(shotGeo(), x, y, z, rx, ry, rz));
	k.add(P.copper, place(cyl(0.066, 0.066, 0.03, 16).translate(0, 0.075, 0), x, y, z, rx, ry, rz));
	k.add(kind === 'ap' ? P.white : P.yellow, place(cyl(0.0645, 0.0645, 0.015, 16).translate(0, 0.24, 0), x, y, z, rx, ry, rz));
}

// ---------------------------------------------------------------- build
export function buildDecor(group, colliders, T, Q) {
	const P = palette(T); const k = new Kit(group, colliders); const r = rng(1234);
	// cartridge brass that has been handled and stored: dull, tarnished, darker streaks and finger marks
	{
		const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d'); const q = rng(77);
		x.fillStyle = '#b8954e'; x.fillRect(0, 0, 64, 256);
		for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(${60 + q() * 40 | 0},${45 + q() * 30 | 0},${20 + q() * 15 | 0},${0.08 + q() * 0.18})`; x.fillRect(q() * 64, q() * 256, 2 + q() * 10, 6 + q() * 60); }
		for (let i = 0; i < 14; i++) { x.fillStyle = 'rgba(70,90,60,0.12)'; x.beginPath(); x.ellipse(q() * 64, q() * 256, 3 + q() * 5, 4 + q() * 8, 0, 0, 7); x.fill(); }
		const g = x.createLinearGradient(0, 0, 0, 30); g.addColorStop(0, 'rgba(40,30,15,0.5)'); g.addColorStop(1, 'rgba(40,30,15,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 30);
		const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
		P.brassOld = new THREE.MeshStandardMaterial({ map: t, color: 0xd8c8a8, roughness: 0.42, metalness: 0.85 });
	}
	const lights = [];
	const M = (o) => new THREE.MeshStandardMaterial(o);
	const crateM = M({ map: planks('#5d6147', 4, 11, 0.6), roughness: 0.82 });
	const rawWood = M({ map: planks('#a07a50', 5, 12), roughness: 0.78 });
	const darkWood = M({ map: planks('#5a3e26', 6, 13), roughness: 0.6 });
	const velvet = M({ color: 0x5a1416, roughness: 0.95 });
	const decal = (t) => M({ map: t, transparent: true, alphaTest: 0.05, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2 });
	const stAP = decal(stencil(['12,8 cm Pzgr. 43', '2 Stck  |  KwK 44', 'Lieferung 4.45']));
	const stHE = decal(stencil(['12,8 cm Sprgr.', '2 Stck  |  KwK 44', 'Vorsicht']));
	const stCase = decal(stencil(['Hülse 12,8 cm', 'mit Ladung', 'Trocken lagern']));
	const ropeM = M({ color: 0x9a8a62, roughness: 0.95 });

	const crate = (x, z, ry, y, label, open = false) => {
		k.at(x, z, ry, y);
		const L = 1.0, W = 0.42, H = 0.32;
		if (!open) k.add(crateM, boxMM(-L / 2, 0, -W / 2, L / 2, H, W / 2));
		else {
			k.add(crateM, boxMM(-L / 2, 0, -W / 2, L / 2, 0.03, W / 2));
			for (const s of [-1, 1]) { k.add(crateM, boxMM(-L / 2, 0, s * W / 2 - 0.02, L / 2, H, s * W / 2)); k.add(crateM, boxMM(s * L / 2 - 0.02, 0, -W / 2, s * L / 2, H, W / 2)); }
			// cradles and two rounds inside
			for (const cx of [-0.3, 0.3]) k.add(rawWood, boxMM(cx - 0.02, 0.03, -W / 2 + 0.02, cx + 0.02, 0.1, W / 2 - 0.02));
			if (label === stCase) for (const cz of [-0.1, 0.1]) shell(k, P, 'case', -0.45, 0.12, cz, 0, 0, -Math.PI / 2);
			else for (const cz of [-0.1, 0.1]) shell(k, P, label === stAP ? 'ap' : 'he', -0.3, 0.12, cz, 0, 0, -Math.PI / 2);
		}
		for (const cx of [-L / 2 + 0.06, L / 2 - 0.06]) for (const s of [-1, 1]) k.add(P.dark, boxMM(cx - 0.03, 0.02, s * (W / 2 + 0.004) - 0.004, cx + 0.03, H - 0.02, s * (W / 2 + 0.004) + 0.004));
		for (const s of [-1, 1]) k.add(ropeM, place(new THREE.TorusGeometry(0.05, 0.008, 6, 12, Math.PI), s * (L / 2 + 0.01), H * 0.6, 0, 0, Math.PI / 2, Math.PI));
		if (!open) for (const s of [-1, 1]) k.plane(label, 0.7, 0.24, 0, H / 2, s * (W / 2 + 0.006), s > 0 ? 0 : Math.PI);
		k.col(-L / 2, 0, -W / 2, L / 2, H, W / 2, 'wood');
		return H;
	};

	// ---------------- 12.8 cm ammunition rack on the north wall
	{
		const x0 = 1.6, x1 = 7.6, za = -19.88, zb = -18.84;
		k.at(0, 0, 0);
		for (let i = 0; i <= 4; i++) { const x = x0 + i * (x1 - x0) / 4; for (const z of [za + 0.04, zb - 0.04]) k.box(P.olive, x - 0.035, 0, z - 0.035, x + 0.035, 2.45, z + 0.035); }
		const shelves = [0.18, 0.95, 1.7, 2.4];
		for (const y of shelves) { k.box(P.olive, x0, y - 0.05, za, x1, y, za + 0.06); k.box(P.olive, x0, y - 0.05, zb - 0.06, x1, y, zb); for (let i = 0; i < 12; i++) { const x = x0 + 0.1 + i * (x1 - x0 - 0.2) / 11; k.add(rawWood, boxMM(x - 0.04, y - 0.02, za, x + 0.04, y + 0.02, zb)); } }
		// bottom: brass cases lying, two layers
		for (let i = 0; i < 28; i++) { const x = x0 + 0.13 + (i % 14) * 0.42, ly = Math.floor(i / 14); shell(k, P, 'case', x + ly * 0.21, 0.2 + 0.095 + ly * 0.17, za + 0.06, Math.PI / 2, 0, 0); }
		// middle: AP and HE projectiles lying nose out
		for (let i = 0; i < 22; i++) { const x = x0 + 0.15 + i * 0.26; shell(k, P, i < 11 ? 'ap' : 'he', x, 0.97 + 0.066, za + 0.2, Math.PI / 2, 0, 0); }
		// upper: more projectiles standing in wooden blocks
		for (let i = 0; i < 20; i++) { const x = x0 + 0.17 + i * 0.29; k.add(rawWood, boxMM(x - 0.08, 1.72, za + 0.3, x + 0.08, 1.78, za + 0.46)); shell(k, P, i % 3 ? 'he' : 'ap', x, 1.78, za + 0.38); }
		// top: crates
		for (let i = 0; i < 4; i++) crate(x0 + 0.75 + i * 1.5, za + 0.52, 0, 2.42, [stAP, stHE, stCase, stAP][i]);
		k.at(0, 0, 0);
		k.plane(P.sign(['MUNITION', '12,8 cm KwK 44', 'KEIN OFFENES FEUER'], { bg: '#e8c21a', fg: '#141414', w: 512, h: 256 }), 1.2, 0.6, (x0 + x1) / 2, 3.35, -19.93, 0);
		k.col(x0 - 0.05, 0, za, x1 + 0.05, 2.8, zb + 0.05);
	}

	// ---------------- crate stacks in front of the rack and elsewhere
	{
		const stacks = [[2.4, -16.4, 0.05, 3], [3.6, -16.5, -0.04, 2], [5.0, -16.3, 0.12, 1], [6.4, -16.2, -0.08, 2], [-9.3, -13.1, 1.5, 2], [-8.6, -12.2, 1.62, 1], [9.2, -13.6, 0.3, 2], [-6.2, 16.6, 0.1, 2]];
		const labels = [stAP, stHE, stCase];
		for (const [x, z, ry, n] of stacks) {
			let y = 0;
			for (let i = 0; i < n; i++) { const off = (r() - 0.5) * 0.06; crate(x + off * Math.cos(ry), z + off, ry + (r() - 0.5) * 0.06, y, labels[(i + Math.round(x)) & 1 ? 1 : (i % 3)]); y += 0.32; }
		}
		// open crates with rounds showing, lids leaning against them
		crate(5.0, -16.3, 0.12, 0.32, stAP, true);
		crate(7.3, -15.4, -0.4, 0, stCase, true);
		k.at(7.3, -15.4, -0.4); const lid = boxMM(-0.5, 0, -0.012, 0.5, 0.42, 0.012); place(lid, 0, 0, 0.32, -0.25, 0, 0); k.add(crateM, lid);
		k.at(5.0, -16.3, 0.12); const lid2 = boxMM(-0.5, 0, -0.012, 0.5, 0.42, 0.012); place(lid2, 0, 0, -0.32, 0.22, 0, 0); k.add(crateM, lid2);
	}

	// ---------------- spent brass: a bin full of cases and cases scattered over the floor
	{
		k.at(8.3, -17.6, 0.2);
		k.add(rawWood, boxMM(-0.55, 0, -0.42, 0.55, 0.08, 0.42));
		for (const s of [-1, 1]) { k.add(rawWood, boxMM(-0.55, 0.08, s * 0.42 - 0.03, 0.55, 0.62, s * 0.42)); k.add(rawWood, boxMM(s * 0.55 - 0.03, 0.08, -0.42, s * 0.55, 0.62, 0.42)); }
		for (let i = 0; i < 24; i++) { const cx = -0.42 + (i % 6) * 0.17, cz = -0.28 + Math.floor(i / 6) * 0.19; shell(k, P, 'spent', cx + (r() - 0.5) * 0.02, -0.2 + r() * 0.04, cz, (r() - 0.5) * 0.15, 0, (r() - 0.5) * 0.15); }
		k.plane(P.sign(['LEERHÜLSEN', 'NUR LEERGUT'], { bg: '#c8a878', fg: '#2a2a2a', w: 256, h: 128 }), 0.5, 0.25, 0, 0.4, 0.43, 0);
		k.col(-0.56, 0, -0.43, 0.56, 0.62, 0.43, 'wood');
		k.at(0, 0, 0);
		// scattered cases: each one is a capsule on the floor; reject spots that touch another case or any prop
		const keep = [];
		for (const it of k.items) for (const g of it.cols) { g.computeBoundingBox(); keep.push(g.boundingBox.clone().expandByScalar(0.08)); }
		for (const c of colliders) { if (!c.geometry) continue; c.updateWorldMatrix(true, false); c.geometry.computeBoundingBox(); const b = c.geometry.boundingBox.clone().applyMatrix4(c.matrixWorld); if (b.min.y < 0.5 && b.max.y > 0.02) keep.push(b.expandByScalar(0.08)); }
		const placed = []; // [x0,z0,x1,z1]
		const segD = (a, b) => { // min distance between two 2D segments
			const pd = (px, pz, s) => { const dx = s[2] - s[0], dz = s[3] - s[1]; const t = clamp(((px - s[0]) * dx + (pz - s[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(px - s[0] - dx * t, pz - s[1] - dz * t); };
			const o = (ax, az, bx, bz, cx, cz) => Math.sign((bx - ax) * (cz - az) - (bz - az) * (cx - ax));
			if (o(a[0], a[1], a[2], a[3], b[0], b[1]) * o(a[0], a[1], a[2], a[3], b[2], b[3]) < 0 && o(b[0], b[1], b[2], b[3], a[0], a[1]) * o(b[0], b[1], b[2], b[3], a[2], a[3]) < 0) return 0;
			return Math.min(pd(a[0], a[1], b), pd(a[2], a[3], b), pd(b[0], b[1], a), pd(b[2], b[3], a));
		};
		const hitsProp = (sg) => { for (let t = 0; t <= 1; t += 0.25) { const x = sg[0] + (sg[2] - sg[0]) * t, z = sg[1] + (sg[3] - sg[1]) * t; for (const b of keep) if (x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z) return true; } return false; };
		// spent cases are collected: a pallet of them stood upright and strapped, a few left lying by the bin
		{
			k.at(5.2, -13.9, 0.08);
			const pw = 1.2, pd = 0.8;
			for (const z of [-pd / 2, 0, pd / 2 - 0.1]) k.add(rawWood, boxMM(-pw / 2, 0, z, pw / 2, 0.1, z + 0.1));
			for (let i = 0; i < 7; i++) { const x0 = -pw / 2 + i * (pw - 0.1) / 6; k.add(rawWood, boxMM(x0, 0.1, -pd / 2, x0 + 0.1, 0.122, pd / 2)); }
			for (const x0 of [-pw / 2, -0.05, pw / 2 - 0.1]) k.add(rawWood, boxMM(x0, 0.122, -pd / 2, x0 + 0.1, 0.144, pd / 2));
			for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) shell(k, P, 'spent', -0.48 + i * 0.19 + (j % 2) * 0.02, 0.144, -0.29 + j * 0.19, (r() - 0.5) * 0.02, r() * 6, (r() - 0.5) * 0.02);
			const band = P.dark; for (const y of [0.35, 0.7]) { k.add(band, boxMM(-0.6, y, -0.39, 0.6, y + 0.025, -0.385)); k.add(band, boxMM(-0.6, y, 0.385, 0.6, y + 0.025, 0.39)); k.add(band, boxMM(-0.6, y, -0.39, -0.595, y + 0.025, 0.39)); k.add(band, boxMM(0.595, y, -0.39, 0.6, y + 0.025, 0.39)); }
			for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.add(P.steel, boxMM(sx * 0.6 - 0.02, 0.144, sz * 0.39 - 0.02, sx * 0.6 + 0.02, 0.9, sz * 0.39 + 0.02).translate(-sx * 0.0, 0, 0));
			k.plane(P.sign(['LEERHÜLSEN 12,8 cm', '24 STÜCK'], { bg: '#c8a878', fg: '#2a2a2a', w: 256, h: 128 }), 0.34, 0.17, 0, 0.5, 0.41, 0);
			k.col(-0.62, 0, -0.42, 0.62, 0.92, 0.42, 'wood');
			k.at(0, 0, 0);
		}
		const zones = [[7.2, 9.6, -16.4, -15.2, 3], [5.8, 8.8, 8.3, 10.0, 1]];
		for (const [xa, xb, za, zb, n] of zones) for (let i = 0; i < n; i++) {
			for (let tries = 0; tries < 40; tries++) {
				const x = xa + r() * (xb - xa), z = za + r() * (zb - za), a = r() * Math.PI * 2, lying = r() < 0.9;
				const sg = lying ? [x, z, x - Math.cos(a) * 0.87, z + Math.sin(a) * 0.87] : [x, z, x, z];
				if (hitsProp(sg) || placed.some((o) => segD(sg, o) < 0.21)) continue;
				placed.push(sg);
				if (lying) shell(k, P, 'spent', x, 0.086, z, 0, a, Math.PI / 2 + (r() - 0.5) * 0.04);
				else shell(k, P, 'spent', x, 0, z, 0, a, 0);
				break;
			}
		}
	}

	// ---------------- cutaway display: full round, sectioned projectile and case, rope barrier
	{
		const cx = -6.2, cz = 14.2;
		k.at(cx, cz, Math.PI);
		k.add(darkWood, boxMM(-0.95, 0, -0.35, 0.95, 0.78, 0.35));
		k.add(darkWood, boxMM(-1.0, 0.78, -0.4, 1.0, 0.82, 0.4)); k.add(velvet, boxMM(-0.94, 0.82, -0.34, 0.94, 0.83, 0.34));
		k.add(darkWood, boxMM(-1.0, 0, -0.4, 1.0, 0.06, 0.4));
		for (const x of [-0.6, -0.05, 0.35, 0.7]) k.add(P.brass, boxMM(x - 0.02, 0.83, -0.08, x + 0.02, 0.9, 0.08));
		// sectioned case and projectile, cut face toward the visitor (+z local)
		const half = (pts, mat, x, y, z) => { const g = new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), 20, Math.PI / 2, Math.PI); place(g, x, y, z, 0, 0, -Math.PI / 2); k.add(mat, g); };
		const face = (pts, mat, x, y, z, dz) => {
			const s = new THREE.Shape(); pts.forEach(([a, b], i) => (i ? s.lineTo(b, a) : s.moveTo(b, a))); for (let i = pts.length - 1; i >= 0; i--) s.lineTo(pts[i][1], -pts[i][0]);
			const g = new THREE.ShapeGeometry(s); place(g, x, y, z + dz, 0, 0, 0); k.add(mat, g);
		};
		const yC = 0.9 + 0.094;
		half(CASE, P.brass, -0.95 + 0.04, yC, 0); face(CASE, P.brass, -0.91, yC, 0, 0.001);
		face([[0, 0.03], [0.078, 0.03], [0.078, 0.79], [0.064, 0.85], [0, 0.85]], M({ map: planks('#b89a58', 16, 21), roughness: 0.9 }), -0.91, yC, 0, 0.003);
		const yS = 0.9 + 0.064;
		half(SHOT, P.olive, 0.25, yS, 0); face(SHOT, P.olive, 0.25, yS, 0, 0.001);
		face([[0, 0.04], [0.048, 0.04], [0.048, 0.3], [0.04, 0.38], [0.022, 0.46], [0, 0.48]], M({ color: 0xd6b83a, roughness: 0.8 }), 0.25, yS, 0, 0.003);
		face([[0, 0.48], [0.022, 0.46], [0.012, 0.53], [0, 0.55]], P.alu, 0.25, yS, 0, 0.004);
		k.add(P.copper, place(new THREE.CylinderGeometry(0.066, 0.066, 0.03, 20, 1, false, Math.PI / 2, Math.PI), 0.25 + 0.075, yS, 0, 0, 0, -Math.PI / 2));
		// complete round standing at the end of the plinth
		shell(k, P, 'case', 0.9, 0.83, -0.18); shell(k, P, 'ap', 0.62, 0.83, -0.2);
		k.plane(P.sign(['12,8 cm KwK 44', 'SCHNITTMODELL'], { bg: '#e9e2cc', fg: '#2a2218', w: 512, h: 256 }), 0.62, 0.31, -0.1, 0.62, 0.356, 0);
		k.col(-1.0, 0, -0.4, 1.0, 1.2, 0.4, 'wood');
		// rope barrier
		k.at(cx, cz, 0);
		const posts = [[-1.5, -1.0], [1.5, -1.0], [1.5, 1.0], [-1.5, 1.0]];
		for (const [px, pz] of posts) { k.cyl(P.brass, 0.018, 0.92, px, 0.46, pz, 'y', 10); k.cyl(P.brass, 0.16, 0.04, px, 0.02, pz, 'y', 18); k.add(P.brass, place(new THREE.SphereGeometry(0.035, 10, 8), px, 0.95, pz)); }
		for (let i = 0; i < 3; i++) { const [ax, az] = posts[i], [bx, bz] = posts[i + 1]; const pts = []; for (let t = 0; t <= 8; t++) { const u = t / 8; pts.push([ax + (bx - ax) * u, 0.88 - Math.sin(u * Math.PI) * 0.14, az + (bz - az) * u]); } k.tube(velvet, pts, 0.016, 6, 20); }
		k.col(-1.55, 0, -1.05, 1.55, 1.0, 1.05);
	}

	// ---------------- spare MB 509 engine on a stand
	{
		k.at(10.4, 0.9, Math.PI / 2);
		for (const s of [-1, 1]) { k.box(P.red, -0.9, 0.0, s * 0.42 - 0.04, 0.9, 0.08, s * 0.42 + 0.04); caster(k, P, -0.82, s * 0.42); caster(k, P, 0.82, s * 0.42); }
		for (const x of [-0.86, 0.9]) k.box(P.red, x - 0.04, 0.0, -0.42, x + 0.04, 0.08, 0.42);
		v12(k, P);
		k.plane(P.sign(['MB 509  V12', 'ERSATZMOTOR  |  ÜBERHOLUNG'], { bg: '#e9e2cc', fg: '#2a2218', w: 512, h: 192 }), 0.5, 0.19, 0, 0.3, 0.465, 0);
		// drip tray
		k.box(P.dark, -0.7, 0.0, -0.35, 0.7, 0.04, 0.35);
		k.col(-0.92, 0, -0.5, 0.92, 1.5, 0.5);
	}

	// ---------------- office corner on the east wall: desk, chair, filing cabinet, radio, lamp
	{
		k.at(13.95, 10.8, -Math.PI / 2);
		// desk: thick top with a rounded edge, drawer pedestal, panel leg, modesty board, kick plinth
		k.add(darkWood, rbox(-0.8, 0.735, -0.4, 0.8, 0.78, 0.4, 0.012));
		k.add(darkWood, rbox(0.28, 0.06, -0.38, 0.76, 0.735, 0.37, 0.008)); k.add(P.woodDark, boxMM(0.29, 0.0, -0.36, 0.75, 0.06, 0.35));
		for (let i = 0; i < 3; i++) { const y0 = 0.08 + i * 0.215; k.add(darkWood, rbox(0.3, y0, 0.36, 0.74, y0 + 0.2, 0.385, 0.006)); k.add(P.brass, tube([[0.46, y0 + 0.12, 0.385], [0.47, y0 + 0.12, 0.405], [0.55, y0 + 0.12, 0.405], [0.56, y0 + 0.12, 0.385]], 0.007, 6, 8)); k.box(P.brass, 0.49, y0 + 0.155, 0.385, 0.53, y0 + 0.175, 0.388); }
		k.add(darkWood, rbox(-0.78, 0.0, -0.38, -0.72, 0.735, 0.37, 0.008)); k.add(darkWood, boxMM(-0.72, 0.3, -0.36, 0.28, 0.7, -0.33));
		k.add(darkWood, rbox(-0.7, 0.66, 0.3, 0.26, 0.735, 0.37, 0.006)); k.box(P.brass, -0.25, 0.69, 0.37, -0.19, 0.7, 0.385);
		// typewriter
		k.box(P.black, -0.35, 0.78, -0.05, 0.0, 0.88, 0.2); k.cyl(P.black, 0.035, 0.42, -0.175, 0.9, -0.02, 'x', 14); k.box(P.white, -0.3, 0.88, -0.06, -0.05, 1.0, -0.055);
		for (let i = 0; i < 4; i++) for (let j = 0; j < 9; j++) k.cyl(P.white, 0.008, 0.01, -0.33 + j * 0.035, 0.885 + i * 0.012, 0.18 - i * 0.04, 'y', 6);
		// papers, folder, mug, field radio
		for (let i = 0; i < 4; i++) k.plane(P.white, 0.21, 0.297, 0.15 + i * 0.03, 0.782 + i * 0.001, 0.05 + i * 0.02, 0.2 * i, -Math.PI / 2);
		k.box(P.olive, -0.75, 0.78, -0.35, -0.4, 0.82, -0.05);
		k.cyl(P.white, 0.04, 0.09, 0.62, 0.825, 0.2, 'y', 14);
		k.box(P.olive, 0.25, 0.78, -0.36, 0.7, 1.05, -0.1); k.plane(P.gauge('MHz'), 0.1, 0.1, 0.38, 0.95, -0.099, 0); for (const x of [0.5, 0.6]) k.cyl(P.black, 0.02, 0.03, x, 0.9, -0.09, 'z', 10); k.cyl(P.steel, 0.004, 0.9, 0.65, 1.5, -0.3, 'y', 4);
		// desk lamp
		k.cyl(P.dark, 0.08, 0.02, -0.6, 0.79, 0.25, 'y', 16); k.tube(P.dark, [[-0.6, 0.8, 0.25], [-0.6, 1.1, 0.2], [-0.45, 1.25, 0.1]], 0.01, 6, 10);
		k.add(P.green, place(lathe([[0.02, 0], [0.09, -0.08], [0.095, -0.09], [0.0, -0.02]], 16), -0.42, 1.27, 0.08, 0.4, 0, 0));
		k.add(P.lampOn, place(new THREE.CircleGeometry(0.085, 16).rotateX(Math.PI / 2), -0.42, 1.19, 0.11, 0.4, 0, 0));
		// chair
		k.at(13.15, 10.8, Math.PI / 2);
		// bentwood office chair: dished seat, splayed tapered legs with a ring stretcher, curved back rail and spindles
		k.add(darkWood, latheO([[0, 0.45], [0.2, 0.45], [0.215, 0.46], [0.215, 0.48], [0.19, 0.49], [0.1, 0.475], [0, 0.47]], 24));
		for (const [px, pz] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]]) k.add(darkWood, tube([[px, 0.45, pz], [px * 1.3, 0.2, pz * 1.3], [px * 1.45, 0, pz * 1.45]], 0.018, 8, 6));
		k.add(darkWood, new THREE.TorusGeometry(0.235, 0.01, 6, 24).rotateX(Math.PI / 2).translate(0, 0.18, 0));
		k.add(darkWood, new THREE.TorusGeometry(0.21, 0.022, 8, 20, Math.PI * 0.9).rotateX(Math.PI / 2).rotateY(Math.PI * 0.95).translate(0, 0.88, 0.02));
		for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) { const x = Math.sin(a) * 0.2, z = -Math.cos(a) * 0.2 + 0.02; k.add(darkWood, rod([x * 0.92, 0.48, z * 0.92], [x, 0.88, z], a === 0 ? 0.02 : 0.011, 8)); }
		k.col(-0.24, 0, -0.26, 0.24, 0.95, 0.24, 'wood');
		k.at(13.95, 10.8, -Math.PI / 2); k.col(-0.8, 0, -0.4, 0.8, 1.05, 0.4, 'wood');
		// filing cabinet
		k.at(14.65, 12.6, -Math.PI / 2);
		// steel four-drawer cabinet: rounded shell, plinth, inset drawer fronts with label frames and cup pulls
		k.add(P.olive, rbox(-0.25, 0.04, -0.32, 0.25, 1.32, 0.31, 0.015)); k.box(P.dark, -0.24, 0, -0.31, 0.24, 0.04, 0.3);
		for (let i = 0; i < 4; i++) { const y0 = 0.06 + i * 0.315; k.add(P.olive, rbox(-0.225, y0, 0.3, 0.225, y0 + 0.295, 0.325, 0.008)); k.box(P.chrome, -0.05, y0 + 0.21, 0.325, 0.05, y0 + 0.25, 0.328); k.box(P.white, -0.042, y0 + 0.217, 0.3282, 0.042, y0 + 0.243, 0.3285);
			k.add(P.chrome, latheO([[0.0, 0.0], [0.05, 0.0], [0.05, 0.004], [0.004, 0.022], [0, 0.022]], 4, 'z').scale(1.3, 0.35, 1).translate(0, y0 + 0.17, 0.325)); }
		k.add(P.chrome, cyl(0.012, 0.012, 0.01, 10, 'z').translate(0, 1.29, 0.31));
		k.col(-0.25, 0, -0.32, 0.25, 1.32, 0.35);
		if (Q.spotShadows) { const l = new THREE.PointLight(0xffc98a, 1.4, 4, 2); l.position.set(13.84, 1.1, 10.38); lights.push(l); }
	}

	// ---------------- floodlights on tripods aimed at the tank
	for (const [x, z, aimX, aimY, aimZ] of [[4.8, 5.4, 1.0, 1.6, 2.5], [-4.9, -4.3, -1.2, 1.5, -2.0], [-4.6, 3.0, -1.4, 1.2, 1.5]]) {
		const yaw = Math.atan2(aimX - x, aimZ - z);
		k.at(x, z, 0);
		for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; k.tube(P.yellow, [[Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5], [0, 1.2, 0]], 0.016, 6, 4); k.cyl(P.rubber, 0.03, 0.03, Math.sin(a) * 0.5, 0.015, Math.cos(a) * 0.5, 'y', 8); }
		k.cyl(P.dark, 0.02, 0.9, 0, 1.6, 0, 'y', 8);
		const hy = 2.05;
		const pitch = 0.35;
		const H = (g) => { g.rotateX(pitch); g.rotateY(yaw); g.translate(0, hy, 0); return g; };
		k.add(P.dark, H(boxMM(-0.2, -0.16, -0.08, 0.2, 0.16, 0.12)));
		k.add(P.lampOn, H(new THREE.PlaneGeometry(0.36, 0.28).translate(0, 0, 0.125)));
		k.add(P.steel, H(boxMM(-0.21, -0.17, 0.12, 0.21, -0.15, 0.17))); k.add(P.steel, H(boxMM(-0.21, 0.15, 0.12, 0.21, 0.17, 0.17)));
		for (let i = 0; i < 5; i++) k.add(P.dark, H(boxMM(-0.18, -0.12 + i * 0.06, -0.12, 0.18, -0.105 + i * 0.06, -0.08)));
		k.add(P.yellow, H(new THREE.TorusGeometry(0.22, 0.012, 6, 16, Math.PI).rotateZ(Math.PI)));
		k.tube(P.black, [[0, 1.3, 0], [0.15, 0.6, 0.1], [0.3, 0.02, 0.4], [1.2, 0.015, 0.9]], 0.01, 6, 20);
		k.col(-0.3, 0, -0.3, 0.3, 2.25, 0.3);
		if (Q.spotShadows) {
			const l = new THREE.SpotLight(0xffd2a0, 45, 14, 0.62, 0.55, 1.6);
			const d = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
			l.position.set(x + d.x * 0.15, hy + d.y * 0.15, z + d.z * 0.15); l.target.position.set(aimX, aimY, aimZ);
			if (Q.ao && x > 0) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0005; l.shadow.normalBias = 0.03; l.shadow.camera.near = 0.3; l.shadow.camera.far = 14; }
			lights.push(l, l.target);
		}
	}

	// ---------------- jerrycans on a rack, gas bottles chained to the wall
	{
		k.at(-9.3, -19.45, 0);
		k.box(P.dark, -0.95, 0, -0.3, 0.95, 0.05, 0.3); k.box(P.dark, -0.95, 0.75, -0.3, 0.95, 0.79, 0.3);
		for (const px of [-0.93, 0.93]) for (const pz of [-0.28, 0.28]) k.box(P.dark, px - 0.02, 0, pz - 0.02, px + 0.02, 0.8, pz + 0.02);
		for (let lvl = 0; lvl < 2; lvl++) for (let i = 0; i < 6; i++) {
			const x = -0.8 + i * 0.32, y = lvl ? 0.79 : 0.05; const c = [P.olive, P.olive, P.red, P.olive][(i + lvl) % 4];
			jerrycan(k, P, c, x, y, 0);
		}
		k.col(-0.96, 0, -0.3, 0.96, 1.32, 0.3);
		k.at(13.0, -19.55, 0);
		for (let i = 0; i < 4; i++) { const x = -0.5 + i * 0.33; k.add([P.olive, P.blue, P.greyLight, P.olive][i], lathe([[0, 0], [0.12, 0], [0.12, 1.3], [0.09, 1.4], [0.035, 1.45], [0, 1.45]], 18).translate(x, 0, 0)); k.cyl(P.brass, 0.03, 0.09, x, 1.5, 0, 'y', 10); }
		k.tube(P.steel, [[-0.7, 1.0, -0.12], [-0.3, 0.97, 0.14], [0.3, 0.97, 0.14], [0.7, 1.0, -0.12]], 0.008, 4, 20);
		k.col(-0.7, 0, -0.15, 0.7, 1.55, 0.15);
	}

	// ---------------- spare track run on the floor, road wheels leaning on the wall
	{
		k.at(-8.6, -10.2, 0.08);
		for (let i = 0; i < 9; i++) trackLink(k, null, -1.5 + i * 0.36, 0.03, 0, 0, 1.1, 0.34, [-0.28, 0.28]);
		k.col(-1.7, 0, -0.56, 1.7, 0.18, 0.56);
		k.at(-14.6, -15.8, Math.PI / 2);
		for (let i = 0; i < 3; i++) roadWheel(adder(k, (g) => g.rotateY(Math.PI / 2).rotateX(-0.18).translate(-0.6 + i * 0.6, 0.42, 0.12)), P, 0.42, 0.13, { rim: i === 1 ? P.rubber : P.dark });
		k.col(-1.05, 0, -0.1, 1.05, 0.85, 0.3);
	}

	// ---------------- brooms, mop bucket, stools, wheelbarrow
	{
		k.at(-14.75, -10.9, Math.PI / 2);
		for (let i = 0; i < 3; i++) { const x = -0.3 + i * 0.25; const st = cyl(0.014, 0.014, 1.4, 6); place(st, x, 0.78, 0.0, 0.12, 0, (i - 1) * 0.05); k.add(P.woodDark, st); const hd = boxMM(-0.18, 0, -0.03, 0.18, 0.06, 0.03); place(hd, x - (i - 1) * 0.03, 0.08, -0.09, 0.12, 0, 0); k.add(P.redDark, hd); }
		k.add(P.yellow, lathe([[0, 0], [0.2, 0], [0.24, 0.3], [0.23, 0.3], [0.19, 0.02], [0, 0.02]], 16).translate(0.6, 0, 0.25));
		k.col(-0.45, 0, -0.2, 0.85, 1.5, 0.5);
		for (const [x, z] of [[-12.6, 7.4], [1.0, -16.0]]) { k.at(x, z, r() * 3); k.cyl(P.woodDark, 0.17, 0.04, 0, 0.62, 0, 'y', 16); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; const l = cyl(0.018, 0.018, 0.64, 6); place(l, Math.sin(a) * 0.12, 0.31, Math.cos(a) * 0.12, Math.cos(a) * 0.12, 0, -Math.sin(a) * 0.12); k.add(P.woodDark, l); } k.col(-0.2, 0, -0.2, 0.2, 0.64, 0.2, 'wood'); }
		k.at(-10.4, 8.9, 0.9);
		k.add(P.olive, lathe([[0, 0], [0.25, 0], [0.38, 0.3], [0.37, 0.31], [0.24, 0.02], [0, 0.02]], 18).translate(0, 0.32, 0)); k.add(P.olive, place(cyl(0.12, 0.12, 0.08, 18, 'x'), 0, 0.12, 0.45));
		for (const s of [-1, 1]) { k.tube(P.dark, [[s * 0.2, 0.15, 0.45], [s * 0.22, 0.4, 0], [s * 0.25, 0.55, -0.7]], 0.014, 6, 10); k.box(P.dark, s * 0.2 - 0.015, 0, -0.25, s * 0.2 + 0.015, 0.35, -0.22); }
		k.col(-0.4, 0, -0.75, 0.4, 0.7, 0.6);
	}

	// ---------------- wall conduits, junction boxes and a main switch panel
	{
		k.at(0, 0, 0);
		for (const s of [1, -1]) {
			const wx = s * 14.93;
			k.tube(P.dark, [[wx, 4.0, -19.6], [wx, 4.0, 19.6]], 0.03, 6, 4); k.tube(P.steel, [[wx - s * 0.04, 4.12, -19.6], [wx - s * 0.04, 4.12, 19.6]], 0.02, 6, 4);
			for (let z = -18; z <= 18; z += 3) k.box(P.steel, wx - 0.05, 3.94, z - 0.02, wx + 0.05, 4.18, z + 0.02);
			for (const z of [-13.5, -3.5, 11.5]) { k.box(P.greyLight, Math.min(wx, wx - s * 0.14), 3.6, z - 0.16, Math.max(wx, wx - s * 0.14), 3.92, z + 0.16); k.tube(P.dark, [[wx - s * 0.05, 3.6, z], [wx - s * 0.05, 1.3, z], [wx - s * 0.05, 1.2, z + 0.12]], 0.015, 6, 8); }
		}
		k.tube(P.dark, [[-14.6, 4.9, -19.93], [14.6, 4.9, -19.93]], 0.03, 6, 4);
		k.at(14.85, -6.8, -Math.PI / 2);
		k.box(P.greyLight, -0.6, 1.1, -0.12, 0.6, 2.1, 0.0); k.box(P.grey, -0.58, 1.12, 0.0, 0.58, 2.08, 0.015);
		k.box(P.red, 0.38, 1.5, 0.015, 0.46, 1.75, 0.06); k.box(P.black, -0.4, 1.85, 0.015, -0.1, 2.0, 0.02);
		k.add(P.ledG, boxMM(-0.45, 1.95, 0.016, -0.42, 1.98, 0.025)); k.add(P.ledR, boxMM(-0.38, 1.95, 0.016, -0.35, 1.98, 0.025));
		k.plane(P.sign(['HOCHSPANNUNG', '400 V'], { bg: '#e8c21a', fg: '#141414', w: 256, h: 128 }), 0.3, 0.15, 0, 1.35, 0.017, 0);
		for (let i = 0; i < 4; i++) k.tube(P.dark, [[-0.45 + i * 0.3, 2.1, -0.06], [-0.45 + i * 0.3, 3.95, -0.06]], 0.018, 6, 4);
	}

	// ---------------- blueprint, chalkboard, posters, notice board
	{
		k.at(0, 0, 0);
		const bp = M({ map: blueprint(), roughness: 0.75 });
		k.box(P.woodDark, -13.2, 2.05, -19.98, -8.8, 4.65, -19.94); k.plane(bp, 4.3, 2.42, -11.0, 3.35, -19.93, 0);
		k.at(14.95, 9.6, -Math.PI / 2);
		k.box(P.woodDark, -1.15, 1.25, -0.04, 1.15, 2.85, 0.0); k.plane(M({ map: chalkboard(), roughness: 0.95 }), 2.2, 1.5, 0, 2.05, 0.004, 0);
		k.box(P.woodDark, -1.1, 1.2, 0.0, 1.1, 1.24, 0.08); for (let i = 0; i < 3; i++) k.box(P.white, -0.8 + i * 0.12, 1.24, 0.02, -0.75 + i * 0.12, 1.255, 0.035);
		k.at(14.95, 12.9, -Math.PI / 2); k.plane(M({ map: corkboard(), roughness: 0.9 }), 1.0, 0.75, 0, 2.3, 0.003, 0);
		const posters = [
			[-14.95, -6.0, Math.PI / 2, poster('SAUBERKEIT', ['Ein sauberer Panzer', 'ist ein zuverlässiger'], '#e8dcc0', '#7a2a1a', 1)],
			[-14.95, 3.2, Math.PI / 2, poster('SICHERHEIT', ['Schutzbrille tragen', 'am Waschplatz'], '#e8c21a', '#1a1a1a', 2)],
			[-14.95, 12.0, Math.PI / 2, poster('WERKSTATT 3', ['Instandsetzung', 'schwerer Fahrzeuge'], '#c9d2c0', '#2a3a2a', 3)],
			[14.95, -12.0, -Math.PI / 2, poster('VORSICHT LAST', ['Anschlagmittel vor', 'jedem Hub prüfen'], '#dfe6ea', '#1d3d64', 4)],
			[14.95, -16.0, -Math.PI / 2, poster('MUNITION', ['Vorsichtig behandeln', 'kein offenes Feuer'], '#f0e6d0', '#9e1f17', 5)],
		];
		for (const [x, z, ry, t] of posters) { k.at(x, z, ry); k.plane(M({ map: t, roughness: 0.85 }), 0.72, 1.02, 0, 3.0, 0.004, 0); }
	}

	const cols = k.flush();
	return { colliders: cols, lights };
}

function caster(k, P, x, z, r = 0.05) {
	k.cyl(P.rubber, r, 0.035, x, r, z, 'x', 14); k.box(P.steel, x - 0.03, r * 0.6, z - 0.025, x + 0.03, r * 2 + 0.03, z + 0.025);
}
