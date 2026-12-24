/* Senritha's Chess: rules, notation and the bot's search, for any board size.
   Loaded by the page (rules) and as a Web Worker (bot).
   A board is W files by H ranks; square index = row*W + file, row 0 is Black's back rank.
   Pieces are FEN letters: uppercase white, lowercase black, null empty.
   Kingdom boards (kclassic, kwar) add hired units: A archer, C necromancer, Z spearman, S summoner,
   W warrior, Y barbarian, L paladin, I assassin, and U, a raised pawn. Their skills are moves of their own:
   a bind (archer picks a partner), a shot, a raise, a double stab, a summon, a vanish.
   Paladin L: up to two squares straight; its own side's pieces right behind it or beside it cannot be taken (shieldOf), other paladins beside it aside.
   Summoner S: what it summons may not check as it lands (callChk).
   Trapper T: a step as a plus, or a trap (flag T, st.tr) on a free square next to it, two a side, unseen by the other side.
   Slime M: a king's step; taken, it splits into up to two small slimes J beside it. J: a step ahead or sideways, takes
   diagonally ahead, and stepping onto its twin merges the two into a slime (flag M).
   Magnet G: a king's step, never takes; instead it drags the first piece in a line within 4 (either side's, not a king), 1 or 2 squares
   nearer or further (flag H, via: the piece, to: where it goes).
   Powder barrel D: a step ahead or sideways, never takes. It lights its fuse (flag F, st.fu) and then stays put; when the other side's
   turn ends it blows up the other side's pieces in the 3x3 round it, kings aside; its own side is spared. Meanwhile the other side's pieces
   next to it, kings aside, go one square at most (fused, fuseCut). Taken by a piece that steps onto it, lit or not, it
   goes off at once in the same way (a piece killed from afar, jumped over or robbed of its powers does not).
   Mimic E: moves and takes as the piece the other side used last (st.mi), a bishop, rook or queen only 30% as far; no skills.
   Sky Anvil F: a king's step; or it leaps into the sky (flag S, st.sky) marking a square 2 or 3 away in a line, seen by all, and comes down
   there when its side's next turn ends, killing the enemy on it. Its own side may not step there meanwhile. If it cannot come down it goes back.
   Saturn O: one square straight, or up to 3 (6 on the large board) diagonally, and the left and right edges of the board are joined for it (v.OS).
   Cannon H: up to 3 straight without taking; it takes an enemy within 7 in a straight line when exactly one piece of its own side stands
   between, and goes to that square. Walls and crystals stop the shot, a trap below it does not.
   Fire wheel X: up to 3 straight, taking as it goes. The square it leaves and those it rolls over burn (st.fr) through the other side's next
   turn: none of that side's pieces enters or crosses them, kings aside; jumps pass over.
   Soul Chain Ç: a king's step. It may bind an enemy within 3 worth 5 points or less (flag C, st.dat: the piece's id), one at a time. Killed while it holds
   one, that piece dies with it (one link only). More than 4 apart, or worth more than 5, and the chain is off.
   Draughtsman Ø: one square diagonally without taking. It takes by jumping (flag J): over an enemy next to it on a diagonal, onto the free square
   right behind, up to 3 in one move, stopping where it likes. Stopping on the last rank it becomes a flying one, Ö: any distance along a diagonal,
   and over an enemy at any distance, landing right behind it. Either may also hop once over a piece of its own side,
   taking nothing (flag n). Neither jumps over a king: it checks one it could jump. Its jumps pass over traps,
   but it stops on one it lands on. These letters lie outside a to z (none were left), which isW knows.
   Equinox Ë: up to 2 squares any way, one a side. Its powers each take the turn, over the whole board (st.qx, one state a side; lost when it dies):
     Y Polarity Exchange, twice a game (to, via: two pieces of one side, either side's, never a king, trade places)
     V Great Reversal, once: all enemy pieces are shuffled over the squares they stand on (perm). What comes out follows from the position (reversal), so
       both ends of an online game agree; the list of moves shows only that it can be done. Never mate or stalemate, never our king in check,
       no pawn newly on a first or last rank (some armies start with one there), no kings side by side. The bot does not know the outcome: it judges a few made-up ones
     O Null Equilibrium, twice: an enemy piece (not a king, a Void Knight or the other Equinox) loses its powers for good (st.nu)
     Once all three were used it is awake; when it has then taken a piece by walking (a), has been attacked at the start of its turn and lived to the next (u), and none of
     its own side stands next to it: Z The Zero, once: a beam two files or ranks wide (to: its first square straight ahead, via: the one beside
     that), to the board's edge, through all, killing all but kings, both sides'.
   Lightning Rod Ï: a king's step without taking, one a side, on the front rank. It taunts: an enemy piece that can lawfully take it as its turn begins may take
   nothing else this turn (tauntCut; kings are never taunted). Whatever stops that taking (a piece or wall between, a pin, a paladin) ends the taunt.
   Turnstile Ü: a king's step, or two squares straight without taking. Its power (flag Q, turn: 1 2 clockwise, -1 -2 the other way) turns all that stands on the eight squares round it, both sides',
   one or two squares along the ring; not two turns running (st.cd t). The ring must be whole and all in it able to turn, else it jams: no enemy king, wall,
   enemy crystal or fire, held piece, lit barrel or worn-out barbarian in it, and no pawn may come to a first or last rank. Traps stay where they lie.
   Trebuchet Æ: a king's step. Its power (flag l, via: the shot, to: where it falls) throws a piece of its own that stands next to it over its head, straight
   on: 4 squares for a piece worth 1, 3 for 2 or 3, 2 for 4 or 5. On an enemy (not a king, worth at most 2 more than the shot) both die; on a free square
   the shot stands there, but one worth 1 must hit something. The shot is spent, not taken: no corpse, no split, no chain. Then 1 turn to wait (st.cd h).
   Castle wall { (only on the siege board, always Black's): never moves; the first hit cracks it (its flag in st.fl goes), the second takes it.
   Zombie þ (only on the horde board, Black's; Þ is one a necromancer raised or a jailer let out): a king's step.
   A vanished assassin is off the board (st.hid): nobody's pieces see it, and a piece that lands on its square kills it. */
(function(root){
'use strict';

/* the sinking island: moves between two rises of the water, and the move after which the pieces are counted */
const WET=16,TIDE=17,TIDE_END=85;
const isleLevel=pn=>Math.min(4,Math.floor(pn/TIDE));
const FILES='abcdefghijklmnopqrstuvwxyz';
const isW=p=>p<'a'||p>'~'&&p<'ß'; /* capitals: A to Z, and Ç Ø Ö Æ Ï Ü */
const typ=p=>p.toLowerCase();
const other=c=>c==='w'?'b':'w';
const shoreOf=v=>v.isle?v.isle.shore:0; /* rows gone at either end of the sinking island: the last dry row stands in for the last row */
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
  if(o.kd){
    v.kd=true;
    const lim=(dirs,max)=>Array.from({length:N},(_,s)=>{
      const f=s%W,r=(s/W)|0,list=[];
      for(const[df,dr]of dirs){const ray=[];let x=f+df,y=r+dr;for(let k=0;k<max&&x>=0&&x<W&&y>=0&&y<H;k++){ray.push(y*W+x);x+=df;y+=dr}if(ray.length)list.push(ray)}
      return list;
    });
    /* moves, and the reverse rays used to ask "is this square attacked by one" (white moves up the board) */
    /* necromancer: forward diagonals up to 2, back diagonals 1 */
    const cat=(x,y)=>x.map((l,i)=>l.concat(y[i]));
    v.CM={w:cat(lim([[-1,-1],[1,-1]],2),lim([[-1,1],[1,1]],1)),b:cat(lim([[-1,1],[1,1]],2),lim([[-1,-1],[1,-1]],1))};
    v.CA={w:cat(lim([[1,1],[-1,1]],2),lim([[1,-1],[-1,-1]],1)),b:cat(lim([[1,-1],[-1,-1]],2),lim([[1,1],[-1,1]],1))};
    /* zapata: forward up to 2, sideways 1, back diagonals 1 */
    const side=lim([[-1,0],[1,0]],1);
    v.ZM={w:cat(cat(lim([[0,-1]],2),side),lim([[-1,1],[1,1]],1)),b:cat(cat(lim([[0,1]],2),side),lim([[-1,-1],[1,-1]],1))};
    v.ZA={w:cat(cat(lim([[0,1]],2),side),lim([[1,-1],[-1,-1]],1)),b:cat(cat(lim([[0,-1]],2),side),lim([[1,1],[-1,1]],1))};
    v.D2=lim([[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]],2);
    const ring=[];for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++)if(Math.max(Math.abs(dx),Math.abs(dy))===2)ring.push([dx,dy]);
    v.RING=build(ring);
    const box=[];for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++)if(dx||dy)box.push([dx,dy]);
    v.BOX2=build(box);const box3=[];for(let dx=-3;dx<=3;dx++)for(let dy=-3;dy<=3;dy++)if(dx||dy)box3.push([dx,dy]);v.BOX3=build(box3);
    /* paladin: straight lines up to 2; barbarian: [over, landing] pairs for its jumps in 8 directions; assassin: diagonal leap of 2 or a straight step */
    v.R2=lim([[1,0],[-1,0],[0,1],[0,-1]],2);
    v.J2=v.D2.map(l=>l.filter(r=>r.length===2));
    v.AS=build([[2,2],[2,-2],[-2,2],[-2,-2],[1,0],[-1,0],[0,1],[0,-1]]);
    /* saturn: straight one, diagonal up to 3 or 6; its files run round the board. anvil: the squares it may mark, 2 or 3 away in a line */
    const orb=W>8?6:3,orbits=k0=>Array.from({length:N},(_,s)=>[[1,0,k0],[-1,0,k0],[0,1,k0],[0,-1,k0],[1,1,orb],[1,-1,orb],[-1,1,orb],[-1,-1,orb]].map(([df,dr,max])=>{
      const ray=[];let x=s%W,y=(s/W)|0;for(let k=0;k<max;k++){x=(x+df+W)%W;y+=dr;if(y<0||y>=H)break;ray.push(y*W+x)}return ray}).filter(r=>r.length));v.OS=orbits(1);v.OS2=orbits(2); /* OS2: an Awakened saturn's, two straight */
    v.FS=build([1,-1,0].flatMap(x=>[1,-1,0].flatMap(y=>x||y?[[2*x,2*y],[3*x,3*y]]:[])));
    /* mimic: for each type it can copy, the rays it steps along (q) and takes along (c), per side; a long line is cut to 30% of the board */
    const far=Math.max(1,Math.floor(.3*(W-1))),ST=[[1,0],[-1,0],[0,1],[0,-1]],DG=[[1,1],[1,-1],[-1,1],[-1,-1]],one=l=>l.map(a=>a.map(q=>[q])),NO=Array.from({length:N},()=>[]);
    const up=(...g)=>{const f=k=>g.map(([dirs,max])=>lim(dirs.map(([x,y])=>[x,y*k]),max)).reduce(cat);return{w:f(1),b:f(-1)}},both=x=>({w:x,b:x}),same=x=>({q:x,c:x});
    const step=same(both(lim(ST.concat(DG),1))),ahead=[[-1,-1],[1,-1]],creep=up([[[0,-1],[-1,0],[1,0]],1]);
    v.EM={p:{q:up([[[0,-1]],1]),c:up([ahead,1])},n:same(both(one(v.KN))),b:same(both(lim(DG,far))),r:same(both(lim(ST,far))),q:same(both(lim(ST.concat(DG),far))),
      k:step,m:step,y:step,g:{q:step.q,c:both(NO)},a:{q:up([[[0,-1]],1]),c:both(NO)},c:same({w:v.CM.w,b:v.CM.b}),z:same({w:v.ZM.w,b:v.ZM.b}),s:same(both(one(v.RING))),
      w:{q:up([[[0,-1]],2],[[[0,1]],1]),c:up([[[0,-1],...ahead],1])},l:same(both(v.R2)),i:same(both(one(v.AS))),v:same(both(cat(v.R2,lim(DG,1)))),t:same(both(lim(ST,1))),
      j:{q:creep,c:up([ahead,1])},d:{q:creep,c:both(NO)},f:step,o:same(both(v.OS)),h:{q:both(lim(ST,3)),c:both(NO)},x:same(both(lim(ST,3))),
      ç:step,ø:{q:both(lim(DG,1)),c:both(NO)},ö:{q:both(lim(DG,far)),c:both(NO)},ë:same(both(v.D2)),æ:step,ü:{q:both(cat(step.q.w,v.R2)),c:step.c},ï:{q:step.q,c:both(NO)},þ:step};
    v.EM.u=v.EM.p;
  }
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

/* ---------- Hashing (Zobrist, two 32-bit halves, kept up to date by make/unmake) ---------- */
const PI={P:0,N:1,B:2,R:3,Q:4,K:5,p:6,n:7,b:8,r:9,q:10,k:11,A:12,C:13,Z:14,S:15,U:16,a:17,c:18,z:19,s:20,u:21,
  W:22,Y:23,L:24,I:25,w:26,y:27,l:28,i:29,V:30,v:31,T:32,t:33,M:34,m:35,J:36,j:37,G:38,g:39,D:40,d:41,E:42,e:43,F:44,f:45,O:46,o:47,X:48,x:49,H:50,h:51,'{':52,Ç:53,ç:54,Ø:55,ø:56,Ö:57,ö:58,Ë:59,ë:60,Æ:61,æ:62,Ï:63,ï:64,Ü:65,ü:66,Þ:67,þ:68};
const NP=69;
/* extra state on kingdom boards (unit data, spent archer squares, last death) hashes through a mixer */
function mix(k){k=Math.imul(k^k>>>16,0x45d9f3b);k=Math.imul(k^k>>>16,0x45d9f3b);return k^k>>>16}
const DK=(sq,d)=>d<1024?(1<<20)+sq*1024+d:(1<<28)+sq*1048576+d, /* two ids: an Awakened soul chain */
  SK=(c,sq)=>(2<<20)+(c==='w'?0:512)+sq,DD=3<<20,LK=(sq,l)=>(4<<20)+sq*8+l,GK=(sq,p)=>(5<<20)+sq*128+PI[p],
  HK=(c,sq,n)=>(6<<20)+(c==='w'?0:4096)+sq*8+n,VK=c=>(7<<20)+(c==='w'?0:1),CK=(sq,r)=>(8<<20)+sq*8+Math.min(r,7),TK=(c,sq)=>(9<<20)+(c==='w'?0:4096)+sq,
  VDK=sq=>(10<<20)+sq,KXK=(c,x)=>((c==='w'?11:15)<<20)+x,HVK=c=>(12<<20)+(c==='w'?0:1),
  OGK=(sq,o)=>(13<<20)+sq*32+o,FZK=(sq,n)=>(14<<20)+sq*4+n,WLK=(sq,w)=>(17<<20)+sq*16+w,FLK=(sq,f)=>(18<<20)+sq*4+f,EXK=sq=>(19<<20)+sq,CMK=c=>(20<<20)+c+3,PZK=(c,sq)=>(21<<20)+(c==='w'?0:4096)+sq,TRK=(c,sq)=>(22<<20)+(c==='w'?0:4096)+sq,TMK=sq=>(23<<20)+sq,FUK=sq=>(24<<20)+sq,MIK=(c,i)=>(25<<20)+(c==='w'?0:128)+i,SYK=(c,K)=>(26<<20)+(c==='w'?0:1<<17)+((K.n-1)<<16)+K.sq*256+K.from,FRK=(c,sq)=>(27<<20)+(c==='w'?0:4096)+sq,JLK=(c,j)=>(28<<20)+(c==='w'?0:16384)+(j?PI[j[0]]*128+(j[1]?PI[j[1]]+1:0):0),
  KSK=(t,q)=>(29<<20)+KT.indexOf(t)*512+q,SBK=S=>(30<<20)+S.q*128+(S.f?S.f.charCodeAt(0):0),QXK=(c,x)=>(31<<20)+(c==='w'?0:1024)+((((x.p*2+x.g)*3+x.n)*2+x.a)*3+x.u)*2+x.z,NUK=sq=>(32<<20)+sq,CDK=(c,x)=>(33<<20)+(c==='w'?0:64)+x.h*8+x.t,
  AWK=sq=>(34<<20)+sq,FR2K=(c,sq)=>(35<<20)+(c==='w'?0:4096)+sq,MSK=(c,m)=>(36<<20)+(c==='w'?0:128)+m.lv*16+m.a*2+m.u+m.s*256;
function tg(st,k){st.hl^=mix(k*2+1);st.hh^=mix(k*2+7)&0xFFFFF}
function tp(st,p,s){const i=PI[p]*st.v.N+s;st.hl^=st.v.Z.lo[i];st.hh^=st.v.Z.hi[i]}
function zobrist(v){
  if(v.Z)return v.Z;
  let a=0x9E3779B9;const rnd=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return(t^t>>>14)>>>0};
  const n=NP*v.N+1+16+v.N,lo=new Int32Array(n),hi=new Int32Array(n);for(let i=0;i<n;i++){lo[i]=rnd();hi[i]=rnd()&0xFFFFF}
  return v.Z={lo,hi,side:NP*v.N,castle:NP*v.N+1,ep:NP*v.N+17};
}
function rehash(st){
  const v=st.v,Z=zobrist(v),b=st.board;let a=0,h=0;
  for(let s=0;s<v.N;s++){const p=b[s];if(p){const i=PI[p]*v.N+s;a^=Z.lo[i];h^=Z.hi[i]}}
  if(st.turn==='b'){a^=Z.lo[Z.side];h^=Z.hi[Z.side]}
  a^=Z.lo[Z.castle+st.castle];h^=Z.hi[Z.castle+st.castle];
  st.epHashed=st.ep.length>0&&epCapturable(st);
  if(st.epHashed)for(const s of st.ep){a^=Z.lo[Z.ep+s];h^=Z.hi[Z.ep+s]}
  st.hl=a;st.hh=h;
  if(v.kd){
    for(let s=0;s<v.N;s++){if(st.dat[s])tg(st,DK(s,st.dat[s]));if(st.life[s])tg(st,LK(s,st.life[s]));if(st.grave[s])tg(st,GK(s,st.grave[s]));if(st.shot.w[s])tg(st,SK('w',s));if(st.shot.b[s])tg(st,SK('b',s))}
    if(st.death>=0)tg(st,DD+st.death);
    for(const c of['w','b']){const H=st.hid[c];if(H)tg(st,HK(c,H.sq,H.n));if(st.stl[c])tg(st,VK(c))}
    if(st.chain>=0)tg(st,CK(st.chain,st.rage));
    for(const c of['w','b'])if(st.tired[c]>=0)tg(st,TK(c,st.tired[c]));
    if(st.trio){for(const x of st.trio)if(x.q>=0){tg(st,KXK('w',kxCode(x)));tg(st,KSK(x.t,x.q))}if(st.sb)tg(st,SBK(st.sb))}
    for(const c of['w','b']){if(!st.trio)tg(st,KXK(c,kxCode(st.kx[c])));const H=st.hid[c];if(H&&H.vd)tg(st,HVK(c))}
    for(let s=0;s<v.N;s++){if(st.vd[s])tg(st,VDKv(s,st.vd[s]));if(st.og[s])tg(st,OGK(s,st.og[s]));if(st.fz[s])tg(st,FZK(s,st.fz[s]));if(st.wl[s])tg(st,WLK(s,st.wl[s]));if(st.fl[s])tg(st,FLK(s,st.fl[s]))}
    if(st.ext>=0)tg(st,EXK(st.ext));if(st.cmd!==-1)tg(st,CMK(st.cmd));
    for(const c of['w','b']){if(st.pz[c]>=0)tg(st,PZK(c,st.pz[c]));for(const q of st.tr[c])tg(st,TRK(c,q))}
    for(let s=0;s<v.N;s++){if(st.tk[s])tg(st,TMK(s));if(st.fu[s])tg(st,FUK(s));if(st.nu[s])tg(st,NUK(s))}
    for(const c of['w','b']){if(st.mi[c])tg(st,MIK(c,PI[st.mi[c]]));if(st.sky[c])tg(st,SYK(c,st.sky[c]));if(st.qx[c])tg(st,QXK(c,st.qx[c]));if(st.cd[c]!==CD0)tg(st,CDK(c,st.cd[c]));for(const q of st.fr[c])tg(st,FRK(c,q));for(const q of st.fr2[c])tg(st,FR2K(c,q));if(st.ms[c].lv)tg(st,MSK(c,st.ms[c]));if(st.jl[c])tg(st,JLK(c,st.jl[c]))}
  }
}
const hval=st=>(st.hh&0xFFFFF)*4294967296+(st.hl>>>0);

/* ---------- FEN (multi-digit empties; en passant may list several passed squares) ---------- */
function fromFEN(fen,v){
  v=v||VARIANTS.classic;
  const[pl,t,c,e,h,fu,x]=fen.trim().split(/\s+/);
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
  /* piece lists: squares of each side's pieces, with pos[sq] = index in its list */
  const pl2={w:[],b:[]},pos=new Int16Array(v.N).fill(-1);
  for(let s=0;s<v.N;s++){const p=board[s];if(p){const L=pl2[isW(p)?'w':'b'];pos[s]=L.length;L.push(s)}}
  const st={v,board,turn,castle,ep,epPawn,half:+h||0,full:+fu||1,kw:board.indexOf('K'),kb:board.indexOf('k'),pl:pl2,pos,hl:0,hh:0,epHashed:false};
  if(v.isle){ /* how far the water is up follows from the number of moves made */
    st.pn=2*(st.full-1)+(turn==='b'?1:0);st.v=v.isle.lv[isleLevel(st.pn)];if(st.v.isle.n)st.castle=0;
    for(let s=0;s<v.N;s++)if(board[s]&&typ(board[s])!=='k'&&v.isle.at[s]<=st.v.isle.n){plRemove(st,isW(board[s])?'w':'b',s);board[s]=null}
  }
  if(v.kd)readExtra(st,x);
  rehash(st);
  return st;
}
/* Kingdom extras, a 7th FEN field: links;white spent squares;black spent squares;raised pieces;last death;corpses;vanished;vanish spent;barbarian on a kill streak
   e.g. "e1>d2;d5,e6;;e4:2,c3:7;e5;f6=n;i=d6:3:d7;b" (archer e1 partners d2, the raised piece on e4 has 2 turns left,
   the one on c3 stays for good (7), a black knight lies dead on f6, Black's assassin hides on d6 for 3 more turns
   after vanishing on d7, and Black has used its vanish). "-" when empty. */
function readExtra(st,x){
  const v=st.v,N=v.N,b=st.board;
  st.id=new Int16Array(N);st.dat=new Int32Array(N);st.life=new Int8Array(N);b.life=st.life;st.grave=new Array(N).fill(null);st.shot={w:new Uint8Array(N),b:new Uint8Array(N)};st.nz={w:0,b:0};st.death=-1;
  st.hid={w:null,b:null};st.stl={w:0,b:0};st.chain=-1;st.rage=0;st.tired={w:-1,b:-1};b.tired=st.tired; /* the board carries it so attack checks see it */
  st.kx={w:{t:'k',l:1,n:2,r:0,e:3,c:0,d:0,h:0},b:{t:'k',l:1,n:2,r:0,e:3,c:0,d:0,h:0}};b.kx=st.kx;st.vd=new Uint8Array(N);b.vd=st.vd;
  st.ms={w:{lv:0,a:0,u:0,s:0},b:{lv:0,a:0,u:0,s:0}};b.ms=st.ms;st.fr2={w:NONE,b:NONE}; /* Mastery (below): a side's level, the turns its Void Army has left, whether it was called, the piece that has just awakened (its square + 1, 0 none); fire that burns on for one more of the other side's turns */
  st.og=new Uint8Array(N);st.fz=new Uint8Array(N);st.fzn={w:0,b:0};b.fz=st.fz;b.fzn=st.fzn;
  st.wl=new Uint8Array(N);st.wln={w:0,b:0,n:0};b.wl=st.wl;b.wln=st.wln;
  if(v.isle&&v.isle.n)for(let s=0;s<N;s++)if(v.isle.at[s]<=v.isle.n){st.wl[s]=WET;st.wln.n++} /* water: a wall that is no one's (16) and never wears down */
  st.fl=new Uint8Array(N);st.ext=-1;st.cmd=-1; /* a commander's orders: -2 the first is due, -3 the second is due (the first piece left the board), else the square of the first piece (the second is due) */ /* war flags on pieces (1 defence, 2 attack); a piece owed its attack flag's second move */ /* walls: turns left (1-7), +8 for Black's */
  st.pz={w:-1,b:-1};b.pz=st.pz; /* Prism: the centre of a side's 3x3 crystal zone, there for the other side's next turn */
  st.tr={w:NONE,b:NONE};st.tk=new Uint8Array(N);st.noT=0; /* traps lying on the board; pieces that a trap has caught before; noT: the mover does not know of the other side's traps, so they do not count */
  if(v.horde){const m=/^(\d+):([1-3]):(\d+)(?::(\d+))?$/.exec((x||'').split(';')[32]||'');st.hz=m?{s:+m[1],lv:+m[2],n:+m[3],k:+(m[4]||0)}:{s:1,lv:1,n:20,k:0}}st.only=-1;st.step=0; /* the horde (below): its seed, level, the turns to live through, how many have fallen */
  st.fu=new Uint8Array(N);st.fun={w:0,b:0};st.mi={w:'',b:''};b.mi=st.mi;st.sky={w:null,b:null};b.sky=st.sky;st.fr={w:NONE,b:NONE};b.fr=st.fr;st.jl={w:'',b:''}; /* jl: the pieces in a side's jail (types, lower case, sorted) */ /* fr: squares a side's fire wheel set alight, there for the other side's next turn; sky: a side's anvil in the air: sq marked, from, n own turns until it lands */ /* lit barrels and how many a side has; the type each side's mimic copies ('' : no mimic) */
  st.qx={w:null,b:null};b.qx=st.qx;st.nu=new Uint8Array(N);b.nu=st.nu;st.nun=0; /* each side's Equinox, null without one; pieces whose powers are gone, and how many were taken so */
  st.cd={w:CD0,b:CD0}; /* turns a side's trebuchet (h) and turnstile (t) still wait, this one counted */
  let n=0;for(let s=0;s<N;s++)if(b[s])st.id[s]=++n;st.nid=n;
  const g=(x&&x!=='-'?x:'').split(';'),list=i=>(g[i]||'').split(',').filter(Boolean);
  for(const it of list(0)){const[a,t]=it.split('>').map(q=>sqIndex(v,q));if(a>=0&&t>=0&&b[a]&&b[t]&&(typ(b[a])==='a'?isW(b[t])===isW(b[a]):typ(b[a])==='ç'&&held(v,b,a,t))){const d=st.dat[a],i=st.id[t];st.dat[a]=typ(b[a])==='ç'&&d&&d<1024&&d!==i?d+i*1024:i}}
  for(const c of['w','b'])for(const it of list(c==='w'?1:2)){const s=sqIndex(v,it);if(s>=0)st.shot[c][s]=1}
  for(const it of list(3)){const[q,l]=it.split(':');const s=sqIndex(v,q);if(s>=0&&b[s]&&typ(b[s])!=='k')st.life[s]=+l===FOREVER?FOREVER:Math.max(1,Math.min(3,+l||3))}
  for(const it of list(5)){const[q,pc]=it.split('=');const s=sqIndex(v,q);if(s>=0&&pc&&PI[pc]!=null&&typ(pc)!=='k')st.grave[s]=pc}
  const d=sqIndex(v,g[4]||'');if(d>=0)st.death=d;
  for(const it of list(6)){const m=/^([Ii])=([a-z]\d+):(\d):([a-z]\d+)(:v)?$/.exec(it);if(!m)continue;const sq=sqIndex(v,m[2]),c=m[1]==='I'?'w':'b';
    if(sq>=0&&!b[sq])st.hid[c]={sq,n:Math.max(1,Math.min(5,+m[3])),seen:Math.max(0,sqIndex(v,m[4])),vd:m[5]?1:0}}
  for(const c of g[7]||'')if(c==='w'||c==='b')st.stl[c]=1;
  {const[cq,cr]=(g[8]||'').split(':'),q=sqIndex(v,cq||'');if(q>=0&&b[q]&&typ(b[q])==='y'&&isW(b[q])===(st.turn==='w')){st.chain=q;st.rage=Math.max(1,Math.min(7,+cr||1))}}
  for(const it of list(9)){const c=it[0],q=sqIndex(v,it.slice(1));if((c==='w'||c==='b')&&q>=0&&b[q]&&typ(b[q])==='y'&&isW(b[q])===(c==='w'))st.tired[c]=q}
  for(const it of list(10)){const m=/^([wb])([kpvfmhcolesnj])(?:(\d):(\d):(\d+)(?::(\d+))?(?::(\d))?(?::(\d):(\d))?)?$/.exec(it);if(!m)continue;const x=st.kx[m[1]];x.t=m[2];if(x.t==='l')x.n=x.e=0;
    if((x.t==='v'||x.t==='f'||x.t==='h'||x.t==='c'||x.t==='l'||x.t==='e'||x.t==='s'||x.t==='j')&&m[3]){x.l=Math.max(1,Math.min(x.t==='v'?3:2,+m[3]));x.n=Math.min(2,+m[4]);x.r=Math.min(15,+m[5]);x.e=m[6]!=null?Math.min(63,+m[6]):x.t==='v'&&x.l===2?2:3;x.c=m[7]!=null?Math.min(3,+m[7]):0;x.d=m[8]==='1'?1:0;x.h=m[9]==='1'?1:0}}
  if(v.trio){ /* three kings: each white king has a state of its own (st.trio, q: its square, -1 once taken); st.kx.w is the one now acting */
    st.nok=st.kx.w;st.trio=[];st.sb=null;b.trio=st.trio;
    const at={};for(const it of list(26)){const m=/^([a-z]\d+)=([kpvmhcolesnj])(?::([\d:]+))?$/.exec(it);if(m)at[sqIndex(v,m[1])]=m}
    for(let s=0;s<N;s++)if(b[s]==='K'){const m=at[s],t=m?m[2]:'k',L=m&&m[3]?m[3].split(':').map(Number):[],d=(i,y,z)=>L[i]!=null?Math.min(z,L[i]):y;
      st.trio.push({t,l:Math.max(1,d(0,1,3)),n:d(1,t==='l'?0:2,2),r:d(2,0,15),e:d(3,t==='l'?0:3,63),c:d(4,0,3),d:d(5,0,1),h:d(6,0,1),q:s})}
    {const m=/^([a-z]\d+):(.?)$/.exec(g[27]||''),q=m?sqIndex(v,m[1]):-1;if(q>=0&&st.turn==='w')st.sb={q,f:m[2]}}
    st.kw=-1}
  for(const it of list(31)){const m=/^([wb])([1-3])(?::([0-4]):([01]))?(?::([a-z]\d+))?$/.exec(it);if(m&&(st.kx[m[1]].t==='v'||v.trio&&m[1]==='w')){const x=st.ms[m[1]];x.lv=+m[2];x.a=+(m[3]||0);x.u=+(m[4]||0);if(m[5])x.s=sqIndex(v,m[5])+1}}
  for(const it of list(11)){const a=it.endsWith('*'),aw=it.endsWith('!'),q=sqIndex(v,a||aw?it.slice(0,-1):it);if(q>=0&&b[q]&&typ(b[q])!=='k')st.vd[q]=a?2:aw&&canAwk(st,isW(b[q])?'w':'b',typ(b[q]))?3:1}
  for(const c of['w','b']){const x=st.ms[c],q=x.s-1;if(x.s&&!(q>=0&&q<N&&b[q]&&isW(b[q])===(c==='w')&&st.vd[q]===3))x.s=0}
  for(const it of list(12)){const[q,o]=it.split('=');const s=sqIndex(v,q),k=OGT.indexOf(o);if(s>=0&&b[s]&&typ(b[s])==='v'&&k>0)st.og[s]=k}
  for(const it of list(13)){const[q,n]=it.split(':');const s=sqIndex(v,q);if(s>=0&&b[s]&&(typ(b[s])!=='k'||v.trio)&&+n>0){st.fz[s]=Math.min(3,+n);st.fzn[isW(b[s])?'w':'b']++}}
  for(const it of list(15)){const[q,f]=it.split(':');const s=sqIndex(v,q);if(s>=0&&b[s]&&typ(b[s])!=='k'&&+f>=1&&+f<=3)st.fl[s]=+f}
  {const q=sqIndex(v,g[16]||'');if(q>=0&&b[q]&&isW(b[q])===(st.turn==='w'))st.ext=q}
  {const c=g[17]||'',q=sqIndex(v,c);if(kof(st,st.turn,'c')&&(c==='*'||c==='+'||q>=0&&b[q]&&isW(b[q])===(st.turn==='w')))st.cmd=c==='*'?-2:c==='+'?-3:q}
  for(const it of list(14)){const m=/^([a-z]\d+):([1-7])([wb])$/.exec(it);if(!m)continue;const s=sqIndex(v,m[1]);if(s>=0&&!b[s]&&!st.wl[s]&&st.wln[m[3]]<2){st.wl[s]=+m[2]+(m[3]==='b'?8:0);st.wln[m[3]]++}}
  for(const it of list(18)){const m=/^([a-z]\d+)([wb])$/.exec(it),q=m?sqIndex(v,m[1]):-1;if(q>=0&&q<N&&kof(st,m[2],'l')&&(st.turn!==m[2]||st.sb))st.pz[m[2]]=q}
  for(const it of list(19)){const m=/^([a-z]\d+)([wb])$/.exec(it),q=m?sqIndex(v,m[1]):-1;if(q>=0&&q<N&&st.tr[m[2]].length<3&&!st.tr[m[2]].includes(q))st.tr[m[2]]=st.tr[m[2]].concat(q)}
  for(const it of list(20)){const q=sqIndex(v,it);if(q>=0&&b[q]&&typ(b[q])!=='k')st.tk[q]=1}
  for(const it of list(21)){const q=sqIndex(v,it);if(q>=0&&b[q]&&typ(b[q])==='d'&&!st.fu[q]){st.fu[q]=1;st.fun[isW(b[q])?'w':'b']++}}
  if(b.includes('E'))st.mi.w='p';if(b.includes('e'))st.mi.b='p';
  if(b.includes('Ë'))st.qx.w={...QX0};if(b.includes('ë'))st.qx.b={...QX0};
  for(const it of list(28)){const m=/^([wb])([0-2])([01])([0-2])([01])([0-2])([01])$/.exec(it);if(m&&st.qx[m[1]])st.qx[m[1]]={p:+m[2],g:+m[3],n:+m[4],a:+m[5],u:+m[6],z:+m[7]}}
  for(const it of list(29)){const q=sqIndex(v,it);if(q>=0&&b[q]&&typ(b[q])!=='k'){st.nu[q]=1;st.nun++}}
  for(const it of list(30)){const m=/^([wb])([0-3])([0-4])$/.exec(it);if(m&&(+m[2]||+m[3]))st.cd[m[1]]={h:+m[2],t:+m[3]}}
  for(const it of list(22)){const m=/^([wb])(.)$/.exec(it);if(m&&st.mi[m[1]]&&v.EM[m[2]])st.mi[m[1]]=m[2]}
  for(const it of list(23)){const m=/^([a-z]\d+)<([a-z]\d+):([12])([wb])$/.exec(it);if(!m)continue;const q=sqIndex(v,m[1]),f=sqIndex(v,m[2]);if(q>=0&&q<N&&f>=0&&f<N)st.sky[m[4]]={sq:q,from:f,n:+m[3]}}
  for(const it of list(24)){const m=/^([a-z]\d+)([wb])(2?)$/.exec(it),q=m?sqIndex(v,m[1]):-1;if(q>=0&&q<N&&!st.fr[m[2]].includes(q)&&(st.turn!==m[2]||st.sb||st.ext>=0||st.cmd!==-1||st.ms[m[2]].lv>1)){st.fr[m[2]]=st.fr[m[2]].concat(q);if(m[3])st.fr2[m[2]]=st.fr2[m[2]].concat(q)}}
  for(const it of list(25)){const m=/^([wb])(.{1,2})$/.exec(it);if(m&&kof(st,m[1],'j'))st.jl[m[1]]=[...m[2]].filter(t=>JAIL.includes(t)).sort().join('')}
  st.cn=b.concat(st.grave,[...st.jl.w+st.jl.b]).some(p=>p==='Ç'||p==='ç'); /* a chain is, or may come, into play */
  for(let s=0;s<N;s++)if(b[s]&&typ(b[s])==='v'){if(!st.og[s])st.og[s]=1;st.vd[s]=1} /* a Void Knight is a Void piece; it remembers what it was */
  for(let s=0;s<N;s++)if(b[s]){if(typ(b[s])==='u'&&!st.life[s])st.life[s]=3;if(st.life[s])st.nz[isW(b[s])?'w':'b']++}
}
function extraStr(st,hide){
  const v=st.v,b=st.board,nm=s=>sqName(v,s),links=[],sw=[],sb=[],zs=[],gv=[];
  for(let s=0;s<v.N;s++){
    const p=b[s];
    if(p&&typ(p)==='a'){const ps=partnerOf(st,isW(p)?'w':'b',s);if(ps>=0)links.push(nm(s)+'>'+nm(ps))}
    if(p&&typ(p)==='ç'&&st.dat[s])for(const i of idsOf(st.dat[s])){const ps=whereIs(st,isW(p)?'b':'w',i);if(ps>=0)links.push(nm(s)+'>'+nm(ps))}
    if(p&&st.life[s])zs.push(nm(s)+':'+st.life[s]);
    if(st.shot.w[s])sw.push(nm(s));if(st.shot.b[s])sb.push(nm(s));
    if(st.grave[s])gv.push(nm(s)+'='+st.grave[s]);
  }
  const hd=[];for(const c of['w','b']){const H=st.hid[c];if(H&&c!==hide)hd.push(`${c==='w'?'I':'i'}=${nm(H.sq)}:${H.n}:${nm(H.seen)}`+(H.vd?':v':''))}
  const out=[links.join(','),sw.join(','),sb.join(','),zs.join(','),st.death>=0?nm(st.death):'',gv.join(','),hd.join(','),(st.stl.w?'w':'')+(st.stl.b?'b':''),st.chain>=0?nm(st.chain)+':'+st.rage:'',['w','b'].filter(c=>st.tired[c]>=0).map(c=>c+nm(st.tired[c])).join(','),
    ['w','b'].filter(c=>st.kx[c].t!=='k').map(c=>{const x=st.kx[c];return c+x.t+(x.t==='v'||x.t==='f'||(x.t==='h'||x.t==='c'||x.t==='e'||x.t==='s'||x.t==='j')&&x.r||x.t==='s'&&x.n!==2||x.t==='l'&&(x.n||x.r||x.c||x.d||x.h)?`${x.l}:${x.n}:${x.r}:${x.e}`+(x.c||x.d||x.h?':'+x.c:'')+(x.d||x.h?`:${x.d}:${x.h}`:''):'')}).join(','),
    Array.from({length:v.N},(_,q)=>q).filter(q=>st.vd[q]&&b[q]).map(q=>nm(q)+(st.vd[q]===2?'*':st.vd[q]===3?'!':'')).join(','),
    Array.from({length:v.N},(_,q)=>q).filter(q=>st.og[q]&&b[q]).map(q=>nm(q)+'='+OGT[st.og[q]]).join(','),
    Array.from({length:v.N},(_,q)=>q).filter(q=>st.fz[q]&&b[q]).map(q=>nm(q)+':'+st.fz[q]).join(','),
    Array.from({length:v.N},(_,q)=>q).filter(q=>st.wl[q]&15).map(q=>nm(q)+':'+(st.wl[q]&7)+(st.wl[q]&8?'b':'w')).join(','),
    Array.from({length:v.N},(_,q)=>q).filter(q=>st.fl[q]&&b[q]).map(q=>nm(q)+':'+st.fl[q]).join(','),st.ext>=0?nm(st.ext):'',st.cmd===-2?'*':st.cmd===-3?'+':st.cmd>=0?nm(st.cmd):'',['w','b'].filter(c=>st.pz[c]>=0).map(c=>nm(st.pz[c])+c).join(','),
    ['w','b'].filter(c=>c!==hide).map(c=>st.tr[c].slice().sort((x,y)=>x-y).map(q=>nm(q)+c).join(',')).filter(Boolean).join(','),
    Array.from({length:v.N},(_,q)=>q).filter(q=>st.tk[q]&&b[q]).map(nm).join(','),
    Array.from({length:v.N},(_,q)=>q).filter(q=>st.fu[q]&&b[q]).map(nm).join(','),['w','b'].filter(c=>st.mi[c]).map(c=>c+st.mi[c]).join(','),
    ['w','b'].filter(c=>st.sky[c]).map(c=>`${nm(st.sky[c].sq)}<${nm(st.sky[c].from)}:${st.sky[c].n}${c}`).join(','),
    ['w','b'].map(c=>st.fr[c].slice().sort((x,y)=>x-y).map(q=>nm(q)+c+(st.fr2[c].includes(q)?2:'')).join(',')).filter(Boolean).join(','),['w','b'].filter(c=>st.jl[c]).map(c=>c+st.jl[c]).join(','),
    st.trio?st.trio.filter(x=>x.q>=0).sort((x,y)=>x.q-y.q).map(x=>`${nm(x.q)}=${x.t}:${x.l}:${x.n}:${x.r}:${x.e}:${x.c}:${x.d}:${x.h}`).join(','):'',st.sb?nm(st.sb.q)+':'+st.sb.f:'',
    ['w','b'].filter(c=>st.qx[c]&&qxStr(st.qx[c])!=='212000').map(c=>c+qxStr(st.qx[c])).join(','),Array.from({length:v.N},(_,q)=>q).filter(q=>st.nu[q]&&b[q]).map(nm).join(','),['w','b'].filter(c=>st.cd[c]!==CD0).map(c=>c+st.cd[c].h+st.cd[c].t).join(','),
    ['w','b'].filter(c=>st.ms[c].lv).map(c=>{const x=st.ms[c];return c+x.lv+(x.a||x.u?`:${x.a}:${x.u}`:'')+(x.s?':'+nm(x.s-1):'')}).join(','),st.hz?`${st.hz.s}:${st.hz.lv}:${st.hz.n}:${st.hz.k}`:''].join(';');
  return out.replace(/;+$/,'')||'-';
}
function partnerOf(st,c,s){const id=st.dat[s]&1023;if(!id)return-1;for(const x of st.pl[c])if(st.id[x]===id)return x;return-1}
function placement(st){
  const v=st.v;let s='';
  for(let r=0;r<v.H;r++){let n=0;for(let f=0;f<v.W;f++){const p=st.board[r*v.W+f];if(p){if(n){s+=n;n=0}s+=p}else n++}if(n)s+=n;if(r<v.H-1)s+='/'}
  return s;
}
function castleStr(st){return(st.castle&1?'K':'')+(st.castle&2?'Q':'')+(st.castle&4?'k':'')+(st.castle&8?'q':'')||'-'}
/* hide: a side whose vanished assassin and traps are left out (the position as the other side sees it) */
function toFEN(st,hide){
  return`${placement(st)} ${st.turn} ${castleStr(st)} ${st.ep.length?st.ep.map(s=>sqName(st.v,s)).join(','):'-'} ${st.half} ${st.full}`+(st.v.kd?' '+extraStr(st,hide):'');
}
/* Position identity for repetition: board, side, rights, and en passant only when a capture is possible. */
function key(st){return`${placement(st)} ${st.turn} ${castleStr(st)} ${epCapturable(st)?st.ep.join(','):'-'}`+(st.v.kd?' '+extraStr(st):'')}
function epCapturable(st){
  if(!st.ep.length)return false;{const q=st.epPawn>=0?st.board[st.epPawn]:null;if(!q||isW(q)===(st.turn==='w'))return false} /* only the other side's pawn can be taken in passing */
  const P=st.turn==='w'?'P':'p',from=st.v.PA[other(st.turn)];
  for(const sq of st.ep)for(const s of from[sq])if(st.board[s]===P)return true;
  return false;
}

/* ---------- Attacks ---------- */
/* a frozen piece (it tried to take a Void Monarch with its power back) neither moves nor attacks; it still blocks lines */
/* a wall (Wall King) blocks every line, for both sides */
/* the other side's crystals (Luminosity's Prism) stop this side's pieces from entering or crossing, like walls for one side only, and hold its pieces inside: they neither move nor attack */
function attacked(v,b,sq,by,lf){
  if(sq<0)return false; /* the horde has no king */
  const F=b.fzn,WN=b.wln,fzOn=F&&F[by],wlOn=WN&&(WN.w||WN.b||WN.n),pc=b.pz?b.pz[other(by)]:-1,sk=b.sky&&b.sky[by],fr=b.fr?b.fr[other(by)]:NONE;
  if(sk&&sk.sq===sq&&!(pc>=0&&cheb(v,sq,pc)<=1)&&!(wlOn&&b.wl[sq])&&!fr.includes(sq))return true; /* where an anvil is about to come down */
  if(!fzOn&&!wlOn&&pc<0&&!fr.length)return hit(v,b,sq,by,lf);
  const fz=b.fz,wl=b.wl,w=by==='w',keep=[];
  if(b.kx&&b.kx[by].t==='p')b.pf=princeFront(v,b,by); /* read before the blockers below go in: they are no one's pieces ('!', a held piece, still carries a cannon's shot) */
  if(fzOn)for(let s=0;s<v.N;s++)if(fz[s]&&s!==sq&&b[s]&&isW(b[s])===w){keep.push(s,b[s]);b[s]='!'}
  if(wlOn)for(let s=0;s<v.N;s++)if(wl[s]&&s!==sq&&!b[s]){keep.push(s,null);b[s]='#'}
  if(pc>=0){
    if(cheb(v,sq,pc)<=1){b.pf=null;for(let j=keep.length-2;j>=0;j-=2)b[keep[j]]=keep[j+1];return false}
    for(let i=-1,Z=v.KG[pc];i<Z.length;i++){const s=i<0?pc:Z[i],p=b[s];if(!p||p==='!'||p!=='#'&&isW(p)===w){keep.push(s,p);b[s]='#'}}
  }
  let r=false;
  if(fr.length){ /* fire: a king walks and strikes through it, nothing else does */
    r=kHit(v,b,sq,by);
    if(!r&&!fr.includes(sq)){for(const s of fr)if(!b[s]){keep.push(s,null);b[s]='#'}r=hit(v,b,sq,by,lf)}
  }else r=hit(v,b,sq,by,lf);
  b.pf=null;
  for(let j=keep.length-2;j>=0;j-=2)b[keep[j]]=keep[j+1];
  return r;
}
function kHit(v,b,sq,by){
  const K=by==='w'?'K':'k',kx=b.kx&&b.kx[by];
  if(by==='w'&&b.trio){for(const x of b.trio)if(x.q>=0&&b[x.q]==='K'&&('koesnj'.includes(x.t)?cheb(v,x.q,sq)===1:kingHits(v,b,sq,by,x)))return true;return false}
  if(kx&&!'koesnj'.includes(kx.t))return kingHits(v,b,sq,by,kx);
  for(const s of v.KG[sq])if(b[s]===K)return true;
  return false;
}
function hit(v,b,sq,by,lf){
  const w=by==='w',P=w?'P':'p',N=w?'N':'n',B=w?'B':'b',R=w?'R':'r',Q=w?'Q':'q';
  /* lf: life of raised pieces; one raised for good may not take a piece worth more than itself
     (an empty square is asked about for castling, where the king would stand) */
  const tv=lf?(b[sq]?PTS[typ(b[sq])]:99):0,ok=s=>lf[s]!==FOREVER||PTS[typ(b[s])]>=tv;
  for(const s of v.PA[w?'b':'w'][sq])if(b[s]===P&&(!lf||ok(s)))return true;
  for(const s of v.KN[sq])if(b[s]===N&&(!lf||ok(s)))return true;
  if(kHit(v,b,sq,by))return true;
  for(const ray of v.RR[sq])for(const s of ray){const p=b[s];if(p){if((p===R||p===Q)&&(!lf||ok(s)))return true;break}}
  for(const ray of v.BR[sq])for(const s of ray){const p=b[s];if(p){if((p===B||p===Q)&&(!lf||ok(s)))return true;
    if(p===(w?'Ø':'ø')&&s===ray[0]||p===(w?'Ö':'ö')){const q=behind(v,sq,ray[0]);if(q>=0&&!b[q]&&(!lf||ok(s)))return true} /* a draughtsman, if the square behind is free to land on */
    break}}
  if(v.kd){
    const U=w?'U':'u',Cn=w?'C':'c',Zp=w?'Z':'z',Wr=w?'W':'w',Y=w?'Y':'y',L=w?'L':'l',I=w?'I':'i'; /* archers and summoners never capture by moving, so never check */
    for(const s of v.PA[w?'b':'w'][sq])if((b[s]===U||b[s]===Wr)&&(!lf||ok(s)))return true;
    {const s=w?sq+v.W:sq-v.W;if(s>=0&&s<v.N&&b[s]===Wr&&(!lf||ok(s)))return true} /* a warrior also takes straight ahead */
    for(const s of v.AS[sq])if(b[s]===I&&(!lf||ok(s)))return true;
    const M=w?'M':'m',T=w?'T':'t',J=w?'J':'j',An=w?'F':'f',Or=w?'O':'o'; /* slime, anvil: a king's step; trapper: a plus; small slime: diagonally ahead; saturn: its rays run round the board */
    for(const s of v.KG[sq])if((b[s]===M||b[s]===An||b[s]===(w?'Ç':'ç')||b[s]===(w?'Æ':'æ')||b[s]===(w?'Ü':'ü')||b[s]===(w?'Þ':'þ'))&&(!lf||ok(s)))return true;
    for(const ray of v.OS[sq])for(const s of ray){const p=b[s];if(p){if(p===Or&&(!lf||ok(s))&&(!b.nu[s]||flat(v,sq,s)))return true;break}}
    if(b.qx[by]){const Q=w?'Ë':'ë';for(const ray of v.D2[sq])for(const s of ray){const p=b[s];if(p){if(p===Q&&(!lf||ok(s)))return true;break}}} /* equinox */
    for(const ray of v.RR[sq])if(b[ray[0]]===T&&(!lf||ok(ray[0])))return true;
    for(const s of v.PA[w?'b':'w'][sq])if(b[s]===J)return true;
    const mi=b.mi&&b.mi[by]; /* a mimic takes as what it copies (a summoner never checks): the other side's rays, read backwards */
    if(mi&&mi!=='s'){const E=w?'E':'e';for(const ray of v.EM[mi].c[w?'b':'w'][sq])for(const s of ray){const p=b[s];if(p){if(p===E&&!b.nu[s])return true;break}}}
    if(mi){const E=w?'E':'e';for(const s of v.PA[w?'b':'w'][sq])if(b[s]===E&&b.nu[s])return true} /* one without its power is a mere pawn */
    const VK=w?'V':'v'; /* Void Knight: a step any way, or two straight */
    for(const s of v.KG[sq])if(b[s]===VK&&(!lf||ok(s)))return true;
    for(const ray of v.R2[sq])if(ray.length>1&&!b[ray[0]]&&b[ray[1]]===VK&&(!lf||ok(ray[1])))return true;
    for(const ray of v.R2[sq])for(const s of ray){const p=b[s];if(p){if(p===L&&(!lf||ok(s)))return true;break}}
    const X=w?'X':'x',Cq=w?'H':'h';
    for(const ray of v.RR[sq]){ /* fire wheel: within 3; cannon: within 7, over the one piece between, its own side's */
      const n=Math.min(7,ray.length);let k=0;while(k<n&&!b[ray[k]])k++;if(k>=n)continue;
      const p=b[ray[k]];if(p===X&&k<3&&(!lf||ok(ray[k])))return true;
      if(p==='#'||p!=='!'&&isW(p)!==w)continue;
      k++;while(k<n&&!b[ray[k]])k++;if(k<n&&b[ray[k]]===Cq&&!b.nu[ray[k]]&&(!lf||ok(ray[k])))return true;
    }
    for(const s of v.KG[sq])if(b[s]===Y&&!(b.tired&&b.tired[by]===s)&&(!lf||ok(s)))return true;
    for(const ray of v.CA[by][sq])for(const s of ray){const p=b[s];if(p){if(p===Cn&&(!lf||ok(s)))return true;break}}
    for(const s of v.KG[sq])if(b[s]===Zp&&!b.nu[s]&&(!lf||ok(s)))return true; /* a spearman stabs all eight squares around it */
    for(const ray of v.ZA[by][sq])for(const s of ray){const p=b[s];if(p){if(p===Zp&&(!lf||ok(s)))return true;break}}
    /* spearman stab through a blocker: a king with one of its own pawns between it and a spearman, in a line, is in check */
    const t=b[sq];
    if(t&&typ(t)==='k'&&isW(t)!==w)for(const ray of v.D2[sq]){
      const p1=b[ray[0]];
      if(p1&&ray.length>1&&b[ray[1]]===Zp&&!b.nu[ray[1]]&&isW(p1)!==w&&(p1==='p'||p1==='P')&&(!lf||ok(ray[1])))return true;
    }
    if(b.ms[by].lv&&awkHit(v,b,sq,w))return true;
  }
  return false;
}
/* what only an Awakened piece reaches (its own type's moves are above) */
function awkHit(v,b,sq,w){
  const is=(s,t)=>b[s]===(w?t.toUpperCase():t)&&awkB(b,s);
  {const s=w?sq+v.W:sq-v.W;if(s>=0&&s<v.N&&is(s,'p'))return true}
  for(const s of v.KG[sq])if(is(s,'n'))return true;
  for(const ray of v.RR[sq]){if(is(ray[0],'b'))return true;if(((ray[0]/v.W)|0)===((sq/v.W)|0)&&is(ray[0],'w'))return true}
  for(const ray of v.BR[sq])if(is(ray[0],'r'))return true;
  for(const s of v.RING[sq])if(is(s,'s'))return true;
  for(const ray of v.D2[sq])if(ray.length>1&&!b[ray[0]]&&is(ray[1],'z'))return true;
  for(const ray of v.OS2[sq])if(ray.length===2&&!b[ray[0]]&&is(ray[1],'o'))return true;
  for(const ray of v.RR[sq]){let i=0;while(i<ray.length&&!b[ray[i]])i++;
    if(i<ray.length&&(i===0&&is(ray[0],'ø')||is(ray[i],'ö'))){const q=behind(v,sq,ray[0]);if(q>=0&&!b[q])return true}}
  return false;
}
/* the square right behind sq as seen from the square next to it, -1 off the board */
const behind=(v,sq,from)=>{const q=2*sq-from,W=v.W;return q>=0&&q<v.N&&Math.abs(q%W-sq%W)<=1?q:-1};
/* may the chain on a hold the piece on t? */
const held=(v,b,a,t)=>isW(b[t])!==isW(b[a])&&typ(b[t])!=='k'&&b[t]!=='{'&&PTS[typ(b[t])]<=5&&cheb(v,a,t)<=4;
/* do a and b lie as a saturn moves without going round the board's edge? */
const flat=(v,a,b)=>{const x=Math.abs(a%v.W-b%v.W),y=Math.abs(((a/v.W)|0)-((b/v.W)|0));return x===y||x+y===1};
const kingSq=(st,c)=>c==='w'?st.kw:st.kb;
/* Upgraded kings (kingdom boards; st.kx[c].t): k the king, p the Prince, v the Void Monarch, f the FATE SEALER (below).
   Prince: a king step or a knight jump, but only to a row behind its side's most advanced other piece;
   once level with or past it, only back or sideways.
   Void Monarch, three phases (l):
   1 sealed: a king's step, royal like any king. It marks pieces of its own as Void (flag z, a turn each,
     anywhere, not the queen, assassin or a raised piece), at most 2 at a time. The first must come within 3 of its turns
     (e counts down), else the piece nearest it is marked. When a Void piece dies, marking stops (n 0) until a Void piece
     makes a kill (n 2). r: it has marked once. When all its Void pieces are dead: phase 3.
   2 power back, once its Void Knights have made two kills: a queen's lines up to 5, takes freely,
     not royal. Whatever takes it is frozen for its next 2 turns and stays where it was, and the Void Knight nearest the
     monarch dies in its place (flag d). When it has no Void Knight left: phase 3.
   3 spent: a king's step, royal; its Void marks fade.
   Void Knight (V): a Void piece entering the enemy's three back ranks (a pawn reaching the far rank instead of promoting) becomes one: a step any way or two
   straight. Its first death turns it back into the piece it was, still Void, where it stands, and the taker stays
   put (flag j). With a Void Monarch in phase 2 or a FATE SEALER, the monarch may call one Void Knight to a free square
   next to it (flag u, from: the knight), then not again for 3 turns (c). */
const KT='kpvfmhcolesnj',kxCode=x=>(((((KT.indexOf(x.t)*3+(x.l-1))*3+Math.min(x.n,2))*16+Math.min(x.r,15))*64+Math.min(x.e,63))*4+Math.min(x.c||0,3))*4+(x.d?2:0)+(x.h?1:0);
/* Luminosity (l): a king's step, never castles, starts without its left rook (LOSE). Each skill takes the turn, and none can take a king:
     W Blinding Witness: takes one or two enemies next to it where it stands, once a game (h: spent)
     P Prism: a 3x3 zone, centre within 3, no king in it, that enemy pieces may not enter or cross on their next turn; those inside are held: no move, capture, skill or check (r: turns to wait, 4)
     L Lightspeed: two squares in a line, over and onto free squares (c: turns to wait, 3)
     R Brilliance: takes the first enemy in a line within 4, once a game (d: spent); until spent, its lines check the enemy king
     N Annihilate: takes an enemy next to it where it stands (n: turns to wait, 2) */
/* Lawgiver (e): a king's step, castles. A decree (flag E, to: any piece of the type) takes the turn: every piece of that type on the board, both
   sides', is held (st.fz) for its side's next 2 turns, a queen for 1; then 5 turns to wait (r). It may answer a check. */
/* Card King (s): a king's step, never castles. Twice a game (n: left), 3 of its turns apart (r), it trades places with a piece of its own (flag X,
   to: that piece; not a pawn, a raised piece, or one that cannot move). It takes the turn and may answer a check. */
/* Pincer King (n): a king's step, never castles. When a piece of its side has walked or taken by walking (PINS), every enemy
   right between that piece and another of its side, in a rank or a file, dies as well: not a king, a queen, or one behind its paladin; a defence
   flag is spent in its stead and a Void Knight turns back. An enemy that steps in between itself is safe. */
/* Jailer (j): a king's step, never castles, starts without its left rook. An enemy worth 3 points or less (JAIL) that its side takes by walking goes to jail
   (st.jl, 2 at most) and leaves no corpse. A release (flag U, slot: which one, put: the piece) takes the turn, 3 a game (r: spent): it stands on
   a free square next to the king as a piece of ours. Not in check, never giving check. */
const PINS='nbceJ',JAIL='pnbazwytdçøïþ';
/* the enemies that die between the piece of side c now on sq and another of that side; gone: squares to read as empty */
function pinned(st,sq,c,gone){
  const v=st.v,b=st.board,w=c==='w',L=[];
  for(const ray of v.RR[sq]){const x=ray[0],y=ray[1];if(y==null)continue;const p=b[x],q=b[y];
    if(p&&q&&isW(p)!==w&&isW(q)===w&&!'kq{'.includes(typ(p))&&!(gone&&(gone.includes(x)||gone.includes(y)))&&!shielded(v,b,x))L.push(x)}
  return L;
}
/* pin: what a walk of the Pincer King's side takes that way, for the bot */
function pinTag(st,out){
  const b=st.board,us=st.turn;
  for(const m of out)if(PINS.includes(m.flag)){let x=0;for(const q of pinned(st,m.to,us,m.caps?[m.from,...m.caps]:[m.from,m.capSq]))x+=PV[typ(b[q])];if(x)m.pin=x}
  return out;
}
/* a Void piece the monarch did not mark (a promotion) hashes apart: it can never become a Void Knight */
const VDKv=(sq,val)=>val===2?(16<<20)+sq:val===3?AWK(sq):VDK(sq);
/* what a Void Knight was, by index (st.og) */
const OGT=' pnbrawzcsyltmgdeohxçøöæïü';
/* three kings (v.trio): the state of a side's living king of type t, null if it has none; slotAt: the white king on a square; useK: the one now acting */
function kof(st,c,t){if(!st.trio||c==='b'){const x=st.kx[c];return x.t===t?x:null}for(const x of st.trio)if(x.t===t&&x.q>=0)return x;return null}
const slotAt=(st,q)=>{for(const x of st.trio)if(x.q===q)return x;return null};
function useK(st,x){st.kx.w=x||st.nok;st.kw=x?x.q:-1}
function moveSlot(st,x,q){tg(st,KSK(x.t,x.q));x.q=q;tg(st,KSK(x.t,q))}
/* kings carried off by a shuffle or a wheel: [from, to] pairs */
function slotsTo(st,L){for(const[x,z]of L.map(([a,z])=>[slotAt(st,a),z]))if(x&&x.q!==z)moveSlot(st,x,z)}
/* a king of the three is taken: its powers go with it (walls, flags and Void marks already out stay); its prisoners are lost */
function dropSlot(st,q){const x=slotAt(st,q);if(!x)return;tg(st,KXK('w',kxCode(x)));tg(st,KSK(x.t,q));x.q=-1;if(x.t==='j'&&st.jl.w)setJl(st,'w','')}
/* White's first of two moves this turn, once made: q the piece (or the king that used a power), f the power, 'w' a Void Monarch's change of stance */
function setSb(st,S){if(st.sb)tg(st,SBK(st.sb));st.sb=S;if(S)tg(st,SBK(S))}
const POWER={z:'v',u:'v',K:'v',D:'h',A:'h',f:'m',G:'c',W:'l',P:'l',L:'l',R:'l',N:'l',E:'e',X:'s',U:'j'};
function setKx(st,c,k,val,x=st.kx[c]){tg(st,KXK(c,kxCode(x)));x[k]=val;tg(st,KXK(c,kxCode(x)))}
/* a Void monarch with its power: FATE SEALER in its first life, Void Monarch before phase 3 */
const voidL1=(b,c)=>{const x=b.kx&&b.kx[c];return!!x&&(x.t==='f'&&x.l===1||x.t==='v'&&x.l<3)};
/* a monarch that is not royal: whoever takes it pays instead */
const shell=(b,c)=>{const x=b.kx&&b.kx[c];return!!x&&(x.t==='f'&&x.l===1||x.t==='v'&&x.l===2)};
/* a piece the monarch may mark as Void */
const markable=(st,q)=>{const p=st.board[q];return!!p&&!'qkiuvjefëþ{'.includes(typ(p))&&!st.life[q]&&!st.vd[q]};
function voidCount(st,c){let n=0;for(const s of st.pl[c])if(st.vd[s])n++;return n}
/* ---------- Mastery of the Void Monarch (st.ms[c]) ----------
   lv 1: a Void pawn, knight, bishop or rook that would become a Void Knight awakens instead (st.vd 3): it keeps its own shape and moves and gains one power;
   lv 2: so do the 19 hired units, and three pieces may be Void at a time; lv 3: the Void Army.
   An Awakened piece is a Void Knight in every other way: a first death only turns it back (still Void, the taker stays put, flag j), its kills unseal
   the monarch, it holds the second phase up, dies for the monarch and may be called beside it.
   One that has just awakened cannot be taken until the other side has had its turn (s), as if a paladin stood by it; what a paladin does not stop still hits it.
   Void Army (flag K, to: the monarch): in the second phase, once 37.5% of the other side's army is dead, once a game, and it takes no turn: for 3 turns of its side (a)
   every piece that may be Void is awakened. Those have the powers and may die for the monarch, but no second life.
   Powers: p moves and takes on all three squares ahead; n also a king's step; b also a step straight; r also a step diagonally; a may shoot a spent square again;
   z stabs two squares away; c raises corpses within 3; s takes pieces of any worth; w also moves and takes sideways; y is not worn out by a rampage;
   l covers all 8 squares round it; t three traps; m sheds a small slime when it turns back (in the army it splits into three); d outlives its own blast;
   g what it drags is held for a turn; o two squares straight; h may fire from where it stands (flag t); x its fire burns for two turns; ç two chains;
   ø ö also jump straight; æ what it throws lives; ï whoever hits it is held for 2 turns; ü may turn twice running */
const AWP='pnbr',AWH='azcswyltmgdohxçøöæïü';
const canAwk=(st,c,t)=>{const n=st.ms[c].lv;return n>0&&(AWP.includes(t)||n>1&&AWH.includes(t))};
/* is the piece on s awakened now? (b carries what this needs, so that attack checks see it) */
function awkB(b,s){
  const p=b[s];if(!p||p==='!'||p==='#'||b.nu[s])return false;if(b.vd[s]===3)return true;
  return b.ms[isW(p)?'w':'b'].a>0&&!b.life[s]&&(AWP+AWH).includes(typ(p));
}
const awk=(st,s)=>!!st.v.kd&&awkB(st.board,s);
/* has it a second life, as a Void Knight has? */
const twoLives=(st,s)=>{const p=st.board[s];return!!p&&(p==='V'||p==='v'||st.vd[s]===3)};
const voidMax=(st,c)=>st.ms[c].lv>1?3:2;
function setMs(st,c,k,x){const o=st.ms[c];tg(st,MSK(c,o));const n=st.ms[c]={...o};n[k]=x;tg(st,MSK(c,n))}
/* the other side's army for the Void Army of side c: at the start, alive, how many must have died */
function population(st,c){
  if(st.hz){const n=st.hz.k;return{full:HORDE_ARMY,left:Math.max(0,HORDE_ARMY-n),dead:n,need:HORDE_ARMY,ready:n>=HORDE_ARMY}} /* the horde: zombies that have fallen */
  const them=other(c),V0=VARIANTS[st.v.id]||st.v,F=V0.pop||(V0.pop={});let n=0;
  if(F[them]==null){let k=0;for(const p of V0.start.split(' ')[0])if(/[a-z]/i.test(p)&&isW(p)===(them==='w'))k++;F[them]=k}
  for(const s of st.pl[them])if(!st.life[s]&&!'uj{'.includes(typ(st.board[s])))n++;
  if(st.hid[them])n++;if(st.sky[them])n++;
  const full=F[them],need=Math.ceil(full*.375),dead=Math.max(0,full-n);return{full,left:Math.min(n,full),dead,need,ready:dead>=need};
}
/* may side c call its Void Army now? */
const armyReady=(st,c)=>{const x=kof(st,c,'v'),m=st.ms[c];return!!x&&x.l===2&&m.lv>2&&!m.u&&!m.a&&population(st,c).ready};
/* Monarch of Void: FATE SEALER (t f), the Void Monarch as first made: a queen's lines up to 5 (+r), takes freely, and in its
   first life is not royal: whatever takes it dies instead (flag d) and it lives on as its second life. A king may not take it. */
const sealer=(b,c)=>{const x=b.kx&&b.kx[c];return!!x&&x.t==='f'&&x.l===1};
function exposed(st,c){return!st.trio&&!shell(st.board,c)&&attacked(st.v,st.board,kingSq(st,c),other(c),st.life)}
/* a lit barrel of the other side that would leave our king in check when it goes off is a check too: judged by passing the turn */
function fuseCheck(st){
  const us=st.turn;if(!st.v.kd||st.trio||!st.fun[other(us)])return false;
  const nt=st.noT;st.noT=1;const ks=kingSq(st,us),m=mv(ks,ks,st.board[ks],null,'p'),u=makeK0(st,m),r=st.turn!==us&&exposed(st,us);unmakeK(st,m,u);st.noT=nt;return r;
}
/* the sinking island: is a side's king lost to the water? Under it already, or on a square that goes down before that side can move away again
   (c to move: this move is its last before the water rises; c has just moved: the next move brings the water) */
function awash(st,c){
  const I=st.v.isle;if(!I)return false;
  const a=I.at[kingSq(st,c)];return a<=I.n||a===I.n+1&&TIDE-st.pn%TIDE<=(c===st.turn?2:1);
}
function inCheck(st){return exposed(st,st.turn)||fuseCheck(st)||awash(st,st.turn)}
/* after a move of ours: is our king in check? In the middle of a turn, stopping there must be safe as well */
const unsafe=(st,us)=>exposed(st,us)||st.turn===us&&fuseCheck(st)||awash(st,us);
/* the row of a side's most advanced piece other than its king, -1 if it has none */
function princeFront(v,b,c){
  const w=c==='w',K=w?'K':'k';let f=-1;
  for(let x=0;x<v.N;x++){const p=b[x];if(p&&p!==K&&isW(p)===w){const r=(x/v.W)|0;if(f<0||(w?r<f:r>f))f=r}}
  return f;
}
/* the prince jumps like a knight only while one of its own pieces stands on a rank ahead of it: alone at the front it walks as a king */
const princeEsc=(v,f,s,w)=>f>=0&&(w?f<((s/v.W)|0):f>((s/v.W)|0));
function princeFits(v,f,s,to,w){
  if(f<0)return true;
  const rt=(to/v.W)|0,rs=(s/v.W)|0;
  if(w?rt>f:rt<f)return true;
  return w?rs<=f&&rt>=rs:rs>=f&&rt<=rs;
}
function kingHits(v,b,sq,by,x){
  const K=by==='w'?'K':'k',is=q=>b[q]===K&&(x.q==null||x.q===q); /* one of three kings: only that one */
  if(x.t==='c')return false; /* the commander never takes, so never checks */
  if(x.t==='l'){for(const q of v.KG[sq])if(is(q))return true;
    if(!x.d)for(const ray of v.QR[sq])for(let k=0;k<ray.length&&k<4;k++){const p=b[ray[k]];if(p){if(is(ray[k]))return true;break}}return false}
  if(x.t==='m'||x.t==='h'){for(const q of v.KG[sq])if(is(q))return true;return false} /* the Wall King takes on all 8 sides; the marshal steps as a king */
  if(x.t==='p'){
    const f=b.pf!=null?b.pf:princeFront(v,b,by),w=by==='w';
    let s=-1;for(const q of v.KG[sq])if(is(q)){s=q;break}
    if(s<0)for(const q of v.KN[sq])if(is(q)&&princeEsc(v,f,q,w)){s=q;break}
    return s>=0&&princeFits(v,f,s,sq,w);
  }
  if(x.t==='v'&&x.l!==2){ /* it can switch stance as it takes, so unless locked it covers every side */
    if(!x.h){for(const q of v.KG[sq])if(is(q))return true;return false}
    for(const ray of(x.d?v.BR:v.RR)[sq])if(is(ray[0]))return true;return false}
  const ph=x.t==='v'||x.l===1?2:3;
  if(ph===3){for(const ray of v.RR[sq])if(is(ray[0]))return true;return false}
  const lim=5+(x.t==='f'?x.r:0);
  for(const ray of v.QR[sq])for(let k=0;k<ray.length&&k<lim;k++){const p=b[ray[k]];if(p){if(is(ray[k]))return true;break}}
  return false;
}
function kingMoves(st,s,p,capsOnly,out,bot){
  const v=st.v,b=st.board,us=st.turn,w=us==='w',x=st.kx[us];
  const add=to=>{const q=b[to];if(!q){if(!capsOnly)out.push(mv(s,to,p,null,'n'))}else if(isW(q)!==w)out.push(mv(s,to,p,q,'c'))};
  if(x.t==='j'){ /* Jailer: a king's step; or lets a prisoner out beside it */
    for(const to of v.KG[s])add(to);
    const J=st.jl[us],them=other(us),ek=kingSq(st,them);
    if(capsOnly||!J||x.r>=3||exposed(st,us))return;
    for(let i=0;i<J.length;i++){if(i&&J[i]===J[i-1])continue;const put=w?J[i].toUpperCase():J[i];
      for(const to of v.KG[s]){
        if(b[to]||!spotOK(v,put,to)||J[i]==='ø'&&((to/v.W)|0)===(w?shoreOf(v):v.H-1-shoreOf(v)))continue;
        if(!st.trio){b[to]=put;const chk=attacked(v,b,ek,us,st.life);b[to]=null;if(chk)continue}
        const m=mv(s,to,p,null,'U');m.put=put;m.slot=i;out.push(m)}}
    return;
  }
  if(x.t==='c'){ /* Commander: a king's step that never takes; or orders two of its pieces (flag G), 3 turns apart */
    if(capsOnly)return;
    for(const to of v.KG[s])if(!b[to])out.push(mv(s,to,p,null,'n'));
    if(!x.r)out.push(mv(s,s,p,null,'G'));
    return;
  }
  if(x.t==='h'){ /* Banner Marshal: a king's step; or plants a war flag on one of its pieces (D defence, A attack), 4 turns apart, one of each at a time */
    for(const to of v.KG[s])add(to);
    if(capsOnly||x.r)return;
    let hd=false,ha=false;for(const q of st.pl[us]){if(st.fl[q]&1)hd=true;if(st.fl[q]&2)ha=true}
    for(const q of st.pl[us]){const t=typ(b[q]);if(t==='k'||t==='{'||st.fz[q])continue;
      if(bot&&PTS[t]<3)continue;
      if(!hd&&!(st.fl[q]&1)&&(!bot||attacked(v,b,q,other(us),st.life)))out.push(mv(s,q,p,null,'D'));
      if(!ha&&t!=='q'&&!(st.fl[q]&2))out.push(mv(s,q,p,null,'A'))} /* a queen may not carry the attack flag */
    return;
  }
  if(x.t==='m'){ /* Wall King: a step as a plus (it takes on all 8 sides); or a wall on a free square within 3 (flag f), 2 at a time */
    for(const ray of v.RR[s])add(ray[0]);
    for(const ray of v.BR[s]){const q=b[ray[0]];if(q&&isW(q)!==w)out.push(mv(s,ray[0],p,q,'c'))}
    if(capsOnly||st.wln[us]>=2)return;
    const H=st.hid[us],free=q=>!b[q]&&!st.wl[q]&&!(H&&H.sq===q);
    if(bot){ /* the bot only walls a line from an enemy rook, bishop or queen to its king */
      v.QR[s].forEach((ray,i)=>{let e=0;while(e<ray.length&&!b[ray[e]])e++;const q=e<ray.length?b[ray[e]]:null;if(!q||isW(q)===w)return;const t=typ(q),dg=v.BR[s].includes(ray);
        if(!(t==='q'||(dg?t==='b':t==='r')))return;for(let k=0;k<e&&k<3;k++)if(free(ray[k]))out.push(mv(s,ray[k],p,null,'f'))});
      return}
    const W=v.W,r0=(s/W)|0,c0=s%W;
    for(let r=Math.max(0,r0-3);r<=Math.min(v.H-1,r0+3);r++)for(let c=Math.max(0,c0-3);c<=Math.min(W-1,c0+3);c++){const q=r*W+c;if(q!==s&&free(q))out.push(mv(s,q,p,null,'f'))}
    return;
  }
  if(x.t==='s'){ /* Card King: a king's step; or trades places with a piece of its own */
    for(const to of v.KG[s])add(to);
    if(!capsOnly&&x.n&&!x.r)for(const q of st.pl[us])if(swappable(st,q))out.push(mv(s,q,p,null,'X'));
    return;
  }
  if(x.t==='e'){ /* Lawgiver: a king's step; or a decree against one type the other side has on the board */
    for(const to of v.KG[s])add(to);
    if(capsOnly||x.r)return;
    const seen=new Set(),chk=bot&&attacked(v,b,s,other(us),st.life);
    for(let q=0;q<v.N;q++){const y=b[q];if(!y||isW(y)===w)continue;const t=typ(y);if(t==='k'||t==='{'||seen.has(t)||bot&&!chk&&PTS[t]<3)continue;seen.add(t);out.push(mv(s,q,p,null,'E'))}
    return;
  }
  if(x.t==='l'){
    for(const to of v.KG[s])add(to);
    const foe=q=>{const y=b[q];return!!y&&isW(y)!==w&&(typ(y)!=='k'||!!st.trio)&&!shielded(v,b,q)},H=st.hid[us],them=other(us),pc=st.pz[them];
    const near=!x.n||!x.h?v.KG[s].filter(q=>foe(q)&&!(st.fl[q]&1)):NONE; /* a hit on a defence flag is the plain step's */
    if(!x.n)for(const q of near)out.push(mv(s,q,p,b[q],'N'));
    if(!x.h)for(let i=0;i<near.length;i++){
      if(!bot)out.push(mv(s,near[i],p,b[near[i]],'W'));
      for(let j=i+1;j<near.length;j++){const m=mv(s,near[i],p,b[near[i]],'W',null,near[j]);m.cap1=b[near[j]];out.push(m)}}
    if(!x.d)for(const ray of v.QR[s])for(let k=0;k<ray.length&&k<4;k++){const q=ray[k];
      if(b[q]){if(foe(q)&&!(k===0&&st.fl[q]&1))out.push(mv(s,q,p,b[q],'R'));break}
      if(st.wl[q]||pc>=0&&cheb(v,q,pc)<=1)break} /* walls and enemy crystals stop the light */
    if(capsOnly)return;
    if(!x.c)for(const ray of v.QR[s])if(ray.length>1&&!b[ray[0]]&&!b[ray[1]])out.push(mv(s,ray[1],p,null,'L'));
    if(!x.r){const ek=kingSq(st,them),W=v.W,r0=(s/W)|0,c0=s%W,chk=bot&&attacked(v,b,s,them,st.life);
      for(let r=Math.max(0,r0-3);r<=Math.min(v.H-1,r0+3);r++)for(let c=Math.max(0,c0-3);c<=Math.min(W-1,c0+3);c++){const q=r*W+c;
        if(cheb(v,q,s)>1&&(st.trio||cheb(v,q,ek)>1)&&(!bot||chk||!st.trio&&cheb(v,q,ek)===2||b[q]&&foe(q)&&PTS[typ(b[q])]>=3))out.push(mv(s,q,p,null,'P'))}}
    return;
  }
  if(x.t==='p'){const f=princeFront(v,b,us);for(const to of v.KG[s])if(princeFits(v,f,s,to,w))add(to);if(princeEsc(v,f,s,w))for(const to of v.KN[s])if(princeFits(v,f,s,to,w))add(to);return}
  if(x.t==='v'&&x.l!==2){ /* sealed or spent: a plus or an x, as set; switching rides on the move (sw), not two turns running */
    for(const ray of(x.d?v.BR:v.RR)[s])add(ray[0]);
    if(!x.h){const n0=out.length;for(const ray of(x.d?v.RR:v.BR)[s])add(ray[0]);for(let i=n0;i<out.length;i++)out[i].sw=1}
    if(x.l===3)return}
  else if(x.t==='f'&&x.l===2){for(const ray of v.RR[s])add(ray[0]);return}
  else{const lim=5+(x.t==='f'?x.r:0);for(const ray of v.QR[s])for(let k=0;k<ray.length&&k<lim;k++){const to=ray[k],q=b[to];if(!q){if(!capsOnly)out.push(mv(s,to,p,null,'n'));continue}if(isW(q)!==w)out.push(mv(s,to,p,q,'c'));break}}
  if(capsOnly)return;
  if(x.t==='f'){if(x.n>0)for(const to of v.KG[s])if(b[to]&&isW(b[to])===w&&markable(st,to))out.push(mv(s,to,p,null,'z'))}
  else if(x.n>0&&voidCount(st,us)<voidMax(st,us))for(const q of st.pl[us])if(markable(st,q))out.push(mv(s,q,p,null,'z'));
  if(!x.c&&(x.t==='f'||x.l===2)){const VK=w?'V':'v';for(const k of st.pl[us])if((b[k]===VK?!st.fz[k]:st.vd[k]===3&&!stuck(st,k))&&cheb(v,k,s)>1)for(const to of v.KG[s])if(!b[to]&&(b[k]===VK||mayStand(v,b[k],to)))out.push(mv(k,to,b[k],null,'u'))}
  if(armyReady(st,us))out.push(mv(s,s,p,null,'K'));
}
/* a piece of its own the Card King may trade places with */
const swappable=(st,q)=>{const p=st.board[q];return!!p&&!'kpu{'.includes(typ(p))&&!st.life[q]&&!st.fz[q]&&!st.fu[q]&&st.tired[isW(p)?'w':'b']!==q};
/* a move that would take a Void Knight on its square: the knight turns back into what it was and the taker stays (flag j) */
const MOVING={c:1,r:1,x:1,J:1};
function fixVK(st,out){
  const them=other(st.turn),b=st.board;let any=false;
  for(const x of st.pl[them])if(twoLives(st,x)){any=true;break}
  if(!any)return out;
  const seen=new Set();let k=0;
  for(const m of out){
    if(!m.captured||!MOVING[m.flag]){out[k++]=m;continue}
    const at=m.flag==='J'?m.capSq:m.to;if(!twoLives(st,at)){out[k++]=m;continue}
    const id=m.from*4096+at;if(seen.has(id))continue;seen.add(id);out[k++]=mv(m.from,at,m.piece,b[at],'j');
  }
  out.length=k;return out;
}
/* a move that would take a FATE SEALER in its first life: the taker dies instead (flag d, from: the taker, to: the monarch);
   a king may not take it */
function fixRoyal(st,out){
  const them=other(st.turn);
  if(st.trio){const x=kof(st,them,'v');if(!x||x.l!==2)return out;
    for(let i=0;i<out.length;i++){const m=out[i];if(m.captured&&m.to===x.q)out[i]=mv(m.from,x.q,m.piece,'K','d')}
    return out}
  if(!shell(st.board,them))return out;
  const K=them==='w'?'K':'k',ks=kingSq(st,them),seen=new Set();let k=0;
  for(const m of out){
    if(m.captured!==K&&m.cap1!==K){out[k++]=m;continue}
    if(typ(m.piece)==='k'||seen.has(m.from))continue;
    seen.add(m.from);out[k++]=mv(m.from,ks,m.piece,K,'d');
  }
  out.length=k;return out;
}
/* d a piece takes a monarch that is not royal (it pays instead), z a monarch marks a piece (to) as Void,
   j a hit on a Void Knight (it turns back), u a monarch calls a Void Knight (from) next to it */
const SPEC={'~':1,U:1,C:1,S:1,E:1,a:1,s:1,r:1,t:1,m:1,g:1,i:1,v:1,x:1,o:1,p:1,z:1,d:1,j:1,u:1,f:1,D:1,A:1,B:1,G:1,W:1,P:1,L:1,R:1,N:1,T:1,M:1,H:1,F:1,X:1,Y:1,V:1,O:1,Z:1,l:1,Q:1,K:1};
/* a piece standing right behind its own paladin (one square toward its home side) or right beside it cannot be taken; a king still can be checked,
   and two paladins side by side do not cover each other. shieldOf: the square of the paladin that covers it, its own if it has just awakened, or -1 */
const shieldOf=(v,b,sq)=>{const p=b[sq];if(!p||p==='k'||p==='K')return-1;const w=isW(p);if(b.ms&&b.ms[w?'w':'b'].s===sq+1)return sq;const L=w?'L':'l',f=w?sq-v.W:sq+v.W,on=q=>b[q]===L&&!(b.nu&&b.nu[q]);
  if(f>=0&&f<v.N&&on(f))return f;if(p===L)return-1;const c=sq%v.W;if(c>0&&on(sq-1))return sq-1;if(c<v.W-1&&on(sq+1))return sq+1;
  if(b.ms&&b.ms[w?'w':'b'].lv)for(const q of v.KG[sq])if(b[q]===L&&awkB(b,q))return q;return-1};
const shielded=(v,b,sq)=>shieldOf(v,b,sq)>=0;
/* the squares a move puts one of the mover's pieces on */
function lands(m){const f=m.flag;if(f==='~')return NONE;
  if(f==='a'||f==='s'||f==='t'||f==='i'||f==='p'||f==='z'||f==='d'||f==='j'||f==='f'||f==='D'||f==='A'||f==='B'||f==='G'||f==='W'||f==='P'||f==='R'||f==='N'||f==='T'||f==='F'||f==='S'||f==='E'||f==='C'||f==='Y'||f==='V'||f==='O'||f==='Z'||f==='Q'||f==='K')return NONE;
  if(f==='X')return[m.to,m.from];
  if(f==='m')return m.sum[2]>=0?[m.sum[1],m.sum[3]]:[m.sum[1]];
  if(f==='k')return[m.to,m.to-1];if(f==='q')return[m.to,m.to+1];
  return[m.to];}
/* does this piece jump? a mimic does when what it copies does */
const jumps=(st,m)=>{const t=typ(m.piece);return'nsi'.includes(t==='e'?st.mi[isW(m.piece)?'w':'b']||'p':t)};
/* the squares a move slides over, first to last, its own two left out; a saturn (or a mimic copying one) goes round the board */
function between(st,m,end){
  const v=st.v,W=v.W,t=typ(m.piece);
  if(t==='o'||t==='e'&&st.mi[isW(m.piece)?'w':'b']==='o'){for(const ray of v.OS2[m.from]){const i=ray.indexOf(end);if(i>=0)return ray.slice(0,i)}return NONE}
  const dr=((end/W)|0)-((m.from/W)|0),dc=end%W-m.from%W,d=Math.max(Math.abs(dr),Math.abs(dc));
  if(d<2||dr&&dc&&Math.abs(dr)!==Math.abs(dc))return NONE;
  const out=[],step=Math.sign(dr)*W+Math.sign(dc);for(let q=m.from+step;q!==end;q+=step)out.push(q);
  return out;
}
/* walls: nothing lands on one, nothing slides through one (knights, summoners and the assassin's leap jump) */
function wallCut(st,out){
  const n=st.wln;if(!n||!(n.w+n.b+n.n))return out;
  const wl=st.wl;let k=0;
  for(const m of out){
    let bad=false;for(const q of lands(m))if(wl[q]){bad=true;break}
    if(!bad&&(m.flag==='q'&&wl[m.to-1]||m.flag==='i'&&wl[m.to]))bad=true;
    if(!bad&&'ncbrL'.includes(m.flag)&&!jumps(st,m))bad=between(st,m,m.to).some(q=>wl[q]);
    if(!bad)out[k++]=m;
  }
  out.length=k;return out;
}
/* the other side's crystals: none of our pieces enters or crosses one (jumps cross; shots and stabs from outside are not moves), and those inside do nothing */
function prismCut(st,out){const pc=st.pz[other(st.turn)],v=st.v;return pc<0?out:zoneCut(st,out,q=>cheb(v,q,pc)<=1,false)}
/* and the other side's fire: the same square by square, but it holds nothing that stands in it, and a king does not mind it */
function fireCut(st,out){const L=st.fr[other(st.turn)];return L.length?zoneCut(st,out,q=>L.includes(q),true):out}
function zoneCut(st,out,inZ,fire){
  let k=0;
  for(const m of out){
    const f=m.flag;if(fire&&typ(m.piece)==='k'&&f!=='k'&&f!=='q'&&f!=='U'){out[k++]=m;continue}
    let end=m.to,bad=!fire&&(inZ(m.from)||f==='m'&&(inZ(m.sum[0])||m.sum[2]>=0&&inZ(m.sum[2])))||f==='k'&&inZ(m.to+1)||f==='q'&&inZ(m.to-2);
    if(!bad&&f==='Y'&&!fire&&isW(st.board[m.to])===(st.turn==='w')&&(inZ(m.to)||inZ(m.via)))bad=true; /* ours held inside do not trade places */
    if(!bad)for(const q of lands(m))if(inZ(q)){bad=true;break}
    if(!bad&&(f==='T'||f==='i'&&m.to!==m.from)&&inZ(m.to))bad=true;
    if(!bad&&f==='q'&&inZ(m.to-1))bad=true;
    if(!bad&&(f==='w'||f==='o')){end=m.via;if(f==='w'&&inZ(end))bad=true}
    if(!bad&&'ncbrLwo'.includes(f)&&!jumps(st,m))bad=between(st,m,end).some(inZ);
    if(!bad)out[k++]=m;
  }
  out.length=k;return out;
}
/* a lit barrel of the other side: our pieces next to it get away by one square at most (kings aside; a skill may still carry them off) */
const fused=(st,q)=>{const c=other(st.turn);if(!st.fun[c]||!st.board[q]||typ(st.board[q])==='k')return false;for(const x of st.v.KG[q])if(st.fu[x]&&isW(st.board[x])===(c==='w'))return true;return false};
const STEPS={n:1,b:1,c:1,e:1,J:1,h:1,w:1,o:1};
function fuseCut(st,out){
  if(!st.fun[other(st.turn)])return out;const v=st.v,N=new Map();let k=0;
  for(const m of out){
    if(STEPS[m.flag]&&typ(m.piece)!=='k'&&cheb(v,m.from,m.flag==='o'?m.via:m.to)>1){let f=N.get(m.from);if(f==null)N.set(m.from,f=fused(st,m.from));if(f)continue}
    out[k++]=m;
  }
  out.length=k;return out;
}
/* our anvil is in the sky: none of our own pieces (or walls) may take the square it comes down on */
function skyCut(st,out){
  const K=st.sky[st.turn];if(!K)return out;
  const q=K.sq,w=st.turn==='w';let k=0;
  for(const m of out){const f=m.flag;
    if(f==='H'?m.to===q&&isW(st.board[m.via])===w:(f==='f'||f==='i')&&m.to===q||lands(m).includes(q))continue;
    out[k++]=m}
  out.length=k;return out;
}
/* a hit on a piece under a defence flag fails: the flag is spent, the attacker stays where it was (flag B, to: the victim) */
const BOUNCE={J:1,c:1,e:1,r:1,s:1,t:1,x:1,o:1,R:1};
function flagCut(st,out){
  const them=other(st.turn),fl=st.fl;let any=false;
  for(const q of st.pl[them])if(fl[q]&1){any=true;break}
  if(!any)return out;
  const seen=new Set();let k=0;
  for(const m of out){
    if(!BOUNCE[m.flag]||!m.captured){out[k++]=m;continue}
    const vs=m.flag==='e'||m.flag==='J'?[m.capSq]:m.flag==='t'&&m.capSq>=0?[m.capSq,m.to]:[m.to],q=vs.find(x=>fl[x]&1);
    if(q==null){out[k++]=m;continue}
    const id=m.from*4096+q;if(seen.has(id))continue;seen.add(id);out[k++]=mv(m.from,q,m.piece,st.board[q],'B');
  }
  out.length=k;return out;
}
/* the other side's lightning rod: a piece that can lawfully take it takes nothing else. Kings are free of it */
function taunts(st,out){
  const b=st.board,us=st.turn,P=us==='w'?'ï':'Ï',R=st.pl[other(us)].filter(q=>b[q]===P&&!st.nu[q]);if(!R.length)return null;
  const T=new Set(),tried=new Set(),at=m=>m.flag==='J'?m.caps.some(q=>R.includes(q)):R.includes(m.to)||m.flag==='t'&&R.includes(m.capSq);let nt=st.noT;
  for(const m of out)if(m.captured&&!T.has(m.from)&&typ(m.piece)!=='k'&&at(m)){const id=m.from*4096+m.to;if(tried.has(id))continue;tried.add(id);
    st.noT=1;const u=make(st,m);if(!unsafe(st,us))T.add(m.from);unmake(st,m,u);st.noT=nt}
  return T.size?{T,at}:null;
}
function tauntCut(st,out){
  const x=taunts(st,out);if(!x)return out;
  let k=0;for(const m of out)if(!m.captured||!x.T.has(m.from)||x.at(m))out[k++]=m;
  out.length=k;return out;
}
/* the squares of the pieces of the side to move that are taunted now, for the page */
function taunted(st){if(!st.v.kd||st.trio||st.chain>=0||st.ext>=0)return[];st.noTn=1;const x=taunts(st,gen(st,true,false));st.noTn=0;return x?[...x.T]:[]}
const mv=(from,to,piece,captured,flag,promo,capSq)=>({from,to,piece,captured:captured||null,flag,promo:promo||null,capSq:capSq==null?-1:capSq,o:0});
/* three kings: White moves twice a turn (once in its first turn), two different pieces, one of the two at most a king's power; it may stop after the first (p). No king is royal */
function gen(st,capsOnly,bot){
  if(st.v.horde&&st.turn==='b'&&st.only<0)return capsOnly?[]:[mv(0,0,'þ',null,'~')]; /* the whole horde moves as one */
  if(!st.trio){const L=gen0(st,capsOnly,bot);
    return st.v.kd&&st.ms[st.turn].a===3?L.filter(m=>m.flag==='d'||m.captured!=='k'&&m.captured!=='K'):L} /* the turn of the call (a 3): an army that wakes facing the king gives check, it does not take him before he can answer */
  let out=gen0(st,capsOnly,bot);useK(st,null);const S=st.sb;
  if(S){out=out.filter(m=>m.from!==S.q&&!(POWER[S.f]&&POWER[m.flag]));if(!capsOnly&&st.cmd===-1&&st.ext<0)out.push(mv(S.q,S.q,st.board[S.q]||'K',null,'p'))}
  for(const m of out)if(m.captured==='k'||m.captured==='K')m.pin=(m.pin||0)+TRIO_K;
  return out;
}
function gen0(st,capsOnly,bot){
  const v=st.v,W=v.W,b=st.board,us=st.turn,w=us==='w',out=[];
  if(v.kd&&st.cmd!==-1&&st.ext<0&&st.chain<0){ /* a commander's orders: any piece but the king first; then another, without taking or checking; or stop (p) */
    if(st.trio)useK(st,kof(st,us,'c'));
    const c0=st.cmd,ks=kingSq(st,us),out2=[];st.cmd=-1;const all=gen0(st,capsOnly,bot),nt=st.noT;st.cmd=c0;st.noT=1;
    for(const m of all){
      if(m.from===ks||st.trio&&(typ(m.piece)==='k'||m.flag==='u'))continue;
      if(c0===-2){out2.push(m);continue}
      if(m.from===c0||!(m.flag==='n'||m.flag==='b'))continue;
      if(st.trio){out2.push(m);continue}
      const u=make(st,m),chk=st.turn!==us&&inCheck(st);unmake(st,m,u);if(!chk)out2.push(m);
    }
    st.noT=nt;
    if(!capsOnly)out2.push(mv(ks,ks,b[ks],null,'p'));
    return out2}
  if(v.kd&&st.ext>=0){ /* an attack flag's second move: that piece only, no capture, or stop (p) */
    const s=st.ext,keep=[];st.ext=-1;const all=gen0(st,false,bot);st.ext=s;
    if(!capsOnly)for(const m of all)if(m.from===s&&(m.flag==='n'||m.flag==='b'))keep.push(m);
    keep.push(mv(s,s,b[s],null,'p'));return keep}
  if(v.kd&&st.chain>=0){const c=skyCut(st,flagCut(st,wallCut(st,fixVK(st,fixRoyal(st,fireCut(st,prismCut(st,fuseCut(st,chainMoves(st,st.chain,us,false)))))))));return capsOnly?c.filter(m=>m.captured||m.flag==='p'):c}
  if(capsOnly&&v.kd&&kof(st,us,'n'))return gen0(st,false,true).filter(m=>m.captured||m.promo||m.pin); /* its quiet walks may take */
  const LF=v.kd?st.life:null,PL=v.kd&&(st.ms[w?'b':'w'].s>0||st.pl[w?'b':'w'].some(x=>b[x]===(w?'l':'L'))); /* the other side has a paladin, or a piece that has just awakened */
  for(const s of st.only>=0?[st.only]:st.pl[us]){
    const p=b[s];
    const t=typ(p),n0=out.length;if(st.trio&&w)useK(st,t==='k'?slotAt(st,s):null);
    if(t==='y'&&v.kd&&st.tired[us]===s)continue; /* worn out after a rampage: sits this turn out */
    if(t==='{')continue; /* a castle wall (siege) never moves */
    if(v.kd&&st.fz[s])continue; /* frozen */
    const A=v.kd&&st.ms[us].lv>0&&awkB(b,s); /* Awakened */
    if(t==='p'){
      const dir=w?-W:W,shore=v.isle?v.isle.shore:0,promoRow=w?shore:v.H-1-shore,one=s+dir; /* on the island: the last dry row */
      if(((s/W)|0)===promoRow)continue; /* a Void Knight turned back into a pawn on the far rank stays there */
      const vm=v.kd&&(st.vd[s]===1||st.vd[s]===3)&&st.ms[us].lv>0,vp=v.kd&&st.vd[s]===1&&!vm,PQ=v.kd&&(vm||st.kx[us].t==='v')?(capsOnly?'r':'rbn'):(capsOnly?'q':'qrbn'); /* a Void pawn becomes a Void Knight instead of promoting (with Mastery it promotes, and awakens); a Void Monarch's side never gets a queen */
      const push=(to,cap,flag)=>{if(((to/W)|0)===promoRow){if(vp)out.push(mv(s,to,p,cap,flag,w?'V':'v'));else for(const q of PQ)out.push(mv(s,to,p,cap,flag,w?q.toUpperCase():q))}else out.push(mv(s,to,p,cap,flag))};
      if(b[one]==null&&(!capsOnly||((one/W)|0)===promoRow)){
        push(one,null,'n');
        if(!capsOnly&&((s/W)|0)===(w?v.H-2:1))for(let k=2;k<=v.pawnMax;k++){const to=s+dir*k;if(b[to]!=null)break;out.push(mv(s,to,p,null,'b'))}
      }
      for(const to of v.PA[us][s]){
        const q=b[to];
        if(q){if(isW(q)!==w)push(to,q,'c')}
        else if(st.ep.length&&st.ep.includes(to))out.push(mv(s,to,p,w?'p':'P','e',null,st.epPawn));
        else if(A&&(!capsOnly||((to/W)|0)===promoRow))push(to,null,'n');
      }
      if(A&&b[one]&&isW(b[one])!==w)push(one,b[one],'c');
    }else if(t==='k'&&v.kd&&!'kon'.includes(st.kx[us].t)){ /* Foresight (o) steps as a king; its skill lives in the app */
      kingMoves(st,s,p,capsOnly,out,bot);if('mce'.includes(st.kx[us].t)&&v.castling&&!capsOnly)castles(st,s,p,out);
    }else if(t==='n'||t==='k'){
      for(const to of(t==='n'?v.KN:v.KG)[s]){const q=b[to];if(!q){if(!capsOnly)out.push(mv(s,to,p,null,'n'))}else if(isW(q)!==w)out.push(mv(s,to,p,q,'c'))}
      if(t==='k'&&v.castling&&!capsOnly)castles(st,s,p,out);
      if(A)for(const to of v.KG[s])stepTo(b,s,to,p,w,capsOnly,out);
    }else if(v.kd&&'aczsuwylivtmjgdefohxçøöëæïüþ'.includes(t)){
      genK(st,s,p,t,capsOnly,out,bot);
    }else{
      for(const ray of(t==='r'?v.RR:t==='b'?v.BR:v.QR)[s])for(const to of ray){const q=b[to];if(!q){if(!capsOnly)out.push(mv(s,to,p,null,'n'))}else{if(isW(q)!==w)out.push(mv(s,to,p,q,'c'));break}}
      if(A&&t!=='q')for(const ray of(t==='r'?v.BR:v.RR)[s])stepTo(b,s,ray[0],p,w,capsOnly,out);
    }
    if(LF&&LF[s]===FOREVER){ /* raised for good: no captures of pieces worth more than itself */
      const own=PTS[t];let k=n0;
      for(let j=n0;j<out.length;j++){const m=out[j];if(!m.captured||PTS[typ(m.captured)]<=own)out[k++]=m}
      out.length=k;
    }
    if(PL){let k=n0;for(let j=n0;j<out.length;j++){const m=out[j];if(!m.captured||m.flag==='J'||!shielded(v,b,m.flag==='e'?m.capSq:m.to))out[k++]=m}out.length=k}
  }
  if(v.kd){
    const H=st.hid[us];
    if(H){
      /* our own pieces may not land on the square where our assassin hides */
      let k=0;for(let j=0;j<out.length;j++){const m=out[j];if(!lands(m).includes(H.sq))out[k++]=m}out.length=k;
      const P=w?'I':'i';
      for(const to of v.KG[H.sq]){const q=b[to];if(!q){if(!capsOnly)out.push(mv(H.sq,to,P,null,'v'))}else if(isW(q)!==w&&(typ(q)!=='k'||shell(b,other(us)))&&!shielded(v,b,to))out.push(mv(H.sq,to,P,q,'x'))}
    }
    if(v.siege&&!w){let k=0;for(const m of out)if(m.captured||typ(m.piece)==='k'||!v.siege.T.includes(m.to))out[k++]=m;out.length=k} /* defenders step on the throne only to take an intruder; their king may stand there */
    fuseCut(st,out);prismCut(st,out);fireCut(st,out);fixRoyal(st,out);fixVK(st,out);flagCut(st,out);wallCut(st,out);skyCut(st,out);if(!st.noTn)tauntCut(st,out);if(kof(st,us,'n'))pinTag(st,out);
  }
  return out;
}
/* Rampage: a barbarian that has just taken an unguarded piece moves again, and further each time (rage 1: up to 2
   squares, rage 2 or more: up to 3), in any of 8 straight lines, never over a piece. It takes the first enemy in the
   line (the streak goes on if that one was unguarded too), steps to an empty square, or stops where it is (flag p);
   either ends the streak. A line that reaches the enemy king kills the enemy piece nearest that king instead
   (flag o: to = the victim, via = the king) and ends the streak.
   safe: only moves that keep our king out of check (checked without making them) */
function chainMoves(st,s,us,safe){
  const v=st.v,b=st.board,w=us==='w',p=b[s],out=[],own=st.life[s]===FOREVER?PTS.y:99,K=w?'k':'K',ks=kingSq(st,us),them=other(us);
  const reach=Math.min(3,st.rage+1),H=st.hid[us],sky=st.sky[us]?st.sky[us].sq:-1;
  out.push(mv(s,s,p,null,'p'));
  for(const ray of v.QR[s]){
    for(let k=0;k<ray.length&&k<reach;k++){
      const to=ray[k],q=b[to];
      if(!q){
        if(H&&H.sq===to||to===sky)continue; /* our own vanished assassin, or the mark of our anvil: passed, never landed on */
        if(safe&&!shell(b,us)){b[s]=null;b[to]=p;const bad=attacked(v,b,ks,them,st.life);b[s]=p;b[to]=null;if(bad)continue}
        out.push(mv(s,to,p,null,'n'));continue;
      }
      if(isW(q)===w)break;
      if(q===K&&shell(b,them)){out.push(mv(s,to,p,q,'c'));break}
      if(q===K){
        let best=-1,bd=99;
        for(const x of st.pl[them]){const y=b[x];if(y===K||shielded(v,b,x)||PTS[typ(y)]>own)continue;const d=cheb(v,x,to);if(d<bd||(d===bd&&x<best)){bd=d;best=x}}
        if(best>=0){const m=mv(s,best,p,b[best],'o');m.via=to;out.push(m)}
        break;
      }
      if(shielded(v,b,to)||PTS[typ(q)]>own||to===sky)break;
      if(safe&&!shell(b,us)){b[s]=null;b[to]=p;const bad=attacked(v,b,ks,them,st.life);b[s]=p;b[to]=q;if(bad)break}
      out.push(mv(s,to,p,q,'c'));break;
    }
  }
  return out;
}
/* one step onto a square: free, or an enemy's */
function stepTo(b,s,to,p,w,capsOnly,out){const q=b[to];if(!q){if(!capsOnly)out.push(mv(s,to,p,null,'n'))}else if(isW(q)!==w)out.push(mv(s,to,p,q,'c'))}
function genK(st,s,p,t,capsOnly,out,bot){
  const v=st.v,W=v.W,b=st.board,us=st.turn,w=us==='w',row=(s/W)|0,sh=shoreOf(v),far=w?sh:v.H-1-sh;
  const vk=shell(b,other(us)),nu=st.nu[s],A=st.ms[us].lv>0&&awkB(b,s),foe=x=>{const q=b[x];return q&&isW(q)!==w&&(typ(q)!=='k'||vk)&&!shielded(v,b,x)}; /* nu: its powers are gone */
  if(t==='þ'){for(const to of v.KG[s]){const q=b[to];if(!q){if(!capsOnly)out.push(mv(s,to,p,null,'n'))}else if(foe(to))out.push(mv(s,to,p,q,'c'))}}
  else if(t==='u'){ /* a raised pawn: one step, diagonal captures, no double step, no promotion */
    const one=s+(w?-W:W);
    if(!capsOnly&&row!==far&&((one/W)|0)!==far&&b[one]==null)out.push(mv(s,one,p,null,'n'));
    for(const to of v.PA[us][s]){const q=b[to];if(q&&isW(q)!==w)out.push(mv(s,to,p,q,'c'))}
  }else if(t==='a'){
    if(!capsOnly){
      if(row!==far){const one=s+(w?-W:W);if(b[one]==null)out.push(mv(s,one,p,null,'n'))}
      else{ /* at the far edge the next step takes it home: same file, else the nearest free square there */
        const home=w?v.H-1-sh:sh,f0=s%W;let to=-1;
        for(let d=0;d<W&&to<0;d++)for(const x of[f0-d,f0+d])if(x>=0&&x<W&&b[home*W+x]==null&&!(st.wl[home*W+x]&WET)){to=home*W+x;break}
        if(to>=0)out.push(mv(s,to,p,null,'h'));
      }
    }
    if(nu)return;
    const ps=partnerOf(st,us,s),shot=st.shot[us];
    if(ps>=0)for(const to of v.KG[ps]){if(foe(to)&&(A||!shot[to]))out.push(mv(s,to,p,b[to],'s'))}
    if(!capsOnly)for(const x of st.pl[us]){
      if(x===s||x===ps||typ(b[x])==='a')continue;
      if(bot){let ok=false;for(const y of v.KG[x])if(foe(y)&&(A||!shot[y])){ok=true;break}if(!ok)continue}
      out.push(mv(s,x,p,null,'a'));
    }
  }else if(t==='c'){
    for(const ray of v.CM[us][s])for(const to of ray){
      const q=b[to];
      if(!q){
        if(capsOnly)continue;
        if(!nu&&((to/W)|0)===far&&st.death>=0&&st.death!==s&&b[st.death]==null){const m=mv(s,st.death,p,null,'w');m.via=to;out.push(m)}
        else out.push(mv(s,to,p,null,'n'));
        continue;
      }
      if(foe(to))out.push(mv(s,to,p,q,nu?'c':'r'));
      break;
    }
    if(!capsOnly&&!nu)for(const x of(A?v.BOX3:v.BOX2)[s])if(st.grave[x]&&b[x]==null)out.push(mv(s,x,p,null,'g'));
  }else if(t==='z'){
    for(const ray of v.ZM[us][s])for(const to of ray){const q=b[to];if(!q){if(!capsOnly)out.push(mv(s,to,p,null,'n'));continue}if(isW(q)!==w)out.push(mv(s,to,p,q,'c'));break}
    if(!nu)for(const ray of v.D2[s]){
      const n1=b[ray[0]];if(A&&!n1&&ray.length>1&&foe(ray[1])&&!barred(st,us,ray[0])&&!barred(st,us,ray[1]))out.push(mv(s,ray[1],p,b[ray[1]],'t')); /* two squares away */
      if(!foe(ray[0]))continue;
      const n2=ray.length>1?b[ray[1]]:null;
      if(ray.length>1&&foe(ray[1])){const m=mv(s,ray[1],p,n2,'t',null,ray[0]);m.cap1=n1;out.push(m)}
      else out.push(mv(s,ray[0],p,n1,'t'));
    }
  }else if(t==='s'){
    /* it captures only pieces worth under 4 points, so it never checks a king */
    for(const to of v.RING[s]){const q=b[to];if(!q){if(!capsOnly)out.push(mv(s,to,p,null,'n'))}else if(isW(q)!==w&&(A||PTS[typ(q)]<4))out.push(mv(s,to,p,q,'c'))}
    if(!capsOnly&&!nu)summons(st,s,p,out,bot);
  }else if(t==='w'){ /* warrior: ahead 1 or 2, back 1; takes one square ahead, straight or diagonal; never promotes */
    const dir=w?-W:W;
    if(row!==far){
      const one=s+dir,q=b[one];
      if(!q){if(!capsOnly){out.push(mv(s,one,p,null,'n'));if(((one/W)|0)!==far&&b[one+dir]==null)out.push(mv(s,one+dir,p,null,'n'))}}
      else if(isW(q)!==w)out.push(mv(s,one,p,q,'c'));
      for(const to of v.PA[us][s]){const q=b[to];if(q&&isW(q)!==w)out.push(mv(s,to,p,q,'c'))}
    }
    if(!capsOnly&&row!==(w?v.H-1:0)&&b[s-dir]==null)out.push(mv(s,s-dir,p,null,'n'));
    if(A)for(const ray of v.RR[s])if(((ray[0]/W)|0)===row)stepTo(b,s,ray[0],p,w,capsOnly,out);
  }else if(t==='y'){ /* barbarian: one square any way, like a king; a kill starts a rampage (chainMoves) */
    for(const to of v.KG[s]){const q=b[to];if(!q){if(!capsOnly)out.push(mv(s,to,p,null,'n'))}else if(isW(q)!==w)out.push(mv(s,to,p,q,'c'))}
  }else if(t==='l'){ /* paladin: straight lines up to 2 */
    for(const ray of v.R2[s])for(const to of ray){const q=b[to];if(!q){if(!capsOnly)out.push(mv(s,to,p,null,'n'));continue}if(isW(q)!==w)out.push(mv(s,to,p,q,'c'));break}
  }else if(t==='v'){ /* Void Knight: a step any way, or two straight */
    const add=to=>{const q=b[to];if(!q){if(!capsOnly)out.push(mv(s,to,p,null,'n'))}else if(isW(q)!==w)out.push(mv(s,to,p,q,'c'))};
    for(const to of v.KG[s])add(to);
    for(const ray of v.R2[s])if(ray.length>1&&!b[ray[0]])add(ray[1]);
  }else if(t==='t'){ /* trapper: a plus of one square; or a trap on a free square next to it, two a side */
    for(const ray of v.RR[s]){const to=ray[0],q=b[to];if(!q){if(!capsOnly)out.push(mv(s,to,p,null,'n'))}else if(isW(q)!==w)out.push(mv(s,to,p,q,'c'))}
    if(!capsOnly&&!nu&&st.tr[us].length<(A?3:2)){
      let spots=v.KG[s].filter(q=>!b[q]&&!st.wl[q]&&!st.tr[us].includes(q));
      if(bot){const f=q=>w?s-q:q-s;spots=spots.filter(q=>f(q)>-2&&attacked(v,b,q,other(us),st.life)).sort((x,y)=>f(y)-f(x)).slice(0,3)} /* the bot traps squares the other side can step on */
      for(const q of spots)out.push(mv(s,q,p,null,'T'));
    }
  }else if(t==='f'){ /* anvil: a king's step; or into the sky, to come down on a marked square (not a raised one, one at a time) */
    for(const to of v.KG[s]){const q=b[to];if(!q){if(!capsOnly)out.push(mv(s,to,p,null,'n'))}else if(isW(q)!==w)out.push(mv(s,to,p,q,'c'))}
    if(!capsOnly&&!nu&&!st.sky[us]&&!st.life[s]){const H=st.hid[us],ek=kingSq(st,other(us));
      for(const to of v.FS[s]){const q=b[to];
        if(st.wl[to]||H&&H.sq===to||q&&(isW(q)===w||typ(q)==='k'))continue;
        if(bot&&!(q?PTS[typ(q)]>=3:cheb(v,to,ek)===1))continue; /* the bot marks a piece worth it, or a square beside the king */
        out.push(mv(s,to,p,null,'S'))}}
  }else if(t==='o'){ /* saturn: its rays go off one side of the board and come in at the other */
    for(const ray of(A?v.OS2:v.OS)[s])for(const to of ray){if(nu&&!flat(v,s,to))break;const q=b[to];if(!q){if(!capsOnly)out.push(mv(s,to,p,null,'n'));continue}if(isW(q)!==w)out.push(mv(s,to,p,q,'c'));break}
  }else if(t==='x'){ /* fire wheel: straight lines up to 3; what it leaves burning is in makeK0 */
    for(const ray of v.RR[s])for(let k=0;k<3&&k<ray.length;k++){const to=ray[k],q=b[to];if(!q){if(!capsOnly)out.push(mv(s,to,p,null,'n'));continue}if(isW(q)!==w)out.push(mv(s,to,p,q,'c'));break}
  }else if(t==='h'){ /* cannon: straight up to 3 without taking; takes over exactly one piece of its own, up to 7 away */
    for(const ray of v.RR[s]){
      const n=Math.min(7,ray.length);let k=0;for(;k<n&&!b[ray[k]];k++)if(k<3&&!capsOnly)out.push(mv(s,ray[k],p,null,'n'));
      if(nu||k>=n||isW(b[ray[k]])!==w)continue;
      k++;while(k<n&&!b[ray[k]])k++;if(k<n&&isW(b[ray[k]])!==w){out.push(mv(s,ray[k],p,b[ray[k]],'c'));if(A&&foe(ray[k])&&!barred(st,us,ray[k])&&!ray.slice(0,k).some(q=>barred(st,us,q)))out.push(mv(s,ray[k],p,b[ray[k]],'t'))} /* Awakened: or it stays where it is */
    }
  }else if(t==='ç'){ /* soul chain: a king's step; or binds an enemy within 3 */
    for(const to of v.KG[s]){const q=b[to];if(!q){if(!capsOnly)out.push(mv(s,to,p,null,'n'))}else if(isW(q)!==w)out.push(mv(s,to,p,q,'c'))}
    if(!capsOnly&&!nu){
      let L=st.pl[other(us)].filter(x=>cheb(v,s,x)<=3&&held(v,b,s,x)&&!shielded(v,b,x)&&!idsOf(st.dat[s]).includes(st.id[x]));
      if(bot)L=L.filter(x=>PTS[typ(b[x])]>=3).sort((x,y)=>PV[typ(b[y])]-PV[typ(b[x])]).slice(0,3);
      for(const x of L)out.push(mv(s,x,p,null,'C'));
    }
  }else if(t==='ø'||t==='ö'){ /* draughtsman: a step or (flying) any distance along a diagonal; takes by jumping */
    const fly=t==='ö';
    if(!capsOnly)for(const ray of v.BR[s])for(const to of ray){if(b[to])break;out.push(mv(s,to,p,null,'n'));if(!fly)break}
    if(!capsOnly)for(const ray of v.BR[s]){let i=0;if(fly)while(i<ray.length&&!b[ray[i]])i++;const q=b[ray[i]],to=ray[i+1];if(q&&isW(q)===w&&to!=null&&!b[to])out.push(mv(s,to,p,null,'n'))} /* over one of its own, onto the free square behind: nothing is taken */
    jumpsOf(st,s,p,fly,out);
  }else if(t==='m'){ /* slime: a king's step */
    for(const to of v.KG[s]){const q=b[to];if(!q){if(!capsOnly)out.push(mv(s,to,p,null,'n'))}else if(isW(q)!==w)out.push(mv(s,to,p,q,'c'))}
  }else if(t==='j'){ /* small slime: a step ahead or sideways, onto its twin to merge; takes diagonally ahead */
    for(const to of v.PA[us][s]){const q=b[to];if(q&&isW(q)!==w)out.push(mv(s,to,p,q,'c'))}
    if(!capsOnly)for(const ray of v.RR[s]){const to=ray[0];if(to===s+(w?W:-W))continue;const q=b[to];
      if(!q)out.push(mv(s,to,p,null,'n'));else if(q===p&&!st.fz[to]&&!nu&&!st.nu[to])out.push(mv(s,to,p,null,'M'))}
  }else if(t==='e'){ /* mimic: as the piece it copies */
    const f=!nu&&st.mi[us]||'p',E=v.EM[f],lite=f==='s';
    for(const ray of E.c[us][s])for(const to of ray){const q=b[to];if(!q)continue;if(isW(q)!==w&&!(lite&&PTS[typ(q)]>=4))out.push(mv(s,to,p,q,'c'));break}
    if(!capsOnly)for(const ray of E.q[us][s])for(const to of ray){if(b[to])break;out.push(mv(s,to,p,null,'n'))}
  }else if(t==='g'){ /* magnet: a king's step without taking; or drags the first piece in a line within 4, a square or two in or out */
    if(capsOnly)return;
    for(const to of v.KG[s])if(!b[to])out.push(mv(s,to,p,null,'n'));
    if(nu)return;
    const pc=st.pz[other(us)],fr=st.fr[other(us)],stop=q=>st.wl[q]||pc>=0&&cheb(v,q,pc)<=1||fr.includes(q); /* walls, enemy crystals and enemy fire stop the pull */
    if(!(pc>=0&&cheb(v,s,pc)<=1))for(const ray of v.QR[s]){
      let i=0;while(i<ray.length&&i<4&&!b[ray[i]]&&!stop(ray[i]))i++;
      if(i>=ray.length||i>=4||stop(ray[i]))continue;
      const x=ray[i],q=b[x];if(typ(q)==='k'||q==='{'||bot&&isW(q)===w&&PTS[typ(q)]<3)continue;
      const drag=to=>{if(spotOK(v,q,to)){const m=mv(s,to,p,null,'H');m.via=x;out.push(m)}};
      for(let k=i-1;k>=0&&k>=i-2;k--)drag(ray[k]);
      for(let k=i+1;k<ray.length&&k<=i+2&&!b[ray[k]]&&!stop(ray[k]);k++)drag(ray[k]);
    }
  }else if(t==='d'){ /* powder barrel: a step ahead or sideways without taking, until its fuse is lit */
    if(capsOnly||st.fu[s])return;
    for(const ray of v.EM.d.q[us][s])if(!b[ray[0]])out.push(mv(s,ray[0],p,null,'n'));
    if(!nu&&(!bot||v.KG[s].some(q=>b[q]&&isW(b[q])!==w&&typ(b[q])!=='k')))out.push(mv(s,s,p,null,'F'));
  }else if(t==='i'){ /* assassin: diagonal leap of 2 or a straight step; vanishes once, again after each kill */
    for(const to of v.AS[s]){const q=b[to];if(!q){if(!capsOnly)out.push(mv(s,to,p,null,'n'))}else if(isW(q)!==w)out.push(mv(s,to,p,q,'c'))}
    if(!capsOnly&&!nu&&!st.stl[us]){out.push(mv(s,s,p,null,'i'));for(const to of v.KG[s])if(b[to]==null)out.push(mv(s,to,p,null,'i'))} /* vanish where it stands, or vanish and slip one square away */
  }else if(t==='ë'){ /* equinox: up to 2 any way; its powers */
    for(const ray of v.D2[s])for(const to of ray){const q=b[to];if(!q){if(!capsOnly)out.push(mv(s,to,p,null,'n'));continue}if(isW(q)!==w)out.push(mv(s,to,p,q,'c'));break}
    if(!capsOnly&&!nu)eqSkills(st,s,p,out,bot);
  }else if(t==='ï'){ /* lightning rod: a king's step without taking */
    if(!capsOnly)for(const to of v.KG[s])if(!b[to])out.push(mv(s,to,p,null,'n'));
  }else if(t==='æ'||t==='ü'){ /* trebuchet, turnstile: a king's step, and a power of their own */
    for(const to of v.KG[s]){const q=b[to];if(!q){if(!capsOnly)out.push(mv(s,to,p,null,'n'))}else if(isW(q)!==w)out.push(mv(s,to,p,q,'c'))}
    if(t==='ü'&&!capsOnly)for(const r of v.R2[s])if(r.length>1&&!b[r[0]]&&!b[r[1]])out.push(mv(s,r[1],p,null,'n')); /* the turnstile may slide two squares straight, taking nothing */
    if(nu)return;
    if(t==='æ')throwsOf(st,s,p,capsOnly,out);else if(!capsOnly)turnsOf(st,s,p,out);
  }
}
/* walls, the other side's crystals and its fire: what stops a shot or a pull of side c */
function barred(st,c,q){const o=other(c),pc=st.pz[o];return!!st.wl[q]||pc>=0&&cheb(st.v,q,pc)<=1||st.fr[o].includes(q)}
/* the ids a unit's data holds: an archer's partner, what a soul chain binds (an Awakened one holds two) */
const idsOf=d=>d?d<1024?[d]:[d&1023,d>>10]:NONE;
/* ---------- Trebuchet and turnstile ---------- */
const CD0={h:0,t:0};
function setCd(st,c,h,t){const o=st.cd[c],x=h||t?{h,t}:CD0;if(o!==CD0)tg(st,CDK(c,o));st.cd[c]=x;if(x!==CD0)tg(st,CDK(c,x))}
/* a piece that nothing can shift: held, a lit barrel, a worn-out barbarian, a castle wall */
const stuck=(st,q)=>{const p=st.board[q];return!!st.fz[q]||!!st.fu[q]||p==='{'||st.tired[isW(p)?'w':'b']===q};
const reachOf=p=>{const n=PTS[typ(p)];return n<=1?4:n<=3?3:n<=5?2:0};
/* on the straight line from a over s (next to it), the square k steps past s; -1 off the board */
function past(v,a,s,k){const W=v.W,dx=s%W-a%W,dy=((s/W)|0)-((a/W)|0),x=s%W+dx*k,y=((s/W)|0)+dy*k;return x<0||x>=W||y<0||y>=v.H?-1:y*W+x}
function throwsOf(st,s,p,capsOnly,out){
  const v=st.v,b=st.board,us=st.turn,them=other(us),w=us==='w',pc=st.pz[them];if(st.cd[us].h)return;
  for(const a of v.KG[s]){
    const A=b[a];if(!A||isW(A)!==w||typ(A)==='k'||stuck(st,a)||pc>=0&&cheb(v,a,pc)<=1)continue;
    const k=reachOf(A),to=k?past(v,a,s,k):-1;if(to<0)continue;
    const q=b[to],n=PTS[typ(A)];
    if(!q){if(capsOnly||n<=1||!mayStand(v,A,to))continue}
    else if(isW(q)===w||typ(q)==='k'||PTS[typ(q)]>n+2)continue;
    const m=mv(s,to,p,q,'l');m.via=a;if(q)m.pin=-PV[typ(A)];out.push(m);
  }
}
/* the eight squares round s, clockwise from the upper left; null at the board's edge */
const RINGD=[[-1,-1],[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0]],TURNS=[1,-1,2,-2];
function ringOf(v,s){const W=v.W,x=s%W,y=(s/W)|0;return x<1||y<1||x>W-2||y>v.H-2?null:RINGD.map(([f,r])=>(y+r)*W+x+f)}
/* the ring of the turnstile on s, or why it jams: {R, bad: the squares to blame} */
function ringState(st,s){
  const v=st.v,b=st.board,c=isW(b[s])?'w':'b',them=other(c),R=ringOf(v,s);if(!R)return{R:null,bad:[]};
  const pc=st.pz[them],fr=st.fr[them],K=them==='w'?'K':'k';
  return{R,bad:R.filter(q=>st.wl[q]||pc>=0&&cheb(v,q,pc)<=1||fr.includes(q)||b[q]&&(b[q]===K||stuck(st,q)))};
}
/* may the ring be turned by d? */
function turnFits(st,R,d,c){
  const v=st.v,b=st.board,H=st.hid[c],K=st.sky[c];
  for(let i=0;i<8;i++){const p=b[R[i]];if(!p)continue;const to=R[(i+d+8)%8];
    if(!mayStand(v,p,to)||H&&H.sq===to||K&&K.sq===to&&isW(p)===(c==='w'))return false}
  return true;
}
function turnsOf(st,s,p,out){
  const us=st.turn,cd=st.cd[us].t;if(cd&&!(cd===3&&awk(st,s)))return;const{R,bad}=ringState(st,s);if(!R||bad.length||!R.some(q=>st.board[q]))return;
  TURNS.forEach((d,i)=>{if(turnFits(st,R,d,us)){const m=mv(s,s,p,null,'Q');m.turn=d;m.slot=i;out.push(m)}});
}
/* all that stands on the ring, with all it carries, goes d squares along it; turned back by -d */
function ringTurn(st,R,d){
  const b=st.board,F=[[st.dat,DK],[st.fl,FLK],[st.tk,TMK],[st.vd,VDKv],[st.og,OGK],[st.life,LK],[st.nu,NUK],[st.fz,FZK],[st.fu,FUK]];
  const all=()=>{for(const q of R){if(b[q])tp(st,b[q],q);for(const[A,k]of F)if(A[q])tg(st,k(q,A[q]))}};
  all();
  for(const A of[b,st.id,st.pos,...F.map(x=>x[0])]){const o=R.map(q=>A[q]);for(let i=0;i<8;i++)A[R[(i+d+8)%8]]=o[i]}
  for(const q of R)if(b[q]){st.pl[isW(b[q])?'w':'b'][st.pos[q]]=q;if(b[q]==='K')st.kw=q;else if(b[q]==='k')st.kb=q}
  all();
}
/* ---------- Equinox ---------- p g n: uses left of Y V O; a: it has taken a piece since it woke; u: 1 attacked now, 2 it lived through that; z: The Zero is spent */
const QX0={p:2,g:1,n:2,a:0,u:0,z:0},qxStr=x=>''+x.p+x.g+x.n+x.a+x.u+x.z;
const awake=x=>!!x&&x.p<2&&!x.g&&x.n<2;
function setQx(st,c,x){const o=st.qx[c];if(o)tg(st,QXK(c,o));st.qx[c]=x;if(x)tg(st,QXK(c,x))}
const eqAt=(st,c)=>{const P=c==='w'?'Ë':'ë';for(const s of st.pl[c])if(st.board[s]===P)return s;return-1};
/* may this piece stand there after a trade? no pawn on a first or last rank, no plain draughtsman on its last */
const mayStand=(v,p,q)=>spotOK(v,p,q)&&!(typ(p)==='ø'&&((q/v.W)|0)===(isW(p)?shoreOf(v):v.H-1-shoreOf(v)));
const tradeOK=(st,a,q)=>{const b=st.board,x=b[a],y=b[q];return a!==q&&!!x&&!!y&&x!==y&&isW(x)===isW(y)&&!'k{'.includes(typ(x))&&!'k{'.includes(typ(y))&&mayStand(st.v,x,q)&&mayStand(st.v,y,a)};
const nullable=(st,q)=>{const p=st.board[q];return!!p&&!'kvë{'.includes(typ(p))&&!st.nu[q]&&st.vd[q]!==3}; /* a Void Knight or an Awakened piece cannot be nulled */
/* what a piece loses with its powers, for the bot */
const NULLV={a:210,c:150,z:80,s:240,y:80,l:110,i:110,t:110,m:150,g:190,d:140,e:230,f:80,o:60,h:230,x:60,ç:90,ø:60,ö:60,ë:120,æ:120,ï:150,ü:120};
/* the first squares of a beam: straight ahead, and the lane beside it */
function beamsFrom(v,s){
  const W=v.W,H=v.H,f=s%W,r=(s/W)|0,on=(x,y)=>x>=0&&x<W&&y>=0&&y<H,out=[];
  for(const[dx,dy]of[[0,-1],[0,1],[-1,0],[1,0]]){const x=f+dx,y=r+dy;if(!on(x,y))continue;for(const k of[-1,1]){const X=x+dy*k,Y=y+dx*k;if(on(X,Y))out.push([y*W+x,Y*W+X])}}
  return out;
}
/* all it goes through, nearest first */
function beam(v,m){
  const W=v.W,dx=m.to%W-m.from%W,dy=((m.to/W)|0)-((m.from/W)|0),out=[];
  for(let x=m.to%W,y=(m.to/W)|0,X=m.via%W,Y=(m.via/W)|0;x>=0&&x<W&&y>=0&&y<v.H;x+=dx,y+=dy,X+=dx,Y+=dy)out.push(y*W+x,Y*W+X);
  return out;
}
const alone=(st,s)=>{const w=isW(st.board[s]);for(const q of st.v.KG[s])if(st.board[q]&&isW(st.board[q])===w)return false;return true};
const zeroReady=(st,c,s)=>{const x=st.qx[c];return awake(x)&&!x.z&&!!x.a&&x.u===2&&alone(st,s)};
function eqSkills(st,s,p,out,bot){
  const v=st.v,b=st.board,us=st.turn,them=other(us),x=st.qx[us],ply=st.ply||0;if(!x||bot&&ply>2)return;
  const Y=(a,q)=>{const m=mv(s,Math.min(a,q),p,null,'Y');m.via=Math.max(a,q);out.push(m)};
  if(x.p){
    if(!bot){for(const c of[us,them]){const L=st.pl[c];for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)if(tradeOK(st,L[i],L[j]))Y(L[i],L[j])}}
    else{ /* the bot puts a big enemy piece where we can take it, or takes a big one of ours out of danger */
      const by=(L,f)=>L.filter(f).sort((g,h)=>PV[typ(b[h])]-PV[typ(b[g])]),big=q=>PV[typ(b[q])]>=300&&typ(b[q])!=='k';
      const lo=st.pl[them].filter(q=>PV[typ(b[q])]<300&&typ(b[q])!=='k'&&attacked(v,b,q,us,st.life));
      if(lo.length)for(const e of by(st.pl[them],big).slice(0,3)){let n=0;for(const q of lo)if(tradeOK(st,e,q)){Y(e,q);if(++n===2)break}}
      const hurt=by(st.pl[us],q=>big(q)&&q!==s&&attacked(v,b,q,them,st.life)).slice(0,2);
      for(const e of hurt){let n=0;for(const q of st.pl[us])if(PV[typ(b[q])]<200&&tradeOK(st,e,q)&&!attacked(v,b,q,them,st.life)){Y(e,q);if(++n===2)break}}
    }
  }
  if(x.n){
    let L=st.pl[them].filter(q=>nullable(st,q));
    if(bot){const k=L.filter(q=>NULLV[typ(b[q])]).sort((g,h)=>NULLV[typ(b[h])]-NULLV[typ(b[g])]).slice(0,2);L=k.length||x.n<2?k:L.slice(0,1)} /* with nothing to take away, one use still counts towards waking */
    for(const q of L)out.push(mv(s,q,p,null,'O'));
  }
  if(x.g&&!(bot&&ply))out.push(mv(s,s,p,null,'V')); /* its perm is worked out in legalMoves */
  if(zeroReady(st,us,s))for(const[to,via]of beamsFrom(v,s)){
    const m=mv(s,to,p,null,'Z');m.via=via;let g=0;for(const q of beam(v,m)){const y=b[q];if(y&&typ(y)!=='k')g+=isW(y)===isW(p)?-PV[typ(y)]:PV[typ(y)]}
    if(g>0)m.pin=g;else if(bot)continue;out.push(m)}
}
/* any move at all for the side to move? (a reversal is not asked) */
function hasMove(st){
  const us=st.turn;
  for(const m of gen(st,false,false)){if(m.flag==='V')continue;const u=make(st,m),bad=unsafe(st,us);unmake(st,m,u);if(!bad)return true}
  return!!waits(st);
}
/* Great Reversal: the pairs of squares to trade one after another, or null when no shuffle is lawful. It follows from the position alone (and salt, for the bot's guesses) */
function reversal(st,s,salt){
  const v=st.v,b=st.board,us=st.turn,them=other(us),ks=kingSq(st,us),L=st.pl[them].filter(q=>b[q]!=='{').sort((x,y)=>x-y),n=L.length;if(n<2)return null;
  let a=2166136261;for(const ch of placement(st)+us+st.full+'/'+(st.qx[us]?qxStr(st.qx[us]):'')+'/'+(salt||0))a=Math.imul(a^ch.codePointAt(0),16777619);
  const rnd=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const fits=(p,q)=>(mayStand(v,p,q)||b[q]===p)&&!(typ(p)==='k'&&!st.trio&&cheb(v,q,ks)<2),tight=q=>typ(b[q])==='k'?0:'puø'.includes(typ(b[q]))?1:2;
  const M=mv(s,s,b[s],null,'V');
  for(let t=0;t<60;t++){
    const free=L.slice(),to={};for(let i=n-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[free[i],free[j]]=[free[j],free[i]]}
    let ok=true;for(const q of L.slice().sort((x,y)=>tight(y)===tight(x)?x-y:tight(x)-tight(y))){const i=free.findIndex(z=>fits(b[q],z));if(i<0){ok=false;break}to[free[i]]=q;free.splice(i,1)}
    if(!ok||!L.some(z=>b[to[z]]!==b[z]))continue;
    const at={},perm=[];for(const z of L)at[z]=z; /* at[z]: who (by its old square) stands on z now */
    for(const z of L)if(at[z]!==to[z]){const y=L.find(w=>at[w]===to[z]);perm.push(z,y);[at[z],at[y]]=[at[y],at[z]]}
    M.perm=perm;const u=make(st,M),stay=st.turn===us,bad=unsafe(st,us)||(stay?exposed(st,them):!hasMove(st));unmake(st,M,u);
    if(!bad)return perm;
  }
  return null;
}
/* where each piece of a reversal went: [from, to] pairs, by old and new square */
function permMap(perm){const at=new Map(),g=z=>at.has(z)?at.get(z):z;for(let i=0;i<perm.length;i+=2){const x=g(perm[i]),y=g(perm[i+1]);at.set(perm[i],y);at.set(perm[i+1],x)}return[...at].map(([z,from])=>[from,z])}
/* a worn-out barbarian keeps its weariness when it is put elsewhere */
function tiredTo(st,c,a,q){const t=st.tired[c],n=t===a?q:t===q?a:-1;if(t<0||n<0)return;tg(st,TK(c,t));st.tired[c]=n;tg(st,TK(c,n))}
/* every way a draughtsman may jump from s, each stop a move of its own: caps the squares taken, path those landed on. Walls, the other side's crystals
   and its fire stop a jump, and it may not land where our assassin hides or our anvil comes down. What cannot simply be taken (a Void Knight, a monarch
   that is not royal, a piece under a defence flag) is only hit first and ends it: the move is turned into what such a hit does */
function jumpsOf(st,s,p,fly,out){
  const v=st.v,b=st.board,us=st.turn,them=other(us),w=us==='w',own=st.life[s]===FOREVER?PTS[typ(p)]:99,vk=shell(b,them);
  const pc=st.pz[them],fr=st.fr[them],H=st.hid[us],K=st.sky[us],stop=q=>st.wl[q]||pc>=0&&cheb(v,q,pc)<=1||fr.includes(q),caps=[],path=[],got=[],A=awk(st,s);
  const go=at=>{
    for(const ray of(A?v.QR:v.BR)[at]){
      let i=0;if(fly)while(i<ray.length&&!b[ray[i]]&&!stop(ray[i]))i++;
      const x=ray[i],to=ray[i+1],q=b[x];if(to==null||to===s||!q||isW(q)===w||q==='{'||b[to]||stop(x)||stop(to)||H&&H.sq===to||K&&K.sq===to)continue;
      const t=typ(q);if(t==='k'&&!vk||PTS[t]>own&&t!=='k'||shielded(v,b,x))continue;
      const odd=t==='k'||twoLives(st,x)||st.fl[x]&1;if(odd&&caps.length)continue;
      caps.push(x);path.push(to);got.push(q);
      const m=mv(s,to,p,got[0],'J',null,caps[0]);m.caps=caps.slice();m.path=path.slice();if(got[1])m.cap1=got[1];if(got[2])m.cap2=got[2];out.push(m);
      if(!odd&&caps.length<(st.nu[s]?1:3)){b[x]=null;go(to);b[x]=q}
      caps.pop();path.pop();got.pop();
    }
  };
  b[s]=null;go(s);b[s]=p;
}
const cheb=(v,a,b)=>Math.max(Math.abs(a%v.W-b%v.W),Math.abs(((a/v.W)|0)-((b/v.W)|0)));
const smv=(s,p,f1,t1,f2,t2)=>{const m=mv(s,t1,p,null,'m');m.sum=[f1,t1,f2,t2];return m};
/* only pieces worth under 4 points come (pawn, knight, bishop, archer, spearman, warrior, barbarian, raised pawn);
   a pawn may not be summoned onto the first or last rank */
const PTS={p:1,n:3,b:3,r:5,q:9,k:99,a:2,c:5,z:3,s:5,u:1,w:3,y:3,l:4,i:5,v:6,t:3,m:3,j:1,g:4,d:3,e:5,f:4,o:4,h:4,x:4,'{':1,ç:3,ø:3,ö:5,ë:7,æ:4,ï:3,ü:4,þ:2};
const summonable=q=>PTS[typ(q)]<4&&q!=='{';
const spotOK=(v,piece,to)=>{const t=typ(piece);if(t!=='p'&&t!=='u')return true;const r=(to/v.W)|0,h=shoreOf(v);return r!==h&&r!==v.H-1-h};
/* a summon may not check: would the other king stand in check once these pieces ([from,to]) have moved? (three kings: no king is royal) */
function callChk(st,L){
  const v=st.v,b=st.board,us=st.turn,them=other(us);if(st.trio||shell(b,them))return false;
  const P=L.map(x=>b[x[0]]),D=L.map(x=>st.vd[x[0]]),X=L.map(x=>st.nu[x[0]]);for(const x of L)b[x[0]]=null;L.forEach((x,i)=>{b[x[1]]=P[i];st.vd[x[1]]=D[i];st.nu[x[1]]=X[i]});
  const chk=attacked(v,b,kingSq(st,them),us,st.life);
  for(const x of L){b[x[1]]=null;st.vd[x[1]]=st.nu[x[1]]=0}L.forEach((x,i)=>{b[x[0]]=P[i];st.vd[x[0]]=D[i];st.nu[x[0]]=X[i]});return chk;
}
function summons(st,s,p,out,bot){
  const v=st.v,b=st.board,us=st.turn,spots=v.KG[s].filter(x=>b[x]==null);
  if(!spots.length)return;
  let cands=st.pl[us].filter(x=>x!==s&&summonable(b[x])&&cheb(v,x,s)>1&&!st.fz[x]);
  if(!bot){for(const x of cands)for(const to of spots)if(spotOK(v,b[x],to)&&!callChk(st,[[x,to]]))out.push(smv(s,p,x,to,-1,-1));return}
  /* the bot looks at its three strongest pieces, onto the free squares nearest the enemy king */
  cands=cands.filter(x=>!'pu'.includes(typ(b[x]))).sort((x,y)=>PV[typ(b[y])]-PV[typ(b[x])]).slice(0,3);
  const ek=us==='w'?st.kb:st.kw,sp=spots.slice().sort((x,y)=>cheb(v,x,ek)-cheb(v,y,ek)).slice(0,3);
  for(const x of cands)for(const to of sp)if(!callChk(st,[[x,to]]))out.push(smv(s,p,x,to,-1,-1));
  if(cands.length>=2&&sp.length>=2&&!callChk(st,[[cands[0],sp[0]],[cands[1],sp[1]]]))out.push(smv(s,p,cands[0],sp[0],cands[1],sp[1]));
}
/* a summon of one or two pieces chosen on the board; null if it breaks a rule or leaves the king in check */
function summonMove(st,s,pairs){
  const v=st.v,b=st.board,us=st.turn,p=b[s];
  if(!v.kd||!p||typ(p)!=='s'||st.nu[s]||(isW(p)!==(us==='w'))||!pairs.length||pairs.length>2)return null;
  const seenF=new Set(),seenT=new Set(),pc=st.pz[other(us)],inZ=q=>pc>=0&&cheb(v,q,pc)<=1,fr=st.fr[other(us)];if(inZ(s))return null;
  for(const[f,t]of pairs){
    const q=b[f];
    if(!q||isW(q)!==(us==='w')||f===s||!summonable(q)||st.fz[f]||inZ(f)||inZ(t)||fr.includes(t)||b[t]!=null||!v.KG[s].includes(t)||!spotOK(v,q,t)||seenF.has(f)||seenT.has(t)||st.sky[us]&&st.sky[us].sq===t)return null;
    seenF.add(f);seenT.add(t);
  }
  if(callChk(st,pairs))return null;
  const m=smv(s,p,pairs[0][0],pairs[0][1],pairs[1]?pairs[1][0]:-1,pairs[1]?pairs[1][1]:-1);
  const nt=st.noT;st.noT=1;const u=make(st,m),bad=unsafe(st,us);unmake(st,m,u);st.noT=nt;
  return bad?null:m;
}
const uid=m=>m.flag+m.from+'.'+m.to+'.'+(m.promo||'')+(m.flag==='W'?'.'+m.capSq:m.flag==='U'?'.'+m.put:m.flag==='Q'?'.'+m.slot:m.flag==='J'?'.'+m.caps.join('.'):m.flag==='Y'||m.flag==='Z'?'.'+m.via:'')+(m.sum?'.'+m.sum.join('.'):'');
function castles(st,s,p,out){ /* classic 8x8 only */
  const v=st.v,b=st.board,w=st.turn==='w',them=w?'b':'w',home=w?60:4;
  if(s!==home||(v.kd&&!'kmce'.includes(st.kx[st.turn].t)))return;
  const kRight=w?1:4,qRight=w?2:8;
  if(st.castle&kRight&&b[home+3]===(w?'R':'r')&&!b[home+1]&&!b[home+2]&&!attacked(v,b,home,them,st.life)&&!attacked(v,b,home+1,them,st.life)&&!attacked(v,b,home+2,them,st.life))out.push(mv(home,home+2,p,null,'k'));
  if(st.castle&qRight&&b[home-4]===(w?'R':'r')&&!b[home-1]&&!b[home-2]&&!b[home-3]&&!attacked(v,b,home,them,st.life)&&!attacked(v,b,home-1,them,st.life)&&!attacked(v,b,home-2,them,st.life))out.push(mv(home,home-2,p,null,'q'));
}
/* piece-list helpers */
function plMove(st,c,from,to){const L=st.pl[c],i=st.pos[from];L[i]=to;st.pos[to]=i;st.pos[from]=-1}
function plRemove(st,c,sq){const L=st.pl[c],i=st.pos[sq],last=L.pop();if(last!==sq){L[i]=last;st.pos[last]=i}st.pos[sq]=-1}
function plAdd(st,c,sq){const L=st.pl[c];st.pos[sq]=L.length;L.push(sq)}
function kRemove(st,c,sq,keep){
  const p=st.board[sq],r=[sq,p,st.id[sq],st.dat[sq],st.life[sq],st.vd[sq],st.og[sq],st.fz[sq],st.fl[sq],st.tk[sq],st.fu[sq],st.nu[sq]];
  tp(st,p,sq);if(p==='Ë'||p==='ë')setQx(st,c,null);if(r[11]){tg(st,NUK(sq));st.nu[sq]=0}if(r[3])tg(st,DK(sq,r[3]));if(r[4])tg(st,LK(sq,r[4]));
  if(r[5]){tg(st,VDKv(sq,r[5]));st.vd[sq]=0;const x=st.trio?kof(st,c,'v')||st.nok:st.kx[c]; /* a Void piece died: FATE SEALER reaches further, a Void Monarch stops marking */
    if(!keep){if(x.t==='f')setKx(st,c,'r',x.r+1);else if(x.t==='v'&&x.n)setKx(st,c,'n',0,x)}}
  if(p==='K'&&st.trio)dropSlot(st,sq);
  if(r[6]){tg(st,OGK(sq,r[6]));st.og[sq]=0}
  if(r[7]){tg(st,FZK(sq,r[7]));st.fz[sq]=0;st.fzn[c]--}
  if(r[8]){tg(st,FLK(sq,r[8]));st.fl[sq]=0}
  if(r[9]){tg(st,TMK(sq));st.tk[sq]=0}
  if(r[10]){tg(st,FUK(sq));st.fu[sq]=0;st.fun[c]--}
  plRemove(st,c,sq);st.board[sq]=null;st.id[sq]=0;st.dat[sq]=0;st.life[sq]=0;
  if(r[4])st.nz[c]--;
  if(p==='þ'&&st.hz)st.hz.k++;
  return r;
}
function kRestore(st,c,r){const sq=r[0];if(r[1]==='þ'&&st.hz)st.hz.k--;st.board[sq]=r[1];st.id[sq]=r[2];st.dat[sq]=r[3];st.life[sq]=r[4];st.vd[sq]=r[5]||0;st.og[sq]=r[6]||0;st.fz[sq]=r[7]||0;st.fl[sq]=r[8]||0;st.tk[sq]=r[9]||0;st.fu[sq]=r[10]||0;st.nu[sq]=r[11]||0;if(r[10])st.fun[c]++;if(r[7])st.fzn[c]++;plAdd(st,c,sq);if(r[4])st.nz[c]++}
function kMove(st,c,from,to,np){
  const p=st.board[from],d=st.dat[from],l=st.life[from];np=np||p;
  tp(st,p,from);tp(st,np,to);if(d){tg(st,DK(from,d));tg(st,DK(to,d))}if(l){tg(st,LK(from,l));tg(st,LK(to,l))}
  if(st.vd[from]){const vv=st.vd[from];tg(st,VDKv(from,vv));tg(st,VDKv(to,vv));st.vd[to]=vv;st.vd[from]=0}
  {const o=st.og[from];if(o){tg(st,OGK(from,o));tg(st,OGK(to,o));st.og[to]=o;st.og[from]=0}}
  {const z=st.fz[from];if(z){tg(st,FZK(from,z));tg(st,FZK(to,z));st.fz[to]=z;st.fz[from]=0}}
  {const z=st.fl[from];if(z){tg(st,FLK(from,z));tg(st,FLK(to,z));st.fl[to]=z;st.fl[from]=0}}
  if(st.tk[from]){tg(st,TMK(from));tg(st,TMK(to));st.tk[to]=1;st.tk[from]=0}
  if(st.nu[from]){tg(st,NUK(from));tg(st,NUK(to));st.nu[to]=1;st.nu[from]=0}
  if(st.fu[from]){tg(st,FUK(from));tg(st,FUK(to));st.fu[to]=1;st.fu[from]=0}
  plMove(st,c,from,to);st.board[to]=np;st.board[from]=null;st.id[to]=st.id[from];st.id[from]=0;st.dat[to]=d;st.dat[from]=0;st.life[to]=l;st.life[from]=0;
}
function kBack(st,c,from,to,p){st.nu[from]=st.nu[to];st.nu[to]=0;st.fu[from]=st.fu[to];st.fu[to]=0;st.tk[from]=st.tk[to];st.tk[to]=0;st.fl[from]=st.fl[to];st.fl[to]=0;st.vd[from]=st.vd[to];st.vd[to]=0;st.og[from]=st.og[to];st.og[to]=0;st.fz[from]=st.fz[to];st.fz[to]=0;st.board[from]=p;st.board[to]=null;plMove(st,c,to,from);st.id[from]=st.id[to];st.id[to]=0;st.dat[from]=st.dat[to];st.dat[to]=0;st.life[from]=st.life[to];st.life[to]=0}
/* two pieces of one side trade places, with all the piece carries; done twice, all is as before */
function kSwap(st,c,a,q){
  const b=st.board,K=b[a],p=b[q],L=st.pl[c],i=st.pos[a],j=st.pos[q];
  tp(st,K,a);tp(st,K,q);tp(st,p,q);tp(st,p,a);b[a]=p;b[q]=K;L[i]=q;st.pos[q]=i;L[j]=a;st.pos[a]=j;
  for(const[A,k]of[[st.id,null],[st.dat,DK],[st.fl,FLK],[st.tk,TMK],[st.vd,VDKv],[st.og,OGK],[st.fz,FZK],[st.fu,FUK],[st.life,LK],[st.nu,NUK]]){const x=A[a],y=A[q];if(x===y)continue;
    if(k){if(x){tg(st,k(a,x));tg(st,k(q,x))}if(y){tg(st,k(q,y));tg(st,k(a,y))}}A[a]=y;A[q]=x}
  for(const x of[a,q])if(b[x]==='K')st.kw=x;else if(b[x]==='k')st.kb=x;
}
/* a raised piece: worth under 5 points it comes back as itself, otherwise (and pawns) as a raised pawn */
const raiseAs=(q,us)=>{const t=typ(q),r=t==='p'||t==='u'||t==='j'||t==='{'||PTS[t]>=5?'u':t;return us==='w'?r.toUpperCase():r};
function setDeath(st,sq){if(st.death>=0)tg(st,DD+st.death);st.death=sq;tg(st,DD+sq)}
/* a captured piece leaves a corpse on its square (not one that was only raised for a few turns) */
const FOREVER=7;
function bury(st,u,r){
  const sq=r[0],p=r[1];if(st.trio||r[4]&&r[4]!==FOREVER||p==='J'||p==='j')return;
  if((p==='M'||p==='m')&&!r[4]&&!r[11]&&u.sl){u.sl.push(sq,p,r[5]===3||st.ms[isW(p)?'w':'b'].a>0?3:2);return} /* a slime splits instead (splitSlimes); one that was raised does not */
  const old=st.grave[sq];u.gr.push([sq,old]);if(old)tg(st,GK(sq,old));st.grave[sq]=p;tg(st,GK(sq,p));
}
/* a slime that was taken leaves two small ones on free squares beside it: left and right, then ahead, then behind; with no room, a corpse */
function splitSlimes(st,u){
  const v=st.v,W=v.W,b=st.board,L=u.sl;u.sl=null;
  for(let i=0;i<L.length;i+=3){ /* square, piece, how many: 1 is what an Awakened one sheds as it turns back */
    const sq=L[i],p=L[i+1],k=L[i+2],w=isW(p),c=w?'w':'b',J=w?'J':'j',d=w?-W:W,x=sq%W;let n=0;
    for(const[dx,dy]of[[-1,0],[1,0],[-1,d],[1,d],[0,d],[0,-d],[-1,-d],[1,-d]]){
      const q=sq+dx+dy;if(x+dx<0||x+dx>=W||q<0||q>=v.N||b[q]||st.wl[q]||st.hid.w&&st.hid.w.sq===q||st.hid.b&&st.hid.b.sq===q||st.sky.w&&st.sky.w.sq===q||st.sky.b&&st.sky.b.sq===q)continue;
      b[q]=J;plAdd(st,c,q);tp(st,J,q);st.id[q]=++st.nid;st.dat[q]=0;st.life[q]=0;u.sp.push(q,c);if(++n===k)break;
    }
    if(!n&&k>1)bury(st,u,[sq,p]);
  }
}
/* Traps. A piece of the other side that ends its move on one is held for its next 2 turns and marked (st.tk); a marked piece that
   steps on another dies. A line piece that crosses one stops on it. A king breaks it. Never past the rules of check: if the stop
   would leave the walker's own king in check the trap lets it through, and if the death would, it only holds. */
function setTr(st,c,L,u){for(const q of st.tr[c])if(!L.includes(q))tg(st,TRK(c,q));for(const q of L)if(!st.tr[c].includes(q))tg(st,TRK(c,q));st.tr[c]=L}
function trapOnWay(st,m){
  const T=st.tr[other(st.turn)];if(!T.length||st.noT||!'ncb'.includes(m.flag)||typ(m.piece)==='k'||jumps(st,m)||m.captured&&typ(m.piece)==='h')return-1; /* a cannon's shot flies over them */
  const q=between(st,m,m.to).find(q=>T.includes(q));return q==null?-1:q;
}
/* the move as a trap on its way cuts it short, or null */
function sprung(st,m){
  if(!st.v.kd)return null;
  let m2;const us=st.turn;
  if(m.flag==='J'){ /* a jump that comes down on a trap ends there */
    const T=st.tr[other(us)],i=st.noT?-1:m.path.findIndex(q=>T.includes(q));if(i<0||i===m.path.length-1)return null;
    m2=mv(m.from,m.path[i],m.piece,m.captured,'J',null,m.capSq);m2.caps=m.caps.slice(0,i+1);m2.path=m.path.slice(0,i+1);if(i)m2.cap1=m.cap1;
  }else{const q=trapOnWay(st,m);if(q<0)return null;m2=mv(m.from,q,m.piece,null,'n')}
  const u=makeK0(st,m2),bad=exposed(st,us);unmakeK(st,m2,u);
  return bad?null:m2;
}
function springTraps(st,u,us){
  const v=st.v,b=st.board;
  for(const c of[other(us),us]){
    if(!st.tr[c].length||st.noT&&c!==us)continue;
    const o=other(c),O=o==='w';
    for(const q of st.tr[c].slice()){
      const p=b[q];if(!p||isW(p)!==O)continue;
      setTr(st,c,st.tr[c].filter(x=>x!==q));
      if(typ(p)==='k')continue;
      let dead=st.tk[q]===1;
      if(dead&&!twoLives(st,q)&&!shell(b,o)){b[q]=null;if(attacked(v,b,kingSq(st,o),c,st.life))dead=false;b[q]=p}
      if(dead&&twoLives(st,q)){u.rv.push(revertVK(st,o,q,u));dead=false}
      if(dead){const r=kRemove(st,o,q);u.td.push([o,r]);bury(st,u,r);setDeath(st,q)}
      else{
        if(!st.tk[q]){st.tk[q]=1;tg(st,TMK(q));u.tks.push(q)}
        setFz(st,o,q,o===us&&u.cmd===-2?3:2,u);u.trz.push(q);
      }
      u.trap={sq:q,dead,side:o,piece:p};
    }
  }
}
/* fire takes a piece: a king stands it, a defence flag is spent in its stead, a Void Knight turns back into what it was */
function burn(st,u,L,sq){
  const p=st.board[sq];if(!p||typ(p)==='k')return false;
  const c=isW(p)?'w':'b';
  if(st.fl[sq]&1){setFl(st,sq,st.fl[sq]&~1);return false}
  if(twoLives(st,sq)){L.push(['v',...revertVK(st,c,sq,u)]);return false}
  const r=kRemove(st,c,sq);L.push(['k',c,r]);bury(st,u,r);setDeath(st,sq);return true;
}
/* barrels of side c go off on the squares at: the other side's pieces in each 3x3 die, kings aside. Returns the log to undo it (unblast) */
function goOff(st,u,c,at){
  const v=st.v,b=st.board,L=[],hit=new Set(at),mine=c==='w',h=other(c),sl=u.sl,dead=[];
  for(const s of at)for(const q of v.KG[s])if(!b[q]||isW(b[q])!==mine)hit.add(q);
  u.sl=[];
  for(const q of hit){const p=b[q];
    if(st.fu[q]&&at.includes(q)&&awk(st,q)){L.push(['u',q,c]);st.fu[q]=0;st.fun[c]--;tg(st,FUK(q));if(st.vd[q]===3)L.push(['v',...revertVK(st,c,q,u)]);continue} /* an Awakened barrel outlives its own blast */
    if(burn(st,u,L,q))dead.push([q,p])}
  const H=st.hid[h];if(H&&hit.has(H.sq)){setHid(st,h,null);bury(st,u,[H.sq,h==='w'?'I':'i',0,0,0]);setDeath(st,H.sq);if(H.vd)setKx(st,h,'r',st.kx[h].r+1);dead.push([H.sq,h==='w'?'I':'i'])}
  if(u.sl.length){const n=u.sp.length;splitSlimes(st,u);for(let i=n;i<u.sp.length;i+=2)L.push(['s',u.sp[i],u.sp[i+1]]);u.spb=(u.spb||[]).concat(u.sp.splice(n))}
  u.sl=sl;
  for(const x of['w','b']){const t=st.tired[x];if(t>=0&&b[t]!==(x==='w'?'Y':'y')){tg(st,TK(x,t));st.tired[x]=-1}}
  setCastle(st,dead.map(x=>x[0]));
  const o=u.boom;u.boom=o?{at:o.at.concat(at),dead:o.dead.concat(dead),eat:o.eat}:{at,dead,eat:-1};
  return L;
}
/* the turn of the side facing them is over: side c's lit barrels go off together */
function blast(st,u,c){
  const at=[];u.bz=u.fzs.length;for(const s of st.pl[c])if(st.fu[s])at.push(s);
  u.bl=goOff(st,u,c,at.sort((x,y)=>x-y));
  if(st.epPawn>=0&&!st.board[st.epPawn]){st.ep=NONE;st.epPawn=-1}
  if(u.boom.dead.length)st.half=0;
}
/* the chains on the board that hold a piece: whose, its id, the held piece's id, where it stands */
function chainsOf(st){const L=[];for(const c of['w','b']){const P=c==='w'?'Ç':'ç';for(const s of st.pl[c])if(st.board[s]===P&&st.dat[s])for(const i of idsOf(st.dat[s]))L.push([c,st.id[s],i,s])}return L}
const whereIs=(st,c,id)=>{for(const x of st.pl[c])if(st.id[x]===id)return x;return-1};
/* after what may have killed a chain: the piece it held dies with it (not for one that was raised and fell by itself), as in a blast; what those dead
   held goes free. Then chains stretched past 4, or whose piece is gone or grew, come off. Returns the log to undo it */
function loosen(st,u,cs){
  const v=st.v,b=st.board,L=[],due=[];
  for(const[c,id,h,s]of cs)if(whereIs(st,c,id)<0&&!u.dec.some(d=>d[2]&&d[2][2]===id)){const q=whereIs(st,other(c),h);if(q>=0)due.push([s,h,other(c)])}
  if(due.length){u.sl=[];const dead=[];
    for(const[s,h,c]of due){const q=whereIs(st,c,h);if(q<0)continue;const p=b[q],gone=burn(st,u,L,q);if(gone)dead.push(q);(u.drag||(u.drag=[])).push({at:s,sq:q,piece:p,side:c,dead:gone})}
    if(u.sl.length){const n=u.sp.length;splitSlimes(st,u);for(let i=n;i<u.sp.length;i+=2)L.push(['s',u.sp[i],u.sp[i+1]]);u.spb=(u.spb||[]).concat(u.sp.splice(n))}
    u.sl=null;if(dead.length){setCastle(st,dead);st.half=0;u.dragged=true}}
  for(const c of['w','b'])for(const s of st.pl[c]){const d=st.dat[s];if(!d)continue;const t=typ(b[s]);
    let n=0;
    if(t==='ç'){let I=idsOf(d).filter(i=>{const q=whereIs(st,other(c),i);return q>=0&&held(v,b,s,q)});if(I.length>1&&!awk(st,s))I=I.slice(1);n=I.length>1?I[0]+I[1]*1024:I[0]||0;if(n===d)continue} /* only an Awakened one holds two: the newer stays */
    else if(!(t==='v'&&OGT[st.og[s]]==='ç'))continue;
    tg(st,DK(s,d));st.dat[s]=n;if(n)tg(st,DK(s,n));L.push(['d',s,d])}
  return L;
}
function unblast(st,L){
  const b=st.board;
  for(let j=L.length-1;j>=0;j--){const x=L[j];
    if(x[0]==='k')kRestore(st,x[1],x[2]);else if(x[0]==='v')unrevert(st,x.slice(1));else if(x[0]==='u'){st.fu[x[1]]=1;st.fun[x[2]]++}else if(x[0]==='d')st.dat[x[1]]=x[2];
    else{plRemove(st,x[2],x[1]);b[x[1]]=null;st.id[x[1]]=0}}
}
/* our turn is over and our anvil comes down on its mark: the enemy there dies (a king, a piece behind its paladin, one under a defence flag and a
   Void Knight's first life are spared, as in any capture). If it cannot stay there it goes back where it leapt from, or to the free square nearest it */
function land(st,u,us){
  const v=st.v,b=st.board,them=other(us),K=st.sky[us],L=u.ld=[],P=us==='w'?'F':'f',pc=st.pz[them];u.lz=u.fzs.length;
  const open=x=>!st.wl[x]&&!(pc>=0&&cheb(v,x,pc)<=1)&&!st.fr[them].includes(x)&&!(st.hid[us]&&st.hid[us].sq===x);
  setSky(st,us,null);
  let at=K.sq,ok=open(at),dead=null;const q=b[at];u.sl=[];
  if(ok&&q){
    if(isW(q)===(us==='w')||typ(q)==='k'||shielded(v,b,at))ok=false;
    else if(st.fl[at]&1){setFl(st,at,st.fl[at]&~1);ok=false}
    else if(twoLives(st,at)){L.push(['v',...revertVK(st,them,at,u)]);ok=false}
    else{const r=kRemove(st,them,at);L.push(['k',them,r]);bury(st,u,r);setDeath(st,at);dead=q}
  }
  if(!ok){at=-1;let bd=99;for(let x=0;x<v.N;x++)if(!b[x]&&open(x)){const d=cheb(v,x,K.from);if(d<bd){bd=d;at=x}}}
  u.land={from:K.from,to:K.sq,sq:at,hit:dead,back:!ok};
  if(at>=0){
    const E=st.hid[them];
    if(E&&E.sq===at){setHid(st,them,null);bury(st,u,[at,them==='w'?'I':'i',0,0,0]);setDeath(st,at);if(E.vd)setKx(st,them,'r',st.kx[them].r+1);if(!u.bump)u.bump=E;dead=u.land.hit=them==='w'?'I':'i'}
    b[at]=P;plAdd(st,us,at);tp(st,P,at);st.id[at]=++st.nid;st.dat[at]=0;st.life[at]=0;L.push(['a',us,at]);
    if(u.sl.length){const n=u.sp.length;splitSlimes(st,u);for(let i=n;i<u.sp.length;i+=2)L.push(['s',u.sp[i],u.sp[i+1]]);u.spb=(u.spb||[]).concat(u.sp.splice(n))}
    if(!st.noT&&st.tr[them].includes(at)){setTr(st,them,st.tr[them].filter(x=>x!==at));st.tk[at]=1;tg(st,TMK(at));L.push(['t',at]);setFz(st,us,at,2,u);u.trz.push(at);u.trap={sq:at,dead:false,side:us,piece:P}}
  }
  u.sl=null;
  if(dead){st.half=0;setCastle(st,[at]);const t=st.tired[them];if(t===at){tg(st,TK(them,t));st.tired[them]=-1}}
}
function unland(st,u){
  const b=st.board,L=u.ld;
  for(let j=L.length-1;j>=0;j--){const x=L[j];
    if(x[0]==='k')kRestore(st,x[1],x[2]);else if(x[0]==='v')unrevert(st,x.slice(1));else if(x[0]==='t')st.tk[x[1]]=0;
    else if(x[0]==='a'){plRemove(st,x[1],x[2]);b[x[2]]=null;st.id[x[2]]=0}
    else{plRemove(st,x[2],x[1]);b[x[1]]=null;st.id[x[1]]=0}}
}
function setFr(st,c,L){for(const q of st.fr[c])tg(st,FRK(c,q));for(const q of L)tg(st,FRK(c,q));st.fr[c]=L}
function setFr2(st,c,L){for(const q of st.fr2[c])tg(st,FR2K(c,q));for(const q of L)tg(st,FR2K(c,q));st.fr2[c]=L}
function setSky(st,c,K){const o=st.sky[c];if(o)tg(st,SYK(c,o));st.sky[c]=K;if(K)tg(st,SYK(c,K))}
/* castling rights gone with what left these squares */
function setCastle(st,sqs){const Z=st.v.Z;if(!st.v.castling)return;let c=st.castle;for(const q of sqs)c&=st.v.CR[q];
  if(c!==st.castle){st.hl^=Z.lo[Z.castle+st.castle]^Z.lo[Z.castle+c];st.hh^=Z.hi[Z.castle+st.castle]^Z.hi[Z.castle+c];st.castle=c}}
/* what a side's mimics copy; '' once it has none left */
function setMi(st,c,t){const o=st.mi[c];if(o===t)return;if(o)tg(st,MIK(c,PI[o]));st.mi[c]=t;if(t)tg(st,MIK(c,PI[t]))}
function lostMi(st){for(const c of['w','b'])if(st.mi[c]){const E=c==='w'?'E':'e';let on=false;for(const s of st.pl[c])if(st.board[s]===E){on=true;break}if(!on)setMi(st,c,'')}}
function setHid(st,c,H){const o=st.hid[c];if(o){tg(st,HK(c,o.sq,o.n));if(o.vd)tg(st,HVK(c))}st.hid[c]=H;if(H){tg(st,HK(c,H.sq,H.n));if(H.vd)tg(st,HVK(c))}}
function setFz(st,c,sq,n,u){const o=st.fz[sq];if(o===n)return;u.fzs.push([sq,o,c]);if(o)tg(st,FZK(sq,o));if(n)tg(st,FZK(sq,n));st.fz[sq]=n;if(!o&&n)st.fzn[c]++;else if(o&&!n)st.fzn[c]--}
/* a Void Knight's first death: it turns back into what it was, on its square, still Void */
function revertVK(st,c,sq,u){
  const o=st.og[sq],V=st.board[sq],d=st.vd[sq];
  if(d===3){ /* an Awakened piece only loses its power */
    tg(st,AWK(sq));st.vd[sq]=1;tg(st,VDK(sq));if(u&&u.sl&&typ(V)==='m'&&!st.nu[sq])u.sl.push(sq,V,1);return[sq,V,o,d]}
  const t=OGT[o]||'p',P=c==='w'?t.toUpperCase():t;tp(st,V,sq);tp(st,P,sq);st.board[sq]=P;if(o)tg(st,OGK(sq,o));st.og[sq]=0;return[sq,V,o,d];
}
/* undone: r from revertVK */
function unrevert(st,r){st.board[r[0]]=r[1];st.og[r[0]]=r[2];st.vd[r[0]]=r[3]}
function voidNear(st,c,at,pick){let best=-1,bd=99;for(const x of st.pl[c])if(pick(x)){const d=cheb(st.v,x,at);if(d<bd||(d===bd&&x<best)){bd=d;best=x}}return best}
/* a Void Monarch's phase after a move: power back once its Void Knights have killed twice, spent with no Void piece (phase 1) or no Void Knight (phase 2).
   Sealed, r: 0 the first mark is due within e turns, 1 marked, 2 all lost once (one new mark, within e turns), 3 marked again; at 1 and 3, e counts the kills */
function phaseOf(st,c,u){
  const x=kof(st,c,'v');if(!x||x.l===3)return;
  let nv=0,nk=0;for(const s of st.pl[c]){if(st.vd[s])nv++;if(twoLives(st,s))nk++}if(st.ms[c].a)nk++; /* a Void Army holds it up as well */
  if(x.l===1&&nk&&x.r&1&&x.e>=2){setKx(st,c,'l',2,x);setKx(st,c,'e',3,x);return} /* e 3: just back, the power holds until this side has moved once more */
  if(x.l===1&&x.r===1&&!nv){setKx(st,c,'r',2,x);setKx(st,c,'e',3,x);setKx(st,c,'n',1,x);return}
  if(x.l===1&&(x.r===3||x.r===2&&!x.e)&&!nv||x.l===2&&!nk&&x.e!==3){setKx(st,c,'l',3,x);for(const s of st.pl[c])if(st.vd[s]){u.te.push([s,st.vd[s]]);tg(st,VDKv(s,st.vd[s]));st.vd[s]=0}if(x.h)setKx(st,c,'h',0,x)}
}
function setFl(st,s,x){const o=st.fl[s];if(o===x)return;if(o)tg(st,FLK(s,o));st.fl[s]=x;if(x)tg(st,FLK(s,x))}
/* three kings: where the piece that made White's first move stands now (it rests in the second); one that left the board: an empty square it was on */
const actor=(st,c,m,id)=>{const q=id?whereIs(st,c,id):-1;return q>=0?q:'iv'.includes(m.flag)?m.to:m.from};
const wlOf=x=>x&WET?'n':x&8?'b':'w';
function setWl(st,s,x,u){const o=st.wl[s];if(o===x)return;u.wls.push([s,o]);if(o){tg(st,WLK(s,o));st.wln[wlOf(o)]--}st.wl[s]=x;if(x){tg(st,WLK(s,x));st.wln[wlOf(x)]++}}
function setJl(st,c,x){const o=st.jl[c];if(o)tg(st,JLK(c,o));st.jl[c]=x;if(x)tg(st,JLK(c,x))}
/* a piece just taken (r, from kRemove) goes to the Jailer's jail, if there is room and a release left for it; a raised one and a barrel that goes off do not */
function jailed(st,u,c,r){
  const x=kof(st,c,'j');if(!x)return false;
  const t=typ(r[1]),J=st.jl[c];if(!JAIL.includes(t)||r[4]||t==='d'&&!r[11]||J.length>=Math.min(2,3-x.r))return false;
  setJl(st,c,[...J,t].sort().join(''));(u.jail||(u.jail=[])).push({sq:r[0],piece:r[1]});return true;
}
function setPz(st,c,q){const o=st.pz[c];if(o===q)return;if(o>=0)tg(st,PZK(c,o));st.pz[c]=q;if(q>=0)tg(st,PZK(c,q))}
function setStl(st,c,x){if(st.stl[c]!==x){st.stl[c]=x;tg(st,VK(c))}}
function reveal(st,c,sq,u,vd){const P=c==='w'?'I':'i';st.board[sq]=P;plAdd(st,c,sq);tp(st,P,sq);st.id[sq]=++st.nid;st.dat[sq]=0;st.life[sq]=0;if(vd){st.vd[sq]=1;tg(st,VDK(sq))}u.rev=sq}
function makeTrio(st,m){
  const k=st.trio.map(x=>({...x})),x=st.turn==='b'?null:st.cmd!==-1?kof(st,'w','c'):m.flag==='u'?kof(st,'w','v'):slotAt(st,m.from);
  const S=st.sb;useK(st,x);const u=makeK0(st,m);u.k3=k;u.sb3=S;useK(st,null);return u;
}
function makeK1(st,m){if(st.trio)return makeTrio(st,m);const m2=sprung(st,m);if(!m2)return makeK0(st,m);const u=makeK0(st,m2);u.m2=m2;return u}
/* what has just awakened stays safe wherever the move put it, and only while it is there and awake */
function makeK(st,m){
  if(m.flag==='~')return makeHorde(st);
  const w=st.ms.w.s,b=st.ms.b.s,iw=w?st.id[w-1]:0,ib=b?st.id[b-1]:0,u=makeK1(st,m);
  if(st.ms.w.s)keepSafe(st,'w',w,iw);if(st.ms.b.s)keepSafe(st,'b',b,ib);return u;
}
function keepSafe(st,c,was,id){const s=st.ms[c].s,q=s===was?whereIs(st,c,id):s-1,p=q>=0&&st.board[q],n=p&&isW(p)===(c==='w')&&st.vd[q]===3?q+1:0;if(n!==s)setMs(st,c,'s',n)}
function makeK0(st,m){
  const v=st.v,Z=v.Z,b=st.board,us=st.turn,them=other(us),f=m.flag;
  const u={castle:st.castle,ep:st.ep,epPawn:st.epPawn,half:st.half,hl:st.hl,hh:st.hh,epHashed:st.epHashed,death:st.death,nid:st.nid,caps:[],dec:[],odat:0,gr:[],
    hw:st.hid.w,hb:st.hid.b,sw:st.stl.w,sb:st.stl.b,hide:null,rev:-1,bump:null,tw:st.tired.w,tb:st.tired.b,kxw:{...st.kx.w},kxb:{...st.kx.b},own:null,
    sac:null,rv:[],fzs:[],te:[],sl:[],sp:[],td:[],tks:[],trz:[],trap:null,trw:st.tr.w,trb:st.tr.b,own2:null,frz:-1,vk:0,wls:[],wp:-1,ext:st.ext,cmd:st.cmd,pzw:st.pz.w,pzb:st.pz.b,miw:st.mi.w,mib:st.mi.b,skw:st.sky.w,skb:st.sky.b,frw:st.fr.w,frb:st.fr.b,ld:null,lz:0,land:null,dz:0,bl:null,bz:0,bt:0,kb:null,spb:null,boom:null,la:null,lb:null,lbz:0,laz:0,drag:null,dragged:false,crown:0,pinch:null,jail:null,jw:st.jl.w,jb:st.jl.b,qw:st.qx.w,qb:st.qx.b,cdw:st.cd.w,cdb:st.cd.b,msw:st.ms.w,msb:st.ms.b,f2w:st.fr2.w,f2b:st.fr2.b,awk:twoLives(st,m.from)&&isW(b[m.from])===(us==='w'),awkn:0,rod:0,shot0:0,flew:0,ammo:null,nul:null,zap:null,flc:v.siege||v.trio||v.horde||st.kx.w.t==='h'||st.kx.b.t==='h'?st.fl.slice():null,vdc:st.vd[m.from]&&b[m.from]&&isW(b[m.from])===(us==='w')?1:0};
  u.aid=st.id[m.from];
  const half1=!!st.trio&&us==='w'&&!st.sb&&st.full>1?1:0; /* what counts from our next turn must outlast this turn's second move */
  let raised=-1;const keg=!!m.captured&&typ(m.captured)==='d'&&!!b[m.to]&&typ(b[m.to])==='d'&&!st.nu[m.to]&&f!=='s'&&f!=='r'&&f!=='t'&&f!=='o'&&f!=='e'&&!'WNRBjdlJ'.includes(f);
  const rod=sq=>{if(typ(b[sq]||'-')==='ï'&&st.ms[them].lv&&awk(st,sq))u.rod=1}; /* an Awakened lightning rod is hit: see below */
  const kill=sq=>{rod(sq);if(twoLives(st,sq)){u.rv.push(revertVK(st,them,sq,u));return false}const r=kRemove(st,them,sq);u.caps.push(r);bury(st,u,r);setDeath(st,sq);return true};
  let cs=st.cn?chainsOf(st):null;
  if(f==='a'||f==='C'){const o=u.odat=st.dat[m.from],i=st.id[m.to];if(o)tg(st,DK(m.from,o));st.dat[m.from]=f==='C'&&o&&awk(st,m.from)?(o>>10||o)+i*1024:i;tg(st,DK(m.from,st.dat[m.from]))} /* an Awakened chain holds two: the older goes */
  else if(f==='s'){kill(m.to);u.shot0=st.shot[us][m.to];if(!u.shot0){st.shot[us][m.to]=1;tg(st,SK(us,m.to))}}
  else if(f==='r'){
    rod(m.to);u.caps.push(kRemove(st,them,m.to));setDeath(st,m.to);
    const z=raiseAs(m.captured,us);b[m.to]=z;plAdd(st,us,m.to);tp(st,z,m.to);st.id[m.to]=++st.nid;st.dat[m.to]=0;st.life[m.to]=FOREVER;tg(st,LK(m.to,FOREVER));st.nz[us]++;raised=m.to;
  }
  else if(f==='g'){
    const c=st.grave[m.to];u.gr.push([m.to,c]);tg(st,GK(m.to,c));st.grave[m.to]=null;
    const z=raiseAs(c,us);b[m.to]=z;plAdd(st,us,m.to);tp(st,z,m.to);st.id[m.to]=++st.nid;st.dat[m.to]=0;st.life[m.to]=3;tg(st,LK(m.to,3));st.nz[us]++;raised=m.to;
  }
  else if(f==='t'){if(m.capSq>=0)kill(m.capSq);kill(m.to)}
  else if(f==='W'){if(m.capSq>=0)kill(m.capSq);kill(m.to);setKx(st,us,'h',1)}
  else if(f==='N'){kill(m.to);setKx(st,us,'n',2)}
  else if(f==='R'){kill(m.to);setKx(st,us,'d',1)}
  else if(f==='P'){setPz(st,us,m.to);setKx(st,us,'r',4)}
  else if(f==='m'){kMove(st,us,m.sum[0],m.sum[1]);if(m.sum[2]>=0)kMove(st,us,m.sum[2],m.sum[3])}
  else if(f==='i'){u.hide=kRemove(st,us,m.from,true);setHid(st,us,{sq:m.to,n:5,seen:m.from,vd:0}); /* a Void mark fades when it vanishes (its death would give it away) */setStl(st,us,1)}
  else if(f==='v'){}
  else if(f==='x'){const H0=st.hid[us];rod(m.to);u.caps.push(kRemove(st,them,m.to));bury(st,u,u.caps[0]);setDeath(st,m.to);setHid(st,us,null);reveal(st,us,m.to,u,H0&&H0.vd);setStl(st,us,0)}
  else if(f==='d'){
    const H0=st.hid[us],hidden=H0&&H0.sq===m.from&&!b[m.from];
    if(st.kx[them].t==='f'){ /* the taker of a FATE SEALER in its first life dies; the monarch lives on */
      if(hidden){setHid(st,us,null);bury(st,u,[m.from,us==='w'?'I':'i',0,0,0]);if(H0.vd)setKx(st,us,'r',st.kx[us].r+1)}
      else{u.own=kRemove(st,us,m.from);bury(st,u,u.own)}
      setDeath(st,m.from);setKx(st,them,'l',2);
    }else{ /* a Void Monarch with its power back: the taker freezes where it is, the Void Knight nearest the monarch dies instead */
      if(hidden){setHid(st,us,null);reveal(st,us,m.from,u,0);setStl(st,us,0)}
      setFz(st,us,m.from,2,u);u.frz=m.from;
      const k=voidNear(st,them,m.to,x=>twoLives(st,x)||awk(st,x));
      if(k>=0){u.sac=kRemove(st,them,k);bury(st,u,u.sac);setDeath(st,k)}
    }
  }
  else if(f==='j'){const H0=st.hid[us];if(H0&&H0.sq===m.from&&!b[m.from]){setHid(st,us,null);reveal(st,us,m.from,u,0);setStl(st,us,0)}rod(m.to);u.rv.push(revertVK(st,them,m.to,u))}
  else if(f==='u'){kMove(st,us,m.from,m.to);setKx(st,us,'c',3)}
  else if(f==='D'||f==='A'){setFl(st,m.to,st.fl[m.to]|(f==='D'?1:2),u);setKx(st,us,'r',st.trio?6:4) /* with two moves a turn a flag is worth more: a longer wait for the next */}
  else if(f==='B'){setFl(st,m.to,st.fl[m.to]&~1,u);if(typ(m.piece)==='k'&&st.kx[us].t==='l'&&cheb(v,m.from,m.to)>1)setKx(st,us,'d',1); /* Brilliance is spent on a flag too */const H0=st.hid[us];if(H0&&H0.sq===m.from&&!b[m.from]){setHid(st,us,null);reveal(st,us,m.from,u,H0.vd);setStl(st,us,0)}}
  else if(f==='G'){}
  else if(f==='T')setTr(st,us,st.tr[us].concat(m.to));
  else if(f==='H'){const c=isW(b[m.via])?'w':'b',A=c===them&&awk(st,m.from);kMove(st,c,m.via,m.to);setCastle(st,[m.via]);if(A&&!st.fz[m.to])setFz(st,them,m.to,1,u)} /* Awakened: what it drags is held for a turn */
  else if(f==='K'){setMs(st,us,'a',3);setMs(st,us,'u',1)}
  else if(f==='S'){u.hide=kRemove(st,us,m.from);setSky(st,us,{sq:m.to,from:m.from,n:2})}
  else if(f==='E'){const t=typ(b[m.to]),n=t==='q'?1:2;setKx(st,us,'r',5);
    for(const c of['w','b'])for(const s of st.pl[c])if(typ(b[s])===t&&st.fz[s]<=n){setFz(st,c,s,c===us?n+half1:n,u);if(c===us)u.trz.push(s)}} /* our own count from our next turn */
  else if(f==='X'){kSwap(st,us,m.from,m.to);if(st.trio)moveSlot(st,st.kx.w,m.to);setKx(st,us,'n',st.kx[us].n-1);setKx(st,us,'r',3)}
  else if(f==='U'){setJl(st,us,st.jl[us].slice(0,m.slot)+st.jl[us].slice(m.slot+1));setKx(st,us,'r',st.kx[us].r+1);b[m.to]=m.put;plAdd(st,us,m.to);tp(st,m.put,m.to);st.id[m.to]=++st.nid;st.dat[m.to]=0;st.life[m.to]=0}
  else if(f==='Y'){const c=isW(b[m.to])?'w':'b';kSwap(st,c,m.to,m.via);tiredTo(st,c,m.to,m.via);setCastle(st,[m.to,m.via]);const x=st.qx[us];setQx(st,us,{...x,p:x.p-1})}
  else if(f==='V'){const x=st.qx[us];setQx(st,us,{...x,g:0});for(let i=0;i<m.perm.length;i+=2){kSwap(st,them,m.perm[i],m.perm[i+1]);tiredTo(st,them,m.perm[i],m.perm[i+1])}if(st.trio&&them==='w')slotsTo(st,permMap(m.perm));setCastle(st,m.perm)}
  else if(f==='O'){const q=m.to,x=st.qx[us];u.nul={fu:st.fu[q],dat:st.dat[q]};st.nu[q]=1;st.nun++;tg(st,NUK(q));setQx(st,us,{...x,n:x.n-1}); /* a lit fuse goes out, a bond comes off */
    if(u.nul.fu){st.fu[q]=0;st.fun[them]--;tg(st,FUK(q))}if(u.nul.dat){tg(st,DK(q,u.nul.dat));st.dat[q]=0}}
  else if(f==='Z'){const sl=u.sl,dead=[];u.sl=null;u.zap=[];setQx(st,us,{...st.qx[us],z:1}); /* nothing saves what it goes through: no flag, no paladin, no second life; slimes do not split, barrels do not go off, walls break */
    for(const q of beam(v,m)){
      if(st.wl[q]&15)setWl(st,q,0,u);
      const p=b[q];if(p&&typ(p)!=='k'){const c=isW(p)?'w':'b',r=kRemove(st,c,q);u.zap.push([c,r]);bury(st,u,r);setDeath(st,q);dead.push(q)}
      for(const h of['w','b']){const H=st.hid[h];if(H&&H.sq===q){setHid(st,h,null);bury(st,u,[q,h==='w'?'I':'i',0,0,0]);setDeath(st,q);if(H.vd)setKx(st,h,'r',st.kx[h].r+1);if(!u.bump&&h===them)u.bump=H;dead.push(q)}}}
    u.sl=sl;setCastle(st,dead)}
  else if(f==='l'){const a=m.via; /* the wait counts this turn too: it goes down as every turn of ours ends */
    if(m.captured&&awk(st,m.from)){let hit=true;if(st.fl[m.to]&1){setFl(st,m.to,st.fl[m.to]&~1);hit=false}else hit=kill(m.to);if(hit&&mayStand(v,b[a],m.to)){kMove(st,us,a,m.to);u.flew=1}} /* Awakened: what it throws lives, on the square it hits, or where it was if that is not free */
    else if(m.captured){if(cs)cs=cs.filter(x=>x[1]!==st.id[a]);u.ammo=kRemove(st,us,a,true);if(st.fl[m.to]&1)setFl(st,m.to,st.fl[m.to]&~1);else kill(m.to)}
    else kMove(st,us,a,m.to);
    setCastle(st,[a,m.to]);setCd(st,us,2,st.cd[us].t)}
  else if(f==='Q'){const R=ringOf(v,m.from);const n=st.cd[us].t===0&&awk(st,m.from)?4:2;ringTurn(st,R,m.turn);if(st.trio)slotsTo(st,R.map((q,i)=>[q,R[(i+m.turn+8)%8]]));setCastle(st,R);setCd(st,us,st.cd[us].h,n)} /* t 4, 3: an Awakened one may turn again next turn */
  else if(f==='F'){st.fu[m.from]=1;st.fun[us]++;tg(st,FUK(m.from))}
  else if(f==='M'){u.own2=kRemove(st,us,m.from,true);const J=b[m.to],M=us==='w'?'M':'m';tp(st,J,m.to);tp(st,M,m.to);b[m.to]=M}
  else if(f==='f'){setWl(st,m.to,3+half1+(us==='b'?8:0),u);u.wp=m.to}
  else if(f==='z'){tg(st,VDK(m.to));st.vd[m.to]=1;const x=st.kx[us];if(x.t==='f')setKx(st,us,'n',x.n-1);else{if(!(x.r&1)){if(x.e)setKx(st,us,'e',0);setKx(st,us,'r',x.r+1);if(x.r===3)setKx(st,us,'n',0)}}}
  else if(f==='o'){kill(m.to)}
  else if(f==='p'){}
  else{
    const capSq=f==='e'?m.capSq:m.captured?m.to:-1;
    if(f==='J'){for(const q of m.caps){rod(q);const r=kRemove(st,them,q);u.caps.push(r);if(!jailed(st,u,us,r))bury(st,u,r);setDeath(st,q)}setCastle(st,m.caps)}
    else if(capSq>=0){rod(capSq);u.caps.push(kRemove(st,them,capSq));if(!jailed(st,u,us,u.caps[0]))bury(st,u,u.caps[0]);setDeath(st,capSq)}
    kMove(st,us,m.from,m.to,m.promo||m.piece);
    if(f==='k')kMove(st,us,m.to+1,m.to-1);else if(f==='q')kMove(st,us,m.to-2,m.to+1);
    if(m.piece==='K'){st.kw=m.to;if(st.trio)moveSlot(st,st.kx.w,m.to)}else if(m.piece==='k')st.kb=m.to;
    else if((m.piece==='X'||m.piece==='x')&&!st.nu[m.to]){const T=[m.from,...between(st,m,m.to)];setFr(st,us,st.fr[us].concat(T.filter(q=>!st.fr[us].includes(q))));if(awk(st,m.to))setFr2(st,us,st.fr2[us].concat(T.filter(q=>!st.fr2[us].includes(q))))} /* the wheel's trail burns */
    {const sh=shoreOf(v),far=us==='w'?sh:v.H-1-sh,rt=(m.to/v.W)|0,rf=(m.from/v.W)|0,inZ=r=>us==='w'?r<=2+sh:r>=v.H-3-sh; /* a Void piece entering the enemy's three back ranks (or promoting) becomes a Void Knight */
      if(m.promo&&st.ms[us].lv&&st.vd[m.to]===3){} /* an Awakened pawn stays so as it promotes */
      else if(st.vd[m.to]===1&&(rt===far&&rf!==far||inZ(rt)&&!inZ(rf))&&canAwk(st,us,typ(b[m.to]))){tg(st,VDK(m.to));st.vd[m.to]=3;tg(st,AWK(m.to));u.te.push([m.to,1]);u.awkn=1;setMs(st,us,'s',m.to+1)}
      else if(st.vd[m.to]===1&&(rt===far&&rf!==far||inZ(rt)&&!inZ(rf))){
        const cur=b[m.to],t2=typ(cur),o=OGT.indexOf(m.promo?'p':t2);
        if(o>0){if(t2!=='v'){const VK=us==='w'?'V':'v';tp(st,cur,m.to);tp(st,VK,m.to);b[m.to]=VK}st.og[m.to]=o;tg(st,OGK(m.to,o));u.vk=1}
      }
      if(b[m.to]===(us==='w'?'Ø':'ø')&&rt===far&&rf!==far&&!st.nu[m.to]){const X=us==='w'?'Ö':'ö';tp(st,b[m.to],m.to);tp(st,X,m.to);b[m.to]=X;u.crown=1} /* a draughtsman crowned */
      /* a Void Monarch's promoted piece takes the Void by itself, while there are fewer than 2; it can never become a Void Knight */
      if(m.promo&&!st.vd[m.to]&&typ(m.promo)!=='v'){const x=kof(st,us,'v');if(x&&x.l<3&&voidCount(st,us)<voidMax(st,us)){u.te.push([m.to,0]);st.vd[m.to]=2;tg(st,VDKv(m.to,2))}}}
    if(v.castling){const c=st.castle&v.CR[m.from]&v.CR[m.to];if(c!==st.castle){st.hl^=Z.lo[Z.castle+st.castle]^Z.lo[Z.castle+c];st.hh^=Z.hi[Z.castle+st.castle]^Z.hi[Z.castle+c];st.castle=c}}
  }
  if(u.rod){const own=q=>b[q]&&isW(b[q])===(us==='w')&&typ(b[q])!=='k',q=own(m.from)?m.from:own(m.to)?m.to:-1;if(q>=0){setFz(st,us,q,2,u);u.frz=q}} /* whoever hits an Awakened lightning rod is held for 2 turns */
  if(f==='c'&&typ(m.piece)==='ë'){const x=st.qx[us];if(awake(x)&&!x.a)setQx(st,us,{...x,a:1})} /* The Sacrifice */
  if(keg&&b[m.to]&&isW(b[m.to])===(us==='w')){u.kb=goOff(st,u,them,[m.to]);u.boom.eat=m.to} /* it stepped onto a barrel */
  if(kof(st,us,'n')&&PINS.includes(f)&&b[m.to]&&isW(b[m.to])===(us==='w')){ /* the Pincer King's side: what now stands between two of its pieces */
    const L=pinned(st,m.to,us);if(L.length){u.pinch=[];for(const q of L){const piece=b[q];let dead=false;
      if(st.fl[q]&1)setFl(st,q,st.fl[q]&~1);else dead=kill(q);u.pinch.push({sq:q,piece,dead})}
    setCastle(st,u.pinch.filter(x=>x.dead).map(x=>x.sq))}}
  if(u.sl.length)splitSlimes(st,u);u.sl=null;
  if(m.captured&&typ(m.piece)==='i')setStl(st,us,0); /* a kill lets the assassin vanish again */
  /* our vanished assassin: a turn used; after five it shows itself */
  const H=st.hid[us],inChain=st.chain>=0||st.ext>=0||st.cmd!==-1; /* moves inside a barbarian's streak (or an attack flag's second move) are one turn */
  if(H&&f!=='i'&&f!=='x'&&!inChain){const sq=f==='v'?m.to:H.sq;if(H.n<=1){setHid(st,us,null);reveal(st,us,sq,u,H.vd)}else setHid(st,us,{sq,n:H.n-1,seen:H.seen,vd:H.vd})}
  /* theirs dies if we landed on it, walled it in, or set its square alight */
  const E=st.hid[them];
  if(E&&(b[E.sq]||st.wl[E.sq]||st.fr[us].includes(E.sq))){u.bump=E;setHid(st,them,null);bury(st,u,[E.sq,them==='w'?'I':'i',0,0,0]);setDeath(st,E.sq);if(E.vd)setKx(st,them,'r',st.kx[them].r+1)}
  /* raised pieces of the side that moved lose a turn; at zero they fall */
  u.dz=u.fzs.length;
  if(st.nz[us]&&!inChain){
    const L=st.pl[us];
    for(let j=L.length-1;j>=0;j--){
      const s=L[j],d=st.life[s];if(!d||d===FOREVER||s===raised)continue;
      if(d<=1){u.dec.push([s,d,kRemove(st,us,s)]);setDeath(st,s)}
      else{u.dec.push([s,d,null]);tg(st,LK(s,d));st.life[s]=d-1;tg(st,LK(s,d-1))}
    }
  }
  if(st.tr.w.length||st.tr.b.length)springTraps(st,u,us);
  if(cs){u.laz=u.fzs.length;u.la=loosen(st,u,cs)}
  u.bt=u.te.length;
  if(st.mi.w||st.mi.b){if(st.mi[them]&&f!=='p'&&f!=='K'){const t=typ(m.piece);setMi(st,them,t==='e'?u[us==='w'?'miw':'mib']||'p':t)}lostMi(st)}
  if(st.epHashed)for(const s of st.ep){st.hl^=Z.lo[Z.ep+s];st.hh^=Z.hi[Z.ep+s]}
  if(f==='b'&&!st.trio){const step=m.to>m.from?v.W:-v.W,ep=[];for(let s=m.from+step;s!==m.to;s+=step)ep.push(s);st.ep=ep;st.epPawn=m.to}
  else{st.ep=NONE;st.epPawn=-1}
  st.half=(m.piece==='P'||m.piece==='p'||u.caps.length||u.ammo||u.bump||u.td.length||u.dragged||u.zap&&u.zap.length)?0:st.half+1;
  /* a barbarian's kill of an unguarded piece: it moves again (if it can), the turn stays; its rage grows */
  u.chain=st.chain;u.rage=st.rage;
  if(f==='K'){u.stay=true;st.epHashed=false;return u} /* the Void Army is called and the turn goes on */
  if(st.step){u.stay=true;st.epHashed=false;return u} /* one zombie of the horde has moved: the others come first */
  if(st.trio&&us==='w'){const x=kof(st,us,'v');if(x){ /* what its Void pieces kill counts at once, in either move of the turn */
    if(x.l===1&&x.r&1&&u.awk&&u.caps.length&&x.e<2)setKx(st,us,'e',x.e+1,x);
    if(!x.n&&u.vdc&&u.caps.length)setKx(st,us,'n',2,x)}}
  for(const c of['w','b']){const t=st.tired[c];if(t>=0&&(b[t]!==(c==='w'?'Y':'y'))){tg(st,TK(c,t));st.tired[c]=-1}} /* a worn-out barbarian taken or moved away */
  const yKill=f==='c'&&typ(m.piece)==='y'&&!st.nu[m.to],oc=st.chain,orage=st.rage;let next=-1;
  if(yKill){st.rage=(oc>=0?orage:0)+1;if(b[m.to]&&typ(b[m.to])==='y'&&!st.fz[m.to]&&!attacked(v,b,m.to,them,st.life)&&chainMoves(st,m.to,us,true).length>1)next=m.to}
  if(oc>=0)tg(st,CK(oc,orage));
  st.chain=next;st.rage=next>=0?st.rage:0;
  if(next>=0){tg(st,CK(next,st.rage));u.stay=true;st.epHashed=false;return u}
  if(st.ext>=0){tg(st,EXK(st.ext));st.ext=-1}
  /* an attack flag's capture: the flag is spent and the piece moves once more, without taking */
  if((f==='c'||f==='e'||f==='J')&&u.ext<0&&st.fl[m.to]&2&&!st.fz[m.to]&&b[m.to]&&isW(b[m.to])===(us==='w')){setFl(st,m.to,st.fl[m.to]&~2,u);st.ext=m.to;tg(st,EXK(m.to));u.stay=true;st.epHashed=false;return u}
  /* a commander's orders: after the call the first is due; after the first, the second; after that (or a stop) the turn ends */
  {const c0=st.cmd,ks=kingSq(st,us);let nc=-1;
    if(f==='G'){nc=-2;setKx(st,us,'r',3)}
    else if(c0===-2&&!(f==='p'&&m.from===ks)){const q='ncbehwuxJ'.includes(f)?m.to:f==='Y'&&(m.to===m.from||m.via===m.from)?m.to+m.via-m.from:m.from;nc=b[q]&&isW(b[q])===(us==='w')?q:-3} /* -3: the first piece left the board (or hides) */
    if(nc!==c0){if(c0!==-1)tg(st,CMK(c0));st.cmd=nc;if(nc!==-1)tg(st,CMK(nc))}
    if(nc!==-1){u.stay=true;st.epHashed=false;return u}}
  let fs=NONE;
  if(st.trio&&us==='w'){ /* the first of White's two moves is done: the turn stays */
    const g=u.cmd!==-1?'G':m.sw?'w':f,S=st.sb;fs=[g,S?S.f:''];
    if(!S&&st.full>1&&st.pl.b.length&&!(f==='p'&&u.cmd===-1&&u.ext<0)){
      const x=POWER[g]?kof(st,us,POWER[g]):null;setSb(st,{q:x?x.q:actor(st,us,m,u.aid),f:POWER[g]||g==='w'?g:''});u.stay=true;st.epHashed=false;return u}
    if(S)setSb(st,null);
  }
  /* the turn ends: a barbarian whose rampage ended is worn out for our next turn; last turn's weariness is over */
  {let tz=(u.chain>=0||u.ext>=0||yKill)?('opjd'.includes(f)?m.from:m.to):-1;if(tz>=0&&(b[tz]!==(us==='w'?'Y':'y')||awk(st,tz)))tz=-1;const ot=st.tired[us];if(ot!==tz){if(ot>=0)tg(st,TK(us,ot));st.tired[us]=tz;if(tz>=0)tg(st,TK(us,tz))}}
  const cs2=st.cn&&(st.fun[them]||st.sky[us])?chainsOf(st):null;
  if(st.fun[them]){blast(st,u,them);if(st.mi.w||st.mi.b)lostMi(st)}
  if(st.sky[us]){if(st.sky[us].n>1)setSky(st,us,{...st.sky[us],n:1});else{land(st,u,us);if(st.mi.w||st.mi.b)lostMi(st)}}
  if(cs2){u.lbz=u.fzs.length;u.lb=loosen(st,u,cs2);
    if(st.mi.w||st.mi.b)lostMi(st);if(st.epPawn>=0&&!b[st.epPawn]){st.ep=NONE;st.epPawn=-1}
    for(const h of['w','b']){const t=st.tired[h];if(t>=0&&b[t]!==(h==='w'?'Y':'y')){tg(st,TK(h,t));st.tired[h]=-1}}}
  /* the turn's end for the Void: frozen pieces thaw a turn, the call cools down, the first mark comes due, kills by Void pieces let the monarch mark again, phases change */
  if(st.fzn[us])for(const s of st.pl[us])if(st.fz[s]&&s!==u.frz&&!u.trz.includes(s))setFz(st,us,s,st.fz[s]-1,u);
  {const x=st.cd[us];if(x!==CD0)setCd(st,us,Math.max(0,x.h-1),x.t===3?0:Math.max(0,x.t-1))}
  if(st.wln[us]){const o=us==='b'?8:0;for(let s=0;s<v.N;s++){const x=st.wl[s];if(x&&!(x&WET)&&(x&8)===o&&s!==u.wp)setWl(st,s,(x&7)>1?x-1:0,u)}} /* our walls crumble a turn */
  if(st.trio){if(us==='w')for(const x of st.trio)if(x.q>=0)tickSlot(st,u,x,fs)}
  else{const x=st.kx[us];
    if(f==='L')setKx(st,us,'c',3);else if(x.c&&f!=='u')setKx(st,us,'c',x.c-1);
    if(x.t==='l'){if(x.n&&f!=='N')setKx(st,us,'n',x.n-1);if(x.r&&f!=='P')setKx(st,us,'r',x.r-1)}
    if((x.t==='e'&&f!=='E'||x.t==='s'&&f!=='X')&&x.r)setKx(st,us,'r',x.r-1);
    if(x.t==='h'&&x.r&&f!=='D'&&f!=='A')setKx(st,us,'r',x.r-1);
    if(x.t==='c'&&x.r&&u.cmd===-1)setKx(st,us,'r',x.r-1);
    if(x.t==='v'&&x.l!==2){if(m.sw){setKx(st,us,'d',x.d?0:1);setKx(st,us,'h',1)}else if(x.h)setKx(st,us,'h',0)}
    if(x.t==='v'&&x.l===1&&x.e&&!(x.r&1)&&f!=='z'){setKx(st,us,'e',x.e-1);if(!x.e){const q=voidNear(st,us,kingSq(st,us),y=>markable(st,y));if(q>=0&&voidCount(st,us)<voidMax(st,us)){tg(st,VDK(q));st.vd[q]=1;u.te.push([q,0]);setKx(st,us,'r',x.r+1);if(x.r===3)setKx(st,us,'n',0)}}}
    /* sealed: a Void Knight's kills (in the countdown field, once marked) unseal the monarch at two */
    if(x.t==='v'&&x.l===1&&x.r&1&&u.awk&&u.caps.length&&x.e<2)setKx(st,us,'e',x.e+1);
    if(x.t==='v'&&!x.n&&u.vdc&&(u.caps.length||u.bump))setKx(st,us,'n',2);
    if(x.t==='v'&&x.l===2&&x.e===3)setKx(st,us,'e',2);}
  if(st.ms[us].a)setMs(st,us,'a',st.ms[us].a-1); /* the Void Army has a turn less */
  if(st.ms[them].s)setMs(st,them,'s',0); /* they awakened it last turn: safe no longer */
  phaseOf(st,us,u);phaseOf(st,them,u);
  if(st.pz[them]>=0)setPz(st,them,-1); /* their crystals held for our turn: gone, and so is their fire */
  if(st.fr[them].length){setFr(st,them,st.fr2[them]);if(st.fr2[them].length)setFr2(st,them,NONE)}
  {const x=st.qx[them];if(x&&x.u<2){const q=x.u?0:eqAt(st,them),n=x.u?2:q>=0&&!shielded(v,b,q)&&attacked(v,b,q,us,st.life)?1:0;if(n!==x.u)setQx(st,them,{...x,u:n})}} /* The Vulnerability: attacked as its turn begins, alive as the next one does */
  if(us==='b')st.full++;
  st.turn=them;st.hl^=Z.lo[Z.side];st.hh^=Z.hi[Z.side];
  if(v.isle&&++st.pn%TIDE===0&&v.isle.n<4)sinkK(st,u);
  st.epHashed=st.ep.length>0&&epCapturable(st);
  if(st.epHashed)for(const s of st.ep){st.hl^=Z.lo[Z.ep+s];st.hh^=Z.hi[Z.ep+s]}
  return u;
}
/* ---------- The horde ----------
   12x12, White's own army in the middle, zombies (þ) from every edge. No black king. Black's turn is a single move (flag ~) in which every zombie steps
   once, nearest first (hordeStep), then the turn ends as usual and new ones climb out at the edges (hordeNext, known a turn ahead).
   All of it follows from the position and the seed (st.hz.s), so undoing, saving and the search agree. White wins once st.hz.n turns are over;
   it loses when its king cannot be saved, or when it has no move. A zombie with a defence flag (st.fl 1) wears armour: the first hit only breaks that.
   Level 3: what a zombie kills rises as another. */
const HORDE_ARMY=8,HZ=[null,{first:3,rate:.34,every:6,wave:1,arm:0},{first:4,rate:.4,every:6,wave:1,arm:1},{first:4,rate:.26,every:6,wave:1,arm:1}];
const hordeD=(st,q)=>{const v=st.v,W=v.W,x=q%W,y=(q/W)|0;let d=999;for(const s of st.pl.w){const a=Math.abs(s%W-x),c=Math.abs(((s/W)|0)-y),n=(a>c?a:c)*16+a+c;if(n<d)d=n}return d};
/* how many come at the end of turn n, and how many of those in armour */
function hordeCount(z,n){
  const L=HZ[z.lv],r=L.rate*(z.n<=15?1.15:z.n<=25?1:.7),w=n%L.every===0?n/L.every:0;if(n>=z.n)return[0,0];
  return[Math.floor(r*n)-Math.floor(r*(n-1))+(w?L.wave+(w/3|0):0),w?Math.min(L.arm*w,4):0];
}
/* the edge squares in the order in which turn n fills them */
function hordeEdge(v,z,n){
  const C=v.horde,k=z.s*4096+n;if(C.k===k)return C.L;
  if(!C.E){C.E=[];for(let q=0;q<v.N;q++){const x=q%v.W,y=(q/v.W)|0;if(!x||!y||x===v.W-1||y===v.H-1)C.E.push(q)}}
  const at=new Map(C.E.map(q=>[q,mix(z.s*31+n*7919+q*104729)>>>0]));C.k=k;return C.L=C.E.slice().sort((a,b)=>at.get(a)-at.get(b)||a-b);
}
/* where they will come out when this turn ends, as the board stands: [square, armour] */
function hordeNext(st){
  const z=st.hz,v=st.v,[n,arm]=hordeCount(z,st.full),out=[];if(!n)return out;
  for(const q of hordeEdge(v,z,st.full)){
    if(st.board[q]||st.wl[q]||st.hid.w&&st.hid.w.sq===q||st.sky.w&&st.sky.w.sq===q||st.fr.w.includes(q))continue;
    if(hordeD(st,q)<32||cheb(v,q,st.kw)<3)continue; /* never beside a piece of ours, nor two from the king */
    out.push([q,out.length<arm?1:0]);if(out.length===n)break;
  }
  return out;
}
/* one zombie's move, null to stand still: it bites the dearest piece it can reach, else it comes nearer to the nearest one.
   A king that could be taken was in check with no way out, so that never happens; a monarch that cannot die is struck at once a turn at most (royal) */
function hordeStep(st,s,royal){
  st.only=s;const L=gen0(st,false,false);st.only=-1;let best=null,bs=-1,near=null,nd=hordeD(st,s);
  for(const m of L){
    if(m.captured){
      if(typ(m.captured)==='k'&&(m.flag!=='d'||royal))continue;
      const x=(typ(m.captured)==='k'?50:PTS[typ(m.captured)])*256+m.to;if(x>bs){bs=x;best=m}
    }else if(m.flag==='n'&&!best){const d=hordeD(st,m.to);if(d<nd||d===nd&&near&&m.to<near.to){nd=d;near=m}}
  }
  return best||near;
}
function addZombie(st,q,arm){st.board[q]='þ';plAdd(st,'b',q);tp(st,'þ',q);st.id[q]=++st.nid;st.dat[q]=0;st.life[q]=0;if(arm)setFl(st,q,1)}
function makeHorde(st){
  const b=st.board,u={ops:[],hl:st.hl,hh:st.hh,nid:st.nid,ep:st.ep,epPawn:st.epPawn,epHashed:st.epHashed},hard=st.hz.lv>2;let royal=0;
  const go=st.pl.b.filter(s=>b[s]==='þ').map(s=>[hordeD(st,s),s,st.id[s]]).sort((x,y)=>x[0]-y[0]||x[1]-y[1]);
  for(const[,s0,id]of go){
    const s=st.id[s0]===id&&b[s0]==='þ'?s0:whereIs(st,'b',id);if(s<0||b[s]!=='þ')continue;
    const m=hordeStep(st,s,royal);if(!m)continue;if(m.flag==='d')royal=1;
    st.step=1;const x=makeK(st,m);st.step=0;u.ops.push([0,m,x]);
    if(hard&&x.caps.length&&b[m.to]==='þ'&&st.id[m.to]===id&&!b[m.from]&&!st.wl[m.from]){kMove(st,'b',m.to,m.from);addZombie(st,m.to,0);u.ops.push([1,m.from,m.to])} /* the bitten rises where it fell */
  }
  const new_=hordeNext(st),p=mv(0,0,'þ',null,'p');u.ops.push([0,p,makeK(st,p)]);
  for(const[q,arm]of new_)if(!b[q]){addZombie(st,q,arm);u.ops.push([2,q])}
  return u;
}
function unmakeHorde(st,u){
  const b=st.board,off=q=>{plRemove(st,'b',q);b[q]=null;st.id[q]=0;st.fl[q]=0};
  for(let i=u.ops.length-1;i>=0;i--){const[k,a,x]=u.ops[i];if(!k)unmakeK(st,a,x);else if(k===2)off(a);else{off(x);kBack(st,'b',x,a,'þ')}}
  st.hl=u.hl;st.hh=u.hh;st.nid=u.nid;st.ep=u.ep;st.epPawn=u.epPawn;st.epHashed=u.epHashed;
}
function hordeEnd(st){return st.v.horde&&st.turn==='w'&&st.full>st.hz.n?{winner:'w',reason:'dawn'}:null}
/* the first position: an army of ours in the middle, the first zombies at the edges. o: {king, ms, lv, n, seed} */
function hordeStart(back,front,o){
  const v=VARIANTS.horde,a=startFrom(VARIANTS.kclassic,back,front,back,front,{w:o.king,b:'k',mw:o.ms}).split(' '),R=a[0].split('/'),x=(a[6]||'').split(';').map((t,i)=>i===10||i===31?t.split(',').filter(y=>y[0]==='w').join(','):t);
  while(x.length<32)x.push('');x[32]=`${o.seed}:${o.lv}:${o.n}`;
  const wide=r=>'2'+r+'2',st=fromFEN(['12/12/12/12/12',wide(R[6]),wide(R[7]),'12/12/12/12/12'].join('/')+' w - - 0 1 '+x.join(';'),v);
  let n=0;for(const q of hordeEdge(v,st.hz,0)){if(hordeD(st,q)<48)continue;addZombie(st,q,0);if(++n>=HZ[o.lv].first)break}
  return toFEN(st);
}
function evalHorde(st){
  const v=st.v,b=st.board,W=v.W,k=st.kw;let sc=0,g=0;
  for(const s of st.pl.w){const t=typ(b[s]);if(t==='k')continue;sc+=PV[t]+(st.vd[s]?30:0)+(st.vd[s]===3?awkWorth(t):0)-(st.life[s]&&st.life[s]!==FOREVER?PV[t]>>1:0);if(cheb(v,s,k)===1)g++}
  sc+=14*Math.min(5,g);let near=0;
  for(const s of st.pl.b){const d=cheb(v,s,k);sc-=130+(st.fl[s]?70:0)-(st.fz[s]?20:0)+(d<5?(5-d)*14:0);if(d<=2)near++}
  if(!shell(b,'w'))sc-=near*near*12;
  {const x=k%W,y=(k/W)|0,e=Math.min(x,W-1-x,y,v.H-1-y);sc-=e<2?40*(2-e):0}
  return st.turn==='w'?sc:-sc;
}

/* the water rises on a kingdom board: the next ring goes under for good. No second life, no split, no bond pulled along, and nothing is left to raise */
function sinkK(st,u){
  const v=st.v,b=st.board,wet=v.isle.ring;u.v=v;u.sunk=[];u.sk=[];
  for(const q of wet){
    const p=b[q];if(p&&p!=='K'&&p!=='k'){const c=isW(p)?'w':'b';u.sunk.push([q,p]);if(st.tired[c]===q){tg(st,TK(c,q));st.tired[c]=-1}u.sk.push([c,kRemove(st,c,q,true)])}
    for(const c of['w','b']){const H=st.hid[c];if(H&&H.sq===q){u.sunk.push([q,c==='w'?'I':'i']);setHid(st,c,null)}if(st.tr[c].includes(q))setTr(st,c,st.tr[c].filter(x=>x!==q))}
    setWl(st,q,WET,u);
  }
  setCastle(st,wet);if(st.epPawn>=0&&!b[st.epPawn]){st.ep=NONE;st.epPawn=-1}
  st.v=v.isle.lv[v.isle.n+1];if(st.mi.w||st.mi.b)lostMi(st);phaseOf(st,'w',u);phaseOf(st,'b',u);
}
/* one of three kings at the end of White's turn; fs: the powers used in its two moves */
function tickSlot(st,u,x,fs){
  const no=(...L)=>!L.some(f=>fs.includes(f)),set=(k,n)=>setKx(st,'w',k,n,x);
  if(x.t==='l'){if(!no('L'))set('c',3);else if(x.c)set('c',x.c-1);if(x.n&&no('N'))set('n',x.n-1);if(x.r&&no('P'))set('r',x.r-1)}
  else if((x.t==='e'&&no('E')||x.t==='s'&&no('X')||x.t==='h'&&no('D','A')||x.t==='c'&&no('G'))&&x.r)set('r',x.r-1);
  else if(x.t==='v'){
    if(x.c&&no('u'))set('c',x.c-1);
    if(x.l!==2){if(!no('w')){set('d',x.d?0:1);set('h',1)}else if(x.h)set('h',0)}
    else if(x.e===3)set('e',2);
    if(x.l===1&&x.e&&!(x.r&1)){set('e',x.e-1);if(!x.e){const q=voidNear(st,'w',x.q,y=>markable(st,y));if(q>=0&&voidCount(st,'w')<voidMax(st,'w')){tg(st,VDK(q));st.vd[q]=1;u.te.push([q,0]);if(x.r)set('n',0);set('r',x.r+1)}}}
  }
}
function unmakeK(st,m,u){
  if(u.ops)return unmakeHorde(st,u);
  if(u.m2)m=u.m2;
  const b=st.board,f=m.flag;
  if(!u.stay){st.turn=other(st.turn);if(st.turn==='b')st.full--;if(st.v.isle)st.pn--}
  if(u.sk){st.v=u.v;for(let j=u.sk.length-1;j>=0;j--)kRestore(st,u.sk[j][0],u.sk[j][1])}
  st.chain=u.chain;st.rage=u.rage;st.tired.w=u.tw;st.tired.b=u.tb;st.ext=u.ext;st.cmd=u.cmd;st.pz.w=u.pzw;st.pz.b=u.pzb;st.fr.w=u.frw;st.fr.b=u.frb;st.fr2.w=u.f2w;st.fr2.b=u.f2b;st.ms.w=u.msw;st.ms.b=u.msb;
  const us=st.turn,them=other(us);
  const unmark=(hi,lo)=>{for(let j=hi-1;j>=lo;j--)st.vd[u.te[j][0]]=u.te[j][1]};unmark(u.te.length,u.bt); /* marks made before a blast or a death come off after it is undone */
  for(let j=u.wls.length-1;j>=0;j--){const[sq,o]=u.wls[j],n=st.wl[sq];if(n)st.wln[wlOf(n)]--;if(o)st.wln[wlOf(o)]++;st.wl[sq]=o}
  st.mi.w=u.miw;st.mi.b=u.mib;st.qx.w=u.qw;st.qx.b=u.qb;st.cd.w=u.cdw;st.cd.b=u.cdb;
  const thaw=(hi,lo)=>{for(let j=hi-1;j>=lo;j--){const[sq,o,c]=u.fzs[j],n=st.fz[sq];st.fz[sq]=o;if(!n&&o)st.fzn[c]++;else if(n&&!o)st.fzn[c]--}};
  let hi=u.fzs.length;if(u.lb){thaw(hi,u.lbz);unblast(st,u.lb);hi=u.lbz}
  if(u.ld){thaw(hi,u.lz);unland(st,u);hi=u.lz}
  if(u.bl){thaw(hi,u.bz);unblast(st,u.bl);hi=u.bz}
  if(u.la){thaw(hi,u.laz);unblast(st,u.la);hi=u.laz}
  thaw(hi,u.dz);st.sky.w=u.skw;st.sky.b=u.skb;
  for(let j=u.td.length-1;j>=0;j--)kRestore(st,u.td[j][0],u.td[j][1]);
  for(const q of u.tks)st.tk[q]=0;
  for(let j=u.rv.length-1;j>=0;j--)unrevert(st,u.rv[j]);
  st.tr.w=u.trw;st.tr.b=u.trb;
  for(let j=u.dec.length-1;j>=0;j--){const d=u.dec[j];if(d[2])kRestore(st,us,d[2]);st.life[d[0]]=d[1]}
  thaw(u.dz,0); /* held before the raised ones fell: undone once those stand again */
  if(u.kb&&f==='x')unblast(st,u.kb); /* a hidden assassin showed itself before the barrel went off, any other after */
  if(u.rev>=0){plRemove(st,us,u.rev);b[u.rev]=null;st.id[u.rev]=0;st.vd[u.rev]=0}
  for(let j=u.sp.length-2;j>=0;j-=2){const q=u.sp[j];plRemove(st,u.sp[j+1],q);b[q]=null;st.id[q]=0}
  if(u.kb&&f!=='x')unblast(st,u.kb);
  unmark(u.bt,0);
  if(st.trio){st.sb=u.sb3;for(let i=0;i<u.k3.length;i++)Object.assign(st.trio[i],u.k3[i])}else{Object.assign(st.kx.w,u.kxw);Object.assign(st.kx.b,u.kxb)}
  st.jl.w=u.jw;st.jl.b=u.jb;st.hid.w=u.hw;st.hid.b=u.hb;st.stl.w=u.sw;st.stl.b=u.sb;
  if(f==='a'||f==='C')st.dat[m.from]=u.odat;
  else if(f==='i'||f==='S')kRestore(st,us,u.hide);
  else if(f==='v'){}
  else if(f==='x')kRestore(st,them,u.caps[0]);
  else if(f==='o'){if(u.caps.length)kRestore(st,them,u.caps[0])}
  else if(f==='d'){if(u.own)kRestore(st,us,u.own);if(u.sac)kRestore(st,them,u.sac)}
  else if(f==='j'){}
  else if(f==='u')kBack(st,us,m.from,m.to,m.piece);
  else if(f==='z')st.vd[m.to]=0;
  else if(f==='p'){}
  else if(f==='f'||f==='D'||f==='A'||f==='B'||f==='G'||f==='T'||f==='E'||f==='K'){}
  else if(f==='X')kSwap(st,us,m.to,m.from);
  else if(f==='Y')kSwap(st,isW(b[m.to])?'w':'b',m.to,m.via);
  else if(f==='V'){for(let i=m.perm.length-2;i>=0;i-=2)kSwap(st,them,m.perm[i],m.perm[i+1])}
  else if(f==='O'){st.nu[m.to]=0;st.nun--;if(u.nul.fu){st.fu[m.to]=1;st.fun[them]++}st.dat[m.to]=u.nul.dat}
  else if(f==='Z'){for(let j=u.zap.length-1;j>=0;j--)kRestore(st,u.zap[j][0],u.zap[j][1])}
  else if(f==='l'){if(u.ammo){for(const x of u.caps)kRestore(st,them,x);kRestore(st,us,u.ammo)}else{if(u.flew||!m.captured)kBack(st,us,m.via,m.to,b[m.to]);for(const x of u.caps)kRestore(st,them,x)}}
  else if(f==='Q')ringTurn(st,ringOf(st.v,m.from),-m.turn);
  else if(f==='M'){b[m.to]=m.piece;kRestore(st,us,u.own2)}
  else if(f==='H'){const q=b[m.to];kBack(st,isW(q)?'w':'b',m.via,m.to,q)}
  else if(f==='U'){plRemove(st,us,m.to);b[m.to]=null;st.id[m.to]=0;st.dat[m.to]=0}
  else if(f==='F'){st.fu[m.from]=0;st.fun[us]--}
  else if(f==='s'){st.shot[us][m.to]=u.shot0;if(u.caps.length)kRestore(st,them,u.caps[0])}
  else if(f==='r'){plRemove(st,us,m.to);b[m.to]=null;st.id[m.to]=0;st.dat[m.to]=0;st.life[m.to]=0;st.nz[us]--;kRestore(st,them,u.caps[0])}
  else if(f==='g'){plRemove(st,us,m.to);b[m.to]=null;st.id[m.to]=0;st.dat[m.to]=0;st.life[m.to]=0;st.nz[us]--}
  else if(f==='P'){}
  else if(f==='t'||f==='W'||f==='N'||f==='R'){for(let j=u.caps.length-1;j>=0;j--)kRestore(st,them,u.caps[j])}
  else if(f==='m'){if(m.sum[2]>=0)kBack(st,us,m.sum[2],m.sum[3],b[m.sum[3]]);kBack(st,us,m.sum[0],m.sum[1],b[m.sum[1]])}
  else{
    if(f==='k')kBack(st,us,m.to+1,m.to-1,b[m.to-1]);else if(f==='q')kBack(st,us,m.to-2,m.to+1,b[m.to+1]);
    if(u.vk)st.og[m.to]=0;
    kBack(st,us,m.from,m.to,m.piece);
    for(let j=u.caps.length-1;j>=0;j--)kRestore(st,them,u.caps[j]);
    if(m.piece==='K')st.kw=m.from;else if(m.piece==='k')st.kb=m.from;
  }
  for(let j=u.gr.length-1;j>=0;j--)st.grave[u.gr[j][0]]=u.gr[j][1];
  st.castle=u.castle;st.ep=u.ep;st.epPawn=u.epPawn;st.half=u.half;st.hl=u.hl;st.hh=u.hh;st.epHashed=u.epHashed;st.death=u.death;st.nid=u.nid;
  if(st.trio)useK(st,null);
  if(u.flc)st.fl.set(u.flc); /* war flags come back as they were */
}
function make(st,m){
  if(st.v.kd)return makeK(st,m);
  const v=st.v,Z=v.Z,N=v.N,b=st.board,us=st.turn,them=other(us);
  const u={castle:st.castle,ep:st.ep,epPawn:st.epPawn,half:st.half,hl:st.hl,hh:st.hh,epHashed:st.epHashed};
  let a=st.hl,h=st.hh,i;
  const capSq=m.flag==='e'?m.capSq:m.captured?m.to:-1;
  if(capSq>=0){plRemove(st,them,capSq);i=PI[m.captured]*N+capSq;a^=Z.lo[i];h^=Z.hi[i];b[capSq]=null}
  plMove(st,us,m.from,m.to);
  const np=m.promo||m.piece;
  i=PI[m.piece]*N+m.from;a^=Z.lo[i];h^=Z.hi[i];
  i=PI[np]*N+m.to;a^=Z.lo[i];h^=Z.hi[i];
  b[m.to]=np;b[m.from]=null;
  if(m.flag==='k'||m.flag==='q'){
    const rf=m.flag==='k'?m.to+1:m.to-2,rt=m.flag==='k'?m.to-1:m.to+1,R=b[rf];
    b[rt]=R;b[rf]=null;plMove(st,us,rf,rt);
    i=PI[R]*N+rf;a^=Z.lo[i];h^=Z.hi[i];i=PI[R]*N+rt;a^=Z.lo[i];h^=Z.hi[i];
  }
  if(m.piece==='K')st.kw=m.to;else if(m.piece==='k')st.kb=m.to;
  if(v.castling){const c=st.castle&v.CR[m.from]&v.CR[m.to];if(c!==st.castle){a^=Z.lo[Z.castle+st.castle]^Z.lo[Z.castle+c];h^=Z.hi[Z.castle+st.castle]^Z.hi[Z.castle+c];st.castle=c}}
  if(st.epHashed)for(const s of st.ep){a^=Z.lo[Z.ep+s];h^=Z.hi[Z.ep+s]}
  if(m.flag==='b'){
    const step=m.to>m.from?v.W:-v.W,ep=[];for(let s=m.from+step;s!==m.to;s+=step)ep.push(s);
    st.ep=ep;st.epPawn=m.to;
  }else{st.ep=NONE;st.epPawn=-1}
  st.half=(m.piece==='P'||m.piece==='p'||m.captured)?0:st.half+1;
  if(us==='b')st.full++;
  st.turn=them;a^=Z.lo[Z.side];h^=Z.hi[Z.side];
  if(v.isle&&++st.pn%TIDE===0&&v.isle.n<4){ /* the water rises: the next ring goes under with what stands on it (a king there makes the move illegal) */
    u.v=v;u.sunk=[];
    for(const q of v.isle.ring){const p=b[q];if(!p||p==='K'||p==='k')continue;u.sunk.push([q,p]);plRemove(st,isW(p)?'w':'b',q);b[q]=null;i=PI[p]*N+q;a^=Z.lo[i];h^=Z.hi[i]}
    if(st.castle){a^=Z.lo[Z.castle+st.castle]^Z.lo[Z.castle];h^=Z.hi[Z.castle+st.castle]^Z.hi[Z.castle];st.castle=0}
    if(st.epPawn>=0&&!b[st.epPawn]){st.ep=NONE;st.epPawn=-1}
    st.v=v.isle.lv[v.isle.n+1];
  }
  st.epHashed=st.ep.length>0&&epCapturable(st);
  if(st.epHashed)for(const s of st.ep){a^=Z.lo[Z.ep+s];h^=Z.hi[Z.ep+s]}
  st.hl=a;st.hh=h;
  return u;
}
function unmake(st,m,u){
  if(st.v.kd)return unmakeK(st,m,u);
  const b=st.board;
  if(st.v.isle){st.pn--;if(u.sunk){st.v=u.v;for(let j=u.sunk.length-1;j>=0;j--){const[q,p]=u.sunk[j];b[q]=p;plAdd(st,isW(p)?'w':'b',q)}}}
  st.turn=other(st.turn);if(st.turn==='b')st.full--;
  const us=st.turn,them=other(us);
  st.castle=u.castle;st.ep=u.ep;st.epPawn=u.epPawn;st.half=u.half;st.hl=u.hl;st.hh=u.hh;st.epHashed=u.epHashed;
  b[m.from]=m.piece;b[m.to]=null;plMove(st,us,m.to,m.from);
  if(m.flag==='k'||m.flag==='q'){
    const rf=m.flag==='k'?m.to+1:m.to-2,rt=m.flag==='k'?m.to-1:m.to+1;
    b[rf]=b[rt];b[rt]=null;plMove(st,us,rt,rf);
  }
  const capSq=m.flag==='e'?m.capSq:m.captured?m.to:-1;
  if(capSq>=0){b[capSq]=m.captured;plAdd(st,them,capSq)}
  if(m.piece==='K')st.kw=m.from;else if(m.piece==='k')st.kb=m.from;
}
/* pass the turn (search only) */
function makeNull(st){
  const Z=st.v.Z,u={ep:st.ep,epPawn:st.epPawn,hl:st.hl,hh:st.hh,epHashed:st.epHashed,fr:null},o=other(st.turn);
  if(st.v.kd&&st.fr[o].length){u.fr=st.fr[o];u.f2=st.fr2[o];setFr(st,o,u.f2);if(u.f2.length)setFr2(st,o,NONE)} /* fire lasts the turn that is passed */
  let a=st.hl,h=st.hh;
  if(st.epHashed)for(const s of st.ep){a^=Z.lo[Z.ep+s];h^=Z.hi[Z.ep+s]}
  st.ep=NONE;st.epPawn=-1;st.epHashed=false;
  st.turn=other(st.turn);a^=Z.lo[Z.side];h^=Z.hi[Z.side];
  st.hl=a;st.hh=h;
  if(st.v.isle)st.pn++;
  return u;
}
function unmakeNull(st,u){if(st.v.isle)st.pn--;if(u.fr){st.fr[st.turn]=u.fr;st.fr2[st.turn]=u.f2}st.turn=other(st.turn);st.ep=u.ep;st.epPawn=u.epPawn;st.hl=u.hl;st.hh=u.hh;st.epHashed=u.epHashed}
function legalMoves(st,bot){
  const us=st.turn;if(st.trio){const L=gen(st,false,bot).filter(m=>m.flag!=='V'||(m.perm=reversal(st,m.from,st.salt)));if(!L.length){const m=waits(st);if(m)L.push(m)}return L}
  const out=[],nt=st.noT;st.noT=1; /* the other side's traps are unknown to the mover: the list must not tell of them */
  for(const m of gen(st,false,bot)){if(m.flag==='V'){m.perm=reversal(st,m.from,st.salt);if(m.perm)out.push(m);continue}const u=make(st,m);if(!unsafe(st,us))out.push(m);unmake(st,m,u)}
  if(out.length===1&&out[0].flag==='K')out.pop(); /* the call is not a turn: something must be left to play after it */
  if(!out.length){const m=waits(st);if(m)out.push(m)}
  st.noT=nt;return out;
}
/* no move is left: with an anvil about to come down, that is the turn (it may even answer a check); held still by a decree, and not in check, the turn
   is passed. Either is a king's pass (p). null: mate or stalemate as usual */
function waits(st){
  const us=st.turn;if(!st.v.kd||st.ext>=0||st.chain>=0||st.cmd!==-1)return null;
  if(st.trio){if(!st.pl[us].length)return null;const q=Math.min(...st.pl[us]);return mv(q,q,st.board[q],null,'p')} /* nothing to move: the turn is passed */
  if(!(st.sky[us]&&st.sky[us].n===1)&&!(st.fzn[us]&&(st.kx.w.t==='e'||st.kx.b.t==='e')&&!inCheck(st)))return null;
  const ks=kingSq(st,us),m=mv(ks,ks,st.board[ks],null,'p'),nt=st.noT;st.noT=1;const u=make(st,m),bad=unsafe(st,us);unmake(st,m,u);st.noT=nt;return bad?null:m;
}
function insufficient(st){
  if(st.trio||st.v.horde)return false;
  const v=st.v,minors=[];let aid=false; /* a magnet or a barrel cannot mate alone, but may help a minor piece to */
  for(let s=0;s<v.N;s++){const p=st.board[s];if(!p)continue;const t=typ(p);
    if(t==='k'||t==='a'||t==='u')continue;if(t==='g'||t==='d'||t==='ï'){aid=true;continue}if('prqczswylivtmjefoxçëæü'.includes(t))return false;minors.push({t,s})}
  if(v.kd&&(st.jl.w||st.jl.b||st.sky.w||st.sky.b||st.hid.w||st.hid.b||voidL1(st.board,'w')||voidL1(st.board,'b')))return false;
  const lum=c=>v.kd&&st.kx[c].t==='l'&&!st.kx[c].d; /* Brilliance still to spend: with a minor piece it can mate */
  if(minors.length&&(lum('w')||lum('b')))return false;
  if(aid&&minors.length)return false;
  if(minors.length<=1)return true;
  /* only bishops, all on one colour of square */
  if(minors.every(m=>m.t==='b')){const c=minors.map(m=>(rowOf(v,m.s)+colOf(v,m.s))&1);return c.every(x=>x===c[0])}
  return false;
}
/* Can this side still mate at all? Used when the other side runs out of time. */
function canMate(st,c){
  if(st.trio)return st.pl[c].length>0;
  let n=0,b=0;
  if(st.v.kd&&(st.jl[c]||st.hid[c]||st.sky[c]||voidL1(st.board,c)))return true;
  for(const p of st.board){if(!p||(c==='w')!==isW(p))continue;const t=typ(p);if('prqczswylivtmjefoxçëæü'.includes(t))return true;if(t==='n'||t==='h'||t==='ø'||t==='ö')n++;if(t==='b')b++}
  return n+b>=(st.v.kd&&st.kx[c].t==='l'&&!st.kx[c].d?1:2);
}
function san(st,m,legal){
  {const m2=sprung(st,m);if(m2)m=m2}
  const v=st.v;let s;
  const nm=q=>sqName(v,q),L=typ(m.piece).toUpperCase();
  if(m.flag==='~')return'~';
  if(m.flag==='k')s='O-O';
  else if(m.flag==='J')s=L+nm(m.from)+m.path.map(q=>'x'+nm(q)).join('');
  else if(m.flag==='C')s=`${L}${nm(m.from)}~${nm(m.to)}`;
  else if(m.flag==='q')s='O-O-O';
  else if(m.flag==='a')s=`${L}${nm(m.from)}~${nm(m.to)}`;
  else if(m.flag==='s')s=`${L}${nm(m.from)}*${nm(m.to)}`;
  else if(m.flag==='g')s=`${L}${nm(m.from)}^${nm(m.to)}`;
  else if(m.flag==='i')s=`${L}${nm(m.from)}(h)`;
  else if(m.flag==='v')s=`${L}(h)`;
  else if(m.flag==='x')s=`${L}(h)x${nm(m.to)}`;
  else if(m.flag==='o')s=`${L}${nm(m.from)}!x${nm(m.to)}`;
  else if(m.flag==='p')s=`${L}${nm(m.from)}(z)`;
  else if(m.flag==='j')s=`${L}${nm(m.from)}x~${nm(m.to)}`;
  else if(m.flag==='u')s=`${L}${nm(m.from)}@${nm(m.to)}`;
  else if(m.flag==='K')s='K**';
  else if(m.flag==='d')s=`${L}${nm(m.from)}xx${nm(m.to)}`;
  else if(m.flag==='z')s=`K${nm(m.from)}%${nm(m.to)}`;
  else if(m.flag==='f')s=`K^${nm(m.to)}`;
  else if(m.flag==='D'||m.flag==='A')s=`K${m.flag==='D'?'!':'*'}${nm(m.to)}`;
  else if(m.flag==='G')s='K=G';
  else if(m.flag==='T')s=`T${nm(m.from)}(t)`;
  else if(m.flag==='M')s=`J${nm(m.from)}&${nm(m.to)}`;
  else if(m.flag==='H')s=`G${nm(m.from)}~${nm(m.via)}>${nm(m.to)}`;
  else if(m.flag==='F')s=`D${nm(m.from)}(f)`;
  else if(m.flag==='U')s=`K+${m.put.toUpperCase()}${nm(m.to)}`;
  else if(m.flag==='S')s=`F${nm(m.from)}^^${nm(m.to)}`;
  else if(m.flag==='X')s=`K@${nm(m.to)}`;
  else if(m.flag==='Y')s=`Ë:${nm(m.to)}=${nm(m.via)}`;
  else if(m.flag==='V')s='Ë@@';
  else if(m.flag==='O')s=`Ë%${nm(m.to)}`;
  else if(m.flag==='Z')s=`Ë||${nm(m.to)},${nm(m.via)}`;
  else if(m.flag==='l')s=`Æ${nm(m.from)}:${typ(st.board[m.via])==='p'?'':typ(st.board[m.via]).toUpperCase()}${nm(m.via)}${m.captured?'x':'>'}${nm(m.to)}`;
  else if(m.flag==='Q')s=`Ü${nm(m.from)}@${m.turn>0?'+':''}${m.turn}`;
  else if(m.flag==='E')s='K:'+typ(st.board[m.to]).toUpperCase();
  else if(m.flag==='W')s='K&'+(m.capSq>=0?nm(m.capSq)+',':'')+nm(m.to);
  else if(m.flag==='N')s=`K/${nm(m.to)}`;
  else if(m.flag==='R')s=`K-${nm(m.to)}`;
  else if(m.flag==='P')s=`K[${nm(m.to)}]`;
  else if(m.flag==='L')s=`K>${nm(m.to)}`;
  else if(m.flag==='B')s=`${L==='P'?nm(m.from)[0]:L}~${nm(m.to)}`;
  else if(m.flag==='t')s=`${L}/`+(m.capSq>=0?`${nm(m.capSq)},`:'')+nm(m.to);
  else if(m.flag==='h'||m.flag==='w')s=`${L}${nm(m.from)}>${nm(m.to)}`;
  else if(m.flag==='m'){const q=[[m.sum[0],m.sum[1]]];if(m.sum[2]>=0)q.push([m.sum[2],m.sum[3]]);s='S@'+q.map(([a,b])=>typ(st.board[a]).toUpperCase()+nm(a)+'>'+nm(b)).join(',')}
  else{
    const t=typ(m.piece);
    if(t==='p'){s=(m.captured?FILES[colOf(v,m.from)]+'x':colOf(v,m.from)!==colOf(v,m.to)?nm(m.from)+'-':'')+sqName(v,m.to)+(m.promo?'='+m.promo.toUpperCase():'')}
    else{
      s=t.toUpperCase();
      const amb=legal.filter(o=>o.piece===m.piece&&o.to===m.to&&o.from!==m.from&&!SPEC[o.flag]);
      if(amb.length){
        const sameFile=amb.some(o=>colOf(v,o.from)===colOf(v,m.from)),sameRank=amb.some(o=>rowOf(v,o.from)===rowOf(v,m.from));
        s+=!sameFile?FILES[colOf(v,m.from)]:!sameRank?String(v.H-rowOf(v,m.from)):sqName(v,m.from);
      }
      s+=(m.captured?'x':'')+sqName(v,m.to);
    }
  }
  const u=make(st,m);const chk=inCheck(st);const mate=chk&&legalMoves(st).length===0;unmake(st,m,u);
  if(u.pinch)s+='(n)x'+u.pinch.map(x=>nm(x.sq)).join(',');
  if(u.trap)s+=u.trap.dead?'(t)x':'(t)';
  if(u.crown)s+='='+(st.turn==='w'?'Ö':'ö').toUpperCase();
  if(u.drag)s+='(c)x';
  if(u.boom)s+='(b)';
  if(u.land)s+=u.land.back?'(s)':u.land.hit?'(s)x':'(s)';
  return s+(mate?'#':chk?'+':'');
}

/* ---------- Evaluation ---------- */
const PV={p:100,n:320,b:330,r:500,q:900,k:0,a:300,c:450,z:340,s:420,u:70,w:250,y:300,l:420,i:460,v:650,t:290,m:370,j:85,g:260,d:170,e:360,f:330,o:390,h:330,x:350,'{':90,ç:310,ø:240,ö:430,ë:520,æ:330,ï:230,ü:330,þ:180};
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
      /* minor pieces left on the back rank are undeveloped */
      pst.n.push(Math.round(15-cen*28)-(fromBack===0?18:0));
      pst.b.push(Math.round(8-cen*12)-(fromBack===0?18:0));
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
  /* hired units borrow the closest table */
  const T=v.pst;if(!T.a){T.a=T.b;T.c=T.n;T.z=T.n;T.s=T.q;T.u=T.p;T.w=T.p;T.y=T.n;T.l=T.n;T.i=T.n;T.v=T.n;T.t=T.b;T.m=T.n;T.j=T.u;T.g=T.n;T.d=T.b;T.e=T.n;T.f=T.n;T.o=T.b;T.h=T.b;T.x=T.n;T['{']=new Array(N).fill(0);T.ç=T.n;T.ë=T.n;T.æ=T.n;T.ü=T.n;T.ï=T.b;T.ö=T.b;T.þ=T.n;T.ø=T.b.map((x,s)=>x+Math.round(60*Math.pow((H-1-((s/W)|0))/(H-1),2)))}
}
const VOID_LIFE=1000;
/* for the bot: an Awakened piece over its plain self (its power and its second life), and a side's Void Army, still to be called or on the march */
const awkWorth=t=>90+(PV[t]>>1);
function armyWorth(st,c){const m=st.ms[c];if(!m.a)return m.u?0:120;let n=0;for(const s of st.pl[c])if(st.vd[s]!==3&&awkB(st.board,s))n++;return 14*n*m.a}
/* what an Equinox still has in hand: uses left, how near it is to waking, and to The Zero */
function qxWorth(x){let t=35*x.p+70*x.g+25*x.n;if(x.z)return t;t+=(x.p<2?25:0)+(x.g?0:25)+(x.n<2?25:0)+(x.u===2?15:0);if(awake(x))t+=60+(x.a?70:0)+(x.u===2?25:0);return t}
/* three kings: what counts is how much of each army is left, so a trade is good for the larger one; no king to hide. Near the end the hunters close in */
const TRIO_K=400,KWORTH={k:320,p:430,m:430,h:460,c:480,o:360,e:480,s:380,n:560,j:430};
function slotWorth(st,x){
  if(x.t==='l')return 340+(x.h?0:140)+(x.d?0:230)+(x.n?0:25)+(x.c?0:15)+(x.r?0:10);
  if(x.t==='s')return KWORTH.s+35*x.n;
  if(x.t==='j'){let t=KWORTH.j+25*(3-Math.min(3,x.r));for(const y of st.jl.w)t+=Math.round(PV[y]*.5);return t}
  if(x.t==='v'){if(x.l===3)return 320;let t=x.l===1?440:1050,nk=0;const H=st.v.H;
    for(const s of st.pl.w)if(st.vd[s]){const ad=H-1-((s/st.v.W)|0);if(st.board[s]==='V'||st.vd[s]===3){nk++;t+=(x.l===1?200+60*Math.min(2,x.r&1?x.e:0):100)+(st.vd[s]===3?awkWorth(typ(st.board[s])):0)}else if(x.l===1)t+=30+ad*ad*4}
    if(x.l===2&&nk===1)t+=150;return t}
  return KWORTH[x.t]||320;
}
/* a side without kings has lost: what the kings it still has are worth beyond their own strength, and how safe each stands: friends beside it, enemies near */
const TRIO_LEFT={w:[0,-700,-250,0],b:[0,-600,0]};
function trioGuard(st,own,foe,K,left){
  const b=st.board,v=st.v;let n=0,t=0;
  for(const s of own)if(b[s]===K){n++;let f=0;for(const q of v.KG[s])if(b[q]&&isW(b[q])===(K==='K'))f++;
    t+=9*Math.min(5,f);for(const q of foe){const d=cheb(v,q,s);if(d<4)t-=(b[q]==='p'||b[q]==='P'?6:16)*(4-d)}}
  return left[Math.min(n,left.length-1)]+(n===1?2*t:t);
}
function evalTrio(st){
  const v=st.v,P=v.pst,flip=v.flip,b=st.board;let w=0,k=0,p=0;
  for(const x of st.trio)if(x.q>=0)w+=slotWorth(st,x);
  for(const s of st.pl.w){const t=typ(b[s]);if(t==='k'){p+=P.n[s]>>1;continue}w+=PV[t];p+=P[t][s];if(st.fl[s])p+=20}
  for(const s of st.pl.b){const t=typ(b[s]);if(t==='k'){k+=320;p-=P.n[flip[s]]>>1;continue}k+=PV[t];p-=P[t][flip[s]];if(st.fz[s])p+=Math.round(PV[t]*.05*st.fz[s])}
  if(!w)return st.turn==='w'?-30000:30000;if(!k)return st.turn==='w'?30000:-30000;
  let sc=6500*(Math.log((w+250)/5600)-Math.log((k+250)/9350))+p;
  sc+=trioGuard(st,st.pl.w,st.pl.b,'K',TRIO_LEFT.w)-trioGuard(st,st.pl.b,st.pl.w,'k',TRIO_LEFT.b);
  const hunt=(a,z,sg)=>{if(z.length>7)return;for(const s of a){if(b[s]==='P'||b[s]==='p')continue;let d=99;for(const q of z){const e=cheb(v,s,q);if(e<d)d=e}sc-=sg*4*d}};
  if(w>=k)hunt(st.pl.w,st.pl.b,1);if(k>=w)hunt(st.pl.b,st.pl.w,-1);
  sc=Math.round(sc);
  return st.turn==='w'?sc+(st.sb?25:50):-sc+10;
}
function evaluate(st){
  if(st.trio)return evalTrio(st);if(st.v.horde)return evalHorde(st);
  const LF=st.v.kd?st.life:null;
  const v=st.v,W=v.W,H=v.H,P=v.pst,flip=v.flip,b=st.board;
  let sc=0,phase=0,wMat=0,bMat=0,wBish=0,bBish=0;
  const wp=[],bp=[],wFile=new Int8Array(W),bFile=new Int8Array(W);
  const wMax=new Int16Array(W).fill(-1),bMin=new Int16Array(W).fill(H); /* rearmost white pawn row, frontmost-for-white black pawn row */
  const wr=[],br=[];
  for(const s of st.pl.w){
    const p=b[s],t=typ(p);if(t==='k')continue;
    sc+=PV[t]+P[t][s];wMat+=PV[t];if(LF&&LF[s])sc-=Math.round(PV[t]*(LF[s]===FOREVER?.15:1-.15*LF[s])); /* a raised piece will fall soon, or cannot take bigger pieces */
    if(t==='p'){wp.push(s);const f=s%W,r=(s/W)|0;wFile[f]++;if(r>wMax[f])wMax[f]=r}
    else if(t!=='u'&&t!=='j'&&t!=='{'){phase+=PV[t];if(t==='b')wBish++;else if(t==='r')wr.push(s);else if((t==='a'||t==='ç')&&st.dat[s]){if(t==='a')sc+=25;else for(const i of idsOf(st.dat[s])){const q=whereIs(st,'b',i);if(q>=0)sc+=12+Math.round(PV[typ(b[q])]*.08)}}}
  }
  for(const s of st.pl.b){
    const p=b[s],t=typ(p);if(t==='k')continue;
    sc-=PV[t]+P[t][flip[s]];bMat+=PV[t];if(LF&&LF[s])sc+=Math.round(PV[t]*(LF[s]===FOREVER?.15:1-.15*LF[s]));
    if(t==='p'){bp.push(s);const f=s%W,r=(s/W)|0;bFile[f]++;if(r<bMin[f])bMin[f]=r}
    else if(t!=='u'&&t!=='j'&&t!=='{'){phase+=PV[t];if(t==='b')bBish++;else if(t==='r')br.push(s);else if((t==='a'||t==='ç')&&st.dat[s]){if(t==='a')sc-=25;else for(const i of idsOf(st.dat[s])){const q=whereIs(st,'w',i);if(q>=0)sc-=12+Math.round(PV[typ(b[q])]*.08)}}}
  }
  if(wBish>1)sc+=30;if(bBish>1)sc-=30;
  if(LF){ /* a vanished assassin still counts, and so does a vanish not yet spent */
    if(st.hid.w){sc+=PV.i+20;wMat+=PV.i}if(st.hid.b){sc-=PV.i+20;bMat+=PV.i}
    if(!st.stl.w)for(const s of st.pl.w)if(b[s]==='I'){sc+=25;break}
    if(!st.stl.b)for(const s of st.pl.b)if(b[s]==='i'){sc-=25;break}
  }
  if(LF){if(st.sky.w){sc+=PV.f+10;wMat+=PV.f}if(st.sky.b){sc-=PV.f+10;bMat+=PV.f}} /* an anvil in the sky */
  if(LF){ /* traps lying in wait; pieces held still; squares where a trap of theirs may lie (st.snare) */
    sc+=35*(st.tr.w.length-st.tr.b.length);
    if(st.fzn.w)for(const s of st.pl.w)if(st.fz[s])sc-=Math.round(PV[typ(b[s])]*.05*st.fz[s]);
    if(st.fzn.b)for(const s of st.pl.b)if(st.fz[s])sc+=Math.round(PV[typ(b[s])]*.05*st.fz[s]);
    if(st.snare){const g=st.snare,m=g.me==='w'?-1:1;for(const s of st.pl[g.me])if(g.at[s]&&typ(b[s])!=='k')sc+=m*Math.round(PV[typ(b[s])]*g.at[s]*(st.tk[s]?1:.2))}
  }
  if(LF){if(st.qx.w)sc+=st.nu[eqAt(st,'w')]?0:qxWorth(st.qx.w);if(st.qx.b)sc-=st.nu[eqAt(st,'b')]?0:qxWorth(st.qx.b);
    if(st.nun){for(const s of st.pl.w)if(st.nu[s])sc-=NULLV[typ(b[s])]||0;for(const s of st.pl.b)if(st.nu[s])sc+=NULLV[typ(b[s])]||0}}
  const eg=1-Math.min(1,phase/v.phaseMax),mg=1-eg;
  /* kings blend from shelter to centre as pieces come off */
  /* a FATE SEALER in its first life is a strong piece and a spare life; a Void Monarch is worth its phase: sealed, its Void
     pieces count more the nearer they are to becoming Void Knights; with its power back it is a strong piece kept alive by its knights */
  if(LF)for(const c of['w','b']){const x=st.kx[c],sg=c==='w'?1:-1;let t=0;
    if(x.t==='f'&&x.l===1){t=VOID_LIFE+12*x.r+15*x.n;for(const s of st.pl[c])if(st.vd[s])t+=25}
    else if(x.t==='v'&&x.l<3){const VK=c==='w'?'V':'v';let nk=0;t=x.l===1?150:900;
      for(const s of st.pl[c])if(st.vd[s]){const r=(s/W)|0,ad=c==='w'?H-1-r:r;if(b[s]===VK||st.vd[s]===3){nk++;t+=(x.l===1?300+60*Math.min(2,x.r&1?x.e:0):150)+(b[s]===VK||st.nu[s]?0:awkWorth(typ(b[s])))}else t+=x.l===1?(st.vd[s]===2?40:60+ad*ad*9):25}
      if(st.ms[c].lv>2)t+=armyWorth(st,c);
      if(x.l===2&&nk===1)t+=250;} /* the last Void Knight holds phase 2 up: guard it unless the trade is worth it */
    else if(x.t==='l')t=(x.h?0:140)+(x.d?0:230)+(x.n?0:25)+(x.c?0:15)+(x.r?0:10);
    else if(x.t==='s')t=35*x.n;
    else if(x.t==='j'){t=25*(3-Math.min(3,x.r));for(const y of st.jl[c])t+=Math.round(PV[y]*.55)} /* prisoners: pieces to come */ /* Luminosity: skills not yet spent; a spent Brilliance should buy more than a minor piece */
    sc+=sg*t}
  /* a monarch that is not royal (Void Monarch with its power back, FATE SEALER in its first life) plays like a queen:
     it wants the open board, not a corner behind its pawns */
  const shW=LF&&shell(b,'w'),shB=LF&&shell(b,'b');
  sc+=shW?P.q[st.kw]:Math.round(P.kmid[st.kw]*mg+P.kend[st.kw]*eg);
  sc-=shB?P.q[flip[st.kb]]:Math.round(P.kmid[flip[st.kb]]*mg+P.kend[flip[st.kb]]*eg);
  /* king shelter: own pawns on the three files around the king, one and two steps ahead */
  if(mg>0.3&&!(shW&&shB)){
    let sh=0;
    const kf=st.kw%W,krw=(st.kw/W)|0,kfb=st.kb%W,krb=(st.kb/W)|0;
    if(!shW)for(let f=Math.max(0,kf-1);f<=Math.min(W-1,kf+1);f++){if(krw>0&&b[(krw-1)*W+f]==='P')sh+=12;else if(krw>1&&b[(krw-2)*W+f]==='P')sh+=6;else sh-=8}
    if(!shB)for(let f=Math.max(0,kfb-1);f<=Math.min(W-1,kfb+1);f++){if(krb<H-1&&b[(krb+1)*W+f]==='p')sh-=12;else if(krb<H-2&&b[(krb+2)*W+f]==='p')sh-=6;else sh+=8}
    sc+=Math.round(sh*mg);
  }
  /* rooks like open and half-open files */
  for(const s of wr){const f=s%W;if(!wFile[f])sc+=bFile[f]?10:22}
  for(const s of br){const f=s%W;if(!bFile[f])sc-=wFile[f]?10:22}
  /* pawn structure: doubled, isolated, passed */
  for(let f=0;f<W;f++){
    if(wFile[f]>1)sc-=12*(wFile[f]-1);if(bFile[f]>1)sc+=12*(bFile[f]-1);
    const wn=(f>0&&wFile[f-1])||(f<W-1&&wFile[f+1]),bn=(f>0&&bFile[f-1])||(f<W-1&&bFile[f+1]);
    if(wFile[f]&&!wn)sc-=10*wFile[f];if(bFile[f]&&!bn)sc+=10*bFile[f];
  }
  for(const s of wp){const f=s%W,r=(s/W)|0;
    if(bMin[f]>=r&&(f===0||bMin[f-1]>=r)&&(f===W-1||bMin[f+1]>=r))sc+=Math.round(v.passed(H-2-r)*(0.5+eg))}
  for(const s of bp){const f=s%W,r=(s/W)|0;
    if(wMax[f]<=r&&(f===0||wMax[f-1]<=r)&&(f===W-1||wMax[f+1]<=r))sc-=Math.round(v.passed(r-1)*(0.5+eg))}
  /* mop-up: the side ahead drives the other king to an edge and walks its own king over */
  const diff=wMat-bMat;
  if(eg>0.6&&Math.abs(diff)>=300){
    const lead=diff>0?1:-1,win=lead>0?st.kw:st.kb,lose=lead>0?st.kb:st.kw;
    const lc=lose%W,lr=(lose/W)|0;
    const cd=Math.floor(Math.abs(lc-(W-1)/2))+Math.floor(Math.abs(lr-(H-1)/2));
    const kd=Math.abs(win%W-lc)+Math.abs(((win/W)|0)-lr);
    sc+=lead*(cd*12+(W+H-2-kd)*5);
  }
  if(v.siege){ /* who holds the throne squares, and how near the attackers' pieces are to them */
    const T=v.siege.T;
    for(const q of T){if(attacked(v,b,q,'w',st.life))sc+=30;if(!attacked(v,b,q,'b',st.life))sc+=60}
    for(const s of st.pl.w){const t=typ(b[s]);if(t!=='k'&&t!=='p')sc+=3*(H-Math.min(cheb(v,s,T[0]),cheb(v,s,T[1])))}
  }
  if(v.isle&&v.isle.n<4){ /* what stands on a cracked square is worth less the nearer the water is; a king there should be on its way out */
    const near=TIDE-st.pn%TIDE,left=near+1>>1,f=near<=2?.8:left<=2?.45:left<=4?.2:.06;
    for(const q of v.isle.ring){const p=b[q];if(!p)continue;const t=typ(p),x=t==='k'?25*Math.max(1,9-left):Math.round(PV[t]*f);sc+=isW(p)?-x:x}
  }
  if(st.ghost)sc+=ghostTerm(st);
  return(st.turn==='w'?sc:-sc)+10; /* small bonus for having the move */
}
/* Wariness of an unseen assassin (st.ghost, set by think from opt.ghost): it hides on one of the squares it could have
   reached since it vanished. A piece next to those squares may be stabbed next turn; a piece that steps onto one of
   them may kill it. Both are weighed by the chance it is there, times opt.wary (0 to 1). */
function ghostTerm(st){
  const g=st.ghost,b=st.board;let sc=0;
  for(const s of st.pl[g.me]){
    const t=typ(b[s]);if(t==='k')continue;
    if(g.cand[s])sc+=g.w*PV.i*.5/g.size; /* stood on a square it might hide on: kills it if it was there */
    if(g.near[s])sc-=g.w*PV[t]*Math.min(1,g.near[s]/g.size);
  }
  return g.me==='w'?sc:-sc;
}
function setGhost(st,opt){
  const G=opt.ghost,v=st.v;if(!G||!opt.wary||!v.kd)return;
  const me=st.turn,cand=new Uint8Array(v.N),near=new Uint8Array(v.N),reach=Math.max(1,(G.age|0)+1);let size=0;
  for(let s=0;s<v.N;s++)if(!st.board[s]&&cheb(v,s,G.sq)<=reach){cand[s]=1;size++}
  if(!size)return;
  for(let s=0;s<v.N;s++)if(cand[s])for(let q=0;q<v.N;q++)if(q!==s&&cheb(v,s,q)===1)near[q]++;
  st.ghost={me,cand,near,size,w:Math.max(0,Math.min(1,opt.wary))};
}
/* opt.snare: for each trap of the other side still out, the squares it may lie on; the bot steps there with care, by the chance times opt.wary */
function setSnare(st,opt){
  if(!opt.snare||!opt.wary||!st.v.kd)return;
  const at=new Float32Array(st.v.N);let any=false;
  for(const L of opt.snare)for(const q of L)if(!st.board[q]){at[q]+=Math.min(1,opt.wary)/L.length;any=true}
  if(any)st.snare={me:st.turn,at};
}
const hasPieces=(st,c)=>{for(const s of st.pl[c]){const t=typ(st.board[s]);if(t!=='p'&&t!=='k'&&t!=='{')return true}return false};

/* ---------- Siege: white storms a castle, black holds it ----------
   White wins with any piece on a throne square (v.siege.T) as white's turn begins; black wins once it has made v.siege.N moves.
   A side with no move loses, in check or not. The same position a third time with a check: the side giving it loses.
   Castle walls ({) are black's: they never move, and the first hit on one only cracks it (its defence flag, st.fl). */
function siegeEnd(st){
  const S=st.v.siege;if(!S||st.turn!=='w')return null;
  for(const q of S.T){const p=st.board[q];if(p&&isW(p))return{winner:'w',reason:'throne'}}
  return st.full>S.N?{winner:'b',reason:'held'}:null;
}
/* score for the side to move of a siege that is over, null while it goes on */
function siegeScore(st,ply){
  const e=siegeEnd(st);if(!e)return null;
  if(e.winner==='w'&&inCheck(st)&&!legalMoves(st).length)return-MATE+ply; /* mated first */
  return e.winner===st.turn?MATE-ply:-MATE+ply;
}

/* ---------- The sinking island ----------
   The plain 8x8 armies on a board that goes under from the edges: every TIDE moves (both sides' counted together) the next ring sinks with all
   that stands on it: files a h, ranks 1 8, files b g, ranks 2 7, which leaves 4x4. v.isle.lv holds one board per water level, with the wet squares
   taken out of all its lines (v.KN, v.RR and so on), so water blocks lines and nothing ever lands on it; st.v is the one for now, st.pn the moves made.
   A king must be off a cracked square with its side's last move before the water (awash). A pawn promotes on the last dry row; one that stands
   there already when the water comes stays where it is. No move loses, checked or not. After TIDE_END moves the pieces left are counted (PTS).
   No repetition, 50 moves or bare kings: the water ends the game. */
function points(st,c){let n=0;for(const s of st.pl[c]){const t=typ(st.board[s]);if(t!=='k')n+=PTS[t]}return n}
function isleEnd(st){
  if(!st.v.isle||st.pn<TIDE_END)return null;
  const d=points(st,'w')-points(st,'b');return{winner:d>0?'w':d<0?'b':null,reason:'points'};
}
function isleScore(st,ply){
  const e=isleEnd(st);if(!e)return null;
  if(!legalMoves(st).length)return-MATE+ply;
  return e.winner?e.winner===st.turn?MATE-ply:-MATE+ply:0;
}

/* ---------- Three kings ----------
   10 wide, 14 deep. White: 18 pieces, three of them special kings, two moves a turn (gen), but one in the first turn: with two White won about 6 of 10 bot games. Black: twice an army, 37 pieces, one move a turn. No check:
   kings are taken like any piece, and the side that has lost all its kings (White three, Black two) loses at once. No en passant, no draws; a side that cannot move passes.
   After v.trio.N turns the players may end it: the side that has kept the larger share of its army (trioPct) wins. */
function trioEnd(st){
  if(!st.v.trio)return null;
  if(!st.board.includes('k'))return{winner:'w',reason:'kings'};
  for(const x of st.trio)if(x.q>=0)return null;
  return{winner:'b',reason:'kings'};
}
const trioPts=(p,w)=>typ(p)==='k'?w?5:4:PTS[typ(p)];
const TRIO_FULL={};
function trioPct(st,c,start){ /* start: the placement this game began with (an army of one's own is worth more or less than the standard one) */
  const w=c==='w',A=(start||st.v.start).split(' ')[0],full=TRIO_FULL[A]||(TRIO_FULL[A]=[...A].reduce((F,p)=>{if(/\p{L}/u.test(p))F[isW(p)?'w':'b']+=trioPts(p,isW(p));return F},{w:0,b:0}));
  let n=0;for(const s of st.pl[c])n+=trioPts(st.board[s],w);
  return Math.round(1000*n/full[c])/10;
}
/* the start with these three kings, left to right */
/* w, b: an army of one's own ({back, front}) for either side; cap(t): how many of a hired kind a side may field. Black has every piece twice, as far as that goes
   (a plain one stands in for the rest); its kings are plain */
function trioStart(L,ms,w,b,cap){const v=VARIANTS.trio,at=['d1','f1','g1'],n={},P='PPPPPPPP',S='RNBQKBNR',A=v.start.split(' ');
  const two=i=>{const c=b.back[i],t=typ(c);n[t]=(n[t]||0)+1;return'PNBRQ'.includes(c)||n[t]<=cap(t)?c:S[i]},one=[0,1,2,3,5,6,7].map(i=>b&&two(i)),sec=[0,1,2,3,5,6,7].map(i=>b&&two(i)),r=A[0].split('/');
  if(b){const f=b.front||P;r[0]=(one.slice(0,4).join('')+'KK'+sec[3]+one.slice(4).join('')).toLowerCase();r[1]=(sec.slice(0,3).join('')+P.slice(4)+sec.slice(4).join('')).toLowerCase();r[2]=(P+f[7]+'P').toLowerCase();r[3]=`1${f.slice(0,7).toLowerCase()}2`}
  if(w){const k=w.back;r[12]=`1${w.front||P}1`;r[13]=`${k.slice(0,3)}K${k[3]}KK${k.slice(5)}`}
  A[0]=r.join('/');return A.join(' ')+' '+';'.repeat(26)+L.map((t,i)=>at[i]+'='+t).join(',')+(ms>0&&L.includes('v')?';'.repeat(5)+'w'+Math.min(3,ms):'')}

/* ---------- Search ---------- */
const MATE=100000,INF=1e9,EXACT=0,LOWER=1,UPPER=2;
const FC={a:1,s:2,r:3,t:4,m:5,h:6,w:7,i:8,v:9,x:10,g:11,o:12,p:13,z:15,d:16,j:17,u:18,f:19,D:20,A:21,B:22,G:23,L:24,N:25,R:26,W:27,P:29,T:30,M:31,F:14,H:32,S:33,E:34,X:35,J:36,C:37,U:38,Y:39,V:40,O:41,Z:42,l:43,Q:44,K:45,'~':46};
const capV=m=>m.captured?PV[typ(m.captured)]+(m.cap1?PV[typ(m.cap1)]:0)+(m.cap2?PV[typ(m.cap2)]:0)+(m.pin||0):m.pin||0;
/* the second victim of a Blinding Witness, as one of the 8 directions (boards are 8, 10, 12 or 16 wide: the row step tells which) */
const wdir=m=>{const d=m.capSq-m.from,a=Math.abs(d),i=a===1?0:a===7||a===15||a===11?1:a===8||a===16||a===10||a===12?2:3;return i*2+(d>0?1:0)};
const mkey=m=>m.sum?(m.sum[0]|m.sum[1]<<9|5<<21|(m.sum[2]>=0?((m.sum[2]*7+m.sum[3])&127)+1:0)<<24)
  :m.flag==='Y'?m.to|m.via<<9|39<<21:m.flag==='Z'?m.from|m.to<<9|(m.via>m.to?1:0)<<18|42<<21
  :m.flag==='W'?m.from|m.to<<9|(m.capSq>=0?wdir(m):0)<<18|(m.capSq>=0?27:28)<<21
  :m.from|m.to<<9|(m.promo?'qrbn'.indexOf(typ(m.promo))+1:m.caps?m.caps.length:m.slot||0)<<18|(FC[m.flag]||0)<<21;
const LMR=[];for(let d=0;d<64;d++){LMR[d]=[];for(let n=0;n<256;n++)LMR[d][n]=d&&n?Math.floor(0.6+Math.log(d)*Math.log(n)/2.2):0}
function think(fen,opt){
  const v=VARIANTS[opt.variant]||VARIANTS.classic;
  const st=fromFEN(fen,v);setGhost(st,opt);setSnare(st,opt);const salt=st.salt=1+Math.floor(Math.random()*1e9);st.ply=0;
  let root=legalMoves(st,true);
  /* opt.from: only moves of pieces on these squares (a bot that owns half of a shared army) */
  if(opt.from){const f=new Set(opt.from),r=root.filter(m=>f.has(m.from));if(r.length)root=r}
  if(!root.length)root=legalMoves(st); /* the bot's shorter list can be empty while the full one is not */
  if(!root.length)return null;
  /* opt.blunder: the chance that a weak level just plays some move (but never while an attacker stands on the throne: that would hand over the siege) */
  const raid=v.siege&&st.turn==='b'&&v.siege.T.some(q=>st.board[q]&&isW(st.board[q]));
  if(opt.blunder&&!raid&&Math.random()<opt.blunder)return{move:root[Math.floor(Math.random()*root.length)],depth:0,score:0,nodes:0};
  if(root.length===1)return{move:root[0],depth:0,score:0};
  const deadline=Date.now()+opt.timeMs;
  let nodes=0,stop=false;
  const tt=new Map(),killers=[],hist=new Int32Array(v.N*v.N),path=[];
  const seen=new Set();for(const f of opt.history||[])seen.add(hval(fromFEN(f,v)));
  if(v.siege&&opt.history){ /* do not give the check that repeats a position for the third time: that loses */
    const n={};for(const f of opt.history){const k=key(fromFEN(f,v));n[k]=(n[k]||0)+1}
    const r=root.filter(m=>{const u=make(st,m),bad=inCheck(st)&&n[key(st)]>=2;unmake(st,m,u);return!bad});if(r.length)root=r;
  }
  const tick=()=>{if((++nodes&511)===0&&Date.now()>deadline)stop=true;return stop};
  const order=(moves,ttKey,ply)=>{
    const k=killers[ply]||NONE;
    for(const m of moves){
      const id=mkey(m);
      m.o=id===ttKey?1e7:m.captured||m.pin?1e6+capV(m)*10-(SPEC[m.flag]?0:PV[typ(m.piece)]/10):m.promo?9e5:id===k[0]?8e5:id===k[1]?7e5:hist[m.from*v.N+m.to];
    }
    moves.sort((x,y)=>y.o-x.o);
  };
  function qs(alpha,beta,qd=0){
    if(tick())return 0;
    if(v.trio){const e=trioEnd(st);if(e)return e.winner===st.turn?MATE-50:-MATE+50}
    if(v.siege){const e=siegeScore(st,50);if(e!==null)return e}
    if(v.isle){const e=isleScore(st,50);if(e!==null)return e}
    if(v.horde){const e=hordeEnd(st);if(e)return MATE-50;if(st.turn==='b'){const m=gen(st,false)[0],u=make(st,m),s=-(qd>3?evaluate(st):qs(-beta,-alpha,qd+1));unmake(st,m,u);return s}}
    const stand=evaluate(st);
    if(stand>=beta||qd>=12)return stand; /* raises keep the material count, so captures alone may not end */
    if(stand>alpha)alpha=stand;
    const us=st.turn,moves=gen(st,true);order(moves,-1,0);
    for(const m of moves){
      if(!m.promo&&!v.trio&&stand+capV(m)+200<alpha)continue;
      const u=make(st,m);
      if(unsafe(st,us)){unmake(st,m,u);continue}
      const sc=st.turn===us?qs(alpha,beta,qd+1):-qs(-beta,-alpha,qd+1);unmake(st,m,u);
      if(stop)return 0;
      if(sc>=beta)return sc;
      if(sc>alpha)alpha=sc;
    }
    return alpha;
  }
  function ab(depth,alpha,beta,ply,allowNull){
    if(tick())return 0;
    const h=v.siege||v.isle||v.horde?((st.hh^Math.imul(v.isle?st.pn:st.full,0x9E3779B1))&0xFFFFF)*4294967296+(st.hl>>>0):hval(st); /* in a siege and on the island the turn number matters, and nothing repeated is a draw */
    if(v.trio){const e=ply>0?trioEnd(st):null;if(e)return e.winner===st.turn?MATE-ply:-MATE+ply}
    else if(v.siege){const e=ply>0?siegeScore(st,ply):null;if(e!==null)return e}
    else if(v.isle){const e=ply>0?isleScore(st,ply):null;if(e!==null)return e}
    else if(v.horde){if(ply>0&&hordeEnd(st))return MATE-ply;if(st.turn==='b'){const m=gen(st,false)[0],u=make(st,m),s=-ab(depth,-beta,-alpha,ply+1,false);unmake(st,m,u);return s}} /* nothing to choose: it costs no depth */
    else if(ply>0&&(st.half>=100||seen.has(h)||path.includes(h)))return 0;
    const us=st.turn,them=other(us),chk=inCheck(st);
    if(chk&&ply<60)depth++;
    if(depth<=0&&v.kd&&(st.fun[them]||st.sky.w||st.sky.b)&&ply<60)depth=1; /* a lit fuse or an anvil in the sky: look on, past the blast or the fall */
    if(depth<=0)return qs(alpha,beta);
    const pv=beta-alpha>1;
    const e=tt.get(h);let ttKey=-1;
    if(e){ttKey=e.m;
      if(ply>0&&e.d>=depth){const s=e.s>MATE-1000?e.s-ply:e.s<-MATE+1000?e.s+ply:e.s;
        if(e.f===EXACT||(e.f===LOWER&&s>=beta)||(e.f===UPPER&&s<=alpha))return s}}
    const stat=chk?-INF:evaluate(st);
    /* null move: if passing still beats beta, this position is good enough to cut */
    if(allowNull&&!v.horde&&!pv&&!chk&&depth>=3&&!(st.chain>=0)&&!(st.ext>=0)&&st.cmd===-1&&!st.sb&&!(v.kd&&(st.pz[them]>=0||st.fun[them]||st.sky[us]))&&!(v.isle&&TIDE-st.pn%TIDE<3)&&stat>=beta&&Math.abs(beta)<MATE-1000&&hasPieces(st,us)){
      const R=depth>=7?3:2,u=makeNull(st);path.push(h);
      const sc=-ab(depth-1-R,-beta,-beta+1,ply+1,false);
      path.pop();unmakeNull(st,u);
      if(stop)return 0;
      if(sc>=beta)return sc>MATE-1000?beta:sc;
    }
    /* futility: near the leaves, quiet moves cannot lift a hopeless static score */
    const futile=!pv&&!chk&&depth<=2&&Math.abs(alpha)<MATE-1000&&stat+(depth===1?180:380)<=alpha;
    if(!e&&depth>=5&&pv){ab(depth-2,alpha,beta,ply,false);const e2=tt.get(h);if(e2)ttKey=e2.m} /* internal deepening for move order */
    st.ply=ply;const moves=gen(st,false,true);order(moves,ttKey,ply);
    let best=-INF,bestKey=-1,legal=0;const a0=alpha;
    path.push(h);
    for(const m of moves){
      const u=make(st,m);
      if(unsafe(st,us)){unmake(st,m,u);continue}
      legal++;
      const quiet=!m.captured&&!m.promo&&!m.pin;
      let gc=-1;const givesCheck=()=>gc<0?(gc=exposed(st,them)||m.flag==='F'?1:0):gc;
      if(futile&&quiet&&legal>1&&!givesCheck()){unmake(st,m,u);continue}
      let sc;
      if(st.turn===us&&v.trio){ /* White's second move, or a piece's extra one */
        let r=depth>=3&&quiet&&legal>3&&m.o<7e5?Math.min(LMR[Math.min(depth,63)][Math.min(legal,255)],depth-2):0;
        sc=legal===1?ab(depth-1,alpha,beta,ply+1,false):ab(depth-1-r,alpha,alpha+1,ply+1,false);
        if(!stop&&legal>1&&r>0&&sc>alpha)sc=ab(depth-1,alpha,alpha+1,ply+1,false);
        if(!stop&&legal>1&&sc>alpha&&sc<beta)sc=ab(depth-1,alpha,beta,ply+1,false);
      }
      else if(st.turn===us)sc=ab(depth,alpha,beta,ply+1,false); /* the barbarian's streak: same side again */
      else if(legal===1)sc=-ab(depth-1,-beta,-alpha,ply+1,true);
      else{
        let r=0;
        if(depth>=3&&quiet&&!chk&&m.o<7e5&&!givesCheck()){r=LMR[Math.min(depth,63)][Math.min(legal,255)];if(pv)r--;r=Math.max(0,Math.min(r,depth-2))}
        sc=-ab(depth-1-r,-alpha-1,-alpha,ply+1,true);
        if(!stop&&r>0&&sc>alpha)sc=-ab(depth-1,-alpha-1,-alpha,ply+1,true);
        if(!stop&&sc>alpha&&sc<beta)sc=-ab(depth-1,-beta,-alpha,ply+1,true);
      }
      unmake(st,m,u);
      if(stop){path.pop();return 0}
      if(sc>best){best=sc;bestKey=mkey(m)}
      if(sc>alpha)alpha=sc;
      if(alpha>=beta){
        if(quiet){const k=killers[ply]||(killers[ply]=[-1,-1]);if(k[0]!==mkey(m)){k[1]=k[0];k[0]=mkey(m)}hist[m.from*v.N+m.to]+=depth*depth}
        break;
      }
    }
    if(!legal&&v.kd&&st.qx[us]&&st.qx[us].p&&hasMove(st)){path.pop();return stat>-INF?stat:evaluate(st)-200} /* the short list knows no way out, but a trade of places is one */
    if(!legal&&v.kd){const m=waits(st);if(m){legal=1;const u=make(st,m);best=-ab(depth-1,-beta,-a0,ply+1,false);unmake(st,m,u);if(stop){path.pop();return 0}bestKey=mkey(m)}}
    path.pop();
    if(!legal)return chk||v.siege||v.isle||v.horde?-MATE+ply:0;
    const s=best>MATE-1000?best+ply:best<-MATE+1000?best-ply:best;
    if(tt.size>1500000)tt.clear();
    tt.set(h,{d:depth,s,f:best<=a0?UPPER:best>=beta?LOWER:EXACT,m:bestKey});
    return best;
  }
  /* Each root move may carry a fixed random bonus (weaker levels): we pick the best of score + bonus,
     searched exactly by shifting the window for that move. */
  for(const m of root)m.bn=opt.noise?Math.round((Math.random()*2-1)*opt.noise):0;
  /* a reversal: the bot cannot know what comes out, so it takes the mean of a few made-up shuffles, a little less for the risk */
  const guess=(m,d)=>{if(d>4&&m.vs!=null)return m.vs+m.bn;let t=0,n=0;
    for(let k=0;k<4;k++){const L=k?reversal(st,m.from,salt+k):m.perm;if(!L)continue;const x={...m,perm:L},us=st.turn,u=make(st,x);t+=st.turn===us?ab(d-1,-INF,INF,1,false):-ab(d-1,-INF,INF,1,true);unmake(st,x,u);n++;if(stop)return 0}
    m.vs=Math.round(t/n)-15;return m.vs+m.bn};
  const rootSearch=(m,d,a,b)=>{if(m.flag==='V')return guess(m,d);const us=st.turn,u=make(st,m);const s=(st.turn===us?ab(v.trio?d-1:d,a-m.bn,b-m.bn,1,false):-ab(d-1,-(b-m.bn),-(a-m.bn),1,true))+m.bn;unmake(st,m,u);return s};

  let bestMove=null,bestScore=0,done=0;const t0=Date.now();
  for(let d=1;d<=opt.depth;d++){
    order(root,bestMove?mkey(bestMove):-1,0);
    let alpha=-INF,iterBest=null,iterScore=-INF;
    for(const m of root){
      let sc;
      if(!iterBest)sc=rootSearch(m,d,-INF,INF);
      else{sc=rootSearch(m,d,alpha,alpha+1);if(!stop&&sc>alpha)sc=rootSearch(m,d,alpha,INF)}
      if(stop)break;
      if(sc>iterScore){iterScore=sc;iterBest=m}
      if(sc>alpha)alpha=sc;
    }
    if(stop){if(iterBest&&(!bestMove||iterBest===root[0]&&iterScore>=bestScore)){bestMove=iterBest;bestScore=iterScore}break}
    bestMove=iterBest;bestScore=iterScore;done=d;
    if(Math.abs(bestScore)>MATE-1000)break;
    if(Date.now()-t0>opt.timeMs*0.45)break;
  }
  if(!bestMove)bestMove=root[Math.floor(Math.random()*root.length)];
  return{move:bestMove,depth:done,score:bestScore-(bestMove.bn||0),nodes};
}

/* ---------- The two boards ---------- */
const WAR_BACK='rnbrnbqkpqbnrbnr'; /* 4 rooks, 4 knights, 4 bishops, 2 queens, 1 king, and a pawn in the spare square */
const VARIANTS={
  classic:makeVariant('classic',8,8,'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',{pawnMax:2,castling:true}),
  war:makeVariant('war',16,16,`${WAR_BACK}/${'p'.repeat(16)}/${Array(12).fill('16').join('/')}/${'P'.repeat(16)}/${WAR_BACK.toUpperCase()} w - - 0 1`,{pawnMax:3,castling:false}),
};
/* the same two boards with hired units allowed; the start comes from the player's line-up */
VARIANTS.kclassic=makeVariant('kclassic',8,8,VARIANTS.classic.start,{pawnMax:2,castling:true,kd:true});
VARIANTS.kwar=makeVariant('kwar',16,16,VARIANTS.war.start,{pawnMax:3,castling:false,kd:true});
/* the siege: 8 wide, 10 deep, thrones on d9 e9, a wall with a gate on d7 e7; every wall starts whole (flag 1) */
VARIANTS.siege=makeVariant('siege',8,10,'r3k2r/1n4n1/2{b1{2/{{{pp{{{/8/8/8/PPPPPPPP/1N1BB1N1/R2QK2R w - - 0 1 ;;;;;;;;;;;;;;;c8:1,f8:1,a7:1,b7:1,c7:1,f7:1,g7:1,h7:1',{pawnMax:1,castling:false,kd:true});
VARIANTS.siege.siege={T:[11,12],N:36};
/* three kings: the kings of a game come in the 7th FEN field (trioStart) */
VARIANTS.trio=makeVariant('trio',10,14,'rnbqkkqbnr/rnbppppbnr/pppppppppp/1ppppppp2/10/10/10/10/10/10/10/10/1PPPPPPPP1/RNBKQKKBNR w - - 0 1',{pawnMax:2,castling:false,kd:true});
VARIANTS.trio.trio={N:80};
/* the horde: the start comes from hordeStart */
VARIANTS.horde=makeVariant('horde',12,12,'12/12/12/12/12/2PPPPPPPP2/2RNBQKBNR2/12/12/12/12/12 w - - 0 1',{pawnMax:1,castling:false,kd:true});
VARIANTS.horde.horde={};
/* the sinking island: one board per water level, 0 (all dry) to 4 (4x4 left) */
for(const kd of[false,true]){ /* kisle: with armies of one's own */
  const id=kd?'kisle':'isle',v=VARIANTS[id]=makeVariant(id,8,8,VARIANTS.classic.start,{pawnMax:2,castling:true,kd}),lv=[],at=[];zobrist(v);
  for(let q=0;q<64;q++){const f=Math.min(q%8,7-q%8),r=Math.min(q>>3,7-(q>>3));at.push(f===0?1:r===0?2:f===1?3:r===1?4:9)} /* the rise that takes the square */
  const mid=Array.from({length:64},(_,q)=>Math.round(30-22*Math.max(Math.abs(q%8-3.5),Math.abs((q>>3)-3.5))));
  for(let n=0;n<5;n++){
    const x=lv[n]=Object.create(v),dry=q=>at[q]>n,shore=n>=4?2:n>=2?1:0;
    x.isle={n,lv,at,shore,ring:at.map((_,q)=>q).filter(q=>at[q]===n+1)};
    if(!n)continue;
    const cut=t=>t.map((l,s)=>dry(s)?l.filter(dry):[]),ray=t=>t.map((l,s)=>{if(!dry(s))return[];const o=[];for(const a of l){let k=0;while(k<a.length&&dry(a[k]))k++;if(k)o.push(a.slice(0,k))}return o});
    x.KN=cut(v.KN);x.KG=cut(v.KG);x.PA={w:cut(v.PA.w),b:cut(v.PA.b)};x.RR=ray(v.RR);x.BR=ray(v.BR);x.QR=x.RR.map((l,i)=>l.concat(x.BR[i]));
    if(shore){x.passed=adv=>v.passed(Math.min(6,adv+shore));x.pst={...v.pst,kmid:mid,kend:mid}}
  }
  v.isle=lv[0].isle;
}
/* the siege with armies of one's own: White's stands as the standard one does there; Black has room for the pieces of files a b c e g h and the front ones of d e.
   w, b: {back, front, king}, ms: {w, b} Mastery */
function siegeStart(w,b,ms){
  const a=startFrom(VARIANTS.kclassic,w.back,w.front,b.back,b.front,{w:w.king,b:b.king,mw:ms.w,mb:ms.b}).split(' '),R=a[0].split('/'),[B,f]=R,F=R[6],K=R[7],S=VARIANTS.siege.start.split(' '),x=(a[6]||'').split(';');
  while(x.length<16)x.push('');x[15]=S[6].split(';')[15];
  S[0]=`${B[0]}3${B[4]}2${B[7]}/1${B[1]}4${B[6]}1/2{${B[2]}1{2/{{{${f[3]}${f[4]}{{{/8/8/8/${F}/1${K[1]}1${K[2]}${K[5]}1${K[6]}1/${K[0]}2${K[3]}${K[4]}2${K[7]}`;S[6]=x.join(';');return S.join(' ');
}
/* a start position from a back rank and a front rank (white's, left to right, upper case);
   black mirrors white's unless it is given its own (bBack, bFront, also upper case, files a to h) */
/* kings: upgraded kings on kingdom boards, e.g. {w:'p',b:'v'}, mw, mb: a Void Monarch's Mastery, 1 to 3 (only a plain king, the Wall King, the Commander and the Lawgiver castle) */
const LOSE={h:'R',l:'R',j:'R'};
/* the square (index in the back rank) a king type gives up, -1 for none */
function lostAt(v,t){const L=LOSE[t];if(!L)return-1;const r=v.start.split(' ')[0].split('/').pop().replace(/\d+/g,n=>'.'.repeat(+n));return r.indexOf(L)}
function startFrom(v,back,front,bBack,bFront,kings){
  const W=v.W,emp=n=>n?String(n):'',mid=Array(v.H-4).fill(emp(W)).join('/');front=front||'P'.repeat(W);bBack=bBack||back;bFront=bFront||front;
  const kt=c=>v.kd&&kings&&KT.includes(kings[c])?kings[c]:'k';
  let c='';
  if(v.castling){
    if(back[4]==='K'&&'kmce'.includes(kt('w'))){if(back[7]==='R')c+='K';if(back[0]==='R')c+='Q'}
    if(bBack[4]==='K'&&'kmce'.includes(kt('b'))){if(bBack[7]==='R')c+='k';if(bBack[0]==='R')c+='q'}
  }
  /* a Void Monarch's side fields no queen: a queen left in its line-up stands as a pawn instead */
  const noQ=(r,c)=>kt(c)==='v'?r.replace(/Q/g,'P'):r;
  back=noQ(back,'w');front=noQ(front,'w');bBack=noQ(bBack,'b');bFront=noQ(bFront,'b');
  /* the Banner Marshal and Luminosity give up one piece each: its first square in the standard line-up stands as a pawn, unless a hired unit holds it */
  const lose=(r,c)=>{const L=LOSE[kt(c)];if(!L)return r;const i=lostAt(v,kt(c));return i>=0&&r[i]===L?r.slice(0,i)+'P'+r.slice(i+1):r};
  back=lose(back,'w');bBack=lose(bBack,'b');
  const kx=['w','b'].filter(c=>kt(c)!=='k').map(c=>c+kt(c)+(kt(c)==='v'||kt(c)==='f'?'1:2:0:3':'')).join(',');
  const ms=['w','b'].filter(c=>kt(c)==='v'&&kings['m'+c]>0).map(c=>c+Math.min(3,kings['m'+c])).join(','); /* its Mastery */
  return`${bBack.toLowerCase()}/${bFront.toLowerCase()}/${mid}/${front}/${back} w ${c||'-'} - 0 1`+(kx?' '+';'.repeat(10)+kx+(ms?';'.repeat(21)+ms:''):'');
}

const Chess={siegeStart,hordeEnd,hordeNext,hordeStart,hordeCount,HZ,kof,trioEnd,trioPct,trioStart,trioPts,POWER,siegeEnd,isleEnd,awash,exposed,points,TIDE,TIDE_END,VARIANTS,START:VARIANTS.classic.start,FILES,sqName,sqIndex,isW,typ,fromFEN,toFEN,key,gen,legalMoves,make,unmake,inCheck,attacked,insufficient,canMate,san,evaluate,think,
  uid,sprung,summonMove,partnerOf,startFrom,lostAt,SPEC,FOREVER,shielded,shieldOf,fused,PTS,PV,voidL1,sealer,shell,princeFront,princeFits,OGT,awk,canAwk,twoLives,voidMax,population,armyReady,idsOf,AWP,AWH,chainsOf,whereIs,pinned,PINS,JAIL,awake,zeroReady,alone,beamsFrom,beam,permMap,tradeOK,nullable,eqAt,NULLV,reversal,qxWorth,taunted,ringOf,ringState,stuck,reachOf,past,throwsOf,TURNS};
root.Chess=Chess;

/* ---------- Worker entry ---------- */
if(typeof WorkerGlobalScope!=='undefined'&&root instanceof WorkerGlobalScope){
  root.onmessage=e=>{
    const{id,fen,history,opt}=e.data;
    const r=think(fen,Object.assign({history},opt));
    const m=r&&r.move;
    root.postMessage({id,move:m?{from:m.from,to:m.to,promo:m.promo,flag:m.flag,sum:m.sum||null,uid:uid(m)}:null,depth:r&&r.depth,score:r&&r.score});
  };
}
if(typeof module!=='undefined')module.exports=Chess;
})(typeof self!=='undefined'?self:globalThis);
