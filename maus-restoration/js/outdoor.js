// Outside the workshop: a fenced maintenance yard in a pine forest, a city on the horizon down the road.
// The training area in front of the closed hall doors: armour plate on a display stand, a tool shelter
// with the full cleaning kit, a welding and cutting bay, the door control box, floodlights and yard dressing.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { boxMM, cyl, lathe, tube, rng, clamp, fbm3, vnoise3, paint } from './util.js';
import { Kit, palette } from './props.js';
import { COL } from './maus.js';
import { HALL, WINDOWS_E, WIN_Y0, WIN_Y1, WIN_W } from './garage.js';

const ni = (g) => (g.index ? g.toNonIndexed() : g);
export const YARD = { x0: -24, x1: 24, z0: 20, z1: 48 };
export const START = { pos: new THREE.Vector3(0.5, 0, 42.5), yaw: 0 };
export const PLATE = { x: 0, z: 31, w: 2.0, h: 1.3, t: 0.12, y0: 0.55 };
export const DOOR_BOX = new THREE.Vector3(10.2, 1.25, 20.32);

function canvasTex(w, h, draw, { repeat = [1, 1], srgb = true } = {}) {
	const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
	const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 4; return t;
}
const noiseFill = (x, w, h, base, vary, seed, scale = 0.05) => {
	const img = x.createImageData(w, h); const d = img.data;
	for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
		const n = fbm3(i * scale + seed, j * scale, seed * 0.3, 4); const m = vnoise3(i * 0.6, j * 0.6, seed);
		const k = (j * w + i) * 4; const f = 0.75 + n * 0.5 + (m - 0.5) * 0.18;
		d[k] = clamp(base[0] * f + vary[0] * (n - 0.5), 0, 255); d[k + 1] = clamp(base[1] * f + vary[1] * (n - 0.5), 0, 255); d[k + 2] = clamp(base[2] * f + vary[2] * (n - 0.5), 0, 255); d[k + 3] = 255;
	}
	x.putImageData(img, 0, 0);
};

// training plate: rolled armour steel in the base coat with every kind of dirt on it
function plateDirt(x, y, z, nx, ny, nz) {
	const lx = x - PLATE.x, ly = y - PLATE.y0;
	if (nz < 0.5) return [0, 0.03, 0, 0, 0]; // the back and the edges are almost clean
	const n1 = fbm3(x * 2.1, y * 2.1, z * 2.1 + 3, 3), n2 = vnoise3(x * 6, y * 6, z * 6);
	const mud = clamp((0.42 - ly) / 0.22 + (n1 - 0.5) * 1.2) * 0.95 + clamp((n2 - 0.62) * 4) * clamp((0.7 - ly) / 0.4) * 0.7;
	const dust = 0.45 + n1 * 0.3;
	const gz = Math.hypot((lx + 0.55) / 0.32, (ly - 0.95) / 0.22); const grease = clamp(1.25 - gz + (n2 - 0.5) * 0.6) * 0.95;
	const oil = clamp(1.1 - Math.hypot((lx + 0.42) / 0.2, (ly - 0.78) / 0.3) + (n1 - 0.5) * 0.5) * 0.8;
	const rz = Math.hypot((lx - 0.62) / 0.3, (ly - 1.0) / 0.25); const rust = clamp((1.2 - rz) * 1.4 + (fbm3(x * 4, y * 4, 9, 3) - 0.5) * 1.6) * 0.95;
	return [clamp(mud), clamp(dust), clamp(grease), clamp(oil), clamp(rust)];
}

export function buildOutdoor(scene, sys, T, Q) {
	const group = new THREE.Group(); group.name = 'outdoor'; scene.add(group);
	const colliders = []; const P = palette(T); let k = new Kit(group, colliders);
	const trainGroup = new THREE.Group(); trainGroup.name = 'trainingStand'; group.add(trainGroup);
	const M = (o) => new THREE.MeshStandardMaterial(o);
	const r = rng(2024);

	// ------------------------------------------------------------ ground: concrete yard, grass, road
	const texConcrete = T.concrete.clone(); texConcrete.repeat.set(12, 7); texConcrete.needsUpdate = true;
	const yard = new THREE.Mesh(new THREE.PlaneGeometry(YARD.x1 - YARD.x0, YARD.z1 - YARD.z0).rotateX(-Math.PI / 2), M({ map: texConcrete, normalMap: T.concreteNormal, color: 0xb9b6ac, roughness: 0.9 }));
	yard.position.set(0, 0.004, (YARD.z0 + YARD.z1) / 2); yard.receiveShadow = true; group.add(yard);
	// expansion joints and painted lines
	const lines = [];
	for (let x = YARD.x0 + 6; x < YARD.x1; x += 6) lines.push(boxMM(x - 0.01, 0.005, YARD.z0, x + 0.01, 0.007, YARD.z1));
	for (let z = YARD.z0 + 7; z < YARD.z1; z += 7) lines.push(boxMM(YARD.x0, 0.005, z - 0.01, YARD.x1, 0.007, z + 0.01));
	group.add(new THREE.Mesh(mergeGeometries(lines), M({ color: 0x55534d, roughness: 1 })));
	const paintL = [];
	for (const x of [-8.3, 8.3]) paintL.push(boxMM(x - 0.06, 0.006, 20.3, x + 0.06, 0.009, 46));
	paintL.push(boxMM(-8.3, 0.006, 20.4, 8.3, 0.009, 20.52));
	for (let i = 0; i < 9; i++) { const g = boxMM(-0.08, 0.006, -0.9, 0.08, 0.009, 0.9); g.rotateY(0.6); g.translate(-7.5 + i * 1.9, 0, 21.6); paintL.push(g); }
	group.add(new THREE.Mesh(mergeGeometries(paintL), M({ color: 0xe2b52a, roughness: 0.7 })));
	const grassT = canvasTex(256, 256, (x, w, h) => noiseFill(x, w, h, [86, 104, 58], [40, 50, 20], 4, 0.04), { repeat: [1, 1] });
	{
		// grass everywhere but under the hall (the inspection pit must stay open)
		const gs = new THREE.Shape([new THREE.Vector2(-300, -300), new THREE.Vector2(300, -300), new THREE.Vector2(300, 300), new THREE.Vector2(-300, 300)]);
		gs.holes.push(new THREE.Path([new THREE.Vector2(-15.02, -20.02), new THREE.Vector2(-15.02, 20.02), new THREE.Vector2(15.02, 20.02), new THREE.Vector2(15.02, -20.02)]));
		const gg = new THREE.ShapeGeometry(gs).rotateX(Math.PI / 2); const uv = gg.attributes.uv; const p = gg.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 9, p.getZ(i) / 9);
		const grass = new THREE.Mesh(gg, M({ map: grassT, color: 0xbfc8a8, roughness: 1, side: THREE.DoubleSide }));
		grass.position.y = -0.02; grass.receiveShadow = true; group.add(grass);
	}
	const asphaltT = canvasTex(256, 256, (x, w, h) => noiseFill(x, w, h, [70, 70, 72], [30, 30, 30], 8, 0.2), { repeat: [2, 60] });
	const road = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 340).rotateX(-Math.PI / 2), M({ map: asphaltT, roughness: 0.85 })); road.position.set(0, 0.002, YARD.z1 + 170); road.receiveShadow = true; group.add(road);
	const dash = []; for (let z = YARD.z1 + 3; z < YARD.z1 + 340; z += 6) dash.push(boxMM(-0.07, 0.004, z, 0.07, 0.006, z + 3));
	for (const x of [-3.55, 3.55]) dash.push(boxMM(x - 0.06, 0.004, YARD.z1, x + 0.06, 0.006, YARD.z1 + 340));
	group.add(new THREE.Mesh(mergeGeometries(dash), M({ color: 0xe8e6dc, roughness: 0.6 })));
	// walkable ground outside the hall (the hall floor has its own collider)
	const gcol = new THREE.Mesh(boxMM(-80, -0.2, 19.95, 80, 0.0, 120), new THREE.MeshBasicMaterial({ visible: false })); group.add(gcol); gcol.userData.surface = 'concrete'; colliders.push(gcol);

	// ------------------------------------------------------------ exterior skin of the hall (its own walls face inward)
	{
		const H = HALL.h, E = 0.06;
		const cladT = T.wall.clone(); cladT.needsUpdate = true;
		const clad = M({ map: cladT, normalMap: T.wallNormal, color: 0x8b9692, roughness: 0.6, metalness: 0.35 });
		const uvm = (g) => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.5, p.getY(i) * 0.5); return g; };
		const gable = (hole) => { const s = new THREE.Shape(); s.moveTo(-15 - E, 0); if (hole) { s.lineTo(-8, 0); s.lineTo(-8, 7.5); s.lineTo(8, 7.5); s.lineTo(8, 0); } s.lineTo(15 + E, 0); s.lineTo(15 + E, H); s.lineTo(0, HALL.ridge + 0.04); s.lineTo(-15 - E, H); s.closePath(); return uvm(new THREE.ShapeGeometry(s)); };
		const side = () => { const s = new THREE.Shape(); s.moveTo(-20 - E, 0); s.lineTo(20 + E, 0); s.lineTo(20 + E, H); s.lineTo(-20 - E, H); s.closePath(); for (const c of WINDOWS_E) { const h = new THREE.Path(); h.moveTo(c - WIN_W / 2, WIN_Y0); h.lineTo(c - WIN_W / 2, WIN_Y1); h.lineTo(c + WIN_W / 2, WIN_Y1); h.lineTo(c + WIN_W / 2, WIN_Y0); h.closePath(); s.holes.push(h); } return uvm(new THREE.ShapeGeometry(s)); };
		const put = (g, x, z, ry) => { const m = new THREE.Mesh(g, clad); m.position.set(x, 0, z); m.rotation.y = ry; m.receiveShadow = true; group.add(m); };
		put(gable(true), 0, HALL.z1 + E, 0); put(gable(false), 0, HALL.z0 - E, Math.PI);
		put(side(), HALL.x1 + E, 0, Math.PI / 2); put(side(), HALL.x0 - E, 0, -Math.PI / 2);
		// brick plinth, steel door frame, gutters and downpipes
		const brickT = T.brick.clone(); brickT.repeat.set(1, 1); brickT.needsUpdate = true;
		const brick = M({ map: brickT, roughness: 0.9 });
		const bg = [];
		const band = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0); const g = new THREE.PlaneGeometry(L, 1.4); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L / 2, uv.getY(i) * 0.7); g.rotateY(Math.atan2(-(z1 - z0), x1 - x0)); g.translate((x0 + x1) / 2, 0.7, (z0 + z1) / 2); bg.push(g); };
		band(-15 - E - 0.02, HALL.z1 + E + 0.02, -8.3, HALL.z1 + E + 0.02); band(8.3, HALL.z1 + E + 0.02, 15 + E + 0.02, HALL.z1 + E + 0.02);
		band(HALL.x1 + E + 0.02, HALL.z1 + E, HALL.x1 + E + 0.02, HALL.z0 - E); band(HALL.x0 - E - 0.02, HALL.z0 - E, HALL.x0 - E - 0.02, HALL.z1 + E);
		band(15 + E, HALL.z0 - E - 0.02, -15 - E, HALL.z0 - E - 0.02);
		const bm = new THREE.Mesh(mergeGeometries(bg), brick); bm.receiveShadow = true; group.add(bm);
		k.at(0, HALL.z1, 0);
		for (const s of [-1, 1]) k.box(P.dark, s * 8.0 - 0.15, 0, -0.05, s * 8.0 + 0.15, 7.7, 0.22);
		k.box(P.dark, -8.15, 7.5, -0.05, 8.15, 7.8, 0.22);
		k.add(P.hazard, boxMM(-8.14, 0.0, 0.221, -7.86, 1.2, 0.223)); k.add(P.hazard, boxMM(7.86, 0.0, 0.221, 8.14, 1.2, 0.223));
		k.at(0, 0, 0);
		for (const s of [-1, 1]) {
			k.box(P.grey, s * 15.06 + (s > 0 ? 0 : -0.22), H - 0.18, -20.3, s * 15.06 + (s > 0 ? 0.22 : 0), H - 0.02, 20.3);
			for (const z of [-19.6, 0, 19.6]) k.cyl(P.grey, 0.06, H - 0.1, s * 15.2, (H - 0.1) / 2, z, 'y', 10);
		}
		// colliders for the outside of the walls
		k.col(HALL.x1, 0, HALL.z0, HALL.x1 + 0.12, H, HALL.z1 + 0.1); k.col(HALL.x0 - 0.12, 0, HALL.z0, HALL.x0, H, HALL.z1 + 0.1);
		k.col(HALL.x0, 0, HALL.z0 - 0.12, HALL.x1, H, HALL.z0);
		k.col(HALL.x0, 0, HALL.z1 + 0.0, -8.0, H, HALL.z1 + 0.12); k.col(8.0, 0, HALL.z1 + 0.0, HALL.x1, H, HALL.z1 + 0.12);
	}

	// ------------------------------------------------------------ yard fence with a gate, posts and a guard hut
	{
		const fence = []; const wire = [];
		const linkC = document.createElement('canvas'); linkC.width = linkC.height = 64;
		{ const x = linkC.getContext('2d'); x.strokeStyle = 'rgba(170,175,170,0.95)'; x.lineWidth = 3; for (let i = -64; i < 128; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 64, 64); x.stroke(); x.beginPath(); x.moveTo(i + 64, 0); x.lineTo(i, 64); x.stroke(); } }
		const run = (x0, z0, x1, z1) => {
			const L = Math.hypot(x1 - x0, z1 - z0); const n = Math.max(1, Math.round(L / 3));
			for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; fence.push(cyl(0.04, 0.04, 2.3, 8).translate(x, 1.15, z)); }
			for (const y of [0.1, 2.2]) wire.push(tube([[x0, y, z0], [x1, y, z1]], 0.02, 5, 2));
			const m = new THREE.Mesh(boxMM(Math.min(x0, x1) - 0.05, 0, Math.min(z0, z1) - 0.05, Math.max(x0, x1) + 0.05, 2.3, Math.max(z0, z1) + 0.05), new THREE.MeshBasicMaterial({ visible: false }));
			group.add(m); m.userData.surface = 'metal'; colliders.push(m);
			// chain link mesh: one see-through panel per run
			const t = new THREE.CanvasTexture(linkC); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(L / 0.45, 2.1 / 0.45); t.anisotropy = 4;
			const pm = new THREE.Mesh(new THREE.PlaneGeometry(L, 2.1), new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.6 }));
			pm.position.set((x0 + x1) / 2, 1.15, (z0 + z1) / 2); pm.rotation.y = Math.atan2(-(z1 - z0), x1 - x0); group.add(pm);
		};
		run(YARD.x0, 20, YARD.x0, YARD.z1); run(YARD.x1, 20, YARD.x1, YARD.z1);
		run(YARD.x0, YARD.z1, -4.5, YARD.z1); run(4.5, YARD.z1, YARD.x1, YARD.z1);
		run(-15.2, 20.1, YARD.x0, 20.1); run(15.2, 20.1, YARD.x1, 20.1);
		group.add(new THREE.Mesh(mergeGeometries(fence), P.grey)); group.add(new THREE.Mesh(mergeGeometries(wire), P.grey));
		// closed gate: sliding barrier with red and white panels
		k.at(0, YARD.z1, 0);
		k.box(P.white, -4.5, 0.9, -0.05, 4.5, 1.05, 0.05); for (let i = 0; i < 9; i++) if (i % 2) k.box(P.red, -4.5 + i, 0.89, -0.055, -3.5 + i, 1.06, 0.055);
		k.box(P.white, -4.5, 0.2, -0.04, 4.5, 0.3, 0.04);
		for (const x of [-4.4, 4.4]) k.box(P.dark, x - 0.12, 0, -0.12, x + 0.12, 1.3, 0.12);
		k.col(-4.5, 0, -0.1, 4.5, 2.0, 0.1);
		// guard hut outside the gate
		k.at(7.5, YARD.z1 + 2.6, 0);
		k.rbox(P.greyLight, -1.2, 0, -1.0, 1.2, 2.5, 1.0, 0.03); k.box(P.dark, -1.35, 2.5, -1.15, 1.35, 2.62, 1.15);
		k.add(P.glassG, boxMM(-1.21, 1.1, -0.7, -1.19, 2.0, 0.7)); k.add(P.glassG, boxMM(-0.9, 1.1, -1.01, 0.9, 2.0, -0.99));
		k.plane(P.sign(['WACHE'], { bg: '#22282b', fg: '#ffffff', w: 256, h: 64 }), 0.7, 0.18, 0, 2.3, -1.012, Math.PI);
		k.col(-1.2, 0, -1.0, 1.2, 2.6, 1.0);
	}

	// ------------------------------------------------------------ facility sign over the hall doors, flags
	{
		k.at(0, 20.0, 0);
		k.plane(P.sign(['PANZERWERK 3', 'INSTANDSETZUNG'], { bg: '#22282b', fg: '#e8a714', w: 1024, h: 256 }), 6.4, 1.6, 0, 8.85, 0.09, 0);
		k.at(-11.5, 22.0, 0);
		for (const [i, x] of [-1.2, 0, 1.2].entries()) { k.cyl(P.steel, 0.045, 8, x, 4, 0, 'y', 10); k.cyl(P.steel, 0.07, 0.1, x, 8.05, 0, 'y', 10); void i; }
		k.col(-1.4, 0, -0.1, 1.4, 8, 0.1);
	}
	// flags: cloth planes that flutter (animated in update)
	const flags = [];
	{
		const cols = [['#1d1d1d', '#c8102e', '#f4c400'], ['#2a4a8a', '#2a4a8a', '#2a4a8a'], ['#e8e4d8', '#3a5a3a', '#e8e4d8']];
		[-1.2, 0, 1.2].forEach((x, i) => {
			const t = canvasTex(128, 80, (c, w, h) => { const cc = cols[i]; for (let j = 0; j < 3; j++) { c.fillStyle = cc[j]; c.fillRect(0, j * h / 3, w, h / 3 + 1); } if (i === 1) { c.fillStyle = '#f4c400'; c.font = 'bold 26px Arial'; c.textAlign = 'center'; c.fillText('PW3', w / 2, h / 2 + 9); } });
			const g = new THREE.PlaneGeometry(1.5, 0.95, 12, 4); g.translate(0.75, 0, 0);
			const f = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.85 }));
			f.position.set(-11.5 + x + 0.05, 7.4, 22.0); f.castShadow = true; group.add(f); f.userData.base = g.attributes.position.array.slice(); flags.push(f);
		});
	}

	// ------------------------------------------------------------ door control box beside the hall doors
	const doorBox = new THREE.Group(); doorBox.position.copy(DOOR_BOX); group.add(doorBox);
	{
		k.at(DOOR_BOX.x, 20.0, 0);
		k.rbox(P.greyLight, -0.25, 0.95, 0.02, 0.25, 1.55, 0.24, 0.02); k.box(P.dark, -0.26, 1.55, 0.0, 0.26, 1.58, 0.26);
		k.cyl(P.dark, 0.03, 0.95, 0, 0.48, 0.1, 'y', 10);
		k.plane(P.sign(['TOR 1', 'AUF | ZU'], { bg: '#e8e4d8', fg: '#22282b', w: 256, h: 128 }), 0.3, 0.15, 0, 1.45, 0.241, 0);
		k.col(-0.26, 0.9, 0.0, 0.26, 1.58, 0.26);
		// warning beacon on the wall above
		k.cyl(P.dark, 0.06, 0.05, 0, 7.95, 0.08, 'y', 12);
	}
	const btnMat = new THREE.MeshStandardMaterial({ color: 0x1a7a2a, emissive: 0x22cc44, emissiveIntensity: 0.6, roughness: 0.4 });
	const btn = new THREE.Mesh(cyl(0.035, 0.035, 0.03, 16, 'z'), btnMat); btn.position.set(-0.08, -0.05, -0.05); doorBox.add(btn);
	const btn2 = new THREE.Mesh(cyl(0.035, 0.035, 0.03, 16, 'z'), new THREE.MeshStandardMaterial({ color: 0x7a1a1a, roughness: 0.4 })); btn2.position.set(0.08, -0.05, -0.05); doorBox.add(btn2);
	// invisible hit box a little larger than the cabinet, for the E prompt
	const hit = new THREE.Mesh(boxMM(-0.28, -0.33, -0.33, 0.28, 0.36, -0.03), new THREE.MeshBasicMaterial({ visible: false })); doorBox.add(hit);
	const beaconMat = new THREE.MeshStandardMaterial({ color: 0x6a3a00, emissive: 0xff8a10, emissiveIntensity: 0, transparent: true, opacity: 0.85 });
	const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), beaconMat); beacon.position.set(DOOR_BOX.x, 7.98, 20.08); group.add(beacon);
	const beaconLight = new THREE.PointLight(0xff8a10, 0, 9, 2); beaconLight.position.copy(beacon.position).add(new THREE.Vector3(0, 0, 0.3)); group.add(beaconLight);

	// ------------------------------------------------------------ the training plate on its display stand
	const plateComp = sys.comp('plate', { group: 'training', label: 'Training armour plate', density: 120, init: plateDirt, envI: 1 });
	{
		const { x, z, w, h, t, y0 } = PLATE;
		const g = new RoundedBoxGeometry(w, h, t, 3, 0.012); g.translate(x, y0 + h / 2, z);
		plateComp.add(paint(g, COL.paint, 0.6, 0.08));
		// bolted clamp bars are part of the plate component too (they get dirty with it)
		const clamps = [];
		for (const s of [-1, 1]) for (const cy of [y0 + 0.2, y0 + h - 0.2]) { clamps.push(boxMM(x + s * (w / 2 - 0.06), cy - 0.08, z - t / 2 - 0.03, x + s * (w / 2 + 0.1), cy + 0.08, z + t / 2 + 0.03)); }
		plateComp.add(paint(mergeGeometries(clamps.map((c) => ni(c))), [0.3, 0.3, 0.29], 0.5, 0.6), { track: false });
		// stand: two I-beam uprights on a welded base frame (own group: cleared away for the open day display)
		const k0 = k; k = new Kit(trainGroup, colliders);
		k.at(x, z, 0);
		for (const s of [-1, 1]) {
			const ux = s * (w / 2 + 0.16);
			k.box(P.olive, ux - 0.08, 0, -0.06, ux + 0.08, y0 + h + 0.25, -0.05); k.box(P.olive, ux - 0.08, 0, 0.05, ux + 0.08, y0 + h + 0.25, 0.06); k.box(P.olive, ux - 0.006, 0, -0.05, ux + 0.006, y0 + h + 0.25, 0.05);
			k.box(P.olive, ux - 0.15, 0, -0.7, ux + 0.15, 0.1, 0.7);
			k.add(P.olive, boxMM(-0.03, -0.03, 0, 0.03, 0.03, 0.85).rotateX(0.85).translate(ux, 0.1, -0.68)); k.add(P.olive, boxMM(-0.03, -0.03, -0.85, 0.03, 0.03, 0).rotateX(-0.85).translate(ux, 0.1, 0.68));
			for (const bz of [-0.6, 0.6]) k.cyl(P.steel, 0.02, 0.04, ux, 0.12, bz, 'y', 8);
		}
		k.box(P.olive, -w / 2 - 0.24, 0.0, -0.1, w / 2 + 0.24, 0.1, 0.1);
		k.box(P.olive, -w / 2 - 0.24, y0 + h + 0.2, -0.07, w / 2 + 0.24, y0 + h + 0.3, 0.07);
		k.plane(P.sign(['ÜBUNGSPLATTE', 'PANZERSTAHL 120 mm'], { bg: '#e9e2cc', fg: '#2a2218', w: 512, h: 192 }), 0.66, 0.25, 0, y0 + h + 0.25, 0.072, 0);
		k.col(-w / 2 - 0.3, 0, -0.75, w / 2 + 0.3, 0.12, 0.75);
		k.col(-w / 2 - 0.3, 0, -0.08, w / 2 + 0.3, y0 + h + 0.3, 0.08);
		// info board: how each kind of dirt and damage is handled
		k.at(x - 2.2, z + 1.4, 0.5);
		k.box(P.dark, -0.04, 0, -0.04, 0.04, 1.9, 0.04); k.box(P.dark, 1.16, 0, -0.04, 1.24, 1.9, 0.04);
		k.plane(new THREE.MeshStandardMaterial({ map: infoBoard(), roughness: 0.7 }), 1.2, 0.9, 0.6, 1.4, 0.045, 0);
		k.box(P.greyLight, 0, 0.93, 0.0, 1.2, 1.87, 0.04);
		k.col(-0.05, 0, -0.05, 1.25, 1.9, 0.05);
		k.flush(); k = k0;
	}

	// ------------------------------------------------------------ tool shelter (open on the east side)
	const st = {};
	{
		const x0 = -17, x1 = -9, z0 = 23, z1 = 35, hR = 3.6;
		k.at(0, 0, 0);
		for (const z of [z0, (z0 + z1) / 2, z1]) for (const x of [x0 + 0.1, x1 - 0.1]) { k.box(P.dark, x - 0.08, 0, z - 0.08, x + 0.08, hR + (x < -12 ? 0.35 : 0), z + 0.08); k.col(x - 0.08, 0, z - 0.08, x + 0.08, hR, z + 0.08); }
		const roof = boxMM(x0 - 0.3, -0.04, z0 - 0.4, x1 + 0.4, 0.04, z1 + 0.4); roof.rotateZ(-0.045); roof.translate(0, hR + 0.18, 0); k.add(P.grey, roof);
		k.box(P.dark, x0 - 0.3, hR - 0.1, z0 - 0.4, x1 + 0.4, hR + 0.05, z0 - 0.3); k.box(P.dark, x0 - 0.3, hR - 0.1, z1 + 0.3, x1 + 0.4, hR + 0.05, z1 + 0.4);
		// back wall and side wall (corrugated sheet)
		k.add(P.greyLight, boxMM(x0 - 0.05, 0, z0, x0 + 0.03, hR + 0.3, z1)); k.col(x0 - 0.05, 0, z0, x0 + 0.03, hR, z1);
		k.add(P.greyLight, boxMM(x0, 0, z0 - 0.03, x1, hR, z0 + 0.03)); k.col(x0, 0, z0 - 0.03, x1, hR, z0 + 0.03);
		for (let z = z0 + 0.2; z < z1; z += 0.3) k.box(P.grey, x0 + 0.03, 0, z - 0.03, x0 + 0.06, hR + 0.3, z + 0.03);
		k.plane(P.sign(['WERKZEUG', 'UND REINIGUNG'], { bg: '#22282b', fg: '#e8a714', w: 512, h: 192 }), 2.2, 0.8, x1 + 0.42, hR - 0.4, (z0 + z1) / 2, Math.PI / 2);
		// shelter lights
		for (const z of [z0 + 3, z1 - 3]) k.box(P.lampOn, x0 + 2.5, hR - 0.06, z - 0.6, x0 + 2.7, hR - 0.02, z + 0.6);
		st.flashlight = { pos: new THREE.Vector3(-15.75, 0.935, 30.95), rotY: 0.6 };
		st.washerCart = { pos: new THREE.Vector3(-10.4, 0, 33.2) }; st.washer = { pos: new THREE.Vector3() };
		st.hoseReel = { pos: new THREE.Vector3(-16.6, 1.3, 33.6) }; st.hose = { pos: new THREE.Vector3() };
		st.trolley = { pos: new THREE.Vector3(-10.2, 0, 24.6) }; st.foam = { pos: new THREE.Vector3() }; st.degreaser = { pos: new THREE.Vector3() }; st.sootgel = { pos: new THREE.Vector3() };
		st.brushL = { pos: new THREE.Vector3() }; st.brushS = { pos: new THREE.Vector3() }; st.cloth = { pos: new THREE.Vector3() }; st.polish = { pos: new THREE.Vector3() };
	}
	// the bench, washer cart, hose reel, trolley and repair bay are built by buildStations with these positions
	const opts = { desk: false, bench: [-15.86, 28.8], vac: false, reelPost: true, repair: [9.2, 30.5, -Math.PI / 2] };

	// ------------------------------------------------------------ welding screen round the repair bay
	{
		k.at(9.2, 30.5, 0);
		const curtain = new THREE.MeshStandardMaterial({ color: 0x8a2a14, roughness: 0.6, transparent: true, opacity: 0.82, side: THREE.DoubleSide });
		for (const [ax, az, bx, bz] of [[1.9, -2.6, 1.9, 2.4], [1.9, -2.6, -0.2, -2.6], [1.9, 2.4, -0.2, 2.4]]) {
			const L = Math.hypot(bx - ax, bz - az); const g = new THREE.PlaneGeometry(L, 1.8); g.rotateY(Math.atan2(-(bz - az), bx - ax)); g.translate((ax + bx) / 2, 1.05, (az + bz) / 2); k.add(curtain, g);
			k.cyl(P.steel, 0.02, 2.0, ax, 1.0, az, 'y', 8); k.cyl(P.steel, 0.02, 2.0, bx, 1.0, bz, 'y', 8);
			k.add(P.steel, tube([[ax, 1.98, az], [bx, 1.98, bz]], 0.015, 6, 2));
		}
		k.col(1.85, 0, -2.6, 1.95, 2.0, 2.4);
		k.plane(P.sign(['SCHWEISSPLATZ'], { bg: '#e8a714', fg: '#1a1a1a', w: 512, h: 96 }), 1.4, 0.26, 1.96, 2.25, -0.1, Math.PI / 2);
	}

	// ------------------------------------------------------------ floodlight masts
	const lights = [];
	for (const [x, z] of [[-20, 22.5], [20, 22.5], [-20, 44], [20, 44]]) {
		k.at(x, z, 0);
		k.cyl(P.grey, 0.12, 9.5, 0, 4.75, 0, 'y', 12, 0.08); k.box(P.grey, -0.6, 9.4, -0.06, 0.6, 9.5, 0.06);
		for (const s of [-0.4, 0.4]) { k.box(P.dark, s - 0.18, 9.2, -0.15, s + 0.18, 9.45, 0.15); k.add(P.lampOn, boxMM(s - 0.15, 9.19, -0.12, s + 0.15, 9.2, 0.12)); }
		k.col(-0.15, 0, -0.15, 0.15, 9.5, 0.15);
	}

	// ------------------------------------------------------------ yard dressing
	{
		// shipping container used as a store
		k.at(19.5, 27.5, Math.PI / 2);
		const ct = []; for (let i = 0; i < 20; i++) ct.push(boxMM(-3.05 + i * 0.305, 0.05, 1.2, -2.95 + i * 0.305, 2.55, 1.24), boxMM(-3.05 + i * 0.305, 0.05, -1.24, -2.95 + i * 0.305, 2.55, -1.2));
		k.box(P.green, -3.05, 0, -1.2, 3.05, 2.6, 1.2); for (const g of ct) k.add(P.green, g);
		k.box(P.dark, 3.05, 0, -1.22, 3.1, 2.6, 1.22); for (const zz of [-0.6, 0.6]) k.cyl(P.steel, 0.02, 2.4, 3.12, 1.3, zz, 'y', 8);
		k.plane(P.sign(['LAGER 3'], { bg: '#22282b', fg: '#ffffff', w: 256, h: 64 }), 1.0, 0.25, 3.11, 2.2, 0, Math.PI / 2);
		k.col(-3.1, 0, -1.25, 3.1, 2.6, 1.25);
		// pallets with spare track links, oil drums, sandbags, jersey barriers, cones
		for (const [px, pz, ry] of [[15.5, 37.5, 0.1], [17.2, 39.2, -0.2]]) {
			k.at(px, pz, ry); for (let s = 0; s < 3; s++) k.box(P.woodDark, -0.6, 0, -0.5 + s * 0.45, 0.6, 0.12, -0.4 + s * 0.45); k.box(P.wood, -0.6, 0.12, -0.52, 0.6, 0.14, 0.52);
			for (let i = 0; i < 12; i++) { const y = 0.14 + Math.floor(i / 4) * 0.075; const zz = -0.38 + (i % 4) * 0.25; k.box(P.dark, -0.53, y, zz - 0.09, 0.53, y + 0.07, zz + 0.09); }
			k.col(-0.62, 0, -0.55, 0.62, 0.4, 0.55);
		}
		for (let i = 0; i < 7; i++) { const px = -21.5 + (i % 4) * 0.66, pz = 37 + Math.floor(i / 4) * 0.66; k.at(px, pz, r() * 3); k.add([P.blue, P.green, P.red][i % 3], lathe([[0, 0], [0.29, 0], [0.3, 0.02], [0.3, 0.88], [0.29, 0.9], [0, 0.9]], 18)); k.col(-0.3, 0, -0.3, 0.3, 0.9, 0.3); }
		k.at(-20.5, 44.5, 0.3); for (let row = 0; row < 3; row++) for (let i = 0; i < 6 - row; i++) { const g = new RoundedBoxGeometry(0.62, 0.2, 0.36, 2, 0.06); g.translate(-1.5 + i * 0.6 + row * 0.3, 0.1 + row * 0.19, 0); k.add(P.ply, g); }
		k.col(-1.9, 0, -0.25, 1.9, 0.6, 0.25);
		for (const [px, pz, ry] of [[-6, 46.2, 0], [-2.6, 46.2, 0], [3.0, 46.2, 0]]) {
			k.at(px, pz, ry); const prof = new THREE.Shape([new THREE.Vector2(-0.3, 0), new THREE.Vector2(0.3, 0), new THREE.Vector2(0.3, 0.08), new THREE.Vector2(0.11, 0.25), new THREE.Vector2(0.08, 0.8), new THREE.Vector2(-0.08, 0.8), new THREE.Vector2(-0.11, 0.25), new THREE.Vector2(-0.3, 0.08)]);
			const g = new THREE.ExtrudeGeometry(prof, { depth: 2.9, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(-1.45, 0, 0); k.add(P.greyLight, g); k.col(-1.45, 0, -0.3, 1.45, 0.8, 0.3);
		}
		const cone = (cx, cz) => { k.at(cx, cz, 0); k.box(P.black, -0.17, 0, -0.17, 0.17, 0.03, 0.17); k.add(P.orange, lathe([[0.14, 0.03], [0.03, 0.7], [0, 0.7]], 16)); };
		for (const [cx, cz] of [[-4.2, 24.0], [4.2, 24.0], [6.2, 36.5], [-6.5, 37.0]]) cone(cx, cz);
		// tank transporter: tractor unit and low loader trailer parked along the east side
		k.at(13.0, 42.0, -Math.PI / 2);
		k.box(P.olive, -1.3, 0.55, -6.0, 1.3, 1.25, 4.0); k.box(P.dark, -1.3, 0.35, -6.0, 1.3, 0.55, 4.0);
		k.box(P.olive, -1.3, 1.25, -6.0, -1.15, 1.45, 4.0); k.box(P.olive, 1.15, 1.25, -6.0, 1.3, 1.45, 4.0);
		for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.cyl(P.rubber, 0.45, 0.4, s * 1.05, 0.45, -5.0 + i * 1.05, 'x', 20);
		k.box(P.olive, -1.25, 0.6, 4.0, 1.25, 2.9, 6.6); k.add(P.glassG, boxMM(-1.1, 1.9, 6.6, 1.1, 2.7, 6.62)); k.box(P.dark, -1.27, 0.4, 6.6, 1.27, 0.9, 6.75);
		for (const s of [-1, 1]) for (const zz of [4.6, 5.9]) k.cyl(P.rubber, 0.52, 0.45, s * 1.05, 0.52, zz, 'x', 20);
		k.plane(P.sign(['SCHWERTRANSPORT'], { bg: '#e8a714', fg: '#1a1a1a', w: 512, h: 96 }), 1.6, 0.3, 0, 2.8, 6.625, 0);
		k.col(-1.35, 0, -6.0, 1.35, 1.45, 4.0); k.col(-1.3, 0, 4.0, 1.3, 2.9, 6.75);
		// forklift by the container
		k.at(17.0, 33.8, -0.4);
		k.box(P.yellow, -0.55, 0.25, -0.9, 0.55, 1.15, 0.7); k.box(P.dark, -0.6, 0.15, 0.4, 0.6, 1.0, 0.95);
		for (const s of [-1, 1]) { k.box(P.dark, s * 0.5 - 0.04, 1.15, -0.85, s * 0.5 + 0.04, 2.15, -0.8); k.box(P.dark, s * 0.5 - 0.04, 1.15, 0.0, s * 0.5 + 0.04, 2.15, 0.05); }
		k.box(P.dark, -0.55, 2.1, -0.85, 0.55, 2.15, 0.05);
		for (const s of [-1, 1]) { k.box(P.dark, s * 0.25 - 0.06, 0.05, -2.0, s * 0.25 + 0.06, 0.1, -0.95); k.box(P.dark, s * 0.25 - 0.06, 0.05, -1.05, s * 0.25 + 0.06, 1.2, -0.95); }
		for (const s of [-1, 1]) for (const zz of [-0.6, 0.5]) k.cyl(P.rubber, 0.28, 0.22, s * 0.6, 0.28, zz, 'x', 16);
		k.col(-0.65, 0, -2.0, 0.65, 2.15, 0.95);
		// benches and a smoking spot by the hall wall
		k.at(-12.5, 20.9, 0); k.box(P.wood, -1.0, 0.42, -0.2, 1.0, 0.46, 0.2); for (const s of [-1, 1]) k.box(P.dark, s * 0.85 - 0.04, 0, -0.18, s * 0.85 + 0.04, 0.42, 0.18); k.col(-1.0, 0, -0.2, 1.0, 0.46, 0.2);
		k.at(-14.2, 21.0, 0); k.add(P.steel, lathe([[0, 0], [0.2, 0], [0.2, 0.75], [0.22, 0.78], [0, 0.78]], 16)); k.col(-0.22, 0, -0.22, 0.22, 0.78, 0.22);
	}
	k.flush();

	// ------------------------------------------------------------ the forest (instanced pines and birches)
	{
		const pinesT = [], birchT = [];
		const inside = (x, z) => (x > YARD.x0 - 3 && x < YARD.x1 + 3 && z > -24 && z < YARD.z1 + 4) || (Math.abs(x) < 9 && z > YARD.z1) || (x > -18 && x < 18 && z > -24 && z < 20);
		const q = rng(77);
		for (let i = 0; i < 1600 && pinesT.length + birchT.length < 1150; i++) {
			const a = q() * Math.PI * 2, d = 22 + Math.pow(q(), 0.8) * 150; const x = Math.cos(a) * d, z = 12 + Math.sin(a) * d;
			if (inside(x, z)) continue;
			if (Math.abs(x) < 9 && z > 0) continue;
			(q() < 0.8 ? pinesT : birchT).push([x, z, 0.75 + q() * 0.6, q() * 6]);
		}
		const bark = M({ color: 0x4a3a2c, roughness: 1 }), birchBark = M({ color: 0xd8d4c8, roughness: 0.9 });
		const needles = M({ color: 0x2f4a2c, roughness: 0.95, flatShading: true }), leaves = M({ color: 0x5a7a34, roughness: 0.9, flatShading: true });
		const inst = (geo, mat, list, fn, shadow) => {
			const m = new THREE.InstancedMesh(geo, mat, list.length); const o = new THREE.Object3D();
			list.forEach((t, i) => { fn(o, t); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
			m.castShadow = shadow; m.receiveShadow = true; group.add(m); return m;
		};
		const trunk = cyl(0.16, 0.24, 7, 6).translate(0, 3.5, 0);
		inst(trunk, bark, pinesT, (o, [x, z, s, rr]) => { o.position.set(x, 0, z); o.scale.set(s, s * 1.2, s); o.rotation.set(0, rr, 0); }, true);
		const layers = [[2.4, 3.6, 2.6], [1.9, 3.0, 4.6], [1.35, 2.6, 6.3], [0.8, 2.2, 7.8]];
		const crown = mergeGeometries(layers.map(([rad, hh, y]) => ni(new THREE.ConeGeometry(rad, hh, 9, 1).translate(0, y + hh / 2, 0))));
		inst(crown, needles, pinesT, (o, [x, z, s, rr]) => { o.position.set(x, 0, z); o.scale.set(s, s * 1.2, s); o.rotation.set(0, rr, 0); }, true);
		const btr = cyl(0.09, 0.13, 6, 6).translate(0, 3, 0);
		inst(btr, birchBark, birchT, (o, [x, z, s, rr]) => { o.position.set(x, 0, z); o.scale.set(s, s, s); o.rotation.set(0, rr, 0.03); }, true);
		const bc = mergeGeometries([new THREE.IcosahedronGeometry(1.6, 1).translate(0, 5.4, 0), new THREE.IcosahedronGeometry(1.2, 1).translate(0.8, 4.6, 0.3), new THREE.IcosahedronGeometry(1.1, 1).translate(-0.7, 6.3, -0.2)].map((g) => ni(g)));
		inst(bc, leaves, birchT, (o, [x, z, s, rr]) => { o.position.set(x, 0, z); o.scale.set(s, s, s); o.rotation.set(0, rr, 0); }, true);
		// undergrowth: low bushes along the fence and the forest edge
		const bushes = []; for (let i = 0; i < 260; i++) { const x = (q() - 0.5) * 120, z = -30 + q() * 110; if (inside(x, z)) continue; bushes.push([x, z, 0.5 + q() * 0.8, q() * 6]); }
		inst(new THREE.IcosahedronGeometry(0.9, 0).translate(0, 0.4, 0), M({ color: 0x3e5a2c, roughness: 1, flatShading: true }), bushes, (o, [x, z, s, rr]) => { o.position.set(x, 0, z); o.scale.set(s * 1.3, s * 0.8, s); o.rotation.set(0, rr, 0); }, false);
		// distant hills
		const hills = []; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + 0.2; const d = 230 + (i % 3) * 30; hills.push(ni(new THREE.ConeGeometry(70 + (i % 4) * 20, 28 + (i % 5) * 7, 10, 1).translate(Math.cos(a) * d, 12, 12 + Math.sin(a) * d))); }
		group.add(new THREE.Mesh(mergeGeometries(hills), M({ color: 0x3c4a34, roughness: 1, flatShading: true })));
	}

	// ------------------------------------------------------------ the city down the road
	{
		const win = canvasTex(64, 128, (x, w, h) => {
			x.fillStyle = '#8d9296'; x.fillRect(0, 0, w, h);
			for (let j = 0; j < 16; j++) for (let i = 0; i < 6; i++) { const lit = Math.random() < 0.22; x.fillStyle = lit ? '#e8d6a0' : (Math.random() < 0.5 ? '#4b5662' : '#5d6a75'); x.fillRect(3 + i * 10, 4 + j * 8, 6, 5); }
		}, { repeat: [1, 1] });
		const bm = M({ map: win, roughness: 0.6, metalness: 0.2, emissive: 0x1a1408, emissiveMap: win, emissiveIntensity: 0.15 });
		const geos = []; const q = rng(5);
		for (let i = 0; i < 70; i++) {
			const x = -230 + q() * 460, z = 330 + q() * 140; const w = 14 + q() * 22, d = 14 + q() * 22; const h = 12 + Math.pow(q(), 2) * (Math.abs(x) < 120 ? 85 : 45);
			const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) * w / 12, uv.getY(j) * h / 24);
			g.translate(x, h / 2, z); geos.push(ni(g));
		}
		group.add(new THREE.Mesh(mergeGeometries(geos), bm));
		// TV tower and two chimneys
		const tw = M({ color: 0xc8c8c4, roughness: 0.6 });
		group.add(new THREE.Mesh(mergeGeometries([ni(cyl(2.2, 4.5, 150, 16).translate(60, 75, 360)), ni(cyl(9, 9, 10, 20).translate(60, 125, 360)), ni(cyl(0.6, 0.6, 40, 8).translate(60, 170, 360))]), tw));
		group.add(new THREE.Mesh(mergeGeometries([ni(cyl(2.5, 4, 70, 14).translate(-120, 35, 300)), ni(cyl(2.5, 4, 60, 14).translate(-110, 30, 306))]), M({ color: 0x8a5a48, roughness: 0.9 })));
	}

	// ------------------------------------------------------------ environment map for outside: sky, forest band, ground
	const envScene = new THREE.Scene();
	{
		const B = (c, i = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.BackSide });
		const sky = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: {}, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', fragmentShader: 'varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 c = h > 0.0 ? mix(vec3(0.92,0.95,0.97), vec3(0.45,0.66,0.92), pow(h, 0.55)) * 2.0 : mix(vec3(0.35,0.36,0.3), vec3(0.24,0.26,0.2), -h); gl_FragColor = vec4(c, 1.0); }' }));
		envScene.add(sky);
		const band = new THREE.Mesh(new THREE.CylinderGeometry(40, 40, 8, 24, 1, true), B(0x2a3a26, 0.9)); band.position.y = 2; envScene.add(band);
		const hall = new THREE.Mesh(new THREE.BoxGeometry(30, 12, 4), new THREE.MeshBasicMaterial({ color: 0x7a827e })); hall.position.set(0, 4, -14); envScene.add(hall);
		const sun = new THREE.Mesh(new THREE.SphereGeometry(2.5, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff0d0).multiplyScalar(30) })); sun.position.set(30, 28, 12); envScene.add(sun);
	}

	return {
		group, colliders, stations: st, opts, plateComp, trainGroup, lights, flags, doorBox, doorBtn: btn, beacon: beaconMat, beaconLight, envScene,
		update(time) {
			for (const f of flags) {
				const p = f.geometry.attributes.position; const b = f.userData.base;
				for (let i = 0; i < p.count; i++) { const x = b[i * 3]; const w = x / 1.5; p.setZ(i, Math.sin(time * 4.2 - x * 3.1 + f.position.x) * 0.09 * w + Math.sin(time * 7.1 - x * 5) * 0.025 * w); p.setY(i, b[i * 3 + 1] - w * w * 0.06); }
				p.needsUpdate = true; f.geometry.computeVertexNormals();
			}
		},
	};
}

function infoBoard() {
	const c = document.createElement('canvas'); c.width = 768; c.height = 576; const x = c.getContext('2d');
	x.fillStyle = '#e9e2cc'; x.fillRect(0, 0, 768, 576); x.fillStyle = '#22282b'; x.fillRect(0, 0, 768, 70);
	x.fillStyle = '#e8a714'; x.font = '600 40px "Barlow Condensed", Arial Narrow, sans-serif'; x.fillText('REINIGUNG UND INSTANDSETZUNG', 24, 50);
	const rows = [['SCHLAMM', 'Hochdruck, Schaum, nachspülen'], ['FETT UND ÖL', 'Entfetter einwirken lassen, schrubben'], ['ROST', 'Kleine Bürste, kräftig'], ['RUSS', 'Rußlöser, Bürste, mit Wasser spülen'], ['VERBRANNTER LACK', 'Schleifen, dann grundieren'], ['DURCHSCHUSS', 'Schleifen, Schablone, Plasma, Schweißen'], ['STAUB | FLECKEN', 'Tuch und Politur']];
	x.font = '600 30px "Barlow Condensed", Arial Narrow, sans-serif';
	rows.forEach(([a, b], i) => { const y = 120 + i * 64; x.fillStyle = '#b8471a'; x.fillRect(24, y - 28, 10, 36); x.fillStyle = '#1a1a1a'; x.fillText(a, 48, y, 262); x.fillStyle = '#4a4438'; x.font = '26px "Barlow Condensed", Arial Narrow, sans-serif'; x.fillText(b, 330, y, 416); x.font = '600 30px "Barlow Condensed", Arial Narrow, sans-serif'; });
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
