import { tr } from './i18n.js';
// HUD: current stage, restoration tracker, tool hotbar, crosshair prompts, surface readout, toasts.
import { TOOL_BY_ID } from './tools.js';
import { CH_NAMES } from './dirt.js';

const $ = (id) => document.getElementById(id);
const ICONS = {
	washer: '<path d="M3 14h7l2-3h4"/><path d="M16 11h5"/><path d="M8 14v5"/><path d="M21 9l1-1M21 13l1 1M21 11h1.5"/>',
	hose: '<path d="M4 18c0-4 3-6 6-6h3"/><path d="M13 10h4l2 2-2 2h-4z"/><path d="M14 14l-1 4"/>',
	foam: '<rect x="7" y="10" width="7" height="10" rx="2"/><path d="M10 10V7h6"/><circle cx="19" cy="5" r="1.4"/><circle cx="21" cy="8" r="1"/>',
	brushL: '<path d="M4 20L14 10"/><rect x="12" y="4" width="9" height="5" rx="1" transform="rotate(45 16.5 6.5)"/><path d="M17 14l3 3M19 12l3 3"/>',
	brushS: '<path d="M5 19l8-8"/><path d="M13 11l3-3 3 3-3 3z"/><path d="M17 14l2 2"/>',
	cloth: '<path d="M5 7c3-2 5 1 8-1s5 0 6 1v10c-1-1-3-2-6 0s-5-1-8 1z"/>',
	polish: '<ellipse cx="12" cy="15" rx="7" ry="3"/><path d="M5 15v-3c0-1.7 3-3 7-3s7 1.3 7 3v3"/><path d="M16 5l1 2 2 1-2 1-1 2-1-2-2-1 2-1z"/>',
	vacuum: '<path d="M6 4l9 12"/><path d="M12 16h8v3h-8z"/><path d="M6 4c-2 0-3 2-2 4"/>',
	degreaser: '<path d="M9 9h6v11H9z"/><path d="M10 9V6h5l2 2"/><path d="M19 6l2-1M19 9h2"/>',
	flashlight: '<path d="M4 15l7-7 5 5-7 7z"/><path d="M11 8l4-4 5 5-4 4"/><path d="M18 3l1-1M21 6l1-1"/>',
	paint: '<rect x="8" y="8" width="8" height="13" rx="1.5"/><path d="M10 8V5h4v3"/><path d="M12 5V3h2"/><path d="M18 3l2-1M18 5h3M18 7l2 1"/>',
	stickers: '<path d="M5 4h11l3 3v13H5z"/><path d="M16 4v3h3"/><path d="M9 11h6M12 8v6"/><circle cx="12" cy="17" r="1.2"/>',
	sootgel: '<path d="M8 10h7v10H8z"/><path d="M9 10V7h5l3 2"/><path d="M11 14c0 1 1 2 1 3M14 13c0 1 0 2-1 3"/><path d="M19 8l2-1M19 11h2"/>',
	grinder: '<path d="M3 13h10l2-2h4v4h-4l-2-2"/><circle cx="8" cy="18" r="3.5"/><path d="M8 13v1.5"/><path d="M12 20l1 1.5M4 20l-1 1.5"/>',
	template: '<path d="M4 4h16v16H4z"/><path d="M12 7c3 0 5 2 5 5s-2 5-5 5-5-2-5-5 2-5 5-5z" stroke-dasharray="2 2"/>',
	plasma: '<path d="M4 20l7-7"/><path d="M11 13l3-3 3 3-3 3z"/><path d="M17 13l3 3M18 11l3-1M15 17l1 3"/>',
	welder: '<path d="M3 21l8-8"/><path d="M11 13l2-6 5 5-6 2"/><path d="M16 4l1-2M19 7l2-1M14 3l-1-1"/>',
	patch: '<path d="M6 8c2-3 10-3 12 0s3 8 0 10-10 2-12 0-2-7 0-10z"/><circle cx="12" cy="13" r="2" stroke-dasharray="1.5 1.5"/>',
	primer: '<rect x="8" y="8" width="8" height="13" rx="1.5"/><path d="M10 8V5h4v3"/><path d="M8 13h8"/><path d="M18 3l2-1M18 5h3"/>',
	crane: '<path d="M3 4h18"/><path d="M8 4v3h4V4"/><path d="M10 7v6"/><path d="M8 13h4l-1 3a2 2 0 1 1-2-2"/>',
};
export const icon = (id) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICONS[id] || (TOOL_BY_ID[id] && TOOL_BY_ID[id].type === 'paint' ? ICONS.paint : '')}</svg>`;

export class UI {
	constructor() {
		this.hotbar = $('hotbar'); this.toasts = $('toasts');
		this.hotbar.innerHTML = [1, 2, 3].map((k) => `<div class="slot" data-k="${k}"><span class="key">${k}</span><i class="ic"></i><span class="nm"></span><b class="sw"></b></div>`).join('');
		this.slots = [...this.hotbar.children];
		this.groupRows = {};
		this._last = {};
	}
	// three hand slots: item ids or null; active is the slot in use
	setHands(slots, active, t, design) {
		slots.forEach((id, i) => {
			const el = this.slots[i]; const tt = id && TOOL_BY_ID[id];
			el.classList.toggle('owned', !!tt); el.classList.toggle('on', i === active);
			el.querySelector('.ic').innerHTML = tt ? icon(id) : '';
			el.querySelector('.nm').textContent = tt ? tt.short : 'Empty';
			const sw = el.querySelector('.sw'); sw.style.background = tt && tt.color ? `rgb(${tt.color.map((v) => Math.round(v * 255)).join(',')})` : ''; sw.hidden = !(tt && tt.color);
		});
		const free = slots.filter((x) => !x).length;
		$('toolName').innerHTML = t ? `<b>${t.name}${design ? ': ' + design.name : ''}</b><span>${t.hint}</span>` : `<b>Hand ${active + 1} free</b><span>${free === 3 ? 'Pick up items with E: up to three at a time' : 'Switch hands with 1, 2, 3 or the mouse wheel'}</span>`;
		$('toolName').classList.remove('fade'); clearTimeout(this._tn); this._tn = setTimeout(() => $('toolName').classList.add('fade'), 4500);
	}
	setGroups(groups) {
		const ul = $('groups');
		if (!ul.children.length) {
			ul.innerHTML = groups.map((g) => `<li data-g="${g.id}"><span>${g.label}</span><i class="bar"><i></i></i><b>0%</b></li>`).join('');
			for (const li of ul.children) this.groupRows[li.dataset.g] = li;
		}
		for (const g of groups) {
			const li = this.groupRows[g.id]; const p = Math.floor(g.clean * 100 + 1e-6);
			if (this._last[g.id] !== p) { li.querySelector('b').textContent = p + '%'; li.querySelector('.bar i').style.width = p + '%'; li.classList.toggle('done', p >= 100); this._last[g.id] = p; }
		}
	}
	setOverall(v) { const p = Math.floor(v * 100 + 1e-6); if (this._last.overall !== p) { $('overall').textContent = p + '%'; $('overallBar').style.width = p + '%'; this._last.overall = p; } }
	setStage(i, total, st, prog, extra = '') {
		$('stageN').textContent = i + 1; $('stageT').textContent = total; $('stageName').textContent = st.name; $('stageDesc').innerHTML = st.desc + (extra ? `<em>${extra}</em>` : '');
		$('stageBar').style.width = Math.round(Math.min(1, prog) * 100) + '%';
	}
	prompt(text) { const el = $('prompt'); if (this._p !== text) { el.innerHTML = tr(text || ''); el.classList.toggle('show', !!text); this._p = text; } }
	aim(info) {
		const el = $('aim');
		if (!info) { if (this._a) { el.classList.remove('show'); this._a = null; } return; }
		const key = info.html; if (this._a === key) return; this._a = key; el.innerHTML = info.html; el.classList.add('show');
	}
	crosshair(state) { $('cross').className = state || ''; }
	toast(msg, kind = 'ok', ms = 3600) {
		const el = document.createElement('div'); el.className = 'toast ' + kind; el.textContent = tr(msg); this.toasts.appendChild(el);
		requestAnimationFrame(() => el.classList.add('in'));
		setTimeout(() => { el.classList.remove('in'); setTimeout(() => el.remove(), 400); }, ms);
		while (this.toasts.children.length > 4) this.toasts.firstChild.remove();
	}
	surfaceReadout(comp, layers, toolId, inReach, pct) {
		const names = [];
		const [mud, dust, gr, oil, rust, res, wet, foam, pol, deg, soot = 0, scorch = 0, gel = 0, bare0 = 0, painted = 0] = layers;
		const bare = bare0 * (1 - painted);
		const show = [[11, scorch], [10, soot], [0, mud], [4, rust], [2, gr], [3, oil], [1, dust], [5, res], [13, bare]];
		for (const [i, v] of show) if (v > 0.06) names.push(`<span class="ly l${i}">${CH_NAMES[i]} ${Math.round(v * 100)}%</span>`);
		let hint = '';
		if (scorch > 0.12) hint = toolId === 'grinder' ? 'Burnt paint: keep grinding until bare steel shows' : 'Burnt paint: grind it back to bare steel with the angle grinder';
		else if (soot > 0.12 && gel < 0.1) hint = toolId === 'washer' || toolId === 'hose' ? 'Soot: water alone smears it. Spray soot remover gel first' : 'Soot: spray soot remover gel, let it work, then scrub';
		else if (soot > 0.12 && gel >= 0.1) hint = 'Gel is working: scrub with a brush, then rinse with water';
		else if (bare > 0.12) hint = toolId === 'primer' ? 'Bare steel: cover it with an even coat' : 'Bare steel: prime it with red oxide primer before it rusts';
		else if (mud > 0.3 && (toolId === 'washer' || toolId === 'hose')) hint = mud < 0.45 ? 'Stubborn mud: foam it, then scrub with a brush' : '';
		else if ((gr > 0.15 || oil > 0.15) && deg < 0.1 && foam < 0.1) hint = 'Grease: apply degreaser or foam first';
		else if ((gr > 0.15 || oil > 0.15) && (deg > 0.1 || foam > 0.1)) hint = 'Loosened: scrub, wipe or rinse it off';
		else if (rust > 0.1) hint = 'Rust: scrub with a brush, the detail brush is strongest';
		else if (dust > 0.15 && comp.group === 'interior') hint = 'Dust: vacuum or wipe';
		else if (res > 0.1) hint = 'Water spots: wipe or polish';
		else if (Math.max(mud, dust, gr, oil, rust) < 0.06 && pol < 0.5 && wet < 0.3 && ['hull', 'turret', 'gun'].includes(comp.group)) hint = 'Clean and dry: ready for polish';
		else if (wet > 0.35) hint = 'Wet';
		if (comp.narrow && toolId === 'brushL') hint = 'Tight space: the small brush works better here';
		const html = `<div class="ah"><b>${comp.label}</b><span>${Math.floor(pct * 100)}%</span></div>${names.length ? `<div class="ls">${names.join('')}</div>` : '<div class="ls clean">Clean</div>'}${hint ? `<div class="hint">${hint}</div>` : ''}${inReach ? '' : '<div class="far">Out of reach</div>'}`;
		this.aim({ html });
	}
}
