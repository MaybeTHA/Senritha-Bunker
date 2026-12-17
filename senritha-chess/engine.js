/* Senritha's Chess: rules, notation and the bot's search.
   Loaded by the page (rules) and as a Web Worker (bot). Squares are 0..63, 0 = a8, 63 = h1.
   Pieces are FEN letters: uppercase white, lowercase black, null empty. */
(function(root){
'use strict';

const START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const FILES='abcdefgh';
const sqName=i=>FILES[i&7]+(8-(i>>3));
const isW=p=>p<'a';
const typ=p=>p.toLowerCase();

/* ---------- Geometry ---------- */
function build(deltas,slide){
  const out=[];
  for(let s=0;s<64;s++){
    const f=s&7,r=s>>3,list=[];
    for(const[df,dr]of deltas){
      if(slide){const ray=[];let x=f+df,y=r+dr;while(x>=0&&x<8&&y>=0&&y<8){ray.push(y*8+x);x+=df;y+=dr}list.push(ray)}
      else{const x=f+df,y=r+dr;if(x>=0&&x<8&&y>=0&&y<8)list.push(y*8+x)}
    }
    out.push(list);
  }
  return out;
}
const KN=build([[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]]);
const KG=build([[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]]);
const RR=build([[1,0],[-1,0],[0,1],[0,-1]],true);
const BR=build([[1,1],[1,-1],[-1,1],[-1,-1]],true);
const PA={w:build([[-1,-1],[1,-1]]),b:build([[-1,1],[1,1]])}; /* squares a pawn on s attacks */
/* castling rights kept after a move touches a square: K=1 Q=2 k=4 q=8 */
const CR=new Array(64).fill(15);CR[63]=14;CR[56]=13;CR[60]=12;CR[7]=11;CR[0]=7;CR[4]=3;

/* ---------- FEN ---------- */
function fromFEN(fen){
  const[pl,t,c,e,h,fu]=fen.trim().split(/\s+/);
  const board=new Array(64).fill(null);let i=0;
  for(const ch of pl){if(ch==='/')continue;if(ch>='1'&&ch<='8')i+=+ch;else board[i++]=ch}
  let castle=0;if(c&&c!=='-'){if(c.includes('K'))castle|=1;if(c.includes('Q'))castle|=2;if(c.includes('k'))castle|=4;if(c.includes('q'))castle|=8}
  const st={board,turn:t==='b'?'b':'w',castle,ep:e&&e!=='-'?FILES.indexOf(e[0])+8*(8-+e[1]):-1,half:+h||0,full:+fu||1,kw:board.indexOf('K'),kb:board.indexOf('k')};
  return st;
}
function toFEN(st){
  let s='';
  for(let r=0;r<8;r++){let n=0;for(let f=0;f<8;f++){const p=st.board[r*8+f];if(p){if(n){s+=n;n=0}s+=p}else n++}if(n)s+=n;if(r<7)s+='/'}
  const c=(st.castle&1?'K':'')+(st.castle&2?'Q':'')+(st.castle&4?'k':'')+(st.castle&8?'q':'');
  return `${s} ${st.turn} ${c||'-'} ${st.ep<0?'-':sqName(st.ep)} ${st.half} ${st.full}`;
}
/* Position identity for repetition: board, side, rights, and en passant only when a capture is possible. */
function key(st){
  const f=toFEN(st).split(' ');
  return f.slice(0,3).join(' ')+' '+(epCapturable(st)?f[3]:'-');
}
function epCapturable(st){
  if(st.ep<0)return false;const P=st.turn==='w'?'P':'p';
  return PA[st.turn==='w'?'b':'w'][st.ep].some(s=>st.board[s]===P);
}

/* ---------- Attacks ---------- */
function attacked(b,sq,by){
  const w=by==='w',P=w?'P':'p',N=w?'N':'n',B=w?'B':'b',R=w?'R':'r',Q=w?'Q':'q',K=w?'K':'k';
  for(const s of PA[w?'b':'w'][sq])if(b[s]===P)return true;
  for(const s of KN[sq])if(b[s]===N)return true;
  for(const s of KG[sq])if(b[s]===K)return true;
  for(const ray of RR[sq])for(const s of ray){const p=b[s];if(p){if(p===R||p===Q)return true;break}}
  for(const ray of BR[sq])for(const s of ray){const p=b[s];if(p){if(p===B||p===Q)return true;break}}
  return false;
}
const kingSq=(st,c)=>c==='w'?st.kw:st.kb;
const other=c=>c==='w'?'b':'w';
function inCheck(st){return attacked(st.board,kingSq(st,st.turn),other(st.turn))}

/* ---------- Moves ---------- */
/* flag: n normal, c capture, b pawn double step, e en passant, k castle king side, q castle queen side */
const mv=(from,to,piece,captured,flag,promo)=>({from,to,piece,captured:captured||null,flag,promo:promo||null});
function gen(st,capsOnly){
  const b=st.board,us=st.turn,w=us==='w',out=[];
  for(let s=0;s<64;s++){
    const p=b[s];if(!p||isW(p)!==w)continue;
    const t=typ(p);
    if(t==='p'){
      const dir=w?-8:8,promoRank=w?0:7,one=s+dir;
      const push=(to,cap,flag)=>{if((to>>3)===promoRank){for(const q of capsOnly?'q':'qrbn')out.push(mv(s,to,p,cap,flag,w?q.toUpperCase():q))}else out.push(mv(s,to,p,cap,flag))};
      if(b[one]==null&&(!capsOnly||(one>>3)===promoRank)){
        push(one,null,'n');
        if(!capsOnly&&(s>>3)===(w?6:1)&&b[one+dir]==null)out.push(mv(s,one+dir,p,null,'b'));
      }
      for(const to of PA[us][s]){
        const q=b[to];
        if(q&&isW(q)!==w)push(to,q,'c');
        else if(to===st.ep&&!q)out.push(mv(s,to,p,w?'p':'P','e'));
      }
    }else if(t==='n'||t==='k'){
      for(const to of(t==='n'?KN:KG)[s]){const q=b[to];if(!q){if(!capsOnly)out.push(mv(s,to,p,null,'n'))}else if(isW(q)!==w)out.push(mv(s,to,p,q,'c'))}
      if(t==='k'&&!capsOnly)castles(st,s,p,out);
    }else{
      const rays=t==='r'?RR[s]:t==='b'?BR[s]:RR[s].concat(BR[s]);
      for(const ray of rays)for(const to of ray){const q=b[to];if(!q){if(!capsOnly)out.push(mv(s,to,p,null,'n'))}else{if(isW(q)!==w)out.push(mv(s,to,p,q,'c'));break}}
    }
  }
  return out;
}
function castles(st,s,p,out){
  const b=st.board,w=st.turn==='w',them=w?'b':'w',home=w?60:4;
  if(s!==home)return;
  const kRight=w?1:4,qRight=w?2:8;
  if(st.castle&kRight&&b[home+3]===(w?'R':'r')&&!b[home+1]&&!b[home+2]&&!attacked(b,home,them)&&!attacked(b,home+1,them)&&!attacked(b,home+2,them))out.push(mv(home,home+2,p,null,'k'));
  if(st.castle&qRight&&b[home-4]===(w?'R':'r')&&!b[home-1]&&!b[home-2]&&!b[home-3]&&!attacked(b,home,them)&&!attacked(b,home-1,them)&&!attacked(b,home-2,them))out.push(mv(home,home-2,p,null,'q'));
}
function make(st,m){
  const b=st.board,u={castle:st.castle,ep:st.ep,half:st.half};
  b[m.to]=m.promo||m.piece;b[m.from]=null;
  if(m.flag==='e')b[m.to+(st.turn==='w'?8:-8)]=null;
  else if(m.flag==='k'){b[m.to-1]=b[m.to+1];b[m.to+1]=null}
  else if(m.flag==='q'){b[m.to+1]=b[m.to-2];b[m.to-2]=null}
  if(m.piece==='K')st.kw=m.to;else if(m.piece==='k')st.kb=m.to;
  st.castle&=CR[m.from]&CR[m.to];
  st.ep=m.flag==='b'?(m.from+m.to)>>1:-1;
  st.half=(m.piece==='P'||m.piece==='p'||m.captured)?0:st.half+1;
  if(st.turn==='b')st.full++;
  st.turn=other(st.turn);
  return u;
}
function unmake(st,m,u){
  const b=st.board;
  st.turn=other(st.turn);if(st.turn==='b')st.full--;
  st.castle=u.castle;st.ep=u.ep;st.half=u.half;
  b[m.from]=m.piece;
  if(m.flag==='e'){b[m.to]=null;b[m.to+(st.turn==='w'?8:-8)]=m.captured}
  else b[m.to]=m.captured;
  if(m.flag==='k'){b[m.to+1]=b[m.to-1];b[m.to-1]=null}
  else if(m.flag==='q'){b[m.to-2]=b[m.to+1];b[m.to+1]=null}
  if(m.piece==='K')st.kw=m.from;else if(m.piece==='k')st.kb=m.from;
}
function legalMoves(st){
  const us=st.turn,out=[];
  for(const m of gen(st,false)){const u=make(st,m);if(!attacked(st.board,kingSq(st,us),st.turn))out.push(m);unmake(st,m,u)}
  return out;
}
function insufficient(st){
  const minors=[];
  for(let s=0;s<64;s++){const p=st.board[s];if(!p)continue;const t=typ(p);
    if(t==='k')continue;if(t==='p'||t==='r'||t==='q')return false;minors.push({t,s,w:isW(p)})}
  if(minors.length<=1)return true;
  /* only bishops, all on one colour of square */
  if(minors.every(m=>m.t==='b')){const c=minors.map(m=>((m.s>>3)+(m.s&7))&1);return c.every(x=>x===c[0])}
  return false;
}
/* Can this side still mate at all? Used when the other side runs out of time. */
function canMate(st,c){
  let n=0,b=0;
  for(const p of st.board){if(!p||(c==='w')!==isW(p))continue;const t=typ(p);if(t==='p'||t==='r'||t==='q')return true;if(t==='n')n++;if(t==='b')b++}
  return n+b>=2;
}
function san(st,m,legal){
  let s;
  if(m.flag==='k')s='O-O';
  else if(m.flag==='q')s='O-O-O';
  else{
    const t=typ(m.piece);
    if(t==='p'){s=(m.captured?FILES[m.from&7]+'x':'')+sqName(m.to)+(m.promo?'='+m.promo.toUpperCase():'')}
    else{
      s=t.toUpperCase();
      const amb=legal.filter(o=>o.piece===m.piece&&o.to===m.to&&o.from!==m.from);
      if(amb.length){
        const sameFile=amb.some(o=>(o.from&7)===(m.from&7)),sameRank=amb.some(o=>(o.from>>3)===(m.from>>3));
        s+=!sameFile?FILES[m.from&7]:!sameRank?String(8-(m.from>>3)):sqName(m.from);
      }
      s+=(m.captured?'x':'')+sqName(m.to);
    }
  }
  const u=make(st,m);const chk=inCheck(st);const mate=chk&&legalMoves(st).length===0;unmake(st,m,u);
  return s+(mate?'#':chk?'+':'');
}

/* ---------- Evaluation ---------- */
const PV={p:100,n:320,b:330,r:500,q:900,k:0};
const PST={
p:[0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,20,20,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0],
n:[-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50],
b:[-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20],
r:[0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0],
q:[-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20],
};
const KMID=[-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20];
const KEND=[-50,-40,-30,-20,-20,-30,-40,-50,-30,-20,-10,0,0,-10,-20,-30,-30,-10,20,30,30,20,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,20,30,30,20,-10,-30,-30,-30,0,0,0,0,-30,-30,-50,-30,-30,-30,-30,-30,-30,-50];
const PASSED=[0,10,15,25,40,65,100,0]; /* by ranks advanced */
const PHASE_MAX=2*(2*320+2*330+2*500+900);
function evaluate(st){
  const b=st.board;let sc=0,phase=0,wMat=0,bMat=0,wBish=0,bBish=0;
  const wp=[],bp=[],wFile=new Int8Array(8),bFile=new Int8Array(8);
  for(let s=0;s<64;s++){
    const p=b[s];if(!p)continue;const w=isW(p),t=typ(p);
    if(t==='k')continue;
    const v=PV[t]+PST[t][w?s:s^56];
    if(w){sc+=v;wMat+=PV[t]}else{sc-=v;bMat+=PV[t]}
    if(t==='p'){if(w){wp.push(s);wFile[s&7]++}else{bp.push(s);bFile[s&7]++}}
    else phase+=PV[t];
    if(t==='b'){if(w)wBish++;else bBish++}
  }
  if(wBish>1)sc+=30;if(bBish>1)sc-=30;
  const eg=1-Math.min(1,phase/PHASE_MAX);
  /* kings blend from shelter to centre as pieces come off */
  sc+=Math.round(KMID[st.kw]*(1-eg)+KEND[st.kw]*eg);
  sc-=Math.round(KMID[st.kb^56]*(1-eg)+KEND[st.kb^56]*eg);
  /* pawn structure */
  for(let f=0;f<8;f++){if(wFile[f]>1)sc-=12*(wFile[f]-1);if(bFile[f]>1)sc+=12*(bFile[f]-1)}
  for(const s of wp){const f=s&7,r=s>>3;let passed=true;
    for(const o of bp){const of=o&7;if(Math.abs(of-f)<=1&&(o>>3)<r){passed=false;break}}
    if(passed)sc+=Math.round(PASSED[6-r]*(0.5+eg))}
  for(const s of bp){const f=s&7,r=s>>3;let passed=true;
    for(const o of wp){const of=o&7;if(Math.abs(of-f)<=1&&(o>>3)>r){passed=false;break}}
    if(passed)sc-=Math.round(PASSED[r-1]*(0.5+eg))}
  /* mop-up: the side ahead drives the bare king to an edge and walks its own king over */
  const diff=wMat-bMat;
  if(eg>0.6&&Math.abs(diff)>=300){
    const lead=diff>0?1:-1,win=lead>0?st.kw:st.kb,lose=lead>0?st.kb:st.kw;
    const cd=Math.max(3-(lose&7),(lose&7)-4)+Math.max(3-(lose>>3),(lose>>3)-4);
    const kd=Math.abs((win&7)-(lose&7))+Math.abs((win>>3)-(lose>>3));
    sc+=lead*(cd*12+(14-kd)*5);
  }
  return st.turn==='w'?sc:-sc;
}

/* ---------- Hashing ---------- */
const Z=(()=>{let a=0x9E3779B9;const rnd=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return(t^t>>>14)>>>0};
  const n=12*64+1+16+8,lo=new Uint32Array(n),hi=new Uint32Array(n);for(let i=0;i<n;i++){lo[i]=rnd();hi[i]=rnd()&0xFFFFF}return{lo,hi}})();
const PI={P:0,N:1,B:2,R:3,Q:4,K:5,p:6,n:7,b:8,r:9,q:10,k:11};
function hash(st){
  let a=0,h=0;const b=st.board;
  for(let s=0;s<64;s++){const p=b[s];if(p){const i=PI[p]*64+s;a^=Z.lo[i];h^=Z.hi[i]}}
  if(st.turn==='b'){a^=Z.lo[768];h^=Z.hi[768]}
  a^=Z.lo[769+st.castle];h^=Z.hi[769+st.castle];
  if(st.ep>=0&&epCapturable(st)){a^=Z.lo[785+(st.ep&7)];h^=Z.hi[785+(st.ep&7)]}
  return h*4294967296+(a>>>0);
}

/* ---------- Search ---------- */
const MATE=100000,INF=1e9,EXACT=0,LOWER=1,UPPER=2;
const mkey=m=>m.from|m.to<<6|(m.promo?'qrbn'.indexOf(typ(m.promo))+1:0)<<12;
function think(fen,opt){
  const st=fromFEN(fen);
  const root=legalMoves(st);
  if(!root.length)return null;
  if(root.length===1)return{move:root[0],depth:0,score:0};
  const deadline=Date.now()+opt.timeMs;
  let nodes=0,stop=false;
  const tt=new Map(),killers=[],hist=new Int32Array(4096),path=[];
  const seen=new Set();for(const f of opt.history||[])seen.add(hash(fromFEN(f)));
  const tick=()=>{if((++nodes&1023)===0&&Date.now()>deadline)stop=true;return stop};
  const order=(moves,ttKey,ply)=>{
    const k=killers[ply]||[];
    for(const m of moves){
      const id=mkey(m);
      m.o=id===ttKey?1e7:m.captured?1e6+PV[typ(m.captured)]*10-PV[typ(m.piece)]/10:m.promo?9e5:id===k[0]?8e5:id===k[1]?7e5:hist[m.from*64+m.to];
    }
    moves.sort((x,y)=>y.o-x.o);
  };
  function qs(alpha,beta){
    if(tick())return 0;
    const stand=evaluate(st);
    if(stand>=beta)return stand;
    if(stand>alpha)alpha=stand;
    const us=st.turn,moves=gen(st,true);order(moves,-1,0);
    for(const m of moves){
      if(!m.promo&&stand+PV[typ(m.captured)]+200<alpha)continue;
      const u=make(st,m);
      if(attacked(st.board,kingSq(st,us),st.turn)){unmake(st,m,u);continue}
      const sc=-qs(-beta,-alpha);unmake(st,m,u);
      if(stop)return 0;
      if(sc>=beta)return sc;
      if(sc>alpha)alpha=sc;
    }
    return alpha;
  }
  function ab(depth,alpha,beta,ply){
    if(tick())return 0;
    const h=hash(st);
    if(ply>0&&(st.half>=100||seen.has(h)||path.includes(h)))return 0;
    const us=st.turn,chk=attacked(st.board,kingSq(st,us),other(us));
    if(chk&&ply<40)depth++;
    if(depth<=0)return qs(alpha,beta);
    const e=tt.get(h);let ttKey=-1;
    if(e){ttKey=e.m;
      if(ply>0&&e.d>=depth){const s=e.s>MATE-1000?e.s-ply:e.s<-MATE+1000?e.s+ply:e.s;
        if(e.f===EXACT||(e.f===LOWER&&s>=beta)||(e.f===UPPER&&s<=alpha))return s}}
    const moves=gen(st,false);order(moves,ttKey,ply);
    let best=-INF,bestKey=-1,legal=0;const a0=alpha;
    path.push(h);
    for(const m of moves){
      const u=make(st,m);
      if(attacked(st.board,kingSq(st,us),st.turn)){unmake(st,m,u);continue}
      legal++;let sc;
      if(legal===1)sc=-ab(depth-1,-beta,-alpha,ply+1);
      else{sc=-ab(depth-1,-alpha-1,-alpha,ply+1);if(!stop&&sc>alpha&&sc<beta)sc=-ab(depth-1,-beta,-alpha,ply+1)}
      unmake(st,m,u);
      if(stop){path.pop();return 0}
      if(sc>best){best=sc;bestKey=mkey(m)}
      if(sc>alpha)alpha=sc;
      if(alpha>=beta){
        if(!m.captured){const k=killers[ply]||(killers[ply]=[-1,-1]);if(k[0]!==mkey(m)){k[1]=k[0];k[0]=mkey(m)}hist[m.from*64+m.to]+=depth*depth}
        break;
      }
    }
    path.pop();
    if(!legal)return chk?-MATE+ply:0;
    const s=best>MATE-1000?best+ply:best<-MATE+1000?best-ply:best;
    tt.set(h,{d:depth,s,f:best<=a0?UPPER:best>=beta?LOWER:EXACT,m:bestKey});
    return best;
  }
  const rootSearch=(m,d,a,b)=>{const u=make(st,m);const s=-ab(d-1,-b,-a,1);unmake(st,m,u);return s};

  /* Lower levels: fixed depth, every root move scored on a full window, then blurred by noise. */
  if(opt.noise){
    let best=null,bestSc=-INF;
    for(const m of root){
      const sc=rootSearch(m,opt.depth,-INF,INF);
      if(stop)break;
      const blurred=sc+(Math.random()*2-1)*opt.noise;
      if(blurred>bestSc){bestSc=blurred;best=m}
    }
    return{move:best||root[Math.floor(Math.random()*root.length)],depth:opt.depth,score:bestSc};
  }

  /* Higher levels: iterative deepening with principal variation search. */
  let bestMove=root[0],bestScore=0,done=0;const t0=Date.now();
  for(let d=1;d<=opt.depth;d++){
    order(root,d>1?mkey(bestMove):-1,0);
    let alpha=-INF,iterBest=null,iterScore=-INF;
    for(const m of root){
      let sc;
      if(!iterBest)sc=rootSearch(m,d,-INF,INF);
      else{sc=rootSearch(m,d,alpha,alpha+1);if(!stop&&sc>alpha)sc=rootSearch(m,d,alpha,INF)}
      if(stop)break;
      if(sc>iterScore){iterScore=sc;iterBest=m}
      if(sc>alpha)alpha=sc;
    }
    if(stop){if(iterBest&&iterBest===root[0]&&iterScore>=bestScore){bestMove=iterBest;bestScore=iterScore}break}
    bestMove=iterBest;bestScore=iterScore;done=d;
    if(Math.abs(bestScore)>MATE-1000)break;
    if(Date.now()-t0>opt.timeMs*0.5)break;
  }
  return{move:bestMove,depth:done,score:bestScore,nodes};
}

const Chess={START,FILES,sqName,isW,typ,fromFEN,toFEN,key,gen,legalMoves,make,unmake,inCheck,attacked,insufficient,canMate,san,evaluate,think};
root.Chess=Chess;

/* ---------- Worker entry ---------- */
if(typeof WorkerGlobalScope!=='undefined'&&root instanceof WorkerGlobalScope){
  root.onmessage=e=>{
    const{id,fen,history,opt}=e.data;
    const r=think(fen,Object.assign({history},opt));
    root.postMessage({id,move:r&&r.move?{from:r.move.from,to:r.move.to,promo:r.move.promo}:null,depth:r&&r.depth,score:r&&r.score});
  };
}
if(typeof module!=='undefined')module.exports=Chess;
})(typeof self!=='undefined'?self:globalThis);
