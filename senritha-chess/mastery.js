/* Awakening (Mastery): quests in three phases that wake a king's power bit by bit. The first king is Void Monarch (v).
   app.js hands over what is needed through init and calls end (a game is over), back (moves were taken back) and told (the end window is open).
   Everything else is here: the quests, what is saved, the page, and the "All hail" scene at the bottom of this file. */
window.Mastery=(()=>{
'use strict';
const KEY='chess.mastery',$$=(s,r=document)=>[...r.querySelectorAll(s)];
let H=null; /* what app.js gave: G the game, me() our side, foe() the bot's level or 0 for a person, sfx() the sounds or null when they are off, pc(t,l) a piece's picture, toast */

/* ---------- The quests: n is the goal, f what one game (its tally, below) adds ---------- */
const PH={v:[
  {name:'The Forgotten',say:'You struck my name from every stone. I counted the strokes.',
    gain:'เบี้ย ม้า บิชอป และเรือ ตื่นเป็น Awakened Void ในร่างของตัวเอง',
    q:[{t:'ชนะ 3 เกม',n:3,f:g=>+g.win},
      {t:'เลือกหมากเป็น Void 6 ครั้ง',n:6,f:g=>g.mark},
      {t:'สร้าง Void Knight หรือปลุกหมาก 5 ตัว',n:5,f:g=>g.forge}]},
  {name:'Sharpened Hatred',say:'A seal is only a whetstone, once you give it enough years.',
    gain:'ทหารจ้างทั้ง 19 แบบตื่นได้ด้วย และมี Void พร้อมกันได้ 3 ตัว',
    q:[{t:'ปลดผนึกราชา 5 ครั้ง',n:5,f:g=>g.unseal},
      {t:'กินศัตรู 15 ตัวด้วยหมากที่ตื่นแล้วหรือ Void Knight',n:15,f:g=>g.kill},
      {t:'ชนะบอทระดับ 3 ขึ้นไป 3 เกม',n:3,f:g=>+(g.win&&g.foe>=3)}]},
  {name:'Kneel',say:'I ask no forgiveness. Only that your knees remember the floor.',
    gain:'Void Army: หมากทุกตัวตื่นพร้อมกัน 3 ตา เรียกแล้วไม่เสียตา พร้อมมงกุฎ Ruler และฉายาของราชา',
    q:[{t:'ชนะบอทระดับ 5 โดยไม่ย้อนตาเลยทั้งเกม',n:1,f:g=>+(g.win&&g.foe>=5&&!g.undos)},
      {t:'ชนะ 1 เกมที่ปลุกหมากได้ครบ 3 แบบ',n:1,f:g=>+(g.win&&g.kinds.size>=3)}]},
]};
const KING={v:'Void Monarch'},TITLE=['Ruler','of','the','Void','Kingdom'],ROM=['I','II','III']; /* the title comes in word by word; the page keeps it back until it is earned */

/* ---------- Saved on this device: per king {lv phases done, q counts of the phase now, on the switch, hail the scene has played, look the Ruler's crown and title are worn (the prize of phase III),
   done the last games credited: {id, lv, d what each quest got, up it finished a phase}} ---------- */
let mem=null,lost=false; /* stand in when the browser keeps nothing */
const raw=()=>{let a=null;if(lost)a=mem;else try{a=JSON.parse(localStorage.getItem(KEY))}catch(e){}return a&&typeof a==='object'&&!Array.isArray(a)?a:{}};
const int=(x,lo,hi)=>Math.max(lo,Math.min(hi,Math.floor(+x)||0));
function get(k){
  let x=raw()[k];if(!x||typeof x!=='object')x={};
  const lv=int(x.lv,0,3),q=Array.isArray(x.q)?x.q:[];
  return{lv,q:lv<3?PH[k][lv].q.map((y,i)=>int(q[i],0,y.n)):[],on:x.on!==false,look:x.look!==false,hail:!!x.hail,
    done:(Array.isArray(x.done)?x.done:[]).filter(e=>e&&typeof e.id==='string'&&Array.isArray(e.d)).slice(-12)};
}
function put(k,s){
  const a=raw();a[k]=s;mem=a;
  try{localStorage.setItem(KEY,JSON.stringify(a))}catch(e){lost=true}
}

/* ---------- One game's tally, read back from its list of moves when it ends: what was undone is no longer in the list, and a reload loses nothing ---------- */
function tally(G,me,foe){
  const C=window.Chess,w=me==='w',ours=p=>!!p&&p!=='{'&&C.isW(p)===w,theirs=p=>!!p&&p!=='{'&&C.isW(p)!==w;
  const awk=(st,q)=>!!(C.awk&&q>=0&&st.board[q]&&C.awk(st,q)),up=(st,q)=>q>=0&&!!st.board[q]&&(C.typ(st.board[q])==='v'||awk(st,q)); /* up: Awakened, or a Void Knight */
  const count=st=>st.board.reduce((n,p)=>n+(theirs(p)?1:0),0),S=G.hist.map(h=>C.fromFEN(h.fen,G.v));S.push(G.st);
  const t={win:G.over.winner===me,foe,undos:G.undos|0,mark:0,forge:0,unseal:0,kill:0,kinds:new Set()};
  if(C.awk)for(const st of S)st.board.forEach((p,q)=>{if(ours(p)&&awk(st,q))t.kinds.add(C.typ(p))});
  G.hist.forEach((h,i)=>{
    const m=h.move,f=m.flag||'-',a=S[i],b=S[i+1];
    if(a.kx[me].l!==2&&b.kx[me].l===2)t.unseal++;
    if(h.mover!==me)return;
    if(f==='z')t.mark++;
    const was=C.typ(m.piece)==='v'||awk(a,m.from);
    if(!was&&f!=='u'&&!ours(a.board[m.to])&&ours(b.board[m.to])&&up(b,m.to))t.forge++; /* the piece that moved turned into one where it landed */
    /* a hit that something survived (j a second life, d the monarch, B a flag, or it still stands there) is not a kill */
    const x=m.captured,q=m.capSq>=0?m.capSq:m.to;
    if(was&&x&&x!=='{'&&!'djB'.includes(f)&&(C.typ(x)==='m'||!theirs(b.board[q])))t.kill+=Math.max(1,count(a)-count(b));
  });
  return t;
}
/* the king whose quests this game counts for: ours, against a bot of level 2 or more or a person online; never two on one device, two bots, a lesson or three kings */
function kingOf(G,me,foe){
  if(!G.over||!G.st||!G.v||!G.v.kd||G.v.trio||G.v.horde||G.mode!=='bot'&&G.mode!=='team'||foe&&foe<2)return null;
  const k=G.st.kx&&G.st.kx[me]&&G.st.kx[me].t;return PH[k]?k:null;
}
/* a game's own name, so that it is credited once. An online game replayed after a lost connection gets a new mid, so its moves name it */
function gameId(G){
  if(G.mid&&G.mode!=='team')return G.mid;
  let h=2166136261;for(const c of G.start+G.hist.map(x=>window.Chess.uid(x.move)).join())h=Math.imul(h^c.codePointAt(0),16777619);
  return'm'+(h>>>0).toString(36)+G.hist.length;
}
const gid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);

let news=null; /* what the game that has just ended gave: {k, quests finished, up, rows [text, now, goal, gained] of the phase} */
function end(){
  news=null;
  try{
    const G=H.G,me=H.me(),foe=H.foe(),k=kingOf(G,me,foe);if(!k)return;
    const s=get(k),id=gameId(G);if(s.lv>=3||s.done.some(e=>e.id===id))return;
    const g=tally(G,me,foe),Q=PH[k][s.lv].q,d=Q.map((q,i)=>Math.min(q.n-s.q[i],q.f(g))),quests=[];
    d.forEach((n,i)=>{s.q[i]+=n;if(n&&s.q[i]===Q[i].n)quests.push(Q[i].t)});
    const up=Q.every((q,i)=>s.q[i]>=q.n);
    s.done.push({id,lv:s.lv,d,up});if(up){s.lv++;s.q=s.lv<3?PH[k][s.lv].q.map(()=>0):[]}
    put(k,s);news={k,quests,up:up?s.lv:0,rows:up?[]:Q.map((q,i)=>[q.t,s.q[i],q.n,d[i]])};
  }catch(e){console.error('Mastery',e)} /* a fault here must not spoil the end of a game */
}
/* moves of a finished game were taken back: so is what it gave, until it ends again. A phase it finished stays, and then the game gives no more */
function back(){
  news=null;
  try{
    const G=H.G,id=gameId(G);
    for(const k in PH){
      const s=get(k),i=s.done.findIndex(e=>e.id===id),e=s.done[i];if(!e||e.up)continue;
      s.done.splice(i,1);if(e.lv===s.lv)s.q=s.q.map((n,j)=>Math.max(0,n-int(e.d[j],0,n)));
      put(k,s);if(e.d.some(n=>n>0))H.toast('ย้อนตาแล้ว: ความคืบหน้า Mastery ของเกมนี้จะนับใหม่ตอนจบเกม');
    }
  }catch(e){console.error('Mastery',e)}
}
/* the end window: how far each quest of the phase now is, or that the phase is done, and the scene once when the last phase is */
function told(d){
  $$('.ms-note',d).forEach(x=>x.remove());if(!news)return;
  const{k,quests,up,rows}=news,p=document.createElement('div'),P=up&&PH[k][up-1];news=null;p.className='ms-note';p.setAttribute('role','status');
  p.innerHTML=`<p>${up?`<b>Mastery เฟส ${ROM[up-1]} สำเร็จ: <span lang="en">${P.name}</span></b>${P.gain}`:`<b>${quests.length?'เควส Mastery สำเร็จ':'เควส Awakening'}</b>${rows.map(([t,n,g,d])=>`<span class="ms-row${d?' up':''}"><span>${t}</span><b>${n}/${g}${d?` <i>+${d}</i>`:''}</b></span>`).join('')}`}</p><button type="button" class="btn sm" data-mastery="${k}">ดู Mastery</button>`;
  d.querySelector('.dlg-actions').before(p);
  if(up===3)firstHail(k);else if(up)hail(null,up);
}
function firstHail(k){const s=get(k);if(s.lv<3||s.hail)return;s.hail=true;put(k,s);hail()}

/* ---------- The page ---------- */
const IC={ok:'<path d="M5 12.500l4.500 4.500L19 7.500"/>',lock:'<rect x="5.500" y="10.500" width="13" height="9" rx="2"/><path d="M8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500"/>',go:'<path d="M9 6l6 6-6 6"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',play:'<path d="M8 5.500v13l10-6.500z"/>'};
const ic=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
/* the letters of both are only wanted here, so they are fetched when the page or the scene first opens */
function fonts(){
  if(!document.getElementById('msFonts')){const l=document.createElement('link');l.id='msFonts';l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Kings&family=Playfair+Display:ital,wght@1,500&display=swap';document.head.append(l)}
}
/* the way in, on the king's character page */
const cardIn=k=>{const s=get(k),P=PH[k][s.lv];return`<i class="ms-pips" aria-hidden="true">${ROM.map((_,i)=>`<i class="${i<s.lv?'done':i===s.lv?'now':''}"></i>`).join('')}</i><span><b lang="en">Awakening</b><small>${P?`Mastery เฟส ${ROM[s.lv]} | ทำเควสแล้ว ${P.q.filter((q,i)=>s.q[i]>=q.n).length} จาก ${P.q.length}`:'Mastery ครบ 3 เฟสแล้ว'}</small></span>${ic('go')}`};
const card=id=>id[0]==='K'&&PH[id[1]]?`<button type="button" class="ms-card" data-mastery="${id[1]}">${cardIn(id[1])}</button>`:'';
function pageHTML(k){
  const s=get(k),all=s.lv===3;
  const quest=(q,i,st)=>{const n=st==='done'?q.n:st==='now'?s.q[i]:0,ok=n>=q.n;
    return`<li class="${ok?'ok':''}"><span>${q.t}</span><b>${ok?ic('ok'):''}${n}/${q.n}</b>${st==='now'?`<i class="ms-bar" role="progressbar" aria-label="${q.t}" aria-valuemin="0" aria-valuemax="${q.n}" aria-valuenow="${n}"><i style="width:${n/q.n*100}%"></i></i>`:''}</li>`};
  return`<header class="h-head"><h2 id="msTitle" lang="en">Awakening</h2><p>Mastery ของ ${KING[k]}</p><button class="h-x" type="button" data-close aria-label="ปิด">${ic('x')}</button></header>
  <div class="h-scroll">
  <section class="ms-top${all?' all':''}"><div class="ms-seal"><svg viewBox="-100 -100 200 200" aria-hidden="true">${RING}</svg><div class="ms-pc">${H?H.pc('king',s.lv<2?1:2,all):''}</div></div>
    <div class="ms-sum"><p>${all?`<strong lang="en">${TITLE.join(' ')}</strong>ปลดล็อคครบทั้ง 3 เฟสแล้ว`:`<strong>เฟส ${ROM[s.lv]}</strong>ปลดล็อคแล้ว ${s.lv} จาก 3 เฟส`}</p>${all?`<button type="button" class="btn sm" data-hail="3">${ic('play')}ดูฉากอีกครั้ง</button>`:''}</div></section>
  <label class="switch ms-sw"><input type="checkbox" data-on${s.on?' checked':''}><span></span><b>ใช้พลัง Mastery<small>${s.lv?'มีผลตั้งแต่เกมถัดไป เควสนับต่อแม้ปิดไว้':'จบเฟส I ก่อนจึงมีพลังให้ใช้'}</small></b></label>
  ${all?`<label class="switch ms-sw"><input type="checkbox" data-look${s.look?' checked':''}><span></span><b>สวมมงกุฎ Ruler<small>รางวัลเฟส III: มงกุฎวงแหวนรูนบนกระดาน และฉายา <i lang="en">${TITLE.join(" ")}</i> ข้างชื่อของคุณ</small></b></label>`:''}
  <ol class="ms-track">${PH[k].map((P,i)=>{const st=i<s.lv?'done':i===s.lv?'now':'lock';
    return`<li class="${st}"><i class="ms-nd" aria-hidden="true">${ROM[i]}</i><div class="ms-bx"><div class="ms-hd"><h3 lang="en">${P.name}</h3><span class="ms-st">${st==='done'?`${ic('ok')}สำเร็จ`:st==='now'?'กำลังทำ':`${ic('lock')}ล็อคอยู่`}</span></div>
      <q lang="en">${P.say}</q><ul class="ms-q">${P.q.map((q,j)=>quest(q,j,st)).join('')}</ul><p class="ms-gain"><b>${st==='done'?'ได้แล้ว':'ปลดล็อค'}</b>${P.gain}</p>${st==='done'&&i<2?`<button type="button" class="btn sm ms-re" data-hail="${i+1}">${ic('play')}ดูฉาก</button>`:''}</div></li>`}).join('')}</ol>
  <div data-mastery-forms hidden></div>
  <p class="ms-rule">นับเกมที่ ${KING[k]} เป็นราชาของเรา เจอบอทระดับ 2 ขึ้นไป (ออนไลน์ยังไม่นับ เพราะใช้ทัพมาตรฐาน) และนับเมื่อจบเกม ไม่นับโหมด 2 คนเครื่องเดียว บอท vs บอท ฝึกสอน และสามราชา</p>
  </div>`;
}
/* each piece's awakened power, once Mastery.forms has been filled: [{t, name, text}] */
function putForms(d){
  const L=Array.isArray(api.forms)?api.forms:[],el=d.querySelector('[data-mastery-forms]');el.hidden=!L.length;
  el.innerHTML=L.length?`<h3>พลังตอนตื่นของแต่ละตัว</h3><ul class="ms-forms">${L.map(x=>`<li><i>${H&&x.t?H.pc(x.t,1):''}</i><p><b>${x.name}</b>${x.text}</p></li>`).join('')}</ul>`:'';
}
const k0=d=>d.dataset.k;
function open(k='v'){
  if(!PH[k])return;fonts();
  let d=document.getElementById('dlgMastery');
  if(!d){
    d=document.createElement('dialog');d.id='dlgMastery';d.className='dlg hero-dlg ms';d.setAttribute('aria-labelledby','msTitle');document.body.append(d);
    d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-close]'))d.close();else{const b=e.target.closest('[data-hail]');if(b)hail(null,+b.dataset.hail,k0(d))}});
    d.addEventListener('change',e=>{if(e.target.matches('[data-on]'))setOn(d.dataset.k,e.target.checked);else if(e.target.matches('[data-look]')){const s=get(k0(d));s.look=e.target.checked;put(k0(d),s);if(H.look)H.look()}});
    d.addEventListener('close',()=>{for(const b of $$('.ms-card'))b.innerHTML=cardIn(b.dataset.mastery)});
  }
  d.dataset.k=k;d.innerHTML=pageHTML(k);putForms(d);if(!d.open)d.showModal();
  firstHail(k); /* the last game's end window was never seen */
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-mastery]');if(b)open(b.dataset.mastery)});

/* ---------- The seal: a ring of made-up runes, straight strokes only, round a seven-pointed star. Out and in turn against each other ---------- */
const RUNE=['M-2-5V5M-2-4L3-1.5M-2 1L3 3.5','M0-5V5M-3-2L0-5 3-2','M-3-5V5M3-5V5M-3-2.5L3 2.5','M0-5L3.5 0 0 5-3.5 0z','M-3-5L3-1-3 1.5 3 5','M0-5V5M-3.5 2L0-1 3.5 2','M-3-5H3L0 0V5','M-3 5V-5L3 0-3 2','M-3.5-4L0 1 3.5-4M0 1V5','M-3-5V5M-3 0H3M3-3V3','M0-5L-3 0 0 5M3-4V4','M-3-4H3M-3 4H3M-2-4L2 4'];
const RING=(()=>{
  const at=(r,a)=>`${(r*Math.sin(a)).toFixed(1)} ${(-r*Math.cos(a)).toFixed(1)}`,turn=(n,x)=>Array.from({length:n},(_,i)=>`<g transform="rotate(${i*360/n})">${typeof x==='function'?x(i):x}</g>`).join('');
  return`<g class="rg-o"><circle r="98"/><circle r="95.500" class="th"/><circle r="77"/>${turn(24,i=>`<path d="${RUNE[(i*5)%12]}" transform="translate(0 -86.500)"/>`)}${turn(24,'<path d="M0-78V-94.500" class="th" transform="rotate(7.500)"/>')}</g>`
    +`<g class="rg-i"><path d="M${Array.from({length:7},(_,i)=>at(75,i*3*2*Math.PI/7)).join('L')}z"/><circle r="50" class="th"/>${turn(7,'<path d="M0-66l3 4-3 4-3-4z" class="fl"/>')}</g>`;
})();

/* ---------- "All hail": the scene when all three phases are done, about ten seconds, over everything. Nothing outside this block, its styles and
   the calls in told and firstHail (and the replay buttons) depends on it. Phases I and II get a short one of about six seconds:
   no count and no insults, the crown still chained in I and breaking free in II, with the pieces that can now awaken ---------- */
const CURSE=['Ruthless','Godless','Outcast','Cursed','Hopeless','False savior','You lied to us','Nameless','Forsaken','Unworthy','Oathbreaker','Never again'];
/* where the insults stand: from the left or right edge, and down, in percent; upright and wide screens differ. The ring keeps the middle */
const SPOT={tall:[['l',7,4],['r',8,7],['l',24,11],['r',5,14.5],['l',3,32.500],['r',3,33],['l',4,68.500],['r',5,70.500],['l',14,75.500],['r',9,80],['l',6,85],['r',18,89.500]],
  wide:[['l',7,9],['r',9,8],['l',14,23],['r',13,26],['l',5,36],['r',5,40],['l',14,52],['r',13,57],['l',5,68],['r',6,73],['l',18,84],['r',20,87]]};
const LINE=['p','n','b','king','r','l','p'],LIT=[0,6,1,5,2,4,3]; /* the row, and the order it lights up in: from both ends to the crown */
const SMALL={1:{row:['p','n','king','b','r'],lit:[0,1,4,2,3],from:1,to:1},2:{row:['a','c','s','king','z','w','m'],lit:[0,2,4,6,5,3,1],from:1,to:2}};
const POP=3e9,AT_S={hit:1900,row:2500,step:190,title:3500,end:6800},AT_L={count:500,fall:4300,hit:4750,row:5650,step:240,title:7500,end:10400};
let playing=null;
function hail(host,ph=3,k='v'){
  if(playing)return playing;
  const X=SMALL[ph],P=PH[k][ph-1],AT=X?AT_S:AT_L,line=X?X.row:LINE,lit=X?X.lit:LIT,name=X?P.name.split(' '):TITLE;
  return playing=new Promise(done=>{
    fonts();
    const still=matchMedia('(prefers-reduced-motion: reduce)').matches,box=host instanceof Element?host:null,el=document.createElement(box?'div':'dialog');
    const pc=(t,l,r)=>{try{return H?H.pc(t,l,r):''}catch(e){return''}},timers=[],after=(ms,fn)=>timers.push(setTimeout(fn,ms));let raf=0,mute=null,over=false;
    el.className='hail'+(X?' small':'')+(still?' still':'');el.setAttribute('aria-label',X?`Mastery ${ROM[ph-1]}: ${P.name}`:`All hail: ${TITLE.join(' ')}`);
    el.innerHTML=`<div class="hl-ring" aria-hidden="true"><svg viewBox="-100 -100 200 200">${RING}</svg></div>
      ${X?`<p class="hl-say" lang="en">${P.say}</p>`:`<div class="hl-pop" lang="en" aria-hidden="true"><span>Population</span><b></b></div>
      <div class="hl-words" lang="en" aria-hidden="true">${SPOT[innerWidth<innerHeight?'tall':'wide'].map(([s,x,y],i)=>`<p style="${s==='l'?'left':'right'}:${x}%;top:${y}%;--d:${900+i*230}ms;--e:${(i*7%12)*28}ms;--x:${s==='l'?-34:34}px"><i>${CURSE[i]}</i><b>All hail</b></p>`).join('')}</div>`}
      <svg class="hl-bolt" aria-hidden="true"></svg>
      <div class="hl-row" aria-hidden="true">${line.map((t,i)=>t==='king'?`<i class="k" style="--i:${lit.indexOf(i)}"><i class="s1">${pc(t,1)}</i><i class="s2">${pc(t,X?X.to:2,!X)}</i></i>`:`<i style="--i:${lit.indexOf(i)}">${pc(t,X?1:0)}</i>`).join('')}</div>
      <h2 class="hl-title" lang="en">${name.map((w,i)=>`<span style="--i:${i}">${w}</span>`).join(' ')}</h2>
      <div class="hl-flash" aria-hidden="true"></div><button type="button" class="hl-skip">แตะเพื่อข้าม</button>`;
    const num=el.querySelector('.hl-pop b');
    /* each figure in a cell of one width, or the number trembles as it runs */
    const show=n=>{if(num)num.innerHTML=[...Math.round(n).toLocaleString('en-US')].map(c=>`<i${c===','?' class="c"':''}>${c}</i>`).join('')};show(POP);
    const shut=()=>{
      if(over)return;over=true;for(const t of timers)clearTimeout(t);cancelAnimationFrame(raf);if(mute)mute();
      el.remove();playing=null;done();
    };
    const leave=()=>{if(el.classList.contains('out'))return;el.classList.add('out');if(mute)mute();setTimeout(shut,still?0:420)};
    el.addEventListener('click',e=>{e.stopPropagation();leave()});
    if(box)box.append(el);else{document.body.append(el);el.addEventListener('close',shut);el.addEventListener('cancel',e=>{e.preventDefault();leave()});el.tabIndex=-1;el.showModal();el.focus();
      el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();leave()}})}
    const part=n=>{el.dataset.p=n;if(n===4)el.querySelector('.hl-skip').textContent='แตะเพื่อปิด'};
    if(still){show(0);part(4);after(AT.end,leave);return} /* nothing moves, flashes or sounds: the last picture, until a tap */
    const start=()=>{
      if(over||el.classList.contains('out'))return;part(1);mute=score(AT);
      const t0=performance.now()+AT.count,len=AT.fall-AT.count,run=()=>{if(X)return;const x=Math.min(1,Math.max(0,(performance.now()-t0)/len)),e=x<.5?2*x*x:1-2*(1-x)*(1-x);show(POP*(1-e));if(x<1&&!over)raf=requestAnimationFrame(run)};run();
      after(AT.hit-60,()=>bolts(el.querySelector('.hl-bolt'),el));
      after(AT.hit,()=>{show(0);part(2)});after(AT.row,()=>part(3));after(AT.title,()=>part(4));after(AT.end,leave);
    };
    /* a moment for the letters to arrive, while it darkens */
    Promise.race([document.fonts?Promise.all([document.fonts.load('40px Kings'),document.fonts.load('italic 500 20px "Playfair Display"')]).catch(()=>{}):0,new Promise(r=>setTimeout(r,900))]).then(()=>after(250,start));
  });
}
/* jagged lines from the edges to the ring, each with a branch: drawn once, then they fade */
function bolts(svg,el){
  const W=el.clientWidth,h=el.clientHeight,cx=W/2,cy=h*.52,R=el.querySelector('.hl-ring').clientWidth/2,rnd=n=>(Math.random()-.5)*n;
  const path=(x0,y0,x1,y1)=>{const L=Math.hypot(x1-x0,y1-y0),n=Math.max(4,Math.round(L/34)),nx=(y1-y0)/L,ny=(x0-x1)/L,P=[[x0,y0]];for(let i=1;i<n;i++){const k=i/n,o=rnd(38);P.push([x0+(x1-x0)*k+nx*o,y0+(y1-y0)*k+ny*o])}P.push([x1,y1]);return P};
  const d=P=>'M'+P.map(p=>p.map(v=>v.toFixed(1)).join(' ')).join('L');let s='';
  for(const[x,y,a]of[[W*.12,0,-.75],[W*.9,0,.7],[0,h*.8,-2.1],[W,h*.72,2]]){
    const P=path(x,y,cx+R*Math.sin(a),cy-R*Math.cos(a)),q=P[P.length>>1],b=path(q[0],q[1],q[0]+(x<cx?-1:1)*W*.16+rnd(30),q[1]+h*.13);
    for(const[p,c]of[[P,''],[b,' br']])s+=`<path class="o${c}" pathLength="1" d="${d(p)}"/><path class="n${c}" pathLength="1" d="${d(p)}"/>`;
  }
  svg.setAttribute('viewBox',`0 0 ${W} ${h}`);svg.innerHTML=s;
}
/* its sound, all laid out ahead: a low drone, one blow, a chord that climbs with the row. Gives back a way to hush it; null when sounds are off */
function score(AT){
  let S=null;try{S=H&&H.sfx()}catch(e){}if(!S||!S.ctx)return null;
  const c=S.ctx,t=S.at(0),bus=c.createGain();bus.connect(S.out);
  const voice=(type,f,s,len,peak,rise,cut,to)=>{const o=c.createOscillator(),q=c.createBiquadFilter(),g=c.createGain(),a=t+s/1000;len/=1000;rise/=1000;
    o.type=type;o.frequency.setValueAtTime(f,a);if(to)o.frequency.exponentialRampToValueAtTime(to,a+len*.5);q.type='lowpass';q.frequency.value=cut;
    g.gain.setValueAtTime(.0001,a);g.gain.exponentialRampToValueAtTime(peak,a+rise);g.gain.exponentialRampToValueAtTime(.0001,a+len);o.connect(q);q.connect(g);g.connect(bus);o.start(a);o.stop(a+len+.05)};
  const rush=(s,len,peak,from,to)=>{const n=c.createBufferSource(),q=c.createBiquadFilter(),g=c.createGain(),a=t+s/1000;len/=1000;n.buffer=S.noise;n.loop=true;q.type='lowpass';q.frequency.setValueAtTime(from,a);q.frequency.exponentialRampToValueAtTime(to,a+len);
    g.gain.setValueAtTime(.0001,a);g.gain.exponentialRampToValueAtTime(peak,a+.006);g.gain.exponentialRampToValueAtTime(.0001,a+len);n.connect(q);q.connect(g);g.connect(bus);n.start(a);n.stop(a+len+.05)};
  for(const[f,p]of[[55,.2],[55.7,.2],[110.3,.07]])voice('sawtooth',f,0,AT.hit+250,p,AT.hit-300,260);voice('triangle',116.5,AT.hit*.3,AT.hit*.75,.05,AT.hit*.55,500);
  voice('sine',130,AT.hit,1700,.9,5,900,31);rush(AT.hit,900,.7,3200,90);
  [146.8,220,293.7,349.2,440].forEach((f,i)=>{const s=AT.row+i*AT.step*1.4;voice('triangle',f,s,AT.end+300-s,.12,260,2400);voice('sawtooth',f/2,s,AT.end+300-s,.035,500,700)});
  voice('triangle',587.3,AT.title,2900,.13,60,3000);voice('sine',73.4,AT.title,2900,.35,40,400);
  return()=>{bus.gain.setTargetAtTime(0,c.currentTime,.09);setTimeout(()=>bus.disconnect(),900)};
}

const level=k=>PH[k]?get(k).lv:0,isOn=k=>!!PH[k]&&get(k).on,setOn=(k,on)=>{if(PH[k]){const s=get(k);s.on=!!on;put(k,s)}};
const api={init(o){H=o},fonts,gid,end,back,told,card,open,level,isOn,setOn,active:k=>isOn(k)?level(k):0,hail,regal:k=>{const s=get(k);return s.lv===3&&s.look},title:TITLE.join(' '),forms:[]};
return api;
})();
