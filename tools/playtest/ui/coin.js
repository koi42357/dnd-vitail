/* 棋子：英雄是拿得起來的棋子，每件事是一個輪盤。亮的弧有多長就有幾成把握，骰子繞著跑，停在亮的地方就成功 */
(() => {
  const U = G.ui, h = U.h, UI = UIV, A = G.app, Art = G.art, M = G.Meta, TAU = Math.PI * 2;
  /* 輪盤：二十格玻璃繞一圈，從正上方順時針是 20、19、18……亮的弧永遠從正上方開始 */
  const ring = k => Art.pane('wheel:' + k, 480, 480, 1, {}, g => { const c = UI.TONE[k], lit = k === 'd' ? 0 : .55, m = 240; for (let i = 0; i < 20; i++) g.s(c[1], Art.ringSeg(m, m, 168, 226, i / 20 * TAU - Math.PI / 2, (i + 1) / 20 * TAU - Math.PI / 2, 4), { cut: ['a20:2', 'v2', 'a-25:2', 'h2', 'a40:2'][(i * 3) % 5], lead: 6, inner: 2, jit: .2, glow: lit, hexFn: (x, y, R) => R.pick([c[0], c[1], c[1], c[2], c[3]]) }); });
  /* 棋子的金邊 */
  const rim = on => Art.pane('rim:' + on, 320, 320, 1, {}, g => { const m = 160, c = on ? ['#ffe28a', '#c8862a', '#f2b83a', '#8a5a1c'] : ['#8d83a6', '#4a4062', '#6a5c8c', '#332b48']; for (let i = 0; i < 40; i++) g.s(c[i % 2 ? 1 : 0], Art.ringSeg(m, m, 132, 156, i / 40 * TAU, (i + 1) / 40 * TAU, 2), { cut: '0', lead: 2.4, jit: .04 }); g.s(c[2], Art.ringSeg(m, m, 118, 132, 0, TAU / 2, 24), { cut: '0', lead: 3 }); g.s(c[3], Art.ringSeg(m, m, 118, 132, TAU / 2, TAU, 24), { cut: '0', lead: 3 }); });
  /* 行動點：真的是一枚硬幣 */
  const coin = on => Art.pane('apcoin:' + on, 160, 160, 1, {}, g => { const m = 80, c = on ? ['#ffd35a', '#b8741c', '#ffb938', '#fff0b0'] : ['#2f2742', '#1a1526', '#251e35', '#3a3050']; for (let i = 0; i < 24; i++) g.s(c[i % 2], Art.ringSeg(m, m, 60, 76, i / 24 * TAU, (i + 1) / 24 * TAU, 2), { cut: '0', lead: 2.6, jit: .04 }); g.circle(c[2], m, m, 58, { n: 28, cut: `r8@${m},${m}`, lead: 5, inner: 2, glow: on ? .45 : 0, jit: .1 }); g.s(c[3], [[88, 34, 1], [58, 86, 1], [78, 86, 1], [70, 126, 1], [104, 70, 1], [84, 70, 1]], { cut: '0', lead: 5, glow: on ? .8 : 0 }); });
  let made = 0; const make = () => { if (made) return; made = 1; UI.glass(); for (const k of [0, 1]) { UI.css('cn' + k, coin(k)); UI.css('rm' + k, rim(k)); } };
  const wheel = (k, cls) => { const a = U.copy(ring('d')), b = U.copy(ring(k)); a.className = 'w0'; b.className = 'w1'; const e = h('div.whl' + (cls || ''), a, b); e.lit = k; return e; };
  const turn = (e, k, p) => { if (e.lit !== k) { const b = U.copy(ring(k)); b.className = 'w1'; e.querySelector('.w1').replaceWith(b); e.lit = k; } e.style.setProperty('--p', p); };
  const token = (cls, x) => h('div.tok' + (x || ''), U.mini(cls), h('i'));
  UI.add('coin', '棋子', {
    cam: [-.1, 1], prop: { sx: .58, k: 1.05 },
    ask(k) {
      make(); k.hold = null; const P = k.run.party;
      const ops = h('div.whs.n' + k.M.length, k.M.map(m => {
        const H = UI.hints(m), gain = [UI.hint(H.ok), UI.hint(H.bad, '.bad')]; m.w = wheel(m.c ? UI.tone(m.hs[m.hi].p) : 'use'); m.cen = h('div.cen', m.c ? null : H.ok.length || H.bad.length ? gain : U.icon(m.who ? 'person' : UI.tagIcon(m), '#fff6dc')); m.w.append(m.cen);
        k.on(m, m.c ? '' : '.fre', m.w, h('span.wtx', m.c ? m.pc = h('b.pc', '') : null, h('b.t', m.t), h('span.wst', m.c ? h('span.stt', U.icon(m.si), m.stat) : null, m.cost.length ? h('span.csts', m.cost.map(c => [U.icon(c.i, c.c || '#ffd35a'), typeof c.n === 'number' ? String(c.n) : null])) : null, m.c && H.bad.length ? UI.hint(H.bad, '.bad') : null), m.why ? h('em', m.why) : null)); return m.el;
      }));
      const any = k.M.some(m => m.hs.length); k.tk = P.map((hr, i) => h('button.tkb' + (hr.hp <= 0 ? '.off' : ''), { 'data-m': 'all', style: { '--hc': G.get('class', hr.cls).color }, 'aria-label': hr.name, onclick: () => this.take(k, i), onpointerenter: e => { if (e.pointerType === 'mouse') this.peek(k, i); }, onpointerleave: e => { if (e.pointerType === 'mouse') this.peek(k, null); } }, token(hr.cls)));
      U.put(U.clear(k.p), [h('div.hd2', h('h2', k.sc.name), k.story), ops, k.foot = h('div.fot', any ? h('div.try', k.tk) : null, k.ds = h('div.wds'), k.exit)]); for (const m of k.M) this.rate(k, m);
    },
    rate(k, m) { if (m.c) { const x = m.hs[m.hi]; turn(m.w, UI.tone(x.p), x.p); m.w.className = 'whl ' + UI.tone(x.p); m.pc.replaceChildren(String(Math.round(x.p * 100)), h('small', '%')); m.pc.className = 'pc ' + UI.tone(x.p); if (m.at !== m.hi) { m.at = m.hi; m.cen.replaceChildren(token(x.cls)); m.cen.style.setProperty('--hc', x.c); } } else turn(m.w, 'use', 1); },
    /* 拿起一枚棋子：每個輪盤都改成他去的機率；再點一次放下，回到最適合的人 */
    all(k, i) { for (const m of k.M) { if (!m.c) continue; const x = i != null && m.hs[i]; m.hi = x && !x.off ? i : m.best; this.rate(k, m); } k.tk.forEach((e, j) => e.classList.toggle('lft', j === i)); },
    take(k, i) { if (k.busy || k.over) return; const f = k.f; if (f && f.who) return k.pick(f, i); if (k.run.party[i].hp <= 0) return U.sfx('error'); k.hold = k.hold === i ? null : i; U.sfx('die_pick', { vol: .7 }); this.all(k, k.hold); k.tk.forEach((e, j) => e.classList.toggle('held', j === k.hold)); },
    peek(k, i) { if (k.busy || k.over) return; if (k.f && k.f.who) return; this.all(k, i == null ? k.hold : i); },
    focus(k, m) { for (const x of k.M) x.el.classList.toggle('foc', x === m); k.ds.innerHTML = m.d ? U.rich(m.d) : ''; k.p.classList.toggle('ask1', !!m.who); }, hero(k, m) { this.rate(k, m); if (m.c) { k.hold = m.hi; k.tk.forEach((e, j) => { e.classList.toggle('held', j === m.hi); e.classList.toggle('lft', j === m.hi); }); } }, nudge(k) { U.shake(k.p.querySelector('.try')); },
    /* 骰子繞著輪盤跑 */
    async throw(k, m, r) {
      const d = UI.die(), b = m.w.getBoundingClientRect(), R = b.width / 2, cx = b.left + R, cy = b.top + R, s = Math.min(R * .62, 5.4 * UI.rem()), a1 = ((20 - r.die + .5) / 20 + 3) * TAU, T = 2100, rr = R * .82; k.p.classList.add('dim'); m.el.classList.add('go'); k.ds.textContent = ''; d.at(cx, cy - rr, s, true); d.glow = 0; const t0 = performance.now(), roll = d.roll(r.die, { dur: T / 1000, turns: 6, fx: 0, fy: 0 }); let seg = 0;
      await new Promise(res => { const off = A.tick(() => { if (!k.p.isConnected) { off(); return res(); } const t = Math.min(1, (performance.now() - t0) / T), a = a1 * (1 - Math.pow(1 - t, 2.4)), n = Math.floor(a / TAU * 20); if (n !== seg) { seg = n; if (n % 2) U.sfx('click', { vol: .2 }); } d.at(cx + Math.sin(a) * rr, cy - Math.cos(a) * rr, s, true); G.Dice.touch(); if (t >= 1) { off(); res(); } }); }); await roll;
    },
    async land(k, m, r) { const d = UI.die(); d.glow = r.ok ? 1.3 : 0; m.el.classList.add(r.ok ? 'win' : 'lose'); await U.wait(900); }, reset(k, m) { m.el.classList.remove('lose'); },
    tell(k) {
      make(); G.Dice.drop('check'); const L = UI.last, r = k.roll; let w = null; if (L) { const p = r && L.c ? L.hs[r.hi].p : 1; w = wheel(r ? UI.tone(p) : 'use', '.big'); turn(w, w.lit, p); const f = r ? L.hs[r.hi] : L.hi != null ? L.hs[L.hi] : null; w.append(h('div.cen', f ? token(f.cls) : U.icon(UI.tagIcon(L), '#fff6dc'))); if (r) { const a = (20 - r.die + .5) / 20 * TAU; w.append(h('div.dv2', { style: { left: 50 + Math.sin(a) * 41 + '%', top: 50 - Math.cos(a) * 41 + '%' } }, U.die('gilded', r.die))); } }
      U.put(k.p, [h('div.wtl' + (k.ok === false ? '.no' : k.ok ? '.ok' : ''), w, h('div.wt2', h('h2', k.title), h('div.etx.scroll', k.text), k.logs, k.foot))]);
    },

    /* ---------- 標題：四枚大棋子，點下去一枚一枚翻過來 ---------- */
    title(r) {
      make(); const el = r.el, T9 = [['#d8405a', '#ff9a4a'], ['#ff9a4a', '#f2c84a'], ['#4fb08a', '#4f9ad8'], ['#4f9ad8', '#8a5ad8']], FACE = ['fighter', 'cleric', 'rogue', 'wizard'], box = h('div.med', [...'萬獸聖窗'].map((c, i) => { const g = G.skin.glyphs(c, { size: 150, cols: T9[i], cell: 22, space: 0 }); return h('div.md', { style: { '--i': i } }, h('div.mfr', g, h('i')), h('div.mbk', U.saint(FACE[i]), h('i'))); })); el.querySelector('.tlogo').prepend(box); let go = 0;
      const fire = async e => { if (go === 2) return; e.stopImmediatePropagation(); if (e.type === 'keydown') e.preventDefault(); if (go || A.going) return; go = 1; try { G.audio.init(); } catch (x) { /* 沒有聲音也能玩 */ } box.classList.add('flip'); for (let i = 0; i < 4; i++) setTimeout(() => U.sfx('die_land'), 120 + i * 130); await U.wait(1080); go = 2; el.dispatchEvent(new Event('pointerdown')); };
      el.addEventListener('pointerdown', fire, true); const kd = e => { if (!e.ctrlKey && !e.altKey && !e.metaKey && e.key.length <= 5) fire(e); }; addEventListener('keydown', kd, true); return () => removeEventListener('keydown', kd, true);
    },
    /* 聖堂：四枚圓盤 */
    hub(r) {
      make(); const w = U.narrow(), S = r.scene, v = { sx: 0, sy: -.1, fov: 47 }; if (!w) S.to(Object.assign({}, A.view.hub(false), v)); const rs = r.resize; r.resize = () => { rs && rs(); if (!U.narrow()) S.to(Object.assign({}, A.view.hub(false), v)); };
      const TN = { pri: 'lo', rose: 'gr', day: 'use', book: 'mi' }; r.el.querySelectorAll('.menu .hm').forEach(b => { const t = b.textContent, n = b.classList.contains('pri') ? 'pri' : /玫瑰/.test(t) ? 'rose' : /每日/.test(t) ? 'day' : 'book', e = wheel(TN[n]), ic = b.querySelector('.ic'), p = n === 'rose' ? M.d.nodes.length / 36 : n === 'book' ? Object.keys(M.d.codex.monster).length / Math.max(1, G.all('monster').length) : 1; turn(e, e.lit, p); const c = h('div.cen'); if (n === 'rose') { const q = U.copy(G.roseCanvas('hub' + G.hash(M.d.nodes.slice().sort().join(',')), .5, x => M.has(x.id), false)); q.className = 'rz'; c.append(q); ic.remove(); } else c.append(ic); e.append(c); b.prepend(e); });
    },

    /* ---------- 戰鬥：選了招式，硬幣就從英雄手邊滑進招式的凹槽 ---------- */
    dom(bt) {
      make(); const out = []; for (const hr of bt.C.heroes) { const t = bt['tab_' + hr.uid], pu = h('div.pur'), bd = h('div.bds'), rm = h('i.rm'); t.append(rm, pu, bd); t.pu = pu; t.bd = bd; out.push(rm, pu, bd); } return out;
    },
    purse(bt, hr, k, look) {
      const t = bt['tab_' + hr.uid], pu = t.pu; if (!pu) return; const n = k ? k.max : Math.max(hr.acts, hr.def.acts || 2), R = hr.def.res, need = k ? k.acts : 0, use = k ? k.res : 0, m = Math.max(1, k ? k.nm : hr.resMax); while (pu.children.length > n) pu.lastChild.remove(); while (pu.children.length < n) pu.append(h('i.cn')); t.style.setProperty('--rc', R.c);
      [...pu.children].forEach((e, i) => { const on = i < hr.acts, u = on && i >= hr.acts - need; e.className = 'cn' + (on ? ' on' : '') + (u ? ' use' : '') + (!on && i < need ? ' lack' : ''); e.dataset.u = u ? i - (hr.acts - need) : ''; }); U.put(U.clear(t.bd), [U.icon(R.icon, R.c), h('b', String(hr.res)), h('span', Array.from({ length: m }, (_, i) => h('i' + (i < hr.res ? '.on' : '') + (use && i < hr.res && i >= hr.res - use ? '.use' : '') + (i >= hr.res && i < use ? '.lack' : ''))))]);
      this.slide(bt, t, look == null && bt.sel.s != null && bt.sel.h === hr.uid && !bt.busy ? bt.sel.s : null);
    },
    /* 把要付的硬幣移到招式的凹槽上；取消就滑回來 */
    slide(bt, t, i) { const sk = i != null && bt.eSk.children[i], H = sk ? [...sk.querySelectorAll('.sc .pip')] : []; for (const e of t.pu.children) { const u = e.dataset.u, to = u !== '' && u != null && H[+u]; if (!to) { e.style.translate = ''; e.style.scale = ''; e.classList.remove('fly'); continue; } e.style.transition = 'none'; const o = [e.style.translate, e.style.scale]; e.style.translate = '0 0'; e.style.scale = '1'; const a = e.getBoundingClientRect(), b = to.getBoundingClientRect(); e.style.translate = o[0]; e.style.scale = o[1]; void e.offsetWidth; e.style.transition = ''; if (!a.width) continue; e.classList.add('fly'); e.style.translate = `${b.left + b.width / 2 - a.left - a.width / 2}px ${b.top + b.height / 2 - a.top - a.height / 2}px`; e.style.scale = b.width / a.width * 1.04; } },
    heroes(bt) { let i = 0; for (const hr of bt.C.heroes) { const on = bt.sel.h === hr.uid, t = bt['tab_' + hr.uid]; t.style.setProperty('--i', on ? 0 : i++); if (!on) this.purse(bt, hr, null); } },
    skills(bt) { const hr = bt.C.get(bt.sel.h); if (hr) { const k = UI.cost(bt); if (k) this.purse(bt, hr, k); } },
    actor(bt, k, look) { this.purse(bt, k.hr, k, look); }
  });
})();
