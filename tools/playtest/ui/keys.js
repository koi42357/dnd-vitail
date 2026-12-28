/* 快捷鍵的金色玻璃片：窗頂的拱心石、往左往右的箭頭、寬的一片。外圈一圈深金、中間一整片亮金，字底下只有一種顏色，才不會和圖樣混在一起 */
(() => {
  const UI = UIV, Art = G.art;
  const slab = (key, W, H, pts, rim) => Art.pane('key:' + key, W, H, 1, {}, g => {
    const cx = W / 2, cy = H / 2, inn = pts.map(([x, y, c]) => [cx + (x - cx) * rim, cy + (y - cy) * rim, c]);
    g.s('#a8741e', pts, { cut: `r12@${cx},${cy}`, lead: 5, inner: 3, jit: .2, vol: .5, hexFn: (x, y, R) => R.pick(['#b9812a', '#8a5a18', '#d09a3a', '#9a6a1e']) }); g.s('#f6cd68', inn, { cut: '0', lead: 3.5, jit: 0, vol: .4, t: .62, glow: .35 });
  });
  const flip = (L, W) => L.map(([x, y, c]) => [W - x, y, c]).reverse(), arrow = [[4, 48, 1], [44, 5, 1], [104, 5, 1], [104, 91, 1], [44, 91, 1]], L = { kt: [140, 112, [[70, 3, 1], [136, 37, 1], [112, 109, 1], [28, 109, 1], [4, 37, 1]], .8], kl: [108, 96, arrow, .8], kr: [108, 96, flip(arrow, 108), .8], kw: [180, 88, [[4, 44, 1], [30, 5, 1], [150, 5, 1], [176, 44, 1], [150, 83, 1], [30, 83, 1]], .84] };
  let made = 0; /* 用到才烤，不拖慢開遊戲 */ UI.keyGlass = () => { if (made) return; made = 1; for (const k in L) UI.css(k, slab(k, ...L[k])); };
})();
