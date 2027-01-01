/* 會亮的花窗：把圖示的每一片玻璃切進窗裡，鉛線從圖樣的邊緣一路拉到窗框。
   同一扇窗烤兩張：平常的，和圖樣亮起來的。鉛線的位置完全相同，疊在一起淡入就像背後有光照進來。
   Lit.lancet(名稱, 設定) 是尖拱窗、Lit.roundel(名稱, 設定) 是小圓窗，都回傳 [平常, 亮起來]；Lit.pair 把它們變成可以放進畫面的兩層，外面的元素加上 .gw 就會隨著指到、選中而點亮。
   名稱決定玻璃的紋路，同名只烤一次 */
(function (G) {
  'use strict';
  const Art = G.art, U = G.ui, C = Art.color, TAU = Math.PI * 2, Lit = G.lit = {}, LEAD = '#0b0910', num = /-?(?:\d*\.\d+|\d+)/g, ARG = { m: 2, l: 2, h: 1, v: 1, c: 6, q: 4, a: 7 };
  const hex = a => '#' + a.map(v => Math.round(G.clamp(v, 0, 1) * 255).toString(16).padStart(2, '0')).join(''), rgb = C.hex2rgb;
  /* 往另一個顏色靠；降彩度 */
  const mix = Lit.mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => G.lerp(v, q[i], t))); }, dull = Lit.dull = (h, s, l) => { const p = rgb(h), g = p[0] * .3 + p[1] * .59 + p[2] * .11; return hex(p.map(v => (g + (v - g) * s) * l)); };

  /* ---------- 圖示 → 一片片玻璃 ---------- */
  function arc(x, y, [rx, ry, rot, big, cw, X, Y]) {
    const f = rot * Math.PI / 180, c = Math.cos(f), s = Math.sin(f), dx = (x - X) / 2, dy = (y - Y) / 2, u = c * dx + s * dy, v = c * dy - s * dx, z = Math.max(1, Math.hypot(u / rx, v / ry)); rx *= z; ry *= z;
    const q = rx * rx * v * v + ry * ry * u * u, k = Math.sqrt(Math.max(0, rx * rx * ry * ry / q - 1)) * (big === cw ? -1 : 1), U = k * rx * v / ry, V = -k * ry * u / rx, a = Math.atan2((v - V) / ry, (u - U) / rx); let d = Math.atan2((-v - V) / ry, (-u - U) / rx) - a; if (cw && d < 0) d += TAU; if (!cw && d > 0) d -= TAU;
    const n = Math.max(2, Math.ceil(Math.abs(d) / .3)); return Array.from({ length: n }, (_, i) => { const t = a + d * (i + 1) / n, p = rx * Math.cos(t) + U, r = ry * Math.sin(t) + V; return [c * p - s * r + (x + X) / 2, s * p + c * r + (y + Y) / 2]; });
  }
  function flat(d) {
    const out = []; let p = null, x = 0, y = 0; for (const [, c, r] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
      const k = c.toLowerCase(), rel = c === k; if (k === 'z') { if (p) { p.shut = 1;[x, y] = p[0]; } continue; } const v = (r.match(num) || []).map(Number), n = ARG[k];
      for (let i = 0; i < v.length; i += n) {
        const a = v.slice(i, i + n), X = rel ? x : 0, Y = rel ? y : 0; if (k === 'm' && !i) { x = X + a[0]; y = Y + a[1]; out.push(p = [[x, y]]); continue; }
        if (k === 'h') p.push([x = X + a[0], y]); else if (k === 'v') p.push([x, y = Y + a[0]]); else if (k === 'a') { a[5] += X; a[6] += Y; p.push(...arc(x, y, a));[x, y] = [a[5], a[6]]; }
        else if (k === 'c' || k === 'q') { const q = [[x, y]]; for (let j = 0; j < n; j += 2) q.push([a[j] + X, a[j + 1] + Y]); const at = t => { let b = q; while (b.length > 1) b = b.slice(1).map((e, j) => [G.lerp(b[j][0], e[0], t), G.lerp(b[j][1], e[1], t)]); return b[0]; }; for (let j = 1; j < 8; j++) p.push(at(j / 7));[x, y] = q[q.length - 1]; }
        else p.push([x = X + a[0], y = Y + a[1]]);
      }
    } return out.map(q => { const o = q.filter((e, i) => !i || Math.hypot(e[0] - q[i - 1][0], e[1] - q[i - 1][1]) > .04), a = o[0], b = o[o.length - 1]; if (q.shut && o.length > 3 && Math.hypot(a[0] - b[0], a[1] - b[1]) < .06) o.pop(); o.shut = q.shut; return o; });
  }
  /* 條狀玻璃：沿著線往兩側長出寬度；閉合的環拆成兩半 */
  function bar(q, w) {
    if (q.shut) { const m = q.length >> 1; return [...bar(q.slice(0, m + 1), w), ...bar(q.slice(m).concat([q[0]]), w)]; } const n = q.length, L = [], R = [], k = w / 2; if (n < 2) return [];
    for (let i = 0; i < n; i++) { const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l; if (!i) L.push([q[i][0] - dx * k * .8, q[i][1] - dy * k * .8]); L.push([q[i][0] - dy * k, q[i][1] + dx * k]); R.push([q[i][0] + dy * k, q[i][1] - dx * k]); if (i === n - 1) L.push([q[i][0] + dx * k * .8, q[i][1] + dy * k * .8]); } return [L.concat(R.reverse())];
  }
  const memo = {}, shape = (name, col) => memo[name + col] || (memo[name + col] = (() => {
    const t = document.createElement('template'); t.innerHTML = G.icon(G.iconNames.includes(name) ? name : G.iconAlias[name] || 'question', col); const g = t.content.querySelector('g'), m = /rotate\(([-\d.]+)/.exec(g.getAttribute('transform') || ''), a = (m ? +m[1] : 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), turn = q => q.map(([x, y]) => [(x - 24) * c - (y - 24) * s, (x - 24) * s + (y - 24) * c]), L = [];
    [...g.children].forEach((p, i) => { const f = p.getAttribute('fill'), k = p.getAttribute('stroke'), w = +p.getAttribute('stroke-width'), Q = flat(p.getAttribute('d')); if (!i) L.push({ k: 'edge', q: Q.map(turn) }); else if (f && k === 'none') { if (f === LEAD) L.push({ k: 'dark', q: Q.map(turn) }); } else if (f) for (const q of Q) L.push({ k: 'pane', q: turn(q), c: f }); else if (k === '#fffc') L.push({ k: 'shine', q: Q.map(turn) }); else if (k) for (const q of Q) for (const b of bar(q, w)) L.push({ k: 'pane', q: turn(b), c: k }); else if (w && w < 3) L.push({ k: 'line', q: Q.map(turn), w }); else if (!w) L.push({ k: 'line', q: Q.map(turn), w: 2.2 }); }); return L;
  })());

  /* 把圖樣畫進窗裡：(cx,cy) 是中心，z 是一格幾點 */
  Lit.motif = (g, name, col, cx, cy, z, o = {}) => {
    const put = q => q.map(([x, y]) => [cx + x * z, cy + y * z, 1]), tag = (op, m) => { op.m = m; return op; }, lead = o.lead || 4.4;
    for (const e of shape(name, col)) {
      if (e.k === 'edge') for (const q of e.q) g.ink(put(q.concat([q[0], q[1]])), lead * 2.2, { taper: 'none', a: 1 });
      else if (e.k === 'pane') { const q = put(e.q); tag(g.s(e.c, q, { cut: '0', lead, jit: .06, vol: .5, t: .55 }), 1); }
      else if (e.k === 'dark') for (const q of e.q) tag(g.s('#0b0910', put(q), { cut: '0', lead: 0, vol: 0, t: .1 }), 9);
      else if (e.k === 'line') for (const q of e.q) g.ink(put(q), Math.min(lead, e.w * z * .7), { taper: 'none', a: 1 });
    }
  };
  /* 烤兩張：calm、lit 各自改寫每一片玻璃的顏色與明暗；鉛線完全相同。第二張再加上光暈 */
  const grown = {}, blank = Lit.blank = (w, h, read) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: !!read })]; };
  /* 光暈：縮小再放大當作模糊，疊亮上去，鉛線會被光吃掉一點 */
  const bloom = (x, mask, k, n) => { const [q, y] = blank(Math.max(2, Math.round(mask.width / n)), Math.max(2, Math.round(mask.height / n))); y.imageSmoothingQuality = x.imageSmoothingQuality = 'high'; y.drawImage(mask, 0, 0, q.width, q.height); x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = k; x.drawImage(q, 0, 0, mask.width, mask.height); x.restore(); };
  Lit.bake = (key, W, H, S, draw, calm, lit, o = {}) => {
    if (grown[key]) return grown[key]; const id = 'pair:' + key, f = Art.figures[id] = { id, w: W, h: H, pal: {}, flat: 1, parts: [{ id: 'all', draw }] }, ops = Art.record(f)[0].ops, cells = ops.filter(e => e.cells).flatMap(e => e.cells.map(c => ({ c, e, h: c.hex, t: c.t }))), one = fn => { for (const q of cells) { q.c.hex = q.h; q.c.t = q.t; fn(q.c, q.e); } return Art.still(id, { scale: S, cache: false }); }, a = one(calm), b = one(lit); delete Art.figures[id];
    const path = L => { const p = new Path2D(); for (const q of L) { q.forEach((e, i) => p[i ? 'lineTo' : 'moveTo'](e[0] * S, e[1] * S)); p.closePath(); } return p; }, [m, y] = blank(a.width, a.height); y.clip(path(ops.filter(e => e.m === 1).map(e => e.poly))); y.drawImage(b, 0, 0);
    const [c, x] = blank(a.width, a.height); if (o.edge) x.clip(path([o.edge])); x.drawImage(b, 0, 0); const k = o.glow == null ? 1 : o.glow, w = Math.max(a.width, a.height); bloom(x, m, .22 * k, w / 44); bloom(x, m, .34 * k, w / 14); return grown[key] = [a, c];
  };

  /* 一扇尖拱窗。o：{icon 或 art(g,cx,cy,z), ic 圖樣主色, c 玻璃主色, W,H, cy 圖樣高度, z 大小, R 光環半徑, band 題名那一格的高度} */
  Lit.lancet = (key, o) => {
    if (grown['L' + key]) return grown['L' + key]; const { W = 300, H = 560, cy = 214, z = 4.2, band = 96, S = 1, bw = 13, R = 122, c } = o, cx = W / 2, deep = mix(c, '#07050f', .72), dark = mix(c, '#0a0716', .52), body = mix(c, '#0c0a1a', .3), pale = mix(c, '#ffffff', .3), gold = '#c9973f', by = H - band;
    const draw = g => {
      const clip = g.s(deep, Art.lancetPts(W, H, bw + 2), { cut: '0', lead: 0 }); g.on(clip, g => {
        /* 底：鉛線從圖樣中心往外拉到窗框 */
        g.s(dark, [[0, 0, 1], [W, 0, 1], [W, by, 1], [0, by, 1]], { cut: `r${o.rays || 16}@${cx},${cy}+x${o.x || 74}`, lead: 0, inner: o.il || 2.8, jit: .14, hexFn: (x, y, q) => { const d = Math.hypot(x - cx, y - cy); return d < R ? q.pick([body, body, dark]) : q.pick([dark, dark, deep, mix(dark, o.c2 || '#3a2a5e', .45)]); } }).m = 2;
        /* 光環：圖樣背後一圈，讓圖樣長在窗格裡而不是浮在上面 */
        const n = o.n == null ? 24 : o.n; for (let i = 0; i < n; i++) g.s(i % 2 ? gold : pale, Art.ringSeg(cx, cy, R - 7, R + 8, i / n * TAU, (i + 1) / n * TAU, 2), { cut: '0', lead: 2.4, jit: .12 }).m = 3;
        if (o.art) { const k = g.ops.length; o.art(g, cx, cy, z); for (const e of g.ops.slice(k)) if (!e.m) e.m = 1; } else Lit.motif(g, o.icon, o.ic, cx, cy, z, { lead: o.lead || 4.6 });
        /* 題名的那一格：玻璃大塊、顏色深，字才看得清楚 */
        if (band) { g.s(deep, [[0, by, 1], [W, by, 1], [W, H, 1], [0, H, 1]], { cut: '0', lead: 4.6, jit: .04, vol: .3, t: .3 }).m = 4; const k = o.beads || 12, s = o.bs || 7; for (let i = 0; i < k; i++) g.s(i % 2 ? gold : body, [[W * i / k, by - s, 1], [W * (i + 1) / k, by - s, 1], [W * (i + 1) / k, by + s, 1], [W * i / k, by + s, 1]], { cut: '0', lead: 2.4, jit: .1 }).m = 3; }
      }); const n0 = g.ops.length; Art.border(g, W, H, 2, bw, [gold, dark, body, dark]); for (const e of g.ops.slice(n0)) e.m = 5;
    };
    return grown['L' + key] = Lit.bake('L' + key, W, H, S, draw,
      (q, e) => { if (e.m === 1) { q.hex = dull(q.hex, .62, .8); q.t *= .84; } else if (e.m === 3) q.hex = dull(q.hex, .7, .78); else if (e.m === 5) q.hex = dull(q.hex, .75, .85); },
      (q, e) => { if (e.m === 1) q.t = Math.min(.74, q.t + .1); else if (e.m === 2) { const d = Math.hypot(q.c[0] - cx, q.c[1] - cy); q.t = Math.max(.06, q.t + (d < R ? .1 : -.05)); } else if (e.m === 3) q.t = Math.min(.95, q.t + .16); }, { edge: Art.lancetPts(W, H, 1), glow: o.glow });
  };

  /* 一扇小圓窗：道具、重擲 */
  Lit.roundel = (key, o) => {
    if (grown['R' + key]) return grown['R' + key]; const { W = 160, z = 2.3, c, S = 1 } = o, m = W / 2, r = W / 2 - 3, deep = mix(c, '#07050f', .7), dark = mix(c, '#0a0716', .5), body = mix(c, '#0c0a1a', .26), edge = Array.from({ length: 40 }, (_, i) => [m + Math.cos(i / 40 * TAU) * r, m + Math.sin(i / 40 * TAU) * r, 1]);
    return grown['R' + key] = Lit.bake('R' + key, W, W, S, g => {
      const clip = g.s(deep, edge, { cut: '0', lead: 0 }); g.on(clip, g => { g.s(dark, [[0, 0, 1], [W, 0, 1], [W, W, 1], [0, W, 1]], { cut: `r10@${m},${m}+x46`, lead: 0, inner: 2.6, jit: .16, hexFn: (x, y, q) => q.pick([body, dark, dark]) }).m = 2; Lit.motif(g, o.icon, o.ic, m, m, z, { lead: 4 }); });
      const n = 20; for (let i = 0; i < n; i++) g.s(i % 2 ? '#c9973f' : dark, Art.ringSeg(m, m, r - 9, r, i / n * TAU, (i + 1) / n * TAU, 2), { cut: '0', lead: 2.4, jit: .1 }).m = 3;
    }, (q, e) => { if (e.m === 1) { q.hex = dull(q.hex, .74, .88); q.t *= .9; } else if (e.m === 3) q.hex = dull(q.hex, .7, .8); },
      (q, e) => { if (e.m === 1) q.t = Math.min(.74, q.t + .1); else if (e.m === 2) q.t = Math.max(.06, q.t + .1); else if (e.m === 3) q.t = Math.min(.95, q.t + .18); }, { edge, glow: o.glow });
  };

  /* 一扇六角窗：能力。band 是下面寫字那一格的高度 */
  Lit.hex = (key, o) => {
    if (grown['H' + key]) return grown['H' + key]; const { W = 240, H = 268, cy = H / 2, z = 3.2, band = 0, bw = 12, c, S = 1 } = o, m = W / 2, deep = mix(c, '#07050f', .7), dark = mix(c, '#0a0716', .5), body = mix(c, '#0c0a1a', .26), six = d => [[m, d * 1.15], [W - d, H * .25 + d * .58], [W - d, H * .75 - d * .58], [m, H - d * 1.15], [d, H * .75 - d * .58], [d, H * .25 + d * .58]].map(q => [q[0], q[1], 1]), by = H - band;
    return grown['H' + key] = Lit.bake('H' + key, W, H, S, g => {
      g.on(g.s(deep, six(bw), { cut: '0', lead: 0 }), g => { g.s(dark, [[0, 0, 1], [W, 0, 1], [W, H, 1], [0, H, 1]], { cut: `r12@${m},${cy}+x62`, lead: 0, inner: 2.8, jit: .14, hexFn: (x, y, q) => q.pick([body, dark, dark, deep]) }).m = 2; if (o.icon) Lit.motif(g, o.icon, o.ic, m, cy, z, { lead: 4.4 }); if (band) g.s(deep, [[0, by, 1], [W, by, 1], [W, H, 1], [0, H, 1]], { cut: '0', lead: 4.4, jit: .04, vol: .3, t: .3 }).m = 4; });
      const A = six(2), B = six(bw + 2), at = (L, i, t) => { const p = L[i], q = L[(i + 1) % 6]; return [G.lerp(p[0], q[0], t), G.lerp(p[1], q[1], t), 1]; }, n = 4; for (let i = 0; i < 6; i++) for (let k = 0; k < n; k++) g.s((i * n + k) % 2 ? '#c9973f' : dark, [at(A, i, k / n), at(A, i, (k + 1) / n), at(B, i, (k + 1) / n), at(B, i, k / n)], { cut: '0', lead: 2.6, jit: .12 }).m = 5;
    }, (q, e) => { if (e.m === 1) { q.hex = dull(q.hex, .7, .85); q.t *= .88; } else if (e.m === 5) q.hex = dull(q.hex, .75, .85); }, (q, e) => { if (e.m === 1) q.t = Math.min(.74, q.t + .1); else if (e.m === 2) q.t = Math.max(.06, q.t + .1); else if (e.m === 5) q.t = Math.min(.95, q.t + .14); }, { edge: six(1), glow: o.glow });
  };

  /* 踏入異界：拱門裡一階一階往下，盡頭有光 */
  Lit.abyss = (g, x, y, z) => {
    const p = L => L.map(q => [x + q[0] * z, y + q[1] * z, 1]), arch = (w, top, b, n = 7) => { const L = [[-w, b], [-w, top + w * 1.5]]; for (let i = 1; i < n; i++) { const t = i / n * 1.047; L.push([-w + (1 - Math.cos(t)) * 2 * w, top + w * 1.732 - Math.sin(t) * 2 * w]); } L.push([0, top]); for (let i = n - 1; i > 0; i--) { const t = i / n * 1.047; L.push([w - (1 - Math.cos(t)) * 2 * w, top + w * 1.732 - Math.sin(t) * 2 * w]); } L.push([w, top + w * 1.5], [w, b]); return L; };
    g.s('#000000', p(arch(20, -26, 23)), { cut: '0', a: 0, lead: 12 }).m = 9; const o = arch(19, -25, 22), i = arch(13.4, -17.4, 22), k = o.length;
    for (let j = 0; j < k - 1; j++) g.s(j % 2 ? '#b8a8c8' : '#8a7ca4', p([o[j], o[j + 1], i[j + 1], i[j]]), { cut: '0', lead: 3.6, jit: .08 });
    const c = g.s('#5a1226', p(i), { cut: '0', lead: 4.4 }); g.on(c, g => { const a = n => n / 18 * TAU; for (let j = 0; j < 18; j++) for (const [r0, r1, L] of [[17, 44, ['#6a1428', '#8a1c30']], [9.5, 17, ['#d0482a', '#e8662c']], [4.6, 9.5, ['#ffa23a', '#ffc04e']]]) g.s(L[j % 2], p([[Math.cos(a(j)) * r0, 3 + Math.sin(a(j)) * r0], [Math.cos(a(j)) * r1, 3 + Math.sin(a(j)) * r1], [Math.cos(a(j + 1)) * r1, 3 + Math.sin(a(j + 1)) * r1], [Math.cos(a(j + 1)) * r0, 3 + Math.sin(a(j + 1)) * r0]]), { cut: '0', lead: 2.6, jit: .06, vol: .2 }); g.circle('#fff2c0', x, y + 3 * z, 4.8 * z, { n: 16, cut: '0', lead: 3 });
      [[4.6, 2.6, 5.2], [7, 5.2, 7], [10.2, 7, 9], [14.2, 9, 11.2], [19, 11.2, 13.4], [23, 13.4, 15.6]].forEach(([b, u, w], j, A) => { const t = j ? A[j - 1][0] : 2, C = ['#ffd98a', '#e8a45a', '#b8728a', '#8a5a94', '#66487e', '#4a3666']; g.s(C[j], p([[-u, t], [u, t], [w, b], [-w, b]]), { cut: '0', lead: 3, jit: .05 }); }); });
  };

  /* 變成畫面上的兩層：平常的 .wa 在下面，亮起來的 .wb 疊在上面 */
  Lit.pair = L => L.map((c, i) => { const e = U.copy(c); e.className = i ? 'wb' : 'wa'; e.setAttribute('aria-hidden', 'true'); return e; });

  /* 窗跟著滑鼠微微轉，玻璃上有一道反光（--rx、--ry 是角度，--px、--py 是反光的位置） */
  let tilt = null; const calm = () => { if (tilt) for (const k of ['--rx', '--ry']) tilt.style.removeProperty(k); tilt = null; };
  addEventListener('pointermove', e => {
    const c = e.pointerType === 'mouse' && !G.app.quiet() && e.target.closest && e.target.closest('.pcard,.rt1,.menu .hm'), t = c ? c.querySelector('.pi,.rw') || c : null; if (tilt && tilt !== t) calm(); if (!t) return;
    tilt = t; const b = t.getBoundingClientRect(), x = G.clamp((e.clientX - b.left) / b.width, 0, 1), y = G.clamp((e.clientY - b.top) / b.height, 0, 1), S = t.style; S.setProperty('--rx', ((.5 - y) * 14).toFixed(1) + 'deg'); S.setProperty('--ry', ((x - .5) * 20).toFixed(1) + 'deg'); S.setProperty('--px', (x * 100).toFixed(0) + '%'); S.setProperty('--py', (y * 100).toFixed(0) + '%');
  }, { passive: true });

  /* 立繪跨出窗框時，尾巴、武器伸出去又繞回來的部分會變成孤立的碎片，只留和頭連在一起的。e、x：畫布；L：跨出來時的形狀（像素）；sx、sy：頭的位置 */
  Lit.trim = (e, x, L, sx, sy) => {
    const W = e.width, H = e.height, n = 4, w = Math.floor(W / n), hh = Math.floor(H / n), [, y] = blank(w, hh, 1); y.beginPath(); L.forEach((p, i) => y[i ? 'lineTo' : 'moveTo'](p[0] / n, p[1] / n)); y.clip(); y.drawImage(e, 0, 0, w, hh); const d = y.getImageData(0, 0, w, hh), on = new Uint8Array(w * hh), S = [Math.round(sy / n) * w + Math.round(sx / n)]; while (S.length) { const i = S.pop(), a = i % w; if (i < 0 || i >= on.length || on[i] || d.data[i * 4 + 3] < 60) continue; on[i] = 1; if (a) S.push(i - 1); if (a < w - 1) S.push(i + 1); S.push(i - w, i + w); }
    const [m, z] = blank(w, hh, 1), v = z.createImageData(w, hh); for (let i = 0; i < on.length; i++) { const a = i % w; if (on[i] || (a && on[i - 1]) || (a < w - 1 && on[i + 1]) || on[i - w] || on[i + w]) v.data[i * 4 + 3] = 255; } z.putImageData(v, 0, 0); x.globalCompositeOperation = 'destination-in'; x.drawImage(m, 0, 0, w * n, hh * n); return e;
  };
  /* 站在窗裡的人：身體收在窗框後面（邊上有窗框落下的陰影）。伸到外面的部位一塊一塊判斷：整塊都在 far 以內就完整地蓋在框上，
     太長的整塊收回框後，不會停在半路留下一條直線。e：畫布；L：窗框內緣（像素）；far：外面那一塊最遠可以到的 [左, 右]；
     cut：[x, y]，左下這一區另外算一塊（連在一起、但一個該跨出來一個不該的時候） */
  Lit.stand = (e, L, far, cut) => {
    const W = e.width, H = e.height, n = 3, w = Math.ceil(W / n), hh = Math.ceil(H / n), path = (x, k) => { x.beginPath(); L.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0] / k, p[1] / k)); x.closePath(); };
    const [, y] = blank(w, hh, 1); y.drawImage(e, 0, 0, W / n, H / n); const all = y.getImageData(0, 0, w, hh).data; y.globalCompositeOperation = 'destination-out'; path(y, n); y.fill(); const d = y.getImageData(0, 0, w, hh).data, id = new Uint8Array(w * hh), [m, z] = blank(w, hh, 1), v = z.createImageData(w, hh), low = i => cut && i % w * n < cut[0] && Math.floor(i / w) * n > cut[1];
    for (let s = 0; s < id.length; s++) { if (id[s] || d[s * 4 + 3] < 40) continue; const Q = [s]; id[s] = 1; let a = w, b = 0, tie = 0; const lo = low(s); for (let q = 0; q < Q.length; q++) { const i = Q[q], c = i % w; a = Math.min(a, c); b = Math.max(b, c); for (const j of [c ? i - 1 : -1, c < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < id.length) { if (d[j * 4 + 3] < 40) tie |= all[j * 4 + 3] >= 40; else if (!id[j] && low(j) === lo) { id[j] = 1; Q.push(j); } } } if (tie /* 飄在外面、和身體沒連著的不算 */ && Q.length > 12 && a * n >= far[0] && (b + 1) * n <= far[1]) for (const i of Q) v.data[i * 4 + 3] = 255; }
    z.putImageData(v, 0, 0);
    /* 一塊遮罩往外長 r 像素，邊緣是硬的 */
    const fat = r => { const [c, x] = blank(W, H); for (let i = 0; i < 16; i++) x.drawImage(m, Math.cos(i * Math.PI / 8) * r, Math.sin(i * Math.PI / 8) * r, w * n, hh * n); return c; };
    const [o, x] = blank(W, H), [f, u] = blank(W, H), [s, t] = blank(W, H), S = 5; /* 跨出來的部分：連著深色外影一起留 */ u.shadowColor = '#0b0910'; u.shadowBlur = S * 2; u.drawImage(e, 0, 0); u.drawImage(e, 0, 0); u.globalCompositeOperation = 'destination-in'; u.shadowColor = '#0000'; u.drawImage(fat(S), 0, 0);
    x.save(); path(x, 1); x.clip(); x.shadowColor = '#0b0910'; x.shadowBlur = S * 2; x.drawImage(e, 0, 0); x.drawImage(e, 0, 0); x.restore();
    /* 窗框的陰影：沿著內緣，往裡面淡掉；跨出來的地方沒有 */ t.save(); path(t, 1); t.clip(); t.translate(-2 * W, 0); t.shadowOffsetX = 2 * W; t.shadowColor = t.strokeStyle = '#0a0710'; for (const [lw, r] of [[14, 22], [7, 5]]) { t.lineWidth = lw; t.shadowBlur = r; path(t, 1); t.stroke(); } t.restore(); t.globalCompositeOperation = 'destination-out'; t.drawImage(fat(16), 0, 0);
    x.globalCompositeOperation = 'source-atop'; x.drawImage(s, 0, 0); x.globalCompositeOperation = 'destination-over'; x.drawImage(f, 0, 0); x.globalCompositeOperation = 'source-over'; return o;
  };
  /* 拱形的剪裁路徑：點 → polygon(…%) */
  Lit.clip = (L, w, h) => 'polygon(' + L.map(([x, y]) => `${x / w * 100}% ${y / h * 100}%`).join() + ')';
})(globalThis.G);
