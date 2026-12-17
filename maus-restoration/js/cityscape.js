// Distant scenery: forested low mountain ridges that fade into the haze, and the city down the road
// (panel blocks, office towers, old town, a TV tower, a power station with chimneys and a cooling tower,
// tower cranes). Everything here is far away, so it is light: merged meshes, painted facade textures.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, fbm3 } from './util.js';

const ni = (g) => (g.index ? g.toNonIndexed() : g);
function tex(w, h, draw, srgb = true) {
	const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
	const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

// ---------------------------------------------------------------- ridges
// band of hills around the yard: base at r0, crest at r1, crest height from ridged noise
function ridgeBand({ r0, r1, hMin, hMax, seed, n = 220, low = null }) {
	const pos = [], uv = [], col = [], idx = [];
	const cA = new THREE.Color(0x2c3a26), cB = new THREE.Color(0x3d4a33);
	for (let i = 0; i <= n; i++) {
		const a = i / n * Math.PI * 2;
		const nz = (k, f) => fbm3(Math.cos(a) * f + seed, Math.sin(a) * f, k, 4);
		let ridge = 1 - Math.abs(nz(1, 2.2) * 2 - 1); ridge = ridge * ridge;
		let h = hMin + (hMax - hMin) * (0.55 * nz(2, 1.3) + 0.45 * ridge);
		if (low) { const d = Math.abs(Math.atan2(Math.sin(a - low[0]), Math.cos(a - low[0]))); h *= low[2] + (1 - low[2]) * Math.min(1, Math.max(0, (d - low[1]) / 0.35)); }
		const ca = Math.cos(a), sa = Math.sin(a);
		const rows = [[r0, -3], [r0 + (r1 - r0) * 0.55, h * 0.72], [r1, h], [r1 + 30, h * 0.6]];
		rows.forEach(([r, y], j) => {
			pos.push(ca * r, y, 12 + sa * r); uv.push(a * r1 / 22, y / 22);
			const c = cA.clone().lerp(cB, nz(5, 6)); c.multiplyScalar(0.9 + 0.2 * j / 3); col.push(c.r, c.g, c.b);
		});
	}
	for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const a = i * 4 + j, b = (i + 1) * 4 + j; idx.push(a, b, a + 1, b, b + 1, a + 1); }
	const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function buildRidges(group) {
	// canopy seen from far: dark crowns, lighter tops, a few birch patches
	const canopy = tex(256, 256, (x, w, h) => {
		const r = rng(3); x.fillStyle = '#5f6b52'; x.fillRect(0, 0, w, h);
		for (let i = 0; i < 2600; i++) { const px = r() * w, py = r() * h, s = 2 + r() * 5; const g = 60 + r() * 50; x.fillStyle = `rgba(${g * 0.6 | 0},${g | 0},${g * 0.45 | 0},0.7)`; x.beginPath(); x.arc(px, py, s, 0, 7); x.fill(); x.fillStyle = 'rgba(15,22,12,0.35)'; x.beginPath(); x.arc(px + s * 0.4, py + s * 0.5, s * 0.8, 0, 7); x.fill(); }
	});
	const city = Math.PI / 2; // the city lies along +z
	const near = new THREE.Mesh(ridgeBand({ r0: 175, r1: 215, hMin: 14, hMax: 42, seed: 3, low: [city, 0.45, 0.0] }), new THREE.MeshLambertMaterial({ map: canopy, vertexColors: true }));
	const far = new THREE.Mesh(ridgeBand({ r0: 300, r1: 345, hMin: 28, hMax: 78, seed: 9, low: [city, 0.5, 0.35] }), new THREE.MeshLambertMaterial({ map: canopy, vertexColors: true, color: 0x9fb0c0 }));
	// the far ridge sits deep in the haze: brighter, bluer, less contrast
	far.material.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', 'gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.70, 0.77, 0.83), 0.55);\n#include <fog_fragment>'); };
	near.material.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', 'gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.66, 0.74, 0.80), 0.28);\n#include <fog_fragment>'); };
	for (const m of [near, far]) { m.renderOrder = -1; group.add(m); }
}

// ---------------------------------------------------------------- city
function facades() {
	const F = {};
	// panel block: light concrete panels, window rows, recessed balconies
	F.panel = tex(256, 256, (x, w, h) => {
		const r = rng(1); x.fillStyle = '#c9c3b6'; x.fillRect(0, 0, w, h);
		for (let fl = 0; fl < 4; fl++) for (let b = 0; b < 6; b++) {
			const px = b * w / 6, py = fl * h / 4;
			x.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.05})`; x.fillRect(px, py, w / 6, h / 4);
			x.fillStyle = '#9b958a'; x.fillRect(px, py, 1, h / 4); x.fillRect(px, py, w / 6, 1);
			if (b % 3 === 1) { x.fillStyle = '#6a665e'; x.fillRect(px + 4, py + 10, w / 6 - 8, h / 4 - 14); x.fillStyle = '#d8d2c6'; x.fillRect(px + 4, py + h / 4 - 22, w / 6 - 8, 14); }
			else { x.fillStyle = r() < 0.15 ? '#d8c890' : (r() < 0.5 ? '#3c4650' : '#4e5964'); x.fillRect(px + 9, py + 14, w / 6 - 18, h / 4 - 30); x.fillStyle = '#e8e4da'; x.fillRect(px + 9, py + 14 + (h / 4 - 30) / 2, w / 6 - 18, 1); }
		}
	});
	// office: dark blue glass with mullions and a sky reflection gradient
	F.glass = tex(256, 256, (x, w, h) => {
		const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6f8aa4'); g.addColorStop(1, '#3b4f63'); x.fillStyle = g; x.fillRect(0, 0, w, h);
		const r = rng(2); for (let fl = 0; fl < 4; fl++) for (let b = 0; b < 8; b++) { x.fillStyle = `rgba(255,255,255,${r() * 0.08})`; x.fillRect(b * w / 8, fl * h / 4, w / 8, h / 4); }
		x.fillStyle = '#c4ccd2'; for (let b = 0; b <= 8; b++) x.fillRect(b * w / 8 - 1, 0, 2, h); for (let fl = 0; fl <= 4; fl++) x.fillRect(0, fl * h / 4 - 4, w, 8);
	});
	// old town: plaster, tall windows with frames
	F.old = tex(256, 256, (x, w, h) => {
		const r = rng(3); x.fillStyle = '#d9cdb2'; x.fillRect(0, 0, w, h);
		for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(90,80,60,${r() * 0.06})`; x.fillRect(r() * w, r() * h, 3, 3); }
		for (let fl = 0; fl < 4; fl++) { x.fillStyle = '#c4b89c'; x.fillRect(0, fl * h / 4 + h / 4 - 6, w, 4); for (let b = 0; b < 5; b++) { const px = b * w / 5 + 13, py = fl * h / 4 + 10; x.fillStyle = '#efe9dc'; x.fillRect(px - 3, py - 3, 30, 46); x.fillStyle = r() < 0.15 ? '#cdb985' : '#3f4650'; x.fillRect(px, py, 24, 40); x.fillStyle = '#efe9dc'; x.fillRect(px + 11, py, 2, 40); x.fillRect(px, py + 14, 24, 2); } }
	});
	// modern: white bands with ribbon windows
	F.ribbon = tex(256, 256, (x, w, h) => {
		x.fillStyle = '#e4e2dc'; x.fillRect(0, 0, w, h); const r = rng(4);
		for (let fl = 0; fl < 4; fl++) { x.fillStyle = '#34404b'; x.fillRect(0, fl * h / 4 + 18, w, 30); for (let b = 0; b < 10; b++) { x.fillStyle = `rgba(200,220,235,${r() * 0.2})`; x.fillRect(b * w / 10, fl * h / 4 + 18, w / 10, 30); x.fillStyle = '#9aa2a8'; x.fillRect(b * w / 10, fl * h / 4 + 18, 1, 30); } }
	});
	F.roof = new THREE.MeshLambertMaterial({ color: 0x5a5a58 });
	return F;
}
// four walls of a box with facade uv (one texture tile is 12 m wide and 12 m tall)
function walls(x, z, w, d, h, ry = 0, tint = [1, 1, 1]) {
	const pos = [], uv = [], idx = [], col = [];
	const C = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
	let u = 0;
	for (let i = 0; i < 4; i++) {
		const [ax, az] = C[i], [bx, bz] = C[(i + 1) % 4]; const L = Math.hypot(bx - ax, bz - az); const b = pos.length / 3;
		pos.push(ax, 0, az, bx, 0, bz, bx, h, bz, ax, h, az); uv.push(u, 0, u + L / 12, 0, u + L / 12, h / 12, u, h / 12); u += L / 12;
		idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
		// sides facing away from the sun a touch darker, the base dirtier than the top
		const sh = i % 2 ? 0.9 : 1.0; for (const top of [0, 0, 1, 1]) col.push(tint[0] * sh * (top ? 1 : 0.86), tint[1] * sh * (top ? 1 : 0.86), tint[2] * sh * (top ? 1 : 0.86));
	}
	const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
	g.computeVertexNormals(); g.rotateY(ry); g.translate(x, 0, z); return ni(g);
}
export function buildCity(group, Q) {
	const F = facades(); const q = rng(5); const D = Q.detail ?? 2;
	const lists = { panel: [], glass: [], old: [], ribbon: [] }; const roofs = [];
	const box = (x0, y0, z0, x1, y1, z1) => ni(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
	const N = D ? 120 : 70;
	for (let i = 0; i < N; i++) {
		const x = -210 + q() * 420, z = 275 + q() * 95; if (Math.abs(x) < 14) continue;
		const centre = Math.abs(x) < 110 && z < 330;
		const kind = centre && q() < 0.45 ? 'glass' : ['panel', 'panel', 'old', 'ribbon'][(q() * 4) | 0];
		const w = kind === 'panel' && q() < 0.5 ? 40 + q() * 30 : 14 + q() * 20, d = 12 + q() * 12;
		let h = kind === 'glass' ? 40 + Math.pow(q(), 1.5) * 85 : kind === 'old' ? 14 + q() * 8 : kind === 'panel' ? 18 + q() * 30 : 15 + q() * 25;
		h = Math.round(h / 3) * 3; const ry = (q() - 0.5) * 0.3;
		// every block its own weathering: warm plaster, cool concrete, sooty older blocks
		const TINTS = [[1, 1, 1], [1.02, 0.97, 0.88], [0.86, 0.88, 0.9], [0.74, 0.72, 0.68], [0.95, 0.9, 0.82], [0.66, 0.68, 0.7]];
		const tn = TINTS[(q() * TINTS.length) | 0], tv = 0.9 + q() * 0.18;
		lists[kind].push(walls(x, z, w, d, h, ry, kind === 'glass' ? [tv, tv, tv] : tn.map((c) => c * tv)));
		const roof = box(-w / 2, h - 0.05, -d / 2, w / 2, h + 0.6, d / 2); roof.rotateY(ry); roof.translate(x, 0, z); roofs.push(roof);
		if (D && q() < 0.6) { const hv = box(-2.5, h + 0.6, -2, 2.5, h + 2.4, 2); hv.rotateY(ry); hv.translate(x + (q() - 0.5) * w * 0.5, 0, z); roofs.push(hv); }
		if (kind === 'old') { const g = new THREE.CylinderGeometry(0.01, Math.max(w, d) * 0.62, 6, 4, 1).rotateY(Math.PI / 4).scale(w / Math.max(w, d), 1, d / Math.max(w, d)); g.rotateY(ry); g.translate(x, h + 3, z); roofs.push(ni(g)); }
	}
	for (const [k, list] of Object.entries(lists)) if (list.length) { const m = new THREE.Mesh(mergeGeometries(list), new THREE.MeshLambertMaterial({ map: F[k], side: THREE.DoubleSide, color: 0xa9adb2, vertexColors: true })); group.add(m); }
	group.add(new THREE.Mesh(mergeGeometries(roofs), F.roof));

	// TV tower: tapered concrete shaft, two-deck pod, antenna mast with red and white bands
	{
		const c = new THREE.MeshLambertMaterial({ color: 0xc9c7c0 });
		const shaft = new THREE.LatheGeometry([[0, 0], [6.5, 0], [5.6, 30], [4.2, 100], [3.4, 150], [3.2, 166], [0, 166]].map(([r, y]) => new THREE.Vector2(r, y)), 20);
		const pod = new THREE.LatheGeometry([[0, 118], [7, 118], [13, 122], [14, 126], [14, 130], [12.5, 132], [13.5, 134], [13.5, 138], [9, 142], [4, 143], [0, 143]].map(([r, y]) => new THREE.Vector2(r, y)), 28);
		group.add(new THREE.Mesh(mergeGeometries([ni(shaft), ni(pod)]).translate(55, 0, 345), c));
		const win = new THREE.Mesh(new THREE.CylinderGeometry(14.05, 14.05, 3.2, 28, 1, true).translate(55, 128, 345), new THREE.MeshLambertMaterial({ color: 0x34404a }));
		group.add(win);
		const bands = []; for (let i = 0; i < 8; i++) bands.push(ni(new THREE.CylinderGeometry(1.1 - i * 0.08, 1.15 - i * 0.08, 6, 10).translate(55, 169 + i * 6, 345)));
		const red = [], white = []; bands.forEach((g, i) => (i % 2 ? white : red).push(g));
		group.add(new THREE.Mesh(mergeGeometries(red), new THREE.MeshLambertMaterial({ color: 0xb03a2e })), new THREE.Mesh(mergeGeometries(white), new THREE.MeshLambertMaterial({ color: 0xe6e3dc })));
		group.add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.3, 14, 6).translate(55, 223, 345), c));
	}
	// power station: halls, two banded chimneys, a cooling tower with a plume
	{
		const px = -125, pz = 300; const hall = new THREE.MeshLambertMaterial({ color: 0x8c8a84 });
		group.add(new THREE.Mesh(mergeGeometries([box(px - 30, 0, pz - 12, px + 10, 28, pz + 14), box(px + 10, 0, pz - 8, px + 32, 18, pz + 10), box(px - 40, 0, pz + 18, px - 10, 12, pz + 34)]), hall));
		const chim = [], redB = [];
		for (const [cx, cz, hh] of [[px + 18, pz + 22, 95], [px + 30, pz + 26, 80]]) {
			chim.push(ni(new THREE.CylinderGeometry(2.4, 4.2, hh, 16).translate(cx, hh / 2, cz)));
			for (const k of [0, 2]) redB.push(ni(new THREE.CylinderGeometry(2.45 + k * 0.04, 2.5 + k * 0.08, 5, 16).translate(cx, hh - 2.5 - k * 5, cz)));
		}
		group.add(new THREE.Mesh(mergeGeometries(chim), new THREE.MeshLambertMaterial({ color: 0xd8d4cc })), new THREE.Mesh(mergeGeometries(redB), new THREE.MeshLambertMaterial({ color: 0xb03a2e })));
		const prof = []; for (let i = 0; i <= 16; i++) { const t = i / 16; const y = t * 90; const r = 22 - 34 * t + 26 * t * t; prof.push(new THREE.Vector2(r + 9 * (1 - t) * (1 - t), y)); }
		group.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 32).translate(px - 60, 0, pz + 40), new THREE.MeshLambertMaterial({ color: 0xbdb9b0, side: THREE.DoubleSide })));
	}
	// tower cranes over a building site
	if (D) {
		const y = new THREE.MeshLambertMaterial({ color: 0xd6a21c }); const parts = [];
		for (const [cx, cz, hh, a] of [[-40, 300, 70, 0.6], [-18, 312, 58, 2.2]]) {
			for (const s of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) parts.push(box(cx + s[0] * 1.0 - 0.15, 0, cz + s[1] * 1.0 - 0.15, cx + s[0] * 1.0 + 0.15, hh, cz + s[1] * 1.0 + 0.15));
			for (let k = 0; k < hh; k += 4) parts.push(box(cx - 1.1, k, cz - 1.1, cx + 1.1, k + 0.25, cz + 1.1));
			const jib = box(-12, hh, -0.8, 50, hh + 2.2, 0.8); jib.rotateY(a); jib.translate(cx, 0, cz); parts.push(jib);
			const cw = box(-12, hh - 2, -1.5, -6, hh, 1.5); cw.rotateY(a); cw.translate(cx, 0, cz); parts.push(cw);
			const cab = box(-1.5, hh - 3, -1.5, 1.5, hh, 1.5); cab.translate(cx, 0, cz); parts.push(cab);
		}
		group.add(new THREE.Mesh(mergeGeometries(parts), y));
	}
}
