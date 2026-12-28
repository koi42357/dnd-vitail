/* 會多想一步的機器人（開發用，不會被遊戲載入）。在 src/rules/bot.js 之後載入，換掉 G.Bot.best；原本的留在 G.Bot.old。
   原本的機器人只看「做完這一步」的局面，改骰子本身不加分，所以幾乎不用千術、導氣。
   這一版遇到改骰子或生出新骰子的招式，會再試一次「接著用這顆骰子出手」，並扣掉這顆骰子不改也能拿到的分數。 */
(() => { const B=G.Bot; B.old=B.best; B.best=function(C,o){ o=o||{}; const opts=B.options(C); if(!opts.length) return null; const base=B.value(C), ids0=new Set(C.dice.map(q=>q.id)), by={}, later=[]; let best=null,bv=base+(o.min==null?.4:o.min);
  const put=(x,v)=>{ if(x.t==='item') v-=C.bt&&(C.bt.boss||C.bt.elite)?3:9; if(o.noise) v+=(Math.random()-.5)*o.noise; if(v>bv){bv=v;best=x;} };
  for(const x of opts){ const c=C.clone(); if(!B.do(c,x)) continue; const v=B.value(c), d=x.t==='act'?G.get('skill',x.id):null, tr=d&&d.target==='die'; if(c.phase==='player'&&(tr&&!(c.dice.find(q=>q.id===x.die)||{}).held||d&&c.dice.length>C.dice.length)) later.push([x,c,v,tr]); else { if(x.die&&!tr&&!(by[x.die]>v)) by[x.die]=v; put(x,v); } }
  for(const [x,c,v0,tr] of later){ const nx=B.next(c,tr?[x.die]:c.dice.filter(q=>!ids0.has(q.id)).map(q=>q.id)); put(x,nx==null?v0:Math.max(v0,nx-(tr?Math.max(0,(by[x.die]==null?base:by[x.die])-base):0))); } return best; };
  B.next=function(C,ids){ let m=null; for(const h of C.up()) h.skills.forEach((s,si)=>{ const d=s.def; if(d.die===0||d.target==='die'||C.why(h,s)) return; const TL=['foe','ally','other'].includes(d.target||'foe')?C.targets(h,s):[null]; for(const id of ids){ const q=C.dice.find(z=>z.id===id); if(!q||!C.dieOk(h,s,q)) continue; for(const y of TL){ const c=C.clone(); if(!c.act(c.get(h.uid),si,id,y&&y.uid)) continue; const v=B.value(c); if(m==null||v>m) m=v; } } }); return m; };
})();
