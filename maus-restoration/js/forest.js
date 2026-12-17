// Forest trees built from alpha cards: Norway spruce (photo twig atlas, CC0 Poly Haven fir_tree_01),
// silver birch and undergrowth (painted leaf sprays). Branch whorls, drooping lower branches, a bare
// lower trunk inside the stand, crown shading darker towards the trunk and the base.
import * as THREE from 'three';
import { rng } from './util.js';

// ---------------------------------------------------------------- card builder
function Cards() {
	const pos = [], nrm = [], uv = [], col = [], idx = [];
	const up = new THREE.Vector3(0, 1, 0), s0 = new THREE.Vector3(), s1 = new THREE.Vector3(), t = new THREE.Vector3();
	return {
		// quad from origin o along d (length L), width w, rolled by roll around d; cell rect [u0,v0,u1,v1]; shade per end
		quad(o, d, L, w, roll, cell, nBase, nTip, cBase, cTip) {
			s0.crossVectors(d, up); if (s0.lengthSq() < 1e-6) s0.set(1, 0, 0); s0.normalize();
			t.crossVectors(d, s0).normalize();
			s1.copy(s0).multiplyScalar(Math.cos(roll)).addScaledVector(t, Math.sin(roll)).multiplyScalar(w / 2);
			const b = pos.length / 3;
			const P = [o.clone().sub(s1), o.clone().add(s1), o.clone().add(s1).addScaledVector(d, L), o.clone().sub(s1).addScaledVector(d, L)];
			const U = [[cell[0], cell[1]], [cell[2], cell[1]], [cell[2], cell[3]], [cell[0], cell[3]]];
			for (let i = 0; i < 4; i++) {
				pos.push(P[i].x, P[i].y, P[i].z); uv.push(...U[i]);
				const n = i < 2 ? nBase : nTip, c = i < 2 ? cBase : cTip; nrm.push(n.x, n.y, n.z); col.push(c, c, c);
			}
			idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
		},
		geo() {
			const g = new THREE.BufferGeometry();
			g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
			g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
			g.setIndex(idx); g.computeBoundingSphere(); return g;
		},
	};
}
// outward foliage normal: away from the trunk axis and a little up, so crowns shade like a volume
const outN = (x, z, upk = 0.45) => { const l = Math.hypot(x, z) || 1; return new THREE.Vector3(x / l * 0.8, upk, z / l * 0.8).normalize(); };
const cellOf = (i, n = 2) => { const c = i % n, r = Math.floor(i / n); return [c / n + 0.004, 1 - (r + 1) / n + 0.004, (c + 1) / n - 0.004, 1 - r / n - 0.004]; };

// ---------------------------------------------------------------- Norway spruce
export function spruceGeo({ H = 18, base = 0.3, lod = 0, seed = 1 } = {}) {
	const r = rng(seed); const C = Cards();
	const yb = H * base, Rmax = H * 0.155;
	const step = lod ? 0.8 : 0.5;
	for (let y = yb, wi = 0; y < H - 0.7; y += step * (0.85 + r() * 0.3), wi++) {
		const t = (y - yb) / (H - yb);
		const R = Rmax * Math.pow(1 - t, 0.82) * (0.85 + r() * 0.3) + 0.25;
		const nb = lod ? 6 : 6 + (r() < 0.5 ? 1 : 0); const ph = r() * 6.28;
		for (let b = 0; b < nb; b++) {
			const a = ph + b / nb * Math.PI * 2 + (r() - 0.5) * 0.5;
			const droop = 0.18 - 0.62 * (1 - t) + (r() - 0.5) * 0.15; // tops reach up, the lower boughs hang
			const nC = lod ? 1 : Math.max(1, Math.round(R / 0.9));
			const tr = H * 0.016 * (1 - t * 0.85);
			const o = new THREE.Vector3(Math.cos(a) * tr, y, Math.sin(a) * tr);
			for (let c = 0; c < nC; c++) {
				const da = c === 0 ? 0 : (c % 2 ? 0.32 : -0.32) * (0.7 + r() * 0.6);
				const dr = droop - c * 0.12;
				const d = new THREE.Vector3(Math.cos(a + da) * Math.cos(dr), Math.sin(dr), Math.sin(a + da) * Math.cos(dr)).normalize();
				const s = (c / nC) * R * 0.82;
				const L = Math.min(R, (R / nC) * 1.45 + 0.25); const w = L * (lod ? 1.05 : 0.82);
				const oo = o.clone().addScaledVector(new THREE.Vector3(Math.cos(a), Math.sin(droop), Math.sin(a)).normalize(), s);
				const cell = cellOf((r() * 4) | 0);
				const inner = 0.42 + 0.25 * t + (s / R) * 0.2, outer = 0.78 + 0.22 * t;
				const nb0 = outN(oo.x, oo.z), nb1 = outN(oo.x + d.x * L, oo.z + d.z * L, 0.55);
				for (const roll of lod ? [0.6, -0.6] : [0.55, -0.55]) C.quad(oo, d, L, w, roll + (r() - 0.5) * 0.3, cell, nb0, nb1, inner, outer);
			}
		}
	}
	// leader shoot
	for (const a of [0, Math.PI / 2]) C.quad(new THREE.Vector3(0, H - 1.5, 0), new THREE.Vector3(0, 1, 0), 2.0, 0.9, a, cellOf(1), new THREE.Vector3(Math.cos(a), 0.6, Math.sin(a)).normalize(), new THREE.Vector3(0, 1, 0), 0.8, 1.0);
	const foliage = C.geo();
	// trunk: tapered, bark uv about 1.3 m per repeat
	const seg = lod ? 6 : 9;
	const trunk = new THREE.CylinderGeometry(H * 0.0035, H * 0.017, H, seg, lod ? 1 : 4, true).translate(0, H / 2, 0);
	{ const p = trunk.attributes.position, uv = trunk.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, uv.getX(i) * 3, p.getY(i) / 1.3); }
	// root flare
	const flare = new THREE.CylinderGeometry(H * 0.017, H * 0.03, 0.55, seg, 1, true).translate(0, 0.27, 0);
	{ const p = flare.attributes.position, uv = flare.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, uv.getX(i) * 3, p.getY(i) / 1.3); }
	return { foliage, trunk, flare };
}

// ---------------------------------------------------------------- birch and undergrowth
// painted leaf spray: drooping twigs hung from the top of the sprite, small toothed leaves
export function leafAtlas(kind = 'birch') {
	const S = 512; const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
	const r = rng(kind === 'birch' ? 31 : 47);
	x.fillStyle = kind === 'birch' ? 'rgb(84,104,52)' : 'rgb(62,82,40)'; x.fillRect(0, 0, S, S);
	const img = x.getImageData(0, 0, S, S); for (let i = 3; i < img.data.length; i += 4) img.data[i] = 0; x.putImageData(img, 0, 0);
	for (let cell = 0; cell < 4; cell++) {
		const cx = (cell % 2) * 256, cy = Math.floor(cell / 2) * 256;
		x.save(); x.beginPath(); x.rect(cx, cy, 256, 256); x.clip();
		const twigs = kind === 'birch' ? 9 : 8;
		for (let tw = 0; tw < twigs; tw++) {
			let px = cx + 128 + (r() - 0.5) * 70, py = cy + 10 + r() * 40; let ang = Math.PI / 2 + (r() - 0.5) * 1.3;
			const len = kind === 'birch' ? 110 + r() * 90 : 120 + r() * 70;
			x.strokeStyle = 'rgba(70,50,35,1)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(px, py);
			const pts = [];
			for (let s = 0; s < len; s += 6) { ang += (Math.PI / 2 - ang) * 0.05 + (r() - 0.5) * 0.12; px += Math.cos(ang) * 6; py += Math.sin(ang) * 6; x.lineTo(px, py); pts.push([px, py, ang]); }
			x.stroke();
			for (const [lx, ly, la] of pts) {
				if (r() < 0.12) continue;
				const side = r() < 0.5 ? -1 : 1; const ll = kind === 'birch' ? 12 + r() * 9 : 9 + r() * 10; const lw = ll * (kind === 'birch' ? 0.62 : 0.5);
				const g = 90 + r() * 60, rr = g * (0.55 + r() * 0.25), b = g * 0.35;
				x.save(); x.translate(lx, ly); x.rotate(la + side * (0.8 + r() * 0.6));
				x.fillStyle = `rgb(${rr | 0},${g | 0},${b | 0})`;
				x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(lw, ll * 0.35, ll * 0.15, ll); x.quadraticCurveTo(-lw, ll * 0.35, 0, 0); x.fill();
				x.strokeStyle = 'rgba(40,55,20,0.5)'; x.lineWidth = 0.7; x.beginPath(); x.moveTo(0, 0); x.lineTo(ll * 0.12, ll * 0.9); x.stroke();
				x.restore();
			}
		}
		x.restore();
	}
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function birchGeo({ H = 15, lod = 0, seed = 3 } = {}) {
	const r = rng(seed); const C = Cards();
	const n = lod ? 40 : 150; const cy = H * 0.66, ry = H * 0.3, rx = H * 0.19;
	for (let i = 0; i < n; i++) {
		const a = r() * 6.28, e = (r() - 0.35) * 2.2; const k = 0.55 + 0.45 * Math.sqrt(r());
		const px = Math.cos(a) * rx * k * Math.cos(e * 0.5), pz = Math.sin(a) * rx * k * Math.cos(e * 0.5), py = cy + Math.sin(e * 0.7) * ry * k;
		const L = (lod ? 2.8 : 1.9) * (0.8 + r() * 0.4);
		const top = new THREE.Vector3(px, py + L * 0.5, pz);
		const d = new THREE.Vector3((r() - 0.5) * 0.3, -1, (r() - 0.5) * 0.3).normalize();
		const roll = a + Math.PI / 2 + (r() - 0.5) * 0.8;
		const shade = 0.55 + 0.45 * (k - 0.55) / 0.45 * 0.6 + (py - cy) / ry * 0.15;
		C.quad(top, d, L, L * 0.95, roll, cellOf((r() * 4) | 0), outN(px, pz, 0.4), outN(px, pz, 0.2), shade, shade * 0.85);
	}
	const foliage = C.geo();
	const trunk = new THREE.CylinderGeometry(H * 0.004, H * 0.011, H * 0.88, lod ? 6 : 8, lod ? 1 : 3, true).translate(0, H * 0.44, 0);
	return { foliage, trunk };
}
export function bushGeo2({ lod = 0, seed = 9 } = {}) {
	const r = rng(seed); const C = Cards(); const n = lod ? 8 : 16;
	for (let i = 0; i < n; i++) {
		const a = r() * 6.28; const px = Math.cos(a) * 0.45 * r(), pz = Math.sin(a) * 0.45 * r();
		const L = 0.9 + r() * 0.5; const d = new THREE.Vector3(Math.cos(a) * 0.5, 0.85, Math.sin(a) * 0.5).normalize();
		C.quad(new THREE.Vector3(px, 0, pz), d, L, L, a + (r() - 0.5), cellOf((r() * 4) | 0), outN(px || 0.1, pz, 0.5), outN(px || 0.1, pz, 0.8), 0.5, 0.95);
	}
	// sprites hang from their top: flip v so the leaves grow upward from the ground
	const g = C.geo(); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const v = uv.getY(i); const row = v > 0.5 ? 0.5 : 0; uv.setY(i, row + (0.5 - (v - row))); }
	return g;
}

// ---------------------------------------------------------------- foliage material: alpha cards lit as a volume
export function foliageMaterial(map, { color = 0xffffff, a2c = false, cut = 0.5, boost = 0.28 } = {}) {
	const m = new THREE.MeshStandardMaterial({ map, color, alphaTest: cut, side: THREE.DoubleSide, vertexColors: true, roughness: 0.82, metalness: 0, alphaToCoverage: a2c });
	m.onBeforeCompile = (sh) => {
		// keep the outward normal on both faces (a card seen from behind is not darker)
		sh.fragmentShader = sh.fragmentShader.replace('normal *= faceDirection;', '').replace('nonPerturbedNormal *= faceDirection;', '')
			// keep thin needles from vanishing in the mip chain at distance
			.replace('#include <map_fragment>', `#include <map_fragment>
			{ vec2 dx = dFdx(vMapUv) * 1024.0, dy = dFdy(vMapUv) * 1024.0; float lod = max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy)))); diffuseColor.a *= 1.0 + lod * ${boost.toFixed(2)}; }`)
			// light through the needles: back lit cards glow a little
			.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
			reflectedLight.indirectDiffuse += diffuseColor.rgb * 0.06;`);
	};
	m.customProgramCacheKey = () => 'foliage-v1-' + boost.toFixed(2);
	return m;
}

// ---------------------------------------------------------------- grass tufts: painted blades on three crossed cards
export function grassAtlas() {
	const S = 256; const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); const r = rng(55);
	for (let i = 0; i < 170; i++) {
		const bx = 20 + r() * (S - 40), h = 70 + r() * 170, lean = (r() - 0.5) * 50, w = 2 + r() * 3.5;
		const g = 80 + r() * 80, dry = r() < 0.22;
		x.fillStyle = dry ? `rgb(${150 + r() * 40 | 0},${135 + r() * 30 | 0},${80 + r() * 20 | 0})` : `rgb(${g * 0.62 | 0},${g | 0},${g * 0.36 | 0})`;
		x.beginPath(); x.moveTo(bx - w, S); x.quadraticCurveTo(bx + lean * 0.3, S - h * 0.6, bx + lean, S - h); x.quadraticCurveTo(bx + lean * 0.3 + w * 0.4, S - h * 0.6, bx + w, S); x.fill();
	}
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function grassTuftGeo() {
	const C = Cards(); const up = new THREE.Vector3(0, 1, 0);
	for (let i = 0; i < 3; i++) {
		const a = i / 3 * Math.PI;
		C.quad(new THREE.Vector3(0, 0, 0), up, 0.42, 0.62, a, [0, 0, 1, 1], new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1, 0), 0.55, 1.0);
	}
	return C.geo();
}
