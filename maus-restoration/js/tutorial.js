// Training yard tutorial: the hall stays shut while the player learns every cleaning and repair method
// on the armour plate outside. Each step names the method, lists the equipment (highlighted in the
// world with a beacon), tracks progress on the plate and moves on by itself. It ends at the hall doors.
import * as THREE from 'three';
import { TOOL_BY_ID } from './tools.js';
import { STEPS as REPAIR, GSTEPS } from './damage.js';
import { icon } from './ui.js';
import { tr } from './i18n.js';

const $ = (id) => document.getElementById(id);
const red = (a, b) => (a > 1e-4 ? Math.max(0, Math.min(1, 1 - b / a)) : 1);

export class Tutorial {
	constructor({ scene, tools, player, plate, repair, outdoor, doors, audio, ui }) {
		Object.assign(this, { scene, tools, player, plate, repair, outdoor, doors, audio, ui });
		this.step = 0; this.done = false; this.active = false; this.base = null; this.peakBare = 0; this.doorT = 0; this.doorOpening = false;
		this.hole = repair.jobs.find((j) => j.site === 'outdoor');
		this.gouge = repair.gouges.find((j) => j.site === 'outdoor');
		this.beacons = Array.from({ length: 4 }, () => this.makeBeacon());
		this.el = document.createElement('section'); this.el.id = 'tutor'; this.el.className = 'panel'; this.el.hidden = true;
		this.el.innerHTML = '<div class="k"><span class="tu-n"></span><span class="tu-key">Skip in the pause menu</span></div><h2 class="tu-title"></h2><p class="tu-text"></p><div class="tu-tools"></div><div class="bar"><i class="tu-bar"></i></div><p class="tu-sub"></p>';
		$('hud').appendChild(this.el);
		const P = (x, y, z) => new THREE.Vector3(x, y, z);
		this.STEPS = [
			{ id: 'walk', title: 'Welcome to Panzerwerk 3', text: 'Before the Maus, practise on the training plate. Walk to the armour plate on the display stand in front of the hall.', where: [P(0, 0, 32.4)],
				prog: () => Math.max(0, Math.min(1, 1 - (this.distTo(0, 32.6) - 1.6) / 9)), ok: () => this.distTo(0, 32.6) < 2.4 },
			{ id: 'mud', title: 'Heavy mud', text: 'Thick mud comes off with pressure. Take the <b>pressure washer</b> from its cart in the tool shelter and blast the lower half of the plate, lance 30 to 60 cm from the steel. A thin film always stays: cover it with <b>snow foam</b>, let it work for a few seconds, then wash it off.', tools: ['washer', 'foam'],
				prog: () => red(this.base.mud, this.st().mud) / 0.85 },
			{ id: 'grease', title: 'Grease and oil', text: 'Water runs off grease. Spray <b>degreaser</b> on the dark stains (top left), give it a few seconds to soak in, then scrub with the <b>detail brush</b>. Rinse what is left with the washer or the <b>water hose</b>.', tools: ['degreaser', 'brushS', 'hose'],
				prog: () => red(this.base.grease + this.base.oil, this.st().grease + this.st().oil) / 0.85 },
			{ id: 'rust', title: 'Surface rust', text: 'Flash rust sits on the top right corner. Scrub it hard with the <b>detail brush</b> until the paint shows again.', tools: ['brushS'],
				prog: () => red(this.base.rust, this.st().rust) / 0.82 },
			{ id: 'soot', title: 'Blast soot', text: 'A shell burst left soot around the impact. Water only smears it. Spray <b>soot remover gel</b>, wait until it turns grey, scrub with the <b>large brush</b>, then rinse with the <b>water hose</b>.', tools: ['sootgel', 'brushL', 'hose'],
				prog: () => red(this.base.soot, this.st().soot) / 0.85 },
			{ id: 'scorch', title: 'Burnt paint', text: 'In the centre of the burst the paint is cooked and blistered: no cleaner gets that back. Take the <b>angle grinder</b> from the repair bay and grind it off to bare steel.', tools: ['grinder'],
				prog: () => { const hs = this.hole && this.hole.stage === 0 ? this.base.holeScorch || 0 : 0; return red(this.base.scorch - hs, Math.max(0, this.st().scorch - hs)) / 0.9; }, enter: () => { this.peakBare = 0; } },
			{ id: 'prime', title: 'Prime bare steel', text: 'Bare armour steel rusts within days. Cover every bright patch with <b>red oxide primer</b> in even passes.', tools: ['primer'],
				prog: () => { const b = this.st().bare; this.peakBare = Math.max(this.peakBare, b); return this.peakBare > 1e-4 ? red(this.peakBare, b) / 0.9 : 1; } },
			{ id: 'hole', title: 'Armour piercing hit', text: '', tools: [], hole: true,
				prog: () => (this.hole ? this.hole.stage / 10 : 1) },
			{ id: 'gouge', title: 'Ricochet gouge', text: '', tools: [], gouge: true,
				prog: () => (this.gouge ? this.gouge.stage / 4 : 1) },
			{ id: 'wipe', title: 'Final wipe', text: 'Dust and water spots are all that is left. Wipe the plate down with the <b>cloth</b> until it is clean.', tools: ['cloth'],
				prog: () => Math.min(1, this.st().clean / 0.9) },
			{ id: 'door', title: 'Training complete', text: 'Well done. Open the hall doors with the <b>control box</b> to the right of the doors. The Maus is waiting inside.', where: [this.outdoor.doorBox.position.clone().setY(0)],
				prog: () => this.doors.t, ok: () => this.doors.t >= 1 },
			{ id: 'enter', title: 'Into Workshop 3', text: 'Walk into the hall. Your tools are waiting on their racks inside.', where: [P(0, 0, 17)],
				prog: () => Math.max(0, Math.min(1, (24 - this.player.pos.z) / 5)), ok: () => this.player.pos.z < 19 },
		];
	}
	st() { if (this.plate.statsDirty) this.plate.computeStats(); return this.plate.stats; }
	distTo(x, z) { return Math.hypot(this.player.pos.x - x, this.player.pos.z - z); }
	begin() {
		this.active = true; this.done = false; this.el.hidden = false;
		if (!this.base) {
			const s = this.st(); this.base = { mud: s.mud, grease: s.grease, oil: s.oil, rust: s.rust, soot: s.soot, scorch: s.scorch, holeScorch: 0 };
			// the burn ring round the hole goes with the hole's own edge grinding (step 8), not in the burnt paint step
			if (this.hole) {
				const c = this.plate; const keep = ['A', 'B', 'C', 'D', 'E'].map((k) => c[k].slice());
				this.repair.prepEdge(this.hole); c.statsDirty = true; this.base.holeScorch = Math.max(0, s.scorch - this.st().scorch);
				['A', 'B', 'C', 'D', 'E'].forEach((k, i) => { c[k].set(keep[i]); c['dirty' + k] = true; }); c.statsDirty = true; this.st();
			}
		}
		this.render(true);
	}
	finish() {
		this.active = false; this.done = true; this.el.hidden = true;
		for (const b of this.beacons) b.g.visible = false;
	}

	// ------------------------------------------------------------ beacons: a pulsing ring on the floor and an arrow above the target
	makeBeacon() {
		const g = new THREE.Group(); g.visible = false; this.scene.add(g);
		const mat = new THREE.MeshBasicMaterial({ color: 0xffb030, transparent: true, opacity: 0.85, depthWrite: false });
		const ring = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.4, 40).rotateX(-Math.PI / 2), mat); ring.position.y = 0.02; g.add(ring);
		const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 4).rotateX(Math.PI), mat); g.add(arrow);
		const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0xffc060, transparent: true, opacity: 0.35, depthWrite: false })); g.add(beam);
		for (const m of [ring, arrow, beam]) m.renderOrder = 7;
		return { g, ring, arrow, beam };
	}
	setBeacon(b, pos, top, time) {
		b.g.visible = true; b.g.position.set(pos.x, 0, pos.z);
		const s = 1 + Math.sin(time * 5) * 0.12; b.ring.scale.set(s, 1, s);
		b.arrow.position.y = top + 0.35 + Math.sin(time * 3.4) * 0.07;
		b.beam.scale.y = Math.max(0.05, top + 0.25); b.beam.visible = top > 0.4;
	}

	// ------------------------------------------------------------ panel
	stepText(S) {
		if (S.gouge) { const g = this.gouge; const st = g ? GSTEPS[Math.min(g.stage, 4)] : GSTEPS[4]; return `A round glanced off and scooped a gouge out of the face. It did not go through, so no patch: grind it clean, weld it full, grind flush, prime.<br><b>Now:</b> ${st.text}.`; }
		if (!S.hole) return S.text;
		const j = this.hole; const st = j ? REPAIR[Math.min(j.stage, 10)] : REPAIR[10];
		return `A round went straight through. Patch it like the depot does: grind, template, cut, fit, weld, grind flush, prime.<br><b>Now:</b> ${st.text}.`;
	}
	stepTools(S) {
		if (S.gouge) { const g = this.gouge; if (!g || g.stage >= 4) return []; return [GSTEPS[g.stage].tool]; }
		if (!S.hole) return S.tools || [];
		const j = this.hole; if (!j || j.stage >= 10) return [];
		const t = REPAIR[j.stage].tool; return t ? [t] : (j.stage === 4 ? ['patch'] : []);
	}
	render(force = false) {
		const S = this.STEPS[this.step]; if (!S) return;
		const key = this.step + '|' + (S.hole && this.hole ? this.hole.stage : '') + '|' + (S.gouge && this.gouge ? this.gouge.stage : '') + '|' + [...this.tools.owned].join(',');
		if (!force && key === this._key) return; this._key = key;
		this.el.querySelector('.tu-n').textContent = `Training ${this.step + 1} of ${this.STEPS.length}`;
		this.el.querySelector('.tu-title').textContent = S.title;
		this.el.querySelector('.tu-text').innerHTML = tr(this.stepText(S)); // whole sentence: Thai word order differs
		this.el.querySelector('.tu-tools').innerHTML = this.stepTools(S).map((id) => { const t = TOOL_BY_ID[id]; const held = this.tools.owned.has(id); return `<span class="tu-tool${held ? ' held' : ''}">${icon(id)}<b>${t.name}</b><i>${held ? 'in hand' : 'marked'}</i></span>`; }).join('');
	}
	update(dt, time) {
		if (!this.active) return;
		const S = this.STEPS[this.step];
		const p = Math.max(0, Math.min(1, S.prog()));
		this.el.querySelector('.tu-bar').style.width = Math.round(p * 100) + '%';
		let sub = '';
		if ((S.hole || S.gouge) && this.repair.prompt) sub = this.repair.prompt;
		if (this._sub !== sub) { this._sub = sub; this.el.querySelector('.tu-sub').innerHTML = tr(sub); } // repair prompts carry <b> markup
		this.render();
		// beacons on the equipment the step needs (not on what is already in hand), or on the target place
		const targets = [];
		for (const id of this.stepTools(S)) {
			if (this.tools.owned.has(id)) continue; const pr = this.tools.props[id]; if (!pr || pr.state === 'away') continue;
			const w = pr.obj.getWorldPosition(new THREE.Vector3()); targets.push([w, w.y]);
		}
		if (S.hole && this.hole) {
			const j = this.hole; const T = REPAIR[j.stage] ? REPAIR[j.stage].tool : null;
			if (T && this.tools.owned.has(T)) {
				const atTable = j.stage === 2 || j.stage === 3; const tb = this.tools.tables.outdoor;
				const w = atTable && tb ? tb.center.clone() : this.repair.center(j); targets.push([w, w.y]);
			}
			if (j.stage === 4 && this.tools.tables.outdoor) { const w = this.tools.tables.outdoor.center.clone(); targets.push([w, w.y]); }
		}
		if (S.gouge && this.gouge && this.gouge.stage < 4 && this.tools.owned.has(GSTEPS[this.gouge.stage].tool)) { const w = this.repair.center(this.gouge); targets.push([w, w.y]); }
		if (S.where) for (const w of S.where) targets.push([w, S.id === 'door' ? 1.6 : 0]);
		if (!targets.length && this.step >= 1 && this.step <= 9 && this.distTo(0, 32.6) > 4) targets.push([new THREE.Vector3(0, 0, 31.6), 2.0]);
		this.beacons.forEach((b, i) => { if (targets[i]) this.setBeacon(b, targets[i][0], targets[i][1], time); else b.g.visible = false; });
		// step complete
		if (S.ok ? S.ok() : p >= 1) this.next();
	}
	next() {
		const S = this.STEPS[this.step];
		this.audio.oneShot('stage', null);
		this.step++;
		if (this.step >= this.STEPS.length) { this.finish(); this.onComplete && this.onComplete(); return; }
		const N = this.STEPS[this.step]; N.enter && N.enter();
		if (S.id !== 'walk') this.ui.toast(`${S.title}: done`, 'stage', 3200);
		this.render(true); this.onStep && this.onStep(this.step);
	}
	serialize() { return { step: this.step, done: this.done, base: this.base, peakBare: this.peakBare }; }
	load(d) { if (!d) return; this.step = Math.min(d.step || 0, this.STEPS.length - 1); this.done = !!d.done; this.base = d.base || null; this.peakBare = d.peakBare || 0; }
}
