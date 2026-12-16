// Paint corner in the south west of the hall: a steel shelf with ten spray cans, a work table with
// the sticker book, test panels showing every colour, a protective floor sheet and paint tins.
import * as THREE from 'three';
import { boxMM, cyl, lathe, place, rng } from './util.js';
import { Kit, palette } from './props.js';

// spray colours (sRGB). Names in the game UI are English, labels on the cans are German.
export const PAINTS = [
	{ id: 'pGrau', name: 'Panzer Grey', de: 'PANZERGRAU', col: [0.21, 0.225, 0.24] },
	{ id: 'pGelb', name: 'Dunkelgelb', de: 'DUNKELGELB', col: [0.70, 0.62, 0.44] },
	{ id: 'pOliv', name: 'Olive green', de: 'OLIVGRÜN', col: [0.29, 0.31, 0.2] },
	{ id: 'pRot', name: 'Red brown', de: 'ROTBRAUN', col: [0.4, 0.2, 0.13] },
	{ id: 'pWinter', name: 'Winter white', de: 'WINTERWEISS', col: [0.86, 0.86, 0.82] },
	{ id: 'pRed', name: 'Signal red', de: 'SIGNALROT', col: [0.8, 0.1, 0.08] },
	{ id: 'pBlue', name: 'Bright blue', de: 'HIMMELBLAU', col: [0.1, 0.32, 0.72] },
	{ id: 'pYellow', name: 'Bright yellow', de: 'SIGNALGELB', col: [0.95, 0.78, 0.1] },
	{ id: 'pBlack', name: 'Black', de: 'TIEFSCHWARZ', col: [0.04, 0.04, 0.04] },
	{ id: 'pWhite', name: 'White', de: 'REINWEISS', col: [0.97, 0.97, 0.95] },
];
const hex = (c) => '#' + c.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('');

// shelf along the west wall (x = -15), table in front of it
const SHELF = { x: -14.72, z0: 15.3, z1: 17.4, ys: [0.12, 0.62, 1.12, 1.62, 2.12] };
const TABLE = { x0: -14.95, x1: -14.15, z0: 13.25, z1: 14.95, y: 0.9 };

export function addPaintStations(st) {
	PAINTS.forEach((p, i) => {
		const row = i < 5 ? 0 : 1; const j = i % 5;
		st[p.id] = { pos: new THREE.Vector3(SHELF.x + 0.04, SHELF.ys[row === 0 ? 2 : 3] + 0.005, SHELF.z0 + 0.3 + j * 0.37), rotY: Math.PI / 2 };
	});
	st.stickers = { pos: new THREE.Vector3(-14.5, TABLE.y + 0.005, 14.15), rotY: 1.75 };
}

function canLabel(p) {
	const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
	x.fillStyle = '#ece8de'; x.fillRect(0, 0, 256, 64);
	x.fillStyle = hex(p.col); x.fillRect(0, 0, 256, 6); x.fillRect(0, 58, 256, 6);
	x.fillStyle = '#1a1a1a'; x.textAlign = 'center'; x.textBaseline = 'middle';
	x.font = '800 24px "Barlow Condensed", Arial Narrow, sans-serif'; x.fillText(p.de, 64, 26, 120); x.fillText(p.de, 192, 26, 120);
	x.font = '600 13px "Barlow Condensed", Arial Narrow, sans-serif'; x.fillText('SPRÜHLACK 400 ml', 64, 47, 120); x.fillText('SPRÜHLACK 400 ml', 192, 47, 120);
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// view and world model of one spray can, pointing along -Z when held (nozzle forward)
export function canModel(p, mesh) {
	const g = new THREE.Group();
	const body = new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(...p.col, THREE.SRGBColorSpace), roughness: 0.35, metalness: 0.5 });
	const label = new THREE.MeshStandardMaterial({ map: canLabel(p), roughness: 0.45, metalness: 0.2 });
	const tin = new THREE.MeshStandardMaterial({ color: 0xc8ccd0, roughness: 0.25, metalness: 0.95 });
	const cap = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.5 });
	// can stands upright in its own space (base at 0, height 0.19), turned for holding below
	const inner = new THREE.Group(); g.add(inner);
	const put = (geo, m) => { const o = mesh(geo, m); inner.add(o); return o; };
	// concave base with rolled chime, straight wall, rolled top seam, domed shoulder, crimped valve cup and actuator
	put(lathe([[0, 0.012], [0.02, 0.007], [0.029, 0.003], [0.0315, 0.0], [0.0335, 0.0015], [0.0338, 0.005], [0.033, 0.009], [0.033, 0.02]], 32), tin);
	put(new THREE.CylinderGeometry(0.033, 0.033, 0.142, 36, 1, true).translate(0, 0.091, 0), body);
	put(new THREE.CylinderGeometry(0.0334, 0.0334, 0.072, 36, 1, true).translate(0, 0.082, 0), label);
	put(lathe([[0.033, 0.162], [0.0338, 0.1635], [0.0338, 0.1665], [0.0325, 0.168], [0.03, 0.172], [0.025, 0.1775], [0.019, 0.1812], [0.0135, 0.1828], [0.013, 0.183]], 36), body);
	put(lathe([[0.013, 0.1828], [0.0132, 0.1855], [0.0115, 0.1868], [0.006, 0.1868], [0.0055, 0.186], [0, 0.186]], 28), tin);
	put(lathe([[0.0098, 0.1862], [0.0098, 0.196], [0.0088, 0.1995], [0.0, 0.2]], 24), cap);
	put(cyl(0.0022, 0.0022, 0.003, 10, 'z').translate(0, 0.195, -0.0103), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.6 }));
	g.userData.inner = inner;
	return g;
}

// stencilled design sheet for the test panels on the wall
function panelTex() {
	const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
	x.fillStyle = '#9da0a2'; x.fillRect(0, 0, 512, 256);
	PAINTS.forEach((p, i) => { const cx = 20 + (i % 5) * 98, cy = 22 + Math.floor(i / 5) * 116; x.fillStyle = hex(p.col); x.beginPath(); x.ellipse(cx + 40, cy + 42, 40, 36, (i * 0.7) % 3, 0, 7); x.fill(); for (let k = 0; k < 30; k++) { x.globalAlpha = 0.6; x.fillRect(cx + 40 + (Math.random() - 0.5) * 100, cy + 42 + (Math.random() - 0.5) * 90, 2, 2); } x.globalAlpha = 1; x.fillStyle = '#141414'; x.font = '600 15px "Barlow Condensed", Arial Narrow, sans-serif'; x.textAlign = 'center'; x.fillText(p.de, cx + 40, cy + 100, 92); });
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function sheetTex() {
	const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d'); const r = rng(91);
	x.fillStyle = '#b8b2a4'; x.fillRect(0, 0, 512, 512);
	for (let i = 0; i < 2200; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '60,50,40' : '230,225,210'},${r() * 0.08})`; x.fillRect(r() * 512, r() * 512, 3, 3); }
	for (let i = 0; i < 70; i++) { const p = PAINTS[Math.floor(r() * PAINTS.length)]; x.fillStyle = hex(p.col); x.globalAlpha = 0.12 + r() * 0.3; const cx = r() * 512, cy = r() * 512, s = 2 + r() * r() * 22; x.beginPath(); x.ellipse(cx, cy, s, s * (0.5 + r() * 0.6), r() * 3, 0, 7); x.fill(); for (let k = 0; k < 12; k++) x.fillRect(cx + (r() - 0.5) * s * 4, cy + (r() - 0.5) * s * 4, 2, 2); }
	x.globalAlpha = 1;
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t;
}

export function buildPaintShop(group, colliders, T, Q = {}) {
	const P = palette(T); const k = new Kit(group, colliders); const r = rng(55);
	const M = (o) => new THREE.MeshStandardMaterial(o);
	const shelfM = M({ color: 0x3e4a56, roughness: 0.5, metalness: 0.6 });
	const sheet = M({ map: sheetTex(), roughness: 0.95 });

	// protective floor sheet with overspray
	k.at(0, 0, 0); k.plane(sheet, 3.2, 4.6, -13.35, 0.006, 15.4, 0, -Math.PI / 2);

	// steel shelf
	{
		const { x, z0, z1, ys } = SHELF; const d = 0.24;
		for (const zz of [z0, z1]) for (const xx of [x - d, x + d]) k.box(shelfM, xx - 0.02, 0, zz - 0.02, xx + 0.02, 2.3, zz + 0.02);
		for (const y of ys) { k.box(shelfM, x - d, y - 0.025, z0, x + d, y, z1); k.box(shelfM, x + d - 0.01, y - 0.06, z0, x + d + 0.01, y, z1); }
		// labels on the shelf edge
		ys.slice(2, 4).forEach((y, i) => k.plane(P.sign([i ? 'SIGNALFARBEN' : 'TARNFARBEN'], { bg: '#e8e4d8', fg: '#22282b', w: 256, h: 48 }), 0.36, 0.055, x + d + 0.012, y - 0.03, (z0 + z1) / 2, Math.PI / 2));
		// bottom: boxes of spare cans, masking tape and rags
		for (let i = 0; i < 3; i++) { k.box(P.card, x - 0.2, ys[0], z0 + 0.1 + i * 0.66, x + 0.2, ys[0] + 0.3, z0 + 0.62 + i * 0.66); }
		k.plane(P.sign(['SPRÜHDOSEN', '12 Stck'], { bg: '#c8a878', fg: '#2a2a2a', w: 256, h: 112 }), 0.3, 0.13, x + 0.205, ys[0] + 0.15, z0 + 0.36, Math.PI / 2);
		// second shelf: tape rolls, a respirator and paint tins
		for (let i = 0; i < 4; i++) k.add(P.yellow, new THREE.TorusGeometry(0.045, 0.02, 8, 18).rotateX(Math.PI / 2).translate(x - 0.05 + (i % 2) * 0.1, ys[1] + 0.02 + Math.floor(i / 2) * 0.04, z0 + 0.2));
		k.add(P.black, cyl(0.07, 0.06, 0.08, 16, 'x').translate(x + 0.08, ys[1] + 0.07, z0 + 0.6)); for (const s of [-1, 1]) k.add(P.rubber, cyl(0.035, 0.035, 0.05, 12, 'x').translate(x + 0.12, ys[1] + 0.05, z0 + 0.6 + s * 0.07));
		for (let i = 0; i < 4; i++) { const zz = z0 + 0.95 + i * 0.27; const p = [PAINTS[1], PAINTS[0], PAINTS[2], PAINTS[3]][i]; k.add(P.alu, cyl(0.1, 0.1, 0.2, 20).translate(x, ys[1] + 0.1, zz)); k.add(M({ color: new THREE.Color().setRGB(...p.col, THREE.SRGBColorSpace), roughness: 0.5 }), cyl(0.1005, 0.1005, 0.1, 20).translate(x, ys[1] + 0.1, zz)); k.add(P.dark, new THREE.TorusGeometry(0.1, 0.004, 4, 20).rotateX(Math.PI / 2).translate(x, ys[1] + 0.2, zz)); }
		// top: cardboard boxes
		k.box(P.card, x - 0.22, ys[4], z0 + 0.2, x + 0.2, ys[4] + 0.26, z0 + 0.8); k.box(P.card, x - 0.2, ys[4], z0 + 1.0, x + 0.18, ys[4] + 0.18, z0 + 1.5);
		k.col(x - d - 0.03, 0, z0 - 0.03, x + d + 0.03, 2.3, z1 + 0.03);
	}

	// work table with the sticker book, a cutting mat, scalpel and a squeegee
	{
		const { x0, x1, z0, z1, y } = TABLE;
		k.at(0, 0, 0);
		k.rbox(P.woodDark, x0, y - 0.045, z0, x1, y, z1, 0.014);
		k.rbox(shelfM, x0 + 0.03, y - 0.1, z0 + 0.03, x1 - 0.03, y - 0.045, z1 - 0.03, 0.01); // apron frame under the top
		for (const xx of [x0 + 0.06, x1 - 0.06]) for (const zz of [z0 + 0.06, z1 - 0.06]) { k.cyl(shelfM, 0.022, y - 0.1, xx, (y - 0.1) / 2, zz, 'y', 14); k.cyl(P.rubber, 0.027, 0.02, xx, 0.01, zz, 'y', 14); }
		k.rbox(shelfM, x0 + 0.06, 0.15, z0 + 0.06, x1 - 0.06, 0.18, z1 - 0.06, 0.008);
		k.box(P.green, x0 + 0.1, y, z0 + 0.2, x0 + 0.55, y + 0.004, z0 + 0.6);
		k.box(P.yellow, x0 + 0.2, y + 0.004, z0 + 0.35, x0 + 0.23, y + 0.014, z0 + 0.47); k.box(P.steel, x0 + 0.205, y + 0.006, z0 + 0.47, x0 + 0.225, y + 0.01, z0 + 0.51);
		k.box(P.blue, x0 + 0.45, y, z1 - 0.4, x0 + 0.55, y + 0.012, z1 - 0.15); k.box(P.black, x0 + 0.43, y, z1 - 0.4, x0 + 0.45, y + 0.04, z1 - 0.15);
		// stack of spare sticker sheets
		for (let i = 0; i < 6; i++) k.box(i % 2 ? P.white : P.greyLight, x0 + 0.62 - r() * 0.02, y + i * 0.003, z0 + 0.15 + r() * 0.02, x0 + 0.76, y + 0.003 + i * 0.003, z0 + 0.45);
		k.col(x0, 0, z0, x1, y, z1, 'wood');
	}

	// test panels on the wall above the table and the shop sign
	{
		k.at(0, 0, 0);
		k.box(P.grey, -14.97, 1.25, 13.35, -14.93, 1.95, 14.9);
		k.plane(M({ map: panelTex(), roughness: 0.6 }), 1.5, 0.66, -14.925, 1.6, 14.12, Math.PI / 2);
		k.plane(P.sign(['LACKIEREREI', 'FARBE UND AUFKLEBER'], { bg: '#22282b', fg: '#e8a714', w: 512, h: 160 }), 1.6, 0.5, -14.93, 2.95, 16.35, Math.PI / 2);
		k.plane(P.sign(['ATEMSCHUTZ', 'TRAGEN'], { bg: '#1d5ea8', fg: '#ffffff', w: 256, h: 128 }), 0.42, 0.21, -14.93, 2.2, 14.12, Math.PI / 2);
		// fluorescent work light over shelf and table
		k.box(P.dark, -14.4, 2.62, 13.4, -14.2, 2.66, 17.2); k.box(P.lampOn, -14.36, 2.6, 13.5, -14.24, 2.62, 17.1);
		for (const z of [13.6, 17.0]) k.box(P.dark, -14.97, 2.63, z - 0.02, -14.2, 2.65, z + 0.02);
		// leaning primer sheets and a paint stirrer bucket on the floor
		for (let i = 0; i < 3; i++) { const g = boxMM(-0.005, 0, -0.35, 0.005, 0.9, 0.35); place(g, -14.85 + i * 0.03, 0, 19.0, 0, 0, -0.12 - i * 0.03); k.add(i === 1 ? M({ color: 0x5d6147, roughness: 0.6, metalness: 0.4 }) : P.grey, g); }
		k.add(P.alu, cyl(0.14, 0.13, 0.3, 20).translate(-13.9, 0.15, 18.9)); k.add(P.wood, cyl(0.012, 0.012, 0.6, 6).translate(0, 0.3, 0).applyMatrix4(new THREE.Matrix4().makeRotationZ(0.2)).translate(-13.92, 0.05, 18.9));
		k.at(-14.0, 18.9, 0); k.col(-0.15, 0, -0.15, 0.15, 0.32, 0.15);
		k.at(-14.85, 19.0, 0); k.col(-0.15, 0, -0.38, 0.12, 0.9, 0.38);
	}
	k.flush();
	const lights = [];
	if (Q.spotShadows) { const l = new THREE.SpotLight(0xfff2e0, 14, 6, 1.1, 0.7, 1.6); l.position.set(-14.1, 2.55, 15.3); l.target.position.set(-14.9, 0.6, 15.3); lights.push(l, l.target); }
	return lights;
}
