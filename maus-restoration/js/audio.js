// Procedural spatial audio with Web Audio: hall reverb, ventilation and distant machinery ambience,
// continuous tool sounds (pump, jet, splash, scrubbing, vacuum), footsteps by surface, heavy hatches.
import * as THREE from 'three';

export class Audio {
	constructor() { this.ctx = null; this.ready = false; this.vol = 0.8; this.tools = {}; this.inside = 0; this.stations = { washer: new THREE.Vector3(3.4, 0.5, 7), vacuum: new THREE.Vector3(-3.4, 0.6, -6.2) }; }
	moveStation(id, pos) { this.stations[id] = pos.clone().setY(0.5); const v = this.tools[id]; if (v && (v.pumpPan || v.motPan)) this.setPos(v.pumpPan || v.motPan, this.stations[id]); }

	start() {
		if (this.ctx) { this.ctx.resume(); return; }
		const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
		const ctx = this.ctx = new AC();
		this.master = ctx.createGain(); this.master.gain.value = this.vol;
		const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
		this.master.connect(comp).connect(ctx.destination);
		// reverb send
		this.verb = ctx.createConvolver(); this.verb.buffer = this.impulse(2.6, 2.4);
		this.verbIn = ctx.createGain(); this.verbIn.gain.value = 0.45;
		this.verbIn.connect(this.verb).connect(this.master);
		// world bus (muffled when inside the tank)
		this.world = ctx.createBiquadFilter(); this.world.type = 'lowpass'; this.world.frequency.value = 18000;
		this.world.connect(this.master); this.world.connect(this.verbIn);
		this.noiseBuf = this.noise(3, 'white'); this.brownBuf = this.noise(4, 'brown'); this.pinkBuf = this.noise(3, 'pink');
		this.ambience();
		this.ready = true;
	}
	setVolume(v) { this.vol = v; if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }

	noise(sec, kind) {
		const ctx = this.ctx; const n = Math.floor(ctx.sampleRate * sec); const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0);
		let last = 0, b0 = 0, b1 = 0, b2 = 0;
		for (let i = 0; i < n; i++) {
			const w = Math.random() * 2 - 1;
			if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
			else if (kind === 'pink') { b0 = 0.997 * b0 + w * 0.029591; b1 = 0.985 * b1 + w * 0.032534; b2 = 0.95 * b2 + w * 0.048056; d[i] = (b0 + b1 + b2 + w * 0.05) * 1.8; }
			else d[i] = w;
		}
		return b;
	}
	impulse(sec, decay) {
		const ctx = this.ctx; const n = Math.floor(ctx.sampleRate * sec); const b = ctx.createBuffer(2, n, ctx.sampleRate);
		for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) { const t = i / n; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay) * (i < 400 ? i / 400 : 1); } }
		return b;
	}
	panner(pos, ref = 2, roll = 1.2, max = 60) {
		const p = this.ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = roll; p.maxDistance = max;
		if (pos) this.setPos(p, pos);
		return p;
	}
	setPos(p, v) { const t = this.ctx.currentTime; if (p.positionX) { p.positionX.setTargetAtTime(v.x, t, 0.02); p.positionY.setTargetAtTime(v.y, t, 0.02); p.positionZ.setTargetAtTime(v.z, t, 0.02); } else p.setPosition(v.x, v.y, v.z); }
	loop(buf, rate = 1) { const s = this.ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.loopStart = Math.random(); s.start(0, Math.random() * buf.duration); return s; }

	ambience() {
		const ctx = this.ctx;
		// ventilation fans on the west wall
		for (const z of [-8, 8]) {
			const s = this.loop(this.brownBuf, 1); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 220; f.Q.value = 0.7;
			const g = ctx.createGain(); g.gain.value = 0.22; const p = this.panner(new THREE.Vector3(-14.6, 7.2, z), 3, 1);
			s.connect(f).connect(g).connect(p).connect(this.world);
			const hum = ctx.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 49 + Math.random(); const hf = ctx.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.value = 180; const hg = ctx.createGain(); hg.gain.value = 0.03;
			hum.connect(hf).connect(hg).connect(p); hum.start();
		}
		// room tone
		{ const s = this.loop(this.pinkBuf, 0.5); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; const g = ctx.createGain(); g.gain.value = 0.05; s.connect(f).connect(g).connect(this.world); }
		// distant machinery behind the north wall: low hum and a slow press thump
		{
			const p = this.panner(new THREE.Vector3(-6, 3, -32), 8, 1);
			const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = 37; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 120; const g = ctx.createGain(); g.gain.value = 0.05;
			o.connect(f).connect(g).connect(p).connect(this.world); o.start();
			const thump = () => {
				if (!this.ctx) return; const t = ctx.currentTime;
				const oo = ctx.createOscillator(); oo.frequency.setValueAtTime(70, t); oo.frequency.exponentialRampToValueAtTime(38, t + 0.25);
				const gg = ctx.createGain(); gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(0.35, t + 0.01); gg.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
				oo.connect(gg).connect(p); oo.start(t); oo.stop(t + 0.6);
				const s = ctx.createBufferSource(); s.buffer = this.noiseBuf; const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 900; nf.Q.value = 3; const ng = ctx.createGain(); ng.gain.setValueAtTime(0.05, t + 0.02); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
				s.connect(nf).connect(ng).connect(p); s.start(t, Math.random() * 2, 0.5);
				setTimeout(thump, 2600 + Math.random() * 3500);
			};
			setTimeout(thump, 3000);
		}
		// birds and wind outside the windows
		{
			const p = this.panner(new THREE.Vector3(16, 6, 0), 4, 1.5);
			const w = this.loop(this.pinkBuf, 0.25); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 600; f.Q.value = 0.5; const g = ctx.createGain(); g.gain.value = 0.03; w.connect(f).connect(g).connect(p).connect(this.world);
			const chirp = () => {
				if (!this.ctx) return; const t = ctx.currentTime; const base = 2800 + Math.random() * 1600; const n = 2 + (Math.random() * 4 | 0);
				for (let i = 0; i < n; i++) { const o = ctx.createOscillator(); o.type = 'sine'; const tt = t + i * 0.12; o.frequency.setValueAtTime(base, tt); o.frequency.exponentialRampToValueAtTime(base * (1.3 + Math.random() * 0.3), tt + 0.06); const gg = ctx.createGain(); gg.gain.setValueAtTime(0.0001, tt); gg.gain.exponentialRampToValueAtTime(0.025, tt + 0.01); gg.gain.exponentialRampToValueAtTime(0.0001, tt + 0.09); o.connect(gg).connect(p); o.start(tt); o.stop(tt + 0.1); }
				setTimeout(chirp, 3000 + Math.random() * 9000);
			};
			setTimeout(chirp, 2000);
		}
	}

	update(camera, inside, dt) {
		if (!this.ready) return;
		const L = this.ctx.listener; const p = camera.getWorldPosition(new THREE.Vector3()); const f = camera.getWorldDirection(new THREE.Vector3()); const u = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
		const t = this.ctx.currentTime;
		if (L.positionX) { L.positionX.setTargetAtTime(p.x, t, 0.02); L.positionY.setTargetAtTime(p.y, t, 0.02); L.positionZ.setTargetAtTime(p.z, t, 0.02); L.forwardX.setTargetAtTime(f.x, t, 0.02); L.forwardY.setTargetAtTime(f.y, t, 0.02); L.forwardZ.setTargetAtTime(f.z, t, 0.02); L.upX.setTargetAtTime(u.x, t, 0.02); L.upY.setTargetAtTime(u.y, t, 0.02); L.upZ.setTargetAtTime(u.z, t, 0.02); }
		else { L.setPosition(p.x, p.y, p.z); L.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z); }
		this.inside += ((inside ? 1 : 0) - this.inside) * Math.min(1, dt * 3);
		this.world.frequency.setTargetAtTime(18000 - this.inside * 17200, t, 0.1);
		this.verbIn.gain.setTargetAtTime(0.45 - this.inside * 0.3, t, 0.1);
	}

	// ------------------------------------------------------------ continuous tool voices
	voice(id) {
		if (this.tools[id]) return this.tools[id];
		const ctx = this.ctx; const v = { out: ctx.createGain(), hitPan: this.panner(null, 1.5, 1.1), hit: ctx.createGain(), on: false };
		v.out.gain.value = 0; v.hit.gain.value = 0;
		v.out.connect(this.master); v.out.connect(this.verbIn);
		v.hitPan.connect(this.world); v.hit.connect(v.hitPan);
		const src = (buf, rate) => this.loop(buf, rate);
		const filt = (type, f, q = 1) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
		if (id === 'washer' || id === 'hose') {
			const jet = src(this.noiseBuf, 1); const jf = filt('highpass', id === 'washer' ? 2500 : 1200); const jg = ctx.createGain(); jg.gain.value = id === 'washer' ? 0.35 : 0.2; jet.connect(jf).connect(jg).connect(v.out);
			const spl = src(this.noiseBuf, 0.9); const sf = filt('bandpass', id === 'washer' ? 1800 : 1100, 0.6); spl.connect(sf).connect(v.hit);
			v.splashF = sf;
			if (id === 'washer') {
				v.pumpPan = this.panner(this.stations.washer, 2, 1); v.pump = ctx.createGain(); v.pump.gain.value = 0;
				const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 96; const o2 = ctx.createOscillator(); o2.type = 'square'; o2.frequency.value = 48;
				const pf = filt('lowpass', 420); const lfo = ctx.createOscillator(); lfo.frequency.value = 16; const lg = ctx.createGain(); lg.gain.value = 0.25; lfo.connect(lg).connect(v.pump.gain);
				o.connect(pf); o2.connect(pf); pf.connect(v.pump).connect(v.pumpPan).connect(this.world); o.start(); o2.start(); lfo.start();
			}
		} else if (id === 'foam' || id === 'degreaser' || id === 'sootgel') {
			const s = src(this.noiseBuf, 1); const f = filt('bandpass', id === 'foam' ? 3500 : 5200, 0.8); const g = ctx.createGain(); g.gain.value = 0.18;
			const lfo = ctx.createOscillator(); lfo.frequency.value = id === 'foam' ? 23 : 3; const lg = ctx.createGain(); lg.gain.value = id === 'foam' ? 0.06 : 0.17; lfo.connect(lg).connect(g.gain); lfo.start();
			s.connect(f).connect(g).connect(v.out);
			const spl = src(this.pinkBuf, 1.3); const sf = filt('bandpass', 2500, 0.7); spl.connect(sf).connect(v.hit);
		} else if (id === 'brushL' || id === 'brushS' || id === 'cloth' || id === 'polish') {
			const s = src(this.noiseBuf, 1); const f = filt('bandpass', id === 'brushL' ? 3000 : id === 'brushS' ? 4500 : id === 'cloth' ? 1400 : 900, id.startsWith('brush') ? 1.2 : 0.6);
			v.env = ctx.createGain(); v.env.gain.value = 0; s.connect(f).connect(v.env).connect(v.hit);
			v.rate = id === 'brushL' ? 13 : id === 'brushS' ? 13 : 7;
		} else if (id === 'grinder') {
			// motor whine and the disc on steel
			const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 205; const o2 = ctx.createOscillator(); o2.type = 'square'; o2.frequency.value = 410;
			const f = filt('bandpass', 1900, 2.5); const g = ctx.createGain(); g.gain.value = 0.05; o.connect(f); o2.connect(f); f.connect(g).connect(v.out); o.start(); o2.start();
			const s = src(this.noiseBuf, 1); const sf = filt('highpass', 3200); const sg = ctx.createGain(); sg.gain.value = 0.12; s.connect(sf).connect(sg).connect(v.out);
			const s2 = src(this.noiseBuf, 0.8); const s2f = filt('bandpass', 2600, 0.9); s2.connect(s2f).connect(v.hit);
		} else if (id === 'plasma') {
			const s = src(this.noiseBuf, 1); const f = filt('bandpass', 4200, 0.7); const g = ctx.createGain(); g.gain.value = 0.22; s.connect(f).connect(g).connect(v.out);
			const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = 100; const of = filt('lowpass', 900); const og = ctx.createGain(); og.gain.value = 0.04; o.connect(of).connect(og).connect(v.out); o.start();
			const s2 = src(this.noiseBuf, 0.7); const s2f = filt('bandpass', 1500, 0.8); s2.connect(s2f).connect(v.hit);
		} else if (id === 'welder') {
			// MIG crackle: noise chopped by a fast irregular gate
			const s = src(this.noiseBuf, 1); const f = filt('bandpass', 3000, 0.6); const gate = ctx.createGain(); gate.gain.value = 0.15;
			const l1 = ctx.createOscillator(); l1.type = 'square'; l1.frequency.value = 37; const l2 = ctx.createOscillator(); l2.type = 'square'; l2.frequency.value = 53;
			const lg = ctx.createGain(); lg.gain.value = 0.12; l1.connect(lg); l2.connect(lg); lg.connect(gate.gain); l1.start(); l2.start();
			s.connect(f).connect(gate).connect(v.hit);
			const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 120; const of = filt('lowpass', 500); const og = ctx.createGain(); og.gain.value = 0.03; o.connect(of).connect(og).connect(v.out); o.start();
		} else if (id === 'crane' || id === 'door') {
			// electric hoist / door drive: low motor hum, gearbox whine, rumble
			const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = id === 'crane' ? 58 : 46; const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = id === 'crane' ? 690 : 520;
			const f = filt('lowpass', 420); const g = ctx.createGain(); g.gain.value = 0.5; o.connect(f).connect(g).connect(v.hit); o.start();
			const g2 = ctx.createGain(); g2.gain.value = 0.05; o2.connect(g2).connect(v.hit); o2.start();
			const s = src(this.brownBuf, 1); const sf = filt('lowpass', 300); const sg = ctx.createGain(); sg.gain.value = 0.8; s.connect(sf).connect(sg).connect(v.hit);
			v.hitPan.refDistance = 6;
		} else if (id === 'vacuum') {
			v.motPan = this.panner(this.stations.vacuum, 2, 1); v.mot = ctx.createGain(); v.mot.gain.value = 0;
			const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 185; const o2 = ctx.createOscillator(); o2.type = 'sawtooth'; o2.frequency.value = 372; const f = filt('lowpass', 1400);
			o.connect(f); o2.connect(f); f.connect(v.mot).connect(v.motPan).connect(this.world); o.start(); o2.start();
			const s = src(this.noiseBuf, 1); const sf = filt('highpass', 1800); const sg = ctx.createGain(); sg.gain.value = 0.25; s.connect(sf).connect(sg).connect(v.out);
			const s2 = src(this.pinkBuf, 1.5); const s2f = filt('bandpass', 2200, 1.4); s2.connect(s2f).connect(v.hit);
		}
		this.tools[id] = v; return v;
	}
	tool(id, on, hitPos = null, amount = 0, contact = true) {
		if (!this.ready) return;
		if (!on && !this.tools[id]) return;
		const v = this.voice(id); const t = this.ctx.currentTime;
		const spray = id === 'washer' || id === 'hose' || id === 'foam' || id === 'degreaser' || id === 'sootgel';
		v.out.gain.setTargetAtTime(on ? (spray ? 1 : id === 'vacuum' ? 0.8 : id === 'grinder' || id === 'plasma' || id === 'welder' ? 1 : 0) : 0, t, on ? 0.03 : 0.08);
		if (v.pump) v.pump.gain.setTargetAtTime(on ? 0.35 : 0, t, on ? 0.15 : 0.6);
		if (v.mot) v.mot.gain.setTargetAtTime(on ? 0.12 : 0, t, on ? 0.2 : 0.5);
		if (hitPos) this.setPos(v.hitPan, hitPos);
		const hv = on && hitPos ? (spray ? 0.9 : 0.7) : 0;
		v.hit.gain.setTargetAtTime(hv * (0.7 + Math.min(1, amount * 40) * 0.6), t, 0.05);
		if (v.env) { // scrubbing strokes
			if (on && contact && hitPos) { const ph = (t * v.rate) % 1; v.env.gain.setTargetAtTime(0.15 + 0.6 * Math.abs(Math.sin(ph * Math.PI)), t, 0.015); } else v.env.gain.setTargetAtTime(0, t, 0.05);
		}
	}

	// ------------------------------------------------------------ one-shots
	oneShot(kind, pos, surface = 'concrete', vol = 1) {
		if (!this.ready) return;
		const ctx = this.ctx; const t = ctx.currentTime;
		const out = pos ? this.panner(pos instanceof THREE.Vector3 ? pos : new THREE.Vector3(pos.x, pos.y, pos.z), 1.5, 1.2) : ctx.createGain();
		out.connect(pos ? this.world : this.master); if (!pos) out.connect(this.verbIn);
		const burst = (f0, q, dur, gain, type = 'bandpass', start = 0) => {
			const s = ctx.createBufferSource(); s.buffer = this.noiseBuf; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = f0; f.Q.value = q;
			const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t + start); g.gain.exponentialRampToValueAtTime(gain, t + start + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + start + dur);
			s.connect(f).connect(g).connect(out); s.start(t + start, Math.random() * 2, dur + 0.05);
		};
		const tone = (freq, dur, gain, type = 'sine', start = 0, slide = 1) => {
			const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t + start); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(freq * slide, t + start + dur);
			const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t + start); g.gain.exponentialRampToValueAtTime(gain, t + start + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + start + dur);
			o.connect(g).connect(out); o.start(t + start); o.stop(t + start + dur + 0.05);
		};
		const v = vol;
		switch (kind) {
			case 'step':
				if (surface === 'metal') { burst(1800, 2, 0.06, 0.25 * v); tone(420 + Math.random() * 80, 0.18, 0.05 * v, 'triangle'); tone(1130 + Math.random() * 200, 0.12, 0.025 * v, 'sine'); burst(160, 1, 0.08, 0.3 * v, 'lowpass'); }
				else if (surface === 'grate') { burst(2600, 3, 0.05, 0.2 * v); burst(900, 4, 0.12, 0.12 * v); tone(680, 0.1, 0.03 * v, 'square'); }
				else if (surface === 'wood') { burst(500, 1.5, 0.07, 0.3 * v); }
				else { burst(1200, 0.8, 0.05, 0.22 * v); burst(140, 1, 0.07, 0.35 * v, 'lowpass'); }
				break;
			case 'land': burst(120, 1, 0.2, 0.7, 'lowpass'); if (surface === 'metal') { tone(240, 0.4, 0.12, 'triangle'); tone(610, 0.3, 0.05); } break;
			case 'rung': tone(880 + Math.random() * 60, 0.25, 0.06, 'triangle'); burst(2000, 3, 0.04, 0.12); break;
			case 'climb': burst(300, 1, 0.25, 0.4, 'lowpass'); if (surface === 'metal') { tone(310, 0.5, 0.08, 'triangle'); tone(770, 0.35, 0.04); } burst(2500, 1, 0.2, 0.06); break;
			case 'hatch': {
				const pts = [[92, 1.6, 0.45], [151, 1.2, 0.3], [233, 0.9, 0.2], [377, 0.7, 0.1], [611, 0.5, 0.05]];
				for (const [f, d, g] of pts) tone(f * (0.95 + Math.random() * 0.1), d, g * 0.5, 'sine', 0.55);
				burst(160, 1, 0.3, 0.8, 'lowpass', 0.55);
				const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(55, t); o.frequency.linearRampToValueAtTime(90, t + 0.5);
				const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 8; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
				o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + 0.6);
				break;
			}
			case 'panel': {
				for (const [f, d, g] of [[140, 0.9, 0.3], [260, 0.7, 0.18], [520, 0.5, 0.08]]) tone(f, d, g * 0.5, 'sine', 0.45);
				burst(220, 1, 0.25, 0.6, 'lowpass', 0.45); burst(3000, 2, 0.4, 0.05);
				break;
			}
			case 'pickup': burst(1500, 1, 0.08, 0.15); tone(660, 0.08, 0.04, 'triangle'); break;
			case 'drop': burst(400, 1, 0.12, 0.35, 'lowpass'); tone(300, 0.15, 0.05, 'triangle'); break;
			case 'equip': burst(2200, 1.5, 0.06, 0.08); break;
			case 'click': tone(1800, 0.03, 0.08, 'square'); break;
			case 'drip': tone(1400 + Math.random() * 900, 0.08, 0.03 * v, 'sine', 0, 0.6); break;
			case 'chime': tone(660, 0.6, 0.08, 'sine'); tone(990, 0.8, 0.06, 'sine', 0.12); break;
			case 'stage': tone(523, 0.9, 0.08, 'triangle'); tone(659, 0.9, 0.07, 'triangle', 0.14); tone(784, 1.2, 0.07, 'triangle', 0.28); break;
			case 'tick': tone(1240, 0.05, 0.05, 'sine'); break;
			case 'tack': burst(3500, 0.9, 0.12, 0.25); burst(800, 1, 0.08, 0.15, 'lowpass'); break;
			case 'clunk': burst(180, 1, 0.3, 0.8, 'lowpass'); tone(95, 0.5, 0.2, 'triangle'); tone(240, 0.3, 0.06, 'triangle'); break;
			case 'chain': for (let i = 0; i < 6; i++) { tone(1800 + Math.random() * 1400, 0.05, 0.03, 'triangle', i * 0.07); } burst(2600, 2, 0.05, 0.4); break;
			case 'applause': for (let i = 0; i < 240; i++) { const st = Math.random() * 5.2; const env = Math.min(1, st / 0.8) * Math.min(1, (5.4 - st) / 1.6); burst(1100 + Math.random() * 2600, 1.1, 0.03 + Math.random() * 0.03, 0.05 * env * v, 'bandpass', st); } break;
			case 'horn': tone(330, 0.9, 0.09, 'square'); tone(415, 0.9, 0.07, 'square'); break;
			case 'stick': burst(900, 0.8, 0.05, 0.12, 'lowpass'); burst(2600, 1.2, 0.04, 0.04); break;
			case 'peel': burst(3200, 0.7, 0.08, 0.22); break;
		}
	}
}
