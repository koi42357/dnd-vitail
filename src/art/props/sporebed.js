/* 溶洞營火的菌床：p_bed_職業。躺著的人用那位英雄自己的頭，眼睛改成閉著的，頭上長一朵小菇。
   大小、地面和 p_vigil（守夜）一樣。G.bedFig(run) 挑誰躺著：布倫在就是他（結果裡賴床的是他），不然是第一個還站得住的人 */
(function (G) {
  'use strict';
  const { arc, wash, halo, lit, tube } = G.art.kit;
  const CAP = ['#5a3f9c', '#6a4cb0', '#4e3690'], CAPD = ['#33225f', '#3c2a6e'], GILL = ['#4fd8c4', '#3cc0b0'], STEM = ['#b9a6cf', '#a892c2'], MOSS = ['#2c7668', '#34887a', '#246658'], MOSS2 = '#1b4a46', DOT = '#a8f4e6';
  /* 每個人的頭：[大小, 左右, 上下, 多轉幾度]，還有小菇長在哪裡（菇根的 x、y） */
  const HEAD = { fighter: [1, 0, 0, 0, 200, 122], paladin: [.95, 0, 0, 0, 206, 146], cleric: [.86, 6, 14, -8, 214, 146], rogue: [1, 0, 0, 0, 244, 134], wizard: [1, 0, 0, 0, 226, 164], barbarian: [1, 0, 0, 0, 228, 128], warlock: [.92, 0, 0, 0, 206, 144], monk: [.88, 14, 10, 20, 216, 142], bard: [.95, 0, 0, 0, 194, 118] };
  /* 這兩位的眼珠是另外畫的，最後再蓋一次眼皮 */
  const EYES = { monk: [[360, 259, 24, 11, 0, { r: 10 }], [407, 252, 8, 7, 0, { r: 0 }]], warlock: [[356, 238.5, 18, 8.4, 0, { r: 14 }], [405, 232.5, 9.5, 6.6, 0, { r: -18 }]] };
  const LID = { fighter: '#e08a34', paladin: '#2a55b8', cleric: '#e6dcca', rogue: '#d86a2c', wizard: '#9aa4c4', barbarian: '#8a5a34', warlock: '#5a5a7a', monk: '#a8845c', bard: '#d8a05a' };
  const shroom = (g, x, y, h, w, r) => g.at(x, y, { r: r || 0 }, g => {
    const W = w / 2; const s = g.s(STEM, [[-w * .12, 0, 0], [-w * .08, -h * .5, 0], [-w * .1, -h * .72, 1], [w * .1, -h * .72, 1], [w * .08, -h * .5, 0], [w * .12, 0, 0]], { lead: 4, vol: .6 }); void s;
    g.s(GILL, arc(0, -h * .66, W * .88, h * .11, 0, 350, 16), { lead: 3.4, glow: .5, vol: 0, t: .56 });
    const c = g.s(CAP, [[-W, -h * .62, 1], [-W * .92, -h * .84, 0], [-W * .5, -h * .98, 0], [0, -h, 0], [W * .5, -h * .98, 0], [W * .92, -h * .84, 0], [W, -h * .62, 1], [0, -h * .7, 0]], { lead: 4.4, vol: .8 }); g.on(c, g => { for (const [dx, dy, q] of [[-.5, .8, .1], [.1, .88, .13], [.58, .8, .08]]) g.circle(DOT, dx * W, -h * dy, W * q, { lead: 2, n: 10, glow: .5, t: .6 }); }); });
  /* 整張往右挪，左邊留給鹿角和兔耳朵 */
  const shift = P => P.map(p => Object.assign({}, p, { tf: { dx: 86 } }));
  for (const cls of Object.keys(HEAD)) {
    const F = G.art.figures[cls]; if (!F) continue; const [hs, hx, hy, hr, sx, sy] = HEAD[cls], [bx, by, bw, bh] = F.crop, mine = F.parts.filter(p => p.id === 'head' || p.par === 'head' && p.id !== 'sun');
    G.figure('p_bed_' + cls, {
      w: 1040, h: 440, gy: 400, top: 20, rig: 'static', crop: [150, 60, 320, 320], pal: F.pal,
      idle: { body: { sy: .016, sp: .8 }, head: { r: .8, sp: .8, ph: .4 }, spore: { r: 2.4, sp: 1.1 }, big: { r: .5, sp: .7 }, glow: { sx: .03, sy: .04, sp: 1 } },
      parts: shift([
        { id: 'glow', pv: [440, 330], par: 'root', draw(g) { halo(g, 440, 320, 300, '#3fc8c0', .55, .5); } },
        { id: 'big', pv: [130, 400], par: 'root', draw(g) { shroom(g, 70, 400, 372, 270, -4); } },
        { id: 'bed', pv: [480, 400], par: 'root', draw(g) {
          for (const x of [230, 480, 730]) g.s(STEM, [[x - 60, 400, 1], [x - 40, 340, 0], [x + 40, 340, 0], [x + 60, 400, 1]], { lead: 4.6, vol: .6 });
          const u = g.s(GILL, '120,318! 200,352 340,368 490,372 640,368 780,352 872,318!', { lead: 4.4, glow: .42, vol: 0, t: .5 }); g.on(u, g => { for (let i = -9; i <= 9; i++) g.ink([[496 + i * 40, 316, 0], [496 + i * 31, 374, 0]], 2.6, { c: '#1c6a70', a: .7 }); });
          const m = g.s(CAP, '104,316 116,284 200,268 480,258 780,268 880,286 890,318 780,338 490,348 210,338', { lead: 5.6, vol: .8 }); lit(g, m, [104, 258, 890, 348], { l: .2, d: .3 }); g.on(m, g => { for (const [x, y, r] of [[176, 316, 13], [330, 328, 16], [520, 332, 13], [690, 326, 17], [822, 310, 12]]) g.circle(DOT, x, y, r, { rx: 1.3, lead: 2.4, n: 12, glow: .4, t: .6 }); });
          const p = g.s(['#e0d0de', '#d0bcd2'], '150,276 158,238 210,222 290,226 330,250 336,280 240,292', { lead: 5, vol: .8 }); lit(g, p, [150, 222, 336, 292], { l: .2 }); } },
        { id: 'head', pv: [300, 236], par: 'root', draw(g) {
          const k = 206 / bw * hs, cx = bx + bw / 2, cy = by + bh / 2, eye = g.eye; g.eye = (x, y, w, h, c, o) => { const r = o && o.r || 0; g.at(x, y, { r }, g => { g.s(LID[cls], arc(0, 0, w * 1.4, h * 1.45, 0, 340, 14), { lead: 0, vol: .25, t: .54 }); g.ink([[-w * 1.25, -h * .3, 0], [-w * .5, h * .62, 0], [w * .4, h * .66, 0], [w * 1.2, -h * .2, 0]], Math.max(4.4, h * .5), { a: 1 }); for (const q of [-.7, 0, .6]) g.ink([[q * w, h * (.62 - Math.abs(q) * .3), 0], [q * w * 1.25, h * (1.3 - Math.abs(q) * .3), 0]], Math.max(2.6, h * .28), { a: 1 }); }); };
          try { g.at(222 - cx + hx, 186 - cy + hy, { r: -74 + hr, s: k, ox: cx, oy: cy }, g => { for (const p of mine) { const f = g => { p.draw(g); if (p.id === 'head') for (const e of EYES[cls] || []) g.eye(...e); }; if (p.tf) g.at(p.tf.dx || 0, p.tf.dy || 0, p.tf, f); else f(g); } }); } finally { g.eye = eye; } } },
        { id: 'spore', pv: [sx, sy], par: 'head', draw(g) { const S = G.art.figures.p_spore1; g.at(sx, sy + 3, { s: 1.12, r: -10 }, g => g.at(-S.w / 2, -S.gy, {}, S.parts.find(p => p.id === 'cap').draw)); } },
        { id: 'body', pv: [540, 300], par: 'root', draw(g) {
          const b = g.s(MOSS, '304,292! 300,244 314,206 362,182 430,176 520,192 620,208 700,200 748,172 792,170 822,200 838,300! 760,312 690,300 610,314 530,302 450,314 370,302', { lead: 5.6, vol: .8 }); lit(g, b, [288, 164, 838, 314], { l: .24, d: .32 });
          g.on(b, g => { wash(g, [[288, 300, 1], [300, 276, 0], [480, 284, 0], [700, 278, 0], [840, 284, 0], [842, 320, 1], [288, 320, 1]], MOSS2, .6, .2); for (const [x, y, r] of [[380, 206, 7], [470, 226, 9], [560, 244, 7], [650, 236, 9], [770, 214, 8], [420, 262, 7]]) g.circle(DOT, x, y, r, { lead: 1.8, n: 9, glow: .35, t: .58 }); }); g.ink('520,190 566,224 572,280', 4.4, { a: .5 }); g.ink('700,200 676,238 688,284', 4.4, { a: .5 }); g.ink('400,170 446,214 444,280', 4, { a: .4 });
          const f = g.s(['#e0d0de', '#d0bcd2'], '302,296! 294,248 308,206 348,178 376,178 342,212 330,250 336,298!', { lead: 4.6, vol: .7 }); void f; } },
        { id: 'small', pv: [860, 400], par: 'root', draw(g) { shroom(g, 862, 400, 112, 96, 6); shroom(g, 906, 402, 70, 58, 12); shroom(g, 40, 402, 84, 74, -10); } }
      ])
    });
  }
  G.bedFig = run => { const P = run.party, u = P.find(h => h.cls === 'barbarian' && h.hp > 0) || P.find(h => h.hp > 0) || P[0]; return 'p_bed_' + u.cls; };
})(globalThis.G);
