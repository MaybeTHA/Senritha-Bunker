// 250 t double girder bridge crane on the hall runway, semi-automatic. The player picks a job on the
// crane control desk, the crane drives over the load and lowers its rigging, the player hooks each sling
// onto the marked lifting eye (E), then starts the lift at the desk. Jobs: lift the hull onto stands
// (and lower it again), lift the turret off onto the turret stand (and refit it), pull a track off the
// running gear and lay it on the floor (and refit it; only while the hull stands on its stands).
import * as THREE from 'three';
import { boxMM, cyl, tube, clamp, smooth } from './util.js';
import { Kit, palette } from './props.js';
import { D } from './maus.js';
import { footprint } from './access.js';

const LIFT = 0.9; // hull raised by this much onto the stands
const RING = new THREE.Vector3(0, D.DECK, -1.48); // turret ring centre
export const TSTAND = { x: -7.5, z: -2.0, top: 1.0 };
const TOFF = new THREE.Vector3(TSTAND.x - RING.x, TSTAND.top - RING.y, TSTAND.z - RING.z); // turret offset on its stand
const OFF_X = 4.1, R_OFF = 0.11, YC = 0.182; // laid track: centre line x, loop end radius, loop centre height
const ROPE_TOP = 7.95, HOOK_IDLE = 6.3;
export const CONSOLE = { x: 4.8, z: -9.0, rotY: -2.5 };
const HOME = { x: 7.0, z: -10.5 };
const SPEED = { bridge: 0.75, trolley: 0.55, hoist: 0.4, slow: 0.09 };
const HULL_LUGS = [[1, 3.4], [-1, 3.4], [1, -3.7], [-1, -3.7]].map(([s, z]) => new THREE.Vector3(s * (D.HW + 0.05), D.CAP - 0.12, z));
const TURRET_LUGS = [[1, 0.0], [-1, 0.0], [1, -2.6], [-1, -2.6]].map(([s, z]) => new THREE.Vector3(s * 1.53, 2.55, z));
const Y = new THREE.Vector3(0, 1, 0);

// turret region (tank coordinates): above the deck, inside the ring opening column
const inTurret = (x, y, z) => y > D.DECK + 0.01 && Math.abs(x) < 1.62 && z > -3.62 && z < 0.7;

// split a merged static mesh in two by triangle centroid; returns the new mesh (or null)
function splitMesh(mesh, pred) {
	let g = mesh.geometry; if (g.index) g = g.toNonIndexed();
	const P = g.attributes.dpos || g.attributes.position; const n = P.count / 3; const keep = [], move = [];
	for (let t = 0; t < n; t++) {
		const i = t * 3; const x = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, z = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3;
		(pred(x, y, z) ? move : keep).push(t);
	}
	if (!move.length) return null;
	const pick = (tris) => {
		const out = new THREE.BufferGeometry();
		for (const [name, a] of Object.entries(g.attributes)) {
			const s = a.itemSize; const arr = new Float32Array(tris.length * 3 * s); let o = 0;
			for (const t of tris) { arr.set(a.array.subarray(t * 3 * s, t * 3 * s + 3 * s), o); o += 3 * s; }
			out.setAttribute(name, new THREE.BufferAttribute(arr, s));
		}
		out.computeBoundingSphere(); out.computeBoundingBox(); return out;
	};
	mesh.geometry = pick(keep);
	const m = new THREE.Mesh(pick(move), mesh.material); m.castShadow = mesh.castShadow; m.receiveShadow = true;
	m.userData.comp = mesh.userData.comp; m.userData.restMatrix = new THREE.Matrix4();
	return m;
}

export class Crane {
	constructor({ scene, sys, maus, interior, garage, player, audio, ui, T, tools }) {
		Object.assign(this, { scene, sys, maus, interior, garage, player, audio, ui, tools });
		this.state = { lifted: false, turretOff: false, tracks: { L: false, R: false } };
		this.job = null; this.carry = null; this.seq = []; this.markers = []; this.slings = [];
		this.tx = HOME.x; this.bz = HOME.z; this.hy = HOOK_IDLE; this.moving = false;
		this.colliders = []; this.interactives = [];
		this.points = []; // world positions of hatches and tags that ride on the rigs
		this.P = palette(T);
		this._v = new THREE.Vector3(); this._q = new THREE.Quaternion();
		this.buildCrane(); this.buildStands(); this.buildTurretStand(); this.buildConsole(); this.buildPanel();
	}

	// ------------------------------------------------------------ tank rigs: everything of the Maus hangs on rig, the turret on turretRig
	assemble() {
		const { scene, sys, maus, interior } = this;
		const rig = this.rig = new THREE.Group(); rig.name = 'mausRig'; scene.add(rig);
		const tr = this.turretRig = new THREE.Group(); tr.name = 'turretRig'; rig.add(tr);
		const MAUS = ['hull', 'turret', 'gun', 'tracks', 'suspension', 'engine', 'interior'];
		for (const c of sys.comps) {
			if (!MAUS.includes(c.group)) continue;
			for (const m of [...c.meshes]) {
				if (m.parent !== scene) continue;
				if (c.id === 'turret' || c.id === 'gun') { tr.attach(m); continue; }
				if (c.id === 'intFight' || c.id === 'intFightEq') { const t = splitMesh(m, inTurret); if (t) { c.meshes.push(t); tr.add(t); } }
				rig.attach(m);
			}
		}
		// hatches and covers on pivots
		for (const it of maus.inter) { (it.pos.y > D.DECK + 0.3 ? tr : rig).attach(it.pivot); this.points.push({ v: it.pos, v0: it.pos.clone(), o: it.pos.y > D.DECK + 0.3 ? tr : rig }); }
		rig.attach(maus.group);
		// interior: stencils and lights inside the turret ride with it
		const box = new THREE.Box3(), c = new THREE.Vector3();
		const decals = []; interior.group.traverse((o) => { if (o.isMesh) decals.push(o); });
		for (const o of decals) { box.setFromObject(o); box.getCenter(c); if (inTurret(c.x, c.y, c.z)) tr.attach(o); }
		rig.attach(interior.group);
		for (const l of interior.lights) (inTurret(l.position.x, l.position.y, l.position.z) ? tr : rig).attach(l);
		// permanent lifting eyes: welded on the hull sides and the turret cheeks
		const eye = (parent, p, s) => {
			const g = new THREE.Group(); g.position.copy(p); parent.add(g);
			const pl = new THREE.Mesh(boxMM(-0.04 * s, -0.07, -0.06, 0.0, 0.07, 0.06).translate(-0.0, 0, 0), this.P.dark); g.add(pl);
			const ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.014, 8, 16), this.P.steel); ring.rotation.y = Math.PI / 2; ring.position.set(0.0, 0.07, 0); g.add(ring);
			for (const m of [pl, ring]) { m.castShadow = true; m.receiveShadow = true; }
		};
		for (const p of HULL_LUGS) eye(rig, p, Math.sign(p.x));
		for (const p of TURRET_LUGS) eye(tr, p, Math.sign(p.x));
		// track layout and the link where the track is split (front-most link at the sprocket)
		const ti = this.T = maus.trackInfo;
		const onPose = []; for (let i = 0; i < ti.nLinks; i++) onPose.push(ti.at(i * ti.pitch + ti.pitch / 2));
		let iSplit = 0; for (let i = 1; i < ti.nLinks; i++) if (onPose[i].z > onPose[iSplit].z) iSplit = i;
		this.iSplit = iSplit; this.onPose = onPose;
		const Lh = (ti.total - 2 * Math.PI * R_OFF) / 4;
		this.offAt = (s) => { // stadium loop on the floor, starts rear bottom heading forward like the belt
			s = ((s % ti.total) + ti.total) % ti.total; const run = 2 * Lh, arc = Math.PI * R_OFF;
			if (s < run) return { z: -Lh + s, y: YC - R_OFF, tz: 1, ty: 0 };
			s -= run; if (s < arc) { const a = -Math.PI / 2 + s / R_OFF; return { z: Lh + Math.cos(a) * R_OFF, y: YC + Math.sin(a) * R_OFF, tz: -Math.sin(a), ty: Math.cos(a) }; }
			s -= arc; if (s < run) return { z: Lh - s, y: YC + R_OFF, tz: -1, ty: 0 };
			s -= run; const a = Math.PI / 2 + s / R_OFF; return { z: -Lh + Math.cos(a) * R_OFF, y: YC + Math.sin(a) * R_OFF, tz: -Math.sin(a), ty: Math.cos(a) };
		};
		this.tracks = {};
		for (const k of ['L', 'R']) {
			const sd = ti.sides[k]; const mesh = sd.comp.staticMesh; mesh.userData.trackSide = k;
			const dist = new Float32Array(ti.nLinks); for (let i = 0; i < ti.nLinks; i++) dist[i] = (((i - iSplit) % ti.nLinks) + ti.nLinks) % ti.nLinks / ti.nLinks;
			this.tracks[k] = { ...sd, mesh, dist, t: 0 };
		}
		this.updatePoints();
		this.ladder = this.garage.turretLadder;
	}
	// inspection tags hang on the tank and ride with it
	attachTags(tags) {
		for (const tg of tags) { const o = tg.pos.y > D.DECK + 0.3 ? this.turretRig : this.rig; o.attach(tg.obj); this.points.push({ v: tg.pos, v0: tg.pos.clone(), o }); }
	}
	updatePoints() {
		this.rig.updateMatrixWorld(true); if (this.turretRig.parent === this.scene) this.turretRig.updateMatrixWorld(true);
		for (const p of this.points) p.v.copy(p.v0).applyMatrix4(p.o.matrixWorld);
	}

	// ------------------------------------------------------------ crane model
	buildCrane() {
		const P = this.P; const ghostCols = [];
		const stat = new THREE.Group(); this.scene.add(stat);
		const ks = new Kit(stat, ghostCols); ks.at(0, 0, 0);
		for (const s of [1, -1]) ks.box(P.steel, s * 13.2 - 0.04, 8.475, -20, s * 13.2 + 0.04, 8.53, 20); // rails
		for (const s of [1, -1]) for (const z of [-19.7, 19.7]) ks.box(P.red, s * 13.2 - 0.18, 8.47, z - 0.15, s * 13.2 + 0.18, 8.9, z + 0.15); // end stops
		ks.flush();
		// bridge: two box girders, end carriages with wheels, walkway, sign
		const br = this.bridge = new THREE.Group(); this.scene.add(br);
		const kb = new Kit(br, ghostCols); kb.at(0, 0, 0);
		for (const z of [-0.85, 0.85]) {
			kb.box(P.yellow, -13.0, 8.55, z - 0.27, 13.0, 9.15, z + 0.27);
			kb.box(P.yellow, -13.0, 8.52, z - 0.34, 13.0, 8.56, z + 0.34); kb.box(P.yellow, -13.0, 9.14, z - 0.34, 13.0, 9.18, z + 0.34);
			for (let x = -12; x <= 12; x += 1.5) kb.box(P.yellow, x - 0.03, 8.56, z + Math.sign(z) * 0.27, x + 0.03, 9.14, z + Math.sign(z) * 0.29);
		}
		for (const s of [1, -1]) {
			kb.box(P.yellow, s * 13.2 - 0.3, 8.56, -2.2, s * 13.2 + 0.3, 9.25, 2.2);
			for (const z of [-1.7, 1.7]) kb.cyl(P.dark, 0.26, 0.2, s * 13.2, 8.79, z, 'x', 18);
			kb.box(P.dark, s * 13.2 - 0.32, 8.6, -2.35, s * 13.2 + 0.32, 8.85, -2.2); kb.box(P.dark, s * 13.2 - 0.32, 8.6, 2.2, s * 13.2 + 0.32, 8.85, 2.35);
			// travel drive: motor with cooling fins, brake, gearbox down to the wheel shaft
			kb.rbox(P.dark, s * 12.55 - 0.22, 9.18, -0.42, s * 12.55 + 0.22, 9.62, 0.1, 0.03);
			kb.cyl(P.grey, 0.16, 0.5, s * 12.55, 9.42, 0.38, 'z', 18); for (let i = 0; i < 8; i++) kb.cyl(P.grey, 0.18, 0.012, s * 12.55, 9.42, 0.18 + i * 0.055, 'z', 18);
			kb.cyl(P.red, 0.13, 0.06, s * 12.55, 9.42, 0.66, 'z', 16);
			// rubber buffers at both ends of the carriage
			for (const z of [-2.35, 2.35]) { kb.cyl(P.dark, 0.06, 0.12, s * 13.2, 8.79, z + Math.sign(z) * 0.06, 'z', 10); kb.cyl(P.rubber, 0.13, 0.16, s * 13.2, 8.79, z + Math.sign(z) * 0.2, 'z', 16); }
			// bolted end connection plates where girders meet the carriage
			for (const z of [-0.85, 0.85]) { kb.box(P.yellow, s * 12.98 - 0.02, 8.52, z - 0.36, s * 12.98 + 0.02, 9.2, z + 0.36); for (const by of [8.62, 8.85, 9.08]) for (const bz of [-0.28, 0, 0.28]) kb.cyl(P.dark, 0.018, 0.03, s * 12.95, by, z + bz, 'x', 6); }
		}
		// walkway handrail (posts, top and knee rails, toe board)
		for (let x = -12.5; x <= 12.51; x += 1.25) kb.box(P.yellow, x - 0.02, 9.21, -1.24, x + 0.02, 10.25, -1.2);
		kb.box(P.yellow, -12.6, 10.21, -1.245, 12.6, 10.25, -1.195); kb.box(P.yellow, -12.6, 9.72, -1.235, 12.6, 9.75, -1.205); kb.box(P.yellow, -12.6, 9.21, -1.245, 12.6, 9.33, -1.235);
		// control cabinet, flashing beacon and horn on the bridge
		kb.rbox(P.grey, -0.5, 9.21, -1.1, 0.5, 9.95, -0.75, 0.02); kb.box(P.dark, -0.48, 9.94, -1.12, 0.48, 9.97, -0.73);
		kb.cyl(P.dark, 0.05, 0.05, 0, 8.49, 1.13, 'y', 10); kb.cyl(P.orange, 0.07, 0.12, 0, 8.4, 1.13, 'y', 14);
		kb.cyl(P.grey, 0.07, 0.12, 2.0, 8.48, 1.15, 'z', 14);
		// festoon cable for the trolley: C rail under the walkway, cable loops bunched at the end
		kb.box(P.steel, -12.6, 8.46, -1.17, 12.6, 8.52, -1.11);
		for (let i = 0; i < 7; i++) {
			const x0 = 10.0 + i * 0.36, x1 = x0 + 0.36; const pts = []; for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push([x0 + (x1 - x0) * t, 8.44 - Math.sin(t * Math.PI) * (0.55 + (i % 2) * 0.1), -1.14]); }
			kb.tube(P.dark, pts, 0.018, 6, 14); kb.box(P.dark, x0 - 0.05, 8.38, -1.19, x0 + 0.05, 8.46, -1.09);
		}
		kb.box(P.grey, -12.6, 9.18, -1.25, 12.6, 9.21, -1.12); // walkway
		for (let x = -12.5; x <= 12.5; x += 2.5) kb.box(P.yellow, x - 0.02, 9.21, -1.2, x + 0.02, 9.25, -1.15);
		kb.box(P.hazard, -13.0, 8.56, -1.125, 13.0, 8.62, -1.12); kb.box(P.hazard, -13.0, 8.56, 1.12, 13.0, 8.62, 1.125);
		for (const [z, ry] of [[-1.126, Math.PI], [1.126, 0]]) { kb.plane(P.sign(['MAX. 250 t'], { bg: '#e8a714', fg: '#1a1a1a', w: 512, h: 128 }), 2.2, 0.55, -4.0, 8.85, z, ry); kb.plane(P.sign(['MAX. 250 t'], { bg: '#e8a714', fg: '#1a1a1a', w: 512, h: 128 }), 2.2, 0.55, 4.0, 8.85, z, ry); kb.plane(P.sign(['BRÜCKENKRAN 2 | 250 t'], { bg: '#22282b', fg: '#e8a714', w: 512, h: 96 }), 2.6, 0.48, 0, 8.85, z, ry); }
		kb.flush();
		// under-running trolley with hoist drum between the girders
		const tr = this.trolley = new THREE.Group(); br.add(tr);
		const kt = new Kit(tr, ghostCols); kt.at(0, 0, 0);
		kt.box(P.yellow, -1.15, 7.95, -0.55, 1.15, 8.5, 0.55);
		for (const s of [1, -1]) for (const z of [-0.6, 0.6]) kt.cyl(P.dark, 0.11, 0.08, s * 0.9, 8.5, z, 'z', 12);
		kt.cyl(P.steel, 0.32, 1.6, 0, 8.22, 0, 'x', 24); for (const s of [1, -1]) kt.cyl(P.dark, 0.38, 0.05, s * 0.82, 8.22, 0, 'x', 24);
		for (let i = 0; i < 26; i++) kt.torus(P.steel, 0.322, 0.012, -0.72 + i * 0.0576, 8.22, 0, 0, Math.PI / 2, 0, Math.PI * 2, 18); // rope wraps on the drum
		kt.cyl(P.grey, 0.2, 0.5, 1.45, 8.22, 0, 'x', 18); kt.cyl(P.red, 0.15, 0.06, 1.75, 8.22, 0, 'x', 16); // hoist motor and brake
		kt.box(P.dark, 1.15, 8.0, -0.4, 1.75, 8.45, 0.4); kt.box(P.dark, -1.6, 8.05, -0.3, -1.15, 8.42, 0.3);
		kt.flush();
		// hoist ropes (four falls) and hook block
		const ropeMat = new THREE.MeshStandardMaterial({ color: 0x8a8d8f, roughness: 0.35, metalness: 0.85 });
		this.ropes = [[-0.16, -0.1], [0.16, -0.1], [-0.16, 0.1], [0.16, 0.1]].map(([x, z]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 6).translate(0, -0.5, 0), ropeMat); m.userData.off = [x, z]; m.castShadow = true; this.scene.add(m); return m; });
		const hk = this.hook = new THREE.Group(); this.scene.add(hk);
		const kh = new Kit(hk, ghostCols); kh.at(0, 0, 0);
		kh.rbox(P.yellow, -0.42, 0.55, -0.24, 0.42, 1.05, 0.24, 0.03);
		for (const x of [-0.16, 0.16]) kh.cyl(P.dark, 0.2, 0.06, x, 0.86, 0, 'x', 20);
		kh.add(P.hazard, boxMM(-0.43, 0.6, 0.241, 0.43, 0.7, 0.243)); kh.add(P.hazard, boxMM(-0.43, 0.6, -0.243, 0.43, 0.7, -0.241));
		kh.cyl(P.dark, 0.06, 0.22, 0, 0.45, 0, 'y', 12);
		{ // forged single hook: shank, bowl, tip, spring safety latch
			const pts = [[0, 0.4, 0], [0, 0.3, 0]]; for (let i = 0; i <= 14; i++) { const a = Math.PI + i / 14 * Math.PI * 1.2; pts.push([0.15 + Math.cos(a) * 0.15, 0.17 + Math.sin(a) * 0.15, 0]); }
			kh.tube(P.dark, pts, 0.045, 10, 30);
			kh.add(P.steel, boxMM(-0.008, 0.0, -0.012, 0.008, 0.2, 0.012).rotateZ(-0.5).translate(0.06, 0.16, 0));
			kh.add(P.hazard, boxMM(-0.05, 0.28, -0.051, 0.05, 0.33, 0.051));
		}
		kh.box(P.dark, -0.05, 0.3, -0.05, 0.05, 0.36, 0.05);
		kh.flush();
		this.hook.traverse((m) => { if (m.isMesh) m.castShadow = true; });
		// lifting beam (H frame), its geometry set per job
		const bm = this.beam = new THREE.Group(); bm.visible = false; this.scene.add(bm);
		const beamMat = new THREE.MeshStandardMaterial({ color: 0xd9a21a, roughness: 0.5, metalness: 0.3 });
		this.beamMain = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 1), beamMat); this.beamA = new THREE.Mesh(new THREE.BoxGeometry(1, 0.26, 0.2), beamMat); this.beamB = this.beamA.clone();
		this.beamLug = new THREE.Mesh(boxMM(-0.03, 0, -0.12, 0.03, 0.36, 0.12), this.P.dark);
		for (const m of [this.beamMain, this.beamA, this.beamB, this.beamLug]) { m.castShadow = true; bm.add(m); }
		this.beamSign = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.2), P.sign(['TRAVERSE 250 t'], { bg: '#e8a714', fg: '#1a1a1a', w: 256, h: 56 })); bm.add(this.beamSign);
		// slings (round slings in red, track clamp sling in yellow)
		this.slingMat = new THREE.MeshStandardMaterial({ color: 0x8a1a12, roughness: 0.8 });
		this.slingMatY = new THREE.MeshStandardMaterial({ color: 0xd9a21a, roughness: 0.8 });
		this.markMat = new THREE.MeshBasicMaterial({ color: 0xffa020, transparent: true, opacity: 0.9, depthTest: false });
		this.place();
	}
	buildStands() {
		// four heavy support stands that are wheeled in under the skirts once the hull is up
		const P = this.P; this.stands = [];
		for (const [s, z] of [[1, 2.8], [-1, 2.8], [1, -2.8], [-1, -2.8]]) {
			const g = new THREE.Group(); g.position.set(s * 3.3, -60, z); this.scene.add(g);
			const k = new Kit(g, []); k.at(0, 0, 0);
			k.box(P.red, -0.3, 0, -0.3, 0.3, 0.05, 0.3); k.box(P.red, -0.11, 0.05, -0.11, 0.11, 1.28, 0.11);
			for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) k.add(P.red, boxMM(-0.012, 0, -0.012, 0.012, 0.5, 0.012).rotateX(b * 0.55).rotateZ(-a * 0.55).translate(a * 0.2, 0.05, b * 0.2));
			k.box(P.dark, -0.19 * s - 0.13, 1.28, -0.22, -0.19 * s + 0.13, 1.32, 0.22); k.box(P.rubber, -0.19 * s - 0.12, 1.32, -0.2, -0.19 * s + 0.12, 1.42, 0.2);
			k.add(P.hazard, boxMM(-0.112, 0.6, 0.11, 0.112, 0.9, 0.112));
			for (const [a, b] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) k.cyl(P.rubber, 0.04, 0.03, a, 0.04, b, 'x', 10);
			k.flush();
			const col = new THREE.Mesh(boxMM(-0.3, 0, -0.3, 0.3, 1.32, 0.3), new THREE.MeshBasicMaterial({ visible: false })); col.userData.surface = 'metal'; g.add(col); this.colliders.push(col);
			this.stands.push({ g, s, z });
		}
	}
	buildTurretStand() {
		// welded frame that takes the turret by its ring skirt
		const P = this.P; const k = new Kit(this.scene, this.colliders);
		const x0 = TSTAND.x - 1.42, x1 = TSTAND.x + 1.42, z0 = TSTAND.z + (D.T_REAR_B + 0.08 - RING.z) + 0.06, z1 = TSTAND.z + (0.6 - RING.z) - 0.06, top = TSTAND.top;
		k.at(0, 0, 0);
		for (const x of [x0, x1]) for (const z of [z0, (z0 + z1) / 2, z1]) { k.box(P.olive, x - 0.1, 0, z - 0.1, x + 0.1, top - 0.08, z + 0.1); k.box(P.olive, x - 0.2, 0, z - 0.2, x + 0.2, 0.03, z + 0.2); }
		for (const z of [z0, z1]) k.box(P.olive, x0 - 0.1, top - 0.2, z - 0.1, x1 + 0.1, top - 0.02, z + 0.1);
		for (const x of [x0, x1]) k.box(P.olive, x - 0.1, top - 0.2, z0 - 0.1, x + 0.1, top - 0.02, z1 + 0.1);
		for (const x of [x0, x1]) k.box(P.olive, x - 0.08, 0.3, z0, x + 0.08, 0.42, z1);
		for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) k.box(P.rubber, x - 0.14, top - 0.02, z - 0.14, x + 0.14, top, z + 0.14);
		k.plane(P.sign(['TURMBOCK', 'MAX. 60 t'], { bg: '#e8a714', fg: '#1a1a1a', w: 256, h: 128 }), 0.6, 0.3, x1 + 0.105, 0.65, (z0 + z1) / 2, Math.PI / 2);
		// floor marking
		k.add(P.yellow, boxMM(x0 - 0.5, 0.003, z0 - 0.5, x1 + 0.5, 0.005, z0 - 0.42)); k.add(P.yellow, boxMM(x0 - 0.5, 0.003, z1 + 0.42, x1 + 0.5, 0.005, z1 + 0.5));
		k.add(P.yellow, boxMM(x0 - 0.5, 0.003, z0 - 0.5, x0 - 0.42, 0.005, z1 + 0.5)); k.add(P.yellow, boxMM(x1 + 0.42, 0.003, z0 - 0.5, x1 + 0.5, 0.005, z1 + 0.5));
		for (const x of [x0, x1]) for (const z of [z0, (z0 + z1) / 2, z1]) k.col(x - 0.11, 0, z - 0.11, x + 0.11, top, z + 0.11);
		k.col(x0 - 0.1, top - 0.2, z0 - 0.1, x1 + 0.1, top, z1 + 0.1);
		k.flush();
		this.standBox = [x0 - 0.5, z0 - 0.5, x1 + 0.5, z1 + 0.5];
	}
	buildConsole() {
		const P = this.P; const g = this.console = new THREE.Group(); g.position.set(CONSOLE.x, 0, CONSOLE.z); g.rotation.y = CONSOLE.rotY; this.scene.add(g);
		const k = new Kit(g, this.colliders); k.at(0, 0, 0);
		k.rbox(P.greyLight, -0.35, 0, -0.25, 0.35, 0.95, 0.25, 0.02);
		k.add(P.greyLight, boxMM(-0.4, 0, 0, 0.4, 0.06, 0.62).rotateX(-0.45).translate(0, 0.95, -0.18));
		k.add(P.dark, boxMM(-0.36, 0.06, 0.05, 0.36, 0.065, 0.55).rotateX(-0.45).translate(0, 0.95, -0.18));
		k.box(P.greyLight, -0.06, 0.95, -0.28, 0.06, 1.75, -0.2); k.rbox(P.dark, -0.36, 1.35, -0.25, 0.36, 1.78, -0.17, 0.01);
		k.plane(P.sign(['KRANSTEUERUNG', 'BRÜCKENKRAN 2'], { bg: '#22282b', fg: '#e8a714', w: 512, h: 192 }), 0.62, 0.24, 0, 1.6, -0.165, 0);
		k.col(-0.4, 0, -0.3, 0.4, 1.2, 0.4);
		k.flush();
		// buttons and the emergency stop on the desk
		const dm = new THREE.Matrix4().makeRotationX(-0.45).setPosition(0, 0.95, -0.18);
		const btn = (x, z, color, r = 0.03, h = 0.025) => { const m = new THREE.Mesh(cyl(r, r, h, 16), new THREE.MeshStandardMaterial({ color, roughness: 0.4, emissive: color, emissiveIntensity: 0.25 })); m.position.set(x, 0.075, z).applyMatrix4(dm); m.quaternion.setFromRotationMatrix(dm); g.add(m); return m; };
		for (let i = 0; i < 4; i++) { btn(-0.25 + i * 0.12, 0.2, 0x2a8a3a); btn(-0.25 + i * 0.12, 0.33, 0x2457a8); }
		const estop = btn(0.25, 0.42, 0xc8101a, 0.05, 0.05); void estop;
		this.lamp = btn(-0.25, 0.45, 0xffa020, 0.025, 0.02);
		// screen showing the crane status (redrawn when it changes)
		this.scrC = document.createElement('canvas'); this.scrC.width = 512; this.scrC.height = 288;
		this.scrT = new THREE.CanvasTexture(this.scrC); this.scrT.colorSpace = THREE.SRGBColorSpace;
		const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.36), new THREE.MeshStandardMaterial({ map: this.scrT, emissive: 0xffffff, emissiveMap: this.scrT, emissiveIntensity: 0.7, roughness: 0.2 }));
		scr.position.set(0, 1.39 + 0.18 - 0.02, -0.165 + 0.002); scr.scale.set(1, 0.6, 1); scr.position.y = 1.47; g.add(scr);
		g.traverse((m) => { if (m.isMesh) { m.userData.crane = { kind: 'console' }; this.interactives.push(m); } });
		this.drawScreen();
	}
	drawScreen() {
		const x = this.scrC.getContext('2d'); const W = 512, H = 288; const st = this.state;
		x.fillStyle = '#0e1a14'; x.fillRect(0, 0, W, H); x.fillStyle = '#5cff8a'; x.font = '600 30px "Barlow Condensed", Arial Narrow, sans-serif';
		x.fillText('KRAN 2 | 250 t', 20, 40);
		x.font = '26px "Barlow Condensed", Arial Narrow, sans-serif';
		const rows = [['WANNE', st.lifted ? 'AUF BÖCKEN' : 'AM BODEN'], ['TURM', st.turretOff ? 'AUF TURMBOCK' : 'MONTIERT'], ['KETTE LINKS', st.tracks.L ? 'ABGELEGT' : 'MONTIERT'], ['KETTE RECHTS', st.tracks.R ? 'ABGELEGT' : 'MONTIERT'], ['AUFTRAG', this.job ? this.job.de : 'KEINER']];
		rows.forEach(([a, b], i) => { x.fillStyle = '#5cff8a'; x.fillText(a, 20, 85 + i * 42); x.fillStyle = b === 'KEINER' || b === 'MONTIERT' || b === 'AM BODEN' ? '#5cff8a' : '#ffc040'; x.fillText(b, 250, 85 + i * 42); });
		this.scrT.needsUpdate = true;
	}

	// ------------------------------------------------------------ control panel overlay
	buildPanel() {
		const el = this.panel = document.createElement('div'); el.id = 'cranePanel'; el.className = 'cpanel'; el.hidden = true;
		el.innerHTML = `<div class="cp-head"><b>KRANSTEUERUNG</b><span>Bridge crane 2 | 250 t</span></div>
			<div class="cp-state"></div><div class="cp-jobs"></div><div class="cp-msg"></div>
			<div class="cp-foot"><button class="cp-start">Start lift</button><button class="cp-cancel">Cancel job</button><button class="cp-close">Close <kbd>E</kbd></button></div>`;
		document.body.appendChild(el);
		this.$ = (s) => el.querySelector(s);
		this.$('.cp-close').addEventListener('click', () => this.closePanel());
		this.$('.cp-start').addEventListener('click', () => { this.start(); this.renderPanel(); });
		this.$('.cp-cancel').addEventListener('click', () => { this.cancel(); this.renderPanel(); });
		el.addEventListener('keydown', (e) => { if (e.code === 'KeyE' || e.code === 'Escape') { e.preventDefault(); this.closePanel(); } });
	}
	openPanel() { this.panel.hidden = false; this.renderPanel(); this.onPanel && this.onPanel(true); }
	closePanel() { if (this.panel.hidden) return; this.panel.hidden = true; this.onPanel && this.onPanel(false); }
	jobsList() {
		const s = this.state; const busy = !!this.job;
		return [
			{ id: s.lifted ? 'lower' : 'lift', label: s.lifted ? 'Lower the hull to the floor' : 'Lift the hull onto stands', ok: !busy && (!s.lifted || (!s.tracks.L && !s.tracks.R)), why: s.lifted && (s.tracks.L || s.tracks.R) ? 'Refit both tracks first' : '' },
			{ id: s.turretOff ? 'turretOn' : 'turretOff', label: s.turretOff ? 'Refit the turret' : 'Lift the turret off onto its stand', ok: !busy, why: '' },
			{ id: s.tracks.L ? 'trackOnL' : 'trackOffL', label: s.tracks.L ? 'Refit the left track' : 'Pull off the left track', ok: !busy && s.lifted, why: s.lifted ? '' : 'Hull must stand on its stands' },
			{ id: s.tracks.R ? 'trackOnR' : 'trackOffR', label: s.tracks.R ? 'Refit the right track' : 'Pull off the right track', ok: !busy && s.lifted, why: s.lifted ? '' : 'Hull must stand on its stands' },
		];
	}
	renderPanel() {
		if (this.panel.hidden) return;
		const s = this.state;
		this.$('.cp-state').innerHTML = [['Hull', s.lifted ? 'On stands (+0.9 m)' : 'On the floor'], ['Turret', s.turretOff ? 'On the turret stand' : 'Fitted'], ['Left track', s.tracks.L ? 'Laid on the floor' : 'Fitted'], ['Right track', s.tracks.R ? 'Laid on the floor' : 'Fitted']].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('');
		const jobs = this.$('.cp-jobs'); jobs.innerHTML = '';
		for (const j of this.jobsList()) {
			const b = document.createElement('button'); b.className = 'cp-job' + (this.job && this.job.id === j.id ? ' on' : ''); b.disabled = !j.ok;
			b.innerHTML = `${j.label}${j.why ? `<small>${j.why}</small>` : ''}`; b.addEventListener('click', () => { this.begin(j.id); this.renderPanel(); }); jobs.appendChild(b);
		}
		const job = this.job; const msg = this.$('.cp-msg');
		const startB = this.$('.cp-start'), cancelB = this.$('.cp-cancel');
		cancelB.hidden = !job || job.phase === 'run'; startB.hidden = !job || job.phase === 'run';
		if (!job) { msg.innerHTML = 'Choose a job. The crane drives over the load and lowers the rigging, then hook every sling onto its marked lifting eye.'; return; }
		const n = this.markers.filter((m) => m.done).length, N = this.markers.length;
		const check = this.safety();
		const lines = [`<b>${job.label}</b>`];
		if (job.phase === 'position') lines.push('Crane travelling into position...');
		else if (job.phase === 'run') lines.push('Lift in progress. Keep clear of the load.');
		else {
			lines.push(`<span class="${n === N ? 'ok' : 'no'}">${job.rigText}: ${n} of ${N}</span>`);
			for (const c of check) lines.push(`<span class="${c.ok ? 'ok' : 'no'}">${c.text}</span>`);
		}
		msg.innerHTML = lines.join('<br>');
		startB.disabled = job.phase !== 'rig' || n < N || check.some((c) => !c.ok);
	}

	// ------------------------------------------------------------ jobs
	hullEye(lift = this.rig.position.y) { return new THREE.Vector3(0, lift + D.DECK + 2.3 + 0.36, (3.4 - 3.7) / 2); }
	turretEye(base) { return new THREE.Vector3(base.x, base.y + this.maus.roofY + 1.0 + 0.36, base.z - 1.3); }
	begin(id) {
		if (this.job) return;
		const s = this.state; const rigY = this.rig.position.y;
		const J = { id, phase: 'position' };
		if (id === 'lift' || id === 'lower') {
			Object.assign(J, { label: id === 'lift' ? 'Lift the hull onto stands' : 'Lower the hull to the floor', de: id === 'lift' ? 'WANNE HEBEN' : 'WANNE ABSETZEN', rigText: 'Slings on the hull lifting eyes', beam: { hx: D.HW + 0.05, zA: 3.4, zB: -3.7, cz: -0.15 }, zone: 'hull' });
			J.eye = this.hullEye(rigY);
			J.lugs = HULL_LUGS.map((p) => ({ obj: this.rig, p, label: 'hull lifting eye' }));
		} else if (id === 'turretOff' || id === 'turretOn') {
			const base = s.turretOff ? TOFF.clone() : new THREE.Vector3(0, rigY, 0);
			Object.assign(J, { label: id === 'turretOff' ? 'Lift the turret off' : 'Refit the turret', de: id === 'turretOff' ? 'TURM ABHEBEN' : 'TURM AUFSETZEN', rigText: 'Slings on the turret lifting eyes', beam: { hx: 1.53, zA: 0.0, zB: -2.6, cz: -1.3 }, zone: id === 'turretOff' ? 'turret' : 'turretBack' });
			J.eye = this.turretEye(base);
			J.lugs = TURRET_LUGS.map((p) => ({ obj: this.turretRig, p, label: 'turret lifting eye' }));
		} else {
			const k = id.slice(-1); const off = id.startsWith('trackOff'); const tk = this.tracks[k];
			Object.assign(J, { label: `${off ? 'Pull off' : 'Refit'} the ${k === 'L' ? 'left' : 'right'} track`, de: `KETTE ${k === 'L' ? 'LINKS' : 'RECHTS'} ${off ? 'AB' : 'AUF'}`, rigText: off ? 'Track split and clamp hooked' : 'Track clamp hooked', side: k, zone: 'track' + k });
			const lead = this.linkPose(tk, this.iSplit, off ? 0 : 1);
			J.eye = lead.p.clone().add(new THREE.Vector3(0, 1.5, 0));
			J.lugs = off ? [{ track: k, kind: 'pin', label: 'master link pin' }, { track: k, kind: 'clamp', label: 'track clamp' }] : [{ track: k, kind: 'clamp', label: 'track clamp' }];
		}
		this.job = J; this.makeMarkers(J); this.setBeam(J.beam);
		this.audio.oneShot('horn', new THREE.Vector3(this.tx, 7, this.bz), 'metal', 0.6);
		this.seq = [this.stepMove(J.eye.x, J.eye.z), this.stepHoist(J.eye.y, SPEED.hoist), { call: () => { J.phase = 'rig'; for (const m of this.markers) m.mesh.visible = true; this.ui.toast(`${J.rigText.split(' on ')[0]}: hook ${this.markers.length === 1 ? 'it' : 'each one'} on with E at the marked points`, 'info', 5000); this.renderPanel(); } }];
		this.drawScreen();
	}
	cancel() {
		if (!this.job || this.job.phase === 'run') return;
		this.clearMarkers(); this.job = null; this.beam.visible = false;
		this.seq = [this.stepHoist(HOOK_IDLE, SPEED.hoist), this.stepMove(HOME.x, HOME.z)];
		this.drawScreen();
	}
	start() {
		const J = this.job; if (!J || J.phase !== 'rig') return;
		if (this.markers.some((m) => !m.done) || this.safety().some((c) => !c.ok)) return;
		J.phase = 'run'; this.closePanel();
		this.audio.oneShot('horn', new THREE.Vector3(this.tx, 7, this.bz), 'metal', 0.8);
		const S = this.state; const id = J.id; const seq = [{ wait: 0.8 }];
		const take = (obj) => ({ call: () => { this.carry = { obj, off: obj.position.clone().sub(this.hookPos()) }; this.audio.oneShot('chain', this.hookPos(), 'metal', 0.8); } });
		const drop = () => ({ call: () => { this.carry = null; } });
		if (id === 'lift') {
			seq.push(take(this.rig), this.stepHoist(J.eye.y + LIFT + 0.05, SPEED.slow), this.stepStands(true), this.stepHoist(J.eye.y + LIFT, 0.04), drop(),
				{ call: () => { this.rig.position.y = LIFT; S.lifted = true; this.ui.toast('Hull on its stands. The running gear and the belly are free.', 'stage', 5200); } });
		} else if (id === 'lower') {
			seq.push(take(this.rig), this.stepHoist(J.eye.y + 0.05, 0.04), this.stepStands(false), this.stepHoist(J.eye.y - LIFT, SPEED.slow), drop(),
				{ call: () => { this.rig.position.y = 0; S.lifted = false; this.ui.toast('Hull back on the floor', 'info'); } });
		} else if (id === 'turretOff') {
			const to = this.turretEye(TOFF);
			seq.push({ call: () => { this.scene.attach(this.turretRig); } }, take(this.turretRig), this.stepHoist(J.eye.y + 0.8, SPEED.slow), this.stepMove(to.x, to.z, 0.6), this.stepHoist(to.y, SPEED.slow), drop(),
				{ call: () => { this.turretRig.position.copy(TOFF); S.turretOff = true; this.ui.toast('Turret set down on the stand. The turret ring and the fighting compartment are open.', 'stage', 5200); } });
		} else if (id === 'turretOn') {
			const back = () => this.turretEye(new THREE.Vector3(0, this.rig.position.y, 0));
			seq.push(take(this.turretRig), this.stepHoist(back().y + 0.8, SPEED.slow), this.stepMove(back().x, back().z, 0.6), { hoistTo: () => back().y, speed: SPEED.slow }, drop(),
				{ call: () => { this.rig.attach(this.turretRig); this.turretRig.position.set(0, 0, 0); this.turretRig.quaternion.identity(); S.turretOff = false; this.audio.oneShot('clunk', this.hookPos(), 'metal', 0.9); this.ui.toast('Turret back on its ring', 'info'); } });
		} else {
			const k = J.side; const off = id.startsWith('trackOff'); const tk = this.tracks[k];
			seq.push({ call: () => { this.detachTrack(tk); this.audio.oneShot('chain', this.hookPos(), 'metal', 0.9); } },
				{ track: tk, from: off ? 0 : 1, to: off ? 1 : 0, dur: 16 },
				{ call: () => { if (!off) this.attachTrack(tk); S.tracks[k] = off; this.audio.oneShot('clunk', this.hookPos(), 'metal', 1); this.ui.toast(off ? `${k === 'L' ? 'Left' : 'Right'} track laid on the floor. Road wheels and sprocket are free.` : `${k === 'L' ? 'Left' : 'Right'} track refitted, master pin driven home`, off ? 'stage' : 'info', 5000); } });
		}
		seq.push({ call: () => { this.clearMarkers(); this.audio.oneShot('chain', this.hookPos(), 'metal', 0.6); this.job = null; this.drawScreen(); this.onDone && this.onDone(id); } },
			this.stepHoist(HOOK_IDLE, SPEED.hoist), { call: () => { this.beam.visible = false; } }, this.stepMove(HOME.x, HOME.z));
		this.seq = seq; this.drawScreen();
	}
	stepMove(x, z, spd = 1) { return { move: [x, z], spd }; }
	stepHoist(y, speed) { return { hoist: y, speed }; }
	stepStands(inward) { return { stands: inward, t: 0, dur: 3.2 }; }
	hookPos(out = new THREE.Vector3()) { return out.set(this.tx, this.hy, this.bz); }

	// safety checks before a lift: nobody on or under the load, access equipment out of the way
	safety() {
		const J = this.job; if (!J) return [];
		const p = this.player.pos; const out = [];
		const ry = this.rig.position.y;
		const onTank = this.isOnRig() || (Math.abs(p.x) < 2.05 && Math.abs(p.z) < 4.75 && p.y > 0.35 + (J.zone === 'hull' ? 0 : ry));
		const zones = {
			hull: [-2.3, -5.1, 2.3, 5.1], turret: [-2.0, -4.3, 2.0, 6.4], turretBack: [-2.0, -4.3, 2.0, 6.4], trackL: [3.2, -5.0, 5.0, 5.0], trackR: [-5.0, -5.0, -3.2, 5.0],
		};
		const z = zones[J.zone] || zones.hull;
		if (J.zone === 'hull') out.push({ ok: !onTank && !(Math.abs(p.x) < 2.05 && Math.abs(p.z) < 4.75), text: 'Nobody on, in or under the tank' });
		else if (J.zone.startsWith('turret')) out.push({ ok: !onTank, text: 'Nobody on or in the tank' });
		else out.push({ ok: !(p.x > z[0] && p.x < z[2] && p.z > z[1] && p.z < z[3]) && !onTank, text: 'Track laying area clear of people' });
		const blocked = [];
		const zl = [z]; if (J.zone.startsWith('turret')) zl.push(this.standBox.map((v, i) => v + (i < 2 ? -0.3 : 0.3)).map((v, i) => i === 3 ? v + 5.5 : v));
		for (const it of this.garage.movables) {
			const pts = footprint(it);
			if (pts.some(([x, zz]) => zl.some((r) => x > r[0] && x < r[2] && zz > r[1] && zz < r[3]))) blocked.push(it.label);
		}
		out.push({ ok: !blocked.length, text: blocked.length ? `Push the ${blocked.join(' and the ')} clear of the lift` : 'Access equipment clear of the lift' });
		return out;
	}
	isOnRig() {
		let o = this.player.groundObj; if (!o) return false; o = o.userData.src || o;
		while (o) { if (o === this.rig || o === this.turretRig) return true; o = o.parent; }
		return false;
	}

	// ------------------------------------------------------------ sling markers
	makeMarkers(J) {
		this.clearMarkers();
		for (const [i, L] of J.lugs.entries()) {
			const g = new THREE.Group();
			const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 6, 28), this.markMat); ring.renderOrder = 9;
			const ball = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffa020, transparent: true, opacity: 0.35, depthWrite: false }));
			g.add(ring, ball); g.visible = false;
			const mk = { ...L, i, mesh: g, ring, done: false, sling: null };
			if (L.obj) { g.position.copy(L.p).add(new THREE.Vector3(Math.sign(L.p.x) * 0.02, 0.07, 0)); L.obj.add(g); } else this.scene.add(g);
			ball.userData.crane = { kind: 'sling', mk }; ring.userData.crane = { kind: 'sling', mk };
			this.interactives.push(ball, ring);
			const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 6).translate(0, 0.5, 0), J.side ? this.slingMatY : this.slingMat); sl.castShadow = true; this.scene.add(sl); mk.sling = sl;
			this.markers.push(mk);
		}
		this.onMarkers && this.onMarkers();
	}
	clearMarkers() {
		for (const m of this.markers) { m.mesh.parent && m.mesh.parent.remove(m.mesh); this.scene.remove(m.sling); m.sling.geometry.dispose(); this.interactives = this.interactives.filter((o) => o.userData.crane.mk !== m); }
		this.markers = []; this.onMarkers && this.onMarkers();
	}
	hover(c) {
		if (c.kind === 'console' && this.displayed) return 'Crane control desk: the Maus is out on display, no lifts left';
		if (c.kind === 'console') return this.job && this.job.phase === 'rig' && this.markers.every((m) => m.done) ? '<kbd>E</kbd> Crane control: start the lift' : '<kbd>E</kbd> Crane control desk';
		const mk = c.mk; if (!this.job || this.job.phase !== 'rig') return '';
		if (mk.done) return `${mk.kind === 'pin' ? 'Master pin driven out' : 'Sling hooked on'}`;
		return mk.kind === 'pin' ? '<kbd>E</kbd> Drive out the master link pin' : `<kbd>E</kbd> Hook the sling onto the ${mk.label}`;
	}
	act(c) {
		if (c.kind === 'console') { if (!this.displayed) this.openPanel(); return; }
		const mk = c.mk; if (!this.job || this.job.phase !== 'rig' || mk.done) return;
		mk.done = true; mk.ring.material = new THREE.MeshBasicMaterial({ color: 0x6fd36a, transparent: true, opacity: 0.9, depthTest: false });
		const p = mk.mesh.getWorldPosition(new THREE.Vector3());
		this.audio.oneShot(mk.kind === 'pin' ? 'clunk' : 'chain', p, 'metal', 0.8);
		const n = this.markers.filter((m) => m.done).length;
		if (n === this.markers.length) this.ui.toast('Rigging complete. Start the lift at the crane control desk.', 'info', 4500);
		else this.ui.toast(`${n} of ${this.markers.length} hooked`, 'info', 1600);
	}

	// ------------------------------------------------------------ lifting beam and slings
	setBeam(b) {
		if (!b) { this.beam.visible = false; this.beamCfg = null; return; }
		this.beamCfg = b; const L = b.zA - b.zB + 0.4;
		this.beamMain.scale.set(1, 1, L); this.beamMain.position.set(0, -0.16, (b.zA + b.zB) / 2 - b.cz);
		for (const [m, z] of [[this.beamA, b.zA], [this.beamB, b.zB]]) { m.scale.set(b.hx * 2 + 0.2, 1, 1); m.position.set(0, -0.45, z - b.cz); }
		this.beamLug.position.set(0, 0, 0); this.beamSign.position.set(0.125, -0.16, (b.zA + b.zB) / 2 - b.cz); this.beamSign.rotation.y = Math.PI / 2;
		this.beam.visible = true;
	}
	slingTop(mk, out) {
		const b = this.beamCfg; const h = this.hookPos(out);
		if (!b) return h.add(new THREE.Vector3(0, -0.1, 0));
		const lz = (mk.p.z === b.zA || Math.abs(mk.p.z - b.zA) < 0.01) ? b.zA : b.zB;
		return h.add(new THREE.Vector3(Math.sign(mk.p.x) * b.hx, -0.6, lz - b.cz));
	}
	drawSlings() {
		const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
		for (const mk of this.markers) {
			if (mk.kind === 'pin') { mk.sling.visible = false; continue; }
			this.slingTop(mk, a);
			const lug = mk.mesh.getWorldPosition(b);
			if (!mk.done) { const L = Math.max(0.4, a.distanceTo(lug) - 0.25); b.copy(a).add(new THREE.Vector3(0.12, -L, 0.08)); }
			d.subVectors(b, a); const len = d.length();
			mk.sling.position.copy(a); mk.sling.scale.set(1, len, 1); mk.sling.quaternion.setFromUnitVectors(Y, d.normalize()); mk.sling.visible = true;
		}
	}

	// ------------------------------------------------------------ tracks: per link poses, on the running gear (0) or laid on the floor (1)
	linkPose(tk, i, e, out = { p: new THREE.Vector3(), q: new THREE.Quaternion() }) {
		const ti = this.T; const s = i * ti.pitch + ti.pitch / 2;
		const A = this.onPose[i], B = this.offAt(s);
		const ry = this.rig.position.y;
		const pa = new THREE.Vector3(tk.xc, A.y + ry, A.z), pb = new THREE.Vector3(tk.side * OFF_X, B.y, B.z);
		const qa = basis(A), qb = basis(B);
		out.p.lerpVectors(pa, pb, e).addScaledVector(Y, Math.sin(Math.PI * e) * (0.55 + 0.4 * tk.dist[i]));
		out.q.slerpQuaternions(qa, qb, e);
		return out;
	}
	detachTrack(tk) {
		const m = tk.mesh; if (m.parent !== this.scene) this.scene.attach(m);
		m.userData.deformed = true;
		const st = this.tools && this.tools.stickers; if (st) for (const r of [...st.list]) if (r.comp === tk.comp) st.remove(r);
	}
	attachTrack(tk) {
		const m = tk.mesh; const g = m.geometry;
		g.attributes.position.array.set(g.attributes.dpos.array); g.attributes.normal.array.set(g.attributes.dnrm.array);
		g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
		m.position.set(0, 0, 0); this.rig.attach(m); m.position.set(0, 0, 0); m.userData.deformed = false; this.refit(m);
	}
	// progress of link i at job time T (0..1): removal peels from the split link onwards; refitting starts with it too
	linkE(tk, i, T, refit) {
		const W = 0.32;
		return refit ? 1 - smooth(0, 1, clamp(((1 - T) * (1 + W) - tk.dist[i]) / W)) : smooth(0, 1, clamp((T * (1 + W) - tk.dist[i]) / W));
	}
	poseTrack(tk, T, refit = false) {
		const ti = this.T; const m = tk.mesh; const g = m.geometry; const pos = g.attributes.position.array, nor = g.attributes.normal.array;
		const per = ti.per, lp = ti.lgPos, ln = ti.lgNrm; const o = m.position;
		const pose = { p: new THREE.Vector3(), q: new THREE.Quaternion() }; const v = new THREE.Vector3(); const M = new THREE.Matrix3(); const m4 = new THREE.Matrix4();
		for (let k = 0; k < tk.order.length; k++) {
			const i = tk.order[k]; const e = this.linkE(tk, i, T, refit);
			this.linkPose(tk, i, e, pose); m4.makeRotationFromQuaternion(pose.q); M.setFromMatrix4(m4);
			const base = k * per * 3; const px = pose.p.x - o.x, py = pose.p.y - o.y, pz = pose.p.z - o.z;
			for (let j = 0; j < per; j++) {
				const a = j * 3; v.set(lp[a], lp[a + 1], lp[a + 2]).applyQuaternion(pose.q);
				pos[base + a] = v.x + px; pos[base + a + 1] = v.y + py; pos[base + a + 2] = v.z + pz;
				v.set(ln[a], ln[a + 1], ln[a + 2]).applyMatrix3(M); nor[base + a] = v.x; nor[base + a + 1] = v.y; nor[base + a + 2] = v.z;
			}
		}
		g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
		tk.t = this.linkE(tk, this.iSplit, T, refit);
	}
	refit(m) {
		const g = m.geometry; g.computeBoundingSphere(); g.computeBoundingBox();
		if (g.boundsTree) g.boundsTree.refit(); else if (g.computeBoundsTree) g.computeBoundsTree();
	}

	// ------------------------------------------------------------ frame update
	update(dt, time) {
		const step = this.seq[0]; let moving = false;
		if (step) {
			let done = false;
			if (step.call) { step.call(); done = true; }
			else if (step.wait !== undefined) { step.wait -= dt; done = step.wait <= 0; }
			else if (step.move) {
				const [x, z] = step.move; const dx = x - this.tx, dz = z - this.bz;
				// drives ramp down over the last metre so the load does not jerk to a stop
				const mx = SPEED.trolley * step.spd * dt * clamp(Math.abs(dx) / 0.9 + 0.12), mz = SPEED.bridge * step.spd * dt * clamp(Math.abs(dz) / 0.9 + 0.12);
				this.tx += clamp(dx, -mx, mx); this.bz += clamp(dz, -mz, mz); moving = true;
				done = Math.abs(dx) < 1e-3 && Math.abs(dz) < 1e-3;
			} else if (step.hoist !== undefined || step.hoistTo) {
				const y = step.hoistTo ? step.hoistTo() : step.hoist; const dy = y - this.hy;
				// under load: normal speed for the long travel, creep speed for the last 40 cm before set down or pick up
				const sp = step.speed <= SPEED.slow && Math.abs(dy) > 0.4 ? SPEED.hoist * 0.55 : step.speed; const m = sp * dt;
				this.hy += clamp(dy, -m, m); moving = true; done = Math.abs(dy) < 1e-4;
			} else if (step.stands !== undefined) {
				step.t += dt; const e = smooth(0, 1, clamp(step.t / step.dur)); const k = step.stands ? e : 1 - e;
				for (const s of this.stands) { s.g.position.set(s.s * (3.3 - 1.35 * k), 0, s.z); }
				if (!step.stands && step.t >= step.dur) for (const s of this.stands) s.g.position.y = -60;
				moving = true; done = step.t >= step.dur;
				if (step.t - dt <= 0) this.audio.oneShot('drop', new THREE.Vector3(2.5, 0.5, 0), 'metal', 0.7);
			} else if (step.track) {
				step.t = (step.t || 0) + dt; const e = clamp(step.t / step.dur); const refit = step.to < step.from; const T = refit ? 1 - e : e;
				this.poseTrack(step.track, T, refit);
				const lead = this.linkPose(step.track, this.iSplit, this.linkE(step.track, this.iSplit, T, refit));
				this.tx = lead.p.x; this.bz = lead.p.z; this.hy = lead.p.y + 1.5; moving = true;
				step._r = (step._r || 0) + dt; if (step._r > 0.3 || e >= 1) { step._r = 0; this.refit(step.track.mesh); }
				if (Math.random() < dt * 6) this.audio.oneShot('chain', lead.p, 'metal', 0.25);
				done = e >= 1;
			}
			if (done) this.seq.shift();
		}
		if (this.carry) this.carry.obj.position.copy(this.hookPos()).add(this.carry.off);
		if (moving !== this.moving) { this.moving = moving; }
		this.audio.tool('crane', moving, this.hookPos(), 0.05);
		this.place();
		this.updatePoints();
		// ladder on the turret rear only stands while the hull is on the floor with its turret
		if (this.ladder) {
			const up = !this.displayed && this.rig.position.y < 0.01 && this.turretRig.parent === this.rig && !this.state.turretOff;
			if (this.ladder.mesh.visible !== up) { this.ladder.mesh.visible = up; const L = this.player.ladders; const i = L.indexOf(this.ladder.entry); if (up && i < 0) L.push(this.ladder.entry); if (!up && i >= 0) L.splice(i, 1); }
		}
		// markers pulse; track markers follow their link
		const pulse = 1 + Math.sin(time * 6) * 0.12;
		for (const mk of this.markers) {
			mk.ring.scale.setScalar(mk.done ? 1 : pulse);
			if (mk.track) {
				const tk = this.tracks[mk.track]; const lp = this.linkPose(tk, this.iSplit, tk.t);
				const outV = new THREE.Vector3(tk.side, 0, 0); const upV = new THREE.Vector3(0, 1, 0).applyQuaternion(lp.q);
				if (mk.kind === 'pin') mk.mesh.position.copy(lp.p).addScaledVector(outV, 0.58);
				else mk.mesh.position.copy(lp.p).addScaledVector(upV, 0.14).addScaledVector(outV, 0.2);
			}
			mk.mesh.lookAt(this.player.cam ? this.player.cam.position : this._v.set(0, 2, 10));
		}
		this.drawSlings();
		if (this.lamp) this.lamp.material.emissiveIntensity = this.job ? (Math.sin(time * 8) > 0 ? 2.5 : 0.2) : 0.25;
		if (!this.panel.hidden) { this._pt = (this._pt || 0) + dt; if (this._pt > 0.25) { this._pt = 0; this.renderPanel(); } }
	}
	place() {
		this.bridge.position.z = this.bz; this.trolley.position.x = this.tx;
		this.hook.position.set(this.tx, this.hy, this.bz);
		const top = ROPE_TOP, bot = this.hy + 1.0;
		for (const r of this.ropes) { const [ox, oz] = r.userData.off; r.position.set(this.tx + ox, top, this.bz + oz); r.scale.set(1, Math.max(0.05, top - bot), 1); }
		if (this.beam.visible && this.beamCfg) this.beam.position.set(this.tx, this.hy - 0.02, this.bz);
	}

	// ------------------------------------------------------------ openings, obstacles, save
	openings() {
		if (!this.state.turretOff) return [];
		const y = this.rig.position.y + D.DECK;
		return [{ x: 0, y, z: -2.4, r: 1.1 }, { x: 0, y, z: -0.6, r: 1.1 }];
	}
	obstacleBoxes() {
		const out = [this.standBox];
		if (this.state.lifted) for (const s of this.stands) out.push([s.g.position.x - 0.32, s.g.position.z - 0.32, s.g.position.x + 0.32, s.g.position.z + 0.32]);
		for (const k of ['L', 'R']) if (this.state.tracks[k]) { const s = this.tracks[k].side; out.push([s * OFF_X - 0.62, -4.7, s * OFF_X + 0.62, 4.7]); }
		return out;
	}
	busy() { return !!this.job || this.seq.length > 0; }
	// the crew puts everything back together: tracks on, turret on its ring, hull on the floor, crane parked
	restoreAll() {
		if (this.job) this.clearMarkers(); this.job = null; this.seq = []; this.carry = null; this.beam.visible = false; this.closePanel();
		const S = this.state;
		this.rig.position.y = 0; this.rig.updateMatrixWorld(true);
		for (const k of ['L', 'R']) if (S.tracks[k]) { this.attachTrack(this.tracks[k]); this.tracks[k].t = 0; S.tracks[k] = false; }
		if (this.turretRig.parent !== this.rig) { this.rig.attach(this.turretRig); }
		this.turretRig.position.set(0, 0, 0); this.turretRig.quaternion.identity(); S.turretOff = false;
		S.lifted = false; for (const s of this.stands) s.g.position.y = -60;
		this.tx = HOME.x; this.bz = HOME.z; this.hy = HOOK_IDLE; this.place(); this.updatePoints(); this.drawScreen();
	}
	// the whole vehicle moves out to the display spot in the yard
	displayAt(x, z, rotY = 0) {
		this.restoreAll(); this.displayed = true;
		this.rig.position.set(x, 0, z); this.rig.rotation.set(0, rotY, 0); this.rig.updateMatrixWorld(true);
		this.updatePoints();
	}
	serialize() { return { lifted: this.state.lifted, turretOff: this.state.turretOff, tracks: { ...this.state.tracks } }; }
	load(d) {
		if (!d) return;
		const S = this.state;
		if (d.lifted) { this.rig.position.y = LIFT; S.lifted = true; for (const s of this.stands) s.g.position.set(s.s * 1.95, 0, s.z); }
		if (d.turretOff) { this.scene.attach(this.turretRig); this.turretRig.position.copy(TOFF); S.turretOff = true; }
		this.rig.updateMatrixWorld(true);
		for (const k of ['L', 'R']) if (d.tracks && d.tracks[k] && S.lifted) { const tk = this.tracks[k]; this.detachTrack(tk); this.poseTrack(tk, 1); this.refit(tk.mesh); S.tracks[k] = true; }
		this.updatePoints(); this.drawScreen();
	}
}

function basis(A) {
	const Z = new THREE.Vector3(0, A.ty, A.tz), Yv = new THREE.Vector3(0, -A.tz, A.ty), X = new THREE.Vector3().crossVectors(Yv, Z);
	return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Yv, Z));
}
