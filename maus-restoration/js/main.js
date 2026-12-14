// Maus Restoration: renderer, loading, game loop, interaction, inspection, stages, saving.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { computeBoundsTree, disposeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh';
import { buildTextures } from './textures.js';
import { DirtSystem, dirtShared, setBaseCoat } from './dirt.js';
import { buildMaus, D, COL } from './maus.js';
import { buildInterior } from './interior.js';
import { buildGarage, SUN_DIR } from './garage.js';
import { footprint } from './access.js';
import { Player } from './player.js';
import { ToolSystem, TOOLS, TOOL_BY_ID } from './tools.js';
import { Particles, buildAtmosphere } from './effects.js';
import { Audio } from './audio.js';
import { UI, icon } from './ui.js';
import { saveGame, loadGame, clearGame } from './save.js';
import { damp } from './util.js';

THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE.BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree;
THREE.Mesh.prototype.raycast = acceleratedRaycast;

const $ = (id) => document.getElementById(id);
const store = {
	get(k, d) { try { const v = localStorage.getItem('maus.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
	set(k, v) { try { localStorage.setItem('maus.' + k, JSON.stringify(v)); } catch { /* ignore */ } },
};
const QUALITY = {
	high: { pr: Math.min(devicePixelRatio || 1, 1.5), msaa: 4, sun: 4096, spotShadows: true, spotShadowSize: 1024, ao: true, bloom: true, motes: 900, flashShadow: true, tex: 1024 },
	medium: { pr: Math.min(devicePixelRatio || 1, 1), msaa: 4, sun: 2048, spotShadows: true, spotShadowSize: 512, ao: false, bloom: true, motes: 480, flashShadow: false, tex: 1024 },
	low: { pr: 0.8, msaa: 0, sun: 1024, spotShadows: false, spotShadowSize: 256, ao: false, bloom: false, motes: 160, flashShadow: false, tex: 512 },
};
const qName = new URLSearchParams(location.search).get('q') || store.get('quality', 'high');
const Q = QUALITY[qName] || QUALITY.high;
const settings = { sens: store.get('sens', 1), fov: store.get('fov', 72), vol: store.get('vol', 0.8), coat: store.get('coat', 'grey') };
// base coat: the model is built in Dunkelgelb; the shader swaps it for Panzer Grey unless the player picks the sand colour
const COATS = { grey: [0.21, 0.225, 0.24], yellow: COL.paint };
setBaseCoat(COL.paint, COATS[settings.coat] || COATS.grey);

const STAGES = [
	{ id: 'inspect', name: 'Initial inspection', desc: 'Take the inspection flashlight from the work table by the doors. Walk around the Maus and hold the beam on each orange inspection tag.' },
	{ id: 'mud', name: 'Heavy mud removal', desc: 'Collect the pressure washer from its cart (front left of the tank) and blast the thick mud off the hull, tracks and running gear.' },
	{ id: 'wash', name: 'Exterior washing', desc: 'Foam the hull, scrub the stubborn mud and rust with the large brush, rinse, then wipe. The mobile stairs on the left reach the deck.' },
	{ id: 'turret', name: 'Turret and gun', desc: 'From the deck, climb the turret with Space using the grab handles. Clean roof, hatches, periscopes and mantlet. The gun scaffold at the front reaches the barrel.' },
	{ id: 'tracks', name: 'Tracks and suspension', desc: 'Work the links, road wheels and bogies with the detail brush and the washer. Crouch along the skirts, and use the inspection pit under the hull.' },
	{ id: 'engine', name: 'Engine compartment', desc: 'Open the engine deck covers and radiator grilles (E). Degrease the engine and cooling system, then scrub, wipe and rinse.' },
	{ id: 'interior', name: 'Interior', desc: 'Open a hatch and climb inside. Vacuum floors, wipe seats, instruments, radios, the breech and racks. The flashlight helps in the dark.' },
	{ id: 'final', name: 'Final detailing and polishing', desc: 'Bring every section to 100%, then buff the hull, turret and gun with metal polish until they shine.' },
];
const GROUPS = [
	{ id: 'hull', label: 'Hull' }, { id: 'turret', label: 'Turret' }, { id: 'gun', label: 'Main gun' }, { id: 'tracks', label: 'Tracks' },
	{ id: 'suspension', label: 'Suspension' }, { id: 'engine', label: 'Engine bay' }, { id: 'interior', label: 'Interior' },
];
const STATIONS_TEXT = {
	flashlight: 'Work table by the main doors', washer: 'Pressure washer cart, front left of the tank', hose: 'Hose reel on the west wall', foam: 'Cleaning trolley, front right of the tank',
	degreaser: 'Cleaning trolley, front right of the tank', brushL: 'Workbench on the west wall', brushS: 'Workbench on the west wall', cloth: 'Workbench on the west wall', polish: 'Workbench on the west wall', vacuum: 'Vacuum unit behind the tank, right side',
	paint: 'Paint corner, south west of the hall', stickers: 'Paint corner, table by the west wall',
};

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
const setLoad = async (p, text) => { $('loadBar').style.width = Math.round(p * 100) + '%'; $('loadText').textContent = text; await nextFrame(); await nextFrame(); };

// ---------------------------------------------------------------- renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Q.pr); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
renderer.outputColorSpace = THREE.SRGBColorSpace;
$('stage').appendChild(renderer.domElement);

const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0xb4a48a, 0.0065);
const camera = new THREE.PerspectiveCamera(settings.fov, innerWidth / innerHeight, 0.03, 400); scene.add(camera);
const viewScene = new THREE.Scene(); const viewCam = new THREE.PerspectiveCamera(settings.fov, innerWidth / innerHeight, 0.01, 10);
viewScene.add(new THREE.HemisphereLight(0xe8e4dc, 0x45403a, 1.4)); { const d = new THREE.DirectionalLight(0xfff0e0, 1.6); d.position.set(1, 2, 1); viewScene.add(d); }

let composer, bloom, grade;
// colour grade after tone mapping: warm highlights, cool lifted shadows, gentle contrast, vignette, film grain
const GradeShader = {
	uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uGrain: { value: 0 }, uVig: { value: 0.32 } },
	vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
	fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uGrain, uVig; varying vec2 vUv;
		float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
		void main(){ vec4 c = texture2D(tDiffuse, vUv); vec3 col = c.rgb;
			float l = dot(col, vec3(0.299, 0.587, 0.114));
			col = mix(col, col * vec3(1.06, 1.0, 0.9), smoothstep(0.35, 1.0, l));
			col = mix(col, col * vec3(0.94, 0.98, 1.06) + vec3(0.004, 0.006, 0.01), 1.0 - smoothstep(0.0, 0.35, l));
			col = mix(vec3(l), col, 1.06);
			col = (col - 0.5) * 1.05 + 0.5;
			vec2 d = vUv - 0.5; col *= 1.0 - uVig * dot(d, d) * 2.2;
			col += (h(vUv * 1000.0 + fract(uTime * 7.3)) - 0.5) * uGrain;
			gl_FragColor = vec4(clamp(col, 0.0, 1.0), c.a); }`,
};
function setupComposer() {
	const rt = new THREE.WebGLRenderTarget(innerWidth * Q.pr, innerHeight * Q.pr, { type: THREE.HalfFloatType, samples: Q.msaa });
	composer = new EffectComposer(renderer, rt); composer.setPixelRatio(Q.pr); composer.setSize(innerWidth, innerHeight);
	composer.addPass(new RenderPass(scene, camera));
	if (Q.ao) { const ao = new GTAOPass(scene, camera, innerWidth, innerHeight); ao.blendIntensity = 0.85; ao.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.4, thickness: 1.2, scale: 1 });
		// light shafts, glass and other see-through surfaces must not darken the AO
		const ov = ao.overrideVisibility.bind(ao); ao.overrideVisibility = () => { ov(); scene.traverse((o) => { if (o.material && o.material.transparent && !o.material.depthWrite) o.visible = false; }); };
		composer.addPass(ao); }
	const vp = new RenderPass(viewScene, viewCam); vp.clear = false; vp.clearDepth = true; composer.addPass(vp);
	if (Q.bloom) { bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.3, 0.5, 0.88); composer.addPass(bloom); }
	composer.addPass(new OutputPass());
	grade = new ShaderPass(GradeShader); grade.uniforms.uGrain.value = Q.ao ? 0.035 : Q.bloom ? 0.025 : 0.0; composer.addPass(grade);
}

function buildEnvMap(r) {
	const es = new THREE.Scene(); const B = (c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.BackSide });
	const room = new THREE.Mesh(new THREE.BoxGeometry(30, 11, 40), [B(0x3a3d3e), B(0x3a3d3e), B(0x2a2c2e), B(0x56524b), B(0x34373a), B(0x4a4d4f)]);
	room.position.y = 5.5; es.add(room);
	const E = (c, i = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide });
	for (const x of [-8, 0, 8]) for (const z of [-14, -7, 0, 7, 14]) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.45, 16), E(0xfff2d8, 9)); l.rotation.x = Math.PI / 2; l.position.set(x, 10.3, z); es.add(l); }
	for (const z of [-15, -9, -3, 3, 9, 15]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), E(0xdfe8f0, 3.2)); w.position.set(-14.9, 6.2, z); w.rotation.y = Math.PI / 2; es.add(w); const w2 = w.clone(); w2.material = E(0xd6dde4, 1.6); w2.position.x = 14.9; es.add(w2); }
	for (const x of [-6, 6]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 38), E(0xe8f0f6, 1.4)); s.rotation.x = Math.PI / 2; s.position.set(x, 10.9, 0); es.add(s); }
	const door = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), E(0xcfd6da, 1.8)); door.position.set(0, 3, 19.9); door.rotation.y = Math.PI; es.add(door);
	const pm = new THREE.PMREMGenerator(r); const t = pm.fromScene(es, 0.02, 0.1, 100).texture; pm.dispose();
	es.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose()); } });
	return t;
}

// ---------------------------------------------------------------- world state
const W = { ready: false, playing: false, stage: 0, inspected: new Set(), playTime: 0, complete: false, started: false };
let T, sys, garage, maus, interior, player, tools, particles, atmo, audio, ui;
let colliders = [], paintTargets = [], interactTargets = [], inspectTags = [];
let sun;
const input = { f: false, b: false, l: false, r: false, run: false, crouch: false, jump: false, use: false, mouseSpeed: 0, _mAcc: 0 };

async function build() {
	await setLoad(0.04, 'Generating materials');
	T = buildTextures(Q);
	renderer.initTexture && renderer.initTexture(T.concrete);
	sys = new DirtSystem(T);
	await setLoad(0.14, 'Building the maintenance hall');
	garage = buildGarage(sys, T, Q); scene.add(garage.group);
	await setLoad(0.26, 'Assembling the Panzer VIII Maus');
	maus = buildMaus(sys, T); scene.add(maus.group);
	await setLoad(0.38, 'Fitting the interior and engine');
	interior = buildInterior(sys, T, maus.roofY); scene.add(interior.group);
	for (const l of interior.lights) scene.add(l);
	await setLoad(0.46, 'Settling decades of mud and dust');
	for (let i = 0; i < sys.comps.length; i++) {
		sys.comps[i].finalize();
		if (i % 3 === 2) await setLoad(0.46 + 0.28 * i / sys.comps.length, 'Settling decades of mud and dust');
	}
	for (const c of sys.comps) for (const m of c.meshes) { if (!m.parent) scene.add(m); }
	await setLoad(0.76, 'Preparing collision');
	// collision proxies (double sided) and paint targets
	const colMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, visible: false });
	const proxy = (src, surface) => {
		if (!src.geometry.boundsTree) src.geometry.computeBoundsTree();
		const p = new THREE.Mesh(src.geometry, colMat); p.userData.surface = surface || src.userData.surface || 'metal'; p.userData.src = src; p.matrixAutoUpdate = false;
		src.add(p); colliders.push(p); return p;
	};
	for (const c of sys.comps) for (const m of c.meshes) { const p = proxy(m, c.id === 'floor' ? 'concrete' : 'metal'); m.userData.proxy = p; paintTargets.push(m); }
	for (const m of garage.colliders) { proxy(m, m.userData.surface); if (m.material.visible !== false) paintTargets.push(m); }
	// hinge parts know their proxies (to keep players off a cover that is opening)
	for (const it of maus.inter) { const mesh = it.pivot.children[0]; it.mesh = mesh; it.t = 0; it.isOpen = false; mesh.userData.inter = it; mesh.userData.proxy.userData.inter = it; interactTargets.push(mesh); }

	await setLoad(0.82, 'Lighting');
	sun = new THREE.DirectionalLight(0xffd29a, 3.9);
	sun.position.copy(new THREE.Vector3(4, 0, 0).addScaledVector(SUN_DIR, -40)); sun.target.position.set(4, 0, 0);
	sun.castShadow = true; sun.shadow.mapSize.set(Q.sun, Q.sun);
	Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 90 }); sun.shadow.camera.updateProjectionMatrix();
	sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025;
	scene.add(sun, sun.target);
	// environment reflections: a simplified, unlit copy of the hall (walls, lamps, windows, floor)
	const env = buildEnvMap(renderer);
	scene.environment = env; viewScene.environment = env; scene.environmentIntensity = 0.55;

	await setLoad(0.86, 'Laying out the tools');
	audio = new Audio(); ui = new UI();
	player = new Player(camera, colliders, audio); player.ladders = garage.ladders; player.sens = settings.sens;
	player.openings = () => maus.inter.filter((i) => i.isOpen && i.t > 0.9).map((i) => ({ x: i.pos.x, y: i.pos.y, z: i.pos.z, r: i.kind === 'hatch' ? 0.31 : 0.45 }));
	particles = new Particles(scene); particles.resize(innerHeight);
	let dripT = 0;
	particles.onLand = (type, x, y, z) => {
		const fl = garage.floor;
		if (type === 'mud') fl.paint(new THREE.Vector3(x, y, z), new THREE.Vector3(0, 1, 0), 0.07, (c, k, s) => { c.A[k] = Math.min(255, c.A[k] + 120 * s); c.B[k + 2] = Math.min(255, c.B[k + 2] + 90 * s); }, 1);
		else fl.paint(new THREE.Vector3(x, y, z), new THREE.Vector3(0, 1, 0), 0.14, (c, k, s) => { c.B[k + 2] = Math.min(255, c.B[k + 2] + 60 * s); if (type === 'mudwater') c.A[k] = Math.min(255, c.A[k] + 12 * s); }, 1);
		if (performance.now() - dripT > 140 && Math.random() < 0.3) { dripT = performance.now(); audio.oneShot('drip', new THREE.Vector3(x, y, z), 'concrete', 0.6); }
	};
	atmo = buildAtmosphere(scene, Q);
	tools = new ToolSystem({ scene, viewScene, viewCam, camera, player, audio, particles, stations: garage.stations, colliders, paintTargets, T, ui, Q, sys });
	tools.onSticker = () => saveSoon();
	for (const p of Object.values(tools.props)) p.obj.traverse((m) => { if (m.isMesh) interactTargets.push(m); });
	for (const it of garage.movables) for (const m of it.visuals) { interactTargets.push(m); paintTargets.push(m); }
	buildObstacles();
	// station equipment acts as collision too
	// inspection tags
	const tagTex = T.sign(['PRÜFEN'], { bg: '#e8892a', fg: '#1a1410', w: 128, h: 192 });
	for (const ip of maus.inspect) {
		const g = new THREE.Group(); g.position.copy(ip.pos);
		const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.14), new THREE.MeshStandardMaterial({ map: tagTex, side: THREE.DoubleSide, roughness: 0.8, emissive: 0x401800, emissiveIntensity: 0.4 }));
		tag.position.y = -0.09; g.add(tag);
		const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.03, 4), new THREE.MeshBasicMaterial({ color: 0x222222 })); wire.position.y = -0.008; g.add(wire);
		g.lookAt(new THREE.Vector3(0, ip.pos.y, 0)); g.rotateY(Math.PI);
		scene.add(g); inspectTags.push({ ...ip, obj: g, tag, t: 0 });
	}
	setupComposer();
	await setLoad(0.92, 'Compiling shaders');
	try { await renderer.compileAsync(scene, camera); } catch { /* older drivers */ }
	ui.setGroups(groupStats());
}

// ---------------------------------------------------------------- stats and stages
function groupStats() {
	return GROUPS.map((g) => {
		let s = 0, n = 0, pol = 0;
		for (const c of sys.comps) if (c.group === g.id) { s += c.stats.clean * c.stats.n; pol += c.stats.polish * c.stats.n; n += c.stats.n; }
		return { ...g, clean: n ? s / n : 0, polish: n ? pol / n : 0, n };
	});
}
const EXT = ['hull', 'turret', 'gun', 'tracks', 'suspension'];
let heavy0 = null;
function heavyMud() { let h = 0, n = 0; for (const c of sys.comps) if (EXT.includes(c.group)) { h += c.stats.heavy * c.stats.n; n += c.stats.n; } return n ? h / n : 0; }
function stageProgress(i, G) {
	const g = Object.fromEntries(G.map((x) => [x.id, x]));
	switch (STAGES[i].id) {
		case 'inspect': return W.inspected.size / inspectTags.length;
		case 'mud': { const h = heavyMud(); if (heavy0 === null) heavy0 = Math.max(h, 0.05); return Math.min(1, (1 - h / heavy0) / 0.94); }
		case 'wash': return Math.min(1, g.hull.clean / 0.95);
		case 'turret': return Math.min(1, (Math.min(1, g.turret.clean / 0.95) + Math.min(1, g.gun.clean / 0.95)) / 2);
		case 'tracks': return Math.min(1, (Math.min(1, g.tracks.clean / 0.93) + Math.min(1, g.suspension.clean / 0.93)) / 2);
		case 'engine': return Math.min(1, g.engine.clean / 0.95);
		case 'interior': return Math.min(1, g.interior.clean / 0.95);
		case 'final': { const all = G.reduce((a, x) => a + Math.min(1, x.clean / 0.995), 0) / G.length; const pol = polishLevel(G); return Math.min(all, 1) * 0.6 + Math.min(1, pol / 0.6) * 0.4 - (all >= 1 && pol >= 0.6 ? 0 : 0.0001); }
	}
	return 0;
}
function polishLevel(G) { const ex = G.filter((x) => ['hull', 'turret', 'gun'].includes(x.id)); let s = 0, n = 0; for (const x of ex) { s += x.polish * x.n; n += x.n; } return n ? s / n : 0; }
function overall(G) { const mean = G.reduce((a, x) => a + x.clean, 0) / G.length; return Math.min(1, 0.92 * mean + 0.08 * Math.min(1, polishLevel(G) / 0.6)); }

let statsT = 0, lastG = null;
function updateStats(dt) {
	statsT -= dt; if (statsT > 0 && lastG) return;
	statsT = 0.5;
	for (const c of sys.comps) if (c.statsDirty) c.computeStats();
	const G = groupStats(); lastG = G;
	ui.setGroups(G); ui.setOverall(overall(G));
	// advance stages (several at once if already satisfied)
	if (!W.complete) {
		let guard = 0;
		while (W.stage < STAGES.length && stageProgress(W.stage, G) >= 1 && guard++ < 8) {
			const done = STAGES[W.stage];
			W.stage++;
			audio.oneShot('stage', null);
			if (W.stage < STAGES.length) ui.toast(`${done.name} complete. Next: ${STAGES[W.stage].name}`, 'stage', 5200);
			saveSoon();
		}
		if (W.stage >= STAGES.length) { finish(); }
	}
	const si = Math.min(W.stage, STAGES.length - 1);
	let extra = '';
	if (STAGES[si].id === 'inspect') extra = `${W.inspected.size} of ${inspectTags.length} tags inspected`;
	if (STAGES[si].id === 'final') extra = `Polish ${Math.round(Math.min(1, polishLevel(G) / 0.6) * 100)}%`;
	ui.setStage(si, STAGES.length, STAGES[si], W.complete ? 1 : stageProgress(si, G), W.complete ? 'Restoration complete' : extra);
}
function finish() {
	if (W.complete) return; W.complete = true;
	const mins = Math.round(W.playTime / 60);
	$('completeText').textContent = `Every plate, link, wheel and lever is clean. ${mins} minutes of work brought one of the largest tanks ever built back to its original finish.`;
	document.exitPointerLock && document.exitPointerLock();
	$('complete').hidden = false; audio.oneShot('stage', null);
	for (const l of garage.lampSpots) l.intensity *= 1.15; atmo.setStrength(Q.ao ? 0.1 : 0.08);
	saveSoon();
}

// ---------------------------------------------------------------- interaction
const iray = new THREE.Raycaster(); iray.firstHitOnly = true;
let hover = null;
function updateInteract(dt) {
	const eye = camera.getWorldPosition(new THREE.Vector3()); const dir = camera.getWorldDirection(new THREE.Vector3());
	iray.set(eye, dir); iray.far = 2.7; iray.near = 0;
	const hits = iray.intersectObjects(interactTargets, false);
	// blockers: nearer world geometry hides the target
	let h = hits[0] || null;
	if (h) { const b = tools.hit(eye, dir, h.distance - 0.02); if (b && b.object !== h.object && !(b.object.userData.inter && b.object.userData.inter === h.object.userData.inter) && !(b.object.userData.movable && b.object.userData.movable === h.object.userData.movable)) h = null; }
	hover = null;
	if (h) {
		const u = h.object.userData;
		if (u.tool && tools.props[u.tool].state !== 'held') hover = { kind: 'tool', id: u.tool, text: tools.owned.size >= 3 ? `${TOOL_BY_ID[u.tool].name} | Hands full: <kbd>G</kbd> put one down` : `<kbd>E</kbd> Pick up ${TOOL_BY_ID[u.tool].name}` };
		else if (u.inter) { const it = u.inter; hover = { kind: 'inter', it, text: `<kbd>E</kbd> ${it.isOpen ? 'Close' : 'Open'} ${it.label}` }; }
		else if (u.movable && !pushing && player.mode === 'walk' && player.onGround && player.pos.y < 0.3) hover = { kind: 'move', it: u.movable, text: `<kbd>E</kbd> Push the ${u.movable.label}` };
	}
	if (pushing) hover = { kind: 'move', it: pushing.it, text: `Pushing the ${pushing.it.label} | <kbd>E</kbd> Let go` };
	// ledge hint
	let text = hover ? hover.text : '';
	if (!text && player.mode === 'walk' && player.onGround) {
		const nl = player.nearLadder(); if (nl && player.forward().dot(nl.L.dir) > 0.3) text = '<kbd>W</kbd> Climb ladder';
	}
	if (!text && player.mode === 'walk' && player.onGround) {
		for (const op of player.openings()) { const dh = Math.hypot(op.x - player.pos.x, op.z - player.pos.z), rise = op.y - player.pos.y; if (dh < op.r + 0.35 && rise > 0.5 && rise < 2.6) { text = '<kbd>Space</kbd> Climb out'; break; } }
	}
	if (player.mode === 'ladder') text = '<kbd>W</kbd> <kbd>S</kbd> Climb | <kbd>Space</kbd> Let go';
	if (!text && tools.taut) text = `Hose at full length (${TOOL_BY_ID[tools.taut].len} m)${tools.strain > 0.05 ? ': keep pulling and it slips out of your hand' : ''}`;
	if (!text && tools.current === 'stickers' && !tools.lowered && tools.aim && tools.aim.inReach) text = '<kbd>LMB</kbd> Stick | <kbd>R</kbd> Next design | <kbd>RMB</kbd> Peel off';
	ui.prompt(text);
	ui.crosshair(hover ? 'act' : (tools.current && tools.aim && tools.aim.inReach && ['contact', 'sticker', 'paint'].includes(TOOL_BY_ID[tools.current].type) ? 'ring' : ''));
}
function interact() {
	if (!hover) return;
	if (hover.kind === 'tool') tools.pickUp(hover.id);
	else if (hover.kind === 'inter') toggleInter(hover.it);
	else if (hover.kind === 'move') { if (pushing) stopPush(); else startPush(hover.it); }
}

// ---------------------------------------------------------------- pushing the stairs and the scaffold
const YAXIS = new THREE.Vector3(0, 1, 0);
let pushing = null; let obstacles = [];
function buildObstacles() {
	// floor-standing static things a movable must not run into (XZ boxes)
	const mov = new Set(); for (const it of garage.movables) for (const c of it.colliders) mov.add(c);
	obstacles = [];
	for (const m of [...garage.colliders, ...tools.stationColliders]) {
		if (mov.has(m)) continue;
		const b = new THREE.Box3().setFromObject(m); if (b.isEmpty()) continue;
		const dx = b.max.x - b.min.x, dz = b.max.z - b.min.z;
		if (b.min.y > 0.5 || b.max.y < 0.12 || dx * dz > 25) continue;
		obstacles.push([b.min.x, b.min.z, b.max.x, b.max.z]);
	}
}
function inOBB(it, pos, rotY, x, z) {
	const dx = x - pos.x, dz = z - pos.z; const c = Math.cos(rotY), s = Math.sin(rotY);
	const lx = dx * c - dz * s - it.center.x, lz = dx * s + dz * c - it.center.z;
	return Math.abs(lx) < it.half[0] && Math.abs(lz) < it.half[1];
}
function placementOk(it, pos, rotY) {
	for (const [x, z] of footprint(it, pos, rotY)) {
		if (Math.abs(x) > 14.4 || z < -19.4 || z > 19.4) return false;
		if (Math.abs(x) < 1.87 && Math.abs(z) < 4.62) return false; // hull and running gear
		if (x > -0.62 && x < 0.62 && z > -7.05 && z < 3.65) return false; // inspection pit
		for (const o of obstacles) if (x > o[0] && x < o[2] && z > o[1] && z < o[3]) return false;
		const p = player.pos; if (pushing && Math.hypot(x - p.x, z - p.z) < 0.2) return false;
	}
	for (const other of garage.movables) {
		if (other === it) continue;
		for (const [x, z] of footprint(it, pos, rotY)) if (inOBB(other, other.group.position, other.group.rotation.y, x, z)) return false;
		for (const [x, z] of footprint(other)) if (inOBB(it, pos, rotY, x, z)) return false;
	}
	return true;
}
function startPush(it) {
	const d = it.group.position.clone().sub(player.pos); d.y = 0;
	pushing = { it, off: d.applyAxisAngle(YAXIS, -player.yaw), rel: it.group.rotation.y - player.yaw, allCols: player.colliders };
	const own = new Set(); it.group.traverse((o) => { if (o.userData.src) own.add(o); });
	player.colliders = player.colliders.filter((c) => !own.has(c));
	player.speedMul = 0.55; tools.lower(true);
	audio.oneShot('drop', it.group.position, 'metal', 0.6);
}
function stopPush() {
	if (!pushing) return;
	player.colliders = pushing.allCols; player.speedMul = 1; tools.lower(false);
	audio.oneShot('drop', pushing.it.group.position, 'metal', 0.5);
	pushing = null; saveSoon();
}
function updatePush(prevPos, prevYaw) {
	if (!pushing) return;
	if (player.mode !== 'walk' || player.pos.y > 0.3) { stopPush(); return; }
	const it = pushing.it;
	const pos = player.pos.clone().add(pushing.off.clone().applyAxisAngle(YAXIS, player.yaw)); pos.y = 0;
	const rot = player.yaw + pushing.rel;
	if (placementOk(it, pos, rot)) {
		const moved = pos.distanceTo(it.group.position) + Math.abs(rot - it.group.rotation.y);
		it.group.position.copy(pos); it.group.rotation.y = rot; it.group.updateMatrixWorld(true);
		pushing.roll = (pushing.roll || 0) + moved;
		if (pushing.roll > 0.6) { pushing.roll = 0; audio.oneShot('step', it.group.position, 'grate', 0.35); }
	} else { player.pos.copy(prevPos); player.yaw = prevYaw; player.vel.x = player.vel.z = 0; }
}
function toggleInter(it, silent = false) {
	if (!silent && player.groundObj && player.groundObj.userData.inter === it) { ui.toast(`Step off the ${it.label} first`, 'warn'); return; }
	it.isOpen = !it.isOpen;
	if (!silent) audio.oneShot(it.kind === 'hatch' ? 'hatch' : 'panel', it.pos);
	saveSoon();
}
function updateInters(dt) {
	for (const it of maus.inter) {
		const tgt = it.isOpen ? 1 : 0; if (it.t === tgt) continue;
		it.t = tgt > it.t ? Math.min(1, it.t + dt / 1.3) : Math.max(0, it.t - dt / 1.1);
		const e = it.t < 0.5 ? 2 * it.t * it.t : 1 - Math.pow(-2 * it.t + 2, 2) / 2;
		it.pivot.rotation[it.axis] = it.open * e;
	}
}

// ---------------------------------------------------------------- inspection with the flashlight
function updateInspection(dt) {
	const eye = camera.getWorldPosition(new THREE.Vector3()); const dir = camera.getWorldDirection(new THREE.Vector3());
	let active = null;
	for (const tg of inspectTags) {
		tg.obj.rotation.z = Math.sin(performance.now() * 0.0013 + tg.pos.x) * 0.06;
		if (W.inspected.has(tg.id)) continue;
		const to = tg.pos.clone().sub(eye); const d = to.length(); to.divideScalar(d);
		const ok = tools.flashLit && d < 6.5 && to.dot(dir) > 0.975 && !tools.hit(eye, to, d - 0.15);
		if (ok) { tg.t += dt; active = tg; } else tg.t = Math.max(0, tg.t - dt * 0.5);
		if (tg.t > 1.1) {
			W.inspected.add(tg.id); tg.tag.material.color.set(0x7fbf6a); tg.tag.material.emissive.set(0x0f2a08);
			ui.toast(`Inspected: ${tg.label}`); audio.oneShot('tick', null); saveSoon();
		}
	}
	if (active && !hover) ui.prompt(`Inspecting: ${active.label} ${Math.round(Math.min(1, active.t / 1.1) * 100)}%`);
	else if (!tools.flashLit && !hover && W.stage === 0) {
		for (const tg of inspectTags) if (!W.inspected.has(tg.id)) { const to = tg.pos.clone().sub(eye); if (to.length() < 5 && to.normalize().dot(dir) > 0.97) { ui.prompt(tools.owned.has('flashlight') ? '<kbd>F</kbd> Switch on the flashlight to inspect' : 'Get the flashlight from the work table to inspect'); break; } }
	}
}

// ---------------------------------------------------------------- save / load
let saveTimer = 0, savePending = false, saving = false;
function saveSoon() { savePending = true; }
async function doSave() {
	if (saving || !W.started) return; saving = true; savePending = false;
	const data = {
		v: 1, t: Date.now(), stage: W.stage, inspected: [...W.inspected], playTime: W.playTime, complete: W.complete,
		player: { pos: player.pos.toArray(), yaw: player.yaw, pitch: player.pitch },
		tools: tools.serialize(), inter: Object.fromEntries(maus.inter.map((i) => [i.id, i.isOpen])),
		movables: Object.fromEntries(garage.movables.map((it) => [it.id, [it.group.position.x, it.group.position.z, it.group.rotation.y]])),
		comps: Object.fromEntries(sys.comps.map((c) => [c.id, c.serialize()])), heavy0,
	};
	const ok = await saveGame(data); saving = false;
	if (ok) { $('saved').classList.add('show'); setTimeout(() => $('saved').classList.remove('show'), 1200); }
}
function applySave(d) {
	W.stage = d.stage || 0; W.inspected = new Set(d.inspected || []); W.playTime = d.playTime || 0; W.complete = !!d.complete; heavy0 = d.heavy0 ?? null;
	for (const c of sys.comps) if (d.comps && d.comps[c.id]) c.load(d.comps[c.id]);
	if (d.player) { player.pos.fromArray(d.player.pos); player.yaw = d.player.yaw; player.pitch = d.player.pitch; }
	tools.load(d.tools);
	for (const it of garage.movables) { const m = d.movables && d.movables[it.id]; if (m) { it.group.position.set(m[0], 0, m[1]); it.group.rotation.y = m[2]; it.group.updateMatrixWorld(true); } }
	for (const it of maus.inter) if (d.inter && d.inter[it.id]) { it.isOpen = true; it.t = 1; it.pivot.rotation[it.axis] = it.open; }
	for (const tg of inspectTags) if (W.inspected.has(tg.id)) { tg.tag.material.color.set(0x7fbf6a); tg.tag.material.emissive.set(0x0f2a08); }
	if (W.complete) { for (const l of garage.lampSpots) l.intensity *= 1.15; }
	tools._show();
}

// ---------------------------------------------------------------- input
const canvas = renderer.domElement;
function lock() { canvas.requestPointerLock && canvas.requestPointerLock(); }
document.addEventListener('pointerlockchange', () => {
	const locked = document.pointerLockElement === canvas;
	W.playing = locked;
	if (!locked && W.started && $('complete').hidden) { showMenu(); input.use = false; doSave(); }
	if (locked) { $('menu').hidden = true; $('guide').hidden = true; }
});
document.addEventListener('mousemove', (e) => { if (!W.playing) return; player.look(e.movementX, e.movementY); input._mAcc += Math.hypot(e.movementX, e.movementY); });
document.addEventListener('mousedown', (e) => { if (!W.playing) return; if (e.button === 0 && !pushing) input.use = true; if (e.button === 2 && tools.peel()) saveSoon(); });
document.addEventListener('contextmenu', (e) => { if (W.playing) e.preventDefault(); });
document.addEventListener('mouseup', (e) => { if (e.button === 0) input.use = false; });
document.addEventListener('wheel', (e) => {
	if (!W.playing) return;
	if (pushing || Math.abs(e.deltaY) < 1) return;
	tools.cycle(e.deltaY);
}, { passive: true });
const KEYMAP = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', ShiftLeft: 'run', ShiftRight: 'run', ControlLeft: 'crouch', KeyC: 'crouch' };
document.addEventListener('keydown', (e) => {
	if (!W.playing) { if (e.code === 'KeyI' && W.started && !$('guide').hidden) { $('guide').hidden = true; lock(); } return; }
	if (KEYMAP[e.code]) { input[KEYMAP[e.code]] = true; e.preventDefault(); }
	if (e.code === 'Space') { input.jump = true; e.preventDefault(); }
	if (e.code === 'KeyE') interact();
	if (e.code === 'KeyF') tools.toggleFlash();
	if (e.code === 'KeyG') { tools.drop(); saveSoon(); }
	if (e.code === 'KeyR') tools.nextDesign();
	if (e.code === 'Tab') { e.preventDefault(); $('hud').classList.toggle('compact'); }
	if (e.code === 'KeyI') { openGuide(); }
	const slot = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code); if (slot >= 0 && !pushing) tools.selectSlot(slot);
});
document.addEventListener('keyup', (e) => { if (KEYMAP[e.code]) input[KEYMAP[e.code]] = false; });
addEventListener('blur', () => { for (const k of ['f', 'b', 'l', 'r', 'run', 'crouch', 'use']) input[k] = false; });

function openGuide() {
	const list = TOOLS.filter((t) => t.type !== 'paint');
	list.splice(list.length - 1, 0, { id: 'pGrau', name: 'Spray cans (10 colours)', hint: TOOL_BY_ID.pGrau.hint, group: TOOLS.filter((t) => t.type === 'paint') });
	const where = (t) => t.group ? (t.group.some((g) => tools.owned.has(g.id)) ? 'Carried' : 'Found at: ' + STATIONS_TEXT.paint) : tools.owned.has(t.id) ? 'Carried' : tools.props[t.id].state === 'dropped' ? 'Put down somewhere in the hall' : 'Found at: ' + (STATIONS_TEXT[t.id] || '');
	$('guideList').innerHTML = `<p class="g-note">You can carry three items at once: <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> or the wheel switch hands, <kbd>G</kbd> puts the item down. Washer, hose and vacuum hang on a hose of fixed length.</p>` + list.map((t) => `<div class="g-item ${(t.group ? t.group.some((g) => tools.owned.has(g.id)) : tools.owned.has(t.id)) ? '' : 'missing'}">${icon(t.id)}<div><b>${t.name}${t.len ? ` | hose ${t.len} m` : ''}</b><p>${t.hint}</p><small>${where(t)}</small></div></div>`).join('');
	$('guide').hidden = false; document.exitPointerLock();
}

// ---------------------------------------------------------------- menu
function showMenu() {
	$('menu').hidden = false; $('hud').hidden = !W.started;
	$('btnPlay').textContent = W.started ? 'Resume' : (hasSave ? 'Continue restoration' : 'Start restoration');
	$('btnNew').hidden = !(hasSave || W.started);
	if (W.started && lastG) $('menuStatus').innerHTML = W.complete ? 'Restoration complete. Take your time and admire the Maus.' : `Restoration <b>${Math.floor(overall(lastG) * 100)}%</b> | Stage ${Math.min(W.stage + 1, 8)} of 8: ${STAGES[Math.min(W.stage, 7)].name}`;
}
let hasSave = false, saveData = null;
$('setCoat').value = settings.coat; $('setCoat').addEventListener('change', (e) => { settings.coat = e.target.value; store.set('coat', settings.coat); setBaseCoat(COL.paint, COATS[settings.coat] || COATS.grey); });
$('setQuality').value = qName; $('setSens').value = settings.sens; $('setFov').value = settings.fov; $('setVol').value = settings.vol;
$('setQuality').addEventListener('change', (e) => { store.set('quality', e.target.value); $('qualityNote').hidden = false; });
$('btnReload').addEventListener('click', async () => { await doSave(); location.reload(); });
$('setSens').addEventListener('input', (e) => { settings.sens = +e.target.value; store.set('sens', settings.sens); if (player) player.sens = settings.sens; });
$('setFov').addEventListener('input', (e) => { settings.fov = +e.target.value; store.set('fov', settings.fov); camera.fov = viewCam.fov = settings.fov; camera.updateProjectionMatrix(); viewCam.updateProjectionMatrix(); });
$('setVol').addEventListener('input', (e) => { settings.vol = +e.target.value; store.set('vol', settings.vol); audio && audio.setVolume(settings.vol); });
$('btnPlay').addEventListener('click', () => {
	audio.start(); audio.setVolume(settings.vol);
	if (!W.started) {
		W.started = true; $('hud').hidden = false;
		if (saveData) { applySave(saveData); ui.toast('Restoration progress loaded', 'info'); }
		else { ui.toast('Find the inspection flashlight on the work table by the doors', 'info', 6000); }
		tools._show();
	}
	lock();
});
$('btnNew').addEventListener('click', async () => {
	if (!confirm('Start a new restoration? Current progress on this device will be lost.')) return;
	await clearGame(); location.reload();
});
$('btnAdmire').addEventListener('click', () => { $('complete').hidden = true; lock(); });

addEventListener('resize', () => {
	renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
	camera.aspect = viewCam.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); viewCam.updateProjectionMatrix();
	particles.resize(innerHeight);
});
addEventListener('visibilitychange', () => { if (document.hidden) doSave(); });
addEventListener('pagehide', () => doSave());

// ---------------------------------------------------------------- loop
const clock = new THREE.Clock(); let time = 0; let fpsAcc = 0, fpsN = 0, fpsWarned = false;
function insideTank() { const p = player.pos; return Math.abs(p.x) < 1.62 && p.z > -3.5 && p.z < 4.35 && p.y > 0.5 && p.y < D.DECK - 0.2; }
function frame() {
	requestAnimationFrame(frame);
	const dt = Math.min(0.05, clock.getDelta()); time += dt;
	if (W.ready) {
		if (W.playing) {
			W.playTime += dt;
			input.mouseSpeed = input._mAcc / Math.max(dt, 1e-3); input._mAcc = 0;
			const prevPos = player.pos.clone(), prevYaw = player.yaw;
			player.update(dt, input);
			if (!pushing) tools.tether(dt, input);
			updatePush(prevPos, prevYaw);
			updateInteract(dt);
			updateInspection(dt);
			tools.update(dt, input, time);
			// aim readout
			if (tools.aim && tools.aim.comp.group !== 'floor') {
				const a = tools.aim; const n = a.hit.face.normal.clone().transformDirection(a.hit.object.matrixWorld); const r = a.comp.toRest(a.hit.object, a.hit.point, n);
				const L = a.comp.sample(r.p, r.n); if (L) ui.surfaceReadout(a.comp, L, tools.current, a.inReach, a.comp.stats.clean);
			} else ui.aim(null);
			updateStats(dt);
			saveTimer += dt; if (saveTimer > 25 || (savePending && saveTimer > 3)) { saveTimer = 0; doSave(); }
			fpsAcc += dt; fpsN++; if (!fpsWarned && fpsAcc > 6) { const fps = fpsN / fpsAcc; if (fps < 28 && qName !== 'low') { ui.toast('Low frame rate: try a lower graphics setting in the pause menu', 'warn', 6000); } fpsWarned = true; }
		} else {
			// idle camera drift behind the menu before starting
			if (!W.started) { const a = time * 0.05; camera.position.set(Math.sin(a) * 11 + 1, 2.6 + Math.sin(time * 0.1) * 0.3, Math.cos(a) * 11 + 1); camera.lookAt(0, 1.6, 0); }
		}
		updateInters(dt);
		particles.update(dt);
		sys.update(dt, time);
		atmo.update(time); if (grade) grade.uniforms.uTime.value = time;
		for (const f of garage.fans) f.rotation.x += dt * 5;
		dirtShared.uFlashOn.value = tools.flashLit ? 1 : 0;
		camera.getWorldPosition(dirtShared.uFlashPos.value); camera.getWorldDirection(dirtShared.uFlashDir.value);
		audio.update(camera, insideTank(), dt);
		composer.render();
	}
}

(async function main() {
	try {
		await build();
		saveData = await loadGame(); hasSave = !!(saveData && saveData.v === 1);
		if (!hasSave) saveData = null;
		await setLoad(1, 'Ready');
		W.ready = true;
		$('loading').classList.add('done'); setTimeout(() => $('loading').remove(), 700);
		showMenu();
		if (hasSave && saveData.complete) $('menuStatus').textContent = 'Restoration complete. The Maus is waiting in Workshop 3.';
		else if (hasSave) $('menuStatus').innerHTML = `Saved restoration found | Stage ${Math.min((saveData.stage || 0) + 1, 8)} of 8: ${STAGES[Math.min(saveData.stage || 0, 7)].name}`;
		else $('menuStatus').textContent = 'A neglected Panzer VIII Maus waits in Workshop 3. Restore it to its original condition.';
		frame();
	} catch (e) {
		console.error(e);
		$('loadText').textContent = 'Could not start: ' + (e && e.message ? e.message : e);
	}
})();
window.__maus = { _dbg: { updateInspection, updateStats, doSave, toggleInter, stageProgress, startPush, stopPush, updatePush, placementOk, get obstacles() { return obstacles; } }, input, get hover() { return hover; }, get lastG() { return lastG; }, get ui() { return ui; }, get sys() { return sys; }, get player() { return player; }, get tools() { return tools; }, W, get maus() { return maus; }, get garage() { return garage; }, scene, camera, renderer, THREE };
