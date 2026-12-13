// Small shared helpers: seeded random numbers, value noise, math and geometry utilities.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function rng(seed = 1) {
	let s = seed >>> 0;
	return function () {
		s = (s + 0x6D2B79F5) >>> 0;
		let t = s;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

// Hash based 3D value noise, smooth, range [0, 1].
function hash3(x, y, z) {
	let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647);
	h = Math.imul(h ^ (h >>> 13), 1274126177);
	return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const fade = (t) => t * t * (3 - 2 * t);
export function vnoise3(x, y, z) {
	const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
	const xf = fade(x - xi), yf = fade(y - yi), zf = fade(z - zi);
	const l = (a, b, t) => a + (b - a) * t;
	const c000 = hash3(xi, yi, zi), c100 = hash3(xi + 1, yi, zi), c010 = hash3(xi, yi + 1, zi), c110 = hash3(xi + 1, yi + 1, zi);
	const c001 = hash3(xi, yi, zi + 1), c101 = hash3(xi + 1, yi, zi + 1), c011 = hash3(xi, yi + 1, zi + 1), c111 = hash3(xi + 1, yi + 1, zi + 1);
	return l(l(l(c000, c100, xf), l(c010, c110, xf), yf), l(l(c001, c101, xf), l(c011, c111, xf), yf), zf);
}
export function fbm3(x, y, z, oct = 4) {
	let a = 0.5, f = 1, s = 0, n = 0;
	for (let i = 0; i < oct; i++) { s += a * vnoise3(x * f, y * f, z * f); n += a; a *= 0.5; f *= 2.03; }
	return s / n;
}
// Tileable 2D value noise on a period grid, for textures.
export function tnoise2(x, y, period, seed = 0) {
	const xi = Math.floor(x), yi = Math.floor(y);
	const xf = fade(x - xi), yf = fade(y - yi);
	const m = (v) => ((v % period) + period) % period;
	const h = (a, b) => hash3(m(a), m(b), seed);
	const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
	return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
}
export function tfbm2(x, y, period, oct = 5, seed = 0) {
	let a = 0.5, f = 1, s = 0, n = 0;
	for (let i = 0; i < oct; i++) { s += a * tnoise2(x * f, y * f, period * f, seed + i * 17); n += a; a *= 0.5; f *= 2; }
	return s / n;
}

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

// Merge a list of geometries (non-indexed or indexed mixed) into one.
export function merge(list) {
	const clean = list.filter(Boolean).map((g) => {
		let x = g.index ? g.toNonIndexed() : g;
		for (const k of Object.keys(x.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') x.deleteAttribute(k);
		if (!x.attributes.uv) {
			x.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(x.attributes.position.count * 2), 2));
		}
		if (!x.attributes.normal) x.computeVertexNormals();
		return x;
	});
	if (!clean.length) return new THREE.BufferGeometry();
	return mergeGeometries(clean, false);
}

// Apply a transform to a geometry and return it (chainable helper).
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
export function place(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
	_e.set(rx, ry, rz, 'XYZ'); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(sx, sy, sz);
	_m.compose(_p, _q, _s);
	g.applyMatrix4(_m);
	return g;
}

// Box geometry from min/max corners.
export function boxMM(x0, y0, z0, x1, y1, z1) {
	const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
	g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
	return g;
}

// Slab from a side profile (points [z, y], counter clockwise with z to the right, y up) between
// x = xa(y, z) and x = xb(y, z), xa < xb. Keep xa / xb affine in y and z so side faces stay planar.
export function profileSlab(profile, xa, xb, opts = {}) {
	const { sides = true, band = true, skip = null, sideA = true, sideB = true } = opts;
	const pos = [];
	const n = profile.length;
	const P = (i, s) => { const [z, y] = profile[i]; return [s < 0 ? xa(y, z) : xb(y, z), y, z]; };
	const tri = (a, b, c) => pos.push(...a, ...b, ...c);
	if (band) {
		for (let i = 0; i < n; i++) {
			if (skip && skip.includes(i)) continue;
			const j = (i + 1) % n;
			const a = P(i, -1), b = P(j, -1), c = P(j, 1), d = P(i, 1);
			tri(a, c, b); tri(a, d, c);
		}
	}
	if (sides) {
		const shape = new THREE.Shape(profile.map(([z, y]) => new THREE.Vector2(z, y)));
		const sg = new THREE.ShapeGeometry(shape);
		const sp = sg.attributes.position; const idx = sg.index.array;
		for (let k = 0; k < idx.length; k += 3) {
			const v = [idx[k], idx[k + 1], idx[k + 2]].map((i) => [sp.getX(i), sp.getY(i)]);
			const R = v.map(([z, y]) => [xb(y, z), y, z]);
			const L = v.map(([z, y]) => [xa(y, z), y, z]);
			if (sideB) tri(R[0], R[2], R[1]);
			if (sideA) tri(L[0], L[1], L[2]);
		}
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.computeVertexNormals();
	return g;
}
export function profileLoft(profile, halfW, opts = {}) {
	return profileSlab(profile, (y, z) => -halfW(y, z), (y, z) => halfW(y, z), opts);
}

// Flip a geometry inside out (for rooms seen from inside).
export function invert(g) {
	g = g.index ? g.toNonIndexed() : g;
	const p = g.attributes.position.array;
	for (let i = 0; i < p.length; i += 9) for (let c = 0; c < 3; c++) { const t = p[i + 3 + c]; p[i + 3 + c] = p[i + 6 + c]; p[i + 6 + c] = t; }
	g.deleteAttribute('normal'); g.computeVertexNormals();
	return g;
}

// Quad from four corners, counter clockwise seen from the front.
export function quad(a, b, c, d) {
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
	g.computeVertexNormals();
	return g;
}

// Flat horizontal plate (shape in x/z plane) with optional circular or polygon holes, facing up or down.
export function plateXZ(outline, holes = [], y = 0, up = true) {
	const shape = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z)));
	for (const h of holes) {
		const p = new THREE.Path();
		if (h.r) p.absarc(h.x, -h.z, h.r, 0, Math.PI * 2, true); else p.setFromPoints(h.pts.map(([x, z]) => new THREE.Vector2(x, -z)));
		shape.holes.push(p);
	}
	const g = new THREE.ShapeGeometry(shape, 24);
	g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
	let ng = g.toNonIndexed(); ng.deleteAttribute('uv');
	if (!up) ng = invert(ng);
	ng.computeVertexNormals();
	return ng;
}

// Lathe around the Y axis then orient: axis 'x' or 'z'.
export function lathe(points, segs = 24, axis = 'y') {
	const g = new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segs);
	if (axis === 'x') g.rotateZ(-Math.PI / 2);
	if (axis === 'z') g.rotateX(Math.PI / 2);
	return g;
}

export function cyl(r0, r1, h, segs = 16, axis = 'y', open = false) {
	const g = new THREE.CylinderGeometry(r1, r0, h, segs, 1, open);
	if (axis === 'x') g.rotateZ(-Math.PI / 2);
	if (axis === 'z') g.rotateX(Math.PI / 2);
	return g;
}

// Tube along a list of points (weld beads, pipes, hoses).
export function tube(points, r = 0.02, segs = 6, tubular = null, closed = false) {
	const curve = new THREE.CatmullRomCurve3(points.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p))), closed, 'catmullrom', 0.2);
	return new THREE.TubeGeometry(curve, tubular || Math.max(4, points.length * 6), r, segs, closed);
}

// Lumpy weld bead along a polyline.
export function weld(points, r = 0.018) {
	const pts = points.map((p) => new THREE.Vector3(...p));
	const curve = new THREE.CurvePath();
	for (let i = 0; i < pts.length - 1; i++) curve.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
	const len = curve.getLength();
	const steps = Math.max(4, Math.round(len / 0.03));
	const g = new THREE.TubeGeometry(curve, steps, r, 5, false);
	const p = g.attributes.position; const nrm = g.attributes.normal;
	for (let i = 0; i < p.count; i++) {
		const ring = Math.floor(i / 6);
		const k = 1 + 0.35 * Math.sin(ring * 2.1) * 0.5 + 0.18 * Math.sin(ring * 0.7);
		p.setXYZ(i, p.getX(i) + nrm.getX(i) * r * (k - 1), p.getY(i) + nrm.getY(i) * r * (k - 1), p.getZ(i) + nrm.getZ(i) * r * (k - 1));
	}
	g.computeVertexNormals();
	return g;
}

// Give a geometry a flat colour (sRGB triplet) plus roughness and metalness attributes, non-indexed.
const _c = new THREE.Color();
export function paint(geo, color, rough = 0.6, metal = 0.1) {
	let g = geo.index ? geo.toNonIndexed() : geo;
	for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
	if (!g.attributes.normal) g.computeVertexNormals();
	const n = g.attributes.position.count;
	_c.setRGB(color[0], color[1], color[2], THREE.SRGBColorSpace);
	const c = new Float32Array(n * 3), m = new Float32Array(n * 2);
	for (let i = 0; i < n; i++) { c[i * 3] = _c.r; c[i * 3 + 1] = _c.g; c[i * 3 + 2] = _c.b; m[i * 2] = rough; m[i * 2 + 1] = metal; }
	g.setAttribute('color', new THREE.BufferAttribute(c, 3));
	g.setAttribute('dmat', new THREE.BufferAttribute(m, 2));
	return g;
}
// Merge painted geometries (all carry position, normal, color, dmat).
export function mergePainted(list) {
	return mergeGeometries(list.filter(Boolean), false);
}

// Axis aligned rectangle on plane axis = c (axis 0 x, 1 y, 2 z) spanning the two other axes in order,
// facing +axis (sign 1) or -axis (sign -1).
export function rect(axis, sign, c, u0, u1, v0, v1) {
	const ax = [0, 1, 2].filter((a) => a !== axis);
	const Pt = (u, v) => { const p = [0, 0, 0]; p[axis] = c; p[ax[0]] = u; p[ax[1]] = v; return p; };
	const a = Pt(u0, v0), b = Pt(u1, v0), cc = Pt(u1, v1), d = Pt(u0, v1);
	const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
	const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
	return n[axis] * sign >= 0 ? quad(a, b, cc, d) : quad(a, d, cc, b);
}
// Inward facing room box; skip: list of 'px','nx','py','ny','pz','nz' faces to leave out.
export function roomBox(x0, y0, z0, x1, y1, z1, skip = []) {
	const f = [];
	if (!skip.includes('nx')) f.push(rect(0, 1, x0, y0, y1, z0, z1));
	if (!skip.includes('px')) f.push(rect(0, -1, x1, y0, y1, z0, z1));
	if (!skip.includes('ny')) f.push(rect(1, 1, y0, x0, x1, z0, z1));
	if (!skip.includes('py')) f.push(rect(1, -1, y1, x0, x1, z0, z1));
	if (!skip.includes('nz')) f.push(rect(2, 1, z0, x0, x1, y0, y1));
	if (!skip.includes('pz')) f.push(rect(2, -1, z1, x0, x1, y0, y1));
	return mergeGeometries(f, false);
}
