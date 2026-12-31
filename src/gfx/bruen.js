/* 布倫的重砍：整個人每一張都重畫，不是轉動固定的部件。
   骨架算關節在 3D 裡的位置（兩手握同一支柄、腳踩在同一個點），輪廓、肌肉、披肩、布和毛再從那個姿勢算出來。
   發力順序：腿 → 腰 → 胸 → 肩 → 手肘 → 手 → 斧頭。
   換武器：把 WEAPON 改成 'sword' 就是巨劍；要別的武器就在 WEAPONS 加一種，再寫它的 draw。
   座標：x 往右（面向 +x）、y 往上、z 往鏡頭。播放與接回平常的樣子在 reel.js。 */
(function (G) {
'use strict';
const WEAPON='axe';
/* len 護手到尖端｜tail 後手到柄尾｜tip 落地時尖端的 x,y｜lift 落地時比巨劍抬高幾度（斧刃比較寬，尖端要離地） */
const WEAPONS={sword:{len:104,tail:7,tip:[200,-3],lift:0},axe:{len:88,tail:19,tip:[184,15],lift:8}};
const BL=WEAPONS[WEAPON].len,TAIL=WEAPONS[WEAPON].tail,[TIPX,TIPY]=WEAPONS[WEAPON].tip;
const SS=3,K=1.16,GX=0,GY=0,TH=25*Math.PI/180,CT=Math.cos(TH),ST=Math.sin(TH),EL=.13;
const D2R=Math.PI/180,TAU=Math.PI*2,N=100;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(a[0],a[1],a[2]),nor=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l]},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const VIEW=nor([ST,EL,CT]);
const P=v=>[(GX+(v[0]*CT-v[2]*ST)*K)*SS,(GY-(v[1]-v[2]*EL)*K)*SS];
const Pv=v=>[(v[0]*CT-v[2]*ST)*K*SS,-(v[1]-v[2]*EL)*K*SS];
/* 一組方向：前 f、上 u、右 r（右手邊在靠鏡頭這側）。pitch 前傾、yaw 正的時候胸口轉向鏡頭、roll 正的時候右肩往下 */
function basis(pitch,yaw,roll=0){const p=pitch*D2R,y=yaw*D2R,q=roll*D2R;const u0=[Math.sin(p),Math.cos(p),0],f0=[Math.cos(p),-Math.sin(p),0],r0=[0,0,1];
  const f=add(mul(f0,Math.cos(y)),r0,Math.sin(y)),r1=add(mul(r0,Math.cos(y)),f0,-Math.sin(y));return{f,u:add(mul(u0,Math.cos(q)),r1,Math.sin(q)),r:add(mul(r1,Math.cos(q)),u0,-Math.sin(q))}}
const at=(o,b,f,u,r)=>add(add(add(o,b.f,f),b.u,u),b.r,r);


/* ---------------------------------------------------------------------
   關鍵姿勢。一列就是一張原畫：
   f 影格｜pel 骨盆 x,y｜pp 骨盆前傾,轉向｜ch 胸 前傾,轉向,側傾｜hd 頭 前傾,轉向,張嘴
   h 右手相對兩肩中點 x,y,z｜a 武器的角度（0 向前、90 向上、180 向後）,外偏,翻面
   A 前腳（遠側）x,y,腳跟抬起,腳尖｜B 後腳（近側）｜L 左手放開握柄的程度、放開時的位置
   g 1 表示武器卡在地上，h 不用｜br 到這裡速度中斷（撞擊）
   第 1 格和第 92 格以後，擺的是他平常站著的樣子，才接得起來
   --------------------------------------------------------------------- */
const KEY=[
 {f:1,  pel:[-1,59],  pp:[0,46],  ch:[3,54,0],   hd:[0,-10,0], h:[-43,-40,20], a:[96,0,0],   A:[21,0,0,0],  B:[-15,0,0,0], L:[1,60,-10,4]},
 {f:5,  pel:[-3,53],  pp:[7,30],  ch:[16,18,9],  hd:[5,-14,0], h:[2,-16,20],   a:[122,2,14], A:[21,0,0,0],  B:[-15,0,0,0], L:[.45,40,-12,4]},
 {f:9,  pel:[-3,45],  pp:[13,20], ch:[29,-14,17],hd:[9,-14,0], h:[18,-9,13],   a:[146,3,25], A:[21,0,0,0],  B:[-15,0,0,0]},
 {f:11, pel:[2,53],   pp:[12,18], ch:[30,-15,16],hd:[6,-10,.2],h:[18,-8,13],   a:[143,3,25], A:[29,15,-12,-16],B:[-19,8,48,10]},
 {f:13, pel:[-4,46],  pp:[11,20], ch:[28,-16,18],hd:[8,-16,.1],h:[18,-9,13],   a:[147,3,27], A:[21,0,0,0],  B:[-15,0,0,0], br:1},
 {f:16, pel:[-6,39],  pp:[16,22], ch:[29,-15,18],hd:[11,-18,.1],h:[18,-9,13],  a:[151,3,28], A:[21,0,0,0],  B:[-15,0,0,0]},
 {f:19, pel:[-7,46],  pp:[9,24],  ch:[29,34,16],  hd:[5,-18,0],  h:[18,0,14],   a:[145,2,24], A:[21,0,4,0],    B:[-15,0,0,0]},
 {f:22, pel:[-8,53],  pp:[3,26],  ch:[35,27,13],   hd:[0,-17,0],  h:[35,14,13],  a:[136,1,18], A:[20,1.5,24,-6],B:[-15,0,0,0]},
 {f:25, pel:[-9.5,58],pp:[-2,22], ch:[34,19,8], hd:[0,-25,.1], h:[34,45,8],   a:[130,0,12], A:[19.5,9,28,14],B:[-15,0,0,0]},
 {f:28, pel:[-10.5,60.5],pp:[-6,20],ch:[14,13,6],hd:[1,-25,.2],h:[4,46,6],   a:[134,0,8],  A:[20,18,24,20], B:[-15,0,0,0]},
 {f:31, pel:[-11.5,61],pp:[-9,19],ch:[-3,10,4],hd:[2,-24,.35],h:[-6,51,4],   a:[143,0,4],  A:[22,25,18,16], B:[-15,0,0,0]},
 {f:35, pel:[-11.5,60.5],pp:[-10,19],ch:[-13,9,4],hd:[4,-23,.5],h:[-13,52,4],a:[157,0,0],  A:[25,28,14,12], B:[-15,0,2,0]},
 {f:37, pel:[-4,58.5],pp:[-6,14], ch:[-15,11,4],hd:[5,-24,.6], h:[-15,51,4],  a:[170,0,0],  A:[37,20,0,0],   B:[-15,0,12,0]},
 {f:39, pel:[8,51.5], pp:[4,4],  ch:[-18,12,4], hd:[7,-22,.8], h:[-17,50,4],  a:[186,0,0],  A:[49,5,-14,-14],B:[-15,0,24,0]},
 {f:40, pel:[14,47.5],pp:[10,-3],  ch:[-18,12,4],  hd:[8,-20,.9], h:[-17,49.5,4],a:[191,0,0],  A:[52,0,0,0],    B:[-15,0,29,0],br:1},
 {f:41, pel:[18.5,44.5],pp:[15,-9],ch:[-3,8,4], hd:[10,-14,1],  h:[-7,51,4],   a:[172,0,0],  A:[52,0,0,0],    B:[-15,0,33,0]},
 {f:42, pel:[22,42],  pp:[19,-14],ch:[38,-1,4],   hd:[13,-5,1],   h:[18,46,4],   a:[128,0,2],  A:[52,0,0,0],    B:[-15,0,36,0]},
 {f:43, pel:[24.8,39.8],pp:[22,-18],ch:[64,-15,5],hd:[18,10,1], h:[43,20,5],   a:[60,0,3],   A:[52,0,0,0],    B:[-15,0,39,0]},
 {f:44, pel:[26.8,38],pp:[24,-21],ch:[61,-20,6], hd:[20,16,1],  h:[47,-14,6],  a:[-3,0,4],   A:[52,0,0,0],    B:[-15,0,41,0],br:1},
 {f:45, pel:[27.2,37.6],pp:[25,-22],ch:[60,-22,6],hd:[21,17,1], h:[46,-17,6],  a:[-5,0,5],   A:[52,0,0,0],    B:[-15,0,41,0]},
 {f:49, pel:[27.5,37.3],pp:[25,-22],ch:[59.6,-22.6,6],hd:[21,17,.9],h:[45.8,-17.5,6],a:[-5.4,0,5],A:[52,0,0,0],  B:[-15,0,41,0]},
 {f:54, pel:[27.9,36.9],pp:[26,-22],ch:[59,-24,6],hd:[21,17,.9],h:[45,-19,6],  a:[-6,0,5],   A:[52,0,0,0],    B:[-15,0,41,0]},
 {f:56, pel:[29,35.4],pp:[29,-24],ch:[53,-33,9], hd:[25,18,1],  h:[39,-27,6],  a:[-9,0,6],   A:[52,0,0,0],    B:[-15,0,43,0]},
 {f:59, pel:[30.5,33.5],pp:[33,-25],ch:[59,-35,8],hd:[29,18,1], h:[29,-33,4],  a:[-13.5,0,8],A:[52,0,0,0],    B:[-15,0,46,0],g:1,br:1},
 {f:61, pel:[31,30.6],pp:[36,-24],ch:[64,-34,8], hd:[34,16,.7], h:[29,-33,4],  a:[-12,0,8],  A:[52,0,0,0],    B:[-15,0,47,0],g:1},
 {f:63, pel:[30.6,30.6],pp:[36,-23],ch:[63,-32,8],hd:[34,14,.5],h:[29,-33,4],  a:[-12.2,0,8],A:[52,0,0,0],    B:[-15,0,46,0],g:1},
 {f:68, pel:[28,33],  pp:[32,-18],ch:[56,-24,6], hd:[29,8,.4],  h:[31,-34,4],  a:[-13.5,0,8],A:[52,0,0,0],    B:[-15,0,42,0],g:1},
 {f:74, pel:[26,34.5],pp:[28,-10],ch:[51,-12,4], hd:[21,0,.2],  h:[33,-37,4],  a:[-14.6,0,8],A:[52,0,0,0],    B:[-15,0,35,0],g:1},
 {f:77, pel:[21,34],  pp:[27,-4], ch:[50,-6,4],  hd:[17,-2,.3], h:[37,-37,4],  a:[-15,0,8],  A:[52,0,2,0],    B:[-15,0,24,0],g:1},
 {f:80, pel:[10,39.5],   pp:[16,6],  ch:[33,6,2],   hd:[12,-6,.6], h:[39,-27,7],  a:[-9,0,8],   A:[52,0,18,0],   B:[-15,0,8,0]},
 {f:83, pel:[-.5,46.5],pp:[6,14], ch:[14,18,-2], hd:[4,-10,.7], h:[34,-10,10], a:[17,0,10],  A:[45,6,24,14],  B:[-15,0,0,0]},
 {f:86, pel:[-3.5,54], pp:[0,24],  ch:[20,8,6],   hd:[-1,-14,.3],h:[29,-13,15],  a:[58,1,8],   A:[33,7.5,12,6],B:[-15,0,0,0], L:[.35,42,-10,6]},
 {f:89, pel:[-2.5,57.5],pp:[-1,36],ch:[8,40,2],   hd:[-1,-12,0],h:[-14,-26,20], a:[93,0,2],   A:[24,3,-4,-6],B:[-15,0,0,0], L:[.85,56,-12,4]},
 {f:92, pel:[-1,56],  pp:[2,45],  ch:[5,53,0],   hd:[2,-10,0], h:[-42,-41,20], a:[96,0,0],   A:[21,0,0,0],  B:[-15,0,0,0], L:[1,60,-11,4]},
 {f:100,pel:[-1,59],  pp:[0,46],  ch:[3,54,0],   hd:[0,-10,0], h:[-43,-40,20], a:[96,0,0],   A:[21,0,0,0],  B:[-15,0,0,0], L:[1,60,-10,4]}
];
const CH=['pel','pp','ch','hd','h','a','A','B','L'];for(const k of KEY){k.L=k.L||[0,40,-12,4];if(k.f>=56&&k.f<=80)k.a[0]+=WEAPONS[WEAPON].lift*(k.f===56?.4:k.f===80?.5:1)}
const FLAT=KEY.map(k=>CH.flatMap(c=>k[c]));
/* 保形三次曲線：經過每一張原畫、不亂衝過頭；br 的地方兩側速度各算各的，撞擊才會有「頓」 */
const SLOPE=(()=>{const n=KEY.length,m=FLAT[0].length,L=[],R=[];for(let i=0;i<n;i++){L.push([]);R.push([]);for(let c=0;c<m;c++){const d=(a,b)=>(FLAT[b][c]-FLAT[a][c])/(KEY[b].f-KEY[a].f);
  let s;if(i===0||i===n-1)s=0;else if(KEY[i].br){L[i][c]=d(i-1,i)*1.25;R[i][c]=d(i,i+1);continue}else{const p=d(i-1,i),q=d(i,i+1);s=p*q<=0?0:2*p*q/(p+q)}L[i][c]=R[i][c]=s}}return{L,R}})();
function unflat(v){const o={};let i=0;for(const c of CH){const n=KEY[0][c].length;o[c]=v.slice(i,i+=n)}return o}
function poseAt(f){let i=0;while(i<KEY.length-2&&f>=KEY[i+1].f)i++;const a=KEY[i],b=KEY[i+1],h=b.f-a.f,t=clamp((f-a.f)/h,0,1),t2=t*t,t3=t2*t,h0=2*t3-3*t2+1,h1=t3-2*t2+t,h2=-2*t3+3*t2,h3=t3-t2;
  const o=unflat(FLAT[i].map((v,c)=>h0*v+h1*h*SLOPE.R[i][c]+h2*FLAT[i+1][c]+h3*h*SLOPE.L[i+1][c]));o.stuck=a.g&&b.g?1:0;o.from=a.g&&!b.g?1-t:0;o.to=!a.g&&b.g?t:0;return o}

const LG=[27,26],AR=[36,35],GRIP=15;
function ik(a,c,l1,l2,pole){let d=sub(c,a),L=len(d);const M=(l1+l2)*.995;let over=0;if(L>M){over=L-M;c=add(a,mul(d,M/L));d=sub(c,a);L=M}const x=(l1*l1-l2*l2+L*L)/(2*L),y=Math.sqrt(Math.max(0,l1*l1-x*x)),n=mul(d,1/L);let q=sub(pole,mul(n,dot(pole,n)));q=nor(q);return{b:add(add(a,n,x),q,y),c,over}}
function rig(p){
  const s={p};const bp=s.bp=basis(p.pp[0],p.pp[1],p.ch[2]*.3),bc=s.bc=basis(...p.ch),pel=s.pel=[p.pel[0],p.pel[1],0];
  const mid=basis(lerp(p.pp[0],p.ch[0],.45),lerp(p.pp[1],p.ch[1],.5),p.ch[2]*.6);
  s.waist=add(add(pel,bp.u,6),mid.u,7);s.chest=add(s.waist,mid.u,4);s.chest=add(s.chest,bc.u,9);s.top=add(s.chest,bc.u,13);
  /* 脊椎取樣：位置＋該高度的截面方向 */
  const cp=[add(pel,bp.u,-5),pel,s.waist,s.chest,s.top,add(s.top,bc.u,7)],bs=[bp,bp,mid,bc,bc,bc];
  s.spine=t=>{const u=clamp(t,0,1)*3,i=Math.min(2,Math.floor(u)),k=u-i,a=cp[i],b=cp[i+1],c=cp[i+2],d=cp[i+3],g=(j)=>.5*(2*b[j]+(c[j]-a[j])*k+(2*a[j]-5*b[j]+4*c[j]-d[j])*k*k+(3*b[j]-a[j]-3*c[j]+d[j])*k*k*k);const A=bs[i+1],B=bs[i+2];const f=nor(mix(A.f,B.f,k)),u2=nor(mix(A.u,B.u,k)),r=nor(cross(f,u2));return{o:[g(0),g(1),g(2)],f,u:nor(cross(r,f)),r}};
  const sh=add(s.top,bc.u,-2);s.sh=sh;
  /* 劍 */
  const an=p.a[0]*D2R,tz=p.a[1]*D2R;let dir=[Math.cos(an)*Math.cos(tz),Math.sin(an)*Math.cos(tz),Math.sin(tz)],hand=add(sh,p.h);
  const tipG=[TIPX,TIPY,6],stuckHand=sub(tipG,mul(dir,BL+GRIP*.45));const w=p.stuck?1:Math.max(smooth(p.from),p.to*p.to*p.to);if(w)hand=mix(hand,stuckHand,w);
  /* 肩胛會跟著手走：手舉高肩膀聳起，手前伸肩膀前送 */
  const sho=sd=>{let q=at(sh,bc,0,0,25*sd);const d=sub(hand,q),l=len(d);return add(q,mul(d,1/l),clamp((l-34)*.34,0,9))};
  s.SR=sho(1);s.SL=sho(-1);
  /* 兩手都要握得到：太遠就把劍往身體帶（卡在地上時由身體去配合，姿勢表已經調到握得到） */
  const M=(AR[0]+AR[1])*.985;s.reach=0;if(w<1)for(let i=0;i<4;i++){for(const[q,o]of p.L[0]>.05?[[s.SR,0]]:[[s.SR,0],[s.SL,-GRIP]]){const t=add(hand,dir,o),d=sub(t,q),l=len(d);if(l>M){s.reach=Math.max(s.reach,l-M);hand=add(hand,mul(d,-(l-M)/l))}}}
  s.dir=dir;s.hand=hand;s.free=p.L[0];s.handL=mix(add(hand,dir,-GRIP),add(sh,p.L.slice(1)),smooth(s.free));s.guard=add(hand,dir,GRIP*.45);s.tip=add(s.guard,dir,BL);s.pom=add(hand,dir,-GRIP-TAIL);
  const flat=nor(cross(dir,[0,0,1])),ro=p.a[2]*D2R;s.edge=nor(add(mul(flat,Math.cos(ro)),[0,0,1],Math.sin(ro)));s.nrm=nor(cross(s.edge,dir));
  const arm=(S,T,sd)=>{const up=dot(sub(T,S),bc.u),k=smooth((up+2)/26);const lo=add(add(mul(bc.u,-1),bc.f,-.55),bc.r,.75*sd),hi=add(add(mul(bc.f,sd<0?.15:-.5),bc.u,.1),bc.r,1.1*sd);const r=ik(S,T,AR[0],AR[1],nor(mix(nor(lo),nor(hi),k)));return{a:S,b:r.b,c:r.c,over:r.over,flex:1-clamp((len(sub(T,S))-20)/46,0,1)}};
  s.aR=arm(s.SR,s.hand,1);s.aL=arm(s.SL,s.handL,-1);
  const leg=(F,sd)=>{const z=sd*14,ph=F[2]*D2R,ball=[F[0],F[1]+2,z],an=[ball[0]-14*Math.cos(ph)+9*Math.sin(ph),ball[1]+14*Math.sin(ph)+8*Math.cos(ph),z],hip=at(pel,bp,0,-3,sd*12);const r=ik(hip,an,LG[0],LG[1],nor([1,.15,sd*.32]));return{a:hip,b:r.b,c:an,ball,ph,toe:F[3]*D2R,air:F[1]>.3,over:r.over,z}};
  s.lA=leg(p.A,-1);s.lB=leg(p.B,1);
  s.neck=add(s.top,bc.u,3);const hb=s.hb=basis(p.hd[0],p.ch[1]+p.hd[1],p.ch[2]*.3);s.head=add(add(add(s.neck,bc.u,4),hb.u,10.5),hb.f,7);s.jaw=p.hd[2];
  return s}


const LOOPS=2,CC=8,CR=7,SC=15,SR=4;
function simulate(pf){
  const out=[];let cape=null,tab=null,skirt=null,fur=null,neck=null;const G=-.16;
  const vstep=(q,drag,g,w=0)=>{const v=[(q.p[0]-q.o[0])*drag,(q.p[1]-q.o[1])*drag,(q.p[2]-q.o[2])*drag];const l=len(v),m=l>2.6?2.6/l:1;q.o=q.p;q.p=[q.p[0]+v[0]*m+w,q.p[1]+v[1]*m+g,q.p[2]+v[2]*m]};
  const link=(a,b,L,wa=.5,wb=.5)=>{const d=sub(b.p,a.p),l=len(d)||1,k=(l-L)/l;a.p=add(a.p,d,k*wa);b.p=add(b.p,d,-k*wb)};
  const spring=(o,v,k,c)=>{for(let n=0;n<3;n++){o.vx+=(-v[0]*.95-o.x)*k;o.vy+=(-v[1]*.95-o.y)*k;o.vx*=c;o.vy*=c;o.x+=o.vx;o.y+=o.vy}};
  let prev=null;
  for(let loop=0;loop<LOOPS;loop++)for(let f=1;f<=N;f++){
    const s=rig(pf(f));const SUB=4;if(!prev)prev=s;
    const roots=q=>Array.from({length:CC},(_,i)=>{const t=i/(CC-1),a=lerp(75,285,t)*D2R;return at(q.sh,q.bc,Math.cos(a)*19,-3-3*Math.abs(Math.cos(a)),Math.sin(a)*24)}),r0=roots(prev),r1=roots(s);
    if(!cape){cape=[];for(let j=0;j<CR;j++)for(let i=0;i<CC;i++){const q=add(add(r1[i],[0,-1,0],j*12.5),s.bc.f,-j*2);cape.push({p:q,o:q})}}
    const tr=q=>[at(q.pel,q.bp,26,0,-9),at(q.pel,q.bp,26,0,9)],t0=tr(prev),t1=tr(s);
    if(!tab){tab=[];for(let j=0;j<5;j++)for(let i=0;i<2;i++){const q=add(t1[i],[0,-1,0],j*7);tab.push({p:q,o:q})}}
    const sr=q=>Array.from({length:SC},(_,i)=>{const a=lerp(24,336,i/(SC-1))*D2R;return at(q.pel,q.bp,Math.cos(a)*22+2,0,Math.sin(a)*24)}),k0=sr(prev),k1=sr(s);
    if(!skirt){skirt=[];for(let j=0;j<SR;j++)for(let i=0;i<SC;i++){const q=add(k1[i],[0,-1,0],j*8.4);skirt.push({p:q,o:q})}}
    if(!fur){fur={x:0,y:0,vx:0,vy:0,h:s.head};neck={x:0,y:0,vx:0,vy:0,h:s.top}}
    for(let k=1;k<=SUB;k++){const t=k/SUB,wind=-.012-.009*Math.sin((f+t)/N*TAU*3)-(f>9&&f<14?.2:0);
      for(const q of cape)vstep(q,.972,G/SUB*1.25,wind);for(const q of tab)vstep(q,.968,G/SUB*1.8);for(const q of skirt)vstep(q,.93,G/SUB*2);for(let i=0;i<SC;i++){const r=mix(k0[i],k1[i],t),o=nor(mul(sub(r,s.pel),[1,0,1][0]));for(let j=1;j<SR;j++){const q=skirt[j*SC+i],w=[r[0]+o[0]*j*1.6,r[1]-j*8.4,r[2]+o[2]*j*1.6];q.p=mix(q.p,w,.1)}}
      for(let it=0;it<5;it++){
        for(let i=0;i<CC;i++)cape[i].p=mix(r0[i],r1[i],t);
        for(let j=1;j<CR;j++)for(let i=0;i<CC;i++){const q=cape[j*CC+i];link(cape[(j-1)*CC+i],q,12.5,j===1?0:.35,j===1?1:.65);if(i)link(cape[j*CC+i-1],q,10+j*1.6);if(j>1)link(cape[(j-2)*CC+i],q,24.4,.1,.3)}
        for(let i=0;i<2;i++)tab[i].p=mix(t0[i],t1[i],t);for(let j=1;j<5;j++){for(let i=0;i<2;i++)link(tab[(j-1)*2+i],tab[j*2+i],7.2,j===1?0:.4,j===1?1:.6);link(tab[j*2],tab[j*2+1],18)}
        for(let i=0;i<SC;i++)skirt[i].p=mix(k0[i],k1[i],t);
        for(let j=1;j<SR;j++)for(let i=0;i<SC;i++){const q=skirt[j*SC+i];link(skirt[(j-1)*SC+i],q,9,j===1?0:.35,j===1?1:.65);if(i)link(skirt[j*SC+i-1],q,8.6+j*1.1)}
        const ball=(q,c,r)=>{const d=sub(q.p,c),l=len(d);if(l<r)q.p=add(c,d,r/(l||1))},cap=(q,a,b,r)=>{const d=sub(b,a),k=clamp(dot(sub(q.p,a),d)/dot(d,d),0,1);ball(q,add(a,d,k),r)};
        for(let j=1;j<CR;j++)for(let i=0;i<CC;i++){const q=cape[j*CC+i];cap(q,s.pel,s.chest,24);cap(q,s.lB.a,s.lB.b,17);cap(q,s.lB.b,s.lB.c,14);cap(q,s.lA.a,s.lA.b,15);const df=dot(sub(q.p,s.pel),s.bp.f)-(3-j);if(j>2&&df>0)q.p=add(q.p,s.bp.f,-df);if(q.p[1]<2){q.p[1]=2;q.o=mix(q.o,q.p,.5)}}
        for(const l of[s.lA,s.lB]){for(let j=1;j<5;j++)for(let i=0;i<2;i++){cap(tab[j*2+i],l.a,l.b,17);cap(tab[j*2+i],l.b,l.c,14)}for(let j=1;j<SR;j++)for(let i=0;i<SC;i++){const q=skirt[j*SC+i];cap(q,l.a,l.b,16.5);if(q.p[1]<2)q.p[1]=2}}
      }}
    /* 毛尖、獸牙項鍊：各有自己的彈簧，落後於頭和胸口 */
    spring(fur,[s.head[0]-fur.h[0],s.head[1]-fur.h[1]],.16,.84);fur.h=s.head;spring(neck,[s.top[0]-neck.h[0],s.top[1]-neck.h[1]],.05,.92);neck.h=s.top;
    prev=s;if(loop===LOOPS-1){s.cape=cape.map(q=>q.p);s.tab=tab.map(q=>q.p);s.skirt=skirt.map(q=>q.p);s.fur=[clamp(fur.x,-8,8),clamp(fur.y,-8,8)];s.nk=[clamp(neck.x,-12,12),clamp(neck.y,-9,9)];out[f]=s}
  }
  return out}

const INK='#0a0910',RUNE='#4fdcff';
const dim=(c,k=.72)=>c.map(h=>{const v=parseInt(h.slice(1),16);return'#'+[v>>16,v>>8&255,v&255].map((q,i)=>Math.round(q*k+[6,10,16][i]*(1-k)).toString(16).padStart(2,'0')).join('')});
const C={fur:['#7c441e','#a5632f','#c4823f'],furL:['#a86c34','#c98a49','#dea662'],furD:['#46240f','#6a3b1d','#875028'],belly:['#ae7e46','#d2a166','#e8bf88'],muz:['#c4a06c','#e9cb9a','#fae9c8'],white:['#94a5c0','#ced8e6','#e6edf6'],white2:['#6f83a4','#9db0cb','#bccade'],leath:['#472a20','#6d3f2b','#8c573c'],leathD:['#2e1a16','#4a2b22','#65402f'],iron:['#55657f','#8495b0','#c6d4e6'],edge:['#9fb4cc','#d3e2f2','#ffffff'],bronze:['#94632a','#d59a45','#f4cc80'],cloth:['#1d4260','#2f5f86','#4c86b0'],hair:['#2a150b','#4a2716','#69401f'],cream:['#c8b088','#f0dfc0','#fffaee'],nose:['#140d12','#2a1d22','#5a464e'],inner:['#5e2f27','#8a4a3a','#a86452']};
let X;const O=1.25*SS;const LX=.5*SS,LY=-.85*SS;
const h01=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)};
function area(q){let a=0;for(let i=0;i<q.length;i++){const p=q[i],r=q[(i+1)%q.length];a+=p[0]*r[1]-r[0]*p[1]}return a}
function poly(path,q){if(area(q)<0)q=q.slice().reverse();path.moveTo(q[0][0],q[0][1]);for(let i=1;i<q.length;i++)path.lineTo(q[i][0],q[i][1]);path.closePath();return path}
function curve(path,q,ten=1){if(area(q)<0)q=q.slice().reverse();const n=q.length;path.moveTo(q[0][0],q[0][1]);for(let i=0;i<n;i++){const a=q[(i-1+n)%n],b=q[i],c=q[(i+1)%n],d=q[(i+2)%n],k=ten/6;path.bezierCurveTo(b[0]+(c[0]-a[0])*k,b[1]+(c[1]-a[1])*k,c[0]-(d[0]-b[0])*k,c[1]-(d[1]-b[1])*k,c[0],c[1])}path.closePath();return path}
/* cells：[多邊形, 明暗 -1~1]，切面的深淺 */
function shade(path,c,dk=2.6,li=1.5,o=O,cells){if(o){X.lineJoin='round';X.lineWidth=o*2;X.strokeStyle=INK;X.stroke(path)}X.save();X.clip(path);X.fillStyle=c[0];X.fill(path);X.save();X.translate(LX*dk,LY*dk);X.clip(path);X.translate(-LX*dk,-LY*dk);X.fillStyle=c[2];X.fill(path);X.translate(-LX*li,-LY*li);X.fillStyle=c[1];X.fill(path);X.restore();
  if(cells)for(const[q,v]of cells){X.fillStyle=v>0?`rgba(255,236,200,${v*.17})`:`rgba(16,6,18,${-v*.17})`;X.beginPath();q.forEach((p,i)=>i?X.lineTo(p[0],p[1]):X.moveTo(p[0],p[1]));X.fill()}X.restore()}
function line(q,c=INK,w=1,ten=1){if(q.length<2)return;X.beginPath();X.moveTo(q[0][0],q[0][1]);for(let i=0;i<q.length-1;i++){const a=q[Math.max(0,i-1)],b=q[i],d=q[i+1],e=q[Math.min(q.length-1,i+2)],k=ten/6;X.bezierCurveTo(b[0]+(d[0]-a[0])*k,b[1]+(d[1]-a[1])*k,d[0]-(e[0]-b[0])*k,d[1]-(e[1]-b[1])*k,d[0],d[1])}X.strokeStyle=c;X.lineWidth=w*SS;X.lineCap='round';X.lineJoin='round';X.stroke()}
/* 兩頭尖的筆觸：肌肉線、戰紋 */
function brush(q,w,c,ink=0){const n=q.length,L=[],R=[],D=[];const pt=t=>{const u=t*(n-1),i=Math.min(n-2,Math.floor(u)),k=u-i,a=q[Math.max(0,i-1)],b=q[i],d=q[i+1],e=q[Math.min(n-1,i+2)];const f=j=>.5*(2*b[j]+(d[j]-a[j])*k+(2*a[j]-5*b[j]+4*d[j]-e[j])*k*k+(3*b[j]-a[j]-3*d[j]+e[j])*k*k*k);return[f(0),f(1)]};for(let i=0;i<=12;i++)D.push(pt(i/12));D.forEach((p,i)=>{const a=D[Math.max(0,i-1)],b=D[Math.min(12,i+1)],m=Math.hypot(b[0]-a[0],b[1]-a[1])||1,k=Math.sin((i/12*.94+.03)*Math.PI)*w*SS/2;L.push([p[0]-(b[1]-a[1])/m*k,p[1]+(b[0]-a[0])/m*k]);R.push([p[0]+(b[1]-a[1])/m*k,p[1]-(b[0]-a[0])/m*k])});const p=new Path2D();poly(p,L.concat(R.reverse()));if(ink){X.strokeStyle=INK;X.lineWidth=ink*SS*2;X.lineJoin='round';X.stroke(p)}X.fillStyle=c;X.fill(p)}
function ell(c,a,b,d){const q=P(c),A=Pv(a),B=Pv(b),D=Pv(d),xx=A[0]*A[0]+B[0]*B[0]+D[0]*D[0],yy=A[1]*A[1]+B[1]*B[1]+D[1]*D[1],xy=A[0]*A[1]+B[0]*B[1]+D[0]*D[1],t=(xx+yy)/2,m=Math.sqrt(((xx-yy)/2)**2+xy*xy),an=.5*Math.atan2(2*xy,xx-yy),r1=Math.sqrt(t+m),r2=Math.sqrt(Math.max(0,t-m)),out=[];for(let i=0;i<20;i++){const u=i/20*TAU,x=Math.cos(u)*r1,y=Math.sin(u)*r2;out.push([q[0]+x*Math.cos(an)-y*Math.sin(an),q[1]+x*Math.sin(an)+y*Math.cos(an)])}return out}
const ellB=(c,b,f,u,r)=>ell(c,mul(b.f,f),mul(b.u,u),mul(b.r,r));
const path=(...q)=>{const p=new Path2D();for(const x of q)curve(p,x);return p},sharp=(...q)=>{const p=new Path2D();for(const x of q)poly(p,x);return p};
/* 鋸齒毛邊：沿著一串點，每兩點之間長出一根尖毛 */
function fringe(q,len,dir){const o=[];for(let i=0;i<q.length-1;i++){const a=q[i],b=q[i+1],k=len*(.75+h01(i*3.1+len)*.5);o.push(a,[lerp(a[0],b[0],.55)+dir[0]*k,lerp(a[1],b[1],.55)+dir[1]*k])}o.push(q[q.length-1]);return o}
/* 四肢：沿著彎曲的骨線，用當下的肌肉粗細算出左右兩條輪廓 */
function tube(a,b,c,rad,bend=.3){const L=[];const n=22;for(let i=0;i<=n;i++){const t=i/n*2;let q;const e=bend;if(t<1-e)q=mix(a,b,t);else if(t>1+e)q=mix(b,c,t-1);else{const u=(t-1+e)/(2*e),p0=mix(a,b,1-e),p2=mix(b,c,e);q=mix(mix(p0,b,u),mix(b,p2,u),u)}L.push({t:t/2,q:P(q),w:q})}
  const A=P(a),B=P(b),Cc=P(c),sg=Math.sign((B[0]-A[0])*(Cc[1]-B[1])-(B[1]-A[1])*(Cc[0]-B[0]))||1;let pn=null;
  L.forEach((e,i)=>{const p=L[Math.max(0,i-1)].q,q=L[Math.min(n,i+1)].q;let dx=q[0]-p[0],dy=q[1]-p[1],m=Math.hypot(dx,dy);let nx,ny;if(m<.6&&pn)[nx,ny]=pn;else{nx=-dy/m;ny=dx/m}pn=[nx,ny];const[ri,ro]=rad(e.t);const u=(sg>0?ri:ro)*K*SS,v=(sg>0?ro:ri)*K*SS;e.l=[e.q[0]+nx*u,e.q[1]+ny*u];e.r=[e.q[0]-nx*v,e.q[1]-ny*v];e.sg=sg});
  const T={L,at:(t,k)=>{const e=L[clamp(Math.round(t*n),0,n)],s=e.sg>0?k:-k,a=s>0?e.l:e.r;return[lerp(e.q[0],a[0],Math.abs(s)),lerp(e.q[1],a[1],Math.abs(s))]},
    out:(t0,t1)=>{const S=L.slice(Math.round(t0*n),Math.round(t1*n)+1);return S.map(e=>e.l).concat(S.slice().reverse().map(e=>e.r))},
    cells:(t0,t1,m,seed)=>{const o=[],V=[-1.1,-.36,.3,1.1];for(let j=0;j<3;j++)for(let i=0;i<m;i++){const sk=(j-1)*.03,u=v=>clamp(lerp(t0,t1,v)+sk,0,1),a=u((i+(j&1)*.4)/m),b=u((i+1+(j&1)*.4)/m);o.push([[T.at(a,V[j]),T.at(b,V[j]),T.at(b,V[j+1]),T.at(a,V[j+1])],h01(seed+j*7.3+i*3.7)*2-1])}return o}};return T}
const prof=(pts)=>t=>{let i=0;while(i<pts.length-2&&t>pts[i+1][0])i++;const a=pts[i],b=pts[i+1],k=smooth((t-a[0])/(b[0]-a[0]));return[lerp(a[1],b[1],k),lerp(a[2],b[2],k)]};

/* ---------------- 腿：皮褲、白毛護腿、光腳有爪 ---------------- */
function drawLeg(s,l,near){const D=c=>near?c:dim(c);
  const comp=1-clamp((len(sub(l.c,l.a))-30)/22,0,1);/* 蹲得越低，大腿和小腿肚擠得越鼓 */
  const T=tube(l.a,l.b,l.c,prof([[0,16.5,16.5],[.2,16+comp*1.5,17+comp*2],[.42,12.4,13.4],[.5,11.4,12.2],[.62,12.6+comp,11],[.8,11.4,10.6],[1,10,10]]),.24);
  const cs=Math.cos(l.ph),sn=Math.sin(l.ph),b=l.ball,tp=l.toe,q=(x,y,z=0)=>P(add(b,[x*cs+y*sn,-x*sn+y*cs,z])),tq=(x,y,z=0)=>P(add(b,[x*Math.cos(tp)+y*Math.sin(tp),-x*Math.sin(tp)+y*Math.cos(tp),z]));
  /* 熊掌：腳跟、掌、趾各有位置，腳跟離地時腳趾仍貼地彎折 */
  const foot=path([q(-23,-1.4),q(-12,-2),q(-1,-2),tq(8,-2),tq(15,-1.8),tq(17,1.6),tq(13.5,5.6),tq(6,8.6),q(-3,12.5),q(-7,19),q(-21,19),q(-24,10),q(-25,3)]);
  shade(path(T.out(0,.74)),D(C.leathD),3,1.2,O,T.cells(0,.74,5,near?3:9));
  brush([T.at(.1,.3),T.at(.26,.05),T.at(.42,.35)],1.6,D(C.leathD)[0]);brush([T.at(.4,.95),T.at(.45,.4),T.at(.47,-.1)],1.8,INK);
  shade(foot,D(C.fur),3,1.4,O,[[[q(-26,20),q(-12,20),q(-9,-3),q(-26,-3)],-.5],[[q(-2,14),tq(9,9),tq(6,-3),q(-6,-3)],.5]]);
  for(const[x,z]of[[7,6],[11.5,2],[15,-2]]){shade(sharp([tq(x-2.6,3.4,z),tq(x+1.6,3.2,z),tq(x+5.4,-1.9,z),tq(x,-1.2,z)]),D(C.cream),.8,.5,O*.6)}
  brush([tq(4,-1,7),tq(5,3,7),tq(3,6,7)],1.3,INK);
  /* 毛護腿：上緣紮皮帶，下緣的毛跟著腳踝 */
  const e=T.L[21],d=[T.L[21].q[0]-T.L[18].q[0],T.L[21].q[1]-T.L[18].q[1]],m=Math.hypot(...d)||1,ed=[];for(let i=0;i<=5;i++)ed.push(T.at(.93,lerp(-1.22,1.22,i/5)));
  const cuff=[T.at(.62,1.16),T.at(.62,-1.16),T.at(.78,-1.2),...fringe(ed,5.4*SS*K,[d[0]/m,d[1]/m]),T.at(.78,1.2)];
  shade(sharp(cuff),D(C.white),3.2,1,O,T.cells(.6,1.05,2,near?31:47).map(([a,v])=>[a,-Math.abs(v)*1.3]));
  const st=[T.at(.7,1.2),T.at(.715,0),T.at(.7,-1.2)];line(st,INK,6.4);line(st,D(C.leath)[1],4.2)}

/* ---------------- 手臂 ---------------- */
function drawArm(s,a,near,low){const D=c=>near?c:dim(c),f=a.flex;
  const T=tube(a.a,a.b,a.c,prof([[0,13,13.4],[.14,13.2+f*1.6,13.6],[.28,12.4+f*3.4,12+f*1.2],[.44,9.4,9.8],[.5,9,9.6],[.62,11.4+f*.6,10.8],[.8,10,9.6],[1,7.6,7.6]]),.32);
  shade(path(T.out(low?.46:0,.68)),D(C.fur),3.4,1.5,O,T.cells(low?.46:0,.68,low?2:5,near?13:17));if(!low){
  /* 三角肌、二頭肌、三頭肌的分界：彎得越多，二頭肌擠得越高 */
  brush([T.at(.16,-.55),T.at(.24,-.05),T.at(.22,.5)],2,INK);brush([T.at(.27,lerp(.0,.2,f)),T.at(.35,lerp(.15,.3,f)),T.at(.45,.75)],1.8,INK);brush([T.at(.3,-.5),T.at(.38,-.45),T.at(.47,-.72)],1.5,D(C.fur)[0]);
  if(f>.3)brush([T.at(.24,.66),T.at(.31,.74),T.at(.39,.62)],1.6,D(C.fur)[2]);
  for(const y of[.24,.32])brush([T.at(y,-.86),T.at(y+.035,-.3),T.at(y+.01,.3)],3.6,near?RUNE:'#2f93b4',.55)}
  /* 皮護腕、鐵箍、銅釘 */
  shade(path(T.out(.58,.97).map(p=>p)),D(C.leath),3,1.3,O,T.cells(.58,.97,3,near?23:27));
  const c=T.at(.77,-.12);X.fillStyle=INK;X.beginPath();X.arc(c[0],c[1],2.9*SS,0,TAU);X.fill();X.fillStyle=D(C.bronze)[1];X.beginPath();X.arc(c[0],c[1],1.9*SS,0,TAU);X.fill();
  for(const y of[.585,.95]){const p=T.at(y,1.12),q=T.at(y,-1.12),m=T.at(y+.02,0);line([p,m,q],INK,6.2);line([p,m,q],D(C.iron)[1],3.9);line([p,m],D(C.iron)[2],1.2)}}
function drawFist(s,h,a,near){/* 熊掌握柄：手指永遠橫過劍柄朝鏡頭的那一面，指節朝向由前臂決定 */
  const D=c=>near?c:dim(c,.8),fa=nor(sub(a.c,a.b)),d=s.dir;let o=nor(cross(d,VIEW));if(dot(o,fa)<0)o=mul(o,-1);const z=nor(add(VIEW,d,-dot(VIEW,d))),q=(x,y,k=0)=>P(add(add(add(h,d,x),o,y),z,k));
  shade(path([q(-8,-6),q(-9,1),q(-7.4,7),q(0,8.6),q(7.4,7),q(9,1),q(8,-6),q(0,-9)]),D(C.furD),2.4,1.2);
  for(const x of[-6.3,-2.1,2.1,6.3]){shade(path([q(x-2.2,-3),q(x-2.4,3),q(x-1.4,7.8),q(x+1.4,7.8),q(x+2.4,3),q(x+2.2,-3),q(x,-4.6)]),D(C.furD),1.4,.8,O*.6);shade(sharp([q(x-1.3,-2.6,2),q(x+1.3,-2.6,2),q(x+.3,-7.4,2.6)]),D(C.cream),.5,.4,O*.5)}
}
/* ---------------- 白毛披肩：從領口鋪到上臂，手抬起來就被頂上去 ---------------- */
function drawMantle(s,S,a,sd){const near=sd>0,D=c=>near?c:dim(c,.8),bc=s.bc,ad=nor(sub(a.b,a.a)),up=clamp(ad[1]*.7+.5,0,1);
  const nk=add(at(s.top,bc,-1,4,5*sd),[0,0,0]),c0=add(add(S,bc.u,1.5),bc.r,sd*1.5);
  const layer=(L,w,c,tip,seed,n,t0)=>{const T=tube(nk,c0,add(c0,ad,L),prof([[0,7*w,9*w],[.3,14*w,16*w],[.55,18.5*w,18.5*w],[1,19.5*w,19.5*w]]),.5);
    const e=T.L[22].q,f=T.L[16].q,dx=e[0]-f[0],dy=e[1]-f[1],m=Math.hypot(dx,dy)||1,ed=[];for(let i=0;i<=n;i++){const x=lerp(-1,1,i/n),b=(1-x*x)*4*K*SS*w,p=T.at(1,x);ed.push([p[0]+dx/m*b,p[1]+dy/m*b])}
    /* 毛尖：往袖口方向，加上重力和甩動 */
    const vx=dx/m*.9+s.fur[0]*.05,vy=dy/m*.9+.28-s.fur[1]*.05,out=[];for(let i=0;i<n;i++){const p=ed[i],q=ed[i+1],k=tip*(.75+h01(seed+i)*.6)*K*SS,x=(i+.5)/n*2-1,nx=-dy/m*x*-.0;out.push(p,[lerp(p[0],q[0],.62)+vx*k+nx,lerp(p[1],q[1],.62)+vy*k])}out.push(ed[n]);
    const p=new Path2D();poly(p,[...T.L.filter(e=>e.t>=t0).map(e=>T.at(e.t,-1)),...out,...T.L.slice().reverse().filter(e=>e.t>=t0).map(e=>T.at(e.t,1))]);
    const cells=T.cells(.1,1.1,4,seed).map(([q,v],i)=>[q,v>.1?-v*1.5:0]);
    shade(p,D(c),4,1.2,O,cells);};
  const k=1-up*.45,g=1-up*.18;layer(16*k,1.05*g,C.white2,9,3,5,.5);layer(8*k,g,C.white,8,11,6,0)}

/* ---------------- 軀幹：桶狀胸、大肚子 ---------------- */
const SEC=[[0,22,20,1],[.12,26,26,4],[.28,27.5,29,6.5],[.42,27.5,28.5,6],[.58,27.4,25,3],[.74,27,23,.5],[.88,25,20,0],[1,17,14,0]];
const sec=t=>{let i=0;while(i<SEC.length-2&&t>SEC[i+1][0])i++;const a=SEC[i],b=SEC[i+1],k=smooth((t-a[0])/(b[0]-a[0]));return[1,2,3].map(j=>lerp(a[j],b[j],k))};
function torso(s){
  const cen=t=>{const e=s.spine(t),q=sec(t);return Object.assign({},e,{o:add(e.o,e.f,q[2]),w:q[0],d:q[1]})};
  const surf=(t,phi,k=1)=>{const e=cen(t),c=Math.cos(phi),n=Math.sin(phi);return{p:add(add(e.o,e.f,c*e.d*k),e.r,n*e.w*k),n:nor(add(mul(e.f,c/e.d),e.r,n/e.w)),e}};
  const face=t=>{const e=cen(t);return Math.atan2(dot(e.r,VIEW)/e.w,dot(e.f,VIEW)/e.d)};
  /* 表面上的多邊形：轉到背面的部分收到輪廓邊緣，所以胸腹會隨轉身變窄、消失 */
  const patch=(pts,k=1)=>{let any=0;const q=pts.map(([t,ph])=>{const m=face(t);let d=ph*D2R-m;d=Math.atan2(Math.sin(d),Math.cos(d));if(Math.abs(d)<1.5)any++;d=clamp(d,-1.52,1.52);return P(surf(t,m+d,k).p)});return any>2?q:null};
  const vis=(pts,k=1)=>{const R=[];let run=[];for(const[t,ph]of pts){const q=surf(t,ph*D2R,k);if(dot(q.n,VIEW)>.03)run.push(P(q.p));else{if(run.length>1)R.push(run);run=[]}}if(run.length>1)R.push(run);return R};
  const band=(t0,t1,n=12,g=1)=>{const l=[],r=[];for(let i=0;i<=n;i++){const t=lerp(t0,t1,i/n),e=cen(t),a=P(cen(Math.max(0,t-.03)).o),b=P(cen(Math.min(1,t+.03)).o),dx=b[0]-a[0],dy=b[1]-a[1],m=Math.hypot(dx,dy)||1,nx=-dy/m,ny=dx/m,R=Pv(mul(e.r,e.w*g)),F=Pv(mul(e.f,e.d*g)),x=Math.hypot(R[0]*nx+R[1]*ny,F[0]*nx+F[1]*ny),c=P(e.o);l.push([c[0]+nx*x,c[1]+ny*x]);r.push([c[0]-nx*x,c[1]-ny*x])}return l.concat(r.reverse())};
  return{cen,surf,patch,vis,band}}
function drawTorso(s){const B=torso(s),cells=[];
  for(let j=0;j<7;j++)for(let i=0;i<14;i++){const t0=j/7,t1=(j+1)/7,p0=(i+(j&1)*.5)/14*360,p1=p0+26;const q=B.patch([[t0,p0],[t0,p1],[t1,p1+6],[t1,p0+6]]);if(q)cells.push([q,h01(j*13.7+i*5.3)*2-1])}
  shade(path(B.band(0,.995)),C.fur,4.6,2,O,cells);
  const strokes=(pts,w,c,k)=>{for(const q of B.vis(pts,k))brush(q,w,c)},lines=(pts,w,c,k)=>{for(const q of B.vis(pts,k))line(q,c,w)};
  const seq=(a,b,n=14)=>Array.from({length:n+1},(_,i)=>[lerp(a[0],b[0],i/n),lerp(a[1],b[1],i/n)]);
  /* 肚皮、胸肌 */
  const by=B.patch([[.1,-34],[.16,-52],[.3,-60],[.44,-50],[.54,-26],[.56,0],[.54,26],[.44,50],[.3,60],[.16,52],[.1,34]]);if(by)shade(path(by),C.belly,3.4,1.8,O*.7);
  strokes([[.36,-34],[.34,-16],[.355,0],[.34,16],[.36,34]],1.6,C.fur[0]);strokes([[.22,-30],[.2,0],[.22,30]],1.5,C.fur[0]);strokes([[.16,0],[.3,1],[.5,0]],1.4,C.fur[0]);
  for(const g of[1,-1]){const pc=B.patch([[.92,g*8],[.93,g*34],[.88,g*62],[.74,g*78],[.62,g*66],[.565,g*40],[.6,g*12],[.7,g*3]]);if(pc)shade(path(pc),C.furL,3.2,1.7,O*.75);strokes([[.8,g*84],[.64,g*70],[.565,g*42],[.6,g*12],[.66,g*2]],3,INK,1.01);
    strokes([[.52,g*76],[.44,g*72],[.4,g*82]],1.8,INK);strokes([[.44,g*88],[.36,g*80],[.33,g*92]],1.6,INK);
    strokes([[.86,180-g*20],[.72,180-g*34],[.54,180-g*18]],2.2,INK);strokes([[.9,180-g*60],[.78,180-g*48],[.7,180-g*62]],1.8,INK)}
  strokes([[.95,180],[.7,180],[.3,180]],2.2,INK);
  /* 肚子上的戰紋 */
  for(const[g,t]of[[24,.0],[36,.015],[48,.03]])for(const q of B.vis([[.42+t,g-3],[.34+t,g+4],[.25+t,g]],1.01))brush(q,4,RUNE,.55);
  /* 交叉皮帶：繞到背後 */
  for(const g of[1,-1]){const st=[...seq([.98,g*46],[.6,0],8),...seq([.6,0],[.16,-g*64],10).slice(1),...seq([.16,-g*64],[.3,-g*120],5).slice(1),...seq([.3,-g*120],[.95,-g*200],10).slice(1)];lines(st,8,INK,1.02);lines(st,5.7,C.leath[1],1.02);lines(st.map(([t,p])=>[t+.012,p]),1.1,C.leath[2],1.03)}
  const rg=B.surf(.6,0,1.03);if(dot(rg.n,VIEW)>0){const e=rg.e;shade(path(ell(rg.p,mul(e.f,1.6),mul(e.u,7.4),mul(e.r,7.4))),C.iron,1.8,1,O*.8);shade(path(ell(add(rg.p,e.f,1.4),mul(e.f,.8),mul(e.u,3.8),mul(e.r,3.8))),['#2aa8d0',RUNE,'#c4f6ff'],1,.8,O*.6)}
  /* 腰帶、熊掌扣環 */
  const bd=path(B.band(.035,.165,6,1.05));shade(bd,C.leath,3,1.4,O);X.save();X.clip(bd);const ring=t=>Array.from({length:49},(_,i)=>[t,-180+i*7.5]);for(const t of[.062,.14])lines(ring(t),1.5,C.bronze[1],1.06);X.restore()}
function drawBuckle(s){const B=torso(s),b=B.surf(.1,0,1.1);if(dot(b.n,VIEW)<-.02)return;const e=b.e,f=e.f,q=(y,x,z=1.6)=>add(add(add(b.p,f,z),e.u,y),e.r,x);
  shade(path(ell(b.p,mul(f,2.2),mul(e.u,9.6),mul(e.r,9.6))),C.bronze,2.2,1.2,O);shade(path(ell(q(0,0,1),mul(f,1.4),mul(e.u,6.6),mul(e.r,6.6))),dim(C.iron,.6),1.2,.8,O*.6);
  X.fillStyle=RUNE;X.fill(path(ell(q(-1.8,0,2.2),mul(f,.4),mul(e.u,2.3),mul(e.r,3))));for(const[y,x]of[[1.6,-3.6],[3.4,-1.4],[3.4,1.4],[1.6,3.6]])X.fill(path(ell(q(y,x,2.2),mul(f,.3),mul(e.u,1.1),mul(e.r,1.1))))}
/* 獸牙項鍊：掛在胸口，自己有延遲 */
function drawNecklace(s){const B=torso(s),n=s.nk,d=nor([n[0]*.1,-1+n[1]*.02,0]);const cord=B.vis(Array.from({length:13},(_,i)=>[.93-.07*Math.cos((i/12-.5)*Math.PI),-66+i*11]),1.05);for(const q of cord){line(q,INK,4);line(q,C.leathD[1],2.2)}
  for(const[ph,L]of[[-50,8],[-25,10],[0,12],[25,10],[50,8]]){const p=B.surf(.93-.07*Math.cos(ph/132*Math.PI),ph*D2R,1.08);if(dot(p.n,VIEW)<.06)continue;const sd=nor(cross(d,p.n)),t=(x,y)=>P(add(add(p.p,sd,x),d,y));shade(path([t(-2.3,0),t(2.3,0),t(1.9,L*.5),t(.2,L),t(-1.6,L*.5)]),C.cream,1,.6,O*.7);line([t(-2.2,.6),t(2.2,.6)],INK,3);line([t(-2.2,.6),t(2.2,.6)],C.bronze[1],1.7)}}
/* ---------------- 布 ---------------- */
function drawCape(s){const G=(j,i)=>s.cape[j*CC+i],Q=[],o=new Path2D();
  for(let j=0;j<CR-1;j++)for(let i=0;i<CC-1;i++){const a=G(j,i),b=G(j,i+1),n=nor(cross(sub(b,a),sub(G(j+1,i),a)));let q=[a,b,G(j+1,i+1),G(j+1,i)].map(P);
    if(j===CR-2){/* 下襬的尖角 */const m=mix(G(j+1,i),G(j+1,i+1),.5),t=P(add(m,sub(m,mix(a,b,.5)),i%2?.75:.4));q=[q[0],q[1],q[2],t,q[3]]}Q.push({q,n,z:dot(mix(a,G(j+1,i+1),.5),VIEW),j,i})}
  Q.sort((a,b)=>a.z-b.z);for(const e of Q)poly(o,e.q);X.lineJoin='round';X.strokeStyle=INK;X.lineWidth=O*2;X.stroke(o);const L=nor([.4,.8,.5]);
  for(const e of Q){const out=dot(e.n,VIEW)<0,nn=out?mul(e.n,-1):e.n,c=out?C.white:C.white2,k=dot(nn,L)*.6+(e.i%2?.18:-.16)*clamp(e.j/2,0,1)+(h01(e.i*7.7+e.j*3.1)-.5)*.34+(out?.12:-.1);const w=k>.42?c[1]:k>.12?C.white2[2]:k>-.12?C.white2[1]:C.white2[0];const p=sharp(e.q);X.fillStyle=w;X.fill(p);X.strokeStyle=w;X.lineWidth=.8*SS;X.stroke(p)}
  for(const i of[2,5])line(Array.from({length:CR},(_,j)=>P(G(j,i))),'rgba(20,24,44,.6)',1.3)}
/* 皮裙：一圈布，分成鏡頭前後兩半畫 */
function drawSkirt(s,front){const G=(j,i)=>s.skirt[j*SC+i],Q=[],o=new Path2D();for(let i=0;i<SC-1;i++){const m=mix(G(0,i),G(0,i+1),.5),z=dot(sub(m,s.pel),VIEW);if((z>-1)!==front)continue;const q=[];for(let j=0;j<SR;j++)q.push(P(G(j,i)));const e=mix(G(SR-1,i),G(SR-1,i+1),.5);q.push(P(add(e,sub(e,mix(G(SR-2,i),G(SR-2,i+1),.5)),.62)));for(let j=SR-1;j>=0;j--)q.push(P(G(j,i+1)));Q.push({q,z,i})}
  Q.sort((a,b)=>a.z-b.z);for(const e of Q)poly(o,e.q);X.lineJoin='round';X.strokeStyle=INK;X.lineWidth=O*2;X.stroke(o);
  for(const e of Q){const c=e.i%2?C.furD:C.leathD,p=sharp(e.q);const cl=front?c:dim(c,.6);shade(p,cl,2,.9,O*.35)}}
function drawTab(s){const G=(j,i)=>s.tab[j*2+i],q=[],m=j=>mix(G(j,0),G(j,1),.5);if(dot(s.bp.f,VIEW)<-.15)return;const tip=add(m(4),sub(m(4),m(3)),1.25);for(let j=0;j<5;j++)q.push(P(G(j,0)));q.push(P(tip));for(let j=4;j>=0;j--)q.push(P(G(j,1)));const p=sharp(q);shade(p,C.cloth,3,1.4,O,[[[P(G(0,0)),P(m(0)),P(m(3)),P(G(3,0))],-.6],[[P(m(1)),P(G(1,1)),P(G(3,1)),P(m(2))],.7]]);
  X.save();X.clip(p);const u=(a,k)=>P(add(a,sub(tip,m(3)),k));line([P(mix(G(3,0),G(4,0),.75)),u(m(4),.52),P(mix(G(3,1),G(4,1),.75))],INK,7.6,0);line([P(mix(G(4,0),G(3,0),.05)),u(m(4),.68),P(mix(G(4,1),G(3,1),.05))],C.bronze[1],5.4,0);X.restore();
  const g=(j,x)=>{const i=Math.floor(j),k=j-i,a=mix(G(i,0),G(i,1),x),b=mix(G(Math.min(4,i+1),0),G(Math.min(4,i+1),1),x);return P(mix(a,b,k))};line([g(1.1,.3),g(2.9,.7)],RUNE,1.9);line([g(1.1,.7),g(2.9,.3)],RUNE,1.9)}
/* ---------------- 武器 ---------------- */
function runeAt(q,k,w){const R=[[[[-5,0],[5,0]],[[4,0],[1,3.4],[-1.4,0]]],[[[-5,-2.6],[5,-2.6]],[[-5,2.6],[5,2.6]],[[2.6,-2.6],[-1,2.6]]],[[[-5,0],[5,0]],[[5,-3.6],[1,0],[5,3.6]]],[[[-5,-3],[5,3]],[[-5,3],[5,-3]]]][k%4];for(const l of R){const p=l.map(([y,x])=>q(y,x));line(p,INK,w+1.6,0);line(p,RUNE,w,0)}}
WEAPONS.sword.draw=s=>{const d=s.dir,e=s.edge,n=s.nrm,g=s.guard,q=(y,x,z=0)=>P(add(add(add(g,d,y),e,x),n,z)),fl=dot(n,VIEW)>=0?1:-1,up=dot(e,[.4,.85,.3])>0?1:-1;
  const gp=(y,x)=>P(add(add(s.hand,d,y),e,x));shade(sharp([gp(8,-2.6),gp(-GRIP-6,-2.6),gp(-GRIP-6,2.6),gp(8,2.6)]),C.leath,1,.6);for(let y=5;y>-GRIP-5;y-=4)line([gp(y,-2.4),gp(y-2,2.4)],C.leathD[0],1.2);
  shade(sharp([0,1,2,3,4,5].map(i=>{const a=i/6*TAU;return P(add(add(s.pom,d,Math.cos(a)*5.4),e,Math.sin(a)*4.6))})),C.iron,1.6,1);
  /* 劍身：開刃的兩面依翻轉角度露出不同寬度 */
  const Wd=12.5,z=2.4*fl,p=sharp([q(2,-7),q(9,-Wd),q(BL*.5,-Wd+.8),q(BL*.8,-Wd-.6),q(BL-12,-Wd+.4),q(BL,0),q(BL-12,Wd-.4),q(BL*.8,Wd+.6),q(BL*.5,Wd-.8),q(9,Wd),q(2,7)]);X.lineJoin='round';X.strokeStyle=INK;X.lineWidth=O*2.1;X.stroke(p);X.save();X.clip(p);
  const f=(a,c)=>{const r=sharp(a);X.fillStyle=c;X.fill(r)};f([q(-2,-Wd-4),q(BL+4,-Wd-4),q(BL+4,Wd+4),q(-2,Wd+4)],C.iron[1]);
  for(let i=0;i<9;i++)for(const k of[0,1]){const v=h01(i*3.3+k*9),a=i*12-6+k*5;f([q(a,k?0:-7.6,z),q(a+12,k?0:-7.6,z),q(a+15,k?7.6:0,z),q(a+3,k?7.6:0,z)],v>.5?`rgba(214,230,246,${(v-.5)*.5})`:`rgba(20,28,52,${(.5-v)*.4})`)}
  for(const k of[1,-1]){f([q(2,k*7.6,z),q(BL-15,k*7.6,z),q(BL+2,0,z*.2),q(BL-10,k*Wd*1.3),q(2,k*Wd*1.3)],k===up?C.edge[2]:C.edge[1]);line([q(3,k*7.6,z),q(BL-15,k*7.6,z),q(BL,0)],INK,1.4,0)}
  f([q(4,-up*7,z),q(BL-16,-up*7,z),q(BL-16,-up*4.6,z),q(4,-up*4.6,z)],'rgba(30,38,66,.34)');X.restore();
  for(let i=0;i<4;i++)runeAt((y,x)=>q(22+i*17+y,x,z),i,1.9);
  /* 護手：跟他的斧頭一樣，冷鐵加藍寶石 */
  shade(sharp([q(-4,-8),q(-6,-19),q(1,-22),q(5,-16),q(5.4,-7),q(8,0),q(5.4,7),q(5,16),q(1,22),q(-6,19),q(-4,8)]),C.iron,2.2,1.3);shade(sharp([q(6,0,z),q(1,-4.6,z),q(-4,0,z),q(1,4.6,z)]),['#2aa8d0',RUNE,'#c4f6ff'],1,.7,O*.7)};
/* 他的雙刃斧：跟平常拿的那一把同樣的刃形、符文和藍寶石 */
WEAPONS.axe.draw=s=>{const d=s.dir,e=s.edge,n=s.nrm,g=s.guard,q=(y,x,z=0)=>P(add(add(add(g,d,y),e,x),n,z)),fl=dot(n,VIEW)>=0?1:-1,up=dot(e,[.4,.85,.3])>0?1:-1,z=3*fl,c=BL-20;
  const gp=(y,x)=>P(add(add(s.pom,d,y),e,x)),L=len(sub(add(g,d,c-10),s.pom));
  shade(sharp([gp(8,-3),gp(-8,0),gp(8,3)]),C.iron,1,.6);shade(sharp([gp(6,-3.3),gp(L,-3.3),gp(L,3.3),gp(6,3.3)]),C.leath,1.1,.6);for(let y=9;y<L-3;y+=5.5)line([gp(y,-2.3),gp(y+3,2.3)],C.leathD[0],1.3);
  shade(sharp([q(c-15,-4.4),q(c-10,-4.4),q(c-10,4.4),q(c-15,4.4)]),C.bronze,1.1,.8);
  for(const k of[-up,up]){const o=[q(c+7,k*4),q(c+8.4,k*9),q(c+13,k*15),q(c+23,k*20.5),q(c+14,k*26),q(c+4,k*28.4),q(c-6,k*28),q(c-16,k*25),q(c-24.5,k*20),q(c-14.5,k*14.6),q(c-9,k*9),q(c-7.6,k*4)],p=path(o);
    X.lineJoin='round';X.strokeStyle=INK;X.lineWidth=O*2.2;X.stroke(p);X.save();X.clip(p);const f=(a,b)=>{const r=sharp(a);X.fillStyle=b;X.fill(r)};
    f([q(c-30,k*2),q(c+30,k*2),q(c+30,k*32),q(c-30,k*32)],C.iron[1]);
    for(let i=0;i<5;i++)for(const j of[0,1]){const v=h01(i*3.3+j*9+k),a=c-26+i*10.5+j*4,x0=3+j*9;f([q(a,k*x0),q(a+10.5,k*x0),q(a+13,k*(x0+10)),q(a+3,k*(x0+10))],v>.5?`rgba(220,234,248,${(v-.5)*.8})`:`rgba(20,28,52,${(.5-v)*.6})`)}
    const ed=[q(c+25,k*19),q(c+13,k*20.6),q(c+4,k*22),q(c-6,k*21.8),q(c-15,k*20),q(c-27,k*18.6)];f([...ed,q(c-30,k*34),q(c+30,k*34)],k===up?C.edge[2]:C.edge[1]);X.restore();X.save();X.clip(p);line(ed,INK,1.6);X.restore();
    runeAt((y,x)=>q(c-1+y*1.05,k*12.6+x*1.05,z),k===up?0:1,2.1)}
  shade(sharp([q(c+9,-2.6),q(c+20,0),q(c+9,2.6)]),C.edge,.9,.5);
  shade(sharp([q(c-11,-5.6,z),q(c+10,-5.6,z),q(c+10,5.6,z),q(c-11,5.6,z)]),dim(C.iron,.62),2,1.2);shade(sharp([q(c+5,0,z),q(c-.5,-4,z),q(c-6,0,z),q(c-.5,4,z)]),['#2aa8d0',RUNE,'#c4f6ff'],1,.7,O*.7)};
const drawSword=s=>WEAPONS[WEAPON].draw(s);
/* ---------------- 頭 ---------------- */
function drawNeck(s){const b=s.bc,hb=s.hb;shade(path(tube(add(s.top,b.u,-6),mix(s.top,s.head,.45),add(s.head,hb.f,-4),t=>[17-t*2,18-t*2],.4).out(0,1)),C.furD,3,1);
  /* 毛領 */
  const c=add(s.top,b.u,1),A=[],n=16;for(let i=0;i<n;i++){const a=i/n*TAU;for(const k of[0,1]){const t=a+k*Math.PI/n,R=k?1.32:1,p=add(add(add(c,b.f,Math.cos(t)*17*R),b.r,Math.sin(t)*20*R),b.u,k?-7:0);A.push(P(k?add(p,[s.fur[0]*.5,s.fur[1]*.4,0]):p))}}const cc=P(c);A.sort((x,y)=>Math.atan2(x[1]-cc[1],x[0]-cc[0])-Math.atan2(y[1]-cc[1],y[0]-cc[0]));const p=sharp(A);curve(p,ell(c,mul(b.f,17),mul(b.u,7),mul(b.r,20)));shade(p,C.white2,2.6,1.2)}
function drawHead(s){const HB=s.hb,HS=1.22,b={f:mul(HB.f,HS),u:mul(HB.u,HS),r:mul(HB.r,HS)},h=s.head,q=(f,u,r)=>at(h,b,f,u,r),pq=(f,u,r)=>P(q(f,u,r)),fx=s.fur,j=s.jaw,lag=(p,k)=>P(add(p,[fx[0]*k,fx[1]*k,0]));
  const tufts=(L,r,k=.7)=>L.map(([f,u,t,z])=>t?lag(q(f,u,z==null?r:z),k):pq(f,u,z==null?r:z));
  /* 後鬃 */
  shade(sharp(tufts([[5,13],[-1,17,1],[-3,12.5],[-10,16,1],[-10,10],[-18,10.5,1],[-15,5],[-22,2,1],[-16,-1],[-23,-6,1],[-16,-7],[-20,-14,1],[-12,-12],[-13,-19,1],[-5,-14],[4,-10]],1)),C.hair,2.6,1.2);
  const ear=sd=>{const e=q(-3.4,11,8.6*sd),c=add(e,[fx[0]*.15,fx[1]*.15,0]),d=nor(add(add(mul(HB.f,.6),HB.r,.62*sd),HB.u,.12)),up=nor(add(add(HB.u,HB.r,.5*sd),HB.f,-.2)),sv=nor(cross(d,up));shade(path(ell(c,mul(d,2.6),mul(up,8),mul(sv,7.6))),sd>0?C.fur:dim(C.fur,.85),2,1.2);if(dot(d,VIEW)>0){shade(path(ell(add(c,d,2),mul(d,.6),mul(up,5),mul(sv,4.6))),C.inner,1.4,.7,O*.55)}};
  ear(-1);
  /* 下顎：張嘴往下轉；鬍子和小辮子掛在下巴 */
  const jb=(k=>({f:mul(k.f,HS),u:mul(k.u,HS),r:mul(k.r,HS)}))(basis(s.p.hd[0]+4+j*42,s.p.ch[1]+s.p.hd[1],0)),jh=q(3,-6.4,0),jw=(f,u,r)=>at(jh,jb,f,u,r),jq=(f,u,r)=>P(jw(f,u,r)),jl=(f,u,r,k)=>lag(jw(f,u,r),k);
  if(j>.12)shade(path([pq(4,-4,8),pq(17,-6,5),pq(18,-6.5,0),jq(15.5,1.6,0),jq(14.5,1.2,5),jq(4,-1,8)]),['#3c0c18','#74202c','#a43c44'],1,.5);
  shade(sharp([jq(-2,-1,9),jl(-5,-9,8.5,.7),jq(1,-5.4,8.6),jl(1,-13,8,.8),jq(5,-6,8),jl(8,-14,6,.9),jq(10,-5.6,5.4),jl(15,-11,2,.9),jq(15,-3.4,0),jq(13,-1,0),jq(4,0,6)]),C.hair,1.8,1);
  for(const[f,r]of[[5.5,8.6],[11.5,5]]){const o=jw(f,-6,r),d=nor([s.nk[0]*.09,-1,0]),t=(y,x=0)=>P(add(add(o,d,y),[x,0,0]));line([t(0),t(12)],INK,5.6);for(let i=0;i<4;i++)X.fillStyle=C.hair[i%2?2:1],X.beginPath(),X.ellipse(...t(1.4+i*3),2.1*SS,1.9*SS,0,0,TAU),X.fill();line([t(11.4),t(13)],INK,6.4);line([t(11.6),t(12.8)],C.bronze[1],4)}
  shade(path(ell(jw(8.6,-2,0),mul(jb.f,8),mul(jb.u,3.6),mul(jb.r,6.6)),ell(jw(2,-1.4,0),mul(jb.f,6),mul(jb.u,4.4),mul(jb.r,8.4))),C.muz.map((c,i)=>i?C.muz[i-1]:'#a07c4c'),1.6,1,O*.8);
  /* 頭骨、臉頰、額頭 */
  const sk=path(ellB(q(0,1.6,0),b,12,12,12.4),ellB(q(4.6,2.4,0),b,8.8,9,10.2),ellB(q(-1,-4,0),b,11,9,12.6));
  shade(sk,C.fur,3.4,1.8,O,[[[pq(-14,14,8),pq(-2,15,8),pq(0,2,12),pq(-14,0,8)],-.5],[[pq(-2,15,8),pq(8,13,4),pq(6,5,9),pq(0,2,12)],.6],[[pq(8,13,4),pq(14,6,0),pq(12,2,5),pq(6,5,9)],-.3]]);
  /* 頰毛（淺色） */
  shade(sharp(tufts([[3.6,1.4],[-3,4.4],[-10,3.6,1],[-7,-.6],[-14.5,-4,1],[-8.6,-6],[-13,-11.5,1],[-6,-10.4],[-7,-17,1],[-1,-12],[1.4,-16.5,1],[4,-10],[6.4,-5]],11.6)),C.furL,2.6,1.4,O*.8);
  for(const f of[-4.6,-.4])shade(sharp([pq(f,-1.4,12.6),pq(f+2.6,-1,12.4),pq(f+3.6,-9,11.6),pq(f+1,-9.4,11.8)]),['#2aa8d0',RUNE,'#8cecff'],.7,.6,O*.6);
  /* 吻部、鼻梁、鼻子 */
  shade(path(ellB(q(12.6,-3.8,0),b,8.4,6.2,8.2),ellB(q(7.4,-3.2,0),b,5.6,6.2,8.6)),C.muz,2.8,1.6,O*.8);
  shade(path([pq(8,5.2,4),pq(13,4,3.4),pq(18.4,2.6,3),pq(18.6,2.6,-3),pq(8,5.6,-4)]),C.furL,1.4,1,O*.6);
  brush([pq(20.4,-4.6,1),pq(18,-7.4,5),pq(12,-8.4,7.8),pq(5.6,-6.4,9.2),pq(3.4,-3.6,10)],2.4,INK);
  for(const[f,u,r]of[[11,-3.4,8.2],[13.6,-4.6,7.8],[9.4,-5.4,8.6]]){const d=pq(f,u,r);X.fillStyle=INK;X.beginPath();X.arc(d[0],d[1],.8*SS,0,TAU);X.fill()}
  if(j>.35)for(const[f,u]of[[9.6,2],[12.4,2.4]])brush([pq(f-.6,u-3.4,8),pq(f+1.4,u-1.8,7.2),pq(f+3.4,u-1.4,6)],1.5,C.muz[0]);
  const tooth=(p,d,w,l)=>shade(sharp([P(add(p,HB.f,-w)),P(add(p,d,l)),P(add(p,HB.f,w))]),['#d8cfc0','#fffdf4','#ffffff'],.7,.5,O*.6);
  if(j>.12)tooth(q(16,-7,5),mul(HB.u,-1),1.8,5.5);
  tooth(jw(12.4,.4,6),nor(add(jb.u,jb.f,.1)),1.7,5.4);
  shade(path(ellB(q(20,.4,0),b,3.6,3.5,5)),C.nose,1.6,1,O*.7);const nh=pq(20.6,2.4,2.2);X.fillStyle='#9a8690';X.beginPath();X.ellipse(nh[0],nh[1],2.4*SS,1*SS,-.2,0,TAU);X.fill();
  /* 眼睛、眉骨、舊傷 */
  const eye=sd=>{const n=add(mul(HB.f,.74),HB.r,.67*sd);if(dot(n,VIEW)<.1)return;const g=(f,u,r)=>pq(f,u,r*sd);
    X.fillStyle=INK;X.fill(sharp([g(4.4,4,10.6),g(7,5,9.6),g(10.8,3,7.4),g(11.4,.6,7),g(8,.6,9.4),g(5.4,2,10.6)]));
    const w=path([g(5.8,3.4,10.4),g(8,3.8,9.4),g(10.6,1.4,7.6),g(8.2,1.2,9.6)]);X.fillStyle='#ffb52e';X.fill(w);X.save();X.clip(w);const c=g(8.6,2.6,9);X.fillStyle=INK;X.beginPath();X.arc(c[0],c[1],1.5*SS,0,TAU);X.fill();X.restore();X.fillStyle='#fff';X.beginPath();X.arc(c[0]-1*SS,c[1]-.9*SS,.55*SS,0,TAU);X.fill();
    shade(path([g(2.4,5.6,11),g(5,8.6,9.8),g(9.6,7.6,7.4),g(12.6,3.6,5.2),g(11.8,2.2,6.4),g(8,4.6,9),g(4.6,4.6,10.8)]),C.furL,1.4,1,O*.6);brush([g(2.6,5,11.2),g(7,5,9.8),g(12.4,2,6)],2.6,INK)};eye(-1);eye(1);
  shade(sharp([pq(9.6,9,3.4),pq(10.8,8.8,2.4),pq(13.4,4,2.6),pq(12.2,4,3.8)]),['#d08868','#f0b090','#ffd0b8'],.4,.4,O*.4);
  /* 額髮 */
  shade(sharp(tufts([[-7,8,0,9],[-12,15,1,6],[-5.4,13,0,5],[-6,21,1,3],[-1,15.6,0,2],[2,22,1,0],[4.4,15.4,0,0],[10,18,1,-1],[9,11.6,0,1],[12,10,1,3],[7.4,10,0,5],[6,6.8,1,8],[3.4,10.6,0,8],[0,7,1,11],[-2.6,11,0,9]],0,.6)),C.hair,2.2,1.2,O*.9);
  ear(1)}
/* ---------------- 整個角色 ---------------- */
/* 另一隻手放開握柄時畫成握拳 */
function drawFree(s){const a=s.aL,f=nor(sub(a.c,a.b)),d=nor(cross(f,VIEW));drawFist({dir:d},add(s.handL,f,5),a,true)}
function drawBear(s){const free=s.free>.3,L=()=>free?drawFree(s):drawFist(s,s.handL,s.aL,false);const back=dot(s.bc.f,VIEW)<.02,over=s.hand[1]>s.head[1]+10;
  if(!back)drawCape(s);
  drawSkirt(s,false);
  if(!free){drawArm(s,s.aL,false);drawMantle(s,s.SL,s.aL,-1)}
  drawLeg(s,s.lA,false);drawLeg(s,s.lB,true);
  drawTab(s);drawSkirt(s,true);drawTorso(s);drawBuckle(s);
  if(back)drawCape(s);
  if(free){drawArm(s,s.aL,true);drawFree(s);drawMantle(s,s.SL,s.aL,-1)}
  drawNeck(s);drawNecklace(s);
  if(over){drawSword(s);drawArm(s,s.aR,true);drawMantle(s,s.SR,s.aR,1);drawHead(s);L();drawFist(s,s.hand,s.aR,true)}
  else{drawHead(s);drawSword(s);if(!free)L();drawArm(s,s.aR,true);drawMantle(s,s.SR,s.aR,1);drawArm(s,s.aR,true,true);drawFist(s,s.hand,s.aR,true)}}

/* ---------------------------------------------------------------------
   戰鬥裡用的時間表：[秒, 影格]，中間等速。draw 是真的會畫出來的那幾張
   （舉起來經過臉前面的 21～24 不用）。hit 命中、ground 砸地、home 開始跳回原位
   --------------------------------------------------------------------- */
let S=null;
G.reel('chop',{fig:'barbarian',skills:['b_smash'],hit:1.08,ground:1.3,home:1.55,hop:[.14,.37],
  time:[[0,1],[.04,1],[.13,9],[.14,9],[.37,13],[.52,17],[.84,35],[.98,40],[1.08,44],[1.23,54],[1.30,59],[1.52,74],[1.84,92]],
  /* 同一回合再砍一次：扛斧和跳步很快帶過，蹲、舉過頭、砍穿照樣給足 */
  quick:{hit:.62,ground:.84,home:1.02,hop:[.04,.19],time:[[0,1],[.05,9],[.06,9],[.19,13],[.27,17],[.43,35],[.53,40],[.62,44],[.77,54],[.84,59],[1.0,74],[1.3,92]]},
  draw:[1,3,5,7,9,10,11,12,13,15,17,19,26,28,30,32,35,37,39,40,41,42,43,44,46,51,55,57,58,59,61,64,69,74,77,80,82,84,86,89,91,92],
  tall:492,prep(){S=S||simulate(poseAt)},paint(x,f){X=x;drawBear(S[f])},
  box(f){const s=S[f],q=[s.tip,s.pom,s.guard,s.hand,s.handL,s.head,s.pel,s.chest,s.aR.b,s.aL.b,s.SR,s.SL,s.lA.b,s.lB.b,s.lA.ball,s.lB.ball,...s.cape].map(P),x=q.map(p=>p[0]),y=q.map(p=>p[1]),m=36*K*SS;return[Math.min(...x)-m,Math.min(...y)-m,Math.max(...x)+m,Math.min(Math.max(...y)+m,14*K*SS)].map(Math.round)},
  /* 小燈籠掛在皮帶前面靠鏡頭的那一側 */
  lamp(f){const s=rig(poseAt(f));return P(at(s.pel,s.bp,9,2,16))},
  /* 武器光帶用的兩點：尖端、往柄的方向一段（插圖座標） */
  blade(f){const s=rig(poseAt(f));return[P(s.tip),P(add(s.guard,s.dir,BL*.45))]}});
})(globalThis.G);
