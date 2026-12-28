/* 介面的玻璃材質：按鈕、外框、卡片底、標題字全部用同一套彩繪玻璃引擎即時畫出來，再以 CSS 變數提供給樣式表 */
(function (G) {
  'use strict';
  const Art = G.art, S = G.skin = {};
  const url = c => `url(${c.toDataURL('image/png')})`, cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const rect = (w, h, d) => [[d || 0, d || 0, 1], [w - (d || 0), d || 0, 1], [w - (d || 0), h - (d || 0), 1], [d || 0, h - (d || 0), 1]];
  /* 一整片由小玻璃拼成的底 */
  const slab = (key, w, h, cols, cut, o) => Art.pane('ui:' + key, w, h, 1, {}, g => { g.s(cols[0], rect(w, h), Object.assign({ cut: cut || 'x40', lead: 0, jit: .16, vol: .25, hexFn: (x, y, R) => R.pick(cols) }, o)); });
  /* 九宮格外框：鉛條＋金線＋四角嵌寶石 */
  S.frame = function (gem, gold, k) {
    const N = 288, q = 96, c = cv(N, N), x = c.getContext('2d'), L = 10; x.lineJoin = 'miter'; const a = 26, b = N - 26, cut = 34;
    const oct = d => { x.beginPath(); x.moveTo(a + cut + d * .4, a + d); x.lineTo(b - cut - d * .4, a + d); x.lineTo(b - d, a + cut + d * .4); x.lineTo(b - d, b - cut - d * .4); x.lineTo(b - cut - d * .4, b - d); x.lineTo(a + cut + d * .4, b - d); x.lineTo(a + d, b - cut - d * .4); x.lineTo(a + d, a + cut + d * .4); x.closePath(); };
    oct(0); x.strokeStyle = '#07060b'; x.lineWidth = 22; x.stroke(); oct(0); x.strokeStyle = '#3a3444'; x.lineWidth = 13; x.stroke(); oct(-1.5); x.strokeStyle = '#6d6478'; x.lineWidth = 3; x.stroke(); oct(0); x.strokeStyle = gold; x.lineWidth = 4.2; x.stroke(); oct(15); x.strokeStyle = gold; x.globalAlpha = .38; x.lineWidth = 2; x.stroke(); x.globalAlpha = 1;
    for (const [px, py, r] of [[a + 11, a + 11, 0], [b - 11, a + 11, 1], [b - 11, b - 11, 2], [a + 11, b - 11, 3]]) { x.save(); x.translate(px, py); x.rotate(r * Math.PI / 2); const dia = R => { x.beginPath(); x.moveTo(0, -R); x.lineTo(R, 0); x.lineTo(0, R); x.lineTo(-R, 0); x.closePath(); }; dia(29); x.fillStyle = '#07060b'; x.fill(); dia(23); x.fillStyle = gold; x.fill(); dia(18.5); x.fillStyle = '#0a0910'; x.fill(); const [A, B, C, D] = [.86, .62, .38, .5].map(t => Art.color.css(Art.color.ramp(gem, t))); [[0, -16, 16, 0, A], [16, 0, 0, 16, B], [0, 16, -16, 0, C], [-16, 0, 0, -16, D]].forEach(([x0, y0, x1, y1, f]) => { x.beginPath(); x.moveTo(0, 0); x.lineTo(x0, y0); x.lineTo(x1, y1); x.closePath(); x.fillStyle = f; x.fill(); x.strokeStyle = '#0a0910'; x.lineWidth = 2; x.stroke(); }); x.restore(); }
    return c;
  };
  /* 標題字：把整面碎玻璃裁成字形，加鉛邊與金線。o:{size, cols, cell, lit} */
  S.glyphs = function (text, o) {
    o = o || {}; const F = `900 ${o.size}px "Noto Serif TC","Source Han Serif TC","PMingLiU",serif`, t = cv(8, 8).getContext('2d'); t.font = F; const sp = o.space || 0, W = Math.ceil(G.sum([...text].map(ch => t.measureText(ch).width + sp))) + 60, H = Math.ceil(o.size * 1.3); const pane = Art.pane('txt:' + text + o.size + (o.cols || []).join(''), W, H, 1, {}, g => { const C = o.cols; g.s(C[0], rect(W, H), { cut: 'x' + Math.round(o.cell || o.size * .16), lead: 0, jit: .2, vol: .4, hexFn: (x, y, R) => { const k = x / W * C.length + (R.next() - .5) * 1.5; return C[G.clamp(Math.floor(k), 0, C.length - 1)]; } }); });
    const put = (x, m) => { x.font = F; x.textBaseline = 'middle'; x.lineJoin = 'round'; let X = 30; for (const ch of text) { x[m](ch, X, H * .52); X += t.measureText(ch).width + sp; } }; const m = cv(W, H), a = m.getContext('2d'); a.fillStyle = '#fff'; put(a, 'fillText'); a.strokeStyle = '#fff'; a.lineWidth = o.size * .02; put(a, 'strokeText'); a.globalCompositeOperation = 'source-in'; a.drawImage(pane, 0, 0); a.globalCompositeOperation = 'source-atop'; const g = a.createLinearGradient(0, H * .15, 0, H * .9); g.addColorStop(0, 'rgba(255,252,235,.55)'); g.addColorStop(.45, 'rgba(255,240,200,.08)'); g.addColorStop(1, 'rgba(20,0,40,.42)'); a.fillStyle = g; a.fillRect(0, 0, W, H);
    const c = cv(W, H), x = c.getContext('2d'); x.strokeStyle = '#08060c'; x.lineWidth = o.size * .13; put(x, 'strokeText'); x.strokeStyle = o.gold || '#c9a45a'; x.lineWidth = o.size * .062; put(x, 'strokeText'); x.strokeStyle = '#08060c'; x.lineWidth = o.size * .036; put(x, 'strokeText'); x.drawImage(m, 0, 0); return c;
  };
  S.PAL = { ruby: ['#8c1c30', '#a82a3c', '#6e1428', '#b8404a'], gold: ['#a87420', '#c08a2c', '#8a5a18', '#cfa040'], sapph: ['#23467e', '#2f5c9c', '#1c3864', '#3f74b4'], emer: ['#1f6a50', '#2a8464', '#17503e', '#3a9a74'], viol: ['#4c2c7c', '#623c98', '#3a2060', '#7a50b0'], dark: ['#262032', '#2e283c', '#1e1a29', '#352c44'], ash: ['#35323c', '#3f3b46', '#2b2932', '#494450'] };
  /* 行動點：一顆會發光的玻璃球 */
  const orb = on => Art.pane('aporb:' + on, 128, 128, 1, {}, g => { const c = on ? ['#ffb52e', '#ffd35a', '#ff9a1e', '#fff0b0'] : ['#241d30', '#2e263c', '#1b1526', '#282035']; g.circle(c[0], 64, 64, 56, { n: 26, cut: 'r9@64,64+a20:2', lead: 8, inner: 2.6, glow: on ? 1 : 0, vol: 1, jit: .3, hexFn: (x, y, R) => R.pick(c) }); if (on) g.circle('#fffbe0', 46, 44, 12, { n: 10, cut: '0', lead: 0, glow: 1 }); });
  /* 快捷鍵的金色玻璃片：窗頂的拱心石、往左往右的箭頭、寬的一片。外圈一圈深金、中間一整片亮金，字底下只有一種顏色，才不會和圖樣混在一起 */
  const flip = (L, W) => L.map(([x, y, c]) => [W - x, y, c]).reverse(), arrow = [[4, 48, 1], [44, 5, 1], [104, 5, 1], [104, 91, 1], [44, 91, 1]];
  const KEYS = { kt: [140, 112, [[70, 3, 1], [136, 37, 1], [112, 109, 1], [28, 109, 1], [4, 37, 1]], .8], kl: [108, 96, arrow, .8], kr: [108, 96, flip(arrow, 108), .8], kw: [180, 88, [[4, 44, 1], [30, 5, 1], [150, 5, 1], [176, 44, 1], [150, 83, 1], [30, 83, 1]], .84] };
  const key = (id, W, H, pts, rim) => Art.pane('key:' + id, W, H, 1, {}, g => {
    const cx = W / 2, cy = H / 2, inn = pts.map(([x, y, c]) => [cx + (x - cx) * rim, cy + (y - cy) * rim, c]);
    g.s('#a8741e', pts, { cut: `r12@${cx},${cy}`, lead: 5, inner: 3, jit: .2, vol: .5, hexFn: (x, y, R) => R.pick(['#b9812a', '#8a5a18', '#d09a3a', '#9a6a1e']) }); g.s('#f6cd68', inn, { cut: '0', lead: 3.5, jit: 0, vol: .4, t: .62, glow: .35 });
  });
  S.build = function () {
    const R = document.documentElement.style, set = (k, c) => R.setProperty('--' + k, url(c)); for (const k of [0, 1]) set('ob' + k, orb(k)); for (const k in KEYS) set(k, key(k, ...KEYS[k])); /* 尖拱窗的形狀 */ R.setProperty('--lc', G.lit.clip(Art.lancetPts(240, 300, 4), 240, 300)); for (const k in S.PAL) set('gl-' + k, slab(k, 340, 76, S.PAL[k], 'x30')); const fr = { gold: ['#c03a4a', '#c9a45a'], blue: ['#3a7ad0', '#8fa8c8'], ruby: ['#e0405a', '#c46a5a'], emer: ['#3ab888', '#86b89a'], viol: ['#9a5ae0', '#a88ac8'] }; for (const k in fr) set('fr-' + k, S.frame(...fr[k]));
    /* 卡片底：暗色碎玻璃，中央壓暗讓文字好讀 */
    const card = (key, cols) => { const w = 300, h = 380, a = slab(key, w, h, cols, 'x52'), c = cv(w, h), x = c.getContext('2d'); x.drawImage(a, 0, 0); const g = x.createRadialGradient(w / 2, h * .52, 30, w / 2, h * .5, 250); g.addColorStop(0, 'rgba(12,9,18,.9)'); g.addColorStop(.62, 'rgba(12,9,18,.8)'); g.addColorStop(1, 'rgba(12,9,18,.35)'); x.fillStyle = g; x.fillRect(0, 0, w, h); return c; }; set('cd-dark', card('cd', ['#2c2540', '#362c4c', '#221c32', '#40345a'])); set('cd-gold', card('cg', ['#5a4020', '#6e5028', '#453016', '#7e6034'])); set('cd-viol', card('cv', ['#3c2464', '#4c307c', '#2c1a4c', '#5e3c94'])); set('cd-ruby', card('cr', ['#5e1c2c', '#742838', '#481422', '#8a3444'])); set('cd-blue', card('cb', ['#1e3a62', '#284a78', '#162c4c', '#345a8c']));
    /* 羊皮紙般的細雜訊，讓大面積暗色不死板 */
    const n = cv(180, 180), y = n.getContext('2d'), im = y.createImageData(180, 180), rr = new G.RNG('noise'); for (let i = 0; i < im.data.length; i += 4) { const v = rr.next() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 13; } y.putImageData(im, 0, 0); set('noise', n);
  };
})(globalThis.G);
