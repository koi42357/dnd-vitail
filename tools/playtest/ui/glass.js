/* 彩窗：每個選項都是一扇花窗。平常是安靜的玻璃，指過去，鑲在窗裡的圖樣才亮起來 */
(() => {
  const U = G.ui, h = U.h, UI = UIV, A = G.app, Art = G.art, TAU = Math.PI * 2, now = () => performance.now();
  /* 一扇會亮的窗：平常的在下面，亮起來的疊在上面 */
  const pair = L => L.map((c, i) => { const e = U.copy(c); e.className = i ? 'wb' : 'wa'; e.setAttribute('aria-hidden', 'true'); return e; });

  /* ---------- 戰鬥的素材與小工具 ---------- */
  /* 行動點：一顆會發光的玻璃球 */
  const orb = on => Art.pane('aporb:' + on, 128, 128, 1, {}, g => { const c = on ? ['#ffb52e', '#ffd35a', '#ff9a1e', '#fff0b0'] : ['#241d30', '#2e263c', '#1b1526', '#282035']; g.circle(c[0], 64, 64, 56, { n: 26, cut: 'r9@64,64+a20:2', lead: 8, inner: 2.6, glow: on ? 1 : 0, vol: 1, jit: .3, hexFn: (x, y, R) => R.pick(c) }); if (on) g.circle('#fffbe0', 46, 44, 12, { n: 10, cut: '0', lead: 0, glow: 1 }); });
  let made = 0; const make = () => { if (made) return; made = 1; UI.glass(); for (const k of [0, 1]) UI.css('ob' + k, orb(k)); };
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
  wrap('fire', function () { if (!this.busy && loose(this)) { this.use(this.sel.item, null); return null; } });
  wrap('tapUnit', function (uid) { const d = !this.busy && loose(this); if (d) { const hero = this.C.get(uid).side === 'hero'; if (d.target === 'foes' ? !hero : hero) this.use(this.sel.item, null); else this.no('再點一次' + d.name + '就會使用'); return null; } });
  wrap('info', function () { const i = this.sel.item; if (this.busy || i == null) return; const d = G.get('item', this.run.items[i]); return h('div.led.sup', h('div.lt', h('span', h('b', { style: { color: d.c } }, d.name), h('span', { html: '　' + U.rich(d.desc.replace(/探索：[^。]*。/g, '')) })))); });

  UI.add('glass', '彩窗', {
    /* ---------- 聖堂：指到哪扇窗，鏡頭就看向哪裡 ---------- */
    hub(r) {
      const S = r.scene, P = U.narrow(), W = { go: { art: UI.abyss, c: '#a8323e' }, on: { icon: 'torch', ic: '#ffb04a', c: '#8a4a1c' }, rose: { icon: 'rose', c: '#6a3a9a' }, day: { icon: 'hourglass', c: '#2a6a9a' }, book: { icon: 'book', c: '#8a5a24' } };
      const V = { pri: { x: 4.1, y: 1.75, z: 12.4, pitch: 0, yaw: 0, fov: 37, sx: .42, sy: .04 }, rose: { x: 4, y: 3.4, z: 11.4, pitch: .08, yaw: 0, fov: 50, sx: .4, sy: -.12 }, day: { x: 4.4, y: 2, z: 8.5, pitch: .05, yaw: 1.5708, fov: 48, sx: .36, sy: -.1 }, book: { x: 1.6, y: 1.5, z: 11.2, pitch: 0, yaw: 0, fov: 33, sx: .5, sy: .06 } };
      const L = [...r.el.querySelectorAll('.menu .hm')]; L.forEach(b => { const t = b.textContent, n = /玫瑰/.test(t) ? 'rose' : /每日/.test(t) ? 'day' : /書/.test(t) ? 'book' : /繼續/.test(t) ? 'on' : 'go', o = W[n]; b.vn = n === 'go' || n === 'on' ? 'pri' : n; b.style.setProperty('--wc', o.c); b.classList.add('gw'); b.prepend(...pair(UI.lancet('hub' + n, Object.assign({ H: 500, cy: 206, z: 4.1, band: 104 }, o)))); });
      let cur = ''; const see = (b, t) => { if (cur === b) return; cur = b; L.forEach(x => x.classList.toggle('foc', x === b)); if (!U.narrow()) S.to(V[b.vn], t); }; see(L.find(b => b.classList.contains('pri')) || L[0]); const rs = r.resize; r.resize = () => { rs && rs(); if (!U.narrow()) S.to(V[cur.vn]); };
      L.forEach(b => { b.addEventListener('pointerenter', e => e.pointerType === 'mouse' && see(b, .9)); b.addEventListener('focus', () => see(b, .9)); });
    },

    /* ---------- 戰鬥 ---------- */
    cam: [-.09, 1.07], top: bt => U.narrow() ? bt.hudY : Math.min(bt.eTray.getBoundingClientRect().top, innerHeight - 14.4 * UI.rem()),
    dom(bt) {
      make(); const out = [], C = bt.C, tray = bt.eTray.closest('.tray'), rt = bt.bEnd.parentNode;
      for (const hr of C.heroes) { const t = bt['tab_' + hr.uid], v = t.vx = { f: h('div.bst', U.fig(hr.cls, 900)), a: h('div.hal'), q: h('div.oap'), n: h('div.onm'), k: h('div.qe') }; for (const [k, x] of Object.entries(head(hr.cls))) t.style.setProperty(k, x); t.append(v.f, v.a, v.q, v.n, v.k); out.push(...Object.values(v)); }
      /* 道具攤在骰子左邊，重擲和建議在右邊 */
      bt.eIt = h('div.its'); bt.itSig = ''; const tl = h('div.tls', bt.bRe, bt.bHint); tray.prepend(bt.eIt); tray.append(tl); const deco = (b, k, o) => { const w = pair(UI.roundel(k, o)), e = h('div.rdw', ...w); b.classList.add('gw'); b.prepend(e); return e; }, x = [deco(bt.bRe, 'tool:re', { icon: 'refresh', c: '#8a6a1c' }), deco(bt.bHint, 'tool:hint', { icon: 'feather', c: '#2a5a9a' })], e = pair(UI.lancet('end', Object.assign({ icon: 'moon', c: '#2c3a7a' }, SW))); bt.bEnd.classList.add('gw'); bt.bEnd.prepend(...e);
      out.push(() => { tray.prepend(bt.bRe); rt.prepend(bt.bHint); bt.eIt.remove(); tl.remove(); for (const q of [...x, ...e]) q.remove(); for (const b of [bt.bRe, bt.bHint, bt.bEnd]) b.classList.remove('gw'); });
      /* 換人時不要卡一下：閒著的時候先把每個人的窗烤好 */
      const L = C.heroes.flatMap(hr => hr.skills.map(s => () => skWin(s.def))).concat(bt.run.items.map(i => () => itWin(G.get('item', i)))), off = A.tick(() => { const f = L.shift(); if (!f || bt.dead) off(); else f(); }); out.push(off); return out;
    },
    /* 行動點是腳邊的光球；資源圍著頭排成一圈，像聖像的光環。再多也只是排密一點，不會撐大 */
    mine(t, hr, k) {
      const v = t.vx; if (!v) return; const n = Math.max(1, k ? k.nm : hr.resMax), use = k ? k.res : 0, R = hr.def.res, m = k ? k.max : Math.max(hr.acts, hr.def.acts || 2), pay = k ? k.acts : 0, st = (i, have, u) => (i < have ? '.on' : '') + (u && i < have && i >= have - u ? '.use' : '') + (i >= have && i < u ? '.lack' : ''), W = Math.min(236, 30 * (n - 1)); t.style.setProperty('--n', n); t.style.setProperty('--m', m); t.style.setProperty('--rc', R.c);
      U.put(U.clear(v.a), Array.from({ length: n }, (_, i) => h('span' + st(i, hr.res, use), { style: { '--a': (n > 1 ? i / (n - 1) - .5 : 0) * W + 'deg' } }, U.icon(R.icon, i < hr.res || i < use ? R.c : '#6a6080')))); U.put(U.clear(v.q), Array.from({ length: m }, (_, i) => h('i.pip' + st(i, hr.acts, pay)))); U.put(U.clear(v.n), [U.icon(R.icon, R.c), h('b', String(hr.res))]);
    },
    heroes(bt) {
      const L = bt.C.up().slice().sort((a, b) => a.i - b.i), j = L.findIndex(x => x.uid === bt.sel.h), key = x => L.length < 2 || j < 0 ? '' : L[(j + 1) % L.length] === x ? 'E' : L[(j - 1 + L.length) % L.length] === x ? 'Q' : ''; let i = 0;
      for (const hr of bt.C.heroes) { const on = bt.sel.h === hr.uid, t = bt['tab_' + hr.uid]; t.style.setProperty('--i', on ? 0 : i++); if (!on) this.mine(t, hr, null); const k = on ? '' : key(hr); if (t.vx) U.put(U.clear(t.vx.k), k ? h('kbd', k) : null); }
    },
    actor(bt, k) { this.mine(bt['tab_' + k.hr.uid], k.hr, k); },
    /* 招式：每一招是一扇窗，圖樣鑲在玻璃裡 */
    skills(bt) {
      const hr = bt.C.get(bt.sel.h); if (!hr) return; [...bt.eSk.children].forEach((e, i) => { const s = hr.skills[i]; if (!s) return; e.classList.add('gw'); e.prepend(...pair(skWin(s.def))); const q = e.querySelector('.sn small'); if (q && /^(冷卻|剩)/.test(q.textContent.trim())) q.classList.add('cdn'); });
    },
    ctl(bt) {
      const E = bt.eIt; if (!E) return; const run = bt.run, L = run.items, g = [L.map(i => i + (bt.C.itemWhy(i) ? '!' : '')).join(), bt.sel.item, run.itemMax].join('|'); if (g === bt.itSig) return; bt.itSig = g;
      U.put(U.clear(E), Array.from({ length: Math.max(run.itemMax, L.length) }, (_, i) => { const id = L[i]; if (!id) return h('i.itm.nul'); const d = G.get('item', id), why = bt.C.itemWhy(id); return h('button.itm.gw' + (why ? '.no' : '') + (bt.sel.item === i ? '.on' : ''), { 'aria-label': d.name, onclick: () => bt.tapItem(i), tip: () => `<div class="tt"><h4 style="color:${d.c}">${d.name}</h4><p>${U.rich(d.desc)}</p>${why ? `<p style="color:#ff9a80">${why}</p>` : ''}</div>` }, ...pair(itWin(d)), ZX[i] ? h('kbd', ZX[i].toUpperCase()) : null); }));
    },
    preview(bt) { const d = !bt.busy && loose(bt); if (!d) return; for (const u of d.target === 'foes' ? bt.C.live() : d.target === 'allies' ? bt.C.up() : []) { const x = bt.u.get(u.uid); if (x) x.body.classList.add('tgt'); bt.b3.mark(u.uid, d.target === 'foes' ? '#ff6a5a' : '#8fe0a0', { a: .7 }); } }
  });
})();
