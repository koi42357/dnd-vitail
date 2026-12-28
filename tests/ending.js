/* 通關結局與結算檢查：每一行字都在畫面裡、按鈕按得到、最後回得到聖堂（標準字與大字都量）。
   由 tests/run.py 的 ending 項目呼叫，每換一個螢幕大小呼叫一次 END(名稱, 第幾個結局)。 */
window.END = async (name, i) => {
  const A = G.app, B = G.all('biome').filter(b => b.ending)[i], out = [], $ = s => document.querySelector(s);
  const ck = (n, bad) => out.push(`${bad.length ? 'NG' : 'OK'} ${name} ${n}${bad.length ? `：${bad.length} 處，例如 ${bad[0]}` : ''}`);
  const box = e => e.getBoundingClientRect(), hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  const inside = (r, q) => r.left >= q.left - 1 && r.top >= q.top - 1 && r.right <= q.right + 1 && r.bottom <= q.bottom + 1, view = () => ({ left: 0, top: 0, right: innerWidth, bottom: innerHeight });
  const lines = e => { const r = document.createRange(); r.selectNodeContents(e); return [...r.getClientRects()].filter(q => q.width > 1); };
  const settle = () => { for (const a of document.getAnimations()) try { a.finish(); } catch (e) { /* 無限循環的動畫沒有終點 */ } };
  const each = f => { for (const [t, tag] of [[1, ''], [1.12, '（大字）']]) { G.Meta.d.set.text = t; A.apply(); settle(); f(tag); } G.Meta.d.set.text = 1; A.apply(); settle(); };
  const mk = () => { const r = T.run({ party: 'bard,paladin,warlock', lvl: 9, floor: 5, biome: B.id, seed: 'e' + i }); r.steps = 412; r.fights = 31; r.relics = G.all('relic').slice(0, 7); Object.assign(r.stats, { kills: 64, best: 88, nat20: 17, falls: 3 }); return r; };

  /* 結算畫面：等碎片一項一項列完再量，最後按「回到聖堂」 */
  const score = async (kind, word, win) => {
    await T.until(T.see('.endp')); for (let a = '', k = 0; k < 40; k++) { await T.wait(350); const b = $('.endp').textContent; if (a === b) break; a = b; }
    const bad = [], tap = [], hide = [];
    each(tag => {
      const p = $('.endp'), q = box(p); if (!inside(q, view())) bad.push('面板超出畫面' + tag); if (p.scrollWidth > p.clientWidth + 1) bad.push('面板裡的字太寬' + tag);
      for (const e of p.querySelectorAll('.eps>div, .recs>div')) if (e.scrollWidth > e.clientWidth + 1) bad.push(`「${e.textContent}」太寬${tag}`);
      /* 直拿：角色站在面板下面，頭不能被面板蓋住，腳要在畫面裡 */
      if (innerWidth / innerHeight < .95) { const S = G.sanctum(), v = S.view, t = Math.tan(v.fov / 2 * Math.PI / 180), y = (up, z) => (.5 - (((up - v.y) / (v.z - z) - v.pitch) / t - v.sy) / 2) * innerHeight; for (const a of S.who) if (y(a.height, a.z) < q.bottom - 6 || y(0, a.z) > innerHeight) hide.push(`${a.cls} 頭頂 ${Math.round(y(a.height, a.z))}、面板到 ${Math.round(q.bottom)}${tag}`); if (box(p.querySelector('.ebody')).height < 120) hide.push('內容剩不到 120 px' + tag); }
      for (const e of p.querySelectorAll('h1, header p, .eps b, footer .cur')) if (lines(e).some(r => !inside(r, q))) bad.push(`「${e.textContent}」超出面板${tag}`);
      for (const b of p.querySelectorAll('.btn')) { const r = box(b), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!inside(r, view()) || !b.contains(t)) tap.push(`「${b.textContent}」${tag}`); }
    });
    ck(`${kind}結算都在畫面裡`, bad); if (innerWidth / innerHeight < .95) ck(`${kind}結算看得到角色`, hide); ck(`${kind}結算的按鈕按得到`, tap); ck(`${kind}結算的標題`, $('.endp h1').textContent === word ? [] : [$('.endp h1').textContent]);
    await T.until(() => !A.going); /* 轉場中按了不會有反應，電腦慢的時候要等 */ [...document.querySelectorAll('.endp .btn')].find(b => b.textContent.includes('回到聖堂')).click(); await T.until(() => A.name === 'hub' && !A.going); ck(`${kind}結算後回到聖堂`, A.name === 'hub' ? [] : ['停在 ' + A.name]);
    /* 進迷宮時會清掉用不到的貼圖，聖堂的擺設（沙漏、書櫃）回來時要補得回去，不然會變成別的圖 */
    if (win) { const H = A.scene; H.look('day'); H.look('book'); G.dropTex(new Set()); const gone = () => H.st.actors.filter(a => !G.gfx.gl.isTexture(a.T.c)).map(a => a.fig); await T.until(() => !gone().length); ck('清掉貼圖後，聖堂的擺設會補回來', H.shelf && H.hg ? gone() : ['擺設沒有出現']); }
  };

  /* 這裡只量文字、按鈕和鏡頭位置，所以每 20 格才真的畫一次。沒有顯示卡的環境（例如雲端）每一格都畫會慢到逾時 */
  const S0 = G.sanctum(); if (!S0.__draw) { S0.__draw = S0.render; let f = 0; S0.render = function () { if (f++ % 20 === 0) this.__draw(); }; }
  await A.go('ending', { run: mk() }, { cut: 1 }); const el = $('.ending'), cut = [], cover = []; let n = 0;
  for (; n < 20 && !el.querySelector('h1'); n++) { el.click(); each(tag => { for (const r of lines($('.endt'))) { const s = $('.endt').textContent.slice(0, 12) + tag; if (!inside(r, view())) cut.push(s); if (hit(r, box($('.tapn')))) cover.push(s); } }); await T.wait(40); }
  ck('結局每一行都在畫面裡', cut); ck('「點擊繼續」沒有蓋到字', cover); ck('走得到結局名稱', el.querySelector('h1') && n === B.ending.t.length + 1 ? [] : [`點了 ${n} 次`]);
  el.click(); await score('通關', '聖窗重光', 1);
  await A.go('end', { run: Object.assign(mk(), { killer: '泣聲怨靈' }), win: false }, { cut: 1 }); await score('戰敗', '光芒熄滅');
  await A.go('end', { run: mk(), win: false, quit: 1 }, { cut: 1 }); await score('中途折返', '歸途');
  for (const e of errs.concat(A.errs)) out.push(`NG ${name} 錯誤 ${e}`); return out.join('\n');
};
