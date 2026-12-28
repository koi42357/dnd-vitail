/* 彩窗：每個選項都是一扇花窗。平常是安靜的玻璃，指過去，鑲在窗裡的圖樣才亮起來 */
(() => {
  const U = G.ui, h = U.h, UI = UIV, A = G.app, Art = G.art, TAU = Math.PI * 2, now = () => performance.now();
  /* 一扇會亮的窗：平常的在下面，亮起來的疊在上面 */
  const pair = L => L.map((c, i) => { const e = U.copy(c); e.className = i ? 'wb' : 'wa'; e.setAttribute('aria-hidden', 'true'); return e; });

  /* ---------- 戰鬥的素材與小工具 ---------- */
  /* 行動點：一顆會發光的玻璃球 */
  const orb = on => Art.pane('aporb:' + on, 128, 128, 1, {}, g => { const c = on ? ['#ffb52e', '#ffd35a', '#ff9a1e', '#fff0b0'] : ['#241d30', '#2e263c', '#1b1526', '#282035']; g.circle(c[0], 64, 64, 56, { n: 26, cut: 'r9@64,64+a20:2', lead: 8, inner: 2.6, glow: on ? 1 : 0, vol: 1, jit: .3, hexFn: (x, y, R) => R.pick(c) }); if (on) g.circle('#fffbe0', 46, 44, 12, { n: 10, cut: '0', lead: 0, glow: 1 }); });
  let made = 0; const make = () => { if (made) return; made = 1; UI.glass(); for (const k of [0, 1]) UI.css('ob' + k, orb(k)); document.documentElement.style.setProperty('--lc', 'polygon(' + Art.lancetPts(240, 300, 4).map(([x, y]) => `${(x / 2.4).toFixed(2)}% ${(y / 3).toFixed(2)}%`).join() + ')'); };
  /* 頭部在立繪裡的位置：用來把臉放大到想要的大小 */
  const head = id => { const g = Art.figures[id], c = g.crop || [g.w * .3, 0, g.w * .4, g.w * .4]; return { '--bw': g.w / c[2], '--bx': (c[0] + c[2] / 2) / c[2], '--by': (c[1] + c[3] / 2) / c[2] }; };
  const SW = { W: 240, H: 304, cy: 140, z: 3.3, R: 92, band: 70, bw: 11, n: 0, rays: 12, x: 70, beads: 10, bs: 5, lead: 4.4 }, SK = { attack: '#a8283e', spell: '#5a3aa8', support: '#1c7a5c', trick: '#a06a18' };
  const skWin = d => UI.lancet('sk' + d.icon + d.kind, Object.assign({ icon: d.icon, c: SK[d.kind] || SK.trick }, SW)), itWin = d => UI.roundel('it' + d.id, { icon: d.icon, ic: d.c, c: UI.mix(d.c, '#2a2050', .45) });
  const AIM = ['foe', 'ally', 'down', 'die'], ZX = 'zxcvbnm', me = () => UI.now() === UI.all.glass, P = G.BattleUI.prototype;
  /* 不必指定目標的道具：第一下拿起來看，第二下才用掉 */
  const loose = bt => { const id = bt.sel.item != null && bt.run.items[bt.sel.item], d = id && G.get('item', id); return d && !AIM.includes(d.target) ? d : null; }, wrap = (n, f) => { const o = P[n]; P[n] = function (...a) { if (me()) { const r = f.call(this, ...a); if (r !== undefined) return r; } return o.apply(this, a); }; };
  P.tapItem = function (i, kb) {
    if (this.busy) return; const id = this.run.items[i], s = this.sel; if (!id) return U.sfx('error'); const why = this.C.itemWhy(id); if (s.item === i) { if (now() - this.selT < 170) return; if (loose(this)) return this.use(i, null); if (kb) return this.fire(); this.reset(); U.sfx('back'); return this.refresh(); }
    if (why) return this.no(why, this.eIt.children[i]); this.reset(); s.item = i; this.selT = now(); U.sfx('die_pick', { vol: .7 }); this.refresh();
  };
  wrap('key', function (e) { if (this.busy || U.modals.length || e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code || '', l = /^Key[A-Z]$/.test(c) ? c[3].toLowerCase() : (e.key || '').toLowerCase(), i = l.length === 1 ? ZX.indexOf(l) : -1; if (i >= 0 && i < this.run.itemMax) { if (!e.repeat) this.tapItem(i, 1); return true; } });
  /* 英雄由左到右的順序，和戰場上站的位置一樣。Q 往左、E 往右輪一位，倒下的跳過 */
  const row = C => C.heroes.slice().sort((a, b) => b.i - a.i); wrap('goHero', function (k) { const L = row(this.C).filter(x => !x.down), n = L.length, i = L.findIndex(x => x.uid === this.sel.h); if (!this.busy && n > 1) this.setHero(L[(i + k + n) % n].uid); return null; });
  wrap('fire', function () { if (!this.busy && loose(this)) { this.use(this.sel.item, null); return null; } });
  wrap('tapUnit', function (uid) { const d = !this.busy && loose(this); if (d) { const hero = this.C.get(uid).side === 'hero'; if (d.target === 'foes' ? !hero : hero) this.use(this.sel.item, null); else this.no('再點一次' + d.name + '就會使用'); return null; } });
  wrap('info', function () { const i = this.sel.item; if (this.busy || i == null) return; const d = G.get('item', this.run.items[i]); return h('div.led.sup', h('div.lt', h('span', h('b', { style: { color: d.c } }, d.name), h('span', { html: '　' + U.rich(d.desc.replace(/探索：[^。]*。/g, '')) })))); });

  /* ---------- 小互動 ---------- */
  /* 滑鼠指著場景裡的哪一個人 */
  const reach = (st, L, x, y) => { let r = null, m = 1; for (const a of L) { const f = st.project([a.x, a.y, a.z]), t = st.project([a.x, a.y + a.height, a.z]), e = st.project([a.x + a.width / 2, a.y, a.z]), d = Math.abs(x - f[0]) / Math.max(14, Math.abs(e[0] - f[0]) * .62); if (f[2] > 0 && d < m && y > t[1] - 8 && y < f[1] + 12) { m = d; r = a; } } return r; };
  /* 獎勵的每張卡是一扇窗。骰子本來就有圖，窗裡只留光環給它站 */
  const card = G.tasks.card, PK = { W: 240, H: 300, cy: 156, z: 3.7, R: 98, band: 0, bw: 12, rays: 14, x: 66, lead: 4.6 };
  G.tasks.card = (c, i, go) => { const e = card(c, i, go), q = e.firstChild, k = c.c || '#e8c47a'; if (me()) { e.classList.add('gw'); q.classList.toggle('dw', !!c.el); q.prepend(...pair(UI.lancet('card' + (c.el ? 'die' : c.icon) + k, Object.assign({ c: UI.mix(k, '#2a2050', .5) }, PK, c.el ? { art() { } } : { icon: c.icon, ic: c.c })))); } return e; };
  /* 買了東西，商人會高興 */
  for (const n of ['buy', 'serve']) { const f = G.Shop[n]; G.Shop[n] = function (...a) { const r = f.apply(this, a), o = A.dv && A.dv.dg && A.dv.dg.focused; if (me() && !(typeof r === 'string') && o && o.a && o.a[0]) G.Anim.play(o.a[0], 'buff'); return r; }; }
  /* 窗跟著滑鼠微微轉，玻璃上有一道反光 */
  let tilt = null; const calm = () => { if (tilt) for (const k of ['--rx', '--ry']) tilt.style.removeProperty(k); tilt = null; };
  addEventListener('pointermove', e => { const c = me() && e.pointerType === 'mouse' && !A.quiet() && e.target.closest && e.target.closest('.pcard,.rt1,.menu .hm'), t = c ? c.querySelector('.pi,.rw') || c : null; if (tilt && tilt !== t) calm(); if (!t) return; tilt = t; const b = t.getBoundingClientRect(), x = G.clamp((e.clientX - b.left) / b.width, 0, 1), y = G.clamp((e.clientY - b.top) / b.height, 0, 1), S = t.style; S.setProperty('--rx', ((.5 - y) * 14).toFixed(1) + 'deg'); S.setProperty('--ry', ((x - .5) * 20).toFixed(1) + 'deg'); S.setProperty('--px', (x * 100).toFixed(0) + '%'); S.setProperty('--py', (y * 100).toFixed(0) + '%'); }, { passive: true });

  /* ---------- 事件的窗 ---------- */
  /* 角色窗分兩層：後面是大塊、低彩度、偏亮的玻璃，亮多高就有幾成把握；前面是原色的角色，指過去會浮出窗外 */
  const W = 300, H = 470, BD = 130, PX = 96, PY = 120, CX = W / 2;
  const sill = cls => { const c = G.get('class', cls).color, q = ['#8d929e', '#a3a8b3', '#7d828f', '#b6bac3'].map(v => UI.mix(v, c, .16)), edge = Art.lancetPts(W, H, 1), by = H - BD; return UI.bake('sill' + cls, W, H, 1, g => {
    const clip = g.s('#14111c', Art.lancetPts(W, H, 15), { cut: '0', lead: 0 }); g.on(clip, g => {
      g.s(q[0], [[0, 0, 1], [W, 0, 1], [W, by, 1], [0, by, 1]], { cut: 'a62:4+a-62:4', lead: 0, inner: 2, jit: .05, vol: .25, hexFn: (x, y, R) => R.pick(q) }).m = 2; g.s('#17131f', [[0, by, 1], [W, by, 1], [W, H, 1], [0, H, 1]], { cut: '0', lead: 4.6, jit: .03, vol: .2, t: .3 }).m = 4;
      for (let i = 0; i < 12; i++) g.s(i % 2 ? '#c9973f' : UI.mix(c, '#14101e', .45), [[W * i / 12, by - 7, 1], [W * (i + 1) / 12, by - 7, 1], [W * (i + 1) / 12, by + 7, 1], [W * i / 12, by + 7, 1]], { cut: '0', lead: 2.4, jit: .1 }).m = 3; });
    const n = g.ops.length; Art.border(g, W, H, 2, 13, ['#c9973f', UI.mix(c, '#14101e', .62), UI.mix(c, '#14101e', .4), UI.mix(c, '#14101e', .62)]); for (const e of g.ops.slice(n)) e.m = 5;
  }, (c, e) => { if (e.m === 2) c.hex = UI.dull(c.hex, .8, .26); }, (c, e) => { if (e.m === 2) c.t = Math.min(.95, c.t + .16); }, { edge, glow: 0 }); };
  /* 角色收在窗裡時的形狀，和浮出來時的形狀：點數相同才能平順地變過去 */
  const CW = W + PX * 2, CH = H + PY, shapes = [0, 1].map(o => Art.lancetPts(W, H, 15).map(([x, y]) => { const b = Math.min(y, H - BD), a = o && b < H - BD - 1; return [(a ? CX + (x - CX) * 1.75 : x) + PX, (a ? b - PY * 1.05 : b) + PY]; })), cuts = shapes.map(L => 'polygon(' + L.map(([x, y]) => `${x / CW * 100}% ${y / CH * 100}%`).join() + ')');
  /* 尾巴、武器伸出窗框又繞回來的部分會變成孤立的碎片，只留和頭連在一起的。L：浮出來時的形狀（像素），sx、sy：頭的位置 */
  const blank = (w, h) => { const e = document.createElement('canvas'); e.width = w; e.height = h; return [e, e.getContext('2d', { willReadFrequently: w < 300 })]; };
  const trim = (e, x, L, sx, sy) => {
    const W = e.width, H = e.height, n = 4, w = Math.floor(W / n), hh = Math.floor(H / n), [, y] = blank(w, hh); y.beginPath(); L.forEach((p, i) => y[i ? 'lineTo' : 'moveTo'](p[0] / n, p[1] / n)); y.clip(); y.drawImage(e, 0, 0, w, hh); const d = y.getImageData(0, 0, w, hh), on = new Uint8Array(w * hh), S = [Math.round(sy / n) * w + Math.round(sx / n)]; while (S.length) { const i = S.pop(), a = i % w; if (i < 0 || i >= on.length || on[i] || d.data[i * 4 + 3] < 60) continue; on[i] = 1; if (a) S.push(i - 1); if (a < w - 1) S.push(i + 1); S.push(i - w, i + w); }
    const [m, z] = blank(w, hh), v = z.createImageData(w, hh); for (let i = 0; i < on.length; i++) { const a = i % w; if (on[i] || (a && on[i - 1]) || (a < w - 1 && on[i + 1]) || on[i - w] || on[i + w]) v.data[i * 4 + 3] = 255; } z.putImageData(v, 0, 0); x.globalCompositeOperation = 'destination-in'; x.drawImage(m, 0, 0, w * n, hh * n); return e;
  };
  /* 立繪放大到頭部剛好在拱窗中間 */
  const memo = {}, stand = cls => memo[cls] || (memo[cls] = (() => { const f = Art.figures[cls], c = f.crop || [f.w * .3, 0, f.w * .4, f.w * .4], k = 128 / c[2], [e, x] = blank(CW, CH); x.imageSmoothingQuality = 'high'; x.drawImage(Art.still(cls, { scale: k }), PX + CX - (c[0] + c[2] / 2) * k, PY + 150 - (c[1] + c[3] / 2) * k); return trim(e, x, shapes[1], PX + CX, PY + 150); })());
  /* 選角的窗：背後是安靜的玻璃，整個人站在窗裡；指過去或選上了，就跨出窗框 */
  const H2 = 560, QX = 84, QY = 70, form = [0, 1].map(o => Art.lancetPts(W, H2, 15).map(([x, y]) => { const b = Math.min(y, H2 - 20), a = o && b < H2 - 60; return [(a ? CX + (x - CX) * 1.42 : x) + QX, (a ? b - QY : b) + QY]; })), step = form.map(L => 'polygon(' + L.map(([x, y]) => `${x / (W + QX * 2) * 100}% ${y / (H2 + QY) * 100}%`).join() + ')');
  const niche = cls => { const c = G.get('class', cls).color, q = ['#8d929e', '#a3a8b3', '#7d828f', '#b6bac3'].map(v => UI.mix(v, c, .2)), by = H2 - 62; return UI.bake('niche' + cls, W, H2, 1, g => {
    const clip = g.s('#14111c', Art.lancetPts(W, H2, 15), { cut: '0', lead: 0 }); g.on(clip, g => {
      g.s(q[0], [[0, 0, 1], [W, 0, 1], [W, by, 1], [0, by, 1]], { cut: 'a62:5+a-62:5', lead: 0, inner: 2, jit: .05, vol: .25, hexFn: (x, y, R) => R.pick(q) }).m = 2;
      for (let i = 0; i < 9; i++) g.s(i % 2 ? UI.mix(c, '#14101e', .35) : UI.mix(c, '#14101e', .62), [[W * i / 9, by, 1], [W * (i + 1) / 9, by, 1], [W * (i + 1) / 9, H2, 1], [W * i / 9, H2, 1]], { cut: 'v1', lead: 2.6, jit: .12 }).m = 4;
      for (let i = 0; i < 12; i++) g.s(i % 2 ? '#c9973f' : UI.mix(c, '#14101e', .45), [[W * i / 12, by - 7, 1], [W * (i + 1) / 12, by - 7, 1], [W * (i + 1) / 12, by + 7, 1], [W * i / 12, by + 7, 1]], { cut: '0', lead: 2.4, jit: .1 }).m = 3; });
    const n = g.ops.length; Art.border(g, W, H2, 2, 13, ['#c9973f', UI.mix(c, '#14101e', .62), UI.mix(c, '#14101e', .4), UI.mix(c, '#14101e', .62)]); for (const e of g.ops.slice(n)) e.m = 5;
  }, (e, m) => { if (m.m === 2) e.hex = UI.dull(e.hex, .8, .42); }, (e, m) => { if (m.m === 2) { e.hex = UI.mix(e.hex, c, .3); e.t = Math.min(.95, e.t + .2); } }, { edge: Art.lancetPts(W, H2, 1), glow: 0 }); };
  const body = cls => memo['b' + cls] || (memo['b' + cls] = (() => { const f = Art.figures[cls], cr = f.crop, k = Math.min(1.02, (H2 - 70) / (f.gy - (f.top || 60)) * .93), X = QX + CX - (cr[0] + cr[2] / 2) * k * .55 - f.w / 2 * k * .45, Y = QY + H2 - 34 - f.gy * k, [e, x] = blank(W + QX * 2, H2 + QY); x.imageSmoothingQuality = 'high'; x.drawImage(Art.still(cls, { scale: k }), X, Y); return trim(e, x, form[1], X + (cr[0] + cr[2] / 2) * k, Y + (cr[1] + cr[3] * .55) * k); })());
  const saint = cls => { const [a, b] = niche(cls).map(c => U.copy(c)), f = U.copy(body(cls)); a.className = 'na'; b.className = 'nb'; f.className = 'hro'; return h('div.nch', { 'aria-hidden': 'true' }, a, b, f); };
  const EV = ['#8a5a1c', '#1c6a5a', '#5a2c8c', '#8a2a40'], evWin = m => { const i = UI.deed(m); return UI.lancet(`ev${i[0]}${m.i % 4}`, { H, cy: 188, z: 3.5, band: BD, R: 104, icon: i[0], ic: i[1], c: EV[m.i % 4] }); };
  const cls = m => m.hi != null ? m.hs[m.hi].cls : m.only || null, level = (e, p) => e.style.setProperty('--lv', p >= 1 ? 1.2 : p <= 0 ? -.2 : (BD + (H - BD) * (.02 + p * .9)) / H), icons = L => L.slice(0, 2).map(x => h('span.hn', U.icon(x.i, x.c || '#ffe6b0'), x.n ? h('i', x.n.replace('-', '–')) : null));
  /* 換人就換窗裡的人，後面的光跟著改變高度 */
  const paint = m => {
    const g = m.gl, w = cls(m), x = m.c ? m.hs[m.hi] : null; g.querySelectorAll('canvas').forEach(c => c.remove()); g.classList.toggle('gw', !w); g.classList.toggle('who', !!w); if (w) { const [a, b] = pair(sill(w)), f = U.copy(stand(w)); a.className = 'ga'; b.className = 'gb'; f.className = 'hro'; f.style.setProperty('--c0', cuts[0]); f.style.setProperty('--c1', cuts[1]); g.prepend(a, b, f); } else g.prepend(...pair(evWin(m)));
    level(g, x ? x.p : 1); g.style.setProperty('--hc', w ? G.get('class', w).color : '#ffd98a'); if (m.pc) { m.pc.className = 'pc ' + UI.tone(x.p); m.pc.replaceChildren(String(Math.round(x.p * 100)), h('small', '%')); } if (m.fs) m.fs.forEach((f, j) => f.classList.toggle('on', j === m.hi));
  };
  const wall = (k, m) => {
    const Q = UI.hints(m); m.gl = h('div.gl', m.c ? h('span.stt', U.icon(m.si), m.stat) : null, h('div.bnd' + (m.c ? '' : '.fre'), h('span.ok', icons(Q.ok)), m.c ? m.pc = h('b.pc') : m.cost.length ? h('span.csts', m.cost.map(c => [U.icon(c.i, c.c || '#ffd35a'), typeof c.n === 'number' ? String(c.n) : null])) : null, h('span.no', icons(Q.bad))), m.why ? h('em', m.why) : null);
    const e = m.box = h('div.wn', k.on(m, '', m.gl, h('b.t', k.o.solo ? null : h('kbd', String(m.i + 1)), m.t)), m.hs.length ? m.hr = h('div.hs', h('kbd.kbd', 'Q'), m.fs = m.hs.map(x => h('button.hfc' + (x.off || m.why ? '.off' : ''), { style: { '--hc': x.c }, 'data-m': m.i, 'aria-label': x.hr.name, onclick: () => k.pick(m, x.k) }, U.mini(x.cls), h('span', x.hr.name))), h('kbd.kbd', 'E')) : null); paint(m); return e;
  };

  /* ---------- 事件的演出：去的人走到東西旁邊動手，成敗都演在場景裡 ---------- */
  const D3 = G.Dungeon3D.prototype, CELL = 4, DO = { str: 'heavy', dex: 'stab', con: 'block', int: 'cast', wis: 'cast', cha: 'buff' }, TALK = new Set(['p_smith', 'p_gambler', 'p_keeper', 'p_merchant', 'p_ghost']), guests = o => o ? o.a.filter(a => a.guest) : [], soft = t => t * t * (3 - 2 * t);
  const wrapD = (n, f) => { const o = D3[n]; D3[n] = function (...a) { return f.call(this, o, ...a); }; };
  /* 事件的東西讓到右邊，騰出人站的位置；兩個人一起置中在走道裡，才不會插進牆 */
  const slide = (dg, o, dx, sec) => { const L = o.a.filter(x => !x.guest).map(x => [x, x.bx == null ? x.bx = x.px || 0 : x.bx, x.px || 0]); o.dx = dx; return dg.tween(sec, t => { for (const [x, b, s] of L) x.px = G.lerp(s, b + dx, t); }, soft); };
  const face = (dg, p, f) => { if (!TALK.has(p.fig) || p.flip === f) return; dg.tween(.26, t => { if (t > .5) p.flip = f; p.k[3] = Math.max(.08, Math.abs(1 - 2 * t)); }).then(() => { p.flip = f; p.k[3] = 1; }); };
  wrapD('dress', function (f, o) { const g = guests(o); if (g.length) o.a = o.a.filter(a => !a.guest); const r = f.call(this, o); if (g.length) { for (const x of o.a) { x.bx = x.px || 0; x.px = x.bx + (o.dx || 0); if (TALK.has(x.fig)) x.flip = -1; } o.a.push(...g); this.put(o); } return r; });
  const drop = (dg, o, a) => { a.guest = 0; o.a = o.a.filter(x => x !== a); dg.st.remove(a); }, away = (dg, o, a) => { const x = a.px; a.guest = 2; return dg.tween(.32, t => { a.px = x - 1.1 * t; a.dissolve = t; }, t => t * t).then(() => drop(dg, o, a)); };
  wrapD('unfocus', function (f, d) { const o = this.focused, g = guests(o); for (const a of g) away(this, o, a); if (g.length) { slide(this, o, 0, .3); const p = o.a.find(x => !x.guest); if (p) face(this, p, 1); } return f.call(this, d); });
  wrapD('refocus', function (f) { const o = this.focused, g = guests(o); if (!g.length) { const r = f.call(this); if (r && me() && K && K.p.isConnected) r.then(() => { fit(K); shot(this, .2); }); return r; } for (const x of o.a) if (!x.guest) x.px = x.bx || 0; this.put(o); const r = f.call(this); for (const x of o.a) if (!x.guest) x.px = (x.bx || 0) + (o.dx || 0); this.put(o); if (r) r.then(() => shot(this, .2)); return r; });
  /* 有人上前時，附近的怪和雜物整個讓開 */
  wrapD('tick', function (f, dt) { f.call(this, dt); const o = this.focused, k = this.gk = G.clamp((this.gk || 0) + (guests(o).length ? dt : -dt) * 4, 0, 1); if (k && o) for (const a of this.st.actors) if (!o.a.includes(a)) a.alpha *= 1 - k; });
  const open = G.scene.open; G.scene.open = async function (dv, e) { try { return await open.call(G.scene, dv, e); } finally { const dg = dv.dg; if (dg && dg.ents) for (const o of dg.ents.values()) for (const a of guests(o)) if (a.guest === 1) drop(dg, o, a); } };
  const set = () => { const dv = A.dv, dg = dv && !dv.dead && dv.dg, o = dg && dg.focused; return o && o.a.length ? { dv, dg, o, st: dg.st, p: o.a[0], a: o.a.find(x => x.guest === 1) } : null; };
  /* 橫的畫面：場景裡的東西和旁邊的窗（或結果）靠成一組，整組放在畫面正中，眼睛不用左右跑。東西越寬，鏡頭就退遠一點；最多退到剛才站的位置，再不夠就把視野放寬。
     mode：ask 選項攤開、go 只留下選中的那扇窗、told 右邊是結果。直的畫面維持上下排，只有人上前時才重新取景 */
  const EDGE = .03, GAP = .03; let K = null;
  const shot = (dg, sec, mode, keep) => {
    const o = dg.focused, wide = !U.narrow(), a = guests(o)[0], own = o ? o.a.filter(x => !x.guest) : []; dg.mode = mode = mode || dg.mode || 'ask'; if (!o || !o.a.length || (!wide && !a)) return;
    const p = o.a[0], c = dg.cam, q = dg.st.cam.p, told = mode === 'told', W = innerWidth, at = x => (x.bx == null ? x.px || 0 : x.bx + (o.dx || 0)), cx = p.x - (p.px || 0) * dg.st.right[0], cz = p.z - (p.px || 0) * dg.st.right[2], L = Math.hypot(cx - q[0], cz - q[2]) - c.back, T = Math.tan(dg.st.cam.fov / c.zoom / 2) * W / innerHeight, far = Math.max(L, Math.hypot(cx - dg.run.pos.x * CELL, cz - dg.run.pos.y * CELL) + 1.6);
    const lo = a ? a.rest - (a.flat ? a.height * .86 : a.width * .57) : Math.min(...own.map(x => at(x) - x.width * .5)), hi = own.length ? Math.max(...own.map(x => at(x) + x.width * .52)) : a.width * .5, P = K && K.p.isConnected ? K.p : null, side = !wide ? 0 : !P ? .36 : (mode === 'go' && K.m ? K.m.gl.offsetWidth : P.offsetWidth) / W, stay = keep && wide && P && P.pl ? P.pl / W - GAP : 0, room = stay ? stay - EDGE : wide ? 1 - EDGE * 2 - GAP - side : .94;
    const D = (hi - lo) / (room * 2 * T), R = G.clamp(D, L, far), z = G.clamp(D / R, 1, 1.16), w = (hi - lo) / (2 * R * T * z), x0 = stay ? stay - w : wide ? Math.max(EDGE, (1 - w - GAP - side) / 2) : .5 - w / 2, sx = (lo + hi) / 2 / (R * T * z) + 1 - 2 * x0 - w, sy = wide ? -.04 : told ? -.3 : -.5, s = [c.sx, c.back, c.sy, c.zoom];
    if (wide && P && !stay) { P.style.setProperty('--pl', (P.pl = Math.round(Math.min(1 - EDGE - side, x0 + w + GAP) * W)) + 'px'); P.style.setProperty('--pr', 'auto'); }
    return dg.tween(sec || .5, t => { c.sx = G.lerp(s[0], sx, t); c.back = G.lerp(s[1], R - L, t); c.sy = G.lerp(s[2], sy, t); c.zoom = G.lerp(s[3], z, t); }, soft);
  };
  /* 窗放得下就放大；字多的事件才把窗縮小一點，縮到底還放不下，文字才需要捲動 */
  const fit = k => {
    const p = k.p, t = p.querySelector('.etx'); p.style.removeProperty('--eh'); p.style.removeProperty('--wk'); if (U.narrow() || k.o.solo || !t) return; const over = () => p.lastElementChild.getBoundingClientRect().bottom - p.firstElementChild.getBoundingClientRect().top - p.clientHeight;
    for (let z = .94; over() > 2 && z > .7; z -= .06) p.style.setProperty('--wk', z); const o = over(); if (o > 2) p.style.setProperty('--eh', Math.max(3 * UI.rem(), t.offsetHeight - o) + 'px');
  };
  /* 被震退的人走回原位，鏡頭也回到有選項時的取景 */
  const home = (s, mode) => { const a = s.a, x = a.px; a.rest = a.home; a.flat = 0; if (a.anim && a.anim.hold) a.anim = null; shot(s.dg, .4, mode); s.dg.tween(.3, t => { a.px = G.lerp(x, a.home, t); }); };
  const come = async (w, mode) => {
    const s = set(); if (!s || !Art.figures[w]) return null; const { dg, o, st, p } = s; if (s.a) { if (s.a.fig === w) { home(s, mode); return s.a; } away(dg, o, s.a); }
    const a = new G.Actor(w, { bill: true, scale: .94, S: G.gfx.quality < .7 ? .6 : 1, flip: 1, dissolve: 1 }), sum = p.width + a.width, gap = G.clamp(3.9 - sum / 2, sum * (U.narrow() ? .27 : .3), sum * .42), all = gap + sum / 2; a.guest = 1; a.home = a.rest = (a.width - all) / 2; a.px = a.home - 1.9; a.pz = .16; o.a.push(a); st.actors.push(a); slide(dg, o, (all - p.width) / 2, .5); face(dg, p, -1); dg.put(o); shot(dg, .5, mode);
    await dg.tween(.55, t => { a.px = a.home - 1.9 * (1 - t); a.py = Math.abs(Math.sin(t * TAU)) * .09; a.dissolve = Math.max(0, 1 - t * 2.4); }, t => 1 - (1 - t) * (1 - t)); a.py = 0; return a;
  };
  const mid = (x, k) => [x.x, x.y + x.height * k, x.z];
  const tries = (a, stat) => { const s = set(); if (!s || !a || a.guest !== 1) return; const q = G.Anim.play(a, DO[stat] || 'buff', { slow: 1.15 }); s.dg.tween(q.hit, () => 0).then(() => { if (a.guest !== 1) return; const c = G.get('class', a.fig).color, p = s.o.a[0]; p.flash = .5; s.st.fx.burst(mid(p, .5), [c, '#fff6dc'], { n: 9, sp: 2 }); s.st.fx.ring(mid(p, .5), c, { s1: 1.5, life: .3 }); }); };
  const won = big => { const s = set(); if (!s) return; const { dg, st, p, a } = s, k = big ? 1.6 : 1; if (a) G.Anim.play(a, 'win', { slow: 1.2 }); if (p.guest) return; G.Anim.play(p, 'buff'); p.boost = 1; p.boostD = .7; dg.tween(.55, t => { p.py = Math.sin(t * Math.PI) * .24 * k; }).then(() => { p.py = 0; }); st.fx.ring(mid(p, .5), '#ffe9a0', { s1: 3.4 * k }); st.fx.flash(mid(p, .55), '#ffe0a0', 1.7 * k, .3); st.fx.burst(mid(p, .6), ['#ffe9a0', '#ffd35a', '#fff6dc', '#8fe0c0'], { n: Math.round(24 * k), sp: 3 * k, up: 1.3 }); if (big) st.fx.pillar([p.x, 0, p.z], '#ffe9a0'); };
  /* 開打：牠們先吼，人舉起武器 */
  const roar = () => { const s = set(); if (!s) return; const { dg, st, o, p, a } = s; o.a.forEach((x, i) => { if (!x.guest && x.T.a.fig.id !== 'p_shard') dg.tween(.08 + i * .1, () => 0).then(() => G.Anim.play(x, 'cast')); }); dg.tween(.4, () => 0).then(() => { st.addShake(.6); st.fx.ring(mid(p, .5), '#ff6a5a', { s1: 4 }); st.fx.flash(mid(p, .5), '#ff4a3a', 1.6, .3); if (a) G.Anim.play(a, 'block', { slow: 1.6 }); }); };
  const lost = big => {
    const s = set(); if (!s) return; const { dg, st, p, a } = s; const q = p.guest ? { hit: .1 } : G.Anim.play(p, 'attack'); dg.tween(q.hit, () => 0).then(() => { st.addShake(big ? .9 : .55); st.fx.burst(mid(p, .5), ['#ff6a5a', '#8a2a4a', '#4a2a5a'], { n: big ? 30 : 18, sp: 3.2 }); U.sfx('glass_crack', { vol: .6 }); if (!a || a.guest !== 1) return; G.Anim.play(a, big ? 'down' : 'hurt'); a.flash = .6; const x = a.px; /* 大失敗會往後躺平，腳要留在原地 */ a.rest = big ? a.home + .35 : Math.max(a.home - .4, Math.min(a.home, a.width * .36 - 2)); a.flat = big; /* 骰子還停在窗上，窗不能動 */ shot(dg, .4, '', 1); dg.tween(.34, t => { a.px = G.lerp(x, a.rest, t); a.py = Math.sin(t * Math.PI) * .2; }, t => 1 - (1 - t) * (1 - t)).then(() => { a.py = 0; }); }); };
  /* 拿到的東西從事件裡飛出來，賠掉的打在人身上 */
  const spoils = (E, a) => { const s = set(); if (!s || A.quiet()) return; const { st, p, dv } = s; E.log.slice(0, 6).forEach((l, i) => setTimeout(() => { if (dv.dead || !dv.el.isConnected) return; const P = st.project(mid(p, .6)), Q = a && a.guest === 1 ? st.project(mid(a, .6)) : [P[0], P[1] - 120], e = h('i.lut' + (l.good ? '' : '.bad'), U.icon(l.icon, l.good ? '#ffe08a' : '#ff8a78')); if (P[2] <= 0) return; dv.el.append(e); const m = [(P[0] + Q[0]) / 2 + (i % 2 ? 40 : -20), Math.max(3.4 * UI.rem(), Math.min(P[1], Q[1]) - innerHeight * .2)], at = (q, z) => `translate(${q[0]}px,${q[1]}px) translate(-50%,-50%) scale(${z})`; e.animate([{ transform: at(P, .3), opacity: 0 }, { transform: at(m, 1.35), opacity: 1, offset: .38, easing: 'cubic-bezier(.3,0,.7,1)' }, { transform: at(m, 1.35), opacity: 1, offset: .55 }, { transform: at(Q, .5), opacity: .2 }], { duration: 1250, easing: 'cubic-bezier(.2,.8,.4,1)' }).onfinish = () => { e.remove(); if (!dv.dead && a && a.guest === 1) { a.flash = .35; st.fx.burst(mid(a, .6), l.good ? '#ffe9a0' : '#ff6a5a', { n: 8, sp: 1.8 }); } }; }, 200 + i * 230)); };

  UI.add('glass', '彩窗', {
    prop: { sx: .5, k: 1.14 },
    /* ---------- 事件 ---------- */
    ask(k) {
      make(); UI.keyHello(); const q = k.exit; if (q) q.append(h('kbd.kbd', 'Esc')); const wins = h('div.wins.n' + k.M.length, k.M.map(m => wall(k, m))); U.put(U.clear(k.p), [h('header', h('h2', k.sc.name)), k.story, wins, k.foot = h('div.fot', k.ds = h('div.dsc'), q)]); if (k.o.solo) return; K = k; k.m = null; fit(k); const s = set(); if (s) s.a ? home(s, 'ask') : shot(s.dg, .4, 'ask');
    },
    focus(k, m) { for (const x of k.M) x.box.classList.toggle('foc', x === m); U.put(U.clear(k.ds), m.d ? h('span', { html: U.rich(m.d) }) : null); }, hero(k, m) { paint(m); }, nudge(k, m) { U.shake(m.hr); },
    /* 骰子從窗頂沉下去，碰得到光就成功；同時窗裡的人已經走進場景動手 */
    async throw(k, m, r) {
      const d = UI.die(), g = m.gl, b = g.getBoundingClientRect(), s = Math.min(b.width * .56, 6 * UI.rem()), y0 = b.top - s * .5, y1 = Math.min(b.bottom - b.height * ((BD + (H - BD) * (.02 + (20.5 - r.die) / 20 * .9)) / H), b.bottom - b.height * BD / H - s * .42), T = 1500 + r.die * 20; k.p.classList.add('dim', 'glide'); k.ds.textContent = ''; k.foot = m.box; m.box.classList.add('go'); d.glow = 0;
      const at = now() + (k.o.solo ? 0 : 520); let x = b.left + b.width / 2; k.m = m; if (!k.o.solo) { come(m.hs[m.hi].cls, 'go').then(a => tries(a, m.c.s)); /* 其他窗退下，選中的那扇滑到人的旁邊：骰子和演出在同一個地方看 */ if (!U.narrow() && k.p.pl != null) { m.box.style.translate = m.box.parentNode.offsetLeft - m.box.offsetLeft + 'px 0'; x = k.p.pl + b.width / 2; } } d.at(x, y0, s * .2, true); await U.wait(k.o.solo ? 60 : 520); const rolling = d.roll(r.die, { dur: T / 1000, turns: 3.4, fx: 0, fy: 0 }); await new Promise(res => { const off = A.tick(() => { if (!k.p.isConnected) { off(); return res(); } const t = Math.min(1, Math.max(0, now() - at) / T), e = 1 - Math.pow(1 - t, 2.6); d.at(x, G.lerp(y0, y1, e), s * Math.min(1, .4 + t * 3), true); G.Dice.touch(); if (t >= 1) { off(); res(); } }); }); await rolling;
    },
    async land(k, m, r) { const d = UI.die(); d.glow = r.ok ? 1.2 : 0; if (!k.o.solo) (r.ok ? won : lost)(r.crit || r.fumble); await U.wait(140); if (r.ok) { m.box.classList.add('win'); level(m.gl, 1); } else { const c = m.gl.querySelector('.gb'); m.box.classList.add('lose'); if (c) U.burst(c, { n: 11, y: 40, power: .7, t: 1000 }); U.sfx('glass_crack'); } await U.wait(k.o.solo ? 500 : 820); },
    reset(k, m) { m.box.classList.remove('lose'); paint(m); const s = set(); if (s && s.a) home(s, 'go'); },
    /* 結果：字放在旁邊的一欄，事件本身留在畫面裡繼續演 */
    tell(k) {
      G.Dice.drop('check'); K = k; U.put(k.p, [h('div.res' + (k.ok === false ? '.no' : k.ok ? '.ok' : ''), h('h2', k.title), h('div.etx.scroll', k.text), k.logs, k.foot)]); const L = UI.last, s = set(); UI.last = null; if (s) shot(s.dg, .6, 'told'); if (!s || !L) return; const P = s.dv.run.party, w = cls(L) || (P.find(x => x.hp > 0) || P[0]).cls; if (k.roll) { spoils(k.E, s.a); return; }
      come(w, 'told').then(a => { if (!a || !k.p.isConnected) return; const bad = k.E.sprung || k.E.log.some(l => !l.good && l.icon !== 'coin') && !k.E.log.some(l => l.good), q = G.Anim.play(a, 'buff'); set() && s.dg.tween(q.hit, () => 0).then(() => { if (k.E.after.some(x => x.t === 'fight')) return roar(); (bad ? lost : won)(0); spoils(k.E, a); }); });
    },
    /* ---------- 標題：版面照原本，四個大字自己就是那把尺。骰子滾到哪，玻璃亮到哪，底下的英雄跟著浮上來 ---------- */
    title(r) {
      make(); const el = r.el, S = r.scene, T = el.querySelector('.tlogo'), box = h('div.lgw'), port = () => innerWidth / innerHeight < .95, quiet = A.quiet(); T.prepend(box); let lit;
      const skin = () => { const g = T.querySelector('canvas:not(.lt)'); if (lit) lit.remove(); lit = U.copy(g); lit.className = 'logo lt'; lit.setAttribute('aria-hidden', 'true'); box.append(g, lit); }; skin(); const ft = r.font; r.font = () => { ft.call(r); skin(); };
      let x = quiet ? 1 : 0, n = quiet ? 20 : 1, amp = 0, wx = 0, ox = 0, px = null, seen = 0, busy = 0, from = 0, t1 = 0, T1 = 1, last = now(), start = last + 700; const die = () => G.Dice.get('title', { type: 'gilded', face: n }); setTimeout(() => { if (box.isConnected) UI.warm(); }, 3200);
      const mv = e => { if (busy || (e.pointerType !== 'mouse' && !hold)) return; px = e.clientX; seen = now(); }; let hold = 0;
      const off = A.tick(() => {
        if (!box.isConnected) return G.Dice.drop('title'); const t = now(), dt = Math.min(.05, (t - last) / 1000), b = box.getBoundingClientRect(), s = G.clamp(b.width * (port() ? .135 : .1), 34, 92), on = px != null && (hold || t - seen < 6000); last = t;
        if (busy) x = G.lerp(from, 1, G.smooth(Math.min(1, (t - t1) / T1))); else if (t > start) { const d = (on ? G.clamp((px - b.left - s / 2) / (b.width - s), 0, 1) : 1) - x, v = Math.min(on ? 2.6 : .85, Math.abs(d) * 7 + .04) * dt; x += G.clamp(d, -v, v); }
        const k = 1 + Math.round(x * 19), D = die(); if (k !== n) { n = k; if (!busy) D.set(k); } box.style.setProperty('--x', (x * 1.1 - .05).toFixed(4));
        /* 骰子在字的上緣走，像提著燈照下來；下面的副標題和英雄的臉都不會被擋到 */ D.at(b.left + s / 2 + x * (b.width - s), b.top + b.height * .05 - s * .3, s); D.glow = busy ? 1.3 : .28; G.Dice.touch();
        /* 一道浪跟著手走：離得越近，浮得越高 */
        const run = busy || (!on && x < .985 && t > start), win = busy > 1; amp += ((on || run ? 1 : 0) - amp) * Math.min(1, dt * 5); wx = on && !busy ? wx + (px - wx) * Math.min(1, dt * 12) : run ? innerWidth * (port() ? x : -.02 + x * 1.04) : wx;
        for (const a of S.who || []) { const B = a.b0 || (a.b0 = [a.x, a.z]), p = S.st.project([B[0], 1, B[1]]), g = Math.max(20, S.st.project([B[0] + 1.15, 1, B[1]])[0] - p[0]), d = (p[0] - wx) / g, w = quiet ? 0 : win ? 1 : amp * Math.exp(-d * d), far = !port() && Math.abs(B[0] - 4) > 4.5; a.wv = (a.wv || 0) + (w - (a.wv || 0)) * Math.min(1, dt * 9); a.lift = .1 * a.wv; a.z = B[1] + .95 * a.wv; if (far) a.x = B[0] + Math.sign(B[0] - 4) * 1.2 * a.wv; a.back = 1 + .08 * a.wv; }
        /* 視線跟著手偏一點，前後景錯開，像在看一座立體的模型 */
        if (!quiet && !port()) { ox += ((on && !busy ? px / innerWidth - .5 : 0) - ox) * Math.min(1, dt * 3); const v = A.view.title(false); S.view.x = v.x + ox * 1.1; S.view.yaw = v.yaw + ox * .1; }
      });
      const fire = async e => {
        if (busy === 3) return; e.stopImmediatePropagation(); if (e.type === 'keydown') e.preventDefault(); if (busy || A.going) return; hold = 0; busy = 1; try { G.audio.init(); } catch (q) { /* 沒有聲音也能玩 */ }
        from = x; t1 = now(); T1 = quiet ? 60 : 420 + (1 - x) * 620; n = 20; U.sfx('die_roll'); await die().roll(20, { dur: T1 / 1000 + .1, turns: 1.4 + (1 - x) * 1.4, fx: 0, fy: -52 }); if (!box.isConnected) return; busy = 2; U.sfx('nat20'); box.classList.add('win'); for (const a of S.who || []) G.Anim.play(a, 'win'); S.st.addShake(.25); await U.wait(quiet ? 60 : 520); busy = 3; G.Dice.drop('title'); lit.remove(); el.dispatchEvent(new Event('pointerdown'));
      };
      /* 觸控：按住可以拖著骰子玩，放開才開始 */
      const down = e => { if (busy === 3) return; if (e.pointerType === 'mouse' || !e.pointerType) return fire(e); e.stopImmediatePropagation(); if (busy || A.going) return; hold = 1; px = e.clientX; seen = now(); }, up = e => { if (hold && !busy) fire(e); }; el.addEventListener('pointerdown', down, true); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', () => { hold = 0; px = null; }); el.addEventListener('pointermove', mv); el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') px = null; });
      const kd = e => { if (!e.ctrlKey && !e.altKey && !e.metaKey && e.key.length <= 5) fire(e); }; addEventListener('keydown', kd, true); return () => { off(); removeEventListener('keydown', kd, true); G.Dice.drop('title'); };
    },

    /* ---------- 選角 ---------- */
    select(r) { make(); r.el.style.setProperty('--d0', step[0]); r.el.style.setProperty('--d1', step[1]); r.el.querySelectorAll('.sw').forEach(b => { const c = G.all('class').find(d => b.getAttribute('aria-label').startsWith(d.hero + '，')); if (c) b.querySelector('.saint').replaceWith(saint(c.id)); }); },
    /* ---------- 聖堂：指到哪扇窗，鏡頭就看向哪裡 ---------- */
    hub(r) {
      const S = r.scene, W = { go: { art: UI.abyss, c: '#a8323e' }, on: { icon: 'torch', ic: '#ffb04a', c: '#8a4a1c' }, rose: { icon: 'rose', c: '#6a3a9a' }, day: { icon: 'hourglass', c: '#2a6a9a' }, book: { icon: 'book', c: '#8a5a24' } };
      const L = [...r.el.querySelectorAll('.menu .hm')]; L.forEach(b => { const t = b.textContent, n = b.vn = /玫瑰/.test(t) ? 'rose' : /每日/.test(t) ? 'day' : /書/.test(t) ? 'book' : /繼續/.test(t) ? 'on' : 'go', o = W[n]; b.style.setProperty('--wc', o.c); b.classList.add('gw'); b.prepend(...pair(UI.lancet('hub' + n, Object.assign({ H: 500, cy: 206, z: 4.1, band: 104 }, o)))); });
      let cur = ''; const see = (b, t) => { if (cur === b) return; cur = b; L.forEach(x => x.classList.toggle('foc', x === b)); S.look(b.vn); S.to(S.eye(b.vn), t); }; const first = L.find(b => b.classList.contains('pri')) || L[0]; see(first);
      /* 第一次進來：從玫瑰窗慢慢降到門前 */
      if (UI.arg && UI.arg.first && !A.quiet()) { const v = S.eye(first.vn); S.to(Object.assign({}, v, { y: v.y + 4.6, z: v.z + 1.5, pitch: v.pitch + .06 })); S.to(v, 3); }
      const rs = r.resize; r.resize = () => { rs && rs(); S.to(S.eye(cur.vn)); };
      L.forEach(b => { b.addEventListener('pointerenter', e => e.pointerType === 'mouse' && see(b, 1)); b.addEventListener('focus', () => see(b, 1)); });
      /* 觸控沒有「滑過去」：點下去先讓鏡頭走到那裡，再進去 */
      let by = ''; const menu = L[0].parentNode; menu.addEventListener('pointerdown', e => { by = e.pointerType; }, true); menu.addEventListener('click', e => { const b = e.target.closest('.hm'); if (!b || by === 'mouse' || !by || b === cur || A.quiet()) return; e.stopPropagation(); by = ''; see(b, .75); setTimeout(() => { if (b.isConnected && !A.going) b.click(); }, 640); }, true);
      /* 站在聖堂裡的人也會回應：指著誰，誰就往前站；點一下會擺個姿勢，點守窗人就聽他說話 */
      let hot = null, last = now(); const free = e => !U.modals.length && !(e.target.closest && e.target.closest('button,a,input')), who = e => free(e) ? reach(S.st, S.folk(), e.clientX, e.clientY) : null;
      const mv = e => { if (e.pointerType !== 'mouse') return; hot = who(e); document.body.style.cursor = hot ? 'pointer' : ''; }, tap = e => { const a = who(e); if (!a) return; if (a.cls === 'p_keeper') return r.el.querySelector('.bubble').click(); U.sfx('die_pick', { vol: .5 }); G.Anim.play(a, ['win', 'buff', 'attack'][Math.floor(Math.random() * 3)]); };
      addEventListener('pointermove', mv); addEventListener('pointerdown', tap); const off = A.tick(() => { const t = now(), k = Math.min(1, (t - last) / 110); last = t; for (const a of S.folk()) { const B = a.b0 || (a.b0 = [a.x, a.z]); a.wv = (a.wv || 0) + ((a === hot ? 1 : 0) - (a.wv || 0)) * k; a.z = B[1] + .5 * a.wv; a.lift = .06 * a.wv; a.boost = .08 * a.wv; } });
      return () => { off(); removeEventListener('pointermove', mv); removeEventListener('pointerdown', tap); document.body.style.cursor = ''; };
    },


    /* ---------- 戰鬥 ---------- */
    cam: [-.09, 1.07], top: bt => U.narrow() ? bt.hudY : Math.min(bt.eTray.getBoundingClientRect().top, innerHeight - 14.4 * UI.rem()),
    dom(bt) {
      make(); UI.keyHello(); const out = [], C = bt.C, tray = bt.eTray.closest('.tray'), rt = bt.bEnd.parentNode;
      for (const hr of C.heroes) { const t = bt['tab_' + hr.uid], v = t.vx = { f: h('div.bst', U.fig(hr.cls, 900)), a: h('div.hal'), q: h('div.oap'), n: h('div.onm') }; for (const [k, x] of Object.entries(head(hr.cls))) t.style.setProperty(k, x); t.append(v.f, v.a, v.q, v.n); out.push(...Object.values(v)); }
      /* 道具攤在骰子左邊，重擲和建議在右邊 */
      bt.eIt = h('div.its'); bt.itSig = ''; const tl = h('div.tls', bt.bRe, bt.bHint); tray.prepend(bt.eIt); tray.append(tl); const deco = (b, k, o) => { const w = pair(UI.roundel(k, o)), e = h('div.rdw', ...w); b.classList.add('gw'); b.prepend(e); return e; }, x = [deco(bt.bRe, 'tool:re', { icon: 'refresh', c: '#8a6a1c' }), deco(bt.bHint, 'tool:hint', { icon: 'feather', c: '#2a5a9a' })], e = pair(UI.lancet('end', Object.assign({ icon: 'moon', c: '#2c3a7a' }, SW))); bt.bEnd.classList.add('gw'); bt.bEnd.prepend(...e);
      out.push(() => { tray.prepend(bt.bRe); rt.prepend(bt.bHint); bt.eIt.remove(); tl.remove(); for (const q of [...x, ...e]) q.remove(); for (const b of [bt.bRe, bt.bHint, bt.bEnd]) b.classList.remove('gw'); });
      /* 換人時不要卡一下：閒著的時候先把每個人的窗烤好 */
      const L = C.heroes.flatMap(hr => hr.skills.map(s => () => skWin(s.def))).concat(bt.run.items.map(i => () => itWin(G.get('item', i)))), off = A.tick(() => { const f = L.shift(); if (!f || bt.dead) off(); else f(); });
      /* 指著誰，誰就浮起來、玻璃亮一點 */
      const up = A.tick(() => { if (bt.dead) return up(); for (const [id, n] of bt.b3.units) { const w = !n.gone && !bt.busy && (bt.hv === id || (bt.foc && bt.foc.uid === id)) ? 1 : 0; n.hw = (n.hw || 0) + (w - (n.hw || 0)) * .16; n.a.lift = .09 * n.hw; n.a.boost = .16 * n.hw; } }); out.push(off, () => { up(); for (const n of bt.b3.units.values()) n.a.lift = n.a.boost = 0; }); return out;
    },
    /* 行動點是腳邊的光球；資源圍著頭排成一圈，像聖像的光環。再多也只是排密一點，不會撐大 */
    mine(t, hr, k) {
      const v = t.vx; if (!v) return; const n = Math.max(1, k ? k.nm : hr.resMax), use = k ? k.res : 0, R = hr.def.res, m = k ? k.max : Math.max(hr.acts, hr.def.acts || 2), pay = k ? k.acts : 0, st = (i, have, u) => (i < have ? '.on' : '') + (u && i < have && i >= have - u ? '.use' : '') + (i >= have && i < u ? '.lack' : ''), W = Math.min(236, 30 * (n - 1)); t.style.setProperty('--n', n); t.style.setProperty('--m', m); t.style.setProperty('--rc', R.c);
      U.put(U.clear(v.a), Array.from({ length: n }, (_, i) => h('span' + st(i, hr.res, use), { style: { '--a': (n > 1 ? i / (n - 1) - .5 : 0) * W + 'deg' } }, U.icon(R.icon, i < hr.res || i < use ? R.c : '#6a6080')))); U.put(U.clear(v.q), Array.from({ length: m }, (_, i) => h('i.pip' + st(i, hr.acts, pay)))); U.put(U.clear(v.n), [U.icon(R.icon, R.c), h('b', String(hr.res))]);
    },
    /* 三個人站在轉盤上：選中的在中間，左右各一位。換人時整盤轉一格，轉到後面的那位會暗下來、從背後繞過去 */
    heroes(bt) {
      const L = row(bt.C), n = L.length, j = Math.max(0, L.findIndex(x => x.uid === bt.sel.h)), up = {}; L.forEach((hr, i) => {
        const d = (i - j + n) % n, s = d * 2 > n ? d - n : d, t = bt['tab_' + hr.uid], was = t._s; t._s = s; up[s] = !hr.down; t.style.setProperty('--s', s); if (s) this.mine(t, hr, null);
        if (was * s === -1 && !A.quiet()) t.animate([{}, { filter: 'brightness(.22)', scale: .78, offset: .5 }, {}], { duration: 340, easing: 'ease-in-out' });
      }); for (const [c, s] of [['kq', -1], ['ke', 1]]) bt.eTabs.querySelector('.' + c).classList.toggle('off', !up[s]);
    },
    actor(bt, k) { this.mine(bt['tab_' + k.hr.uid], k.hr, k); },
    /* 招式：每一招是一扇窗，圖樣鑲在玻璃裡 */
    skills(bt) {
      const hr = bt.C.get(bt.sel.h); if (!hr) return; [...bt.eSk.children].forEach((e, i) => { const s = hr.skills[i]; if (!s) return; e.classList.add('gw'); e.prepend(...pair(skWin(s.def))); const q = e.querySelector('.sn small'); if (q && /^(冷卻|剩)/.test(q.textContent.trim())) q.classList.add('cdn'); e.querySelector('.sn b').prepend(h('kbd', String(i + 1))); });
    },
    ctl(bt) {
      const E = bt.eIt; if (!E) return; const run = bt.run, L = run.items, g = [L.map(i => i + (bt.C.itemWhy(i) ? '!' : '')).join(), bt.sel.item, run.itemMax].join('|'); if (g === bt.itSig) return; bt.itSig = g;
      U.put(U.clear(E), Array.from({ length: Math.max(run.itemMax, L.length) }, (_, i) => { const id = L[i]; if (!id) return h('i.itm.nul'); const d = G.get('item', id), why = bt.C.itemWhy(id); return h('button.itm.gw' + (why ? '.no' : '') + (bt.sel.item === i ? '.on' : ''), { 'aria-label': d.name, onclick: () => bt.tapItem(i), tip: () => `<div class="tt"><h4 style="color:${d.c}">${d.name}</h4><p>${U.rich(d.desc)}</p>${why ? `<p style="color:#ff9a80">${why}</p>` : ''}</div>` }, ...pair(itWin(d)), ZX[i] ? h('kbd', ZX[i].toUpperCase()) : null); }));
    },
    preview(bt) { const d = !bt.busy && loose(bt); if (!d) return; for (const u of d.target === 'foes' ? bt.C.live() : d.target === 'allies' ? bt.C.up() : []) { const x = bt.u.get(u.uid); if (x) x.body.classList.add('tgt'); bt.b3.mark(u.uid, d.target === 'foes' ? '#ff6a5a' : '#8fe0a0', { a: .7 }); } }
  });
})();
