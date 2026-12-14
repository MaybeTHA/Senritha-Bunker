// Stickers: eight designs drawn on canvases, applied to the tank as decals that wrap over the plates.
// A decal is built in the local space of the mesh it was stuck on, so it follows turrets and hatches.
import * as THREE from 'three';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';

const S = 512;
const cv = (w = S, h = S) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const STENCIL = '800 {s}px "Barlow Condensed", "Arial Narrow", Impact, sans-serif';

function balkenkreuz(x) {
	const c = S / 2, a = 52, b = 190; // half bar width, half length
	const cross = (w, l) => { x.beginPath(); x.rect(c - w, c - l, w * 2, l * 2); x.rect(c - l, c - w, l * 2, w * 2); };
	x.fillStyle = '#111'; cross(a + 46, b + 8); x.fill();
	x.fillStyle = '#f4f2ea'; cross(a + 40, b); x.fill();
	// cut the white into open corners around the black bars
	x.fillStyle = '#111'; cross(a, b - 2); x.fill();
	x.globalCompositeOperation = 'destination-out';
	for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) x.fillRect(c + sx * (a + 40) - (sx < 0 ? 200 : 0), c + sy * (a + 40) - (sy < 0 ? 200 : 0), 200, 200);
	x.globalCompositeOperation = 'source-over';
}
function number(x, w, h) {
	x.font = STENCIL.replace('{s}', 230); x.textAlign = 'center'; x.textBaseline = 'middle';
	x.lineJoin = 'round'; x.lineWidth = 22; x.strokeStyle = '#f4f2ea'; x.strokeText('112', w / 2, h / 2 + 8);
	x.fillStyle = '#a8231a'; x.fillText('112', w / 2, h / 2 + 8);
	x.lineWidth = 4; x.strokeStyle = '#1a1a1a'; x.strokeText('112', w / 2, h / 2 + 8);
}
function emblem(x) {
	// heraldic shield with a mouse head: emblem of the (fictional) test detachment
	x.beginPath(); x.moveTo(76, 40); x.lineTo(436, 40); x.lineTo(436, 250); x.quadraticCurveTo(436, 420, 256, 490); x.quadraticCurveTo(76, 420, 76, 250); x.closePath();
	x.fillStyle = '#1a1a1a'; x.fill(); x.save(); x.clip();
	x.fillStyle = '#e8c21a'; x.fillRect(92, 56, 328, 440);
	x.fillStyle = '#1a1a1a'; x.fillRect(92, 56, 328, 70);
	x.restore();
	x.fillStyle = '#e8c21a'; x.font = STENCIL.replace('{s}', 52); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('VERSUCH', 256, 92);
	x.fillStyle = '#1a1a1a';
	for (const s of [-1, 1]) { x.beginPath(); x.arc(256 + s * 78, 210, 56, 0, 7); x.fill(); }
	x.beginPath(); x.ellipse(256, 290, 88, 96, 0, 0, 7); x.fill();
	x.beginPath(); x.moveTo(190, 320); x.lineTo(256, 420); x.lineTo(322, 320); x.fill();
	x.fillStyle = '#e8c21a'; for (const s of [-1, 1]) { x.beginPath(); x.arc(256 + s * 34, 280, 12, 0, 7); x.fill(); }
	x.fillStyle = '#c23'; x.beginPath(); x.arc(256, 412, 13, 0, 7); x.fill();
	x.strokeStyle = '#e8c21a'; x.lineWidth = 4; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(256 + s * 40, 370 + i * 10); x.lineTo(256 + s * 120, 350 + i * 22); x.stroke(); }
}
function plane(x, cx, cy, s) {
	x.save(); x.translate(cx, cy); x.scale(s, s); x.beginPath();
	x.moveTo(0, -60); x.lineTo(7, -40); x.lineTo(7, -12); x.lineTo(62, 6); x.lineTo(62, 16); x.lineTo(7, 8); x.lineTo(5, 40); x.lineTo(22, 50); x.lineTo(22, 57); x.lineTo(0, 52);
	x.lineTo(-22, 57); x.lineTo(-22, 50); x.lineTo(-5, 40); x.lineTo(-7, 8); x.lineTo(-62, 16); x.lineTo(-62, 6); x.lineTo(-7, -12); x.lineTo(-7, -40); x.closePath(); x.fill(); x.restore();
}
function killMarks(x, w, h) {
	// three aircraft kill marks with a date bar under each
	x.fillStyle = '#f4f2ea'; x.strokeStyle = '#1a1a1a';
	for (let i = 0; i < 3; i++) { const cx = 90 + i * 166; x.save(); x.shadowColor = '#111'; x.shadowBlur = 0; x.lineWidth = 6; plane(x, cx, h / 2 - 22, 1.15); x.restore(); x.fillRect(cx - 52, h - 52, 104, 16); }
	x.font = STENCIL.replace('{s}', 28); x.textAlign = 'center'; x.fillStyle = '#f4f2ea'; x.fillText('3 ABSCHÜSSE', w / 2, 26);
}
function warning(x, w, h) {
	x.fillStyle = '#f4f2ea'; x.font = STENCIL.replace('{s}', 92); x.textAlign = 'center'; x.textBaseline = 'middle';
	x.fillText('NICHT BETRETEN', w / 2, h / 2 - 34); x.font = STENCIL.replace('{s}', 54); x.fillText('KEIN TRITT', w / 2, h / 2 + 52);
	// stencil bridges: thin gaps through the letters
	x.globalCompositeOperation = 'destination-out';
	for (let i = 0; i < 26; i++) x.fillRect(30 + i * 38, 0, 5, h);
	x.globalCompositeOperation = 'source-over';
}
function camo(x) {
	// irregular three colour patch with soft blotches and ambush dots
	const blob = (cx, cy, r, col, seed) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2; const rr = r * (0.7 + 0.3 * Math.sin(a * 3 + seed) * Math.cos(a * 2 - seed * 0.7)); const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr * 0.75; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.fill(); };
	blob(256, 256, 230, '#b49e6c', 1);
	blob(160, 200, 110, '#4f5a36', 2); blob(330, 310, 120, '#4f5a36', 3.4); blob(380, 150, 70, '#6a3524', 5); blob(170, 350, 80, '#6a3524', 0.7); blob(270, 180, 50, '#6a3524', 2.2);
	x.fillStyle = '#b49e6c'; for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 40 + (i * 37) % 170; x.beginPath(); x.arc(256 + Math.cos(a) * r, 256 + Math.sin(a) * r * 0.72, 7, 0, 7); x.fill(); }
}
function funMouse(x) {
	x.lineWidth = 10; x.strokeStyle = '#1a1a1a';
	const disc = (cx, cy, r, f) => { x.fillStyle = f; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.stroke(); };
	disc(130, 150, 88, '#9aa0a6'); disc(382, 150, 88, '#9aa0a6'); disc(130, 150, 52, '#f0a7b4'); disc(382, 150, 52, '#f0a7b4');
	disc(256, 290, 170, '#b8bec4');
	disc(196, 250, 26, '#fff'); disc(316, 250, 26, '#fff'); x.fillStyle = '#111'; x.beginPath(); x.arc(204, 256, 13, 0, 7); x.arc(324, 256, 13, 0, 7); x.fill();
	disc(256, 318, 24, '#e2687e');
	x.beginPath(); x.arc(256, 340, 70, 0.2, Math.PI - 0.2); x.stroke();
	x.fillStyle = '#fff'; x.fillRect(236, 400, 18, 22); x.fillRect(258, 400, 18, 22); x.strokeRect(236, 400, 18, 22); x.strokeRect(258, 400, 18, 22);
	for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) { x.beginPath(); x.moveTo(256 + s * 60, 330 + i * 14); x.lineTo(256 + s * 150, 320 + i * 26); x.stroke(); }
	x.fillStyle = '#e8c21a'; x.strokeStyle = '#1a1a1a'; x.lineWidth = 6; x.beginPath(); x.roundRect(318, 18, 184, 80, 18); x.fill(); x.stroke();
	x.fillStyle = '#1a1a1a'; x.font = STENCIL.replace('{s}', 58); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('PIEP!', 410, 60);
}
function logo(x) {
	const c = S / 2;
	x.fillStyle = '#22282b'; x.beginPath(); x.arc(c, c, 236, 0, 7); x.fill();
	x.strokeStyle = '#e8a714'; x.lineWidth = 14; x.beginPath(); x.arc(c, c, 214, 0, 7); x.stroke();
	// gear
	x.fillStyle = '#e8a714'; x.beginPath();
	for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; const r = i % 2 ? 118 : 140; x.lineTo(c + Math.cos(a - 0.06) * r, c - 20 + Math.sin(a - 0.06) * r); x.lineTo(c + Math.cos(a + 0.06) * r, c - 20 + Math.sin(a + 0.06) * r); }
	x.fill(); x.fillStyle = '#22282b'; x.beginPath(); x.arc(c, c - 20, 84, 0, 7); x.fill();
	x.fillStyle = '#e8a714'; x.font = STENCIL.replace('{s}', 150); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('3', c, c - 12);
	x.font = STENCIL.replace('{s}', 58); x.fillText('WERKSTATT', c, c + 160);
}

export const DESIGNS = [
	{ id: 'kreuz', name: 'Balkenkreuz', w: 0.55, h: 0.55, draw: balkenkreuz },
	{ id: 'nummer', name: 'Turret number 112', w: 0.8, h: 0.4, cw: 512, ch: 256, draw: number },
	{ id: 'wappen', name: 'Unit emblem', w: 0.36, h: 0.36, draw: emblem },
	{ id: 'abschuss', name: 'Aircraft kill marks', w: 0.6, h: 0.24, cw: 512, ch: 204, draw: killMarks },
	{ id: 'warnung', name: 'Stencil warning', w: 0.7, h: 0.27, cw: 1024, ch: 400, draw: warning },
	{ id: 'tarn', name: 'Camouflage patch', w: 0.9, h: 0.7, draw: camo },
	{ id: 'maus', name: 'Cartoon mouse', w: 0.42, h: 0.42, draw: funMouse },
	{ id: 'logo', name: 'Workshop 3 logo', w: 0.42, h: 0.42, draw: logo },
];
export const DESIGN_BY_ID = Object.fromEntries(DESIGNS.map((d) => [d.id, d]));

let mats = null;
export function stickerMaterials() {
	if (mats) return mats;
	mats = {};
	for (const d of DESIGNS) {
		const c = cv(d.cw || S, d.ch || S); d.draw(c.getContext('2d'), c.width, c.height);
		const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
		d.canvas = c;
		mats[d.id] = new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, roughness: 0.55, metalness: 0.0 });
	}
	return mats;
}

const _m = new THREE.Matrix4(), _e = new THREE.Euler(), _id = { matrixWorld: new THREE.Matrix4() };
export class Stickers {
	constructor() { this.list = []; this.max = 80; stickerMaterials(); }

	// p, n, up: local space of mesh. Builds the decal and parents it to the mesh.
	build(comp, mi, p, n, up, design) {
		const mesh = comp.meshes[mi]; const d = DESIGN_BY_ID[design]; if (!mesh || !d) return null;
		_m.lookAt(p.clone().add(n), p, up); _e.setFromRotationMatrix(_m);
		_id.geometry = mesh.geometry;
		let geo = new DecalGeometry(_id, p, _e, new THREE.Vector3(d.w, d.h, 0.16));
		geo = keepFacing(geo, n);
		if (!geo) return null;
		const m = new THREE.Mesh(geo, mats[design]); m.receiveShadow = true; m.renderOrder = 2;
		m.userData.sticker = true; mesh.add(m);
		const rec = { mesh: m, comp, mi, p: p.toArray(), n: n.toArray(), up: up.toArray(), design };
		this.list.push(rec);
		while (this.list.length > this.max) this.remove(this.list[0]);
		return rec;
	}
	// hit: a raycast hit on a dirt component mesh; look: view direction for stickers on flat decks
	place(hit, design, look) {
		const comp = hit.object.userData.comp; if (!comp) return null;
		const mi = comp.meshes.indexOf(hit.object); if (mi < 0) return null;
		const inv = new THREE.Matrix4().copy(hit.object.matrixWorld).invert();
		const nW = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
		// upright on walls; on decks the top of the sticker points away from the player
		const upW = Math.abs(nW.y) > 0.8 ? new THREE.Vector3(look.x, 0, look.z).normalize() : new THREE.Vector3(0, 1, 0);
		const p = hit.point.clone().applyMatrix4(inv); const n = nW.clone().transformDirection(inv); const up = upW.transformDirection(inv);
		return this.build(comp, mi, p, n, up, design);
	}
	remove(rec) {
		const i = this.list.indexOf(rec); if (i >= 0) this.list.splice(i, 1);
		rec.mesh.parent && rec.mesh.parent.remove(rec.mesh); rec.mesh.geometry.dispose();
	}
	meshes() { return this.list.map((r) => r.mesh); }
	find(mesh) { return this.list.find((r) => r.mesh === mesh); }
	serialize() { return this.list.map((r) => ({ c: r.comp.id, mi: r.mi, p: r.p, n: r.n, up: r.up, d: r.design })); }
	load(arr, sys) {
		for (const s of arr || []) { const comp = sys.byId[s.c]; if (comp) this.build(comp, s.mi, new THREE.Vector3(...s.p), new THREE.Vector3(...s.n), new THREE.Vector3(...s.up), s.d); }
	}
}

// drop decal triangles that face away from the sticker (back sides of thin plates)
function keepFacing(geo, n) {
	const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv; if (!P || !P.count) return null;
	const pos = [], nor = [], uv = [];
	const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), f = new THREE.Vector3();
	for (let i = 0; i < P.count; i += 3) {
		a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2);
		f.subVectors(c, b).cross(a.clone().sub(b)).normalize();
		if (f.dot(n) < 0.25) continue;
		for (let j = 0; j < 3; j++) { pos.push(P.getX(i + j), P.getY(i + j), P.getZ(i + j)); nor.push(N.getX(i + j), N.getY(i + j), N.getZ(i + j)); uv.push(U.getX(i + j), U.getY(i + j)); }
	}
	geo.dispose(); if (!pos.length) return null;
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	return g;
}
