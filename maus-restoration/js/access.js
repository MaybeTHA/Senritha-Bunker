// Movable access equipment: mobile stairs and the gun scaffold. Each one is a group in its own local
// frame (origin at the centre of its footprint) so it can be pushed around the hall. Walking surfaces
// use invisible ramps instead of the visible treads, and the sides carry invisible rails, so going up
// or down never catches a step edge or lets you slip off the side.
import * as THREE from 'three';
import { boxMM, cyl, tube, lathe } from './util.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function mergeGeo(list) {
	const out = list.map((g) => { const n = g.index ? g.toNonIndexed() : g; if (!n.attributes.uv) n.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2)); if (!n.attributes.normal) n.computeVertexNormals(); for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); return n; });
	return mergeGeometries(out, false);
}
// walkable ramp through four corners, always facing up
function ramp(a, b, c, d) {
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.computeVertexNormals();
	if (g.attributes.normal.getY(0) < 0) { g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...c, ...b, ...a, ...d, ...c], 3)); g.computeVertexNormals(); }
	return g;
}
// caster wheel with fork, at local (x, z)
function caster(x, z) {
	return [cyl(0.065, 0.065, 0.045, 14, 'x').translate(x, 0.065, z), boxMM(x - 0.04, 0.06, z - 0.03, x + 0.04, 0.16, z + 0.03), cyl(0.02, 0.02, 0.05, 8).translate(x, 0.185, z)];
}

// pressed steel grating: bearing bars every 30 mm, twisted cross rods every 100 mm, open in between
let GR = null;
function gratingMat() {
	if (GR) return GR;
	const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
	x.clearRect(0, 0, S, S);
	for (let i = 0; i < 8; i++) { const px = i * S / 8; const g = x.createLinearGradient(px, 0, px + 5, 0); g.addColorStop(0, '#8d9093'); g.addColorStop(0.5, '#c4c7c9'); g.addColorStop(1, '#6d7073'); x.fillStyle = g; x.fillRect(px, 0, 5, S); }
	for (let j = 0; j < 2; j++) { const py = j * S / 2 + 10; x.fillStyle = '#9a9da0'; x.fillRect(0, py, S, 6); x.fillStyle = 'rgba(40,40,40,0.4)'; for (let i = 0; i < S; i += 8) x.fillRect(i, py + 1, 3, 4); }
	// grime in the corners
	const d = x.getImageData(0, 0, S, S); let sd = 3; const rr = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
	for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3] > 0) { const k = 0.8 + rr() * 0.25; d.data[i] *= k; d.data[i + 1] *= k; d.data[i + 2] *= k * 0.97; }
	x.putImageData(d, 0, 0);
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
	GR = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.55, metalness: 0.75 });
	return GR;
}
// grating panel between (x0, z0) and (x1, z1) at height y: top face and the bars' lower edge 30 mm below
function gratePanel(x0, y, z0, x1, z1, alongX = false) {
	const out = [];
	for (const dy of [0, -0.03]) {
		const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y + dy, (z0 + z1) / 2);
		const p = g.attributes.position, uv = g.attributes.uv;
		for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 0.24, v = p.getZ(i) / 0.24; if (alongX) uv.setXY(i, v, u); else uv.setXY(i, u, v); }
		out.push(g);
	}
	return out;
}
// C channel along +z from the origin, web on the outer side (s = +1 or -1), height h
function channel(L, h = 0.16, s = 1, w = 0.05) {
	const xo = s * w / 2;
	return [boxMM(xo - 0.003, -h, 0, xo + 0.003, 0, L), boxMM(-w / 2, -0.007, 0, w / 2, 0, L), boxMM(-w / 2, -h, 0, w / 2, -h + 0.007, L)];
}
const hexBolt = (x, y, z, axis = 'x') => cyl(0.012, 0.012, 0.012, 6, axis).translate(x, y, z);

export function buildAccess(mats, T) {
	const items = [];
	const ghost = new THREE.MeshBasicMaterial({ visible: false });
	const make = (id, label, pos, rotY) => {
		const g = new THREE.Group(); g.position.copy(pos); g.rotation.y = rotY;
		const it = { id, label, group: g, colliders: [], visuals: [], half: [0, 0], home: { pos: pos.clone(), rotY } };
		it.add = (mesh, { col = false, surface = 'grate', cast = true } = {}) => { mesh.castShadow = cast; mesh.receiveShadow = true; g.add(mesh); mesh.userData.movable = it; if (col) { mesh.userData.surface = surface; it.colliders.push(mesh); } if (mesh.material.visible !== false) it.visuals.push(mesh); return mesh; };
		items.push(it); return it;
	};
	const rubber = mats.rubber, yellow = mats.yellow, tread = mats.tread, steel = mats.steel, dark = mats.dark;

	// ------------------------------------------------------------ mobile stairs (deck height 2.06)
	{
		const it = make('stairs', 'mobile stairs', new THREE.Vector3(2.515, 0, 1.1), 0);
		const top = 2.06, hw = 0.535, pz0 = -2.7, pz1 = -0.6, steps = 11, run = 0.3, rise = top / (steps + 1);
		const zEnd = pz1 + (steps + 1) * run;
		it.half = [hw, (zEnd - pz0) / 2]; it.center = new THREE.Vector3(0, 0, (zEnd + pz0) / 2);
		// visible: platform grating, treads, stringers, legs, bracing, rails, casters, push handle, signs
		const gr = gratingMat(); const gp = [...gratePanel(-hw + 0.03, top, pz0 + 0.03, hw - 0.03, pz1 - 0.03)];
		const edge = [boxMM(-hw, top - 0.03, pz0, hw, top, pz0 + 0.03), boxMM(-hw, top - 0.03, pz1 - 0.03, hw, top, pz1), boxMM(-hw, top - 0.03, pz0, -hw + 0.03, top, pz1), boxMM(hw - 0.03, top - 0.03, pz0, hw, top, pz1)];
		for (let i = 0; i < steps; i++) {
			const y = top - (i + 1) * rise; const za = pz1 + i * run;
			gp.push(...gratePanel(-hw + 0.06, y, za, hw - 0.06, za + run + 0.02, true));
			// tread end plates bolted to the stringers, a nosing angle at the front
			for (const sx of [-1, 1]) { edge.push(boxMM(sx * (hw - 0.06) - 0.003, y - 0.05, za, sx * (hw - 0.06) + 0.003, y, za + run + 0.02)); edge.push(hexBolt(sx * (hw - 0.045), y - 0.025, za + 0.06), hexBolt(sx * (hw - 0.045), y - 0.025, za + run - 0.04)); }
			edge.push(boxMM(-hw + 0.06, y - 0.03, za + run - 0.005, hw - 0.06, y, za + run + 0.02));
		}
		it.add(new THREE.Mesh(mergeGeo(gp), gr));
		it.add(new THREE.Mesh(mergeGeo(edge), steel));
		const nos = []; for (let i = 0; i < steps; i++) { const y = top - (i + 1) * rise; const za = pz1 + i * run; nos.push(boxMM(-hw + 0.05, y - 0.005, za + run - 0.02, hw - 0.05, y + 0.004, za + run + 0.02)); }
		it.add(new THREE.Mesh(mergeGeo(nos), new THREE.MeshStandardMaterial({ map: T.hazard, roughness: 0.6 })), { cast: false });
		const fr = [];
		for (const x of [-hw + 0.02, hw - 0.02]) {
			fr.push(boxMM(x - 0.03, 0, pz0, x + 0.03, top - 0.06, pz0 + 0.06), boxMM(x - 0.03, 0, pz1 - 0.06, x + 0.03, top - 0.06, pz1));
			const L = Math.hypot(zEnd - pz1, top); for (const str of channel(L, 0.16, Math.sign(x))) { str.rotateX(Math.atan2(top, zEnd - pz1)); str.translate(x, top, pz1); fr.push(str); }
			for (const [bz, by] of [[pz0 + 0.03, 0.16], [pz1 - 0.03, 0.16], [pz0 + 0.03, top - 0.1], [pz1 - 0.03, top - 0.1]]) fr.push(hexBolt(x + Math.sign(x) * 0.034, by, bz));
			for (const bz of [pz0, pz1 - 0.06]) fr.push(boxMM(x - 0.05, 0.2, bz - 0.01, x + 0.05, 0.21, bz + 0.07));
			const br = boxMM(-0.02, -0.02, 0, 0.02, 0.02, Math.hypot(pz1 - pz0, top - 0.3)); br.rotateX(-Math.atan2(top - 0.3, pz1 - pz0)); br.translate(x, 0.2, pz0); fr.push(br);
		}
		for (const z of [pz0, pz1]) fr.push(boxMM(-hw, 0.12, z - 0.03, hw, 0.2, z + 0.03));
		fr.push(boxMM(-hw, top - 0.14, pz0, hw, top - 0.06, pz0 + 0.05), boxMM(-hw, top - 0.14, pz1 - 0.05, hw, top - 0.06, pz1));
		it.add(new THREE.Mesh(mergeGeo(fr), yellow));
		const hr = [];
		const xo = hw - 0.02, xi = -hw + 0.02;
		hr.push(tube([[xo, top + 1.0, pz0], [xo, top + 1.0, pz1], [xo, 0.95, zEnd - 0.25]], 0.025, 6, 24));
		hr.push(tube([[xo, top + 0.5, pz0], [xo, top + 0.5, pz1], [xo, 0.5, zEnd - 0.25]], 0.018, 6, 24));
		hr.push(tube([[xi, top + 1.0, pz1], [xi, 0.95, zEnd - 0.25]], 0.025, 6, 12));
		hr.push(tube([[xi, top + 1.0, pz0], [xo, top + 1.0, pz0]], 0.025, 6, 4), tube([[xi, top + 0.5, pz0], [xo, top + 0.5, pz0]], 0.018, 6, 4));
		for (const [x, z] of [[xo, pz0], [xo, pz1], [xi, pz0], [xi, pz1]]) hr.push(cyl(0.022, 0.022, 1.0, 8).translate(x, top + 0.5, z));
		for (const x of [xo, xi]) hr.push(cyl(0.022, 0.022, 0.95, 8).translate(x, 0.475, zEnd - 0.25));
		it.add(new THREE.Mesh(mergeGeo(hr), yellow));
		it.add(new THREE.Mesh(mergeGeo([...caster(-hw + 0.1, pz0 + 0.1), ...caster(hw - 0.1, pz0 + 0.1), ...caster(-hw + 0.1, zEnd - 0.4), ...caster(hw - 0.1, zEnd - 0.4)]), rubber), { cast: false });
		// push handle at the back of the platform
		it.add(new THREE.Mesh(tube([[-0.3, 0.95, pz0], [-0.3, 1.05, pz0 - 0.18], [0.3, 1.05, pz0 - 0.18], [0.3, 0.95, pz0]], 0.02, 6, 16), dark));
		const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.22), new THREE.MeshStandardMaterial({ map: T.sign(['MAX. 2 PERSONEN'], { w: 256, h: 112 }) })); sign.position.set(hw + 0.005, 1.2, pz0 + 1.0); sign.rotation.y = Math.PI / 2; it.add(sign, { cast: false });
		// collision: solid body under the platform, ramp over the stairs, rails at the sides
		it.add(new THREE.Mesh(boxMM(-hw, 0, pz0, hw, top, pz1), ghost), { col: true });
		it.add(new THREE.Mesh(ramp([-hw, top, pz1], [hw, top, pz1], [hw, 0, zEnd], [-hw, 0, zEnd]), ghost), { col: true });
		it.add(new THREE.Mesh(mergeGeo([boxMM(hw - 0.05, 0, pz1, hw, top + 1.0, zEnd - 0.2), boxMM(-hw, 0, pz1, -hw + 0.05, top + 1.0, zEnd - 0.2)]), ghost), { col: true, surface: 'metal' });
		it.add(new THREE.Mesh(mergeGeo([boxMM(hw - 0.06, top, pz0, hw, top + 1.0, pz1), boxMM(-hw, top, pz0 - 0.04, hw, top + 1.0, pz0)]), ghost), { col: true, surface: 'metal' });
	}

	// ------------------------------------------------------------ gun scaffold (platform 1.95 under the barrel)
	{
		const it = make('scaffold', 'gun scaffold', new THREE.Vector3(-1.65, 0, 5.515), 0);
		const top = 1.95, x0 = -1.45 + 1.65, x1 = 1.45 + 1.65, sz0 = 4.78 - 5.515, sz1 = 6.25 - 5.515;
		const steps = 10, run = 0.3, rise = top / (steps + 1), wz0 = sz0 + 0.2, wz1 = sz0 + 1.15;
		const xEnd = x0 - (steps + 1) * run;
		it.half = [(x1 - xEnd) / 2, (sz1 - sz0) / 2]; it.center = new THREE.Vector3((x1 + xEnd) / 2, 0, (sz0 + sz1) / 2);
		const gr = gratingMat(); const gp = [...gratePanel(x0 + 0.03, top, sz0 + 0.03, x1 - 0.03, sz1 - 0.03, true)];
		const edge = [boxMM(x0, top - 0.03, sz0, x1, top, sz0 + 0.03), boxMM(x0, top - 0.03, sz1 - 0.03, x1, top, sz1), boxMM(x0, top - 0.03, sz0, x0 + 0.03, top, sz1), boxMM(x1 - 0.03, top - 0.03, sz0, x1, top, sz1), boxMM((x0 + x1) / 2 - 0.015, top - 0.03, sz0, (x0 + x1) / 2 + 0.015, top, sz1)];
		const fr = [];
		for (const [x, z] of [[x0, sz0], [x1, sz0], [x0, sz1], [x1, sz1], [(x0 + x1) / 2, sz0], [(x0 + x1) / 2, sz1]]) fr.push(boxMM(x - 0.04, 0, z - 0.04, x + 0.04, top - 0.06, z + 0.04));
		for (const y of [0.4, 1.2]) { fr.push(boxMM(x0, y, sz0 - 0.02, x1, y + 0.05, sz0 + 0.02), boxMM(x0, y, sz1 - 0.02, x1, y + 0.05, sz1 + 0.02), boxMM(x1 - 0.02, y, sz0, x1 + 0.02, y + 0.05, sz1)); }
		for (const z of [sz0, sz1]) { const d = boxMM(-0.015, -0.015, 0, 0.015, 0.015, Math.hypot(x1 - x0, 0.8)); d.rotateY(Math.PI / 2); d.rotateZ(Math.atan2(0.8, x1 - x0)); d.translate(x0, 0.4, z); fr.push(d); }
		fr.push(boxMM(x0, top - 0.14, sz0, x1, top - 0.06, sz0 + 0.05), boxMM(x0, top - 0.14, sz1 - 0.05, x1, top - 0.06, sz1));
		for (const z of [wz0 - 0.03, wz1 + 0.03]) { const L = Math.hypot(x0 - xEnd, top); const str = boxMM(-0.03, -0.16, 0, 0.03, 0, L); str.rotateY(-Math.PI / 2); str.rotateZ(Math.atan2(top, x0 - xEnd)); str.translate(x0, top, z); fr.push(str); }
		it.add(new THREE.Mesh(mergeGeo(fr), yellow));
		for (let i = 0; i < steps; i++) {
			const y = top - (i + 1) * rise; const xa = x0 - (i + 1) * run;
			gp.push(...gratePanel(xa - 0.02, y, wz0 + 0.01, xa + run, wz1 - 0.01));
			for (const z of [wz0 + 0.01, wz1 - 0.01]) { edge.push(boxMM(xa - 0.02, y - 0.05, z - 0.003, xa + run, y, z + 0.003)); edge.push(hexBolt(xa + 0.04, y - 0.025, z + (z < (wz0 + wz1) / 2 ? -0.015 : 0.015), 'z'), hexBolt(xa + run - 0.06, y - 0.025, z + (z < (wz0 + wz1) / 2 ? -0.015 : 0.015), 'z')); }
			edge.push(boxMM(xa - 0.02, y - 0.03, wz0 + 0.01, xa + 0.005, y, wz1 - 0.01));
		}
		it.add(new THREE.Mesh(mergeGeo(gp), gr));
		it.add(new THREE.Mesh(mergeGeo(edge), steel));
		const nos = []; for (let i = 0; i < steps; i++) { const y = top - (i + 1) * rise; const xa = x0 - (i + 1) * run; nos.push(boxMM(xa - 0.02, y - 0.005, wz0, xa + 0.02, y + 0.004, wz1)); }
		it.add(new THREE.Mesh(mergeGeo(nos), new THREE.MeshStandardMaterial({ map: T.hazard, roughness: 0.6 })), { cast: false });
		const hr = [tube([[x0, top + 1.0, sz1], [x1, top + 1.0, sz1], [x1, top + 1.0, sz0]], 0.025, 6, 20), tube([[x0, top + 0.5, sz1], [x1, top + 0.5, sz1], [x1, top + 0.5, sz0]], 0.018, 6, 20)];
		hr.push(tube([[x0, top + 1.0, wz1 + 0.05], [x0, top + 1.0, sz1]], 0.025, 6, 4));
		for (const z of [wz0 - 0.05, wz1 + 0.05]) hr.push(tube([[x0, top + 1.0, z], [xEnd + 0.25, 0.95, z]], 0.025, 6, 10));
		for (const [x, z] of [[x0, sz1], [x1, sz1], [x1, sz0], [x0, wz1 + 0.05], [x0, wz0 - 0.05]]) hr.push(cyl(0.022, 0.022, 1.0, 8).translate(x, top + 0.5, z));
		for (const z of [wz0 - 0.05, wz1 + 0.05]) hr.push(cyl(0.022, 0.022, 0.95, 8).translate(xEnd + 0.25, 0.475, z));
		// toe boards
		hr.push(boxMM(x0, top, sz1 - 0.02, x1, top + 0.12, sz1), boxMM(x1 - 0.02, top, sz0, x1, top + 0.12, sz1));
		it.add(new THREE.Mesh(mergeGeo(hr), yellow));
		it.add(new THREE.Mesh(mergeGeo([...caster(x0 + 0.1, sz0 + 0.1), ...caster(x1 - 0.1, sz0 + 0.1), ...caster(x0 + 0.1, sz1 - 0.1), ...caster(x1 - 0.1, sz1 - 0.1), ...caster(xEnd + 0.4, wz0 + 0.1), ...caster(xEnd + 0.4, wz1 - 0.1)]), rubber), { cast: false });
		it.add(new THREE.Mesh(tube([[x1, 0.95, -0.3], [x1 + 0.18, 1.05, -0.3], [x1 + 0.18, 1.05, 0.3], [x1, 0.95, 0.3]], 0.02, 6, 16), dark));
		const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.26), new THREE.MeshStandardMaterial({ map: T.sign(['ROHRZUGANG', 'ROLLEN FESTSTELLEN'], { w: 256, h: 112 }) })); sign.position.set((x0 + x1) / 2, 1.0, sz1 + 0.03); it.add(sign, { cast: false });
		// collision
		it.add(new THREE.Mesh(boxMM(x0, 0, sz0, x1, top, sz1), ghost), { col: true });
		it.add(new THREE.Mesh(ramp([x0, top, wz0], [x0, top, wz1], [xEnd, 0, wz1], [xEnd, 0, wz0]), ghost), { col: true });
		it.add(new THREE.Mesh(mergeGeo([boxMM(xEnd + 0.2, 0, wz0 - 0.08, x0, top + 1.0, wz0 - 0.02), boxMM(xEnd + 0.2, 0, wz1 + 0.02, x0, top + 1.0, wz1 + 0.08)]), ghost), { col: true, surface: 'metal' });
		it.add(new THREE.Mesh(mergeGeo([boxMM(x0, top, sz1 - 0.04, x1, top + 1.0, sz1), boxMM(x1 - 0.04, top, sz0, x1, top + 1, sz1), boxMM(x0, top, wz1 + 0.02, x0 + 0.04, top + 1, sz1), boxMM(x0, top, sz0, x0 + 0.04, top + 1, wz0 - 0.02)]), ghost), { col: true, surface: 'metal' });
	}
	return items;
}

// world-space sample points around a movable's footprint, for placement checks
export function footprint(it, pos = it.group.position, rotY = it.group.rotation.y, margin = 0.02) {
	const pts = []; const c = Math.cos(rotY), s = Math.sin(rotY);
	const [hx, hz] = [it.half[0] + margin, it.half[1] + margin]; const cx = it.center.x, cz = it.center.z;
	const nx = Math.max(2, Math.ceil(hx * 2 / 0.4)), nz = Math.max(2, Math.ceil(hz * 2 / 0.4));
	for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
		if (i > 0 && i < nx && j > 0 && j < nz) continue;
		const lx = cx - hx + (2 * hx) * i / nx, lz = cz - hz + (2 * hz) * j / nz;
		pts.push([pos.x + lx * c + lz * s, pos.z - lx * s + lz * c]);
	}
	return pts;
}
