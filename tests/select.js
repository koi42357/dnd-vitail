/* 選角畫面：右邊那一欄（三張頭像、異界刻度、自訂規則、按鈕）放得下全部的規則和最高刻度，不往上疊到英雄的名字。
   由 tests/run.py 的 select 項目呼叫，每換一個螢幕大小呼叫一次 SELECT(名稱)。 */
window.SELECT = async name => {
  const A = G.app, D = G.Meta.d, $$ = (s, r) => [...(r || document).querySelectorAll(s)].filter(e => e.offsetWidth), box = e => e.getBoundingClientRect(), out = [], ck = (n, L) => out.push(`${L.length ? 'NG' : 'OK'} ${name} ${n}${L.length ? `：${L.length} 處，例如 ${[...new Set(L)].slice(0, 4).join('、')}` : ''}`);
  const by = (s, t) => $$(s).find(b => b.textContent.includes(t)), all = G.all('node').filter(n => n.mut).length; D.wins = 3; D.asc = D.lastAsc = 10;
  const look = (bad, id) => {
    for (const [t, tag] of [[1, ''], [1.12, '（大字）']]) {
      D.set.text = t; A.apply(); const S = $$('.sside')[0], top = box(S).top, L = [...S.children].filter(e => e.offsetWidth), names = $$('.sn1 b').map(box);
      L.forEach((e, i) => {
        const r = box(e), w = `${id}「${e.className || e.textContent.slice(0, 6)}」`;
        if (r.top < top - 1) bad.push(`${w}往上超出 ${Math.round(top - r.top)}${tag}`); if (r.bottom > innerHeight + 1) bad.push(`${w}超出畫面${tag}`); if (i && r.top < box(L[i - 1]).bottom - 1) bad.push(`${w}和上面疊到${tag}`);
        if (names.some(n => Math.min(n.right, r.right) - Math.max(n.left, r.left) > 1 && Math.min(n.bottom, r.bottom) - Math.max(n.top, r.top) > 1)) bad.push(`${w}壓到英雄的名字${tag}`);
      });
      for (const e of $$('.mch,.ascs>div,.srow .btn,.spt b')) if (e.scrollWidth > e.clientWidth + 2) bad.push(`${id}「${e.textContent.slice(0, 8)}」太寬${tag}`);
    } D.set.text = 1; A.apply();
  };
  const bad = [], lost = []; await A.go('select', {}, { cut: 1 }); await T.wait(300);
  for (const n of [0, 1, 4, 5, all]) {
    by('.srow .btn', '自訂規則').click(); await T.wait(200); $$('.ilist .iline').forEach((b, i) => { if (b.classList.contains('on') !== i < n) b.click(); }); by('.modal .btn', '套用').click(); await T.wait(400);
    look(bad, n + ' 條規則'); if ($$('.mch').length !== n) lost.push(`${n} 條只看到 ${$$('.mch').length} 條`);
  }
  ck('站成一排的三個人不變形、不超出畫面', $$('.spt .fig').filter(e => Math.abs(box(e).width / box(e).height - e.width / e.height) > .02 || box(e).bottom > innerHeight).map(e => `${Math.round(box(e).width)}×${Math.round(box(e).height)}`)); ck('自訂規則放得下', bad); ck('每一條規則都看得到', lost);
  $$('.mch')[0].click(); await T.wait(300); ck('點規則回去改', G.ui.modals.length ? [] : ['沒有打開']); G.ui.modals.slice().forEach(x => x.close(null)); await T.wait(300);
  const day = []; await A.go('select', { daily: 1 }, { cut: 1 }); await T.wait(300); look(day, '每日試煉'); ck('每日試煉放得下', day); return out.join('\n');
};
/* 九扇窗裡的角色：要看真正畫出來的邊，所以這一項在會畫圖的頁面上跑（run.py 的 select-pane） */
window.PANE = async name => {
  const A = G.app, D = G.Meta.d, $$ = s => [...document.querySelectorAll(s)].filter(e => e.offsetWidth), box = e => e.getBoundingClientRect();
  /* 真正畫到的左右邊（佔畫布的比例）：不透明的像素，再用目前的剪裁範圍框住 */
  const ink = new WeakMap(), edge = c => { if (!ink.has(c)) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let l = c.width, r = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 150) { const x = (i >> 2) % c.width; if (x < l) l = x; if (x > r) r = x; } ink.set(c, [l / c.width, (r + 1) / c.width]); } return ink.get(c); };
  /* 每扇窗維持 300：560，不壓扁；相鄰的窗不重疊，選中的角色左右探出去也不蓋到隔壁；鎖和號碼在自己的窗裡 */
  const pane = () => { const bad = []; for (const [t, tag] of [[1, ''], [1.12, '（大字）']]) { D.set.text = t; A.apply(); const L = $$('.sw').map(b => { const n = b.querySelector('.nch'), r = box(n), x = getComputedStyle(b.querySelector('.hro')).clipPath, m = [...x.matchAll(/(-?[\d.]+)% (-?[\d.]+)%/g)].map(k => +k[1] / 100), c = b.querySelector('.hro'), q = box(c), g = edge(c); return { b, n: r, name: b.textContent.slice(0, 4), l: q.left + Math.max(g[0], ...(m.length ? [Math.min(...m)] : [])) * q.width, r: q.left + Math.min(g[1], ...(m.length ? [Math.max(...m)] : [])) * q.width }; });
    for (const a of L) { if (!(a.r > a.l)) bad.push(`${a.name}沒有畫出來`); const k = a.n.width / a.n.height * 560 / 300; if (Math.abs(k - 1) > .03) bad.push(`${a.name}變形成 ${Math.round(k * 100)}%${tag}`); if (a.n.top < 0) bad.push(`${a.name}超出上緣${tag}`); for (const e of a.b.querySelectorAll('.sn1>.ic,i.num')) { const r = box(e); if (r.width && e.textContent + e.innerHTML && (r.top < a.n.top - 6 || r.bottom > a.n.bottom)) bad.push(`${a.name}的鎖或號碼跑出窗外${tag}`); } for (const b of L) if (a !== b && Math.abs(a.n.top - b.n.top) < a.n.height / 2 && a.n.left < b.n.left && a.r > b.l + 1) bad.push(`${a.name}蓋到${b.name} ${Math.round(a.r - b.l)}${tag}`); } } D.set.text = 1; A.apply(); return bad; };
  await A.go('select', {}, { cut: 1 }); for (const b of $$('.sw')) b.classList.add('on'); await T.wait(900); const L = pane(); return `${L.length ? 'NG' : 'OK'} ${name} 角色不變形也不蓋到隔壁${L.length ? `：${L.length} 處，例如 ${L.slice(0, 4).join('、')}` : ''}`;
};
