/* 點亮：光就是資訊。事件的窗亮多高，就有幾成把握；玫瑰窗亮幾片，就有多少資源 */
(() => {
  const U = G.ui, h = U.h, Art = G.art, UI = UIV, A = G.app, TAU = Math.PI * 2, C = Art.color;
  const mix = (a, b, t) => '#' + C.hex2rgb(a).map((v, i) => Math.round(G.lerp(v, C.hex2rgb(b)[i], t) * 255).toString(16).padStart(2, '0')).join('');
  /* ---------- 玻璃素材 ---------- */
  /* 職業資源的花瓣環：on 是亮著的那一層，只露出還有的那幾片 */
  const petals = (cls, n, on) => { const c = G.get('class', cls).res.c, k = [mix(c, '#000000', .55), mix(c, '#000000', .3), c, mix(c, '#ffffff', .35)], d = ['#17131f', '#1d1828', '#282235', '#342c44'], P = on ? k : d, m = 240; return Art.pane(`rosette:${cls}:${n}:${on}`, 480, 480, 1, {}, g => {
    if (!on) { for (let i = 0; i < 48; i++) g.s(i % 4 ? i % 2 ? '#7c5a22' : '#a87c30' : '#e8c060', Art.ringSeg(m, m, 222, 238, i / 48 * TAU, (i + 1) / 48 * TAU, 2), { cut: '0', lead: 2.4, jit: .1 }); }
    for (let i = 0; i < n; i++) { const a0 = i / n * TAU - Math.PI / 2, a1 = (i + 1) / n * TAU - Math.PI / 2, a = (a0 + a1) / 2, w = Math.min(46, 165 * Math.sin(Math.PI / n) * .82); g.s(P[0], Art.ringSeg(m, m, 118, 219, a0, a1, Math.ceil(24 / n) + 2), { cut: 'x40', lead: 7, jit: .22, glow: on ? .12 : 0, hexFn: (x, y, R) => R.pick([P[0], P[1], P[0]]) }); g.s(P[2], Art.petal(m, m, a, 126, 213, w), { cut: `r7@${m + Math.cos(a) * 165},${m + Math.sin(a) * 165}`, lead: 3.4, jit: .16, glow: on ? .45 : 0 }); g.circle(P[3], m + Math.cos(a) * 168, m + Math.sin(a) * 168, Math.min(17, w * .5), { n: 10, cut: '0', lead: 3, glow: on ? .95 : 0 }); }
  }); };
  /* 不必檢定的選項：一整扇全亮的窗 */
  const PAL = [['#5c3a10', '#a8701c', '#e8a83a', '#ffe9a8', '#3a2418'], ['#0e3a3c', '#1c6a62', '#3aa890', '#d8ffe8', '#14283c'], ['#30164e', '#5a2c8c', '#9a5ad0', '#f0d8ff', '#1c1238'], ['#4a1424', '#8c2a40', '#d0586a', '#ffe0c8', '#2c1230']];
  const win = i => { const p = PAL[i % 4], W = 300, H = 560; return Art.pane('evwin:' + i % 4, W, H, 1, {}, g => { const clip = g.s(p[0], Art.lancetPts(W, H, 16), { cut: '0', lead: 0 }), cx = W / 2, cy = 250; g.on(clip, g => { g.s(p[0], [[0, 0, 1], [W, 0, 1], [W, H, 1], [0, H, 1]], { cut: `r20@${cx},${cy}+x60`, lead: 0, jit: .2, hexFn: (x, y, R) => { const d = Math.hypot(x - cx, y - cy); return d < 105 ? R.pick([p[2], p[1]]) : d < 210 ? R.pick([p[1], p[0]]) : R.pick([p[0], p[0], p[4]]); } }); for (let i = 0; i < 16; i++) g.s(i % 2 ? p[3] : p[2], Art.petal(cx, cy, i / 16 * TAU, 74, 128, 15), { lead: 2.8, jit: .14, glow: .25 }); g.circle(p[1], cx, cy, 72, { n: 24, cut: `r14@${cx},${cy}`, lead: 4, jit: .2 }); }); Art.border(g, W, H, 3, 14, [p[3], p[0], p[2], p[0]]); }); };
  const gem = on => Art.pane('apgem:' + on, 128, 128, 1, {}, g => g.s(on ? '#ffb52e' : '#241d30', [[64, 6, 1], [116, 64, 1], [64, 122, 1], [12, 64, 1]], { cut: 'r8@64,64', lead: 9, inner: 3, glow: on ? 1 : 0, vol: .9, jit: .2, hexFn: (x, y, R) => on ? R.pick(['#ffb52e', '#ffd35a', '#ff9a1e', '#fff0b0']) : R.pick(['#241d30', '#2e263c']) }));
  let made = 0; const make = () => { if (made) return; made = 1; const S = document.documentElement.style; for (const k of [0, 1]) S.setProperty('--ap' + k, `url(${gem(k).toDataURL()})`); };

  /* ---------- 事件 ---------- */
  const glass = (m, i) => { const w = m.cls || (m.hi != null ? m.hs[m.hi].cls : m.only); return w ? U.saint(w) : U.copy(win(i)); };
  const lv = p => p >= 1 ? 1 : p <= 0 ? 0 : .03 + p * .9, level = (e, p) => { const y = (1 - lv(p)) * 560, s = G.clamp((270 - y) / 268, 0, 1); e.style.setProperty('--lv', lv(p)); e.style.setProperty('--li', (18 + 268 * (1 - Math.sqrt(1 - s * s))) / 3 + '%'); };
  const paint = (k, m) => { /* 換人就換窗上的聖像，光跟著改變高度 */
    const box = m.el.querySelector('.gl'), p = m.c ? m.hs[m.hi].p : m.why ? 0 : 1; box.querySelectorAll('canvas').forEach(c => c.remove()); const a = glass(m, m.i), b = U.copy(a); a.className = 'dk'; b.className = 'lt'; box.prepend(a, b); level(m.el, p); m.el.style.setProperty('--hc', m.hi != null ? m.hs[m.hi].c : '#ffd98a'); const q = m.el.querySelector('.pc'); if (q && m.c) q.firstChild.textContent = Math.round(p * 100); if (m.fs) m.fs.forEach((f, j) => f.classList.toggle('on', j === m.hi));
  };
  const look = m => { const H = UI.hints(m), mid = m.hi == null && !m.only || !m.c && m.only; return [h('div.gl', m.c ? h('i.lvl', UI.hint(H.bad, '.bad')) : null, mid ? h('div.ctr', H.ok.length || H.bad.length ? [h('span.ok', UI.hint(H.ok)), h('span.no', UI.hint(H.bad, '.bad'))] : U.icon(m.who ? 'party' : UI.tagIcon(m), '#fff6dc')) : null, m.c ? h('span.stt', U.icon(m.si), m.stat) : null, m.c ? h('b.pc', '', h('small', '%')) : null, m.cost.length ? h('span.csts', m.cost.map(c => [U.icon(c.i, c.c || '#ffd35a'), typeof c.n === 'number' ? String(c.n) : null])) : null, m.why ? h('em', m.why) : null), h('b.t', m.t)]; };
  UI.add('light', '點亮', {
    cam: [-.085, 1], prop: { sx: .52, k: 1.12 },
    ask(k) {
      make(); const wins = h('div.wins.n' + k.M.length, k.M.map(m => { const e = h('div.wn', k.on(m, '', ...look(m)), m.hs.length ? h('div.hs', m.fs = m.hs.map(x => h('button.hfc' + (x.off || m.why ? '.off' : ''), { style: { '--hc': x.c }, 'data-m': m.i, 'aria-label': x.hr.name, onclick: () => k.pick(m, x.k) }, U.mini(x.cls)))) : null); m.box = e; return e; }));
      U.put(U.clear(k.p), [h('header', h('h2', k.sc.name)), k.story, wins, k.foot = h('div.fot', k.ds = h('div.dsc'), k.exit)]); for (const m of k.M) paint(k, m);
    },
    focus(k, m) { for (const x of k.M) x.box.classList.toggle('foc', x === m); U.put(U.clear(k.ds), m.d ? h('span', { html: U.rich(m.d) }) : null); },
    hero(k, m) { paint(k, m); }, nudge(k, m) { U.shake(m.box.querySelector('.hs')); },
    /* 骰子從窗頂沉下去：點數越大沉得越深，碰得到光就成功 */
    async throw(k, m, r) {
      const d = UI.die(), b = m.el.querySelector('.gl').getBoundingClientRect(), s = Math.min(b.width * .5, 6 * UI.rem()), x = b.left + b.width / 2, y0 = b.top - s * .7, y1 = b.top + b.height * (1 - lv((20.5 - r.die) / 20)), T = 1500 + r.die * 22, t0 = performance.now(); k.p.classList.add('dim'); k.ds.textContent = ''; m.box.classList.add('go');
      d.at(x, y0, s, true); d.glow = 0; const rolling = d.roll(r.die, { dur: T / 1000, turns: 3.4, fx: 0, fy: 0 }); await new Promise(res => { const off = A.tick(() => { if (!k.p.isConnected) { off(); return res(); } const t = Math.min(1, (performance.now() - t0) / T), e = 1 - Math.pow(1 - t, 2.6); d.at(x, G.lerp(y0, y1, e), s, true); G.Dice.touch(); if (t >= 1) { off(); res(); } }); }); await rolling;
    },
    async land(k, m, r) { const d = UI.die(), g = m.el.querySelector('.gl'); d.glow = r.ok ? 1.2 : 0; await U.wait(180); if (r.ok) { m.box.classList.add('win'); level(m.el, 1); } else { const c = g.querySelector('.lt'); if (c) { const q = U.copy(c); q.className = 'lt'; m.box.classList.add('lose'); U.burst(c, { n: 13, y: 60, power: .8, t: 1100 }); m.spare = q; } U.sfx('glass_crack'); } await U.wait(r.ok ? 750 : 620); },
    reset(k, m) { m.box.classList.remove('lose'); paint(k, m); },
    tell(k) {
      const L = UI.last, w = h('div.gl.big'); if (L) { const a = glass(L, L.i), b = U.copy(a); a.className = 'dk'; b.className = 'lt'; w.append(a, b); level(w, k.ok === false ? 0 : 1); } G.Dice.drop('check');
      U.put(k.p, [h('div.res' + (k.ok === false ? '.no' : '.ok'), L ? w : null, h('div.rs2', h('h2', k.title), h('div.etx.scroll', k.text), k.logs, k.foot))]);
    },

    /* ---------- 標題：整座教堂是暗的，光跟著手走，點下去才全亮 ---------- */
    title(r) {
      const n = h('div.night'); r.el.prepend(n); let x = innerWidth / 2, y = innerHeight * .45, tx = null, ty = null, R = 0, open = 0; /* 招牌的底光：光走開時，四個字還是讀得到 */ const sign = r.el.querySelector('.tlogo'), gh = h('div.tlogo.gh', { 'aria-hidden': 'true' }); let src; r.el.append(gh); const glow = () => { const c = sign.querySelector('canvas'); if (!c || c === src || open) return; src = c; const k = U.copy(c); k.className = 'logo'; U.put(U.clear(gh), [k, h('div.lsub', 'VITRAIL')]); };
      const lit = () => { open = 1; gh.remove(); }, mv = e => { tx = e.clientX; ty = e.clientY; }; r.el.addEventListener('pointermove', mv); r.el.addEventListener('pointerdown', e => { mv(e); lit(); }, true); const kd = lit; addEventListener('keydown', kd, true);
      const off = A.tick(() => { glow(); const t = performance.now() / 1000, W = innerWidth, H = innerHeight, q = W < H, gx = tx == null ? W * (.5 + (q ? .2 : .34) * Math.sin(t * .62)) : tx, gy = ty == null ? H * ((q ? .44 : .5) + (q ? .1 : .24) * Math.sin(t * .93 + 1)) : ty; x += (gx - x) * .07; y += (gy - y) * .07; R += ((open ? Math.hypot(W, H) * 1.6 : Math.min(W, H) * ((q ? .95 : .78) + .02 * Math.sin(t * 7) + .012 * Math.sin(t * 17))) - R) * (open ? .16 : .05); n.style.background = `radial-gradient(circle at ${x}px ${y}px,#0000 ${R * .28}px,#04030a90 ${R * .66}px,#04030aeb ${R}px)`; }); return () => { off(); removeEventListener('keydown', kd, true); };
    },
    /* 聖堂：四扇窗，現在該走的那一扇最亮；玫瑰花窗那扇就是目前補好的樣子 */
    hub(r) {
      const M = G.Meta, P = U.narrow(); if (!P) r.scene.to(Object.assign({}, A.view.hub(false), { sx: .27 })); const rs = r.resize; r.resize = () => { rs && rs(); if (!U.narrow()) r.scene.to(Object.assign({}, A.view.hub(false), { sx: .27 })); };
      r.el.querySelectorAll('.menu .hm').forEach((b, i) => { const rose = /玫瑰/.test(b.textContent), c = U.copy(win(rose ? 2 : /書/.test(b.textContent) ? 1 : /每日/.test(b.textContent) ? 0 : 3)); c.className = 'wd'; b.prepend(c); if (rose) { const q = U.copy(G.roseCanvas('hub' + G.hash(M.d.nodes.slice().sort().join(',')), .5, n => M.has(n.id), false)); q.className = 'rz'; b.querySelector('.ic').replaceWith(q); } });
    },

    /* ---------- 戰鬥：行動的英雄是一朵大玫瑰窗 ---------- */
    dom(bt) { make(); for (const hr of bt.C.heroes) { const t = bt['tab_' + hr.uid]; t.vxN = 0; } return [() => bt.el.querySelectorAll('.pt').forEach(e => e.remove())]; },
    rose(bt, hr, k) {
      const t = bt['tab_' + hr.uid], n = Math.max(1, k ? k.nm : hr.resMax); if (t.vxN !== n || !t.querySelector('.pt')) { t.vxN = n; t.querySelectorAll('.pt').forEach(e => e.remove()); const a = U.copy(petals(hr.cls, n, 0)), b = U.copy(petals(hr.cls, n, 1)), c = U.copy(petals(hr.cls, n, 1)); a.className = 'pt p0'; b.className = 'pt p1'; c.className = 'pt p2'; t.append(a, b, c); /* 只能加在後面：原程式照順序找行動點與資源的格子 */ }
      const use = k ? Math.min(k.res, k.n) : 0; t.style.setProperty('--on', (hr.res - use) / n); t.style.setProperty('--us', hr.res / n); t.classList.toggle('lk', !!(k && k.res > k.n));
    },
    heroes(bt) { let i = 0; for (const hr of bt.C.heroes) { const on = bt.sel.h === hr.uid, t = bt['tab_' + hr.uid]; t.style.setProperty('--i', on ? 0 : i++); if (!on) this.rose(bt, hr, null); } },
    actor(bt, k) { const t = bt['tab_' + k.hr.uid]; this.rose(bt, k.hr, k); const ap = t.querySelector('.ap'); U.clear(ap); for (let i = 0; i < k.max; i++) ap.append(h('i.pip' + (i < k.have ? '.on' : '') + (i < k.have && i >= k.have - k.acts ? '.use' : '') + (i >= k.have && i < k.acts ? '.lack' : ''))); }
  });
})();
