// Guide Book (I): everything the player may forget, in tabs. Tools carry a Find button that makes the
// tool glow through walls until it is picked up. Text is written in both languages here.
import { TOOLS, TOOL_BY_ID } from './tools.js';
import { STEPS as REPAIR, GSTEPS } from './damage.js';
import { icon } from './ui.js';
import { LANG, tr } from './i18n.js';

const L = (en, th) => (LANG === 'th' ? th : en);
const key = (k) => `<kbd>${k}</kbd>`;

const DIRT = [
	{ n: ['Mud', 'โคลน'], how: ['Pressure washer first, lance 30 to 60 cm from the steel. A stubborn film stays: foam it, wait a few seconds, then scrub with a brush or wash it off.', 'ใช้เครื่องฉีดน้ำแรงดันสูงก่อน ให้หัวฉีดห่างเหล็ก 30 ถึง 60 ซม. คราบดื้อที่เหลือ: พ่นโฟม รอไม่กี่วินาที แล้วขัดด้วยแปรงหรือฉีดล้างออก'], tools: ['washer', 'foam', 'brushL'] },
	{ n: ['Dust', 'ฝุ่น'], how: ['Outside: the washer or the hose. Inside the tank: the vacuum, then the cloth.', 'ภายนอก: เครื่องฉีดน้ำหรือสายยาง ภายในรถ: เครื่องดูดฝุ่น แล้วเช็ดด้วยผ้า'], tools: ['vacuum', 'cloth', 'hose'] },
	{ n: ['Grease and oil', 'จาระบีและน้ำมัน'], how: ['Water runs off it. Spray degreaser (or foam), let it soak a few seconds, scrub with the detail brush, then rinse or wipe.', 'น้ำไหลผ่านไปเฉยๆ พ่นน้ำยาขจัดคราบมัน (หรือโฟม) ทิ้งให้ซึมไม่กี่วินาที ขัดด้วยแปรงเล็ก แล้วล้างน้ำหรือเช็ด'], tools: ['degreaser', 'brushS', 'hose'] },
	{ n: ['Rust', 'สนิม'], how: ['Scrub hard with a brush. The small detailing brush is the strongest, the large brush covers big plates.', 'ขัดแรงๆ ด้วยแปรง แปรงเล็กได้ผลแรงที่สุด แปรงใหญ่เหมาะกับแผ่นใหญ่'], tools: ['brushS', 'brushL'] },
	{ n: ['Blast soot', 'เขม่าระเบิด'], how: ['Water only smears it. Spray soot remover gel, wait until it turns grey, scrub with a brush, rinse with water.', 'น้ำทำให้เลอะอย่างเดียว พ่นเจลขจัดเขม่า รอจนเป็นสีเทา ขัดด้วยแปรง แล้วล้างน้ำ'], tools: ['sootgel', 'brushL', 'hose'] },
	{ n: ['Burnt paint', 'สีไหม้'], how: ['No cleaner brings it back. Grind it off to bare steel with the angle grinder, then prime the steel.', 'น้ำยาใดๆ ก็เอาคืนไม่ได้ ใช้เครื่องเจียเจียออกจนถึงเนื้อเหล็ก แล้วพ่นรองพื้น'], tools: ['grinder', 'primer'] },
	{ n: ['Bare steel', 'เหล็กเปลือย'], how: ['Bare armour rusts within days. Cover every bright patch with red oxide primer in even passes.', 'เกราะเปลือยขึ้นสนิมได้ในไม่กี่วัน พ่นรองพื้นกันสนิมทับทุกจุดที่เป็นเหล็กเงาให้สม่ำเสมอ'], tools: ['primer'] },
	{ n: ['Ricochet gouge', 'รอยกระสุนเด้ง'], how: ['A round glanced off and scooped a shiny dent out of the armour, with splashes of molten steel around it. Grind it clean, fill it with weld, grind flush, prime. Details in the Repair tab.', 'กระสุนกระทบแล้วเด้งออก ทิ้งรอยบุ๋มเงาบนเกราะและหยดเหล็กหลอมรอบๆ เจียให้สะอาด เชื่อมเติมให้เต็ม เจียให้เรียบ แล้วรองพื้น ดูรายละเอียดในแท็บซ่อม'], tools: ['grinder', 'welder', 'primer'] },
	{ n: ['Water spots', 'คราบน้ำ'], how: ['Left after washing. Wipe with the cloth or buff with metal polish.', 'เหลือหลังล้าง เช็ดด้วยผ้าหรือขัดด้วยน้ำยาขัดเงา'], tools: ['cloth', 'polish'] },
	{ n: ['Final shine', 'ขัดเงาสุดท้าย'], how: ['Only on clean, dry paint: buff hull, turret and gun with metal polish.', 'ใช้กับสีที่สะอาดและแห้งเท่านั้น: ขัดตัวถัง ป้อมปืน และปืนด้วยน้ำยาขัดเงาโลหะ'], tools: ['polish'] },
];
const REPAIR_TIPS = {
	grind: ['Grinder on the torn edge until it is bright all round.', 'จ่อเครื่องเจียที่ขอบรูจนเงาทั้งรอบ'],
	template: ['Hold the template kit on the hole until the outline is traced.', 'ถือชุดแบบทาบที่รูจนทาบรอยครบ'],
	mark: ['Carry the template to the cutting table and aim at the stock plate.', 'ถือแบบทาบไปที่โต๊ะตัดแล้วเล็งที่แผ่นเหล็ก'],
	cut: ['Plasma torch on the line; follow it all the way round. If you stop, carry on from the spark.', 'จ่อหัวตัดพลาสมาบนเส้นแล้วไล่ให้ครบรอบ ถ้าหยุดให้ต่อจากจุดประกายไฟ'],
	take: ['Pick the cut patch up from the table.', 'หยิบแผ่นปะที่ตัดแล้วจากโต๊ะ'],
	fit: ['Hold the patch over its own hole and click.', 'ทาบแผ่นปะบนรูของมันแล้วคลิก'],
	tack: ['Welder on each of the four tack marks.', 'จ่อปืนเชื่อมที่จุดเชื่อมยึดทั้งสี่จุด'],
	weld: ['Run the seam all the way round, starting where the bead ends.', 'เดินแนวเชื่อมให้รอบ เริ่มตรงที่แนวเชื่อมค้างไว้'],
	flush: ['Grind the bead flat.', 'เจียแนวเชื่อมให้เรียบ'],
	prime: ['Prime the bright steel until it is evenly red.', 'พ่นรองพื้นบนเหล็กเงาจนแดงสม่ำเสมอ'],
};

const GTIPS = {
	ggrind: ['Grinder on the gouge until the torn lip is gone and the scoop is bright.', 'จ่อเครื่องเจียที่รอยบุ๋มจนขอบที่ปลิ้นหายและในรอยเงาสะอาด'],
	gfill: ['Welder on the gouge: hold it until the beads fill the whole scoop.', 'จ่อปืนเชื่อมที่รอยบุ๋มค้างไว้จนแนวเชื่อมเต็มรอย'],
	gflush: ['Grind the weld down flat with the armour face.', 'เจียแนวเชื่อมลงจนเรียบเสมอผิวเกราะ'],
	gprime: ['Prime the bright steel until it is evenly red.', 'พ่นรองพื้นบนเหล็กเงาจนแดงสม่ำเสมอ'],
};

export class GuideBook {
	constructor({ tools, finder, stages, stationsText, stationsOut, ui, onFind }) {
		Object.assign(this, { tools, finder, stages, stationsText, stationsOut, ui, onFind });
		this.tab = 'tools';
		this.el = document.getElementById('guideList');
		this.el.addEventListener('click', (e) => {
			const t = e.target.closest('[data-tab]'); if (t) { this.tab = t.dataset.tab; this.render(); return; }
			const f = e.target.closest('[data-find]'); if (f) this.find(f.dataset.find);
			const s = e.target.closest('[data-stopfind]'); if (s) { this.finder.stop(); this.render(); }
		});
	}
	find(id) {
		const p = this.tools.props[id];
		if (!p || p.state === 'away') return;
		if (p.state === 'held') { this.ui.toast(tr('Already in your hand'), 'info', 2000); return; }
		this.finder.start(id, this.tools);
		this.ui.toast(tr('Look for the glowing {name}', { name: tr(TOOL_BY_ID[id].name) }), 'info', 3000);
		this.onFind && this.onFind(id);
	}
	where(t) {
		const tools = this.tools; const out = tools.site === 'outdoor';
		const ST = out ? { ...this.stationsText, ...this.stationsOut } : this.stationsText;
		const inHall = (id) => out && !this.stationsOut[id];
		if (t.group) {
			if (t.group.some((g) => tools.owned.has(g.id))) return tr('Carried');
			return inHall('paint') ? tr('Inside the hall: {x}', { x: tr(this.stationsText.paint) }) : tr('Found at: {x}', { x: tr(this.stationsText.paint) });
		}
		const p = tools.props[t.id];
		if (tools.owned.has(t.id)) return tr('Carried');
		if (p.state === 'reeling') return tr('Being reeled in');
		if (p.state === 'dropped') return tr(out ? 'Put down somewhere in the yard' : 'Put down somewhere in the hall');
		if (inHall(t.id)) return tr('Inside the hall: {x}', { x: tr(this.stationsText[t.id] || '') });
		return tr('Found at: {x}', { x: tr(ST[t.id] || '') });
	}
	render() {
		const tabs = [['tools', L('Tools', 'เครื่องมือ')], ['dirt', L('Dirt and damage', 'คราบและความเสียหาย')], ['repair', L('Hole and gouge repair', 'ซ่อมรูและรอยบุ๋ม')], ['crane', L('Crane', 'เครน')], ['job', L('Job and inspections', 'งานและการตรวจ')], ['keys', L('Controls', 'ปุ่มควบคุม')]];
		const head = `<nav class="gb-tabs">${tabs.map(([id, n]) => `<button data-tab="${id}" class="${id === this.tab ? 'on' : ''}">${n}</button>`).join('')}</nav>`;
		this.el.innerHTML = head + `<div class="gb-body">${this['tab_' + this.tab]()}</div>`;
	}
	tab_tools() {
		const T = this.tools;
		const list = TOOLS.filter((t) => (t.type !== 'paint' || t.id === 'primer') && t.id !== 'patch');
		list.splice(list.length - 1, 0, { id: 'pGrau', name: 'Spray cans (10 colours)', hint: TOOL_BY_ID.pGrau.hint, group: TOOLS.filter((t) => t.type === 'paint' && t.id !== 'primer') });
		const fid = this.finder.id;
		const note = `<p class="g-note">${L(`You can carry three items: ${key(1)} ${key(2)} ${key(3)} or the wheel switch hands, ${key('G')} puts one down. Press <b>Find</b> and the tool glows through walls until you pick it up. Hoses: ${key('E')} on the hose unit reels the hose and the gun back in. The yellow button on the wall puts every tool back.`, `ถือของได้สามชิ้น: ${key(1)} ${key(2)} ${key(3)} หรือล้อเมาส์สลับมือ ${key('G')} วางของ กด <b>ตามหา</b> แล้วเครื่องมือจะเรืองแสงทะลุผนังจนกว่าจะหยิบ เครื่องมือมีสาย: กด ${key('E')} ที่ฐานเพื่อม้วนสายและหัวกลับ ปุ่มเหลืองบนผนังเก็บเครื่องมือทุกชิ้นเข้าที่`)}</p>`;
		return note + `<div class="gb-grid">${list.map((t) => {
			const id = t.group ? (t.group.find((g) => !T.owned.has(g.id)) || t.group[0]).id : t.id;
			const owned = t.group ? t.group.some((g) => T.owned.has(g.id)) : T.owned.has(t.id);
			const st = T.props[id] && T.props[id].state;
			const btn = owned || st === 'away' ? '' : fid === id ? `<button class="gb-find on" data-stopfind="1">${tr('Stop')}</button>` : `<button class="gb-find" data-find="${id}">${tr('Find')}</button>`;
			return `<div class="g-item ${owned ? '' : 'missing'}">${icon(t.id)}<div><b>${tr(t.name)}${t.len ? ` | ${L('hose', 'สาย')} ${t.len} ${L('m', 'ม.')}` : ''}</b><p>${tr(t.hint)}</p><small>${this.where(t)}</small></div>${btn}</div>`;
		}).join('')}</div>`;
	}
	tab_dirt() {
		return `<p class="g-note">${L('Aim at any surface: the readout under the crosshair names the dirt on it and what to use next.', 'เล็งที่ผิวใดก็ได้: ข้อมูลใต้เป้าเล็งจะบอกชนิดคราบและสิ่งที่ต้องใช้ต่อ')}</p>` +
			DIRT.map((d) => `<div class="gb-row"><h4>${L(...d.n)}</h4><p>${L(...d.how)}</p><div class="gb-tools">${d.tools.map((id) => `<span>${icon(id)}${tr(TOOL_BY_ID[id].name)}</span>`).join('')}</div></div>`).join('');
	}
	tab_repair() {
		return `<p class="g-note">${L('Armour piercing holes are patched in ten steps. The repair bay (cutting table, plasma, welder, grinder, template, primer) is on the east side of the hall, and on the east side of the training yard.', 'รูจากกระสุนเจาะเกราะต้องปะสิบขั้นตอน โซนซ่อม (โต๊ะตัด พลาสมา เครื่องเชื่อม เครื่องเจีย แบบทาบ รองพื้น) อยู่ฝั่งตะวันออกของโรงซ่อม และฝั่งตะวันออกของลานฝึก')}</p><ol class="gb-steps">` +
			REPAIR.filter((s) => s.id !== 'done').map((s) => `<li><b>${tr(s.text)}</b>${s.tool ? ` <span class="gb-t">${icon(s.tool)}${tr(TOOL_BY_ID[s.tool].name)}</span>` : ''}<p>${L(...REPAIR_TIPS[s.id])}</p></li>`).join('') + '</ol>' +
			`<p class="g-note">${L('Ricochet gouges did not go through: no patch is needed. The scoop is filled with weld in four steps.', 'รอยกระสุนเด้งไม่ทะลุเกราะ จึงไม่ต้องปะแผ่น ใช้การเชื่อมเติมรอยบุ๋มสี่ขั้นตอน')}</p><ol class="gb-steps">` +
			GSTEPS.filter((s) => s.id !== 'done').map((s) => `<li><b>${tr(s.text)}</b> <span class="gb-t">${icon(s.tool)}${tr(TOOL_BY_ID[s.tool].name)}</span><p>${L(...GTIPS[s.id])}</p></li>`).join('') + '</ol>';
	}
	tab_crane() {
		const pts = L(
			['Walk to the crane control desk behind the tank and press E.', 'Pick a job: lift the hull onto stands, lift the turret off, or pull a track off. The crane drives over the load and lowers the rigging.', 'Hook every sling onto its marked lifting eye with E (for a track: drive out the master pin first, then hook the clamp).', 'Check the safety list: nobody on or under the tank, the stairs and the scaffold pushed clear.', 'Back at the desk press Start lift.', 'Tracks come off only while the hull stands on its stands; refit both tracks before lowering the hull.'],
			['เดินไปที่โต๊ะควบคุมเครนหลังรถถังแล้วกด E', 'เลือกงาน: ยกตัวถังขึ้นขาตั้ง ยกป้อมปืนออก หรือถอดสายพาน เครนจะเคลื่อนไปเหนือของแล้วหย่อนสลิงลง', 'กด E เกี่ยวสลิงทุกเส้นเข้ากับหูยกที่ทำเครื่องหมาย (สายพาน: ตอกสลักหลักออกก่อน แล้วเกี่ยวตัวหนีบ)', 'ตรวจรายการความปลอดภัย: ไม่มีคนบนหรือใต้รถถัง ดันบันไดและนั่งร้านออกให้พ้น', 'กลับไปที่โต๊ะแล้วกด เริ่มยก', 'ถอดสายพานได้เฉพาะตอนตัวถังอยู่บนขาตั้ง และต้องใส่สายพานทั้งสองข้างคืนก่อนวางตัวถังลง']);
		return `<p class="g-note">${L('Bridge crane 2 (250 t) lifts the Maus for access to the belly, the running gear and the fighting compartment.', 'เครนสะพาน 2 (250 ตัน) ยก Maus เพื่อเข้าถึงใต้ท้อง ช่วงล่าง และห้องรบ')}</p><ol class="gb-steps">${pts.map((p) => `<li>${p}</li>`).join('')}</ol>`;
	}
	tab_job() {
		const st = this.stages.map((s, i) => `<li><b>${i + 1}. ${tr(s.name)}</b><p>${tr(s.desc)}</p></li>`).join('');
		const ins = L(
			'Hauptmann Weber inspects every 15 minutes of working time. Each visit needs at least 5% more progress, or a finished stage. Work above 5% is carried over: do 7% and the next visit starts at 2% of 5%. A missed target lowers the final rating (S to D), the work goes on either way. The contract and the inspection log are in the pause menu.',
			'ร้อยเอกเวเบอร์ตรวจงานทุก 15 นาทีของเวลาทำงาน แต่ละครั้งต้องคืบหน้าเพิ่มอย่างน้อย 5% หรือจบหนึ่งขั้นงาน ส่วนที่เกิน 5% จะยกไปครั้งถัดไป: ทำได้ 7% ครั้งถัดไปจะเริ่มที่ 2% จาก 5% ถ้าไม่ถึงเป้าจะลดคะแนนสุดท้าย (S ถึง D) แต่งานยังทำต่อได้ สัญญาจ้างและบันทึกการตรวจอยู่ในเมนูหยุดชั่วคราว');
		return `<p class="g-note">${ins}</p><ol class="gb-stages">${st}</ol>`;
	}
	tab_keys() {
		const rows = [
			[key('W') + key('A') + key('S') + key('D'), L('Move', 'เดิน')], [key('Shift'), L('Run', 'วิ่ง')], [key('Ctrl'), L('Crouch', 'ย่อตัว')],
			[key('Space'), L('Climb up, jump, let go of a ladder', 'ปีนขึ้น กระโดด ปล่อยบันได')], [key('E'), L('Pick up, open, push, use, reel a hose in', 'หยิบ เปิด ดัน ใช้ ม้วนสายเก็บ')],
			[key('LMB'), L('Use the tool in hand', 'ใช้เครื่องมือในมือ')], [key('1') + key('2') + key('3'), L('Switch hands (or the wheel)', 'สลับมือ (หรือล้อเมาส์)')],
			[key('G'), L('Put the item down (on its rack when close)', 'วางของ (เข้าชั้นถ้าอยู่ใกล้)')], [key('F'), L('Flashlight', 'ไฟฉาย')],
			[key('R') + ' ' + key('RMB'), L('Next sticker, peel a sticker', 'สติกเกอร์ถัดไป ลอกสติกเกอร์')], [key('Tab'), L('Progress details', 'รายละเอียดความคืบหน้า')],
			[key('I'), L('This guide book', 'สมุดคู่มือนี้')], [key('Esc'), L('Pause menu, settings, language', 'เมนูหยุด ตั้งค่า ภาษา')],
		];
		return `<div class="gb-keys">${rows.map(([k, t]) => `<div>${k}<span>${t}</span></div>`).join('')}</div>`;
	}
}
