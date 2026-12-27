/* 「減少動態」檢查：動畫可以省，資訊不能省。
   由 tests/run.py 的 calm 項目呼叫。CALM(1)：系統開了「減少動態」；CALM(0)：一般情況，當作對照。 */
window.CALM = async calm => {
  const S = G.app.bt, C = S.C, out = [], ck = (n, ok, s) => out.push(`${ok ? 'OK' : 'NG'} ${calm ? '減少動態' : '一般'}・${n}${ok ? '' : '：' + s}`);
  const NAME = { fl: ['傷害與狀態文字', 600], bnr: ['回合橫幅', 700], cap: ['招式名稱', 400] }, seen = new Map(), loops = new Set(); let go = 1, last = performance.now();

  /* 每個影格記一次：會自己消失的文字看得見多久、有沒有停不下來的動畫 */
  const tick = () => {
    if (!go) return; const now = performance.now(), d = now - last; last = now;
    for (const k in NAME) for (const e of document.querySelectorAll('.' + k)) { const x = seen.get(e) || { k, t: 0 }; if (+getComputedStyle(e).opacity > .5) x.t += d; seen.set(e, x); }
    for (const a of document.getAnimations()) if (a.playState === 'running' && a.effect.getComputedTiming().iterations === Infinity) loops.add(a.animationName);
    requestAnimationFrame(tick);
  };
  tick();

  /* 每位英雄各出一招，再讓敵人走一輪 */
  let hits = 0; const ONE = d => (d.target || 'foe') === 'foe' && d.die !== 0;
  for (const h of C.up()) {
    const f = C.live()[0]; if (!f) break; S.sel.h = h.uid; S.sel.s = null; S.refresh(); const i = h.skills.findIndex(s => ONE(s.def) && !C.why(h, s)); if (i < 0) continue;
    const n = C.dice.filter(d => d.used).length; S.tapSkill(i); await T.wait(250); S.tapUnit(f.uid); await T.wait(60); await T.idle(); if (C.dice.filter(d => d.used).length > n) hits++; await T.wait(300);
  }
  ck('英雄真的有出手', hits >= 2, `只出手 ${hits} 次`);
  S.end(); await T.wait(200); await T.idle(); go = 0;

  for (const k in NAME) { const L = [...seen.values()].filter(x => x.k === k).map(x => x.t).sort((a, b) => a - b), m = L[L.length >> 1]; ck(`${NAME[k][0]}看得清楚`, m >= NAME[k][1], L.length ? `${L.length} 個，一般只看得到 ${Math.round(m)} 毫秒` : '一個都沒出現'); }
  if (calm) { ck('介面不會一直閃', !loops.size, [...loops].join('、')); ck('鏡頭不會震', !G.app.b3.shakeK && G.app.b3.reduce, '還在震'); }
  else { ck('提示動畫還在', loops.size > 0, '一個都沒有'); ck('鏡頭會震', G.app.b3.shakeK > 0 && !G.app.b3.reduce, '不會震'); }
  if (errs.length) out.push('NG 錯誤 ' + errs[0]); return out.join('\n');
};
