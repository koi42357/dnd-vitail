/* 快捷鍵的四種寫法，可以在試玩版裡直接切換比較 */
(() => {
  const U = G.ui, h = U.h, UI = UIV, A = G.app, Art = G.art, D = document.documentElement;
  /* 金色玻璃片：外圈一圈深金、中間一整片亮金。字底下只有一種顏色，才不會和圖樣混在一起 */
  const slab = (key, W, H, pts, rim) => Art.pane('key:' + key, W, H, 1, {}, g => {
    const cx = W / 2, cy = H / 2, inn = pts.map(([x, y, c]) => [cx + (x - cx) * rim, cy + (y - cy) * rim, c]);
    g.s('#a8741e', pts, { cut: `r12@${cx},${cy}`, lead: 5, inner: 3, jit: .2, vol: .5, hexFn: (x, y, R) => R.pick(['#b9812a', '#8a5a18', '#d09a3a', '#9a6a1e']) }); g.s('#f6cd68', inn, { cut: '0', lead: 3.5, jit: 0, vol: .4, t: .62, glow: .35 });
  });
  /* 窗台：上緣一排和窗框相同的金珠，下面是整塊深色石板，字刻在石板上。左右可以接續 */
  const ledge = () => Art.pane('key:ledge', 1200, 96, 1, {}, g => {
    for (let i = 0; i < 6; i++) g.s('#241e36', [[i * 200, 14, 1], [i * 200 + 200, 14, 1], [i * 200 + 200, 96, 1], [i * 200, 96, 1]], { cut: '0', lead: 3, jit: .05, vol: .35, t: .42, hexFn: (x, y, R) => R.pick(['#241e36', '#211b31', '#28213b']) });
    for (let i = 0; i < 50; i++) g.s(i % 2 ? '#b98a38' : '#2f2648', [[i * 24, 0, 1], [i * 24 + 24, 0, 1], [i * 24 + 24, 17, 1], [i * 24, 17, 1]], { cut: '0', lead: 3, jit: .12, vol: .5 });
  });
  const flip = (L, W) => L.map(([x, y, c]) => [W - x, y, c]).reverse(), arrow = [[4, 48, 1], [44, 5, 1], [104, 5, 1], [104, 91, 1], [44, 91, 1]];
  let made = 0; /* 用到才烤，不拖慢開遊戲 */ const make = () => { if (made) return; made = 1; const L = { kt: [140, 112, [[70, 3, 1], [136, 37, 1], [112, 109, 1], [28, 109, 1], [4, 37, 1]], .8], kl: [108, 96, arrow, .8], kr: [108, 96, flip(arrow, 108), .8], kw: [180, 88, [[4, 44, 1], [30, 5, 1], [150, 5, 1], [176, 44, 1], [150, 83, 1], [30, 83, 1]], .84] }; for (const k in L) UI.css(k, slab(k, ...L[k])); }, made2 = {}; const need = () => { const k = D.dataset.key; if (k === 'tip') make(); if (k === 'sill' && !made2.s) { made2.s = 1; UI.css('ks', ledge()); } };

  UI.keys = [['tip', '拱尖'], ['ink', '留白'], ['sill', '窗台'], ['ask', '隨手']];
  /* 隨手：碰到鍵盤就亮，停手一陣子才暗；用滑鼠點了就收起來。每次打開遊戲的前兩場先亮一下，讓人知道有鍵盤可以用 */
  let tm = 0, seen = 0; const lit = ms => { D.classList.add('kon'); clearTimeout(tm); tm = setTimeout(() => D.classList.remove('kon'), ms); }; UI.keyHello = () => { need(); if (D.dataset.key === 'ask' && seen++ < 2) lit(4200); };
  addEventListener('keydown', e => { if (D.dataset.key === 'ask' && !e.ctrlKey && !e.metaKey) lit(3600); }, true); addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.isTrusted) D.classList.remove('kon'); }, true);
  window.setKey = id => {
    if (!UI.keys.some(k => k[0] === id)) id = UI.keys[0][0]; const same = D.dataset.key === id; D.dataset.key = id; localStorage.setItem('key2', id); if (same) return; if (id === 'ask') lit(3600);
    if (UI.now() === UI.all.glass && (A.name === 'battle' || document.querySelector('.evp'))) setUI('glass'); /* 版面高度會變，重新排一次 */
  };
  setKey(localStorage.getItem('key2'));
})();
