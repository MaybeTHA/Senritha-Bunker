// Military maintenance hall: concrete floor with an inspection pit under the tank, brick and corrugated
// steel walls with tall windows, steel trusses, overhead crane, high-bay lamps, ventilation, workbenches,
// tool cabinets, hydraulic equipment, spare running gear, mobile access stairs and a gun scaffold.
import * as THREE from 'three';
import { boxMM, cyl, lathe, tube, place, rect, roomBox, paint, mergePainted, rng, fbm3, vnoise3, clamp } from './util.js';

export const HALL = { x0: -15, x1: 15, z0: -20, z1: 20, h: 10, ridge: 12.5 };
export const PIT = { x0: -0.55, x1: 0.55, z0: -7.0, z1: 3.6, y: -1.5 };
export const SUN_DIR = new THREE.Vector3(-0.58, -0.56, -0.22).normalize(); // light travel direction
export const WINDOWS_E = [-15, -9, -3, 3, 9, 15]; // window centres (z) on the sunny east wall
export const WIN_Y0 = 4.4, WIN_Y1 = 8.0, WIN_W = 3.6;

function uvWorld(g, mode, scale = 0.25) {
	const p = g.attributes.position; const uv = new Float32Array(p.count * 2);
	for (let i = 0; i < p.count; i++) {
		const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
		let md = mode;
		if (md === 'auto') { const n = g.attributes.normal; const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); md = ay >= ax && ay >= az ? 'xz' : ax >= az ? 'zy' : 'xy'; }
		if (md === 'xz') { uv[i * 2] = x * scale; uv[i * 2 + 1] = z * scale; }
		else if (md === 'zy') { uv[i * 2] = z * scale; uv[i * 2 + 1] = y * scale; }
		else { uv[i * 2] = x * scale; uv[i * 2 + 1] = y * scale; }
	}
	g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
	return g;
}

export function buildGarage(sys, T, Q) {
	const group = new THREE.Group(); group.name = 'garage';
	const colliders = []; const fans = []; const lampSpots = []; const motesBox = new THREE.Box3(new THREE.Vector3(-14, 0.2, -19), new THREE.Vector3(14, 9.5, 19));
	const solid = (m, surface = 'concrete') => { m.userData.surface = surface; colliders.push(m); return m; };
	const add = (m, { cast = true, recv = true, col = false, surface } = {}) => { m.castShadow = cast; m.receiveShadow = recv; group.add(m); if (col) solid(m, surface); return m; };
	const M = (o) => new THREE.MeshStandardMaterial(o);

	const mats = {
		wall: M({ map: T.wall, normalMap: T.wallNormal, color: 0x9aa7a4, roughness: 0.62, metalness: 0.35 }),
		brick: M({ map: T.brick, normalMap: T.brickNormal, roughness: 0.85 }),
		beam: M({ color: 0x4a5a63, roughness: 0.5, metalness: 0.55 }),
		yellow: M({ color: 0xd9a21a, roughness: 0.45, metalness: 0.3 }),
		tread: M({ map: T.tread, normalMap: T.treadNormal, color: 0xb0b0b0, roughness: 0.4, metalness: 0.85 }),
		dark: M({ color: 0x1b1d1e, roughness: 0.6, metalness: 0.4 }),
		roof: M({ map: T.wall, normalMap: T.wallNormal, color: 0x5c6264, roughness: 0.7, metalness: 0.4 }),
		glass: new THREE.MeshStandardMaterial({ color: 0xdfe8ee, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.12, depthWrite: false }),
		frame: M({ color: 0x2f3a3f, roughness: 0.5, metalness: 0.6 }),
		red: M({ color: 0x9e1f17, roughness: 0.4, metalness: 0.35 }),
		wood: M({ color: 0x8a6a45, roughness: 0.8, metalness: 0 }),
		steel: M({ color: 0x8b8e90, roughness: 0.35, metalness: 0.9 }),
		concrete: M({ map: T.concrete, normalMap: T.concreteNormal, color: 0xbdbdb6, roughness: 0.85 }),
		sky: new THREE.MeshBasicMaterial({ map: T.sky, color: 0xffffff, fog: false }),
		lamp: new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xfff2d8, emissiveIntensity: 6, roughness: 0.3 }),
		skylight: new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xe8f0f6, emissiveIntensity: 1.6, roughness: 0.4 }),
		olive: M({ color: 0x4b5134, roughness: 0.55, metalness: 0.4 }),
		blue: M({ color: 0x1d3d64, roughness: 0.5, metalness: 0.4 }),
		rubber: M({ map: T.rubber, color: 0x777777, roughness: 0.9, metalness: 0 }),
		white: M({ color: 0xd8d6d0, roughness: 0.5, metalness: 0.1 }),
	};
	mats.wall.map.repeat.set(1, 1); mats.wall.normalMap.repeat.set(1, 1);

	// ------------------------------------------------------------------ floor + inspection pit (dirt component)
	const floorDirt = (x, y, z, nx, ny, nz) => {
		const o = clamp((fbm3(x * 0.35, 0, z * 0.35, 4) - 0.55) * 3.5) * 0.85 + clamp((vnoise3(x * 1.7, 3, z * 1.7) - 0.7) * 4) * 0.4;
		let m = 0;
		if (Math.abs(x) < 3 && Math.abs(z) < 5.5) m = 0.35 * clamp((fbm3(x * 1.2, 1, z * 1.2, 3) - 0.35) * 2);
		for (const s of [1, -1]) { const dx = Math.abs(x - s * 1.17); if (dx < 0.55 && z > 4) m = Math.max(m, 0.5 * clamp(1 - (z - 4) / 14) * clamp((fbm3(x * 4, 2, z * 2, 3) - 0.3) * 2.5)); }
		const d = 0.12 + clamp((Math.abs(x) - 11) / 4) * 0.5 + clamp((Math.abs(z) - 16) / 4) * 0.4;
		return [m, d, 0, clamp(o), 0];
	};
	const floor = sys.comp('floor', { group: 'floor', label: 'Garage floor', density: 7, uv: true, init: floorDirt, envI: 0.6 });
	floor.material.map = T.concrete; floor.material.normalMap = T.concreteNormal; floor.material.normalScale = new THREE.Vector2(0.6, 0.6);
	const fl = (g) => paint(g, [0.82, 0.82, 0.8], 0.82, 0.0);
	const planeY = (x0, x1, z0, z1, y) => uvWorld(rect(1, 1, y, x0, x1, z0, z1), 'xz');
	const parts = [];
	const { x0, x1, z0, z1 } = HALL;
	parts.push(planeY(x0, PIT.x0, z0, z1, 0), planeY(PIT.x1, x1, z0, z1, 0), planeY(PIT.x0, PIT.x1, PIT.z1, z1, 0), planeY(PIT.x0, PIT.x1, z0, PIT.z0, 0));
	const pit = roomBox(PIT.x0, PIT.y, PIT.z0, PIT.x1, 0, PIT.z1, ['py']);
	// world uv per face orientation
	const pitG = pit.toNonIndexed(); uvWorld(pitG, 'zy');
	parts.push(pitG);
	for (let i = 0; i < 5; i++) {
		const top = -(i + 1) * 0.25; const za = PIT.z0 + i * 0.33, zb = za + 0.33;
		const b = boxMM(PIT.x0, PIT.y, za, PIT.x1, top, zb).toNonIndexed(); b.deleteAttribute('uv'); uvWorld(b, 'zy'); parts.push(b);
	}
	for (const p of parts) { const n = p.index ? p.toNonIndexed() : p; floor.add(fl(n), {}); }
	// paint() strips uv: re-add world uvs after painting
	for (const part of floor.parts) uvWorld(part.g, 'auto');

	// pit edge hazard stripes, pit lamps, drains, floor lines
	const decalMat = (map, o = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, ...o });
	const hz = decalMat(T.hazard);
	for (const [xa, xb, za, zb, rep] of [[PIT.x0 - 0.15, PIT.x0, PIT.z0, PIT.z1, 40], [PIT.x1, PIT.x1 + 0.15, PIT.z0, PIT.z1, 40], [PIT.x0 - 0.15, PIT.x1 + 0.15, PIT.z1, PIT.z1 + 0.15, 5], [PIT.x0 - 0.15, PIT.x1 + 0.15, PIT.z0 - 0.15, PIT.z0, 5]]) {
		const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
		const m = new THREE.Mesh(g, hz.clone()); m.material.map = T.hazard.clone(); m.material.map.needsUpdate = true; m.material.map.repeat.set(rep, 1);
		m.scale.set(xb - xa, 1, zb - za); m.position.set((xa + xb) / 2, 0.004, (za + zb) / 2);
		if (zb - za > xb - xa) { m.rotation.y = Math.PI / 2; m.scale.set(zb - za, 1, xb - xa); }
		add(m, { cast: false });
	}
	const lineMat = new THREE.MeshStandardMaterial({ color: 0xd8a21c, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
	for (const [xa, xb, za, zb] of [[-4.5, -4.35, -8, 8], [4.35, 4.5, -8, 8], [-4.5, 4.5, 7.85, 8], [-4.5, 4.5, -8, -7.85]]) {
		const m = new THREE.Mesh(new THREE.PlaneGeometry(xb - xa, zb - za).rotateX(-Math.PI / 2), lineMat); m.position.set((xa + xb) / 2, 0.003, (za + zb) / 2); add(m, { cast: false });
	}
	for (const [x, z] of [[2.8, 5.2], [-2.8, -5.5], [3, -6]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.5, metalness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(x, 0.004, z); add(m, { cast: false }); }
	for (let i = 0; i < 4; i++) {
		const z = PIT.z0 + 2 + i * 2.3;
		for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.9), mats.lamp); m.position.set(s * (PIT.x1 - 0.02), -0.5, z); m.material = mats.lamp.clone(); m.material.emissiveIntensity = 2.2; add(m, { cast: false }); }
	}
	const pitLight = new THREE.PointLight(0xfff0d0, 3, 9, 2); pitLight.position.set(0, -0.7, -1.5); group.add(pitLight);

	// ------------------------------------------------------------------ walls
	const H = HALL.h;
	const wallWithWindows = (len, centres, y0, y1, w) => {
		const s = new THREE.Shape(); s.moveTo(-len / 2, 0); s.lineTo(len / 2, 0); s.lineTo(len / 2, H); s.lineTo(-len / 2, H); s.closePath();
		for (const c of centres) { const h = new THREE.Path(); h.moveTo(c - w / 2, y0); h.lineTo(c - w / 2, y1); h.lineTo(c + w / 2, y1); h.lineTo(c + w / 2, y0); h.closePath(); s.holes.push(h); }
		const g = new THREE.ShapeGeometry(s); const p = g.attributes.position; const uv = g.attributes.uv;
		for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.5, p.getY(i) * 0.5);
		return g;
	};
	// east (+x), sunny side; west (-x); both face inward
	for (const side of [1, -1]) {
		const g = wallWithWindows(40, WINDOWS_E.map((z) => side > 0 ? z : -z), WIN_Y0, WIN_Y1, WIN_W);
		const m = new THREE.Mesh(g, mats.wall); m.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; m.position.set(side * 15, 0, 0);
		add(m, { col: true, surface: 'metal' });
		// brick plinth
		const b = new THREE.Mesh(new THREE.PlaneGeometry(40, 2.6), mats.brick); b.material = mats.brick.clone(); b.material.map = T.brick.clone(); b.material.map.repeat.set(20, 1.3); b.material.map.needsUpdate = true; b.material.normalMap = T.brickNormal.clone(); b.material.normalMap.repeat.set(20, 1.3); b.material.normalMap.needsUpdate = true;
		b.rotation.y = m.rotation.y; b.position.set(side * 14.97, 1.3, 0); add(b, { cast: false });
		// windows: frame, mullions, glass, sky behind
		for (const zc of WINDOWS_E) {
			const z = zc;
			const fr = [];
			for (let i = 0; i <= 4; i++) fr.push(boxMM(-0.05, WIN_Y0, z - WIN_W / 2 + i * WIN_W / 4 - 0.035, 0.05, WIN_Y1, z - WIN_W / 2 + i * WIN_W / 4 + 0.035));
			for (let i = 0; i <= 3; i++) fr.push(boxMM(-0.05, WIN_Y0 + i * (WIN_Y1 - WIN_Y0) / 3 - 0.035, z - WIN_W / 2, 0.05, WIN_Y0 + i * (WIN_Y1 - WIN_Y0) / 3 + 0.035, z + WIN_W / 2));
			fr.push(boxMM(-0.25, WIN_Y0 - 0.08, z - WIN_W / 2 - 0.1, 0.12, WIN_Y0, z + WIN_W / 2 + 0.1));
			const frame = new THREE.Mesh(mergeGeo(fr), mats.frame); frame.position.set(side * 15, 0, 0); add(frame);
			const gl = new THREE.Mesh(new THREE.PlaneGeometry(WIN_W, WIN_Y1 - WIN_Y0), mats.glass); gl.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; gl.position.set(side * 15, (WIN_Y0 + WIN_Y1) / 2, z); add(gl, { cast: false, recv: false });
		}
	}
	// north wall (rear) with personnel door and gable
	{
		const s = new THREE.Shape(); s.moveTo(-15, 0); s.lineTo(15, 0); s.lineTo(15, H); s.lineTo(0, HALL.ridge); s.lineTo(-15, H); s.closePath();
		const g = new THREE.ShapeGeometry(s); const p = g.attributes.position; const uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.5, p.getY(i) * 0.5);
		const m = new THREE.Mesh(g, mats.wall); m.position.set(0, 0, HALL.z0); add(m, { col: true, surface: 'metal' });
		const b = new THREE.Mesh(new THREE.PlaneGeometry(30, 2.6), mats.brick.clone()); b.material.map = T.brick.clone(); b.material.map.repeat.set(15, 1.3); b.material.map.needsUpdate = true; b.position.set(0, 1.3, HALL.z0 + 0.03); add(b, { cast: false });
		const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshStandardMaterial({ map: T.sign(['WORKSHOP 3', 'HEAVY VEHICLE RESTORATION'], { bg: '#22282b', fg: '#e8a714', w: 1024, h: 256 }), roughness: 0.6 }));
		sign.position.set(0, 6.5, HALL.z0 + 0.05); add(sign, { cast: false });
	}
	// south wall with the big sliding doors, slightly open
	{
		const s = new THREE.Shape(); s.moveTo(-15, 0); s.lineTo(-8, 0); s.lineTo(-8, 7.5); s.lineTo(8, 7.5); s.lineTo(8, 0); s.lineTo(15, 0); s.lineTo(15, H); s.lineTo(0, HALL.ridge); s.lineTo(-15, H); s.closePath();
		const g = new THREE.ShapeGeometry(s); const p = g.attributes.position; const uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.5, p.getY(i) * 0.5);
		const m = new THREE.Mesh(g, mats.wall); m.rotation.y = Math.PI; m.position.set(0, 0, HALL.z1); add(m, { col: true, surface: 'metal' });
		const doorMat = M({ map: T.wall, normalMap: T.wallNormal, color: 0x6f7d6c, roughness: 0.55, metalness: 0.45 });
		for (const [xa, xb] of [[-8.1, -0.7], [0.7, 8.1]]) {
			const d = new THREE.Mesh(boxMM(xa, 0, HALL.z1 - 0.25, xb, 7.55, HALL.z1 - 0.1), doorMat); add(d, { col: true, surface: 'metal' });
			const ribs = []; for (let i = 0; i < 6; i++) ribs.push(boxMM(xa + 0.1, 0.6 + i * 1.2, HALL.z1 - 0.3, xb - 0.1, 0.7 + i * 1.2, HALL.z1 - 0.25));
			ribs.push(boxMM(xa, 7.55, HALL.z1 - 0.35, xb, 7.75, HALL.z1 - 0.1));
			add(new THREE.Mesh(mergeGeo(ribs), mats.frame));
		}
		const track = new THREE.Mesh(boxMM(-15, 7.7, HALL.z1 - 0.45, 15, 7.9, HALL.z1 - 0.3), mats.frame); add(track);
		// open gap: invisible collider so the player stays inside
		const gap = new THREE.Mesh(boxMM(-0.8, 0, HALL.z1 - 0.2, 0.8, 7.5, HALL.z1 - 0.15), new THREE.MeshBasicMaterial({ visible: false })); group.add(gap); solid(gap, 'metal');
	}
	// outside world seen through the door gap and windows
	{
		const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 16), new THREE.ShaderMaterial({
			side: THREE.BackSide, depthWrite: false, fog: false,
			uniforms: { top: { value: new THREE.Color(0x7fb2e0) }, hor: { value: new THREE.Color(0xe4edf2) } },
			vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
			fragmentShader: 'uniform vec3 top; uniform vec3 hor; varying vec3 vP; void main(){ float h = clamp(normalize(vP).y, 0.0, 1.0); gl_FragColor = vec4(mix(hor, top, pow(h, 0.6)) * 1.6, 1.0); }',
		}));
		group.add(sky);
		const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), M({ color: 0x6d7563, roughness: 1 }));
		ground.position.y = -0.02; ground.receiveShadow = true; group.add(ground);
		const apron = new THREE.Mesh(new THREE.PlaneGeometry(30, 20).rotateX(-Math.PI / 2), mats.concrete.clone()); apron.material.map = T.concrete.clone(); apron.material.map.repeat.set(7, 5); apron.material.map.needsUpdate = true; apron.position.set(0, -0.01, 30.1); apron.receiveShadow = true; group.add(apron);
		const trees = []; const r = rng(4);
		for (let i = 0; i < 40; i++) {
			const a = r() * Math.PI * 2, d = 40 + r() * 60; const x = Math.cos(a) * d, z = Math.sin(a) * d; const h = 6 + r() * 8;
			trees.push(cyl(0.2, 0.25, h * 0.3, 6).translate(x, h * 0.15, z));
			const c = new THREE.ConeGeometry(h * 0.28, h * 0.8, 8); c.translate(x, h * 0.3 + h * 0.4, z); trees.push(c);
		}
		const tm = new THREE.Mesh(mergeGeo(trees), M({ color: 0x3d4f34, roughness: 1 })); group.add(tm);
		const bld = new THREE.Mesh(mergeGeo([boxMM(-40, 0, 45, -18, 9, 60), boxMM(20, 0, 42, 45, 7, 58), boxMM(30, 0, -50, 60, 11, -30)]), M({ color: 0x8a8f88, roughness: 0.9 })); group.add(bld);
	}

	// ------------------------------------------------------------------ roof, trusses, columns
	{
		const slope = (HALL.ridge - H) / 15;
		const rg = [];
		for (const s of [1, -1]) {
			const g = new THREE.PlaneGeometry(15.2, 40, 1, 1);
			const p = g.attributes.position; const uv = g.attributes.uv;
			for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 7.6) * 0.5, p.getY(i) * 0.5);
			g.rotateX(Math.PI / 2); // facing down
			g.translate(s * 7.6, 0, 0);
			// tilt
			const pp = g.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i); pp.setY(i, HALL.ridge - Math.abs(x) * slope); }
			g.computeVertexNormals();
			rg.push(g);
		}
		const roof = new THREE.Mesh(mergeGeo(rg), mats.roof); roof.material = mats.roof.clone(); roof.material.side = THREE.DoubleSide; add(roof, { cast: true });
		// skylight strips
		for (const s of [1, -1]) {
			for (let k = 0; k < 4; k++) {
				const zc = -15 + k * 10; const xa = s * 3.5, xb = s * 5.5;
				const g = new THREE.PlaneGeometry(2, 6); g.rotateX(Math.PI / 2);
				const m = new THREE.Mesh(g, mats.skylight); const xm = (xa + xb) / 2;
				m.position.set(xm, HALL.ridge - Math.abs(xm) * slope - 0.03, zc); m.rotation.z = -s * Math.atan(slope); add(m, { cast: false });
			}
		}
		const beams = [];
		const I = (ax, ay, az, bx, by, bz, h = 0.3, w = 0.18) => { // I-beam between two points (vertical or along x / z)
			const a = new THREE.Vector3(ax, ay, az), b = new THREE.Vector3(bx, by, bz); const L = a.distanceTo(b);
			const g = mergeGeo([boxMM(-w / 2, -h / 2, 0, w / 2, -h / 2 + 0.02, L), boxMM(-w / 2, h / 2 - 0.02, 0, w / 2, h / 2, L), boxMM(-0.008, -h / 2, 0, 0.008, h / 2, L)]);
			const m = new THREE.Matrix4().lookAt(a, b, Math.abs(b.y - a.y) > 0.9 * L ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0));
			const q = new THREE.Quaternion().setFromRotationMatrix(m);
			g.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI));
			g.applyQuaternion(q); g.translate(ax, ay, az); beams.push(g);
		};
		for (let k = 0; k < 7; k++) {
			const z = -18 + k * 6;
			for (const s of [1, -1]) {
				I(s * 14.75, 0, z, s * 14.75, H, z, 0.36, 0.22);
				I(s * 14.75, H - 0.4, z, 0, HALL.ridge - 0.4, z, 0.32, 0.16);
				for (let j = 1; j <= 6; j++) { const x = s * (14.75 - j * 2.1); const ytop = HALL.ridge - 0.4 - Math.abs(x) * slope; I(x, 9.3, z, x, ytop, z, 0.12, 0.08); if (j < 6) { const x2 = s * (14.75 - (j + 1) * 2.1); I(x, 9.3, z, x2, HALL.ridge - 0.4 - Math.abs(x2) * slope, z, 0.1, 0.07); } }
			}
			I(-14.75, 9.3, z, 14.75, 9.3, z, 0.3, 0.16);
		}
		for (const x of [-12, -8, -4, 0, 4, 8, 12]) I(x, HALL.ridge - Math.abs(x) * ((HALL.ridge - H) / 15) - 0.6, -20, x, HALL.ridge - Math.abs(x) * ((HALL.ridge - H) / 15) - 0.6, 20, 0.2, 0.1);
		// crane runway
		for (const s of [1, -1]) I(s * 13.2, 8.2, -20, s * 13.2, 8.2, 20, 0.55, 0.3);
		const bm = new THREE.Mesh(mergeGeo(beams), mats.beam); add(bm, { cast: true });
		for (const s of [1, -1]) for (let k = 0; k < 7; k++) { const c = new THREE.Mesh(boxMM(s * 14.75 - 0.2, 0, -18 + k * 6 - 0.12, s * 14.75 + 0.2, H, -18 + k * 6 + 0.12), new THREE.MeshBasicMaterial({ visible: false })); group.add(c); solid(c, 'metal'); }
		for (const s of [1, -1]) for (let k = 0; k < 7; k++) { const c = new THREE.Mesh(boxMM(s * 13.2 - 0.15, 0, -18 + k * 6 - 0.15, s * 13.2 + 0.15, 8, -18 + k * 6 + 0.15), mats.beam); add(c, { col: true, surface: 'metal' }); }
		// bridge crane
		const cr = [];
		cr.push(boxMM(-13.4, 8.5, -8.6, 13.4, 9.2, -8.1), boxMM(-13.4, 8.5, -7.6, 13.4, 9.2, -7.1));
		for (const s of [1, -1]) cr.push(boxMM(s * 13.2 - 0.4, 8.4, -9.2, s * 13.2 + 0.4, 8.9, -6.5));
		cr.push(boxMM(2.2, 8.2, -8.8, 3.4, 8.9, -6.9));
		const crane = new THREE.Mesh(mergeGeo(cr), mats.yellow); add(crane);
		const chain = new THREE.Mesh(cyl(0.025, 0.025, 3.3, 6).translate(2.8, 6.55, -7.85), mats.steel); add(chain);
		const hook = new THREE.Mesh(mergeGeo([boxMM(2.6, 4.6, -8.0, 3.0, 4.95, -7.7), new THREE.TorusGeometry(0.15, 0.04, 8, 16, Math.PI * 1.5).translate(2.8, 4.4, -7.85)]), mats.yellow); add(hook);
		const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.5), new THREE.MeshStandardMaterial({ map: T.sign(['SWL 20 t'], { w: 512, h: 128 }) }));
		sign.position.set(0, 8.85, -7.08); add(sign, { cast: false });
	}

	// ------------------------------------------------------------------ high-bay lamps and lights
	{
		const lampGeo = lathe([[0.02, 0], [0.45, -0.32], [0.47, -0.34], [0.46, -0.36], [0.0, -0.05]], 24);
		const lampsDark = []; const bulbs = [];
		const pos = []; for (const x of [-6, 0, 6]) for (const z of [-13, -6.5, 0, 6.5, 13]) pos.push([x, z]);
		for (const [x, z] of pos) {
			lampsDark.push(lampGeo.clone().translate(x, 8.8, z));
			lampsDark.push(cyl(0.01, 0.01, 0.5, 4).translate(x, 9.05, z));
			bulbs.push(new THREE.CircleGeometry(0.4, 20).rotateX(Math.PI / 2).translate(x, 8.45, z));
		}
		add(new THREE.Mesh(mergeGeo(lampsDark), mats.dark), { cast: false });
		add(new THREE.Mesh(mergeGeo(bulbs), mats.lamp), { cast: false });
		for (const [x, z, sh] of [[-6, -6.5, true], [6, 6.5, true], [6, -6.5, false], [-6, 6.5, false], [0, 0, false], [0, 13, false], [0, -13, false]]) {
			const l = new THREE.SpotLight(0xfff0dc, sh ? 260 : 150, 30, 1.0, 0.75, 1.6);
			l.position.set(x, 8.4, z); l.target.position.set(x * 0.4, 0, z * 0.4);
			if (sh && Q.spotShadows) { l.castShadow = true; l.shadow.mapSize.set(Q.spotShadowSize, Q.spotShadowSize); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.03; l.shadow.camera.near = 1; l.shadow.camera.far = 20; }
			group.add(l, l.target); lampSpots.push(l);
		}
		const hemi = new THREE.HemisphereLight(0xdfe6ea, 0x5a5650, 0.55); group.add(hemi);
	}

	// ------------------------------------------------------------------ ventilation
	{
		const duct = []; duct.push(cyl(0.45, 0.45, 38, 24, 'z').translate(-7, 9.1, 0));
		for (let k = 0; k < 6; k++) { duct.push(cyl(0.3, 0.3, 0.6, 18).translate(-7, 8.5, -15 + k * 6)); duct.push(cyl(0.38, 0.3, 0.12, 18).translate(-7, 8.16, -15 + k * 6)); }
		for (let k = 0; k < 13; k++) duct.push(cyl(0.47, 0.47, 0.05, 24, 'z').translate(-7, 9.1, -18 + k * 3));
		add(new THREE.Mesh(mergeGeo(duct), mats.steel), { cast: false });
		for (const z of [-8, 8]) {
			const housing = new THREE.Mesh(mergeGeo([lathe([[0.85, -0.25], [0.85, 0.25], [0.8, 0.25], [0.8, -0.25]], 32, 'x'), cyl(0.12, 0.12, 0.3, 12, 'x')]), mats.frame);
			housing.position.set(-14.7, 7.2, z); add(housing, { cast: false });
			const blades = []; for (let b = 0; b < 5; b++) { const g = boxMM(-0.01, 0.1, -0.12, 0.01, 0.78, 0.12); g.rotateY(0.4); g.rotateX(b / 5 * Math.PI * 2); blades.push(g); }
			const fan = new THREE.Mesh(mergeGeo(blades), mats.dark); fan.position.set(-14.6, 7.2, z); add(fan, { cast: false }); fans.push(fan);
		}
	}

	// ------------------------------------------------------------------ props: benches, cabinets, shelves, parts, hydraulics
	const props = [];
	const box = (x0, y0, z0, x1, y1, z1, mat, col = true, surface = 'metal') => { const m = new THREE.Mesh(boxMM(x0, y0, z0, x1, y1, z1), mat); add(m, { col, surface }); return m; };
	// workbench along the west wall
	{
		box(-14.4, 0.86, 3.4, -13.3, 0.92, 8.6, mats.wood, true, 'wood');
		for (const [x, z] of [[-14.3, 3.5], [-14.3, 8.5], [-13.4, 3.5], [-13.4, 8.5]]) box(x - 0.04, 0, z - 0.04, x + 0.04, 0.86, z + 0.04, mats.frame, false);
		box(-14.35, 0.25, 3.5, -13.35, 0.28, 8.5, mats.frame, false);
		box(-13.55, 0.92, 7.6, -13.3, 1.08, 7.9, mats.blue, false);
		const peg = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.4), M({ color: 0x6b5a44, roughness: 0.9 })); peg.rotation.y = Math.PI / 2; peg.position.set(-14.93, 1.75, 6); add(peg, { cast: false });
		for (let i = 0; i < 12; i++) { const t = new THREE.Mesh(boxMM(-0.02, -0.25, -0.03, 0.02, 0.15, 0.03), mats.steel); t.position.set(-14.88, 1.75 + (i % 2) * 0.35, 4 + i * 0.35); add(t, { cast: false }); }
	}
	// red tool cabinets
	for (const z of [9.4, 10.4]) {
		box(-14.6, 0, z - 0.45, -13.85, 1.05, z + 0.45, mats.red);
		const dr = []; for (let i = 0; i < 6; i++) dr.push(boxMM(-13.86, 0.12 + i * 0.15, z - 0.4, -13.83, 0.24 + i * 0.15, z + 0.4));
		add(new THREE.Mesh(mergeGeo(dr), mats.steel), { cast: false });
	}
	box(-14.6, 1.05, 9.0, -13.85, 1.9, 10.8, mats.red);
	// shelving with cleaning products
	{
		for (const y of [0.1, 0.7, 1.3, 1.9]) box(-14.65, y, -2.2, -14.0, y + 0.04, 1.2, mats.steel, y < 0.2);
		for (const z of [-2.2, 1.2]) for (const x of [-14.65, -14.0]) box(x - 0.025, 0, z - 0.025, x + 0.025, 2.0, z + 0.025, mats.frame, false);
		const r = rng(3); const bottles = [];
		const cols = [0x2d6cb0, 0xd04020, 0xe0c030, 0x30a050, 0xdddddd, 0x404040];
		for (const y of [0.74, 1.34, 1.94]) for (let i = 0; i < 9; i++) {
			const z = -2.0 + i * 0.36 + r() * 0.05; const h = 0.2 + r() * 0.15;
			const m = new THREE.Mesh(cyl(0.06, 0.06, h, 10).translate(-14.35 + r() * 0.15, y + h / 2, z), M({ color: cols[(r() * cols.length) | 0], roughness: 0.4 })); add(m, { cast: false });
		}
		for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(lathe([[0, 0], [0.15, 0], [0.18, 0.3], [0.17, 0.3], [0.14, 0.02], [0, 0.02]], 16).translate(-14.3, 0.14, -1.6 + i * 0.6), M({ color: [0x2a5a9a, 0x8a8f90, 0xd8a21c][i], roughness: 0.5, metalness: 0.3 })); add(m, { cast: false }); }
		void bottles;
		const s1 = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.4), new THREE.MeshStandardMaterial({ map: T.sign(['CLEANING SUPPLIES'], { bg: '#22282b', fg: '#e8a714', w: 512, h: 128 }) })); s1.rotation.y = Math.PI / 2; s1.position.set(-14.94, 2.4, -0.5); add(s1, { cast: false });
	}
	// oil drums
	{
		const r = rng(9); const drum = lathe([[0, 0], [0.29, 0], [0.3, 0.02], [0.3, 0.3], [0.31, 0.31], [0.3, 0.32], [0.3, 0.58], [0.31, 0.59], [0.3, 0.6], [0.3, 0.88], [0.29, 0.9], [0, 0.9]], 20);
		for (let i = 0; i < 7; i++) { const x = 11.2 + (i % 3) * 0.66 + r() * 0.05, z = -16.5 + Math.floor(i / 3) * 0.66; const m = new THREE.Mesh(drum.clone().translate(x, 0, z), [mats.blue, mats.olive, mats.red][i % 3]); add(m, { col: true, surface: 'metal' }); }
	}
	// wooden crates
	for (const [x, z, y, s] of [[-12, -16, 0, 1.1], [-10.7, -16.2, 0, 1.0], [-11.5, -16.1, 1.1, 0.9], [-12.2, -14.6, 0, 0.8]]) box(x - s / 2, y, z - s / 2, x + s / 2, y + s, z + s / 2, mats.wood, true, 'wood');
	// spare road wheels and track links
	{
		const wl = lathe([[0, -0.06], [0.24, -0.06], [0.24, 0.06], [0, 0.06]], 24);
		for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(wl.clone().translate(11.5, 0.06 + i * 0.125, -8.5), mats.olive); add(m, { col: i === 0, surface: 'metal' }); }
		for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(wl.clone().translate(12.2, 0.06 + i * 0.125, -9.2), mats.olive); add(m, { col: i === 0, surface: 'metal' }); }
		const links = []; const r = rng(12);
		for (let i = 0; i < 14; i++) { const g = boxMM(-0.53, 0, -0.09, 0.53, 0.07, 0.09); g.rotateY(r() * 0.4 - 0.2); g.translate(12.0 + r() * 0.3, (i % 4) * 0.075, -11.4 + Math.floor(i / 4) * 0.2); links.push(g); }
		add(new THREE.Mesh(mergeGeo(links), M({ color: 0x4a3c30, roughness: 0.7, metalness: 0.7 })), { col: false });
		box(11.4, 0, -11.6, 12.6, 0.3, -10.6, new THREE.MeshBasicMaterial({ visible: false }));
	}
	// engine hoist (mobile crane)
	{
		const g = [boxMM(7.4, 0.05, 5.0, 7.5, 0.15, 7.0), boxMM(8.4, 0.05, 5.0, 8.5, 0.15, 7.0), boxMM(7.4, 0.05, 6.9, 8.5, 0.15, 7.0), boxMM(7.9, 0.15, 6.85, 8.0, 2.0, 6.95)];
		const boom = boxMM(-0.05, -0.06, 0, 0.05, 0.06, 1.9); boom.rotateX(-0.35); boom.translate(7.95, 1.9, 6.9 - 0.0); boom.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI)); boom.translate(15.9, 0, 13.8);
		g.push(boom);
		add(new THREE.Mesh(mergeGeo(g), mats.red));
		add(new THREE.Mesh(cyl(0.035, 0.035, 0.8, 10).translate(7.95, 1.2, 6.6), mats.steel));
		box(7.35, 0, 4.95, 8.55, 2.0, 7.05, new THREE.MeshBasicMaterial({ visible: false }));
		const ch = new THREE.Mesh(cyl(0.012, 0.012, 1.1, 4).translate(7.95, 1.75, 5.15), mats.steel); add(ch, { cast: false });
	}
	// hydraulic bottle jacks and a lift table
	for (const [x, z] of [[2.6, -3.0], [2.6, 2.6], [-2.6, 0.2]]) {
		const m = new THREE.Mesh(mergeGeo([cyl(0.14, 0.14, 0.45, 16).translate(x, 0.225, z), cyl(0.07, 0.07, 0.3, 12).translate(x, 0.6, z), boxMM(x - 0.2, 0, z - 0.14, x + 0.2, 0.06, z + 0.14), cyl(0.012, 0.012, 0.6, 6, 'x').translate(x + 0.4, 0.1, z)]), mats.red);
		add(m, { col: true, surface: 'metal' });
	}
	{
		const g = [boxMM(5.5, 0.55, -3.2, 6.7, 0.6, -2.4), boxMM(5.5, 0, -3.2, 6.7, 0.08, -2.4)];
		for (const s of [1, -1]) { const a = boxMM(-0.03, -0.03, -0.55, 0.03, 0.03, 0.55); a.rotateX(s * 0.7); a.translate(6.1, 0.32, -2.8); g.push(a); }
		add(new THREE.Mesh(mergeGeo(g), mats.yellow), { col: true, surface: 'metal' });
		add(new THREE.Mesh(boxMM(5.7, 0.6, -3.1, 6.5, 0.85, -2.5), mats.olive), { col: true, surface: 'metal' });
	}
	// buckets near the tank
	for (const [x, z, c] of [[-2.9, 4.6, 0x3a6ab0], [3.4, -5.2, 0xd8a21c], [-2.3, -6.6, 0x8a8f90]]) {
		const m = new THREE.Mesh(lathe([[0, 0], [0.14, 0], [0.17, 0.32], [0.16, 0.32], [0.13, 0.02], [0, 0.02]], 18).translate(x, 0, z), M({ color: c, roughness: 0.55, metalness: 0.2, side: THREE.DoubleSide })); add(m, { col: true, surface: 'metal' });
	}
	// signs
	{
		const s = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.6), new THREE.MeshStandardMaterial({ map: T.sign(['CAUTION', 'INSPECTION PIT'], { stripe: false }) }));
		s.position.set(0, 1.1, PIT.z0 - 0.6); s.rotation.y = Math.PI; add(s, { cast: false });
		const post = new THREE.Mesh(cyl(0.03, 0.03, 1.4, 8).translate(0, 0.7, PIT.z0 - 0.62), mats.frame); add(post);
		const s2 = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.8), new THREE.MeshStandardMaterial({ map: T.sign(['NO SMOKING', 'NO OPEN FLAMES'], { bg: '#d8d6d0', fg: '#9e1f17' }) }));
		s2.rotation.y = -Math.PI / 2; s2.position.set(14.93, 3.2, 0); add(s2, { cast: false });
		const s3 = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.7), new THREE.MeshStandardMaterial({ map: T.sign(['EAR PROTECTION', 'REQUIRED']) }));
		s3.rotation.y = Math.PI / 2; s3.position.set(-14.93, 3.2, -9); add(s3, { cast: false });
	}

	// ------------------------------------------------------------------ access equipment: mobile stairs (left side), gun scaffold (front), rear ladder
	const access = new THREE.Group(); group.add(access);
	const ladders = [];
	{
		// mobile stairs on the tank's left (+x) side, platform level with the hull deck
		const top = 2.06, px0 = 1.98, px1 = 3.05, pz0 = -1.6, pz1 = 0.5;
		const plat = new THREE.Mesh(boxMM(px0, top - 0.06, pz0, px1, top, pz1), mats.tread); add(plat, { col: true, surface: 'grate' });
		const steps = 11, run = 0.3; const rise = top / (steps + 1);
		const sg = [];
		for (let i = 0; i < steps; i++) { const y = top - (i + 1) * rise; const za = pz1 + i * run; sg.push(boxMM(px0 + 0.05, y - 0.04, za, px1 - 0.05, y, za + run)); }
		const stairs = new THREE.Mesh(mergeGeo(sg), mats.tread); add(stairs, { col: true, surface: 'grate' });
		const fr = [];
		for (const x of [px0 + 0.02, px1 - 0.02]) {
			fr.push(boxMM(x - 0.03, 0, pz0, x + 0.03, top - 0.06, pz0 + 0.06), boxMM(x - 0.03, 0, pz1 - 0.06, x + 0.03, top - 0.06, pz1));
			const str = boxMM(-0.03, -0.12, 0, 0.03, 0.0, Math.hypot(steps * run, top)); str.rotateX(Math.atan2(top, steps * run)); str.translate(x, top, pz1); fr.push(str);
		}
		for (const z of [pz0, pz1]) fr.push(boxMM(px0, 0, z - 0.02, px1, 0.08, z + 0.02));
		add(new THREE.Mesh(mergeGeo(fr), mats.yellow));
		// handrails (outer side and rear)
		const hr = [];
		hr.push(tube([[px1 - 0.02, top + 1.0, pz0], [px1 - 0.02, top + 1.0, pz1], [px1 - 0.02, 0.95, pz1 + steps * run]], 0.025, 6, 24));
		hr.push(tube([[px0 + 0.02, top + 1.0, pz1], [px0 + 0.02, 0.95, pz1 + steps * run]], 0.025, 6, 12));
		hr.push(tube([[px0, top + 1.0, pz0], [px1, top + 1.0, pz0]], 0.025, 6, 4));
		for (const [x, z] of [[px1 - 0.02, pz0], [px1 - 0.02, pz1], [px0 + 0.02, pz0]]) hr.push(cyl(0.022, 0.022, 1.0, 8).translate(x, top + 0.5, z));
		const rail = new THREE.Mesh(mergeGeo(hr), mats.yellow); add(rail);
		const railCol = new THREE.Mesh(mergeGeo([boxMM(px1 - 0.06, top, pz0, px1, top + 1.0, pz1), boxMM(px0, top, pz0 - 0.03, px1, top + 1.0, pz0)]), new THREE.MeshBasicMaterial({ visible: false })); group.add(railCol); solid(railCol, 'metal');
		for (const [x, z] of [[px0 + 0.08, pz0 + 0.08], [px1 - 0.08, pz0 + 0.08], [px0 + 0.08, pz1 + steps * run - 0.1], [px1 - 0.08, pz1 + steps * run - 0.1]]) add(new THREE.Mesh(cyl(0.06, 0.06, 0.06, 10, 'x').translate(x, 0.06, z), mats.rubber), { cast: false });
	}
	{
		// gun scaffold in front of the tank: platform at 1.95 m with stairs down to the right
		const top = 1.95, x0 = -1.45, x1 = 1.45, sz0 = 4.78, sz1 = 6.25;
		add(new THREE.Mesh(boxMM(x0, top - 0.06, sz0, x1, top, sz1), mats.tread), { col: true, surface: 'grate' });
		const fr = [];
		for (const [x, z] of [[x0, sz0], [x1, sz0], [x0, sz1], [x1, sz1]]) fr.push(boxMM(x - 0.04, 0, z - 0.04, x + 0.04, top - 0.06, z + 0.04));
		for (const y of [0.4, 1.2]) { fr.push(boxMM(x0, y, sz0 - 0.02, x1, y + 0.05, sz0 + 0.02), boxMM(x0, y, sz1 - 0.02, x1, y + 0.05, sz1 + 0.02)); }
		const steps = 10, run = 0.3, rise = top / (steps + 1), wz0 = sz0 + 0.2, wz1 = sz0 + 1.15;
		const sg = []; for (let i = 0; i < steps; i++) { const y = top - (i + 1) * rise; const xa = x0 - (i + 1) * run; sg.push(boxMM(xa, y - 0.04, wz0, xa + run, y, wz1)); }
		add(new THREE.Mesh(mergeGeo(sg), mats.tread), { col: true, surface: 'grate' });
		add(new THREE.Mesh(mergeGeo(fr), mats.yellow), { col: false });
		const hr = [tube([[x0, top + 1.0, sz1], [x1, top + 1.0, sz1], [x1, top + 1.0, sz0 + 0.3]], 0.025, 6, 20), tube([[x0, top + 1.0, wz1 + 0.05], [x0 - steps * run, 0.95, wz1 + 0.05]], 0.025, 6, 10)];
		for (const [x, z] of [[x0, sz1], [x1, sz1], [x1, sz0 + 0.3]]) hr.push(cyl(0.022, 0.022, 1.0, 8).translate(x, top + 0.5, z));
		add(new THREE.Mesh(mergeGeo(hr), mats.yellow));
		const railCol = new THREE.Mesh(mergeGeo([boxMM(x0, top, sz1 - 0.04, x1, top + 1.0, sz1), boxMM(x1 - 0.04, top, sz0, x1, top + 1, sz1), boxMM(x0, top, wz1 + 0.02, x0 + 0.04, top + 1, sz1), boxMM(x0 - steps * run, 0, wz1 + 0.02, x0, 1.9, wz1 + 0.08)]), new THREE.MeshBasicMaterial({ visible: false })); group.add(railCol); solid(railCol, 'metal');
		const cols = new THREE.Mesh(mergeGeo([[x0, sz0], [x1, sz0], [x0, sz1], [x1, sz1]].map(([x, z]) => boxMM(x - 0.05, 0, z - 0.05, x + 0.05, top - 0.06, z + 0.05))), new THREE.MeshBasicMaterial({ visible: false })); group.add(cols); solid(cols, 'metal');
	}
	{
		// tall ladder leaning on the turret rear, reaching the turret roof
		const bx = -1.1, z0 = -5.4, z1 = -3.5, y1 = 3.5;
		const lg = [];
		for (const x of [bx - 0.22, bx + 0.22]) lg.push(tube([[x, 0, z0], [x, y1, z1]], 0.025, 6, 4));
		const n = 12; for (let i = 1; i <= n; i++) { const t = i / (n + 1); lg.push(cyl(0.016, 0.016, 0.44, 6, 'x').translate(bx, y1 * t, z0 + (z1 - z0) * t)); }
		for (const x of [bx - 0.22, bx + 0.22]) { lg.push(tube([[x, y1, z1], [x, 3.42, -3.12]], 0.025, 6, 4)); lg.push(boxMM(x - 0.03, 0, z0 - 0.06, x + 0.03, 0.03, z0 + 0.06)); }
		add(new THREE.Mesh(mergeGeo(lg), mats.steel));
		ladders.push({ bottom: new THREE.Vector3(bx, 0, z0), top: new THREE.Vector3(bx, y1, z1), exit: new THREE.Vector3(bx, 3.34, -2.85), dir: new THREE.Vector3(0, 0, 1), width: 0.5 });
	}

	// ------------------------------------------------------------------ tool stations (positions where each tool rests)
	const stations = {};
	{
		// flashlight on a small table near the doors
		add(new THREE.Mesh(boxMM(2.1, 0.78, 11.6, 3.1, 0.82, 12.3), mats.steel), { col: true });
		for (const [x, z] of [[2.15, 11.65], [3.05, 11.65], [2.15, 12.25], [3.05, 12.25]]) add(new THREE.Mesh(boxMM(x - 0.025, 0, z - 0.025, x + 0.025, 0.78, z + 0.025), mats.frame), { cast: true });
		box(2.1, 0, 11.6, 3.1, 0.82, 12.3, new THREE.MeshBasicMaterial({ visible: false }));
		const clip = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.4).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: T.sign(['WORK ORDER', 'PZ VIII MAUS'], { bg: '#e8e4d8', fg: '#22282b', w: 256, h: 320 }), roughness: 0.8 }));
		clip.position.set(2.85, 0.825, 12.0); clip.rotation.y = 0.2; add(clip, { cast: false });
		stations.flashlight = { pos: new THREE.Vector3(2.45, 0.86, 11.95), rotY: 0.6 };
		// pressure washer cart, front left of the tank
		stations.washerCart = { pos: new THREE.Vector3(3.4, 0, 7.0) };
		stations.washer = { pos: new THREE.Vector3(3.4, 1.0, 7.25), rotY: Math.PI / 2 };
		// water hose reel on the west wall
		stations.hoseReel = { pos: new THREE.Vector3(-14.8, 1.3, -5.5) };
		stations.hose = { pos: new THREE.Vector3(-14.55, 0.95, -5.0), rotY: 0 };
		// cleaning trolley with foam sprayer and degreaser
		stations.trolley = { pos: new THREE.Vector3(-3.6, 0, 6.6) };
		stations.foam = { pos: new THREE.Vector3(-3.75, 0.98, 6.45), rotY: 0 };
		stations.degreaser = { pos: new THREE.Vector3(-3.45, 0.98, 6.75), rotY: 0 };
		// workbench: brushes, cloth, polish
		stations.brushL = { pos: new THREE.Vector3(-13.8, 0.95, 4.2), rotY: 0.3 };
		stations.brushS = { pos: new THREE.Vector3(-13.75, 0.94, 5.0), rotY: -0.2 };
		stations.cloth = { pos: new THREE.Vector3(-13.8, 0.93, 5.7), rotY: 0.5 };
		stations.polish = { pos: new THREE.Vector3(-13.8, 0.92, 6.4), rotY: 0 };
		// vacuum canister right rear of the tank
		stations.vacUnit = { pos: new THREE.Vector3(-3.4, 0, -6.2) };
		stations.vacuum = { pos: new THREE.Vector3(-3.4, 0.95, -5.85), rotY: 0 };
	}

	return { group, colliders, fans, lampSpots, stations, ladders, floor, motesBox, mats, pitLight };
}

function mergeGeo(list) {
	const out = list.map((g) => { let n = g.index ? g.toNonIndexed() : g; if (!n.attributes.uv) n.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2)); if (!n.attributes.normal) n.computeVertexNormals(); for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); return n; });
	return mergeGeometries(out, false);
}
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
