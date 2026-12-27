/* 全攤開：什麼都不必翻頁。事件是「選項 × 英雄」的一張表，戰鬥是三位英雄的招式同時擺在桌上，標題與聖堂是同一頁 */
(() => {
  const U = G.ui, h = U.h, UI = UIV, A = G.app, Art = G.art, M = G.Meta;
  const gem = on => Art.pane('apdrop:' + on, 120, 120, 1, {}, g => { const c = on ? ['#ffe28a', '#ff9d1c', '#e07a12', '#ffb938', '#ffd34f', '#ffca40'] : ['#2f2742', '#251e35', '#1a1526', '#2a2239', '#1f192d', '#2a2239'], N = 6, P = (r, i) => [60 + Math.sin(i / N * 6.2832) * r, 60 - Math.cos(i / N * 6.2832) * r, 1]; for (let i = 0; i < N; i++) g.s(c[i], [P(54, i), P(54, i + 1), P(28, i + 1), P(28, i)], { cut: '0', lead: 7, inner: 2, glow: on ? .35 : 0, jit: .06 }); g.s(c[4], Array.from({ length: N }, (_, i) => P(28, i)), { cut: '0', lead: 6, glow: on ? .6 : 0, jit: .05 }); });
  /* 每一格是一小片碎玻璃，三種切法輪流用 */
  const cell = (k, v) => Art.pane(`cell:${k}:${v}`, 300, 120, 1, {}, g => { const c = UI.TONE[k]; g.s(c[1], [[0, 0, 1], [300, 0, 1], [300, 120, 1], [0, 120, 1]], { cut: [`r9@${90 + v * 60},60+x60`, 'a24:3+a-38:3', `r7@${210 - v * 50},40+a15:3`][v], lead: 0, inner: 3.2, jit: .26, glow: .5, hexFn: (x, y, R) => R.pick([c[0], c[1], c[1], c[2], c[2], c[3]]) }); });
  let made = 0; const make = () => { if (made) return; made = 1; UI.glass(); for (const k of [0, 1]) UI.css('hx' + k, gem(k)); for (const k of ['hi', 'mi', 'lo', 'use']) for (const v of [0, 1, 2]) UI.css(`c-${k}${v}`, cell(k, v)); };
  const pct = p => [h('b.pc', String(Math.round(p * 100)), h('small', '%'))];
  /* 指著哪一格，就是「這件事、這個人」：滑鼠點一下就去做，觸控第一下先選 */
  const at = (k, m, i) => { if (k.busy || k.over || m.why || m.hs[i].off) return; if (k.f !== m) k.focus(m); if (m.hi !== i) { m.hi = i; U.sfx('hover', { vol: .4 }); } k.v.hero(k, m); }, hit = (k, m, i) => { if (k.busy || k.over) return; if (m.why || m.hs[i].off) { U.sfx('error'); return U.shake(m.row); } if (k.f === m && m.hi === i) k.go(m); else { at(k, m, i); U.sfx('die_pick', { vol: .7 }); } };
  UI.add('table', '全攤開', {
    cam: [-.125, 1], prop: { sx: .67, k: 1.02 },
    top: bt => U.narrow() ? bt.eTray.getBoundingClientRect().top - 7.4 * UI.rem() : bt.eTray.getBoundingClientRect().top - 3.4 * UI.rem(),
    ask(k) {
      make(); const P = k.run.party, heads = P.map((hr, i) => h('div.trh' + (hr.hp <= 0 ? '.off' : ''), { style: { '--hc': G.get('class', hr.cls).color } }, U.saint(hr.cls))); k.heads = heads;
      const rows = k.M.map(m => {
        const H = UI.hints(m), cost = m.cost.length ? h('span.csts', m.cost.map(c => [U.icon(c.i, c.c || '#ffd35a'), typeof c.n === 'number' ? String(c.n) : null])) : null, gain = () => [UI.hint(H.ok), UI.hint(H.bad, '.bad')];
        const top = m.c ? Math.max(...m.hs.filter(x => !x.off).map(x => x.p)) : 0; m.cel = m.hs.map((x, i) => h('button.cel.v' + i + (m.c ? '.' + UI.tone(x.p) + (x.p === top ? '.best' : '') : '.gift') + (x.off || m.why ? '.off' : ''), { style: { '--hc': x.c, '--i': i }, 'data-m': m.i, 'aria-label': `${m.t}，${x.hr.name}` + (m.c ? '，' + UI.pc(x.p) : ''), onclick: () => hit(k, m, i), onpointerenter: e => e.pointerType === 'mouse' && at(k, m, i) }, m.c ? pct(x.p) : gain()));
        m.row = h('div.trw', k.on(m, '', h('span.tnm', m.c ? h('span.stt', U.icon(m.si), m.stat) : null, h('b.t', m.t), cost, m.c && H.bad.length ? h('span.fail', UI.hint(H.bad, '.bad')) : null)), m.hs.length ? m.cel : h('button.cel.wide.v' + m.i % 3 + (m.why ? '.off' : ''), { onclick: () => k.tap(m), onpointerenter: e => e.pointerType === 'mouse' && k.focus(m) }, H.ok.length || H.bad.length ? gain() : U.icon(UI.tagIcon(m), '#fff6dc')), m.why ? h('em', m.why) : null); return m.row;
      });
      U.put(U.clear(k.p), [h('div.tri', h('div.trt', h('h2', k.sc.name), k.story), heads, rows), k.foot = h('div.fot', k.ds = h('div.tds'), k.exit)]);
    },
    focus(k, m) { for (const x of k.M) x.row.classList.toggle('foc', x === m); k.ds.innerHTML = m.d ? U.rich(m.d) : ''; if (m.c && m.hi == null) m.hi = m.best; this.hero(k, m); },
    hero(k, m) { for (const x of k.M) (x.cel || []).forEach((c, i) => c.classList.toggle('on', x === m && i === m.hi)); k.heads.forEach((e, i) => e.classList.toggle('on', m.hi === i)); }, nudge(k, m) { U.shake(m.row); },
    /* 骰子從那位英雄的窗裡掉下來，砸在選好的格子上 */
    async throw(k, m, r) {
      const d = UI.die(), c = m.cel[m.hi], a = k.heads[m.hi].getBoundingClientRect(), b = c.getBoundingClientRect(), s = Math.min(6 * UI.rem(), b.width * .7), x = b.left + b.width / 2; k.p.classList.add('dim'); m.row.classList.add('go'); k.ds.textContent = ''; k.y = b.top + b.height / 2; d.at(x, a.top + a.height * .45, s * .5, true); d.glow = 0; const T = 1150, t0 = performance.now(), y0 = a.top + a.height * .45, y1 = k.y, roll = d.roll(r.die, { dur: 1.25, turns: 3, fx: 0, fy: 0 });
      await new Promise(res => { let hit = 0; const off = A.tick(() => { if (!k.p.isConnected) { off(); return res(); } const t = Math.min(1, (performance.now() - t0) / T), q = t < .5 ? t * t * 4 : 1 - Math.abs(Math.sin((t - .5) * Math.PI * 3)) * (1 - t) * .62; if (t >= .5 && !hit) { hit = 1; U.shake(m.row); } d.at(x, G.lerp(y0, y1, q), G.lerp(s * .5, s, Math.min(1, t * 2)), true); G.Dice.touch(); if (t >= 1) { off(); res(); } }); }); await roll;
    },
    async land(k, m, r) { const d = UI.die(); d.glow = r.ok ? 1.2 : 0; m.cel[m.hi].classList.add(r.ok ? 'win' : 'lose'); await U.wait(850); }, reset(k, m) { m.cel[m.hi].classList.remove('lose'); },
    tell(k) {
      make(); G.Dice.drop('check'); const L = UI.last, w = L && L.hi, P = A.dv && A.dv.run ? A.dv.run.party : []; U.put(k.p, [h('div.tri.told' + (k.ok === false ? '.no' : k.ok ? '.ok' : ''), h('div.trt', h('h2', k.title)), P.map((hr, i) => h('div.trh' + (w === i ? '.on' : ''), { style: { '--hc': G.get('class', hr.cls).color } }, U.saint(hr.cls))), h('div.trs', h('div.etx.scroll', k.text), k.logs, k.foot))]);
    },

    /* ---------- 標題與聖堂是同一頁：每一格放的就是裡面的東西 ---------- */
    route(n) { if (n !== 'title') return null; addEventListener('pointerdown', () => { try { G.audio.init(); A.music(A.track || 'sanctum'); } catch (e) { /* 沒有聲音也能玩 */ } }, { once: true, capture: true }); return 'hub'; },
    hub(r) {
      const d = M.d, el = r.el, run = M.loadRun(), S = r.scene, T9 = ['#d8405a', '#ff9a4a', '#f2c84a', '#4fb08a', '#4f9ad8', '#8a5ad8'];
      const place = () => { if (U.narrow()) return; S.cast([{ id: 'p_keeper', x: -.4, z: 7.1, flip: 1, scale: .92 }]); S.to(Object.assign({}, A.view.hub(false), { sx: .54, sy: .12 })); }; place(); const rs = r.resize; r.resize = () => { rs && rs(); place(); };
      const lg = G.skin.glyphs('萬獸聖窗', { size: 150, cols: T9, cell: 26, space: 14 }); lg.className = 'tblogo'; el.querySelector('.brand').replaceWith(lg);
      const last = run ? run.party.map(x => x.cls) : (d.lastParty && d.lastParty.length === 3 && d.lastParty) || ['fighter', 'rogue', 'wizard'], seen = Object.keys(d.codex.monster).filter(id => G.has('monster', id)).slice(-3);
      for (const b of el.querySelectorAll('.menu .hm')) { const t = b.textContent, ic = b.querySelector('.ic'); if (b.classList.contains('pri')) { b.prepend(h('div.tsn', last.map(c => U.saint(c)))); ic.remove(); } else if (/玫瑰/.test(t)) { const q = U.copy(G.roseCanvas('hub' + G.hash(d.nodes.slice().sort().join(',')), .5, n => M.has(n.id), false)); q.className = 'rz'; b.classList.add('ro'); ic.replaceWith(q); } else if (/每日/.test(t)) { b.classList.add('da'); ic.replaceWith(h('div.tsn', M.daily().party.map(c => U.saint(c)))); } else if (/書/.test(t)) { b.classList.add('bo'); if (seen.length) ic.replaceWith(h('div.tmo', seen.map(id => U.fig(G.get('monster', id).art || id, 260)))); } else b.classList.add('re'); }
    },

    /* ---------- 戰鬥：三個人的招式、行動點、資源同時攤在桌上，點哪一招就是那個人出手 ---------- */
    dom(bt) {
      make(); const T = bt.tbl = h('div.tbl', bt.C.heroes.map(hr => { const R = hr.def.res, c = h('div.tcol', { style: { '--hc': hr.def.color, '--rc': R.c } }); const hd = h('button.tch', { 'aria-label': hr.name, tip: () => bt.unitTip(hr.uid), onclick: () => bt.tapHero(hr.uid) }, U.mini(hr.cls), h('div.tap'), h('div.trs2', U.icon(R.icon, R.c), h('b', '0')), h('i.dead', U.icon('skull_small', '#ff8a80'))), sk = h('div.tks'); c.append(hd, sk); c.uid = hr.uid; return c; })); bt.el.querySelector('.bf').append(T); return [T];
    },
    pay(bt, c, hr, sk, use) { const C = bt.C, k = sk ? C.cost(hr, sk) : { acts: 0, res: 0 }, p = bt.ul && bt.ul.uid === hr.uid ? 1 : 0, a = k.acts + p, n = Math.max(hr.acts, hr.def.acts || 2, a), ap = c.querySelector('.tap'), b = c.querySelector('.trs2 b'); U.clear(ap); for (let i = 0; i < n; i++) ap.append(h('i.pip' + (i < hr.acts ? '.on' : '') + (i < hr.acts && i >= hr.acts - a ? '.use' : '') + (i >= hr.acts && i < a ? '.lack' : ''))); U.put(U.clear(b), k.res ? [String(hr.res), h('i' + (k.res > hr.res ? '.lack' : ''), '–' + k.res)] : [String(hr.res)]); },
    skills(bt) {
      const T = bt.tbl; if (!T) return; T.style.setProperty('--cols', bt.C.heroes.map(x => `minmax(0,${Math.max(4, x.skills.length) + 1.5}fr)`).join(' ')); const C = bt.C, s = bt.sel, KD = { attack: 'ruby', spell: 'viol', support: 'emer', trick: 'gold' }; [...T.children].forEach(c => { const hr = C.get(c.uid), on = s.h === hr.uid; c.classList.toggle('on', on); c.classList.toggle('dead', !!hr.down); c.classList.toggle('idle', !hr.acts); const box = c.querySelector('.tks'); box.style.setProperty('--n', Math.max(4, hr.skills.length));
        U.put(U.clear(box), hr.skills.map((q, i) => { const d = q.def, why = C.why(hr, q), k = C.cost(hr, q), foc = on && s.s === i, us = C.lf(q, 'uses', 0), nt = q.cd > 0 ? U.icon('hourglass', '#cfe0ff') : null; return h('button.tk.k' + KD[d.kind] + (why ? '.no' : '') + (foc ? '.on' : ''), { 'data-u': hr.uid, 'data-i': i, 'aria-label': d.name, tip: () => U.skillTip(bt.run, hr.ref, q.id, q.lv, C, hr, q) + (why ? `<div class="tt"><p style="color:#ff9a80">${why}</p></div>` : ''), onclick: () => { if (bt.busy) return; if (bt.sel.h !== hr.uid) { if (hr.down) return bt.no(hr.name + '倒下了'); bt.setHero(hr.uid); } bt.tapSkill(i); if (why) U.shake(T.querySelector(`[data-u="${hr.uid}"][data-i="${i}"]`)); }, onpointerenter: e => { if (e.pointerType === 'mouse' && !bt.busy) this.pay(bt, c, hr, q); }, onpointerleave: e => { if (e.pointerType === 'mouse' && !bt.busy) this.pay(bt, c, hr, bt.sel.h === hr.uid && bt.sel.s != null ? hr.skills[bt.sel.s] : null); } }, U.icon(d.icon, '#fff2d0'), h('b', d.name), h('span.tkc', q.cd > 0 ? [nt, String(q.cd)] : us ? '×' + Math.max(0, C.q(hr, 'uses', us) - q.uses) : null, k.acts ? Array.from({ length: k.acts }, () => h('i.pip.on')) : null, k.res ? h('span.rq' + (k.res > hr.res ? '.lack' : ''), U.icon(hr.def.res.icon, hr.def.res.c), String(k.res)) : null, k.hp ? h('span.rq', U.icon('heart', '#ff8a80'), String(k.hp)) : null)); })); this.pay(bt, c, hr, on && s.s != null ? hr.skills[s.s] : null);
      });
    },
    actor(bt, k, look) { const c = bt.tbl && [...bt.tbl.children].find(x => x.uid === k.hr.uid); if (c) this.pay(bt, c, k.hr, k.sk); }
  });
})();
