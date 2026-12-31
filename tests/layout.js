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

  const q$ = s => [...S.el.querySelectorAll(s)], seen = e => { const r = box(e), c = getComputedStyle(e); return r.width > 1 && r.height > 1 && c.visibility !== 'hidden' && +c.opacity > .02; }, mid = r => [(r.left + r.right) / 2, (r.top + r.bottom) / 2], me = () => S['tab_' + S.sel.h];
  /* 真正看得到的形狀：圓窗、骰子和圖示是圓的，方框的四個角是空的；上場的英雄看臉、資源圈和行動點，外框大部分是空的 */
  const shape = e => { const r = box(e), [x, y] = mid(r); return e.matches('.itm, .tb, .slot, .pip, .hal>span') ? { x, y, r: Math.min(r.width, r.height) * .47, left: r.left, right: r.right, top: r.top, bottom: r.bottom } : r; };
  const over = (a, b) => { if (a.r && b.r) return a.r + b.r - Math.hypot(a.x - b.x, a.y - b.y) > 1; if (b.r) [a, b] = [b, a]; if (!a.r) return hit(a, b); return a.r - Math.hypot(a.x - Math.max(b.left, Math.min(b.right, a.x)), a.y - Math.max(b.top, Math.min(b.bottom, a.y))) > 1; };
  const face = () => { const h = S.el.querySelector('.ht.on .hal'), r = box(h), z = parseFloat(getComputedStyle(h.parentNode).getPropertyValue('--hz')) || box(h.parentNode).width * .4; return { x: r.left, y: r.top, r: z * .45, left: r.left - z * .45, right: r.left + z * .45, top: r.top - z * .45, bottom: r.top + z * .45 }; };
  /* 下緣每一樣東西：英雄、道具、骰子、重擲、招式、結束回合。[元素, 屬於哪個按鈕, 形狀] */
  const BTN = '.ht, .itm:not(.nul), .slot, .tls .tb, .skb, .btn.end', PART = '.ht:not(.on), .ht.on .hal>span, .oap .pip, .itm:not(.nul), .slot, .tls .tb, .tls .tb>span, .skb, .btn.end', side = '.itm:not(.nul), .slot, .tls .tb, .tls .tb>span, .skb, .btn.end';
  const parts = () => [...q$(PART).filter(seen).map(e => [e, e.closest(BTN), shape(e)]), [me(), me(), face()]], label = e => (e.closest(BTN).className.split(' ')[0] + ' ' + (e.closest(BTN).getAttribute('aria-label') || e.closest(BTN).textContent)).slice(0, 12);
  const draw = () => { S.skills(); S.heroes(); S.ctl(); S.dicePos(true); S.place(true); still(); };

  await T.wait(450); await dice('換了畫面大小，骰子還在格子裡'); S.run.items = ['potion', 'oil', 'bomb', 'elixir', 'dust'].slice(0, S.run.itemMax);
  const old = C.heroes.map(h => h.skills), h0 = S.sel.h, touch = matchMedia('(hover:none)').matches;
  for (const [text, tag] of [[1, ''], [1.12, '（大字）']]) {
    G.Meta.d.set.text = text; G.app.apply(); await T.wait(text === 1 ? 50 : 350); if (text !== 1) await dice('改了文字大小，骰子還在格子裡');
    const cut = [], need = [], cover = [], hud = [], row = [], out2 = [], mess = [], keys = [], tap = [];
    for (const hr of C.heroes) {
      const all = G.all('skill').filter(d => d.cls === hr.cls); S.reset(); S.sel.h = hr.uid; S.heroes(); if (S.el.querySelector('.ht.on') !== me()) row.push('換人沒有換到 ' + hr.name); await T.wait(420); /* 等轉盤停下來 */
      for (const n of [4, 5, 6]) for (let j = 0; j < all.length; j += n) {
        const L = j + n > all.length ? all.slice(-n) : all.slice(j, j + n);
        hr.skills = L.map(d => ({ id: d.id, def: d, lv: 1, cd: 0, uses: 0, turn: 0 })); draw();
        const keep = texts(S.el.querySelector('.bf')).concat(q$('.ht.on .hal>span, .oap .pip').filter(seen).map(e => { const r = box(e); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, s: '資源圖示' }; }));
        [...S.eSk.children].forEach((b, i) => {
          const t = b.querySelector('.sn b'), m = b.querySelector('.sn small.nd'), id = `${L[i].name}（${n} 招）`, w = box(b);
          for (const r of texts(t)) if (r.left < w.left - 1 || r.right > w.right + 1 || r.top < w.top - 1 || r.bottom > w.bottom + 1) cut.push(id + '的名稱超出那一扇窗'); if (t.scrollWidth > t.clientWidth + 1) cut.push(`${id}只露出 ${t.clientWidth}/${t.scrollWidth} px`);
          if (L[i].need && (!m || !seen(m))) need.push(id + '沒有寫出來'); else if (m && m.scrollWidth > m.clientWidth + 1) need.push(id + m.textContent);
          for (const c of b.querySelector('.sc').children) { const r = box(c), k = keep.find(q => hit(r, q)); if (k) cover.push(`${id}的標籤蓋到「${k.s}」`); }
          const k = b.querySelector('kbd'); if (seen(k)) { const r = box(k), z = keep.find(q => hit(r, q)); if (z) keys.push(`${id}的快捷鍵蓋到「${z.s}」`); }
        });
        const P = parts(); for (const x of S.u.values()) if (x.plate.offsetWidth && P.some(([, , r]) => over(r, box(x.plate)))) hud.push(`${n} 招時「${x.n.u.name}」的血條被蓋住`);
        for (const [e, , r] of P) if (r.left < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.top < 0) out2.push(`${n} 招時「${label(e)}」`);
        for (let i = 0; i < P.length; i++) for (let k = i + 1; k < P.length; k++) if (P[i][1] !== P[k][1] && !(P[i][1].matches('.ht') && P[k][1].matches('.ht')) && over(P[i][2], P[k][2])) mess.push(`${n} 招時 ${label(P[i][0])} 和 ${label(P[k][0])}`);
        /* 手指或滑鼠按在中間和四周，都要按到它自己 */
        for (const [e, o, r] of P) if (e.matches(BTN) && !e.matches('.slot')) { const w = (r.right - r.left) * .3, h = (r.bottom - r.top) * .3, [x, y] = mid(r); for (const [a, b] of [[0, 0], [-w, 0], [w, 0], [0, -h], [0, h]]) { const z = document.elementFromPoint(x + a, y + b); if (!z || z.closest(BTN) !== o) { tap.push(`${n} 招時 ${label(e)} 被 ${z ? z.className || z.tagName : '畫面外'} 擋住`); break; } } }
      }
      /* 有鍵盤就要看得到每一個快捷鍵；手機沒有鍵盤，一個都不要出現 */
      const kb = [['招式', S.eSk.querySelectorAll('.skb>kbd')], ['道具', S.eIt.querySelectorAll('.itm>kbd')], ['重擲', S.el.querySelectorAll('.tls .tb>kbd')], ['結束回合', S.bEnd.querySelectorAll('kbd')], ['換骰子', S.el.querySelectorAll('.tw>kbd')], ['換人', S.eTabs.querySelectorAll(':scope>kbd')]];
      for (const [w, L] of kb) { const v = [...L].filter(seen); if (touch ? v.length : !L.length || v.length !== L.length) keys.push(`${w}：${L.length} 個裡看得到 ${v.length} 個`); for (const e of v) { const r = box(e); if (r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight + 1) keys.push(`${w}的「${e.textContent}」超出畫面`); } }
      /* 職業資源：上限加到最高（副職業＋聖物）、資源全滿，再加上最貴技能的花費預覽 */
      const m0 = hr.resMax, r0 = hr.res, m2 = hr.resMax2, r2 = hr.res2; hr.resMax = hr.res = hr.def.res.max + 3; if (m2) hr.resMax2 = hr.res2 = hr.def.res2.max + 2; hr.skills = [...all].sort((a, b) => (b.res || 0) - (a.res || 0)).slice(0, 6).map(d => ({ id: d.id, def: d, lv: 1, cd: 0, uses: 0, turn: 0 })); draw();
      for (const look of [null, 0]) {
        S.mine(hr, look); still(); const L = q$('.hal>span, .oap .pip, .ht:not(.on) .onm>b').filter(seen).map(shape), g = q$('.ht.on .hal>span').map(box).map(mid), Q = q$(side).filter(seen).map(shape), id = `${hr.name}（${hr.def.res.name} ${hr.resMax}${look === 0 ? '＋花費預覽' : ''}）`;
        const far = Math.max(0, ...L.map(r => Math.max(-r.left, r.right - innerWidth, r.bottom - innerHeight))); const lamp = !!hr.def.res.lamp; /* 拿燈火出招的人沒有自己的一圈，花費標在燈籠上 */ if (g.length !== (lamp ? 0 : hr.resMax + hr.resMax2)) row.push(`${id}畫了 ${g.length} 個`);
        if (far > 1) row.push(`${id}超出畫面 ${Math.round(far)} px`); else if (L.some(r => Q.some(q => over(r, q)))) row.push(`${id}蓋到旁邊的東西`);
        if (g.some((p, k) => k && Math.hypot(p[0] - g[k - 1][0], p[1] - g[k - 1][1]) < 7)) row.push(`${id}圖示擠到分不出幾點`); if (look === 0 && hr.skills[0].def.res && !(lamp ? q$('.blt.plan').filter(seen) : q$('.ht.on .hal>.use')).length) row.push(id + '沒有標出會花掉哪幾點');
      }
      hr.resMax2 = m2; hr.res2 = r2; hr.resMax = m0; hr.res = r0;
    }
    ck('技能名稱完整' + tag, cut); ck('骰值需求完整' + tag, need); ck('花費標籤沒有蓋到別的東西' + tag, cover); ck('血條沒有被介面蓋住' + tag, hud); ck('職業資源整圈看得到' + tag, row); ck('下緣的東西都在畫面裡' + tag, out2); ck('下緣的東西沒有疊在一起' + tag, mess); ck('每一樣都按得到' + tag, tap); ck((touch ? '沒有鍵盤就不寫快捷鍵' : '快捷鍵都看得到，也不擋字') + tag, keys);
  }
  /* 直拿帶 6 招（介面最高）時，戰場要往上讓：等鏡頭停下來，看角色的腳有沒有被頭像列蓋住 */
  if (G.ui.narrow()) { await T.wait(800); S.place(true); const top = Math.min(...q$('.ht').map(e => box(e).top)); ck('角色的腳沒有被頭像列蓋住', [...S.u.values()].filter(x => x.py > top + 1).map(x => `${x.n.u.name} 低了 ${Math.round(x.py - top)} px`)); }
  C.heroes.forEach((h, i) => { h.skills = old[i]; }); S.sel.h = h0; G.Meta.d.set.text = 1; G.app.apply(); S.refresh(); if (errs.length) out.push('NG ' + name + ' 錯誤 ' + errs[0]); return out.join('\n');
};
