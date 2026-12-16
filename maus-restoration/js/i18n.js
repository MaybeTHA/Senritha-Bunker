// Language: English is written in the code, Thai comes from the dictionary in lang-th.js.
// tr() translates a whole string: an exact entry first, then entries with {placeholders}, whose
// captured parts are translated again (tool names inside a sentence). A MutationObserver runs every
// text change in the page through tr(), so most UI needs no change at the call site; rich HTML
// (sentences with <b> inside) is translated whole where it is built.
import { TH } from './lang-th.js';

const KEY = 'maus.lang';
const auto = () => ((navigator.language || '').toLowerCase().startsWith('th') ? 'th' : 'en');
export let LANG = (() => { try { return localStorage.getItem(KEY) || auto(); } catch { return auto(); } })();
const listeners = [];
export const onLang = (f) => listeners.push(f);

// compile placeholder entries once: "Hose at full length ({n} m)" -> /^Hose at full length \((.+?) m\)$/
const patterns = [];
for (const [k, v] of Object.entries(TH)) {
	if (!k.includes('{')) continue;
	const names = [];
	const src = k.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{(\w+)\}/g, (_, a) => { names.push(a); return '([\\s\\S]+?)'; });
	patterns.push({ re: new RegExp('^' + src + '$'), names, v, lit: k.replace(/\{\w+\}/g, '').length, html: k.includes('<') });
}
patterns.sort((a, b) => b.lit - a.lit); // most specific first: "{a} of {b}" is tried last
const cache = new Map();
export function tr(s, vars) {
	if (vars) { let r = LANG === 'th' && TH[s] !== undefined ? TH[s] : s; return r.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : '')); }
	if (LANG !== 'th' || !s) return s;
	const hit = cache.get(s); if (hit !== undefined) return hit;
	let out = TH[s];
	if (out === undefined) {
		// keep the surrounding white space, translate the core: exactly, then by pattern
		const w = /^(\s*)([\s\S]*?)(\s*)$/.exec(s); const core = w[2];
		let c = core !== s ? TH[core] : undefined;
		if (c === undefined) {
			const isHtml = core.includes('<'); // markup: only keys written with markup; the text pieces are done one by one
			for (const p of patterns) {
				if (isHtml && !p.html) continue;
				const m = p.re.exec(core); if (!m) continue;
				c = p.v.replace(/\{(\w+)\}/g, (_, k) => { const i = p.names.indexOf(k); return i >= 0 ? tr(m[i + 1]) : ''; });
				break;
			}
		}
		if (c !== undefined) out = w[1] + c + w[3];
	}
	if (out === undefined) out = s;
	if (cache.size > 4000) cache.clear();
	cache.set(s, out); return out;
}

// ---- page text
const ORIG = new WeakMap(); // text node -> { en: its English text, out: what we last put there }
let busy = false;
function doNode(n) {
	if (n.nodeType === 3) {
		const v = n.nodeValue; if (!v || !v.trim()) return;
		if (n.parentElement && n.parentElement.closest('[data-notr]')) return;
		let rec = ORIG.get(n);
		// changed by the game since we last wrote it: that is the new English
		if (!rec || v !== rec.out) { rec = { en: v, out: v }; ORIG.set(n, rec); }
		const want = tr(rec.en); rec.out = want; if (want !== v) n.nodeValue = want;
	} else if (n.nodeType === 1) {
		if (n.closest && n.closest('[data-notr]')) return;
		for (const c of n.childNodes) doNode(c);
	}
}
export function translateTree(root = document.body) { busy = true; doNode(root); busy = false; }

let obs = null;
export function startI18n() {
	document.documentElement.lang = LANG;
	translateTree();
	obs = new MutationObserver((list) => {
		if (busy) return; busy = true;
		for (const m of list) {
			if (m.type === 'characterData') doNode(m.target);
			else for (const n of m.addedNodes) doNode(n);
		}
		busy = false;
	});
	obs.observe(document.body, { childList: true, subtree: true, characterData: true });
}
export function setLang(l) {
	if (l === LANG) return;
	LANG = l; cache.clear(); try { localStorage.setItem(KEY, l); } catch { /* private mode */ }
	document.documentElement.lang = l;
	translateTree();
	for (const f of listeners) f(l);
}
