// Kit service helpers: hit boxes on the hose units (E reels a hose in), the reset buttons on the wall
// that put every tool back, and the finder that shows a tool through walls until it is picked up.
import * as THREE from 'three';
import { TOOLS, TOOL_BY_ID } from './tools.js';
import { Rope } from './rope.js';

const HIDDEN = new THREE.MeshBasicMaterial({ visible: false });

// one invisible box around each hose unit of each site
export function buildReelTargets(scene, tools) {
	const out = [];
	for (const S of Object.values(tools.sites)) for (const t of TOOLS) {
		const u = t.line && S.st[t.line]; if (!u) continue;
		const o = u.outlet || u.pos;
		const m = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.2, 0.85), HIDDEN);
		m.position.set((u.pos.x + o.x) / 2, Math.max(0.6, o.y), (u.pos.z + o.z) / 2);
		m.userData.reel = t.id; m.userData.unit = u; scene.add(m); out.push(m);
	}
	return out;
}
// hover text for a hose unit, or '' when there is nothing to reel in
export function reelText(tools, u) {
	const id = u.reel; const p = tools.props[id];
	if (tools.lineSt(id) !== u.unit || p.state === 'station' || p.state === 'away') return '';
	if (p.state === 'reeling') return `Reeling in the ${TOOL_BY_ID[id].name}...`;
	return `<kbd>E</kbd> Reel in the ${TOOL_BY_ID[id].name}`;
}

// wall-mounted reset station: yellow box, red mushroom button, sign
function signTex(lines) {
	const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
	g.fillStyle = '#1f2427'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#e8a714'; g.lineWidth = 6; g.strokeRect(4, 4, 248, 120);
	g.fillStyle = '#e8a714'; g.textAlign = 'center'; g.font = 'bold 34px Arial';
	lines.forEach((l, i) => g.fillText(l, 128, 52 + i * 40));
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function buildResetButtons(scene) {
	const spots = [
		{ site: 'garage', pos: new THREE.Vector3(-14.95, 0, -3.15), rotY: Math.PI / 2 },
		{ site: 'outdoor', pos: new THREE.Vector3(-16.94, 0, 32.1), rotY: Math.PI / 2 },
	];
	const yellow = new THREE.MeshStandardMaterial({ color: 0xe0a414, roughness: 0.55, metalness: 0.2 });
	const dark = new THREE.MeshStandardMaterial({ color: 0x23282b, roughness: 0.6, metalness: 0.4 });
	const red = new THREE.MeshStandardMaterial({ color: 0xc41d12, roughness: 0.35, emissive: 0x3a0402 });
	const sign = new THREE.MeshBasicMaterial({ map: signTex(['WERKZEUG', 'ZURÜCK']) });
	const out = [];
	for (const s of spots) {
		const g = new THREE.Group(); g.position.copy(s.pos); g.rotation.y = s.rotY; scene.add(g);
		const box = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.12), yellow); box.position.set(0, 1.35, 0.06); g.add(box);
		const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 24), dark); ring.rotation.x = Math.PI / 2; ring.position.set(0, 1.33, 0.135); g.add(ring);
		const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.05, 24), red); btn.rotation.x = Math.PI / 2; btn.position.set(0, 1.33, 0.17); g.add(btn);
		const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.18), sign); pl.position.set(0, 1.64, 0.005); g.add(pl);
		for (const m of [box, ring, btn]) { m.castShadow = true; m.userData.resetBtn = s.site; out.push(m); }
		btn.userData.press = 0; s.btn = btn;
	}
	out.spots = spots;
	return out;
}
export function animateResetButtons(list, dt) {
	for (const s of list.spots) { const b = s.btn; b.userData.press = Math.max(0, b.userData.press - dt * 3); b.position.z = 0.17 - Math.sin(Math.min(1, b.userData.press) * Math.PI) * 0.025; }
}
export function pressReset(list, site) { const s = list.spots.find((x) => x.site === site); if (s) s.btn.userData.press = 1; }

// finder: the chosen tool glows through walls and a marker floats above it until it is picked up
export class Finder {
	constructor(scene) {
		this.scene = scene; this.id = null; this.t = 0;
		this.mat = new THREE.MeshBasicMaterial({ color: 0xffb21e, transparent: true, opacity: 0.6, depthTest: false, depthWrite: false });
		this.group = new THREE.Group(); this.group.renderOrder = 20; scene.add(this.group);
		const cone = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 16), this.mat); cone.rotation.x = Math.PI; cone.renderOrder = 20;
		this.marker = cone; this.group.add(cone);
		this.ghosts = new THREE.Group(); this.group.add(this.ghosts);
		this.group.visible = false;
	}
	// returns false when it cannot be shown (in hand already, or not in the game yet)
	start(id, tools) {
		const p = tools.props[id]; if (!p || p.state === 'away') return false;
		this.stop(); this.id = id; this.tools = tools;
		p.obj.updateMatrixWorld(true);
		p.obj.traverse((m) => {
			if (!m.isMesh || !m.geometry) return;
			const g = new THREE.Mesh(m.geometry, this.mat); g.renderOrder = 20; g.matrixAutoUpdate = false; g.userData.src = m; this.ghosts.add(g);
		});
		this.group.visible = true; return true;
	}
	stop() { this.id = null; this.group.visible = false; this.ghosts.clear(); }
	// distance and direction text for the HUD, or '' when nothing is being searched
	update(dt, camera) {
		if (!this.id) return '';
		const p = this.tools.props[this.id];
		if (p.state === 'held' || p.state === 'away') { this.stop(); return ''; }
		this.t += dt;
		for (const g of this.ghosts.children) g.matrix.copy(g.userData.src.matrixWorld);
		const c = new THREE.Box3().setFromObject(p.obj).getCenter(new THREE.Vector3());
		this.marker.position.set(c.x, c.y + 0.45 + Math.sin(this.t * 4) * 0.06, c.z);
		this.mat.opacity = 0.45 + Math.sin(this.t * 5) * 0.2;
		const d = camera.getWorldPosition(new THREE.Vector3()).distanceTo(c);
		const sc = Math.max(1, d / 6); this.marker.scale.setScalar(sc);
		return `Finding: ${TOOL_BY_ID[this.id].name} | ${d.toFixed(0)} m`;
	}
}

// hoses lying on the hall floor (compressor air line, water line): same tube as the tool hoses, laid once
export function buildFloorHoses(scene) {
	const red = new THREE.MeshStandardMaterial({ color: 0x8a1a12, roughness: 0.6, metalness: 0.05 });
	const black = new THREE.MeshStandardMaterial({ color: 0x1d1d1d, roughness: 0.7, metalness: 0.05 });
	const runs = [
		{ mat: red, r: 0.012, pts: [[13.65, 0.45, 3.9], [13.5, 0.3, 4.1], [13.1, 0.03, 4.0], [12.7, 0.012, 3.4], [12.75, 0.012, 2.6], [12.5, 0.012, 1.5], [12.2, 0.012, -1.0], [12.8, 0.012, -2.4]] },
		{ mat: black, r: 0.015, pts: [[9.6, 0.015, 10.4], [10.5, 0.015, 8.5], [12.8, 0.015, 7.2], [13.4, 0.015, 6.6]] },
	];
	const out = [];
	for (const run of runs) {
		const curve = new THREE.CatmullRomCurve3(run.pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.3);
		const len = curve.getLength(); const seg = 0.25; const n = Math.max(2, Math.ceil(len / seg) + 1);
		const R = new Rope({ len, seg, radius: run.r, material: run.mat, cast: () => null });
		R.n = n; for (let i = 0; i < n; i++) { const v = curve.getPointAt(i / (n - 1)); v.y = Math.max(v.y, run.r); R.set(i, v.x, v.y, v.z); }
		R.mesh.castShadow = false; R.draw(); scene.add(R.mesh); out.push(R);
	}
	return out;
}
