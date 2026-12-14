// Procedural textures: tiling noise for the dirt shader, steel and paint detail, concrete,
// corrugated walls, tread plate, rubber, signs. Everything is generated at load, nothing is downloaded.
import * as THREE from 'three';
import { tfbm2, tnoise2, rng, clamp } from './util.js';

function canvas(w, h = w) {
	const c = document.createElement('canvas'); c.width = w; c.height = h;
	return c;
}
function toTex(c, { srgb = true, repeat = true, aniso = 8 } = {}) {
	const t = new THREE.CanvasTexture(c);
	if (srgb) t.colorSpace = THREE.SRGBColorSpace;
	if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
	t.anisotropy = aniso;
	t.generateMipmaps = true;
	t.minFilter = THREE.LinearMipmapLinearFilter;
	return t;
}
// Height field (Float32Array, tileable) to normal map canvas.
function heightToNormal(h, w, strength = 2) {
	const c = canvas(w); const ctx = c.getContext('2d'); const img = ctx.createImageData(w, w); const d = img.data;
	for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
		const l = h[y * w + ((x - 1 + w) % w)], r = h[y * w + ((x + 1) % w)];
		const u = h[((y - 1 + w) % w) * w + x], dn = h[((y + 1) % w) * w + x];
		let nx = (l - r) * strength, ny = (u - dn) * strength, nz = 1;
		const len = Math.hypot(nx, ny, nz); nx /= len; ny /= len; nz /= len;
		const i = (y * w + x) * 4;
		d[i] = (nx * 0.5 + 0.5) * 255; d[i + 1] = (ny * 0.5 + 0.5) * 255; d[i + 2] = (nz * 0.5 + 0.5) * 255; d[i + 3] = 255;
	}
	ctx.putImageData(img, 0, 0);
	return c;
}

export function buildTextures(q = { tex: 1024 }) {
	const T = {};
	const S = q.tex >= 1024 ? 1 : 0.5;

	// --- RGBA tiling noise used by the dirt shader: R fine, G medium, B blotchy, A streak/cellular
	{
		const w = 256; const data = new Uint8Array(w * w * 4);
		for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
			const u = x / w, v = y / w; const i = (y * w + x) * 4;
			data[i] = tfbm2(u * 32, v * 32, 32, 3, 1) * 255;
			data[i + 1] = tfbm2(u * 8, v * 8, 8, 5, 2) * 255;
			data[i + 2] = clamp((tfbm2(u * 4, v * 4, 4, 5, 3) - 0.5) * 1.7 + 0.5) * 255;
			// vertical streaks: stretched noise
			data[i + 3] = tfbm2(u * 24, v * 3, 24, 4, 4) * 255;
		}
		const t = new THREE.DataTexture(data, w, w, THREE.RGBAFormat);
		t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
		T.noise = t;
	}

	// --- steel plate detail: rolled armor with faint mill scale and pitting
	{
		const w = 512 * S; const h = new Float32Array(w * w);
		const r = rng(11);
		for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
			const u = x / w, v = y / w;
			h[y * w + x] = tfbm2(u * 6, v * 6, 6, 6, 9) * 0.6 + tnoise2(u * 90, v * 90, 90, 5) * 0.08;
		}
		for (let k = 0; k < 900 * S; k++) { // casting pits
			const cx = Math.floor(r() * w), cy = Math.floor(r() * w), rad = 1 + r() * 2.5;
			for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
				const d = Math.hypot(dx, dy); if (d > rad) continue;
				const i = ((cy + dy + w) % w) * w + ((cx + dx + w) % w); h[i] -= 0.12 * (1 - d / rad);
			}
		}
		T.steelNormal = toTex(heightToNormal(h, w, 3.2), { srgb: false });
		const c = canvas(w); const ctx = c.getContext('2d'); const img = ctx.createImageData(w, w);
		for (let i = 0; i < w * w; i++) { const v = 150 + (h[i] - 0.3) * 160; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = clamp(v, 0, 255); img.data[i * 4 + 3] = 255; }
		ctx.putImageData(img, 0, 0); T.steelRough = toTex(c, { srgb: false });
	}

	// --- concrete floor: albedo, roughness, normal; 4 m tile
	{
		const w = 1024 * S; const h = new Float32Array(w * w);
		const c = canvas(w); const ctx = c.getContext('2d'); const img = ctx.createImageData(w, w); const d = img.data;
		const rc = canvas(w); const rctx = rc.getContext('2d'); const rimg = rctx.createImageData(w, w);
		const r = rng(5);
		const agg = new Float32Array(w * w);
		for (let k = 0; k < 9000 * S * S; k++) { const cx = (r() * w) | 0, cy = (r() * w) | 0; agg[cy * w + cx] = 0.4 + r() * 0.6; }
		for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
			const u = x / w, v = y / w; const i = y * w + x;
			const n1 = tfbm2(u * 5, v * 5, 5, 6, 21), n2 = tfbm2(u * 40, v * 40, 40, 3, 22), n3 = tfbm2(u * 2, v * 2, 2, 4, 23);
			const speck = agg[i];
			let base = 148 + (n1 - 0.5) * 50 + (n2 - 0.5) * 26 + (n3 - 0.5) * 30 - speck * 25;
			// trowel marks
			base += Math.sin((u * 3 + n1 * 0.6) * Math.PI * 14) * 2.5;
			const j = i * 4;
			d[j] = clamp(base * 1.0, 0, 255); d[j + 1] = clamp(base * 0.985, 0, 255); d[j + 2] = clamp(base * 0.95, 0, 255); d[j + 3] = 255;
			const rough = 200 + (n2 - 0.5) * 60 - (n3 > 0.62 ? 40 : 0);
			rimg.data[j] = rimg.data[j + 1] = rimg.data[j + 2] = clamp(rough, 0, 255); rimg.data[j + 3] = 255;
			h[i] = n2 * 0.4 + n1 * 0.3 - speck * 0.2;
		}
		ctx.putImageData(img, 0, 0); rctx.putImageData(rimg, 0, 0);
		// expansion joints at tile edges (the texture spans 4 m, joints every 4 m)
		ctx.fillStyle = 'rgba(40,40,38,0.85)'; ctx.fillRect(0, 0, w, 2 * S + 1); ctx.fillRect(0, 0, 2 * S + 1, w);
		for (let x = 0; x < w; x++) { h[x] -= 0.6; h[w + x] -= 0.4; h[x * w] -= 0.6; h[x * w + 1] -= 0.4; }
		T.concrete = toTex(c); T.concreteRough = toTex(rc, { srgb: false }); T.concreteNormal = toTex(heightToNormal(h, w, 2.2), { srgb: false });
	}

	// --- corrugated / painted steel wall sheet, 2 m tile
	{
		const w = 512 * S; const h = new Float32Array(w * w);
		const c = canvas(w); const ctx = c.getContext('2d'); const img = ctx.createImageData(w, w);
		for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
			const u = x / w, v = y / w; const i = y * w + x;
			const corr = Math.sin(u * Math.PI * 2 * 12);
			h[i] = corr * 0.5;
			const n = tfbm2(u * 6, v * 6, 6, 5, 31); const streak = tfbm2(u * 30, v * 2, 30, 3, 32);
			const g = 120 + (n - 0.5) * 30 - streak * 22 + corr * 6;
			img.data[i * 4] = g * 0.83; img.data[i * 4 + 1] = g * 0.9; img.data[i * 4 + 2] = g * 0.9; img.data[i * 4 + 3] = 255;
		}
		ctx.putImageData(img, 0, 0);
		T.wall = toTex(c); T.wallNormal = toTex(heightToNormal(h, w, 6), { srgb: false });
	}

	// --- brick lower wall, 2 m tile
	{
		const w = 512 * S; const c = canvas(w); const ctx = c.getContext('2d'); const h = new Float32Array(w * w);
		const img = ctx.createImageData(w, w); const r = rng(8);
		const rows = 26, cols = 8; const bh = w / rows, bw = w / cols;
		const tint = []; for (let i = 0; i < rows * cols * 2; i++) tint.push(r());
		for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
			const row = Math.floor(y / bh); const off = row % 2 ? bw / 2 : 0; const col = Math.floor(((x + off) % w) / bw);
			const lx = ((x + off) % w) - col * bw, ly = y - row * bh;
			const mortar = lx < 2 * S + 1 || ly < 2 * S + 1;
			const i = y * w + x; const n = tfbm2(x / w * 16, y / w * 16, 16, 4, 40);
			const t = tint[row * cols + col];
			let rr, gg, bb;
			if (mortar) { rr = gg = 150 + n * 30; bb = 140 + n * 30; h[i] = 0; } else {
				rr = 120 + t * 40 + (n - 0.5) * 40; gg = 62 + t * 18 + (n - 0.5) * 25; bb = 48 + t * 12 + (n - 0.5) * 20; h[i] = 0.6 + n * 0.3;
			}
			img.data[i * 4] = rr; img.data[i * 4 + 1] = gg; img.data[i * 4 + 2] = bb; img.data[i * 4 + 3] = 255;
		}
		ctx.putImageData(img, 0, 0);
		T.brick = toTex(c); T.brickNormal = toTex(heightToNormal(h, w, 3), { srgb: false });
	}

	// --- diamond tread plate for stairs and platforms
	{
		const w = 256; const h = new Float32Array(w * w);
		const c = canvas(w); const ctx = c.getContext('2d'); const img = ctx.createImageData(w, w);
		for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
			const i = y * w + x; let v = 0;
			for (const [cx, cy, a] of [[0.25, 0.25, 1], [0.75, 0.75, 1], [0.25, 0.75, -1], [0.75, 0.25, -1]]) {
				let dx = x / w - cx, dy = y / w - cy;
				const ca = Math.cos(a * 0.785), sa = Math.sin(a * 0.785);
				const rx = dx * ca - dy * sa, ry = dx * sa + dy * ca;
				const e = (rx * rx) / 0.012 + (ry * ry) / 0.0012;
				if (e < 1) v = Math.max(v, Math.sqrt(1 - e));
			}
			const n = tnoise2(x / 8, y / 8, 32, 50);
			h[i] = v + n * 0.05;
			const g = 120 + v * 40 + n * 20;
			img.data[i * 4] = g; img.data[i * 4 + 1] = g; img.data[i * 4 + 2] = g * 1.02; img.data[i * 4 + 3] = 255;
		}
		ctx.putImageData(img, 0, 0);
		T.tread = toTex(c); T.treadNormal = toTex(heightToNormal(h, w, 4), { srgb: false });
	}

	// --- rubber (road wheel tyres) and hose
	{
		const w = 128; const c = canvas(w); const ctx = c.getContext('2d'); const img = ctx.createImageData(w, w);
		for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
			const i = y * w + x; const n = tfbm2(x / w * 8, y / w * 8, 8, 4, 60);
			const g = 34 + n * 18; img.data[i * 4] = g; img.data[i * 4 + 1] = g; img.data[i * 4 + 2] = g; img.data[i * 4 + 3] = 255;
		}
		ctx.putImageData(img, 0, 0); T.rubber = toTex(c);
	}

	// --- grille / mesh alpha for engine deck intakes (repeat 8 cells per unit)
	{
		const w = 64; const c = canvas(w); const ctx = c.getContext('2d');
		ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, w);
		ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, 10); ctx.fillRect(0, 0, 10, w);
		T.grilleAlpha = toTex(c, { srgb: false });
	}

	// --- window sky (outside view), soft overcast to sunny gradient with distant shapes
	{
		const w = 512; const c = canvas(w, 256); const ctx = c.getContext('2d');
		const g = ctx.createLinearGradient(0, 0, 0, 256);
		g.addColorStop(0, '#b7d3ec'); g.addColorStop(0.55, '#e7eef2'); g.addColorStop(0.62, '#8c9a86'); g.addColorStop(1, '#5c6a55');
		ctx.fillStyle = g; ctx.fillRect(0, 0, w, 256);
		const r = rng(77);
		ctx.fillStyle = 'rgba(70,86,70,0.9)';
		for (let i = 0; i < 40; i++) { const x = r() * w, hh = 20 + r() * 50; ctx.beginPath(); ctx.ellipse(x, 160, 18 + r() * 30, hh, 0, 0, Math.PI * 2); ctx.fill(); }
		T.sky = toTex(c, { repeat: false });
	}

	// --- signs
	T.sign = (lines, { bg = '#f2b01e', fg = '#141414', w = 512, h = 256, stripe = false } = {}) => {
		const c = canvas(w, h); const ctx = c.getContext('2d');
		ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
		if (stripe) { ctx.fillStyle = fg; for (let x = -h; x < w; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 24, 0); ctx.lineTo(x + 24 + h * 0.2, h * 0.2); ctx.lineTo(x + h * 0.2, h * 0.2); ctx.fill(); } }
		ctx.strokeStyle = fg; ctx.lineWidth = 10; ctx.strokeRect(10, 10, w - 20, h - 20);
		ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
		const fs = lines.length > 1 ? h * 0.22 : h * 0.3;
		ctx.font = `800 ${fs}px "Barlow Condensed", Arial Narrow, Arial, sans-serif`;
		lines.forEach((l, i) => ctx.fillText(l, w / 2, h * (stripe ? 0.6 : 0.5) + (i - (lines.length - 1) / 2) * fs * 1.15, w - 44));
		return toTex(c, { repeat: false });
	};
	// hazard stripe band
	{
		const c = canvas(256, 32); const ctx = c.getContext('2d');
		ctx.fillStyle = '#e8a714'; ctx.fillRect(0, 0, 256, 32); ctx.fillStyle = '#151515';
		for (let x = -32; x < 256; x += 32) { ctx.beginPath(); ctx.moveTo(x, 32); ctx.lineTo(x + 16, 32); ctx.lineTo(x + 32, 0); ctx.lineTo(x + 16, 0); ctx.fill(); }
		T.hazard = toTex(c);
	}
	// gauge face for interior instruments
	T.gauge = (label = '') => {
		const c = canvas(128); const ctx = c.getContext('2d');
		ctx.fillStyle = '#121212'; ctx.beginPath(); ctx.arc(64, 64, 63, 0, Math.PI * 2); ctx.fill();
		ctx.strokeStyle = '#d8d2bf'; ctx.lineWidth = 2;
		for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.75 + i * 0.15); ctx.beginPath(); ctx.moveTo(64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50); ctx.lineTo(64 + Math.cos(a) * (i % 5 ? 44 : 38), 64 + Math.sin(a) * (i % 5 ? 44 : 38)); ctx.stroke(); }
		ctx.fillStyle = '#d8d2bf'; ctx.font = 'bold 14px Arial'; ctx.textAlign = 'center'; ctx.fillText(label, 64, 92);
		ctx.strokeStyle = '#e8e0c8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(64, 64); ctx.lineTo(64 + Math.cos(2.6) * 40, 64 + Math.sin(2.6) * 40); ctx.stroke();
		return toTex(c, { repeat: false });
	};
	return T;
}
