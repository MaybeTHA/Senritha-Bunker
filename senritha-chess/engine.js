/* Senritha's Chess: rules, notation and the bot's search, for any board size.
   Loaded by the page (rules) and as a Web Worker (bot).
   A board is W files by H ranks; square index = row*W + file, row 0 is Black's back rank.
   Pieces are FEN letters: uppercase white, lowercase black, null empty. */
(function(root){
'use strict';

const FILES='abcdefghijklmnopqrstuvwxyz';
const isW=p=>p<'a';
const typ=p=>p.toLowerCase();
const other=c=>c==='w'?'b':'w';
const NONE=[];

/* ---------- Variants ---------- */
function makeVariant(id,W,H,start,o){
  const N=W*H;
  const build=(deltas,slide)=>{
    const out=[];
    for(let s=0;s<N;s++){
      const f=s%W,r=(s/W)|0,list=[];
      for(const[df,dr]of deltas){
        if(slide){const ray=[];let x=f+df,y=r+dr;while(x>=0&&x<W&&y>=0&&y<H){ray.push(y*W+x);x+=df;y+=dr}if(ray.length)list.push(ray)}
        else{const x=f+df,y=r+dr;if(x>=0&&x<W&&y>=0&&y<H)list.push(y*W+x)}
      }
      out.push(list);
    }
    return out;
  };
  const v={id,W,H,N,start,pawnMax:o.pawnMax,castling:o.castling,
    KN:build([[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]]),
    KG:build([[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]]),
    RR:build([[1,0],[-1,0],[0,1],[0,-1]],true),
    BR:build([[1,1],[1,-1],[-1,1],[-1,-1]],true),
    PA:{w:build([[-1,-1],[1,-1]]),b:build([[-1,1],[1,1]])}, /* squares a pawn on s attacks */
    flip:Array.from({length:N},(_,s)=>(H-1-((s/W)|0))*W+s%W),
  };
  v.QR=v.RR.map((r,i)=>r.concat(v.BR[i]));
  /* castling rights kept after a move touches a square: K=1 Q=2 k=4 q=8 (classic only) */
  v.CR=new Array(N).fill(15);
  if(v.castling){v.CR[63]=14;v.CR[56]=13;v.CR[60]=12;v.CR[7]=11;v.CR[0]=7;v.CR[4]=3}
  buildEval(v);
  return v;
}

/* ---------- Squares ---------- */
const sqName=(v,i)=>FILES[i%v.W]+(v.H-((i/v.W)|0));
function sqIndex(v,s){const m=/^([a-z])(\d+)$/.exec(s);return m?FILES.indexOf(m[1])+v.W*(v.H-+m[2]):-1}
const rowOf=(v,s)=>(s/v.W)|0, colOf=(v,s)=>s%v.W;

/* ---------- FEN (multi-digit empties; en passant may list several passed squares) ---------- */
function fromFEN(fen,v){
  v=v||VARIANTS.classic;
  const[pl,t,c,e,h,fu]=fen.trim().split(/\s+/);
  const board=new Array(v.N).fill(null);let i=0,num='';
  for(const ch of pl){
    if(ch>='0'&&ch<='9'){num+=ch;continue}
    if(num){i+=+num;num=''}
    if(ch!=='/')board[i++]=ch;
  }
  let castle=0;if(v.castling&&c&&c!=='-'){if(c.includes('K'))castle|=1;if(c.includes('Q'))castle|=2;if(c.includes('k'))castle|=4;if(c.includes('q'))castle|=8}
  const turn=t==='b'?'b':'w';
  const ep=e&&e!=='-'?e.split(',').map(s=>sqIndex(v,s)).filter(x=>x>=0):NONE;
  /* the pawn that just moved stands one step past the furthest passed square */
  const epPawn=ep.length?(turn==='b'?Math.min(...ep)-v.W:Math.max(...ep)+v.W):-1;
  return{v,board,turn,castle,ep,epPawn,half:+h||0,full:+fu||1,kw:board.indexOf('K'),kb:board.indexOf('k')};
}
function placement(st){
  const v=st.v;let s='';
  for(let r=0;r<v.H;r++){let n=0;for(let f=0;f<v.W;f++){const p=st.board[r*v.W+f];if(p){if(n){s+=n;n=0}s+=p}else n++}if(n)s+=n;if(r<v.H-1)s+='/'}
  return s;
}
function castleStr(st){return(st.castle&1?'K':'')+(st.castle&2?'Q':'')+(st.castle&4?'k':'')+(st.castle&8?'q':'')||'-'}
function toFEN(st){
  return`${placement(st)} ${st.turn} ${castleStr(st)} ${st.ep.length?st.ep.map(s=>sqName(st.v,s)).join(','):'-'} ${st.half} ${st.full}`;
}
/* Position identity for repetition: board, side, rights, and en passant only when a capture is possible. */
function key(st){return`${placement(st)} ${st.turn} ${castleStr(st)} ${epCapturable(st)?st.ep.join(','):'-'}`}
function epCapturable(st){
  if(!st.ep.length)return false;const P=st.turn==='w'?'P':'p',from=st.v.PA[other(st.turn)];
  for(const sq of st.ep)for(const s of from[sq])if(st.board[s]===P)return true;
  return false;
}

/* ---------- Attacks ---------- */
function attacked(v,b,sq,by){
  const w=by==='w',P=w?'P':'p',N=w?'N':'n',B=w?'B':'b',R=w?'R':'r',Q=w?'Q':'q',K=w?'K':'k';
  for(const s of v.PA[w?'b':'w'][sq])if(b[s]===P)return true;
  for(const s of v.KN[sq])if(b[s]===N)return true;
  for(const s of v.KG[sq])if(b[s]===K)return true;
  for(const ray of v.RR[sq])for(const s of ray){const p=b[s];if(p){if(p===R||p===Q)return true;break}}
  for(const ray of v.BR[sq])for(const s of ray){const p=b[s];if(p){if(p===B||p===Q)return true;break}}
  return false;
}
const kingSq=(st,c)=>c==='w'?st.kw:st.kb;
function inCheck(st){return attacked(st.v,st.board,kingSq(st,st.turn),other(st.turn))}

/* ---------- Moves ---------- */
/* flag: n normal, c capture, b pawn multi-step, e en passant, k castle king side, q castle queen side */
const mv=(from,to,piece,captured,flag,promo,capSq)=>({from,to,piece,captured:captured||null,flag,promo:promo||null,capSq:capSq==null?-1:capSq});
function gen(st,capsOnly){
  const v=st.v,W=v.W,b=st.board,us=st.turn,w=us==='w',out=[];
  for(let s=0;s<v.N;s++){
    const p=b[s];if(!p||isW(p)!==w)continue;
    const t=typ(p);
    if(t==='p'){
      const dir=w?-W:W,promoRow=w?0:v.H-1,one=s+dir;
      const push=(to,cap,flag)=>{if(((to/W)|0)===promoRow){for(const q of capsOnly?'q':'qrbn')out.push(mv(s,to,p,cap,flag,w?q.toUpperCase():q))}else out.push(mv(s,to,p,cap,flag))};
      if(b[one]==null&&(!capsOnly||((one/W)|0)===promoRow)){
        push(one,null,'n');
        if(!capsOnly&&((s/W)|0)===(w?v.H-2:1))for(let k=2;k<=v.pawnMax;k++){const to=s+dir*k;if(b[to]!=null)break;out.push(mv(s,to,p,null,'b'))}
      }
      for(const to of v.PA[us][s]){
        const q=b[to];
        if(q){if(isW(q)!==w)push(to,q,'c')}
        else if(st.ep.length&&st.ep.includes(to))out.push(mv(s,to,p,w?'p':'P','e',null,st.epPawn));
      }
    }else if(t==='n'||t==='k'){
      for(const to of(t==='n'?v.KN:v.KG)[s]){const q=b[to];if(!q){if(!capsOnly)out.push(mv(s,to,p,null,'n'))}else if(isW(q)!==w)out.push(mv(s,to,p,q,'c'))}
      if(t==='k'&&v.castling&&!capsOnly)castles(st,s,p,out);
    }else{
      for(const ray of(t==='r'?v.RR:t==='b'?v.BR:v.QR)[s])for(const to of ray){const q=b[to];if(!q){if(!capsOnly)out.push(mv(s,to,p,null,'n'))}else{if(isW(q)!==w)out.push(mv(s,to,p,q,'c'));break}}
    }
  }
  return out;
}
function castles(st,s,p,out){ /* classic 8x8 only */
  const v=st.v,b=st.board,w=st.turn==='w',them=w?'b':'w',home=w?60:4;
  if(s!==home)return;
  const kRight=w?1:4,qRight=w?2:8;
  if(st.castle&kRight&&b[home+3]===(w?'R':'r')&&!b[home+1]&&!b[home+2]&&!attacked(v,b,home,them)&&!attacked(v,b,home+1,them)&&!attacked(v,b,home+2,them))out.push(mv(home,home+2,p,null,'k'));
  if(st.castle&qRight&&b[home-4]===(w?'R':'r')&&!b[home-1]&&!b[home-2]&&!b[home-3]&&!attacked(v,b,home,them)&&!attacked(v,b,home-1,them)&&!attacked(v,b,home-2,them))out.push(mv(home,home-2,p,null,'q'));
}
function make(st,m){
  const v=st.v,b=st.board,u={castle:st.castle,ep:st.ep,epPawn:st.epPawn,half:st.half};
  b[m.to]=m.promo||m.piece;b[m.from]=null;
  if(m.flag==='e')b[m.capSq]=null;
  else if(m.flag==='k'){b[m.to-1]=b[m.to+1];b[m.to+1]=null}
  else if(m.flag==='q'){b[m.to+1]=b[m.to-2];b[m.to-2]=null}
  if(m.piece==='K')st.kw=m.to;else if(m.piece==='k')st.kb=m.to;
  if(v.castling)st.castle&=v.CR[m.from]&v.CR[m.to];
  if(m.flag==='b'){
    const step=m.to>m.from?v.W:-v.W,ep=[];for(let s=m.from+step;s!==m.to;s+=step)ep.push(s);
    st.ep=ep;st.epPawn=m.to;
  }else{st.ep=NONE;st.epPawn=-1}
  st.half=(m.piece==='P'||m.piece==='p'||m.captured)?0:st.half+1;
  if(st.turn==='b')st.full++;
  st.turn=other(st.turn);
  return u;
}
function unmake(st,m,u){
  const b=st.board;
  st.turn=other(st.turn);if(st.turn==='b')st.full--;
  st.castle=u.castle;st.ep=u.ep;st.epPawn=u.epPawn;st.half=u.half;
  b[m.from]=m.piece;
  if(m.flag==='e'){b[m.to]=null;b[m.capSq]=m.captured}
  else b[m.to]=m.captured;
  if(m.flag==='k'){b[m.to+1]=b[m.to-1];b[m.to-1]=null}
  else if(m.flag==='q'){b[m.to-2]=b[m.to+1];b[m.to+1]=null}
  if(m.piece==='K')st.kw=m.from;else if(m.piece==='k')st.kb=m.from;
}
function legalMoves(st){
  const us=st.turn,out=[];
  for(const m of gen(st,false)){const u=make(st,m);if(!attacked(st.v,st.board,kingSq(st,us),st.turn))out.push(m);unmake(st,m,u)}
  return out;
}
function insufficient(st){
  const v=st.v,minors=[];
  for(let s=0;s<v.N;s++){const p=st.board[s];if(!p)continue;const t=typ(p);
    if(t==='k')continue;if(t==='p'||t==='r'||t==='q')return false;minors.push({t,s})}
  if(minors.length<=1)return true;
  /* only bishops, all on one colour of square */
  if(minors.every(m=>m.t==='b')){const c=minors.map(m=>(rowOf(v,m.s)+colOf(v,m.s))&1);return c.every(x=>x===c[0])}
  return false;
}
/* Can this side still mate at all? Used when the other side runs out of time. */
function canMate(st,c){
  let n=0,b=0;
  for(const p of st.board){if(!p||(c==='w')!==isW(p))continue;const t=typ(p);if(t==='p'||t==='r'||t==='q')return true;if(t==='n')n++;if(t==='b')b++}
  return n+b>=2;
}
function san(st,m,legal){
  const v=st.v;let s;
  if(m.flag==='k')s='O-O';
  else if(m.flag==='q')s='O-O-O';
  else{
    const t=typ(m.piece);
    if(t==='p'){s=(m.captured?FILES[colOf(v,m.from)]+'x':'')+sqName(v,m.to)+(m.promo?'='+m.promo.toUpperCase():'')}
    else{
      s=t.toUpperCase();
      const amb=legal.filter(o=>o.piece===m.piece&&o.to===m.to&&o.from!==m.from);
      if(amb.length){
        const sameFile=amb.some(o=>colOf(v,o.from)===colOf(v,m.from)),sameRank=amb.some(o=>rowOf(v,o.from)===rowOf(v,m.from));
        s+=!sameFile?FILES[colOf(v,m.from)]:!sameRank?String(v.H-rowOf(v,m.from)):sqName(v,m.from);
      }
      s+=(m.captured?'x':'')+sqName(v,m.to);
    }
  }
  const u=make(st,m);const chk=inCheck(st);const mate=chk&&legalMoves(st).length===0;unmake(st,m,u);
  return s+(mate?'#':chk?'+':'');
}

/* ---------- Evaluation ---------- */
const PV={p:100,n:320,b:330,r:500,q:900,k:0};
/* Classic 8x8 tables, from White's side, index 0 = a8 */
const C8={
p:[0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,20,20,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0],
n:[-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50],
b:[-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20],
r:[0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0],
q:[-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20],
kmid:[-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20],
kend:[-50,-40,-30,-20,-20,-30,-40,-50,-30,-20,-10,0,0,-10,-20,-30,-30,-10,20,30,30,20,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,20,30,30,20,-10,-30,-30,-30,0,0,0,0,-30,-30,-50,-30,-30,-30,-30,-30,-30,-50],
};
function buildEval(v){
  const{W,H,N}=v;
  if(W===8&&H===8){v.pst=C8;v.passed=adv=>[0,10,15,25,40,65,100,0][adv]||0}
  else{
    /* larger boards: the same ideas, drawn from distance to the centre and pawn advance */
    const pst={p:[],n:[],b:[],r:[],q:[],kmid:[],kend:[]};
    for(let s=0;s<N;s++){
      const r=(s/W)|0,c=s%W,fromBack=H-1-r,dc=Math.abs(c-(W-1)/2)/(W/2),dr=Math.abs(r-(H-1)/2)/(H/2),cen=dc+dr;
      const adv=Math.max(0,fromBack-1)/(H-2);
      pst.p.push(Math.round(55*adv*adv+(dc<.3?8*Math.min(1,adv*4):0)));
      pst.n.push(Math.round(15-cen*28));
      pst.b.push(Math.round(8-cen*12));
      pst.r.push(fromBack===H-2?12:0);
      pst.q.push(Math.round(4-cen*6));
      pst.kmid.push(fromBack===0?(dc>.4?15:5):Math.max(-70,-18*fromBack));
      pst.kend.push(Math.round(25-cen*35));
    }
    v.pst=pst;v.passed=adv=>Math.round(110*Math.pow(adv/(H-2),2));
  }
  /* phase: total non-pawn material at the start */
  let ph=0;const start=v.start.split(' ')[0];
  for(const ch of start)if(/[nbrqNBRQ]/.test(ch))ph+=PV[ch.toLowerCase()];
  v.phaseMax=ph;
}
function evaluate(st){
  const v=st.v,W=v.W,H=v.H,P=v.pst,flip=v.flip,b=st.board;
  let sc=0,phase=0,wMat=0,bMat=0,wBish=0,bBish=0;
  const wp=[],bp=[],wFile=new Int8Array(W),bFile=new Int8Array(W);
  for(let s=0;s<v.N;s++){
    const p=b[s];if(!p)continue;const w=isW(p),t=typ(p);
    if(t==='k')continue;
    const val=PV[t]+P[t][w?s:flip[s]];
    if(w){sc+=val;wMat+=PV[t]}else{sc-=val;bMat+=PV[t]}
    if(t==='p'){if(w){wp.push(s);wFile[s%W]++}else{bp.push(s);bFile[s%W]++}}
    else phase+=PV[t];
    if(t==='b'){if(w)wBish++;else bBish++}
  }
  if(wBish>1)sc+=30;if(bBish>1)sc-=30;
  const eg=1-Math.min(1,phase/v.phaseMax);
  /* kings blend from shelter to centre as pieces come off */
  sc+=Math.round(P.kmid[st.kw]*(1-eg)+P.kend[st.kw]*eg);
  sc-=Math.round(P.kmid[flip[st.kb]]*(1-eg)+P.kend[flip[st.kb]]*eg);
  /* pawn structure */
  for(let f=0;f<W;f++){if(wFile[f]>1)sc-=12*(wFile[f]-1);if(bFile[f]>1)sc+=12*(bFile[f]-1)}
  for(const s of wp){const f=s%W,r=(s/W)|0;let passed=true;
    for(const o of bp){if(Math.abs(o%W-f)<=1&&((o/W)|0)<r){passed=false;break}}
    if(passed)sc+=Math.round(v.passed(H-2-r)*(0.5+eg))}
  for(const s of bp){const f=s%W,r=(s/W)|0;let passed=true;
    for(const o of wp){if(Math.abs(o%W-f)<=1&&((o/W)|0)>r){passed=false;break}}
    if(passed)sc-=Math.round(v.passed(r-1)*(0.5+eg))}
  /* mop-up: the side ahead drives the other king to an edge and walks its own king over */
  const diff=wMat-bMat;
  if(eg>0.6&&Math.abs(diff)>=300){
    const lead=diff>0?1:-1,win=lead>0?st.kw:st.kb,lose=lead>0?st.kb:st.kw;
    const lc=lose%W,lr=(lose/W)|0;
    const cd=Math.floor(Math.abs(lc-(W-1)/2))+Math.floor(Math.abs(lr-(H-1)/2));
    const kd=Math.abs(win%W-lc)+Math.abs(((win/W)|0)-lr);
    sc+=lead*(cd*12+(W+H-2-kd)*5);
  }
  return st.turn==='w'?sc:-sc;
}

/* ---------- Hashing ---------- */
const PI={P:0,N:1,B:2,R:3,Q:4,K:5,p:6,n:7,b:8,r:9,q:10,k:11};
function zobrist(v){
  if(v.Z)return v.Z;
  let a=0x9E3779B9;const rnd=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return(t^t>>>14)>>>0};
  const n=12*v.N+1+16+v.N,lo=new Uint32Array(n),hi=new Uint32Array(n);for(let i=0;i<n;i++){lo[i]=rnd();hi[i]=rnd()&0xFFFFF}
  return v.Z={lo,hi,side:12*v.N,castle:12*v.N+1,ep:12*v.N+17};
}
function hash(st){
  const v=st.v,Z=zobrist(v),b=st.board;let a=0,h=0;
  for(let s=0;s<v.N;s++){const p=b[s];if(p){const i=PI[p]*v.N+s;a^=Z.lo[i];h^=Z.hi[i]}}
  if(st.turn==='b'){a^=Z.lo[Z.side];h^=Z.hi[Z.side]}
  a^=Z.lo[Z.castle+st.castle];h^=Z.hi[Z.castle+st.castle];
  if(st.ep.length&&epCapturable(st))for(const s of st.ep){a^=Z.lo[Z.ep+s];h^=Z.hi[Z.ep+s]}
  return h*4294967296+(a>>>0);
}

/* ---------- Search ---------- */
const MATE=100000,INF=1e9,EXACT=0,LOWER=1,UPPER=2;
const mkey=m=>m.from|m.to<<9|(m.promo?'qrbn'.indexOf(typ(m.promo))+1:0)<<18;
function think(fen,opt){
  const v=VARIANTS[opt.variant]||VARIANTS.classic;
  const st=fromFEN(fen,v);
  const root=legalMoves(st);
  if(!root.length)return null;
  if(root.length===1)return{move:root[0],depth:0,score:0};
  const deadline=Date.now()+opt.timeMs;
  let nodes=0,stop=false;
  const tt=new Map(),killers=[],hist=new Int32Array(v.N*v.N),path=[];
  const seen=new Set();for(const f of opt.history||[])seen.add(hash(fromFEN(f,v)));
  const tick=()=>{if((++nodes&511)===0&&Date.now()>deadline)stop=true;return stop};
  const order=(moves,ttKey,ply)=>{
    const k=killers[ply]||NONE;
    for(const m of moves){
      const id=mkey(m);
      m.o=id===ttKey?1e7:m.captured?1e6+PV[typ(m.captured)]*10-PV[typ(m.piece)]/10:m.promo?9e5:id===k[0]?8e5:id===k[1]?7e5:hist[m.from*v.N+m.to];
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
      if(attacked(v,st.board,kingSq(st,us),st.turn)){unmake(st,m,u);continue}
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
    const us=st.turn,chk=attacked(v,st.board,kingSq(st,us),other(us));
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
      if(attacked(v,st.board,kingSq(st,us),st.turn)){unmake(st,m,u);continue}
      legal++;let sc;
      if(legal===1)sc=-ab(depth-1,-beta,-alpha,ply+1);
      else{sc=-ab(depth-1,-alpha-1,-alpha,ply+1);if(!stop&&sc>alpha&&sc<beta)sc=-ab(depth-1,-beta,-alpha,ply+1)}
      unmake(st,m,u);
      if(stop){path.pop();return 0}
      if(sc>best){best=sc;bestKey=mkey(m)}
      if(sc>alpha)alpha=sc;
      if(alpha>=beta){
        if(!m.captured){const k=killers[ply]||(killers[ply]=[-1,-1]);if(k[0]!==mkey(m)){k[1]=k[0];k[0]=mkey(m)}hist[m.from*v.N+m.to]+=depth*depth}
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

  /* Lower levels: fixed depth, root moves scored on a full window (captures first), then blurred by noise. */
  if(opt.noise){
    order(root,-1,0);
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

/* ---------- The two boards ---------- */
const WAR_BACK='rnbrnbqkpqbnrbnr'; /* 4 rooks, 4 knights, 4 bishops, 2 queens, 1 king, and a pawn in the spare square */
const VARIANTS={
  classic:makeVariant('classic',8,8,'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',{pawnMax:2,castling:true}),
  war:makeVariant('war',16,16,`${WAR_BACK}/${'p'.repeat(16)}/${Array(12).fill('16').join('/')}/${'P'.repeat(16)}/${WAR_BACK.toUpperCase()} w - - 0 1`,{pawnMax:3,castling:false}),
};

const Chess={VARIANTS,START:VARIANTS.classic.start,FILES,sqName,sqIndex,isW,typ,fromFEN,toFEN,key,gen,legalMoves,make,unmake,inCheck,attacked,insufficient,canMate,san,evaluate,think};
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
