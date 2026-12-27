/* 上場：角色就是介面。誰適合，誰就走到台前；要用的人、要去的地方，用聚光燈和鏡頭講，不用框 */
(() => {
  const U = G.ui, h = U.h, UI = UIV, A = G.app, Art = G.art, M = G.Meta, TAU = Math.PI * 2;
  /* 行動點：一顆會發光的玻璃球 */
  const orb = on => Art.pane('aporb:' + on, 128, 128, 1, {}, g => { const c = on ? ['#ffb52e', '#ffd35a', '#ff9a1e', '#fff0b0'] : ['#241d30', '#2e263c', '#1b1526', '#282035']; g.circle(c[0], 64, 64, 56, { n: 26, cut: 'r9@64,64+a20:2', lead: 8, inner: 2.6, glow: on ? 1 : 0, vol: 1, jit: .3, hexFn: (x, y, R) => R.pick(c) }); if (on) g.circle('#fffbe0', 46, 44, 12, { n: 10, cut: '0', lead: 0, glow: 1 }); });
  let made = 0; const make = () => { if (made) return; made = 1; UI.glass(); for (const k of [0, 1]) UI.css('ob' + k, orb(k)); };
  /* 頭部在立繪裡的位置：用來把臉放大到想要的大小 */
  const head = id => { const g = Art.figures[id], c = g.crop || [g.w * .3, 0, g.w * .4, g.w * .4]; return { '--bw': g.w / c[2], '--bx': (c[0] + c[2] / 2) / c[2], '--by': (c[1] + c[3] / 2) / c[2] }; };
  const beam = cls => h('i.beam' + (cls || ''));
  const cast = (k, P) => k.act = h('div.act3', beam(), P.map((hr, i) => h('button.fg', { 'data-m': 'all', 'data-k': i, style: { '--hc': G.get('class', hr.cls).color, '--fh': Math.min(1.07, Art.figures[hr.cls].h / 760), ...head(hr.cls) }, 'aria-label': hr.name }, U.fig(hr.cls, 820))));
  /* 台上的位置：front 是走到最前面的那一位；沒有指定時三個人並肩站 */
  const spots = (k, front, L) => { const F = [...k.act.querySelectorAll('.fg')], rest = F.map((_, i) => i).filter(i => i !== front); F.forEach((e, i) => { e.classList.toggle('on', i === front); e.classList.toggle('sd', front != null && i !== front); e.classList.toggle('p0', i === (front == null ? 1 : front)); e.classList.toggle('p1', i === (front == null ? 0 : rest[0])); e.classList.toggle('p2', i === (front == null ? 2 : rest[1])); e.classList.toggle('off', !!(L && L[i] && L[i].off)); }); k.act.classList.toggle('solo', front != null); };
  UI.add('stage', '上場', {
    cam: [-.06, 1], prop: { sx: .56, k: 1.1 }, top: bt => U.narrow() ? bt.hudY : Math.min(bt.eTray.getBoundingClientRect().top, innerHeight - (UI.flat() ? 18.6 : 20.7) * UI.rem()), /* 血條要讓開頭上的光環 */
    ask(k) {
      make(); cast(k, k.run.party); k.act.querySelectorAll('.fg').forEach((e, i) => { e.onclick = () => { const m = k.f && k.f.hs.length ? k.f : k.M.find(x => x.c); if (m) { if (m.c && m.hi === i && k.f === m) k.go(m); else k.pick(m, i); } }; });
      const ops = h('div.ops2', k.M.map(m => k.on(m, m.c ? '.' + UI.tone(m.hs[m.hi].p) : '', m.c ? [m.pc = h('b.pc', ''), m.fc = h('span.ofc')] : h('span.gn', m.cost.length ? h('span.csts', m.cost.map(c => [U.icon(c.i, c.c || '#ffd35a'), typeof c.n === 'number' ? String(c.n) : null])) : U.icon(m.who ? 'party' : UI.tagIcon(m), '#fff6dc')), h('span.otx', h('b.t', m.t), m.sub = h('span.sub')), m.why ? h('em', m.why) : null)));
      U.put(U.clear(k.p), [k.act, k.halo = h('div.halo'), h('div.sgt', h('h2', k.sc.name), k.story, ops, k.foot = h('div.fot', k.exit))]); for (const m of k.M) this.rate(m); spots(k, null); const best = k.M.filter(m => m.c && !m.why).sort((a, b) => b.hs[b.hi].p - a.hs[a.hi].p)[0]; if (best && !k.o.solo) { this.show(k, best); }
    },
    rate(m) { if (!m.c) return; const p = m.hs[m.hi].p; if (m.at !== m.hi) { m.at = m.hi; U.put(U.clear(m.fc), U.mini(m.hs[m.hi].cls)); m.fc.style.setProperty('--hc', m.hs[m.hi].c); } m.pc.replaceChildren(String(Math.round(p * 100)), h('small', '%')); m.el.classList.remove('hi', 'mi', 'lo'); m.el.classList.add(UI.tone(p)); },
    show(k, m) { const x = m.c ? m.hs[m.hi] : null, H = UI.hints(m); if (x) k.halo.style.setProperty('--fh', Math.min(1.07, Art.figures[x.cls].h / 760)); spots(k, m.c ? m.hi : null, m.hs); k.act.classList.toggle('all', !!m.who); k.halo.className = 'halo' + (x ? '.' + UI.tone(x.p) : ' gift').replace('.', ' '); U.put(U.clear(k.halo), x ? [h('span.stt', U.icon(m.si), m.stat), h('b', String(Math.round(x.p * 100)), h('small', '%'))] : [UI.hint(H.ok), UI.hint(H.bad, '.bad')]); },
    focus(k, m) { for (const x of k.M) { x.el.classList.toggle('foc', x === m); x.sub.innerHTML = x === m && x.d ? U.rich(x.d) : ''; } this.show(k, m); }, hero(k, m) { this.rate(m); this.show(k, m); }, nudge(k) { U.shake(k.act); },
    /* 台前的人把骰子丟向場景 */
    async throw(k, m, r) {
      const d = UI.die(), P = !UI.wide() && U.narrow(), f = k.act.querySelectorAll('.fg')[m.hi], a = f.getBoundingClientRect(), W = innerWidth, H = innerHeight, s = Math.min(9 * UI.rem(), W * .26), x0 = a.left + a.width * .3, y0 = a.top + a.height * .4, x1 = P ? W * .5 : W * .5, y1 = P ? H * .42 : H * .6, T = 1250; k.p.classList.add('dim'); m.el.classList.add('go'); f.classList.add('cast'); await U.wait(190); k.halo.className = 'halo nd1'; U.put(U.clear(k.halo), [h('span.stt', U.icon(m.si), m.stat), h('b', String(m.hs[m.hi].need), h('small', '以上'))]);
      d.at(x0, y0, s * .4, true); d.glow = 0; const t0 = performance.now(), roll = d.roll(r.die, { dur: T / 1000 + .1, turns: 3.4, fx: 0, fy: 0 }); await new Promise(res => { const off = A.tick(() => { if (!k.p.isConnected) { off(); return res(); } const t = Math.min(1, (performance.now() - t0) / T), q = 1 - Math.pow(1 - t, 2), hop = t < .55 ? Math.sin(t / .55 * Math.PI) * H * .26 : Math.abs(Math.sin((t - .55) / .45 * Math.PI * 2)) * (1 - t) * H * .16; d.at(G.lerp(x0, x1, q), G.lerp(y0, y1, q) - hop, G.lerp(s * .4, s, Math.min(1, t * 1.8)), true); G.Dice.touch(); if (t >= 1) { off(); res(); } }); }); await roll;
    },
    async land(k, m, r) { const d = UI.die(), f = k.act.querySelectorAll('.fg')[m.hi]; d.glow = r.ok ? 1.3 : 0; f.classList.remove('cast'); f.classList.add(r.ok ? 'win' : 'lose'); k.halo.className = 'halo ' + (r.ok ? 'hi' : 'lo'); await U.wait(850); }, reset(k, m) { k.act.querySelectorAll('.fg')[m.hi].classList.remove('lose'); this.show(k, m); },
    tell(k) {
      make(); G.Dice.drop('check'); const L = UI.last, w = L && L.hi, P = A.dv && A.dv.run ? A.dv.run.party : [], box = {}; if (w != null) { cast(box, P); spots(box, w); box.act.querySelector('.fg.on').classList.add(k.ok === false ? 'lose' : 'won'); }
      U.put(k.p, [box.act || null, h('div.sgt.told' + (k.ok === false ? '.no' : k.ok ? '.ok' : ''), h('h2', k.title), h('div.etx.scroll', k.text), k.logs, k.foot)]);
    },

    /* ---------- 標題：海報。九位英雄輪流站到最前面 ---------- */
    title(r) {
      if (U.narrow()) r.scene.cast([]); else r.scene.cast([]); const el = r.el, L = ['fighter', 'wizard', 'rogue', 'cleric', 'barbarian', 'paladin', 'bard', 'warlock', 'monk'].filter(c => G.has('class', c)), box = h('div.post'); el.prepend(box); let i = Math.floor(Math.random() * L.length), t = 0;
      const next = () => { const c = L[i++ % L.length], e = h('div.psf', { style: { '--hc': G.get('class', c).color } }, U.fig(c, 1000)); const o = box.lastElementChild; box.append(e); if (o) { o.classList.add('out'); setTimeout(() => o.remove(), 900); } }; next(); const off = A.tick(() => { const n = performance.now(); if (!t) t = n; if (n - t > 4200) { t = n; next(); } }); const place = () => r.scene.to(Object.assign({}, A.view.title(U.narrow()), U.narrow() ? {} : { sx: .42, sy: .3, fov: 36 })); place(); const rs = r.resize; r.resize = () => { rs && rs(); r.scene.cast([]); place(); }; return off;
    },
    /* 聖堂：選單只有字，指到哪裡，鏡頭就看向哪裡 */
    hub(r) {
      const S = r.scene, V = { pri: { x: 4.1, y: 1.75, z: 12.4, pitch: 0, yaw: 0, fov: 36, sx: .3, sy: .1 }, rose: { x: 4, y: 3.7, z: 10.6, pitch: .06, yaw: 0, fov: 46, sx: .34, sy: 0 }, day: { x: 5.2, y: 2.1, z: 12.6, pitch: 0, yaw: .52, fov: 46, sx: .2, sy: 0 }, book: { x: 1.6, y: 1.55, z: 11.2, pitch: 0, yaw: 0, fov: 32, sx: .42, sy: .02 } }; if (U.narrow()) return; let cur = 'pri';
      const see = (n, t) => { cur = n; S.to(V[n], t); }; see('pri'); const rs = r.resize; r.resize = () => { rs && rs(); if (!U.narrow()) see(cur); };
      r.el.querySelectorAll('.menu .hm').forEach(b => { const t = b.textContent, n = /玫瑰/.test(t) ? 'rose' : /每日/.test(t) ? 'day' : /書/.test(t) ? 'book' : 'pri', on = () => { if (cur !== n) see(n, .9); r.el.querySelectorAll('.hm').forEach(x => x.classList.toggle('foc', x === b)); }; b.addEventListener('pointerenter', e => e.pointerType === 'mouse' && on()); b.addEventListener('focus', on); if (b.classList.contains('pri')) b.classList.add('foc'); });
    },

    /* ---------- 戰鬥：輪到的人站在最前面，行動點是他身邊的光球，資源沿著他排成一道弧 ---------- */
    dom(bt) {
      make(); const out = []; for (const hr of bt.C.heroes) { const t = bt['tab_' + hr.uid], f = h('div.bst', U.fig(hr.cls, 900)), a = h('div.arc2'), q = h('div.oap'), n = h('div.onm'); for (const [q0, v] of Object.entries(head(hr.cls))) t.style.setProperty(q0, v); t.append(f, a, q, n); t.vx = { a, q, n }; out.push(f, a, q, n); }
      bt.bm = [beam('.h'), beam('.f')]; bt.el.prepend(...bt.bm); out.push(...bt.bm); out.push(A.tick(() => { if (!bt.bm || bt.dead || !bt.u) return; const put = (b, id) => { const x = id && bt.u.get(id); if (!x || x.off || bt.busy || x.px == null) { b.style.opacity = 0; return; } const hh = Math.max(60, x.py - x.qy); b.style.opacity = 1; b.style.setProperty('--x', x.px + 'px'); b.style.setProperty('--y', x.py + 'px'); b.style.setProperty('--w', Math.max(110, Math.min(hh * .95, 260)) + 'px'); }; put(bt.bm[0], bt.sel.h); put(bt.bm[1], bt.foc && bt.foc.uid !== bt.sel.h ? bt.foc.uid : null); })); return out;
    },
    /* 行動點是身邊的光球；資源圍著頭排成一圈，像聖像的光環 */
    mine(t, hr, k) {
      const v = t.vx; if (!v) return; const n = Math.max(1, k ? k.nm : hr.resMax), use = k ? k.res : 0, R = hr.def.res, m = k ? k.max : Math.max(hr.acts, hr.def.acts || 2), pay = k ? k.acts : 0, st = (i, have, u) => (i < have ? '.on' : '') + (u && i < have && i >= have - u ? '.use' : '') + (i >= have && i < u ? '.lack' : ''); v.a.style.setProperty('--n', n); t.style.setProperty('--rc', R.c); t.classList.toggle('a3', m > 2);
      U.put(U.clear(v.a), Array.from({ length: n }, (_, i) => h('span' + st(i, hr.res, use), { style: { '--a': (n > 1 ? i / (n - 1) - .5 : 0) * Math.min(210, 34 * (n - 1)) + 'deg' } }, U.icon(R.icon, i < hr.res || i < use ? R.c : '#6a6080')))); U.put(U.clear(v.q), Array.from({ length: m }, (_, i) => h('i.pip' + st(i, hr.acts, pay)))); U.put(U.clear(v.n), [U.icon(R.icon, R.c), h('b', String(hr.res))]);
    },
    heroes(bt) { let i = 0; for (const hr of bt.C.heroes) { const on = bt.sel.h === hr.uid, t = bt['tab_' + hr.uid]; t.style.setProperty('--i', on ? 0 : i++); if (!on) this.mine(t, hr, null); } },
    actor(bt, k) { this.mine(bt['tab_' + k.hr.uid], k.hr, k); }
  });
})();
