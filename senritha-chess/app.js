/* Senritha's Chess: board UI, clocks, undo, move list and the bot worker. Thai interface.
   Two boards (Classic 8x8, Totally War 16x16) and three ways to play (vs bot, 2 players, bot vs bot). */
(()=>{
'use strict';
const C=window.Chess;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];

/* ---------- Pieces: original flat silhouettes, viewBox 45x45 ---------- */
const SHAPES={
  p:{body:'<path d="M22.5 8.5a5 5 0 0 0-3.4 8.7 7 7 0 0 0-3.1 6.3h3.6c0 3.3-2.2 6-6.1 9H31c-3.9-3-6.1-5.7-6.1-9h3.6a7 7 0 0 0-3.1-6.3 5 5 0 0 0-3.4-8.7z"/><path d="M12.5 32.5h20a1.5 1.5 0 0 1 1.5 1.5v3h-23v-3a1.5 1.5 0 0 1 1.5-1.5z"/>',line:''},
  r:{body:'<path d="M11 37v-3.5l3-1.5 1.5-2.5v-12L13 15V9h4v2.5h3V9h5v2.5h3V9h4v6l-2.5 2.5v12L31 32l3 1.5V37z"/>',line:'<path d="M15.5 17.5h14M15.5 29.5h14M13 15h19"/>'},
  n:{body:'<path d="M14.5 37h19v-3c0-8.5-1.6-15.5-6.5-20.5l.8-4.5-3.3 2.2-2.2-3-1.5 3.5c-4.7 1.6-7.6 6-9.3 10.3l-1.4 3.6c-.6 1.6.6 3.2 2.3 3.1l2.6-.2c1.9-.4 3.6-1.6 5.1-3.2l1.4-.6c-1 3.5-4 6.5-6 9.5z"/>',line:'<circle cx="19.2" cy="17.6" r="1.4" class="eye"/><path d="M25.5 14.5c2.6 3.2 4 8 4 14"/>'},
  b:{body:'<circle cx="22.5" cy="8.2" r="2.6"/><path d="M22.5 11.2c-5.6 4-8.2 9.4-5.8 15.3h11.6c2.4-5.9-.2-11.3-5.8-15.3z"/><path d="M15.8 26.5h13.4l.9 3H14.9z"/><path d="M12 37c.6-2.6 2.4-4.4 5-5h11c2.6.6 4.4 2.4 5 5z"/>',line:'<path d="M25.4 15.2l-4.6 5.4M17.5 29.5h10"/>'},
  q:{body:'<circle cx="9.5" cy="14" r="2.2"/><circle cx="16.3" cy="10.4" r="2.2"/><circle cx="22.5" cy="9" r="2.2"/><circle cx="28.7" cy="10.4" r="2.2"/><circle cx="35.5" cy="14" r="2.2"/><path d="M12.5 31.5 9.8 16.2l5.7 8.3.8-11.6 4.1 10.8 2.1-11.8 2.1 11.8 4.1-10.8.8 11.6 5.7-8.3-2.7 15.3z"/><path d="M11.5 37c0-2.5 1-4.5 1-5.5h20c0 1 1 3 1 5.5z"/>',line:'<path d="M13 34h19"/>'},
  k:{body:'<path d="M21 4.5h3v3h3v3h-3v3.2h-3v-3.2h-3v-3h3z"/><path d="M22.5 15c-6.5 0-11.5 3-11.5 8 0 4 3 6 3.5 8.5h16c.5-2.5 3.5-4.5 3.5-8.5 0-5-5-8-11.5-8z"/><path d="M12.5 37c0-2.6.8-4.2 2-5.5h16c1.2 1.3 2 2.9 2 5.5z"/>',line:'<path d="M22.5 17.5v11M14.5 31.5h16"/>'},
};
const svgCache={};
function pieceSVG(p){
  if(svgCache[p])return svgCache[p];
  const w=C.isW(p),s=SHAPES[C.typ(p)];
  const fill=w?'#FBF8F1':'#2A2622',stroke='#2A2622',line=w?'#2A2622':'#D9CFBF';
  return svgCache[p]=`<svg viewBox="0 0 45 45" aria-hidden="true"><g fill="${fill}" stroke="${stroke}" stroke-width="1.5" stroke-linejoin="round">${s.body}</g><g fill="none" stroke="${line}" stroke-width="1.4" stroke-linecap="round">${s.line.replace('class="eye"',`fill="${line}" stroke="none"`)}</g></svg>`;
}

/* ---------- Settings ---------- */
const VARIANTS={
  classic:{name:'คลาสสิก',hint:'กระดาน 8x8 กติกาหมากรุกสากลครบ ทั้งเข้าป้อม กินผ่าน และเลื่อนขั้น'},
  war:{name:'Totally War',hint:'กระดาน 16x16 หมากฝั่งละสองเท่า (คิงยังมีตัวเดียว) เบี้ยเดินแรกได้ 1 ถึง 3 ช่อง ไม่มีเข้าป้อม'},
};
const LEVELS=[
  {name:'มือใหม่',hint:'เดินแบบสุ่ม ๆ บ้าง เหมาะกับคนเพิ่งหัดเล่น',classic:{depth:1,noise:220,timeMs:800},
    war:{depth:2,noise:160,timeMs:1500},warHint:'มองล่วงหน้า 2 ตา แต่เดินพลาดบ่อย'},
  {name:'ง่าย',hint:'มองล่วงหน้า 2 ตา พลาดบ่อย',classic:{depth:2,noise:90,timeMs:1000},
    war:{depth:3,noise:60,timeMs:2000},warHint:'มองล่วงหน้า 3 ตา พลาดบ้าง'},
  {name:'ปานกลาง',hint:'มองล่วงหน้าหลายตา พลาดบ้างนาน ๆ ครั้ง',classic:{depth:3,noise:25,timeMs:1500},
    war:{depth:5,noise:20,timeMs:2500},warHint:'มองล่วงหน้า 5 ตา พลาดบ้างนาน ๆ ครั้ง'},
  {name:'ยาก',hint:'คิดราว 1 วินาทีต่อตา ไม่ค่อยพลาด',classic:{depth:8,timeMs:1100},
    war:{depth:30,timeMs:3000},warHint:'คิดราว 3 วินาทีต่อตา ไม่ค่อยพลาด'},
  {name:'เซียน',hint:'คิดราว 3 วินาทีต่อตา',classic:{depth:30,timeMs:3000},
    war:{depth:30,timeMs:8000},warHint:'คิดราว 8 วินาทีต่อตา เต็มกำลัง'},
];
const SPEEDS=[{id:'slow',name:'ช้า',ms:1600},{id:'normal',name:'ปกติ',ms:650},{id:'fast',name:'เร็ว',ms:120}];
const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const DEF={variant:'classic',mode:'bot',side:'w',level:3,levelW:3,levelB:3,tc:'0',autoFlip:true,speed:'normal'};
let settings=Object.assign({},DEF,store.get('chess.settings',{}));
if(!VARIANTS[settings.variant])settings.variant='classic';
if(!['bot','2p','bvb'].includes(settings.mode))settings.mode='bot';
const saveSettings=()=>store.set('chess.settings',settings);
const myName=(()=>{const n=(store.get('ws.prefs',{})||{}).name;return n&&String(n).trim()?String(n).trim().slice(0,24):'คุณ'})();

/* ---------- Game state ---------- */
const G={
  v:null,variant:'classic',st:null,hist:[],keys:[],human:'w',mode:'bot',levels:{w:3,b:3},tc:null,
  clocks:{w:0,b:0},lastTick:0,over:null,flipped:false,paused:false,
  sel:-1,legal:[],thinking:0,promoPending:null,
};
const colorName=c=>c==='w'?'ฝ่ายขาว':'ฝ่ายดำ';
const isBot=c=>G.mode==='bvb'||(G.mode==='bot'&&c!==G.human);
const isBotTurn=()=>isBot(G.st.turn);
const canAct=()=>!G.over&&!G.thinking&&!isBotTurn()&&!G.promoPending;
const clockRuns=()=>G.tc&&!G.over&&G.hist.length>0&&!G.paused;
function parseTC(tc){if(!tc||tc==='0')return null;const[m,i]=tc.split('+').map(Number);return{base:m*60000,inc:i*1000}}

function newGame(){
  cancelBot();
  G.variant=settings.variant;G.v=C.VARIANTS[G.variant];
  G.mode=settings.mode;G.tc=parseTC(settings.tc);
  G.human=settings.mode==='bot'?(settings.side==='r'?(Math.random()<.5?'w':'b'):settings.side):'w';
  G.levels=G.mode==='bvb'?{w:settings.levelW,b:settings.levelB}:{w:settings.level,b:settings.level};
  G.st=C.fromFEN(G.v.start,G.v);G.hist=[];G.keys=[C.key(G.st)];
  G.clocks={w:G.tc?G.tc.base:0,b:G.tc?G.tc.base:0};G.lastTick=performance.now();
  G.over=null;G.sel=-1;G.promoPending=null;G.paused=false;$('#promo').hidden=true;
  G.flipped=G.mode==='bot'?G.human==='b':false;
  G.legal=C.legalMoves(G.st);
  $('#modeTag').textContent=VARIANTS[G.variant].name;
  const v=G.v;boardEl.style.setProperty('--w',v.W);boardEl.style.setProperty('--h',v.H);
  document.body.dataset.variant=G.variant;
  render();
  maybeBot();
}

/* ---------- Moves ---------- */
function play(m,animate=true){
  const san=C.san(G.st,m,G.legal);
  const mover=G.st.turn;
  tickClock();
  if(G.over)return;
  G.hist.push({fen:C.toFEN(G.st),move:m,san,clocks:{...G.clocks}});
  C.make(G.st,m);
  if(G.tc)G.clocks[mover]+=G.tc.inc;
  G.lastTick=performance.now();
  G.keys.push(C.key(G.st));
  G.sel=-1;G.legal=C.legalMoves(G.st);
  checkEnd();
  if(G.mode==='2p'&&settings.autoFlip&&!G.over)G.flipped=G.st.turn==='b';
  render(animate?m:null);
  if(G.over)setTimeout(showEnd,animate?520:200);
  else maybeBot();
}
function checkEnd(){
  const st=G.st;
  if(!G.legal.length){
    if(C.inCheck(st))return finish(st.turn==='w'?'b':'w','mate');
    return finish(null,'stalemate');
  }
  if(C.insufficient(st))return finish(null,'insufficient');
  if(st.half>=100)return finish(null,'fifty');
  const k=G.keys[G.keys.length-1];
  if(G.keys.filter(x=>x===k).length>=3)return finish(null,'repetition');
}
function finish(winner,reason){G.over={winner,reason};cancelBot()}

const humanHasMoved=()=>G.mode==='bot'?G.hist.some(h=>C.fromFEN(h.fen,G.v).turn===G.human):G.hist.length>0;
function undo(){
  if(!G.hist.length||G.promoPending||G.mode==='bvb'||!humanHasMoved())return;
  cancelBot();
  const pop=()=>{const h=G.hist.pop();G.keys.pop();G.st=C.fromFEN(h.fen,G.v);G.clocks={...h.clocks}};
  pop();
  if(G.mode==='bot')while(G.hist.length&&G.st.turn!==G.human)pop();
  G.over=null;G.sel=-1;G.lastTick=performance.now();
  G.legal=C.legalMoves(G.st);
  if(G.mode==='2p'&&settings.autoFlip)G.flipped=G.st.turn==='b';
  closeDialog('#dlgEnd');
  render();
  maybeBot();
}

/* ---------- Clock ---------- */
function tickClock(){
  const now=performance.now(),dt=now-G.lastTick;G.lastTick=now;
  if(!clockRuns())return;
  const c=G.st.turn;G.clocks[c]=Math.max(0,G.clocks[c]-dt);
  if(G.clocks[c]<=0){
    const opp=c==='w'?'b':'w';
    finish(C.canMate(G.st,opp)?opp:null,'timeout');
    render();setTimeout(showEnd,250);
  }
}
function fmt(ms){
  if(ms<10000){const s=Math.max(0,ms)/1000;return`0:0${s.toFixed(1)}`}
  const t=Math.ceil(ms/1000),m=Math.floor(t/60),s=t%60;return`${m}:${String(s).padStart(2,'0')}`;
}
setInterval(()=>{if(!clockRuns())return;tickClock();renderClocks()},100);

/* ---------- Bot ---------- */
let worker=null,workerOK=true,seq=0;
function getWorker(){
  if(!workerOK)return null;
  if(worker)return worker;
  try{
    worker=new Worker('engine.js');
    worker.onmessage=e=>onBotMove(e.data);
    worker.onerror=()=>{workerOK=false;worker=null;if(G.thinking)runBotSync(G.thinking)};
  }catch(e){workerOK=false;worker=null}
  return worker;
}
function cancelBot(){
  if(!G.thinking)return;
  G.thinking=0;
  if(worker){worker.terminate();worker=null}
}
function botOptions(){
  const o=Object.assign({variant:G.variant},LEVELS[G.levels[G.st.turn]-1][G.variant]);
  if(G.tc){const left=G.clocks[G.st.turn];o.timeMs=Math.max(150,Math.min(o.timeMs,left/30+G.tc.inc*.7))}
  return o;
}
const botMsg=id=>({id,fen:C.toFEN(G.st),history:G.hist.map(h=>h.fen),opt:botOptions()});
function maybeBot(){
  if(G.over||G.paused||!isBotTurn()||G.thinking)return;
  const id=++seq;G.thinking=id;G.botStart=performance.now();
  render();
  const msg=botMsg(id),w=getWorker();
  if(w)w.postMessage(msg);else setTimeout(()=>runBotSync(id,msg),30);
}
function runBotSync(id,msg){
  if(G.thinking!==id)return;
  msg=msg||botMsg(id);
  const r=C.think(msg.fen,Object.assign({history:msg.history},msg.opt));
  onBotMove({id,move:r&&r.move?{from:r.move.from,to:r.move.to,promo:r.move.promo}:null});
}
function onBotMove(d){
  if(d.id!==G.thinking)return;
  const pace=G.mode==='bvb'?(SPEEDS.find(s=>s.id===settings.speed)||SPEEDS[1]).ms:420;
  const wait=Math.max(0,pace-(performance.now()-G.botStart));
  setTimeout(()=>{
    if(d.id!==G.thinking)return;
    G.thinking=0;
    const m=d.move&&G.legal.find(x=>x.from===d.move.from&&x.to===d.move.to&&(x.promo||null)===(d.move.promo||null));
    if(m)play(m);else render();
  },wait);
}
function togglePause(){
  if(G.mode!=='bvb'||G.over)return;
  tickClock();
  G.paused=!G.paused;
  if(G.paused)cancelBot();
  G.lastTick=performance.now();
  render();
  maybeBot();
}

/* ---------- Rendering ---------- */
const boardEl=$('#board');
const disp=sq=>G.flipped?G.v.N-1-sq:sq; /* display index: row-major from top-left */
function render(anim){
  const st=G.st,v=G.v,W=v.W,b=st.board,last=G.hist.length?G.hist[G.hist.length-1].move:null;
  const chk=C.inCheck(st)?(st.turn==='w'?st.kw:st.kb):-1;
  const targets=new Map();
  if(G.sel>=0)for(const m of G.legal)if(m.from===G.sel)targets.set(m.to,!!m.captured);
  const mine=canAct()?st.turn:null;
  let h='';
  for(let i=0;i<v.N;i++){
    const sq=G.flipped?v.N-1-i:i,r=(i/W)|0,f=i%W,p=b[sq];
    const sr=(sq/W)|0,sf=sq%W;
    let cls='sq';
    if((sr+sf)&1)cls+=' d';
    if(last&&(sq===last.from||sq===last.to))cls+=' last';
    if(sq===G.sel)cls+=' sel';
    if(sq===chk)cls+=' check';
    if(targets.has(sq))cls+=targets.get(sq)?' tgt cap':' tgt';
    if(p&&mine&&(C.isW(p)===(mine==='w')))cls+=' own';
    let co='';
    if(f===0)co+=`<span class="co r">${v.H-sr}</span>`;
    if(r===v.H-1)co+=`<span class="co f">${C.FILES[sf]}</span>`;
    h+=`<div class="${cls}" data-sq="${sq}">${co}${p?`<div class="pc">${pieceSVG(p)}</div>`:''}</div>`;
  }
  boardEl.innerHTML=h;
  boardEl.classList.toggle('can',!!mine);
  if(anim)animate(anim);
  renderPlayers();renderStatus();renderMoves();renderButtons();
}
function animate(m){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const W=G.v.W;
  const slide=(from,to)=>{
    const el=boardEl.querySelector(`[data-sq="${to}"] .pc`);if(!el)return;
    const a=disp(from),b=disp(to),dx=a%W-b%W,dy=((a/W)|0)-((b/W)|0);
    el.classList.add('anim');el.style.transition='none';el.style.transform=`translate(${dx*100}%,${dy*100}%)`;
    el.getBoundingClientRect();
    el.style.transition='transform .18s cubic-bezier(.22,1,.36,1)';el.style.transform='';
    el.addEventListener('transitionend',()=>el.classList.remove('anim'),{once:true});
  };
  slide(m.from,m.to);
  if(m.flag==='k')slide(m.to+1,m.to-1);
  if(m.flag==='q')slide(m.to-2,m.to+1);
}
const startCount={};
function startPieces(){ /* piece counts per colour at the start of this variant */
  if(startCount[G.variant])return startCount[G.variant];
  const s=C.fromFEN(G.v.start,G.v),out={w:{p:0,n:0,b:0,r:0,q:0},b:{p:0,n:0,b:0,r:0,q:0}};
  for(const p of s.board)if(p&&C.typ(p)!=='k')out[C.isW(p)?'w':'b'][C.typ(p)]++;
  return startCount[G.variant]=out;
}
function captured(color){ /* pieces of `color` taken by the other side */
  const start=startPieces()[color],left={p:0,n:0,b:0,r:0,q:0};
  for(const p of G.st.board)if(p&&C.isW(p)===(color==='w')&&C.typ(p)!=='k')left[C.typ(p)]++;
  const out=[];
  for(const t of['p','n','b','r','q']){const n=Math.max(0,start[t]-left[t]);if(n)out.push([t,n])}
  return out;
}
const VAL={p:1,n:3,b:3,r:5,q:9};
function material(c){let s=0;for(const p of G.st.board)if(p&&C.isW(p)===(c==='w')&&C.typ(p)!=='k')s+=VAL[C.typ(p)];return s}
const lvName=c=>`<small>${LEVELS[G.levels[c]-1].name}</small>`;
function playerName(c){
  if(G.mode==='2p')return colorName(c);
  if(G.mode==='bvb')return`บอท${c==='w'?'ขาว':'ดำ'} ${lvName(c)}`;
  return c===G.human?myName:`บอท ${lvName(c)}`;
}
function renderPlayers(){
  const top=G.flipped?'w':'b',bot=G.flipped?'b':'w';
  for(const[el,c]of[[$('#pTop'),top],[$('#pBot'),bot]]){
    const opp=c==='w'?'b':'w',caps=captured(opp),adv=material(c)-material(opp);
    const capHTML=caps.map(([t,n])=>`<span class="grp">${n>3?pieceSVG(opp==='w'?t.toUpperCase():t)+`<em>${n}</em>`:Array(n).fill(pieceSVG(opp==='w'?t.toUpperCase():t)).join('')}</span>`).join('');
    const think=G.thinking&&G.st.turn===c?'<span class="thinking">กำลังคิด<i></i><i></i><i></i></span>':'';
    el.innerHTML=`<div class="avatar ${c}">${pieceSVG(c==='w'?'K':'k')}</div>
      <div class="pinfo"><div class="pname">${playerName(c)}${think}</div><div class="caps">${capHTML}${adv>0?`<b>+${adv}</b>`:''}</div></div>
      ${G.tc?`<div class="clock" data-c="${c}"></div>`:''}`;
  }
  renderClocks();
}
function renderClocks(){
  for(const el of $$('.clock')){
    const c=el.dataset.c,ms=G.clocks[c];
    el.textContent=fmt(ms);
    el.classList.toggle('on',!G.over&&G.hist.length>0&&G.st.turn===c&&!G.paused);
    el.classList.toggle('low',ms<20000);
  }
}
const REASON={mate:'รุกจน',stalemate:'อับ: ฝ่ายที่ต้องเดินไม่มีตาเดิน แต่ไม่ได้ถูกรุก',insufficient:'หมากเหลือไม่พอจะรุกจน',fifty:'เดินครบ 50 ตาโดยไม่มีการกินหรือเดินเบี้ย',repetition:'ตำแหน่งเดิมซ้ำ 3 ครั้ง',timeout:'หมดเวลา',resign:'ยอมแพ้',agreed:'ตกลงเสมอกัน'};
function resultTitle(){
  const o=G.over;if(!o.winner)return'เสมอ';
  if(G.mode==='bot')return o.winner===G.human?'คุณชนะ!':'บอทชนะ';
  if(G.mode==='bvb')return`บอท${o.winner==='w'?'ขาว':'ดำ'}ชนะ`;
  return`${colorName(o.winner)}ชนะ`;
}
function resultReason(){
  const o=G.over;
  if(o.reason==='timeout')return o.winner?`${colorName(o.winner==='w'?'b':'w')}หมดเวลา`:'หมดเวลา แต่อีกฝ่ายมีหมากไม่พอจะรุกจน จึงเสมอ';
  if(o.reason==='resign')return`${colorName(o.winner==='w'?'b':'w')}ยอมแพ้`;
  return REASON[o.reason];
}
function renderStatus(){
  const el=$('#status');el.className='status';
  if(G.over){el.classList.add('over');el.innerHTML=`${resultTitle()}: ${resultReason()}`;return}
  const t=G.st.turn,chk=C.inCheck(G.st);
  let who;
  if(G.mode==='bvb')who=G.paused?'หยุดชั่วคราว':`บอท${t==='w'?'ขาว':'ดำ'}กำลังคิด`;
  else if(G.mode==='bot')who=t===G.human?'ตาของคุณ':'บอทกำลังคิด';
  else who=`ตา${colorName(t)}`;
  if(chk)el.classList.add('check');
  el.innerHTML=`<i class="dot ${t}"></i>${who}${chk?': ถูกรุก!':''}`;
}
function renderMoves(){
  const ol=$('#moves'),H=G.hist;
  $('#moveCount').textContent=H.length?`${Math.ceil(H.length/2)} ตา`:'';
  if(!H.length){ol.innerHTML=`<li class="empty">${G.mode==='bvb'?'บอทขาวกำลังเริ่มเกม':'ยังไม่มีการเดิน ขาวเดินก่อน'}</li>`;return}
  let h='';
  for(let i=0;i<H.length;i+=2){
    h+=`<li><span class="n">${i/2+1}.</span><span class="m${i===H.length-1?' cur':''}">${H[i].san}</span><span class="m${i+1===H.length-1?' cur':''}">${H[i+1]?H[i+1].san:''}</span></li>`;
  }
  ol.innerHTML=h;ol.scrollTop=ol.scrollHeight;
}
const PAUSE_ICON='<svg viewBox="0 0 24 24"><path d="M9 6v12M15 6v12"/></svg>',PLAY_ICON='<svg viewBox="0 0 24 24"><path d="M8 5.5v13l10-6.5z"/></svg>';
function renderButtons(){
  const bvb=G.mode==='bvb';
  const show={btnPause:bvb,btnSpeed:bvb,btnUndo:!bvb,btnFlip:true,btnDraw:G.mode==='2p',btnResign:!bvb};
  for(const id in show)$('#'+id).hidden=!show[id];
  $('#btnPause').innerHTML=G.paused?`${PLAY_ICON}เล่นต่อ`:`${PAUSE_ICON}หยุดชั่วคราว`;
  $('#btnPause').disabled=!!G.over;
  $('#btnSpeed').lastChild.textContent=`ความเร็ว: ${(SPEEDS.find(s=>s.id===settings.speed)||SPEEDS[1]).name}`;
  $('#btnUndo').disabled=!humanHasMoved()||!!G.promoPending;
  $('#btnResign').disabled=!!G.over;
  $('#btnDraw').disabled=!!G.over||!G.hist.length;
  /* lay out whatever is visible: two columns on wide screens (odd one spans), one row on phones */
  const vis=Object.keys(show).filter(k=>show[k]),acts=$('.actions'),narrow=innerWidth<=900;
  acts.style.gridTemplateColumns=narrow?`repeat(${vis.length},1fr)`:'1fr 1fr';
  vis.forEach((id,i)=>{$('#'+id).style.gridColumn=!narrow&&vis.length%2&&i===vis.length-1?'1/-1':''});
}

/* ---------- Input: tap to select then tap a target, or drag ---------- */
let drag=null;
function sqFromPoint(x,y){
  const r=boardEl.getBoundingClientRect(),v=G.v;
  const c=Math.floor((x-r.left)/r.width*v.W),w=Math.floor((y-r.top)/r.height*v.H);
  if(c<0||c>=v.W||w<0||w>=v.H)return-1;
  const i=w*v.W+c;return G.flipped?v.N-1-i:i;
}
const ownPiece=sq=>{const p=G.st.board[sq];return p&&C.isW(p)===(G.st.turn==='w')};
function tryMove(from,to,dragged){
  const ms=G.legal.filter(m=>m.from===from&&m.to===to);
  if(!ms.length)return false;
  if(ms.length>1&&ms[0].promo){askPromotion(ms);return true}
  play(ms[0],!dragged);
  return true;
}
boardEl.addEventListener('pointerdown',e=>{
  if(e.button>0||!canAct())return;
  const sq=sqFromPoint(e.clientX,e.clientY);if(sq<0)return;
  if(G.sel>=0&&sq!==G.sel&&!ownPiece(sq)){
    if(!tryMove(G.sel,sq,false)){G.sel=-1;render()}
    return;
  }
  if(!ownPiece(sq)){if(G.sel>=0){G.sel=-1;render()}return}
  const wasSel=G.sel===sq;
  if(!wasSel){G.sel=sq;render()}
  drag={sq,wasSel,x:e.clientX,y:e.clientY,moved:false,ghost:null,hover:-1,id:e.pointerId};
  boardEl.setPointerCapture(e.pointerId);
  e.preventDefault();
});
boardEl.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;
  if(!drag.moved){
    drag.moved=true;
    const size=Math.max(36,boardEl.getBoundingClientRect().width/G.v.W);
    const g=document.createElement('div');g.className='ghost';g.style.width=g.style.height=size+'px';
    g.innerHTML=pieceSVG(G.st.board[drag.sq]);document.body.appendChild(g);drag.ghost=g;
    const pc=boardEl.querySelector(`[data-sq="${drag.sq}"] .pc`);if(pc)pc.classList.add('lift');
  }
  drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';
  const sq=sqFromPoint(e.clientX,e.clientY);
  if(sq!==drag.hover){
    const old=boardEl.querySelector('.sq.hover');if(old)old.classList.remove('hover');
    drag.hover=sq;
    if(sq>=0&&sq!==drag.sq){const el=boardEl.querySelector(`[data-sq="${sq}"]`);if(el&&el.classList.contains('tgt'))el.classList.add('hover')}
  }
});
function endDrag(e,cancel){
  if(!drag||(e&&e.pointerId!==drag.id))return;
  const d=drag;drag=null;
  if(d.ghost)d.ghost.remove();
  if(cancel){render();return}
  const sq=sqFromPoint(e.clientX,e.clientY);
  if(d.moved){
    if(sq>=0&&sq!==d.sq&&tryMove(d.sq,sq,true))return;
    render();return;
  }
  if(d.wasSel&&sq===d.sq){G.sel=-1;render()}
}
boardEl.addEventListener('pointerup',e=>endDrag(e,false));
boardEl.addEventListener('pointercancel',e=>endDrag(e,true));

/* ---------- Promotion ---------- */
function askPromotion(ms){
  G.promoPending=ms;
  const v=G.v,to=ms[0].to,w=C.isW(ms[0].piece),d=disp(to),col=d%v.W,fromTop=((d/v.W)|0)===0;
  const order=['q','n','r','b'];
  const box=$('#promo');
  box.innerHTML=`<div class="col" style="left:${col*100/v.W}%;width:${100/v.W}%;min-width:44px;${fromTop?'top:0':'bottom:0'}">${(fromTop?order:order.slice().reverse()).map(t=>`<button data-t="${t}" aria-label="เลื่อนเป็น ${{q:'ควีน',r:'เรือ',b:'บิชอป',n:'อัศวิน'}[t]}">${pieceSVG(w?t.toUpperCase():t)}</button>`).join('')}</div>`;
  const col_=box.firstChild;if(col*100/v.W>85)col_.style.left='auto',col_.style.right='0';
  box.hidden=false;renderButtons();
}
$('#promo').addEventListener('click',e=>{
  const b=e.target.closest('button[data-t]'),ms=G.promoPending;
  G.promoPending=null;$('#promo').hidden=true;
  if(b&&ms){const m=ms.find(x=>C.typ(x.promo)===b.dataset.t);if(m){play(m,false);return}}
  G.sel=-1;render();
});

/* ---------- Dialogs ---------- */
function closeDialog(s){const d=$(s);if(d.open)d.close()}
function ask(title,text,yes){
  return new Promise(res=>{
    const d=$('#dlgAsk');$('#askTitle').textContent=title;$('#askText').textContent=text;$('#askYes').textContent=yes;
    d.returnValue='';d.showModal();d.addEventListener('close',()=>res(d.returnValue==='yes'),{once:true});
  });
}
function showEnd(){
  if(!G.over)return;
  const o=G.over,d=$('#dlgEnd');
  $('#endTitle').textContent=resultTitle();$('#endReason').textContent=resultReason();
  $('#endIcon').innerHTML=pieceSVG(o.winner==='b'?'k':'K');
  d.returnValue='';if(!d.open)d.showModal();
}
$('#dlgEnd').addEventListener('close',()=>{if($('#dlgEnd').returnValue==='again')newGame()});

/* New game form: segmented controls bound to a draft of the settings */
let draft={};
const levelButtons=LEVELS.map((l,i)=>`<button type="button" data-v="${i+1}"><b>${i+1}</b>${l.name}</button>`).join('');
for(const seg of $$('.seg.levels'))seg.innerHTML=levelButtons;
function syncForm(){
  for(const seg of $$('#formNew .seg')){const k=seg.dataset.name;for(const b of seg.children)b.classList.toggle('on',String(draft[k])===b.dataset.v)}
  for(const el of $$('#formNew [data-show]'))el.hidden=!el.dataset.show.split(' ').includes(draft.mode);
  $('#levelHint').textContent=LEVELS[draft.level-1][draft.variant==='war'?'warHint':'hint'];
  $('#variantHint').textContent=VARIANTS[draft.variant].hint;
  $('#optAutoFlip').checked=!!draft.autoFlip;
}
$('#formNew').addEventListener('click',e=>{
  const b=e.target.closest('.seg button');if(!b)return;
  const k=b.parentElement.dataset.name;draft[k]=/^level/.test(k)?+b.dataset.v:b.dataset.v;syncForm();
});
$('#optAutoFlip').addEventListener('change',e=>{draft.autoFlip=e.target.checked});
$('#btnNew').addEventListener('click',()=>{draft={...settings};syncForm();const d=$('#dlgNew');d.returnValue='';d.showModal()});
$('#dlgNew').addEventListener('close',()=>{
  if($('#dlgNew').returnValue!=='start')return;
  settings={...draft};saveSettings();newGame();
});

/* ---------- Actions ---------- */
$('#btnUndo').addEventListener('click',undo);
$('#btnFlip').addEventListener('click',()=>{G.flipped=!G.flipped;render()});
$('#btnPause').addEventListener('click',togglePause);
$('#btnSpeed').addEventListener('click',()=>{
  const i=SPEEDS.findIndex(s=>s.id===settings.speed);
  settings.speed=SPEEDS[(i+1)%SPEEDS.length].id;saveSettings();renderButtons();
});
$('#btnResign').addEventListener('click',async()=>{
  if(G.over||G.mode==='bvb')return;
  const loser=G.mode==='bot'?G.human:G.st.turn;
  const ok=await ask(G.mode==='bot'?'ยอมแพ้เกมนี้?':`${colorName(loser)}ยอมแพ้?`,'เกมจะจบทันที และนับเป็นแพ้','ยอมแพ้');
  if(!ok||G.over)return;
  finish(loser==='w'?'b':'w','resign');render();showEnd();
});
$('#btnDraw').addEventListener('click',async()=>{
  if(G.over)return;
  const ok=await ask('ตกลงเสมอ?','ทั้งสองฝ่ายตกลงจบเกมนี้ด้วยผลเสมอ','เสมอ');
  if(!ok||G.over)return;
  finish(null,'agreed');render();showEnd();
});
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]'))return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo()}
  else if(e.key==='f'&&!e.ctrlKey&&!e.metaKey){G.flipped=!G.flipped;render()}
  else if(e.key===' '&&G.mode==='bvb'){e.preventDefault();togglePause()}
  else if(e.key==='Escape'&&G.sel>=0){G.sel=-1;render()}
});
addEventListener('resize',renderButtons);

newGame();
})();
