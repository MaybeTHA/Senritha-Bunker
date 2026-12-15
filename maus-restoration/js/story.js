// The story around the job: the army's display contract, the inspector's visits every 15 minutes
// of working time, and the open day at the end where the Maus stands on display in the yard.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, palette } from './props.js';
import { boxMM, clamp, smooth, lerp, rng, tube } from './util.js';

export const INSPECT_EVERY = 15 * 60; // seconds of working time
export const INSPECT_NEED = 0.05; // share of the whole restoration expected per visit
export const DISPLAY = { x: 0, z: 27.0 };
export const SPAWN = { x: -1.0, z: 36.1 }; // where the player stands after the film, in front of the rope
const $ = (id) => document.getElementById(id);
const ni = (g) => (g.index ? g.toNonIndexed() : g);
const mg = (list) => mergeGeometries(list.map(ni));
const pct = (v) => `${(Math.max(0, v) * 100).toFixed(1)}%`;
const clock = (s) => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// ------------------------------------------------------------ camera shots of the open day (times in seconds)
const SHOTS = [
	{ t0: 3.0, t1: 10.0, from: [13, 7.2, 47], to: [7.5, 4.6, 43.5], lookA: [0, 1.6, 27], lookB: [0, 2.0, 27],
		cap: 'Open day at Panzerwerk 3. The Maus stands in daylight for the first time in decades.' },
	{ t0: 10.0, t1: 17.0, from: [3.15, 1.05, 36.0], to: [3.1, 1.6, 22.8], lookA: [0, 1.5, 32], lookB: [0, 1.7, 22],
		cap: '<b>Oberst Kramer:</b> Ladies and gentlemen, the Panzerkampfwagen VIII Maus. 188 tonnes: the heaviest tank ever completed.' },
	{ t0: 17.0, t1: 24.0, from: [2.0, 2.35, 43.4], to: [-1.0, 2.4, 41.8], lookA: [-5.5, 2.0, 32], lookB: [-2.5, 2.0, 29],
		cap: '<b>Oberst Kramer:</b> Workshop 3 brought it back from the firing range. Mud, rust, blast damage and three armour piercing hits, all made good.' },
	{ t0: 24.0, t1: 31.5, orbit: { a0: -0.9, a1: 0.75, r: 13.5, y0: 2.4, y1: 6.5 }, lookA: [0, 1.8, 27], lookB: [0, 2.2, 27],
		cap: '<b>Oberst Kramer:</b> Thank you, Panzerwerk 3. The Maus is ready for its visitors.' },
];
const END = 32.5;

export class Story {
	constructor({ scene, T }) {
		this.scene = scene; this.T = T;
		this.state = { signed: false, displayed: false, insp: { next: INSPECT_EVERY, base: null, stage: 0, warned: false, log: [] }, result: null };
		this.colliders = []; this.cine = null; this.crowd = null;
		this.buildDisplay();
		this.buildDom();
	}

	// ------------------------------------------------------------ the contract letter
	buildDom() {
		const c = this.contractEl = document.createElement('div'); c.id = 'contract'; c.hidden = true; document.body.appendChild(c);
		const v = this.cineEl = document.createElement('div'); v.id = 'cine'; v.hidden = true;
		v.innerHTML = '<i class="cn-bar top"></i><i class="cn-bar bot"></i><div class="cn-title"></div><div class="cn-cap"></div><div class="cn-skip"><kbd>E</kbd> Skip</div><i class="cn-fade"></i>';
		document.body.appendChild(v);
		v.addEventListener('click', () => this.skip());
	}
	logHTML() {
		const L = this.state.insp.log; if (!L.length) return '<p class="ct-log-none">No inspection yet. The first visit comes 15 minutes after you start work in the hall.</p>';
		return `<table class="ct-log"><tr><th>Visit</th><th>Progress</th><th>Result</th></tr>${L.map((e) => `<tr><td>${e.n}</td><td>+${pct(e.gain)}${e.stage ? ' | stage done' : ''}</td><td class="${e.pass ? 'ok' : 'no'}">${e.pass ? 'Passed' : 'Target missed'}</td></tr>`).join('')}</table>`;
	}
	showContract(mode, onDone) {
		const read = mode === 'read'; const el = this.contractEl;
		el.innerHTML = `<div class="ct-paper">
			<div class="ct-head"><div class="ct-seal">HM</div><div class="ct-org"><b>HEERESMUSEUM EICHENFELD</b><span>Ausstellungskommando des Heeres</span></div><div class="ct-ref">Az. HM 188/44<br>Eichenfeld, 12. Mai</div></div>
			<div class="ct-to">To: Panzerwerk 3, Workshop 3 | Restoration team</div>
			<h2>Contract: restoration of the Panzerkampfwagen VIII Maus for public display</h2>
			<p>The Army is bringing the Maus back in front of the public. The vehicle has stood for decades on a firing range and in open storage: caked mud, old grease and oil, rust, and the damage of its last days in service, with blast marks and three armour piercing hits.</p>
			<p>Your workshop is contracted to return it to display condition:</p>
			<ol><li>Clean every surface, outside and inside, to museum standard.</li><li>Remove the blast marks; patch, weld and prime every penetration.</li><li>Clean the running gear, the tracks, the engine compartment and the crew compartments.</li><li>Hand the vehicle over complete and assembled for the open day.</li></ol>
			<p><b>Progress inspections.</b> My inspector, Hauptmann Weber, checks the work every 15 minutes of working time. At each visit we expect at least 5% more of the restoration done, or a work stage completed. A missed target is noted in the report and lowers the final rating. The work carries on either way, and progress above the target counts toward the next visit.</p>
			<p>Before the hall is opened, your new technician completes the standard training on the armour plate in the yard.</p>
			<div class="ct-sign"><div><i class="ct-sig">H. Kramer</i><span>Oberst Helene Kramer<br>Curator, Heeresmuseum Eichenfeld</span></div><div><i class="ct-sig you">${this.state.signed ? 'Werkstatt 3' : ''}</i><span>For Panzerwerk 3<br>Workshop 3</span></div></div>
			${read ? `<h3>Inspection report</h3>${this.logHTML()}` : ''}
			<div class="ct-btns"><button class="primary">${read ? 'Close' : 'Sign and take the job'}</button></div>
		</div>`;
		el.hidden = false; el.scrollTop = 0;
		const btn = el.querySelector('button');
		btn.addEventListener('click', () => {
			if (read) { el.hidden = true; onDone && onDone(); return; }
			btn.disabled = true; this.state.signed = true;
			const sig = el.querySelector('.ct-sig.you'); sig.textContent = 'Werkstatt 3'; sig.classList.add('writing');
			this.audio && this.audio.oneShot('peel', null);
			setTimeout(() => { el.hidden = true; onDone && onDone(); }, 1100);
		});
	}

	// ------------------------------------------------------------ inspections
	tick(dt, overall, stage) {
		const I = this.state.insp;
		if (I.base === null) { I.base = overall; I.stage = stage; I.next = INSPECT_EVERY; I.warned = false; }
		I.next -= dt; const gain = overall - I.base;
		if (!I.warned && I.next <= 120) { I.warned = true; this.ui.toast(`Hauptmann Weber arrives in 2 minutes | +${pct(gain)} of 5% since the last visit`, 'info', 5500); }
		if (I.next > 0) return;
		const stageDone = stage > I.stage; const pass = gain >= INSPECT_NEED - 1e-4 || stageDone;
		const n = I.log.length + 1; I.log.push({ n, gain, pass, stage: stageDone });
		const good = ['Good progress, keep this pace.', 'Clean work. The museum will be pleased.', 'It looks better at every visit.', 'Exactly what we asked for.'];
		if (pass) this.ui.toast(`Inspection ${n} | Hauptmann Weber: +${pct(gain)} since my last visit${stageDone ? ' and a stage finished' : ''}. ${good[(n - 1) % good.length]} Passed.`, 'stage', 7000);
		else this.ui.toast(`Inspection ${n} | Hauptmann Weber: only +${pct(gain)} since my last visit, 5% expected. Noted in the report.`, 'warn', 8000);
		this.audio.oneShot(pass ? 'chime' : 'horn', null);
		// work beyond the 5% target is not lost: the surplus counts toward the next visit
		const surplus = gain >= INSPECT_NEED - 1e-4 ? gain - INSPECT_NEED : 0;
		I.base = overall - Math.max(0, surplus); I.stage = stage; I.next = INSPECT_EVERY; I.warned = false;
		if (surplus > 0.0005) setTimeout(() => this.ui.toast(`+${pct(surplus)} extra carried over to the next inspection`, 'info', 4500), 1200);
		this.onChange && this.onChange();
	}
	hud(overall) {
		const I = this.state.insp; const gain = I.base === null ? 0 : overall - I.base;
		return { time: clock(I.next), gain: `+${pct(gain)} of 5%`, ok: gain >= INSPECT_NEED - 1e-4 };
	}
	result() {
		const L = this.state.insp.log; const failed = L.filter((e) => !e.pass).length;
		const score = Math.max(40, 100 - failed * 8);
		const grade = failed === 0 ? 'S' : score >= 92 ? 'A' : score >= 84 ? 'B' : score >= 70 ? 'C' : 'D';
		return { score, grade, passed: L.length - failed, failed, visits: L.length };
	}

	// ------------------------------------------------------------ the open day set: barrier, placard, stage, bunting, visitors
	buildDisplay() {
		const g = this.display = new THREE.Group(); g.name = 'openDay'; g.visible = false; g.position.y = -200; this.scene.add(g);
		const P = palette(this.T); const k = new Kit(g, this.colliders); const R = rng(188);
		const { x: cx, z: cz } = DISPLAY;
		// brass stanchions with red ropes on three sides (open towards the hall)
		const brass = P.brass; const rope = new THREE.MeshStandardMaterial({ color: 0x8a1414, roughness: 0.85 });
		const posts = [];
		const side = (x0, z0, x1, z1, n) => { for (let i = 0; i <= n; i++) posts.push([lerp(x0, x1, i / n), lerp(z0, z1, i / n)]); };
		const X = 3.5, Z0 = cz - 5.8, Z1 = cz + 8.6;
		side(-X, Z0, -X, Z1, 6); side(-X, Z1, X, Z1, 3); side(X, Z1, X, Z0, 6);
		const uniq = []; for (const p of posts) if (!uniq.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.1)) uniq.push(p);
		k.at(0, 0, 0);
		for (const [x, z] of uniq) { k.cyl(brass, 0.17, 0.03, x, 0.015, z, 'y', 20); k.cyl(brass, 0.028, 0.92, x, 0.47, z, 'y', 10); k.add(brass, new THREE.SphereGeometry(0.05, 12, 8).translate(x, 0.95, z)); k.col(x - 0.1, 0, z - 0.1, x + 0.1, 0.95, z + 0.1); }
		for (let i = 0; i < uniq.length - 1; i++) {
			const [ax, az] = uniq[i], [bx, bz] = uniq[i + 1]; const pts = [];
			for (let j = 0; j <= 8; j++) { const t = j / 8; pts.push(new THREE.Vector3(lerp(ax, bx, t), 0.88 - Math.sin(t * Math.PI) * 0.16, lerp(az, bz, t))); }
			k.add(rope, tube(pts, 0.018, 6));
		}
		// placard in front of the vehicle
		k.at(cx + 2.4, Z1 + 0.9, -0.35);
		k.box(P.dark, -0.04, 0, -0.04, 0.04, 0.85, 0.04); k.box(P.dark, -0.6, 0.85, -0.05, 0.6, 1.55, 0.0);
		k.plane(P.sign(['PANZERKAMPFWAGEN VIII MAUS', '188 t | 12,8 cm KwK 44 | 1944', 'RESTAURIERT: PANZERWERK 3'], { bg: '#e9e2cc', fg: '#1e1a14', w: 768, h: 384 }), 1.14, 0.62, 0, 1.2, 0.002, 0);
		k.col(-0.6, 0, -0.06, 0.6, 1.55, 0.02);
		// speaker's stage with lectern and backdrop
		const sx = cx - 7.6, sz = cz + 7.4, sr = 0.55; this.stage = { x: sx, z: sz, r: sr };
		k.at(sx, sz, sr);
		k.box(P.woodDark, -1.9, 0, -1.4, 1.9, 0.42, 1.4); k.box(P.black, -1.92, 0.0, 1.38, 1.92, 0.42, 1.42);
		for (let i = 0; i < 2; i++) k.box(P.woodDark, -0.5, 0, 1.4 + i * 0.3, 0.5, 0.28 - i * 0.14, 1.7 + i * 0.3);
		k.col(-1.9, 0, -1.4, 1.9, 0.42, 1.4, 'wood'); k.col(-0.5, 0, 1.4, 0.5, 0.28, 1.7, 'wood'); k.col(-0.5, 0, 1.7, 0.5, 0.14, 2.0, 'wood');
		k.box(P.dark, -1.8, 0.42, -1.35, -1.72, 3.3, -1.27); k.box(P.dark, 1.72, 0.42, -1.35, 1.8, 3.3, -1.27); k.box(P.dark, -1.8, 3.22, -1.35, 1.8, 3.3, -1.27);
		k.plane(P.sign(['STAHLKOLOSSE', 'TAG DER OFFENEN TÜR | HEERESMUSEUM EICHENFELD'], { bg: '#2b3326', fg: '#e8c25a', w: 1024, h: 384 }), 3.4, 1.28, 0, 2.5, -1.29, 0);
		k.box(P.dark, -1.8, 0.42, -1.33, 1.8, 3.22, -1.31);
		k.col(-1.8, 0.42, -1.36, 1.8, 3.3, -1.26);
		k.box(P.woodDark, 0.35, 0.42, 0.1, 0.85, 1.5, 0.5); k.add(P.woodDark, boxMM(0.3, 1.46, 0.05, 0.9, 1.52, 0.55).rotateX(-0.25)); k.cyl(P.black, 0.008, 0.35, 0.6, 1.66, 0.3, 'y', 6);
		k.col(0.35, 0.42, 0.1, 0.85, 1.5, 0.5);
		// loudspeakers on stands either side of the stage
		for (const s of [-1, 1]) { k.cyl(P.dark, 0.02, 1.9, s * 2.3, 0.95, 0.9, 'y', 8); k.box(P.black, s * 2.3 - 0.2, 1.9, 0.75, s * 2.3 + 0.2, 2.5, 1.05); }
		// bunting: pennant strings from the hall facade to two masts at the front, and across
		const cloth = [0xe8a714, 0xf2efe6, 0x55603a, 0x9e2a20].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, side: THREE.DoubleSide }));
		const line = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.8 });
		const mastZ = cz + 12.5, mastX = 8.2;
		k.at(0, 0, 0);
		for (const s of [-1, 1]) { k.cyl(P.steel, 0.06, 5.4, s * mastX, 2.7, mastZ, 'y', 10); k.cyl(P.steel, 0.16, 0.06, s * mastX, 0.03, mastZ, 'y', 12); k.col(s * mastX - 0.08, 0, mastZ - 0.08, s * mastX + 0.08, 5.4, mastZ + 0.08); }
		const strings = [[[-9.0, 6.4, 20.15], [-mastX, 5.2, mastZ], 0.7], [[9.0, 6.4, 20.15], [mastX, 5.2, mastZ], 0.7], [[-mastX, 5.2, mastZ], [mastX, 5.2, mastZ], 0.9], [[0, 6.9, 20.15], [0, 4.6, mastZ], 0.6]];
		let ci = 0;
		for (const [a, b, sag] of strings) {
			const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b); const at = (t) => A.clone().lerp(B, t).add(new THREE.Vector3(0, -sag * 4 * t * (1 - t), 0));
			const pts = []; for (let j = 0; j <= 24; j++) pts.push(at(j / 24)); k.add(line, tube(pts, 0.008, 4));
			const L = A.distanceTo(B); const n = Math.floor(L / 0.55);
			for (let j = 1; j < n; j++) {
				const t0 = (j - 0.25) / n, t1 = (j + 0.25) / n; const p0 = at(t0), p1 = at(t1); const m = p0.clone().lerp(p1, 0.5); m.y -= 0.32;
				const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, m.x, m.y, m.z], 3)); geo.computeVertexNormals();
				k.add(cloth[ci++ % cloth.length], geo);
			}
		}
		k.flush();
		this.buildCrowd(g, R);
	}
	buildCrowd(g, R) {
		const { x: cx, z: cz } = DISPLAY; const people = [];
		const free = (x, z) => Math.hypot(x - SPAWN.x, z - SPAWN.z) > 1.1 && !people.some((p) => Math.hypot(p.x - x, p.z - z) < 0.62) && !(Math.abs(x - 6.2) < 0.6 && Math.abs(z - 36.5) < 0.6) && !(Math.abs(x + 6.5) < 0.6 && Math.abs(z - 37) < 0.6);
		const add = (x, z, look, kind = 'v') => { if (!free(x, z)) return; people.push({ x, z, a: Math.atan2(look[0] - x, look[1] - z), s: 0.92 + R() * 0.14, kind, ph: R() * 6.28 }); };
		const tank = [cx, cz + 1];
		for (let i = 0; i < 90 && people.length < 34; i++) add(-5.6 + R() * 11.2, cz + 9.6 + R() * 4.4, R() < 0.25 ? [this.stage.x, this.stage.z] : tank);
		for (let i = 0; i < 40 && people.length < 46; i++) add(4.3 + R() * 1.6, cz - 4 + R() * 11, tank);
		for (let i = 0; i < 30 && people.length < 52; i++) add(-4.4 - R() * 0.9, cz - 3 + R() * 6.5, tank);
		// the colonel at the lectern, two soldiers by the backdrop, an honour guard by the placard
		const S = this.stage; const toW = (lx, lz) => { const c = Math.cos(S.r), s = Math.sin(S.r); return [S.x + lx * c + lz * s, S.z - lx * s + lz * c]; };
		const front = toW(0, 6);
		const colonel = toW(0.6, -0.05); people.push({ x: colonel[0], z: colonel[1], y: 0.42, a: Math.atan2(front[0] - colonel[0], front[1] - colonel[1]), s: 1, kind: 'o', ph: 0 });
		for (const lx of [-1.3, 1.3]) { const p = toW(lx, -0.9); people.push({ x: p[0], z: p[1], y: 0.42, a: Math.atan2(front[0] - p[0], front[1] - p[1]), s: 1.02, kind: 's', ph: 0 }); }
		for (const dx of [-0.9, 0.9]) people.push({ x: cx + 2.4 + dx, z: cz + 9.9, a: 0, s: 1.03, kind: 's', ph: 0 });
		this.people = people;
		// visitors are solid: a slim box each
		const kc = new Kit(g, this.colliders); kc.at(0, 0, 0);
		for (const p of people) kc.col(p.x - 0.22, p.y || 0, p.z - 0.22, p.x + 0.22, (p.y || 0) + 1.75 * p.s, p.z + 0.22, 'concrete');
		kc.flush();
		// three instanced parts: legs, torso with arms, head
		const legs = mg([new THREE.BoxGeometry(0.13, 0.86, 0.16).translate(-0.085, 0.43, 0), new THREE.BoxGeometry(0.13, 0.86, 0.16).translate(0.085, 0.43, 0)]);
		const torso = mg([new RoundedBoxGeometry(0.42, 0.62, 0.24, 2, 0.06).translate(0, 1.16, 0), new THREE.BoxGeometry(0.09, 0.58, 0.11).translate(-0.27, 1.17, 0), new THREE.BoxGeometry(0.09, 0.58, 0.11).translate(0.27, 1.17, 0)]);
		const head = mg([new THREE.SphereGeometry(0.105, 12, 9).scale(1, 1.12, 1).translate(0, 1.6, 0), new THREE.BoxGeometry(0.08, 0.1, 0.08).translate(0, 1.47, 0)]);
		const cap = new THREE.CylinderGeometry(0.115, 0.11, 0.07, 12).translate(0, 1.72, 0);
		const mat = () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
		const N = people.length; const parts = [legs, torso, head].map((geo) => { const m = new THREE.InstancedMesh(geo, mat(), N); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; g.add(m); return m; });
		const caps = new THREE.InstancedMesh(cap, new THREE.MeshStandardMaterial({ color: 0x3f4a2e, roughness: 0.8 }), N); caps.castShadow = true; caps.frustumCulled = false; g.add(caps);
		const coats = [0x2f4a6b, 0x6b2f2f, 0xc8b78f, 0x3c3c3c, 0x5e6b44, 0xd9d4c6, 0x8a5a2b, 0x2b2b38, 0x9aa7b3, 0xb5482f];
		const trousers = [0x1f2430, 0x2a2a2a, 0x3b3f46, 0x4a3f33, 0x26324a];
		const skin = [0xe3b896, 0xc99a73, 0x9c6b4a, 0xf0caa8, 0x6e4a33];
		const col = new THREE.Color(); this.crowd = { parts, caps, N, m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), v: new THREE.Vector3(), sc: new THREE.Vector3() };
		people.forEach((p, i) => {
			const uni = p.kind !== 'v';
			parts[0].setColorAt(i, col.setHex(uni ? 0x3f4a2e : trousers[i % trousers.length]));
			parts[1].setColorAt(i, col.setHex(uni ? (p.kind === 'o' ? 0x4c5738 : 0x47512f) : coats[Math.floor(R() * coats.length)]));
			parts[2].setColorAt(i, col.setHex(skin[Math.floor(R() * skin.length)]));
		});
		this.poseCrowd(0, 0);
	}
	poseCrowd(time, clap) {
		const C = this.crowd; if (!C) return;
		this.people.forEach((p, i) => {
			const sway = p.kind === 'v' ? Math.sin(time * 0.7 + p.ph) * 0.04 : 0; const bob = p.kind === 'v' ? Math.max(0, Math.sin(time * 9 + p.ph)) * 0.012 * clap : 0;
			C.e.set(0, p.a + sway, Math.sin(time * 0.5 + p.ph) * 0.015 * (p.kind === 'v' ? 1 : 0)); C.q.setFromEuler(C.e);
			C.m.compose(C.v.set(p.x, (p.y || 0) + bob, p.z), C.q, C.sc.setScalar(p.s));
			for (const part of C.parts) part.setMatrixAt(i, C.m);
			if (p.kind === 'v') C.m.makeScale(0, 0, 0);
			C.caps.setMatrixAt(i, C.m);
		});
		for (const part of [...C.parts, C.caps]) part.instanceMatrix.needsUpdate = true;
	}

	// ------------------------------------------------------------ putting the Maus on display
	applyDisplay() {
		this.state.displayed = true;
		this.crane.displayAt(DISPLAY.x, DISPLAY.z);
		this.display.visible = true; this.display.position.y = 0;
		const o = this.outdoor; o.trainGroup.visible = false; o.trainGroup.position.y = -200;
		for (const m of o.plateComp.meshes) { m.visible = false; m.position.y = -200; }
		this.onDisplay && this.onDisplay();
	}
	update(dt, time) {
		if (this.state.displayed) this.poseCrowd(time, this.cine && this.cine.t > 24.3 ? 1 : 0);
	}
	// ------------------------------------------------------------ the ceremony film
	startCeremony(onEnd) {
		this.cine = { t: 0, onEnd, shot: -1, applause: false, ended: false };
		const v = this.cineEl; v.hidden = false; v.classList.add('on');
		v.querySelector('.cn-title').textContent = ''; v.querySelector('.cn-cap').innerHTML = '';
	}
	skip() { if (this.cine && !this.cine.ended) { if (!this.state.displayed) this.applyDisplay(); this.cine.t = Math.max(this.cine.t, END - 1.0); } }
	updateCine(dt, camera) {
		const C = this.cine; if (!C) return; C.t += dt; const t = C.t; const v = this.cineEl;
		if (t > 1.0 && !this.state.displayed) this.applyDisplay();
		// black: fade in, hold with the title, then each shot with a short dip between cuts
		let black = 0;
		if (t < 1.0) black = t; else if (t < 3.0) black = 1; else if (t < 3.8) black = 1 - (t - 3.0) / 0.8;
		for (const S of SHOTS.slice(1)) { const d = Math.abs(t - S.t0); if (d < 0.25) black = Math.max(black, 1 - d / 0.25); }
		if (t > END - 1.2) black = Math.max(black, clamp((t - (END - 1.2)) / 1.0));
		v.querySelector('.cn-fade').style.opacity = black.toFixed(3);
		const title = t > 1.0 && t < 3.2 ? 'Two weeks later<small>Open day at Panzerwerk 3</small>' : '';
		const tEl = v.querySelector('.cn-title'); if (tEl.innerHTML !== title) tEl.innerHTML = title;
		let si = -1; SHOTS.forEach((S, i) => { if (t >= S.t0 && t < S.t1) si = i; });
		const cap = v.querySelector('.cn-cap');
		if (si !== C.shot) { C.shot = si; cap.innerHTML = si >= 0 ? SHOTS[si].cap : ''; cap.classList.remove('in'); void cap.offsetWidth; if (si >= 0) cap.classList.add('in'); }
		if (si >= 0) {
			const S = SHOTS[si]; const u = smooth(0, 1, (t - S.t0) / (S.t1 - S.t0));
			if (S.orbit) { const O = S.orbit; const a = lerp(O.a0, O.a1, u); camera.position.set(DISPLAY.x + Math.sin(a) * O.r, lerp(O.y0, O.y1, u), DISPLAY.z + Math.cos(a) * O.r); }
			else camera.position.set(lerp(S.from[0], S.to[0], u), lerp(S.from[1], S.to[1], u), lerp(S.from[2], S.to[2], u));
			camera.lookAt(lerp(S.lookA[0], S.lookB[0], u), lerp(S.lookA[1], S.lookB[1], u), lerp(S.lookA[2], S.lookB[2], u));
		}
		if (!C.applause && t > 24.4) { C.applause = true; this.audio.oneShot('applause', null); }
		if (t >= END && !C.ended) { C.ended = true; v.hidden = true; v.classList.remove('on'); this.cine = null; C.onEnd && C.onEnd(); }
	}

	// ------------------------------------------------------------ save
	serialize() { return JSON.parse(JSON.stringify(this.state)); }
	load(d) {
		if (!d) { this.state.signed = true; return; } // saves from before the contract: already working
		Object.assign(this.state, d); this.state.insp = Object.assign({ next: INSPECT_EVERY, base: null, stage: 0, warned: false, log: [] }, d.insp || {});
		if (this.state.displayed) this.applyDisplay();
	}
}
