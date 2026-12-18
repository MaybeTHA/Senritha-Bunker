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
const DEF={variant:'classic',mode:'bot',side:'w',level:3,levelW:3,levelB:3,tc:'0',autoFlip:true,speed:'normal',cam:true,voice:true,sfx:true};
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
  busyUntil:0,evalW:0,mateW:0,
};
const colorName=c=>c==='w'?'ฝ่ายขาว':'ฝ่ายดำ';
const isBot=c=>G.mode==='bvb'||(G.mode==='bot'&&c!==G.human);
const isBotTurn=()=>isBot(G.st.turn);
const canAct=()=>!G.over&&!G.thinking&&!isBotTurn()&&!G.promoPending;
const clockRuns=()=>G.tc&&!G.over&&G.hist.length>0&&!G.paused&&performance.now()>=G.busyUntil; /* the clock waits while a move is being shown */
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
  document.body.dataset.variant=G.variant;document.body.dataset.mode=G.mode;
  G.busyUntil=0;G.evalW=0;G.mateW=0;Show.reset();Caster.reset();
  render();
  if(G.mode==='bvb')Caster.intro();
  maybeBot();
}

/* ---------- Moves ---------- */
function play(m,animate=true,score=null){
  const san=C.san(G.st,m,G.legal);
  const mover=G.st.turn,prev=G.hist.length?G.hist[G.hist.length-1].move:null;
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
  const ev=describe(m,mover,san,prev,score);
  const plan=animate?Show.plan(m,ev):null;
  G.busyUntil=performance.now()+(plan?plan.total:0);
  render(plan);
  Sfx.onMove(m,ev,plan&&plan.dur?plan.delay+plan.dur*.86:0); /* sound lands with the piece */
  if(G.mode==='bvb'){Caster.say(ev.lines);if(G.over)Caster.end()}
  if(G.over)setTimeout(showEnd,(plan?plan.total:0)+(G.mode==='bvb'?900:250));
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
    if(G.mode==='bvb')Caster.end();
    render();setTimeout(showEnd,250);
  }
}
function fmt(ms){
  if(ms<10000){const s=Math.max(0,ms)/1000;return`0:0${s.toFixed(1)}`}
  const t=Math.ceil(ms/1000),m=Math.floor(t/60),s=t%60;return`${m}:${String(s).padStart(2,'0')}`;
}
setInterval(()=>{
  if(!clockRuns())return;tickClock();renderClocks();
  /* under ten seconds: a tick each second, sharper for the last three */
  const ms=G.clocks[G.st.turn];
  if(!G.over&&ms>0&&ms<10000){const sec=Math.ceil(ms/1000);if(sec!==G.tickSec){G.tickSec=sec;Sfx.tick(sec<=3)}}else G.tickSec=0;
},100);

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
  renderPanels();
  const msg=botMsg(id),w=getWorker();
  if(w)w.postMessage(msg);else setTimeout(()=>runBotSync(id,msg),30);
}
function runBotSync(id,msg){
  if(G.thinking!==id)return;
  msg=msg||botMsg(id);
  const r=C.think(msg.fen,Object.assign({history:msg.history},msg.opt));
  onBotMove({id,move:r&&r.move?{from:r.move.from,to:r.move.to,promo:r.move.promo}:null,score:r&&r.score});
}
function onBotMove(d){
  if(d.id!==G.thinking)return;
  const bvb=G.mode==='bvb',pace=bvb?speed().ms:420,t0=performance.now();
  /* move once the bot's minimum pace has passed, the last move has finished playing out,
     and (watching at slow or normal speed) the commentator has finished the line */
  const ready=()=>{const now=performance.now();
    return now-G.botStart>=pace&&now>=G.busyUntil&&(!bvb||settings.speed==='fast'||!Voice.busy()||now-t0>7000)};
  const go=()=>{
    if(d.id!==G.thinking)return;
    if(!ready()){setTimeout(go,60);return}
    G.thinking=0;
    const m=d.move&&G.legal.find(x=>x.from===d.move.from&&x.to===d.move.to&&(x.promo||null)===(d.move.promo||null));
    if(m)play(m,true,typeof d.score==='number'?d.score:null);else render();
  };
  go();
}
function togglePause(){
  if(G.mode!=='bvb'||G.over)return;
  tickClock();
  G.paused=!G.paused;
  if(G.paused){cancelBot();Voice.stop()}
  G.lastTick=performance.now();
  render();
  maybeBot();
}

/* ---------- Rendering ---------- */
const boardEl=$('#board');
const disp=sq=>G.flipped?G.v.N-1-sq:sq; /* display index: row-major from top-left */
function render(plan){renderBoard(plan);renderPanels()}
function renderPanels(){renderPlayers();renderStatus();renderMoves();renderButtons();renderEval()}
function renderBoard(plan){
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
  if(plan)Show.run(plan);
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
const CAM_ICON='<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5M11 8.5v5M8.5 11h5"/></svg>';
const VOICE_ICON='<svg viewBox="0 0 24 24"><path d="M5 9.5h3l4-3.5v12l-4-3.5H5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>';
const MUTE_ICON='<svg viewBox="0 0 24 24"><path d="M5 9.5h3l4-3.5v12l-4-3.5H5z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/></svg>';
const PAUSE_ICON='<svg viewBox="0 0 24 24"><path d="M9 6v12M15 6v12"/></svg>',PLAY_ICON='<svg viewBox="0 0 24 24"><path d="M8 5.5v13l10-6.5z"/></svg>';
function renderButtons(){
  const bvb=G.mode==='bvb';
  const show={btnPause:bvb,btnSpeed:bvb,btnCam:bvb,btnVoice:bvb,btnUndo:!bvb,btnFlip:true,btnDraw:G.mode==='2p',btnResign:!bvb};
  for(const id in show)$('#'+id).hidden=!show[id];
  $('#btnPause').innerHTML=G.paused?`${PLAY_ICON}เล่นต่อ`:`${PAUSE_ICON}หยุดชั่วคราว`;
  $('#btnPause').disabled=!!G.over;
  $('#btnCam').innerHTML=`${CAM_ICON}กล้อง: ${settings.cam?'เปิด':'ปิด'}`;
  $('#btnVoice').innerHTML=`${settings.voice?VOICE_ICON:MUTE_ICON}เสียงบรรยาย: ${settings.voice?'เปิด':'ปิด'}`;
  $('#btnSpeed').lastChild.textContent=`ความเร็ว: ${(SPEEDS.find(s=>s.id===settings.speed)||SPEEDS[1]).name}`;
  $('#btnUndo').disabled=!humanHasMoved()||!!G.promoPending;
  $('#btnResign').disabled=!!G.over;
  $('#btnDraw').disabled=!!G.over||!G.hist.length;
  /* lay out whatever is visible: two columns on wide screens (odd one spans), one row on phones */
  const vis=Object.keys(show).filter(k=>show[k]),acts=$('.actions'),narrow=innerWidth<=900;
  acts.style.gridTemplateColumns=narrow?`repeat(${vis.length},minmax(0,1fr))`:'1fr 1fr';
  vis.forEach((id,i)=>{$('#'+id).style.gridColumn=!narrow&&vis.length%2&&i===vis.length-1?'1/-1':''});
}

/* ---------- Commentary: what each move means ---------- */
const TH={p:'เบี้ย',n:'ม้า',b:'บิชอป',r:'เรือ',q:'ควีน',k:'คิง'};
const side=c=>c==='w'?'ขาว':'ดำ';
const pick=a=>a[Math.floor(Math.random()*a.length)];
const SQ=s=>`[[${C.sqName(G.v,s)}]]`; /* squares are shown, not spoken */
const MATE_SCORE=100000;
const speed=()=>SPEEDS.find(s=>s.id===settings.speed)||SPEEDS[1];
function describe(m,mover,san,prev,score){
  const opp=mover==='w'?'b':'w',S=side(mover),O=side(opp),t=C.typ(m.piece),pc=TH[t]+S,ply=G.hist.length;
  const check=/[+#]$/.test(san),mate=!!(G.over&&G.over.reason==='mate');
  const capT=m.captured?C.typ(m.captured):null,capV=capT?VAL[capT]:0;
  const recapture=!!(capT&&prev&&prev.captured&&prev.to===m.to);
  const prevW=G.evalW;let swing=0,mateIn=0;
  if(score!=null){
    const newW=mover==='w'?score:-score;
    swing=(newW-prevW)*(mover==='w'?1:-1);
    if(Math.abs(score)>MATE_SCORE-2000)mateIn=Math.ceil((MATE_SCORE-Math.abs(score))/2);
    G.evalW=newW;
  }
  if(mate)G.evalW=mover==='w'?MATE_SCORE:-MATE_SCORE;
  const L=[],add=(t,p)=>L.push({t,p});
  if(G.mode!=='bvb')return{m,mover,san,check,mate,capT,prio:mate?3:capV>=5?2:check?1:0,lines:L};
  if(mate){
    add(pick([`รุกจน! จบเกม! บอท${S}ปิดเกมได้สวยงาม!`,`รุกจน! คิง${O}ไม่มีทางหนีแล้ว! บอท${S}คว้าชัย!`,`จบแล้ว! ${pc}ปิดฉากด้วยการรุกจน!`]),3);
  }else{
    if(m.promo){
      const pt=C.typ(m.promo);
      add(pt==='q'?pick([`เบี้ย${S}วิ่งสุดทาง กลายร่างเป็นควีน!`,`สุดทางแล้ว! ควีนตัวใหม่ของ${S}มาแล้ว!`]):`เบี้ย${S}เลื่อนขั้นเป็น${TH[pt]}!`,pt==='q'?3:2);
    }
    if(capT==='q')add(pick([`ควีน${O}ล่วงแล้ว! ${pc}เก็บไปได้!`,`โอ้โห! ${pc}กินควีน${O}ไปแล้ว!`,`ช็อกทั้งสนาม! ควีน${O}โดนกิน!`]),3);
    else if(capT==='r')add(recapture?`กินเรือคืนทันที! ${pc}ไม่ยอมเสียเปรียบ`:pick([`${pc}กินเรือ${O}! เสียหายหนัก!`,`เรือ${O}โดนเก็บที่ ${SQ(m.to)}!`]),2);
    else if(capV===3)add(recapture?pick([`กินคืนทันที! แลกหมากกันดุเดือด`,`แลกกันตรง ๆ ไม่มีใครยอมใคร`]):pick([`${pc}กิน${TH[capT]}${O}ที่ ${SQ(m.to)}`,`${S}เก็บ${TH[capT]}${O}ไปหนึ่งตัว`]),1);
    else if(capT==='p'&&Math.random()<.5)add(recapture?`${S}กินเบี้ยคืน`:`${pc}เก็บเบี้ย${O}ไป`,0);
    if(check){
      const cl=L.find(l=>l.p>=1);
      if(cl){cl.t+=' แถมรุกด้วย!';cl.p=Math.max(cl.p,2)}
      else add(pick([`รุก! คิง${O}ต้องหนีแล้ว!`,`รุกเข้าให้! ${pc}กดดันคิง${O}`,`${pc}รุก! คิง${O}อยู่ในอันตราย!`]),2);
    }
    if(m.flag==='k'||m.flag==='q')add(pick([`${S}เข้าป้อม เก็บคิงไว้ในที่ปลอดภัย`,`เข้าป้อมเรียบร้อย ${S}พร้อมบุกแล้ว`]),1);
    if(swing>=250&&!mateIn){
      const top=L.find(l=>l.p>=1);
      if(top){top.t+=' เกมพลิกแล้ว!';top.p=Math.max(top.p,2)}
      else add(pick([`เกมพลิกแล้ว! บอท${S}เจอช่องโหว่!`,`จังหวะสำคัญ! ตานี้เปลี่ยนเกมเลย!`,`บอท${S}ฉวยโอกาสได้เฉียบขาด!`]),2);
    }
    if(mateIn&&score>0&&G.mateW!==mover){G.mateW=mover;add(`บอท${S}มองเห็นทางรุกจนแล้ว! อีก ${mateIn} ตาเท่านั้น!`,2)}
    if(score!=null&&!mateIn){
      const w=G.evalW,lead=side(w>0?'w':'b'),flipSide=Math.sign(prevW)!==Math.sign(w);
      if(Math.abs(w)>=800&&(Math.abs(prevW)<800||flipSide))add(`${lead}นำห่างแล้ว! อีกฝั่งต้องหาทางสู้ด่วน`,1);
      else if(Math.abs(w)>=300&&(Math.abs(prevW)<300||flipSide))add(`${lead}เริ่มได้เปรียบแล้ว`,1);
    }
    let minors=0;for(const p of G.st.board)if(p&&!/[pPkK]/.test(p))minors++;
    if(!Caster.flags.eg&&minors<=(G.v.W>8?8:4)){Caster.flags.eg=true;add('เข้าสู่ช่วงท้ายเกมแล้ว หมากเหลือน้อยลงทุกที',1)}
    /* quiet moves: a line now and then, so the commentary breathes */
    const gap=settings.speed==='fast'?7:3;
    if(!L.length&&ply-Caster.lastPly>=gap&&Math.random()<.7){
      if(ply-Caster.lastSum>=14){
        Caster.lastSum=ply;const d=material('w')-material('b');
        add(d?`ตอนนี้${side(d>0?'w':'b')}นำแต้มหมากอยู่ ${Math.abs(d)} แต้ม`:'แต้มหมากยังสูสี ไม่มีใครยอมใคร',0);
      }else{
        const W=G.v.W,steps=Math.abs(((m.to/W)|0)-((m.from/W)|0));
        const lines={
          n:[`ม้า${S}กระโดดเข้า ${SQ(m.to)}`,`ม้า${S}ควบเข้าหาแนวรบ`],
          b:[`บิชอป${S}เปิดแนวทแยงยาว`,`บิชอป${S}เล็งเข้าที่ ${SQ(m.to)}`],
          r:[`เรือ${S}เคลื่อนเข้าแนวรบ`,`เรือ${S}เตรียมบุก`],
          q:[`ควีน${S}ออกมาลุยเองแล้ว!`,`ควีน${S}ขยับไป ${SQ(m.to)}`],
          k:Caster.flags.eg?[`คิง${S}ออกมาช่วยรบ`]:[`คิง${S}ขยับหลบภัย`],
          p:m.flag==='b'&&steps===3?[`เบี้ย${S}พุ่งไป 3 ช่องรวด!`]:G.v.W>8?[`กองทัพเบี้ย${S}เดินหน้า!`,`เบี้ย${S}ดันขึ้นไปที่ ${SQ(m.to)}`]:[`เบี้ย${S}ยึดพื้นที่เพิ่ม`,`เบี้ย${S}ดันขึ้นไปที่ ${SQ(m.to)}`],
        };
        add(pick(lines[t]),0);
      }
    }
  }
  return{m,mover,san,check,mate,capT,prio:L.reduce((a,l)=>Math.max(a,l.p),-1),lines:L};
}

/* ---------- Voice (the browser's own Thai speech, when the device has one) ---------- */
const Voice={ok:'speechSynthesis' in window,v:null,checked:false,pri:-1,
  init(){
    if(!this.ok){renderVoiceNote();return}
    const pickV=()=>{const vs=speechSynthesis.getVoices();this.v=vs.find(x=>/^th([-_]|$)/i.test(x.lang))||null;this.checked=vs.length>0;renderVoiceNote()};
    pickV();speechSynthesis.addEventListener('voiceschanged',pickV);
  },
  busy(){return this.ok&&settings.voice&&!!this.v&&(speechSynthesis.speaking||speechSynthesis.pending)},
  say(text,p){
    if(!this.ok||!this.v||!settings.voice||G.mode!=='bvb')return;
    text=text.replace(/\[\[[^\]]*\]\]/g,'').replace(/\s+/g,' ').trim();if(!text)return;
    if(speechSynthesis.speaking||speechSynthesis.pending){if(p<2&&p<=this.pri)return;speechSynthesis.cancel()}
    const u=new SpeechSynthesisUtterance(text);u.voice=this.v;u.lang=this.v.lang;
    u.rate=p>=2?1.12:1.04;u.pitch=p>=2?1.15:1;this.pri=p;u.onend=u.onerror=()=>{this.pri=-1};
    speechSynthesis.speak(u);
  },
  stop(){if(this.ok)speechSynthesis.cancel();this.pri=-1},
};
function renderVoiceNote(){
  $('#voiceNote').textContent=!Voice.ok?'เครื่องนี้ไม่รองรับเสียงพูด':Voice.checked&&!Voice.v?'ไม่พบเสียงภาษาไทยในเครื่องนี้':'';
}

/* ---------- Commentator feed ---------- */
const castEl=$('#cast');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmtLine=t=>esc(t).replace(/\[\[([^\]]*)\]\]/g,'<b class="sqn">$1</b>');
const Caster={lastPly:-9,lastSum:0,flags:{},
  reset(){this.lastPly=-9;this.lastSum=0;this.flags={};castEl.innerHTML='';Voice.stop()},
  line(t,p){
    const li=document.createElement('li');li.className='p'+p;
    const n=G.hist.length;
    li.innerHTML=`<span class="ply">${n?`${Math.ceil(n/2)}${n%2?'.':'...'}`:''}</span><span class="txt">${fmtLine(t)}</span>`;
    castEl.appendChild(li);while(castEl.children.length>60)castEl.firstChild.remove();
    castEl.scrollTo({top:castEl.scrollHeight,behavior:'smooth'});
    this.lastPly=n;
  },
  say(lines){
    if(!lines.length)return;
    for(const l of lines)this.line(l.t,l.p);
    const top=lines.slice().sort((a,b)=>b.p-a.p),minP=settings.speed==='fast'?2:0;
    const spoken=top.filter(l=>l.p>=minP).slice(0,2);
    if(spoken.length)Voice.say(spoken.map(l=>l.t).join(' '),spoken[0].p);
  },
  intro(){
    const war=G.variant==='war',w=LEVELS[G.levels.w-1].name,b=LEVELS[G.levels.b-1].name;
    const t=war?`ยินดีต้อนรับสู่สนาม Totally War! กระดาน 16 คูณ 16 กองทัพสองเท่า! บอทขาวระดับ${w} ปะทะบอทดำระดับ${b}`
      :`ยินดีต้อนรับสู่ศึกหมากรุก! บอทขาวระดับ${w} ปะทะบอทดำระดับ${b} ใครจะชนะ ไปลุ้นกัน!`;
    this.say([{t,p:2}]);
  },
  end(){
    const o=G.over;if(!o||o.reason==='mate')return;
    const t=o.reason==='timeout'?(o.winner?`หมดเวลา! บอท${side(o.winner)}ชนะไป!`:'หมดเวลา แต่หมากไม่พอจะรุกจน เกมนี้เสมอ'):
      {stalemate:'อับ! ไม่มีตาเดินแต่ไม่ได้ถูกรุก เกมนี้เสมอ!',insufficient:'หมากเหลือไม่พอจะรุกจน เสมอกันไป',fifty:'ครบ 50 ตาไม่มีใครกินหรือเดินเบี้ย เสมอ!',repetition:'ตำแหน่งซ้ำ 3 ครั้ง ต่างฝ่ายต่างไม่ยอม เสมอ!'}[o.reason]||'จบเกมแล้ว';
    this.say([{t,p:3}]);
  },
};

/* ---------- Motion: piece flight, capture bursts, camera ---------- */
const camEl=$('#cam'),bannerEl=$('#banner'),wrapEl=$('#boardWrap');
const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const pieceEl=sq=>boardEl.querySelector(`[data-sq="${sq}"] .pc`);
const sqEl=sq=>boardEl.querySelector(`[data-sq="${sq}"]`);
const Show={timers:[],lastZoom:-99,
  reset(){this.timers.forEach(clearTimeout);this.timers=[];camEl.style.transform='';wrapEl.classList.remove('zoomed');bannerEl.classList.remove('show');this.lastZoom=-99},
  later(fn,ms){this.timers.push(setTimeout(fn,ms))},
  plan(m,ev){
    if(reducedMotion())return{m,ev,dur:0,delay:0,hold:0,zoom:false,banner:false,total:0};
    const bvb=G.mode==='bvb',f=bvb?({slow:1.5,normal:1.2,fast:.6}[settings.speed]||1.2):1;
    const W=G.v.W,dist=Math.max(Math.abs(m.from%W-m.to%W),Math.abs(((m.from/W)|0)-((m.to/W)|0)));
    const dur=Math.round((240+Math.min(dist,8)*22)*f);
    const zoom=bvb&&settings.cam&&settings.speed!=='fast'&&ev.prio>=2&&(ev.prio>=3||G.hist.length-this.lastZoom>=4);
    if(zoom)this.lastZoom=G.hist.length;
    const delay=zoom?560:0,hold=zoom?(settings.speed==='slow'?1900:1400):0;
    const banner=bvb&&ev.prio>=2&&settings.speed!=='fast';
    return{m,ev,dur,delay,hold,zoom,banner,total:delay+dur+hold+(zoom?560:0)+(ev.mate?900:0)};
  },
  run(p){
    const{m,ev,dur,delay}=p;
    if(p.zoom){this.zoomTo(m.from,m.to);this.later(()=>this.zoomOut(),delay+dur+p.hold)}
    if(p.banner&&ev.lines.length){const top=ev.lines.slice().sort((a,b)=>b.p-a.p)[0].t;this.banner(top,delay+dur*.5,dur*.5+p.hold+600)}
    if(!dur)return;
    this.slide(m.from,m.to,dur,delay,C.typ(m.piece)==='n');
    if(m.flag==='k')this.slide(m.to+1,m.to-1,dur,delay,false);
    if(m.flag==='q')this.slide(m.to-2,m.to+1,dur,delay,false);
    if(m.captured)this.vanish(m.flag==='e'?m.capSq:m.to,m.captured,delay+dur*.8,G.mode==='bvb'||VAL[C.typ(m.captured)]>=3);
    this.ring(m.to,delay+dur*.84,m.captured?'cap':m.promo?'pr':'land');
    if(m.promo)this.pop(m.to,delay+dur);
    if(G.mode==='bvb'&&(ev.capT==='q'||ev.mate))this.later(()=>this.shake(),delay+dur*.84);
    if(ev.mate)this.topple(delay+dur+350);
  },
  slide(from,to,dur,delay,hop){
    const el=pieceEl(to);if(!el)return;
    const W=G.v.W,a=disp(from),b=disp(to),dx=(a%W-b%W)*100,dy=(((a/W)|0)-((b/W)|0))*100;
    const lift=G.v.W>8?1.28:1.16,arc=hop?-38:-8;
    el.classList.add('anim');
    el.animate([
      {transform:`translate(${dx}%,${dy}%) scale(1)`},
      {transform:`translate(${dx*.5}%,${dy*.5+arc}%) scale(${lift})`,offset:.5},
      {transform:'translate(0,0) scale(1.06)',offset:.86},
      {transform:'translate(0,0) scale(1)'},
    ],{duration:dur,delay,easing:'cubic-bezier(.45,.05,.3,1)',fill:'backwards'}).onfinish=()=>el.classList.remove('anim');
  },
  vanish(sq,p,at,sparks){
    const host=sqEl(sq);if(!host)return;
    const g=document.createElement('div');g.className='capghost';g.innerHTML=pieceSVG(p);host.appendChild(g);
    const total=at+440;
    g.animate([{opacity:1,transform:'none'},{opacity:1,transform:'none',offset:at/total},{opacity:0,transform:'translateY(-22%) scale(1.4) rotate(16deg)'}],{duration:total,easing:'ease-out',fill:'forwards'}).onfinish=()=>g.remove();
    if(!sparks)return;
    for(let i=0;i<8;i++){
      const s=document.createElement('i');s.className='spark';host.appendChild(s);
      const ang=i/8*Math.PI*2+Math.random()*.4,r=120+Math.random()*80;
      s.animate([{opacity:0,transform:'translate(-50%,-50%) scale(1)'},{opacity:1,transform:'translate(-50%,-50%) scale(1)',offset:.08},{opacity:0,transform:`translate(calc(-50% + ${Math.cos(ang)*r}%),calc(-50% + ${Math.sin(ang)*r}%)) scale(.4)`}],{duration:520,delay:at,easing:'cubic-bezier(.2,.7,.3,1)',fill:'backwards'}).onfinish=()=>s.remove();
    }
  },
  ring(sq,at,kind){
    const host=sqEl(sq);if(!host)return;
    const r=document.createElement('i');r.className='ring '+kind;host.appendChild(r);
    r.animate([{opacity:0,transform:'scale(.3)'},{opacity:.95,transform:'scale(.45)',offset:.12},{opacity:0,transform:'scale(1.45)'}],{duration:kind==='land'?380:520,delay:at,easing:'ease-out',fill:'backwards'}).onfinish=()=>r.remove();
  },
  pop(sq,at){const el=pieceEl(sq);if(el)el.animate([{transform:'scale(1)',filter:'brightness(1)'},{transform:'scale(1.35)',filter:'brightness(1.5)'},{transform:'scale(1)',filter:'brightness(1)'}],{duration:520,delay:at,easing:'ease-out'})},
  shake(){wrapEl.animate([{transform:'none'},{transform:'translate(-5px,2px)'},{transform:'translate(5px,-3px)'},{transform:'translate(-3px,-2px)'},{transform:'translate(2px,2px)'},{transform:'none'}],{duration:380,easing:'ease-out'})},
  topple(at){
    const k=G.st.turn==='w'?G.st.kw:G.st.kb,el=pieceEl(k);if(!el)return;
    el.animate([{transform:'none'},{transform:'translate(14%,10%) rotate(78deg) scale(.95)'}],{duration:700,delay:at,easing:'cubic-bezier(.5,0,.75,0)',fill:'forwards'});
  },
  zoomTo(from,to){
    const v=G.v,W=v.W,H=v.H,a=disp(from),b=disp(to),ax=a%W,ay=(a/W)|0,bx=b%W,by=(b/W)|0;
    const span=Math.max(Math.abs(ax-bx),Math.abs(ay-by))+1,maxS=W>8?3.2:2;
    const s=Math.max(1.35,Math.min(maxS,W/(span+2.5)));
    const cx=((ax+bx)/2+.5)/W,cy=((ay+by)/2+.5)/H;
    const tx=Math.min(0,Math.max(1-s,.5-s*cx)),ty=Math.min(0,Math.max(1-s,.5-s*cy));
    camEl.style.transform=`translate(${(tx*100).toFixed(2)}%,${(ty*100).toFixed(2)}%) scale(${s.toFixed(3)})`;
    wrapEl.classList.add('zoomed');
  },
  zoomOut(){camEl.style.transform='';wrapEl.classList.remove('zoomed')},
  banner(t,at,len){
    this.later(()=>{bannerEl.innerHTML=fmtLine(t);bannerEl.classList.add('show')},at);
    this.later(()=>bannerEl.classList.remove('show'),at+len);
  },
};

/* ---------- Eval bar (watch mode) ---------- */
function renderEval(){
  const on=G.mode==='bvb';$('#evalbar').hidden=!on;$('#castCard').hidden=!on;
  if(!on)return;
  const w=G.evalW,mate=Math.abs(w)>MATE_SCORE-2000;
  const pct=mate?(w>0?97:3):50+46*Math.tanh(w/700);
  $('#evFill').style.width=pct.toFixed(1)+'%';
  $('#evText').textContent=G.over&&G.over.reason==='mate'?'รุกจน':mate?`${side(w>0?'w':'b')}รุกจนใน ${Math.ceil((MATE_SCORE-Math.abs(w))/2)}`:Math.abs(w)<20?'สูสี':`${side(w>0?'w':'b')} +${(Math.abs(w)/100).toFixed(1)}`;
}

/* ---------- Sound effects: synthesised with Web Audio, no audio files ---------- */
const Sfx={ctx:null,out:null,noise:null,
  ensure(){
    if(!settings.sfx)return null;
    if(!this.ctx){
      const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;
      const c=this.ctx=new AC();
      /* a gentle compressor keeps stacked hits from clipping */
      const comp=c.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;comp.connect(c.destination);
      this.out=c.createGain();this.out.gain.value=.6;this.out.connect(comp);
      const n=Math.floor(c.sampleRate*.6),b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);
      for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
      this.noise=b;
    }
    if(this.ctx.state==='suspended')this.ctx.resume();
    return this.ctx;
  },
  at(ms){return this.ctx.currentTime+.01+Math.max(0,ms)/1000},
  env(t,g,peak,dur,attack=.002){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+dur)},
  /* a knock: filtered noise for the click, a falling sine for the body of the wood */
  knock(t,{freq=1500,q=1.6,dur=.045,gain=.8,type='bandpass',body=190,bodyGain=.5,bodyDur=.08}={}){
    const c=this.ctx,src=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
    src.buffer=this.noise;f.type=type;f.frequency.value=freq;f.Q.value=q;this.env(t,g,gain,dur);
    src.connect(f);f.connect(g);g.connect(this.out);src.start(t,Math.random()*.4);src.stop(t+dur+.03);
    if(body){
      const o=c.createOscillator(),og=c.createGain();o.type='sine';
      o.frequency.setValueAtTime(body,t);o.frequency.exponentialRampToValueAtTime(body*.55,t+bodyDur);
      this.env(t,og,bodyGain,bodyDur);o.connect(og);og.connect(this.out);o.start(t);o.stop(t+bodyDur+.03);
    }
  },
  tone(t,freq,dur,{type='sine',gain=.25,attack=.006}={}){
    const c=this.ctx,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=freq;
    this.env(t,g,gain,dur,attack);o.connect(g);g.connect(this.out);o.start(t);o.stop(t+dur+.03);
  },
  move(ms){if(!this.ensure())return;const v=.9+Math.random()*.2;this.knock(this.at(ms),{freq:1500*v,body:190*v})},
  capture(ms,val){
    if(!this.ensure())return;const t=this.at(ms);
    this.knock(t,{freq:2400,q:.9,dur:.07,gain:1,body:150,bodyGain:.75,bodyDur:.11});
    this.knock(t+.04,{freq:1100,q:1.3,dur:.06,gain:.45,body:0});
    if(val>=5){ /* rook or queen: a low boom and a scatter of high noise */
      this.tone(t,72,.42,{gain:.55,attack:.004});
      this.knock(t+.02,{freq:5200,q:.5,dur:.28,gain:.22,type:'highpass',body:0});
    }
  },
  castle(ms){this.move(ms);this.move(ms+115)},
  promote(ms){if(!this.ensure())return;const t=this.at(ms);[523.3,659.3,784,1046.5].forEach((f,i)=>this.tone(t+i*.075,f,.38,{type:'triangle',gain:.16}))},
  check(ms){if(!this.ensure())return;const t=this.at(ms);this.tone(t,880,.15,{type:'triangle',gain:.2});this.tone(t+.12,1174.7,.24,{type:'triangle',gain:.2})},
  end(kind){
    if(!this.ensure())return;const t=this.at(0);
    const seq=kind==='win'?[[523.3,0],[659.3,.12],[784,.24],[1046.5,.36]]:kind==='lose'?[[440,0],[370,.16],[311.1,.32],[261.6,.5]]:[[523.3,0],[659.3,.2]];
    for(const[f,d]of seq)this.tone(t+d,f,kind==='lose'?.5:.45,{type:'triangle',gain:.2});
    if(kind==='win')for(const f of[523.3,659.3,784])this.tone(t+.5,f,1.1,{type:'sine',gain:.1,attack:.02});
  },
  tick(urgent){if(!this.ensure())return;this.knock(this.at(0),{freq:urgent?4200:3200,q:5,dur:.025,gain:urgent?.7:.45,body:0})},
  onMove(m,ev,land){
    if(!settings.sfx)return;
    if(m.flag==='k'||m.flag==='q')this.castle(land);
    else if(m.captured)this.capture(land,VAL[C.typ(m.captured)]);
    else this.move(land);
    if(m.promo)this.promote(land+90);
    if(ev.check&&!ev.mate)this.check(land+130);
  },
};
/* browsers only start audio after the person touches the page */
const unlockAudio=()=>{if(settings.sfx)Sfx.ensure()};
addEventListener('pointerdown',unlockAudio,{passive:true});addEventListener('keydown',unlockAudio);
const SFX_ON='<svg viewBox="0 0 24 24"><path d="M5 9.5h3l4-3.5v12l-4-3.5H5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>';
const SFX_OFF='<svg viewBox="0 0 24 24"><path d="M5 9.5h3l4-3.5v12l-4-3.5H5z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/></svg>';
function renderSfx(){const b=$('#btnSfx');b.innerHTML=settings.sfx?SFX_ON:SFX_OFF;const l=settings.sfx?'ปิดเสียงเอฟเฟกต์':'เปิดเสียงเอฟเฟกต์';b.title=l;b.setAttribute('aria-label',l);b.setAttribute('aria-pressed',String(!settings.sfx))}
function toggleSfx(){settings.sfx=!settings.sfx;saveSettings();renderSfx();if(settings.sfx){Sfx.ensure();Sfx.move(0)}}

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
  if(!o.sfx){o.sfx=true;Sfx.end(!o.winner?'draw':G.mode==='bot'&&o.winner!==G.human?'lose':'win')}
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
$('#btnCam').addEventListener('click',()=>{settings.cam=!settings.cam;saveSettings();if(!settings.cam)Show.zoomOut();renderButtons()});
$('#btnVoice').addEventListener('click',()=>{settings.voice=!settings.voice;saveSettings();if(!settings.voice)Voice.stop();renderButtons()});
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
  else if(e.key==='m'&&!e.ctrlKey&&!e.metaKey)toggleSfx();
  else if(e.key===' '&&G.mode==='bvb'){e.preventDefault();togglePause()}
  else if(e.key==='Escape'&&G.sel>=0){G.sel=-1;render()}
});
addEventListener('resize',renderButtons);

Voice.init();
$('#btnSfx').addEventListener('click',toggleSfx);renderSfx();
newGame();
})();
