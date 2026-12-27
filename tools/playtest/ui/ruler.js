/* 一把尺：所有判定都在同一條 1～20 的尺上。人站在幾，就是幾點以上會成功；骰子停在哪一格，結果就是哪一格 */
(() => {
  const U = G.ui, h = U.h, UI = UIV, A = G.app, Art = G.art;
  const gem = on => Art.pane('apblock:' + on, 120, 120, 1, {}, g => { const c = on ? ['#ffe28a', '#ff9d1c', '#d86a0c', '#ffb938', '#ffd34f'] : ['#2f2742', '#251e35', '#1a1526', '#2a2239', '#1f192d'], o = [[8, 8, 1], [112, 8, 1], [112, 112, 1], [8, 112, 1]], q = [[36, 36, 1], [84, 36, 1], [84, 84, 1], [36, 84, 1]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; g.s(c[i], [o[i], o[j], q[j], q[i]], { cut: '0', lead: 7, inner: 2, glow: on ? .35 : 0, jit: .06 }); } g.s(c[4], q, { cut: '0', lead: 6, glow: on ? .6 : 0, jit: .05 }); });
  let made = 0; const make = () => { if (made) return; made = 1; UI.glass(); for (const k of [0, 1]) UI.css('bk' + k, gem(k)); };
  const N20 = Array.from({ length: 20 }, (_, i) => i + 1);
  const tone = UI.tone, cells = (f, cls) => h('div.rl' + (cls || ''), N20.map(n => h('i' + f(n), { style: { '--i': n } }, h('s', String(n)))));
  /* 三個人都站在尺上：最左邊的最有把握。同一格的往旁邊錯開 */
  const paint = (k, m) => {
    const x = m.hs[m.hi]; m.row.classList.remove('hi', 'mi', 'lo'); m.row.classList.add(tone(x.p)); m.strip.querySelectorAll('i').forEach((e, i) => e.classList.toggle('y', i + 1 >= x.need)); m.pc.textContent = Math.round(x.p * 100); const L = m.hs.map((q, i) => ({ i, x: (q.need - .5) * 5, w: i === m.hi ? 4.4 : 3.1 })).sort((a, b) => a.x - b.x || (b.i === m.hi) - (a.i === m.hi)), W = (m.strip.offsetWidth || 1) / UI.rem() / 100;
    for (let t = 0; t < 8; t++) for (let j = 1; j < L.length; j++) { const need = (L[j].w + L[j - 1].w) / 2 / W, d = L[j].x - L[j - 1].x; if (d < need) { const a = L[j - 1].i === m.hi ? 0 : L[j].i === m.hi ? 1 : .5; L[j - 1].x -= (need - d) * a; L[j].x += (need - d) * (1 - a); } } for (const q of L) { const b = m.fs[q.i]; b.style.left = q.x + '%'; b.classList.toggle('on', q.i === m.hi); }
  };
  const spot = (box, n) => { const r = box.querySelectorAll('i')[G.clamp(n, 1, 20) - 1].getBoundingClientRect(); return [r.left + r.width / 2, r.top, r.width]; };
  UI.add('ruler', '一把尺', {
    cam: [-.06, 1], top: bt => { const y = bt.eTray.getBoundingClientRect().top; return U.narrow() ? bt.hudY : Math.min(y, innerHeight - 18.3 * UI.rem()); }, get prop() { return { top: 1, k: UI.flat() ? 1.25 : .8 }; },
    ask(k) {
      make(); const rows = h('div.rws', k.M.map(m => {
        const H = UI.hints(m); m.row = h('div.urw' + (m.c ? '' : '.free')); const tail = m.c ? h('b.pc', m.pc = h('span'), h('small', '%')) : null; m.strip = m.c ? cells(() => '') : h('div.rl.full', h('span', H.ok.length || H.bad.length ? [UI.hint(H.ok), UI.hint(H.bad, '.bad')] : UI.hint([{ i: m.who ? 'party' : UI.tagIcon(m), c: '#fff6dc' }])));
        m.row.append(k.on(m, '', h('span.uro', m.c ? h('span.stt', U.icon(m.si), m.stat) : null, h('b.t', m.t), m.cost.length ? h('span.csts', m.cost.map(c => [U.icon(c.i, c.c || '#ffd35a'), typeof c.n === 'number' ? String(c.n) : null])) : null), m.dk = h('span.dk'), h('div.urb', m.strip, m.c && H.bad.length ? h('span.fail', UI.hint(H.bad, '.bad')) : null, m.why ? h('em', m.why) : null), tail));
        if (m.hs.length) m.row.append(m.hds = h('div.hds' + (m.who ? '.wh' : ''), m.fs = m.hs.map(x => h('button.hfc' + (x.off || m.why ? '.off' : ''), { style: { '--hc': x.c }, 'data-m': m.i, 'aria-label': x.hr.name, onclick: () => k.pick(m, x.k), onpointerenter: e => e.pointerType === 'mouse' && k.focus(m) }, U.mini(x.cls))))); return m.row;
      }));
      k.ds = h('span.uds'); U.put(U.clear(k.p), [h('div.hd', h('header', h('h2', k.sc.name)), k.story, k.foot = h('div.fot', k.exit)), rows]); k.all = () => k.M.forEach(m => m.c && paint(k, m)); k.all(); requestAnimationFrame(k.all);
    },
    /* 選到的那一列，骰子先站到起點等著：再點一下就滾出去 */
    ready(k, m, now) { const d = UI.die(), rem = UI.rem(); if (!m || !m.c) { G.Dice.drop('check'); return; } const r = m.dk.getBoundingClientRect(), s = Math.min(r.width * 1.15, 5 * rem); d.at(r.left + r.width / 2, r.top + r.height / 2, s, now); d.glow = .35; },
    tick(k) { const z = innerWidth * 1e4 + innerHeight; if (k.z !== z) { k.z = z; k.all && k.all(); } if (k.f && !k.busy && !k.over) this.ready(k, k.f, !G.Dice.has('check')); },
    focus(k, m) { for (const x of k.M) x.row.classList.toggle('foc', x === m); k.ds.innerHTML = m.d ? U.rich(m.d) : ''; m.row.querySelector('.uro').append(k.ds); },
    hero(k, m) { if (m.c) paint(k, m); }, nudge(k, m) { U.shake(m.hds); },
    /* 骰子沿著尺往右滾，越過站在門檻上的人才算成功 */
    async throw(k, m, r) {
      const d = UI.die(), rem = UI.rem(), s = Math.min(5.6 * rem, 92), [x0, y] = spot(m.strip, 1), [x1, , w] = spot(m.strip, r.die), T = 1000 + r.die * 45, I = m.strip.querySelectorAll('i'); k.p.classList.add('dim'); m.row.classList.add('go'); k.ds.textContent = ''; I.forEach(e => e.classList.remove('pass', 'end')); const xs = x0 - w * 2.5;
      d.at(xs, y - s * .4, s); d.glow = 0; await U.wait(140); const t0 = performance.now(), rolling = d.roll(r.die, { dur: T / 1000, turns: 1.2 + r.die * .14, fx: 0, fy: 0 }); let last = 0; await new Promise(res => { const off = A.tick(() => { if (!k.p.isConnected) { off(); return res(); } const t = Math.min(1, (performance.now() - t0) / T), e = 1 - Math.pow(1 - t, 2.1), x = G.lerp(xs, x1, e), hop = Math.abs(Math.sin(e * Math.PI * (2 + r.die / 5))) * (1 - e) * s * .9; d.at(x, y - s * .36 - hop, s, true); G.Dice.touch(); const n = Math.min(r.die, Math.floor((x - x0) / w + .5) + 1); while (last < n) { I[last++].classList.add('pass'); if (last % 2) U.sfx('click', { vol: .25 }); } if (t >= 1) { off(); res(); } }); }); await rolling;
    },
    async land(k, m, r) { const d = UI.die(); d.glow = r.ok ? 1.2 : 0; m.strip.querySelectorAll('i')[r.die - 1].classList.add('end'); m.row.classList.add(r.ok ? 'win' : 'lose'); await U.wait(800); },
    reset(k, m) { m.row.classList.remove('lose'); },
    tell(k) {
      make(); const m = UI.last, r = k.roll; G.Dice.drop('check'); let s = null; if (m && r) { const need = m.hs[r.hi].need; s = cells(n => (n >= need ? '.y' : '') + (n === r.die ? '.end' : ''), '.' + tone(m.hs[r.hi].p)); }
      U.put(k.p, [h('div.res' + (k.ok === false ? '.no' : k.ok ? '.ok' : ''), s, h('div.rs2', m && m.hi != null ? h('div.hfc.on', { style: { '--hc': m.hs[m.hi].c } }, U.mini(m.hs[m.hi].cls)) : null, h('h2', k.title), h('div.rt2', h('div.etx.scroll', k.text), k.logs), k.foot))]);
    },

    /* ---------- 標題：書名底下就是那把尺。骰子跟著手走，點下去滾到二十 ---------- */
    title(r) {
      make(); const el = r.el, R = cells(() => ''), I = [...R.querySelectorAll('i')], D = G.Dice.get('title', { type: 'gilded', face: 1 }); el.querySelector('.tlogo').append(R); I.forEach((e, i) => e.style.setProperty('--hu', i * 17 + 'deg')); let n = 1, tn = null, go = 0, wait = 0;
      const set = (v, roll) => { if (v === n) return; n = v; I.forEach((e, i) => e.classList.toggle('y', i < v)); if (roll) D.set(v); }; I[0].classList.add('y');
      const mv = e => { if (e.pointerType !== 'mouse') return; const a = R.getBoundingClientRect(); tn = G.clamp(Math.floor((e.clientX - a.left) / a.width * 20) + 1, 1, 20); }; el.addEventListener('pointermove', mv);
      const off = A.tick(() => { if (!R.isConnected) { G.Dice.drop('title'); return; } const a = R.getBoundingClientRect(), w = a.width / 20, s = Math.min(w * 2.5, 96), t = performance.now(); if (!go && t > wait) { wait = t + 60; const goal = tn == null ? Math.round(9.5 + 7.5 * Math.sin(t / 2600)) : tn; if (goal !== n) set(n + Math.sign(goal - n) * Math.min(3, Math.abs(goal - n)), 1); } D.at(a.left + (n - .5) * w, a.top - s * .36, s); D.glow = go ? 1.4 : .3; G.Dice.touch(); });
      const fire = async e => { if (go === 2) return; e.stopImmediatePropagation(); if (e.type === 'keydown') e.preventDefault(); if (go || A.going) return; go = 1; try { G.audio.init(); } catch (x) { /* 沒有聲音也能玩 */ } U.sfx('die_roll'); const from = n, t0 = performance.now(), T = 260 + (20 - from) * 38, done = D.roll(20, { dur: T / 1000 + .12, turns: 1 + (20 - from) * .12, fx: 0, fy: -40 }); await new Promise(res => { const o = A.tick(() => { const t = Math.min(1, (performance.now() - t0) / T); set(Math.round(G.lerp(from, 20, 1 - Math.pow(1 - t, 1.6)))); if (t >= 1) { o(); res(); } }); }); await done; U.sfx('nat20'); R.classList.add('win'); await U.wait(320); go = 2; G.Dice.drop('title'); el.dispatchEvent(new Event('pointerdown')); };
      el.addEventListener('pointerdown', fire, true); const kd = e => { if (!e.ctrlKey && !e.altKey && !e.metaKey && e.key.length <= 5) fire(e); }; addEventListener('keydown', kd, true); return () => { off(); removeEventListener('keydown', kd, true); G.Dice.drop('title'); };
    },
    /* 聖堂：三十六格的尺，亮著的是已經補好的窗。骰子停在你要去的地方 */
    hub(r) {
      make(); const M = G.Meta, el = r.el, menu = el.querySelector('.menu'), L = [...menu.querySelectorAll('.hm')], N = M.nodes(), D = G.Dice.get('hub', { type: 'gilded', face: 20 }), R = h('div.hr36', N.map(n => h('i' + (M.has(n.id) ? '.y' : ''), { style: { '--c': n.c || (n.unlock && G.get('class', n.unlock).color) || ['#e8c060', '#ffd35a', '#ff8ad0', '#8fd8ff'][n.ring] || '#e8c060' } }))); menu.append(R);
      if (!U.narrow()) r.scene.to(Object.assign({}, A.view.hub(false), { sx: 0, sy: -.1, fov: 47 })); const rs = r.resize; r.resize = () => { rs && rs(); if (!U.narrow()) r.scene.to(Object.assign({}, A.view.hub(false), { sx: 0, sy: -.1, fov: 47 })); };
      let f = L.find(b => b.classList.contains('pri')) || L[0]; L.forEach((b, i) => { const on = () => { if (f === b) return; f = b; L.forEach(x => x.classList.toggle('foc', x === b)); D.set(1 + Math.floor(Math.random() * 20)); }; b.addEventListener('pointerenter', e => e.pointerType === 'mouse' && on()); b.addEventListener('focus', on); }); f.classList.add('foc');
      const off = A.tick(() => { if (!f.isConnected || U.modals.length) { G.Dice.drop('hub'); return; } const a = f.getBoundingClientRect(), b = R.getBoundingClientRect(), s = (U.narrow() ? 3.6 : 4.6) * UI.rem(), d = G.Dice.get('hub', { type: 'gilded', face: 20 }); d.at(a.left + a.width / 2, b.top + b.height / 2, s); d.glow = .5; G.Dice.touch(); }); return () => { off(); G.Dice.drop('hub'); };
    },

    /* ---------- 戰鬥：骰盤就是尺，骰子站在自己的點數上 ---------- */
    dom(bt) { make(); const r = bt.rul = h('div.rul', cells(() => ''), h('div.rzn')); bt.eTray.parentNode.insertBefore(r, bt.eTray); for (const hr of bt.C.heroes) { const t = bt['tab_' + hr.uid]; t.gs = h('div.gs'); t.append(t.gs); } return [r, ...bt.C.heroes.map(hr => bt['tab_' + hr.uid].gs)]; },
    bar(bt, hr, k) { const t = bt['tab_' + hr.uid], R = hr.def.res, n = k ? k.nm : hr.resMax, u = k ? k.res : 0; t.style.setProperty('--rc', R.c); t.style.setProperty('--rn', n); if (t.gs) U.put(U.clear(t.gs), Array.from({ length: n }, (_, i) => h('i' + (i < hr.res ? '.on' : '') + (u && i < hr.res && i >= hr.res - u ? '.use' : '') + (i >= hr.res && i < u ? '.lack' : '')))); },
    heroes(bt) { let i = 0; for (const hr of bt.C.heroes) { const on = bt.sel.h === hr.uid; bt['tab_' + hr.uid].style.setProperty('--i', on ? 0 : i++); if (!on) this.bar(bt, hr, null); } },
    actor(bt, k) { this.bar(bt, k.hr, k); const ap = bt['tab_' + k.hr.uid].querySelector('.ap'); U.clear(ap); for (let i = 0; i < k.max; i++) ap.append(h('i.pip' + (i < k.have ? '.on' : '') + (i < k.have && i >= k.have - k.acts ? '.use' : '') + (i >= k.have && i < k.acts ? '.lack' : ''))); },
    val(bt, d) { const s = bt.sel, hr = bt.C.get(s.h), sk = s.s != null && hr ? hr.skills[s.s] : null; return d.st.veil ? null : (sk && sk.def.invert ? 21 - d.face : d.face) + d.plus + (sk ? bt.C.q(hr, 'val', 0) : 0); },
    lay(bt) {
      const T = bt.eTray, W = T.clientWidth, L = [...T.children].map(b => { const d = bt.die(b.dataset.id), v = d && this.val(bt, d); return { b, v, x: v == null ? -.02 * W : (G.clamp(v, 1, 20) - .5) / 20 * W, w: b.offsetWidth }; }).sort((a, b) => a.x - b.x); if (!W) return;
      for (let t = 0; t < 20; t++) for (let i = 1; i < L.length; i++) { const need = (L[i].w + L[i - 1].w) / 2 + 1, d = L[i].x - L[i - 1].x; if (d < need) { L[i - 1].x -= (need - d) / 2; L[i].x += (need - d) / 2; } }
      /* 擠到尺外面的往回推，兩端都不超出去 */ const N = L.length - 1, gap = i => (L[i].w + L[i - 1].w) / 2 + 1; if (N >= 0) { L[N].x = Math.min(L[N].x, W - L[N].w * .45); for (let i = N; i > 0; i--) L[i - 1].x = Math.min(L[i - 1].x, L[i].x - gap(i)); L[0].x = Math.max(L[0].x, L[0].w * .45); for (let i = 1; i <= N; i++) L[i].x = Math.max(L[i].x, L[i - 1].x + gap(i)); }
      for (const q of L) q.b.style.left = q.x + 'px'; const has = new Set(L.map(q => q.v == null ? 0 : G.clamp(q.v, 1, 20))), cur = L.find(q => q.b.dataset.id === (bt.pick() ? bt.cd : bt.sel.d)); bt.rul && bt.rul.querySelectorAll('i').forEach((e, i) => { e.classList.toggle('has', has.has(i + 1)); e.classList.toggle('cur', !!cur && G.clamp(cur.v || 0, 1, 20) === i + 1); });
    },
    /* 選了招式，尺直接變色：這一格是擦傷、命中還是重擊；不用打中人的招式，只亮能用的那幾格 */
    preview(bt) {
      const r = bt.rul; if (!r) return; const s = bt.sel, hr = bt.C.get(s.h), sk = s.s != null && hr && !bt.busy ? hr.skills[s.s] : null, K = bt.K, I = r.querySelectorAll('i'), z = r.querySelector('.rzn'); U.clear(z); let f = () => ''; const put = (a, b, t, c) => { if (b >= a) z.append(h('b.' + c, { style: { left: (a - 1) * 5 + '%', width: (b - a + 1) * 5 + '%' } }, b - a > 0 ? t : '')); };
      if (K && !K.auto && sk && sk.def.die !== 0) { const need = G.clamp(K.need == null ? K.def - K.bon : K.need, 1, 21), crit = Math.max(1, K.crit == null ? 20 : K.crit), n = Math.min(need, crit), lo = K.half ? 'half' : K.D ? 'graze' : 'miss'; f = i => i >= crit ? 'crit' : i >= n ? 'hit' : lo; put(1, n - 1, U.RES[lo][0], lo); put(n, Math.min(20, crit - 1), U.RES.hit[0], 'hit'); put(crit, 20, U.RES.crit[0], 'crit'); }
      else if (sk && sk.def.die !== 0) { const q = sk.def.need || {}, inv = sk.def.invert; f = i => { const v = inv ? 21 - i : i; return (q.min && v < q.min) || (q.max && v > q.max) || (q.odd && !(v % 2)) || (q.even && v % 2) ? 'nox' : K && K.auto ? 'hit' : 'use'; }; } r.classList.toggle('lit', !!sk); I.forEach((e, i) => { const c = f(i + 1); e.className = c + (e.classList.contains('has') ? ' has' : '') + (e.classList.contains('cur') ? ' cur' : ''); });
    }
  });
})();
