/* 戰鬥版面檢查：每個職業的全部技能，帶 4～6 招時在各種螢幕上都要看得清楚。
   由 tests/run.py 的 layout 項目呼叫，每換一個螢幕大小呼叫一次 LAY(名稱)。 */
window.LAY = async name => {
  const S = G.app.bt, C = S.C, out = [], ck = (n, bad) => out.push(`${bad.length ? 'NG' : 'OK'} ${name} ${n}${bad.length ? `：${bad.length} 處，例如 ${bad[0]}` : ''}`);
  const box = e => e.getBoundingClientRect(), hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;

  /* 文字真正佔的範圍：扣掉行高多出來的空白，也扣掉被裁掉的部分 */
  const texts = root => {
    const L = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let x; (x = w.nextNode());) {
      const p = x.parentElement; if (!x.data.trim() || p.closest('.sc') || p.closest('kbd')) continue;
      const r = document.createRange(), c = box(p), css = getComputedStyle(p), f = parseFloat(css.fontSize) * .46, clip = css.overflowX !== 'visible'; r.selectNodeContents(x);
      for (const q of r.getClientRects()) { const y = (q.top + q.bottom) / 2, left = clip ? Math.max(q.left, c.left) : q.left, right = clip ? Math.min(q.right, c.right) : q.right; if (right - left > 1) L.push({ left, right, top: y - f, bottom: y + f, s: x.data }); }
    }
    return L;
  };

  /* 彈出、消失的小動畫直接跳到終點再量（一直循環的提示動畫不動） */
  const still = () => { for (const a of S.el.querySelector('.bf').getAnimations({ subtree: true })) if (a.effect.getComputedTiming().iterations !== Infinity) a.finish(); };

  /* 骰子是畫在另一張畫布上的，停下來之後要和底下的格子對齊 */
  const dice = async n => { for (let i = 0; i < 60 && [...S.eTray.children].some(b => G.Dice.get(b.dataset.id).moving); i++) await T.wait(50); const d = Math.max(...[...S.eTray.children].map(b => { const r = box(b), D = G.Dice.get(b.dataset.id); return Math.hypot(D.x - r.left - r.width / 2, D.y - r.top - r.height * (b.classList.contains('on') ? .32 : .46)); })); ck(n, d > 1.5 ? [`偏了 ${d.toFixed(1)} px`] : []); };

  await T.wait(450); await dice('換了畫面大小，骰子還在格子裡');
  const old = C.heroes.map(h => h.skills), h0 = S.sel.h;
  for (const [text, tag] of [[1, ''], [1.12, '（大字）']]) {
    G.Meta.d.set.text = text; G.app.apply(); await T.wait(text === 1 ? 50 : 350); if (text !== 1) await dice('改了文字大小，骰子還在格子裡');
    const cut = [], need = [], cover = [], hud = [], row = [];
    for (const hr of C.heroes) {
      const all = G.all('skill').filter(d => d.cls === hr.cls);
      for (const n of [4, 5, 6]) for (let j = 0; j < all.length; j += n) {
        const L = j + n > all.length ? all.slice(-n) : all.slice(j, j + n);
        hr.skills = L.map(d => ({ id: d.id, def: d, lv: 1, cd: 0, uses: 0, turn: 0 })); S.sel.h = hr.uid; S.sel.s = null; S.skills(); S.actor(); S.ctl(); S.dicePos(true); S.place(true); still();
        const keep = texts(S.el.querySelector('.bf')).concat([...S.eAct.querySelectorAll('.gem, .pip, .face')].map(e => { const r = box(e); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, s: '資源圖示' }; }));
        [...S.eSk.children].forEach((b, i) => {
          const t = b.querySelector('.sn b'), m = b.querySelector('.sn small'), id = `${L[i].name}（${n} 招）`;
          if (t.scrollWidth > t.clientWidth) cut.push(`${id}只露出 ${t.clientWidth}/${t.scrollWidth} px`);
          if (L[i].need && m.scrollWidth > m.clientWidth) need.push(id + m.textContent);
          for (const c of b.querySelector('.sc').children) { const r = box(c), k = keep.find(q => hit(r, q)); if (k) cover.push(`${id}的標籤蓋到「${k.s}」`); }
        });
        const ui = [...S.el.querySelectorAll('.ht, .rt .btn, .rt .tb, .tray, .actb')].map(box); for (const x of S.u.values()) if (x.plate.offsetWidth && ui.some(q => hit(box(x.plate), q))) hud.push(`${n} 招時「${x.n.u.name}」的血條被蓋住`);
      }
      /* 職業資源列：上限加到最高（副職業＋聖物）、資源全滿，再加上最貴技能的花費預覽 */
      const m0 = hr.resMax, r0 = hr.res; hr.resMax = hr.res = hr.def.res.max + 3; hr.skills = [...all].sort((a, b) => (b.res || 0) - (a.res || 0)).slice(0, 6).map(d => ({ id: d.id, def: d, lv: 1, cd: 0, uses: 0, turn: 0 })); S.skills();
      for (const look of [null, 0]) {
        S.actor(look); still();
        const side = [...S.el.querySelectorAll('.ht, .rt .btn, .rt .tb, .tray .tb, .sc > *')].map(box), L = [...S.eAct.querySelectorAll('.sw1, .face, .gem, .pip, b, em')].map(box).filter(r => r.width);
        const far = Math.max(0, ...L.map(r => Math.max(-r.left, r.right - innerWidth))), id = `${hr.name}（${hr.def.res.name} ${hr.resMax}${look === 0 ? '＋花費預覽' : ''}）`;
        if (far > 1) row.push(`${id}超出畫面 ${Math.round(far)} px`); else if (L.some(r => side.some(q => hit(r, q)))) row.push(`${id}蓋到旁邊的東西`);
        const g = [...S.eAct.querySelectorAll('.gem')].map(box); if (g.some((r, k) => k && r.left - g[k - 1].left < 6)) row.push(`${id}圖示擠到分不出幾點`);
      }
      hr.resMax = m0; hr.res = r0;
    }
    ck('技能名稱完整' + tag, cut); ck('骰值需求完整' + tag, need); ck('花費標籤沒有蓋到別的東西' + tag, cover); ck('血條沒有被介面蓋住' + tag, hud); ck('職業資源列整條看得到' + tag, row);
  }
  /* 直拿帶 6 招（介面最高）時，戰場要往上讓：等鏡頭停下來，看角色的腳有沒有被頭像列蓋住 */
  if (G.ui.narrow()) { await T.wait(800); S.place(true); const top = Math.min(...[...S.el.querySelectorAll('.ht')].map(e => box(e).top)); ck('角色的腳沒有被頭像列蓋住', [...S.u.values()].filter(x => x.py > top + 1).map(x => `${x.n.u.name} 低了 ${Math.round(x.py - top)} px`)); }
  C.heroes.forEach((h, i) => { h.skills = old[i]; }); S.sel.h = h0; G.Meta.d.set.text = 1; G.app.apply(); S.refresh(); if (errs.length) out.push('NG ' + name + ' 錯誤 ' + errs[0]); return out.join('\n');
};
