/* 赫崗的應對：敵人打他的那一刻才發生的動作，接在敵人的攻擊裡面。
   react 在 atk 之後、dmg 之前送來，所以一開始就是「已經被打到」的姿勢，再頂回去。
   f_return 盾牌頂回去、f_riposte 當場還一劍、f_rally 硬吃下來存進劍裡（狀態 pent，下一次斬擊放出來）。
   一回合可能連續四、五次，所以每次都很短，第二次起再快一點 */
(function (G) {
  'use strict';
  const B = G.Battle3D.prototype, K = (hit, dur, ...keys) => ({ hit, dur, keys }), rnd = (a, b) => a + Math.random() * (b - a), SND = (n, o) => { if (G.ui && G.ui.sfx) G.ui.sfx(n, o); };
  const GOLD = '#ffd35a', PALE = '#fff3c8', HOT = '#ff6a3a', STEEL = '#cfe4ff';
  Object.assign(G.Anim.sets.biped, {
    shove: K(.3, .46, [0, { root: [-20, 6, -6, 1.02, .95], armB: [-10, -18, -6], body: [-8], head: [7], armF: [12], cape: [10] }], [.3, { root: [54, 0, 7, 1.03, .98], armB: [-26, 40, -34, 1.16, 1.16], body: [11], head: [-5], armF: [-22], cape: [-22], tail: [14], legF: [13], legB: [-13] }], [.58, { root: [46, 0, 6], armB: [-24, 34, -30, 1.12, 1.12], body: [9], head: [-4], armF: [-18], cape: [-12], legF: [12], legB: [-12] }], [1, {}]),
    riposte: K(.36, .5, [0, { root: [-18, 4, -5], armF: [-46], armB: [-18, 10, -10], body: [-9], head: [6], cape: [8] }], [.36, { root: [56, 2, 7], armF: [108], armB: [-6], body: [15], head: [-6], cape: [-20], tail: [16], legF: [15], legB: [-13] }], [.58, { root: [52, 0, 6], armF: [114], body: [14], head: [-5], cape: [-12], legF: [14], legB: [-12] }], [1, {}]),
    bear: K(.4, .7, [0, { root: [-26, 8, -8, 1.03, .94], armF: [16], armB: [12], body: [-9], head: [14], cape: [14], tail: [-12] }], [.24, { root: [-22, 10, -6, 1.04, .92], armF: [20, 4, 8], armB: [10], body: [-6], head: [10] }], [.48, { root: [4, -8, 1, .98, 1.06], armF: [-12, 6, -34], armB: [22, -6, 8], body: [-3], head: [-17], cape: [6, 0, 0, 1.12, 1] }], [.74, { root: [4, -6, 1, .99, 1.04], armF: [-10, 6, -30], armB: [20, -5, 7], body: [-3], head: [-15], cape: [4, 0, 0, 1.08, 1] }], [1, {}])
  });
  /* 選好應對以後的站姿：盾推到身前／劍往後拉、盾放低／劍舉到面前、抬頭 */
  const POSE = {
    f_return: { armB: [-30, 38, -26, 1.16, 1.16], armF: [-20, -6], body: [9], head: [-5], cape: [10] },
    f_riposte: { armF: [-64, -8, 14], armB: [26, -20, 24], body: [-10], head: [9], cape: [-8] },
    f_rally: { armF: [16, 26, -36], armB: [34, -18, 18], body: [-6], head: [-14], cape: [6, 0, 0, 1.1, 1] }
  };
  const REST = [0, 0, 0, 1, 1], shield = a => a.at('armB', 496, 348), edge = a => { const T = G.weaponTip(a); if (!T) return null; const M = a.mats(); return [a.at(T.id, T.x, T.y, M), a.at(T.root, T.rx, T.ry, M)]; };
  B.stances = function (dt) {
    for (const n of this.units.values()) {
      const m = n.u.mem; if (n.gone || n.side !== 'hero' || !m || n.rea == null && m.rea == null && !n.reT) continue; if (n.rea == null) n.rea = m.rea || ''; const P = POSE[n.rea], a = n.a, H = a.stance || (a.stance = { k: 1, p: {} }), q = 1 - Math.exp(-dt * 10), down = a.anim && a.anim.name === 'down';
      for (const id of ['armF', 'armB', 'body', 'head', 'cape']) { const w = H.p[id] || (H.p[id] = REST.slice()), to = !down && P && P[id] || REST; for (let j = 0; j < 5; j++) w[j] += ((to[j] == null ? REST[j] : to[j]) - w[j]) * q; }
      /* 應對的時候站到敵人前面來，盾和劍才看得到 */ const on = n.stout > this.t && !(this.cur && this.cur.s === n), z = on ? .5 : 0; n.fz = (n.fz || 0) + (z - (n.fz || 0)) * (1 - Math.exp(-dt * (on ? 40 : 9))); if (n.fz > .004 && !(this.cur && this.cur.s === n)) a.z = n.home[1] + n.fz;
      /* 劍裡存著力道：整把劍是燙的 */ const E = n.v.st.pent && a.alpha > .1 ? edge(a) : null; if (E) { const k = G.clamp(n.v.st.pent / 30, .35, 1), f = .86 + .14 * Math.sin(this.t * 9), [p, r] = E, L = .66, mid = p.map((v, j) => G.lerp(v, r[j], L / 2)), w = Math.hypot(p[0] - r[0], p[1] - r[1]) * L, rot = Math.atan2(p[1] - r[1], p[0] - r[0]), life = Math.max(.02, dt * 1.6); mid[2] += .06; this.fx.add({ t: 'gash', p: mid, c: HOT, s: 1, w: w * 1.35, h: 1.15 + .6 * k, rot, life, a: (.75 + .5 * k) * f }); this.fx.add({ t: 'gash', p: mid, c: '#ffd9a0', s: 1, w: w * 1.05, h: .42, rot, life, a: 1.1 * f }); }
    }
  };
  B.e_stance = async function (e) {
    const n = this.n(e.u); if (n) { n.rea = e.id || ''; const a = n.a, p = e.id === 'f_return' ? shield(a) : (edge(a) || [G.fxAt(a)])[0]; SND(e.id === 'f_return' ? 'shield' : 'whoosh', { vol: .4, pan: this.pan(a) }); if (e.id) this.fx.flash(p, e.id === 'f_rally' ? HOT : e.id === 'f_return' ? GOLD : STEEL, .45, .2); } this.on(e);
  };
  /* 離得遠的敵人：把那一下送過去 */
  const far = (s, t) => Math.abs(s.a.x - t.a.x) > (s.w + t.w) * .5 + 1.1;
  const knock = (b, t, m) => { t.stung = b.t + .2; const a = t.a, still = t.u.boss || t.u.def.rooted; if (!still && b.cur && b.cur.s === t && b.cur.melee) { const x0 = a.x, x1 = x0 - a.flip * .75 * m; b.move(a, .2, u => { a.x = G.lerp(x0, x1, 1 - Math.pow(1 - u, 3)); }); } const k0 = t.u.boss ? .4 : 1, d = -.4 * m * k0; b.bend(a, .4, (u, k) => { const w = u < .22 ? Math.sin(u / .22 * Math.PI / 2) : 1 - G.smooth((u - .22) / .78); k[0] = d * w; k[2] = -13 * m * k0 * w; k[4] = 1 - .05 * w * m; }); };
  B.e_react = async function (e) {
    const n = this.n(e.u), t = this.n(e.tg); if (!n || n.gone) return this.on(e); const a = n.a, P = this.pan(a), again = this.t - (n.reT || -9) < 1.2, sp = again ? .8 : 1, d = a.flip; n.reT = this.t; n.stout = this.t + .5; n.re = e.id; a.lift = 0;
    if (e.id === 'f_return') {
      const pl = G.Anim.play(a, 'shove', { slow: sp }), p = shield(a); this.fx.burst(p, [GOLD, PALE], { n: 8, sp: 4, t: 'spark', s: .16, dx: d * 2 }); SND('block', { pan: P }); this.on(e); this.hitstop(.08, 45); await this.wait(pl.hit * .8);
    } else if (e.id === 'f_riposte') { this.on(e); await this.wait(.02); }
    else if (e.id === 'f_rally') {
      G.Anim.play(a, 'bear', { slow: sp }); this.on(e); const p = t && !far(n, t) ? [a.x + d * .55, a.height * .5, a.z + .4] : G.fxAt(a, .5, .4); this.hitstop(.1, 45); this.fx.burst(p, a.chips, { t: 'shard', n: 8, sp: 4, s: .13, vr: 12, g: 9, dx: -d * 2, add: false });
      /* 挨下來的力道一粒一粒吸進劍身 */ for (let i = 0; i < 12; i++) this.fx.after(.04 + i * .014, () => { const E = edge(a); if (!E) return; const q = rnd(.05, .7), to = E[0].map((v, j) => G.lerp(v, E[1][j], q)); to[2] += .2; this.fx.shoot([p[0] + rnd(-.25, .25), p[1] + rnd(-.35, .35), p[2]], to, { t: 'glow', c: i % 3 ? HOT : PALE, s: .2, dur: .2, arc: rnd(.1, .5), core: 0, trail: .5 }); });
      this.fx.after(.24 * sp, () => { this.fx.ring([a.x + d * .3, a.height * .8, a.z - .1], HOT, { s: .3, s1: 2.6, life: .32, a: .55, layer: 'under' }); SND('fx_roar', { pan: P, vol: again ? .3 : .55 }); }); await this.wait(.12);
    } else this.on(e);
  };
  const counter = B.e_counter; B.e_counter = async function (e) {
    const s = this.n(e.src), t = this.n(e.tg), id = s && s.re; if (!s || !t || s.v.hp <= 0 || id !== 'f_return' && id !== 'f_riposte' || this.t - s.reT > 1.5) return counter.call(this, e); s.re = null; const a = s.a, d = a.flip, away = far(s, t), P = this.pan(a);
    if (id === 'f_return') { /* 盾面往前推出一道金色的弧，打在對方身上 */
      const p = shield(a), q = G.fxAt(t.a, .5, .3); this.on(e); this.fx.add({ t: 'slash', p: [p[0] + d * .35, p[1], p[2] + .3], v: [d * 3.5, 0, 0], c: GOLD, s: 1.5, s1: 2.1, life: .2, rot: d > 0 ? -.9 : .9, a: .8 }); this.fx.flash(p, GOLD, .7, .12); this.st.light([p[0], p[1], p[2] + .8], [1.5, 1.1, .5], 4, .25);
      if (away) { this.fx.shoot(p, q, { t: 'star', c: GOLD, s: .55, dur: .13, vr: 9 }); await this.wait(.13); } G.FXT.impact.hit(this, a, t.a, GOLD, 'hit'); knock(this, t, 1); this.shake(.3); this.sfxFor('impact', t.a); return; }
    const again = s.quick && this.t - s.quick < 1.2; s.quick = this.t; const pl = G.Anim.play(a, 'riposte', { slow: again ? .8 : 1 }), H = pl.hit; s.stout = this.t + .35; this.bend(a, pl.dur, (u, k) => { const w = Math.sin(Math.min(1, u * 1.15) * Math.PI); k[0] = .3 * w; }); this.arc(a, { delay: H - .1, on: .17, c: STEEL, k: .55, life: .2 }); SND('whoosh', { vol: .6, pan: P }); this.on(e); await this.wait(H);
    if (away) { const E = edge(a), p = E ? E[0] : G.fxAt(a), q = G.fxAt(t.a, .5, .3); this.fx.add({ t: 'slash', p: [p[0], G.clamp(p[1], .7, 1.4), p[2] + .2], v: [(q[0] - p[0]) / .13, 0, 0], c: STEEL, s: 1.5, s1: 1.8, life: .16, hold: .7, rot: d > 0 ? -.8 : .8, a: .8 }); await this.wait(.12); } G.FXT.slash.hit(this, a, t.a, STEEL, 'hit'); knock(this, t, .7); this.sfxFor('slash', t.a);
  };
  /* 劍裡存著力道：劍身一直冒著熱光，存得越多越亮 */
  G.AURA.pent = [16, (b, a) => { const n = b.n(a.uid), E = edge(a); if (!E) return; const k = G.clamp((n && n.v.st.pent || 1) / 30, .3, 1), q = rnd(0, .62), p = E[0].map((v, j) => G.lerp(v, E[1][j], q)); b.fx.add({ t: Math.random() < .3 ? 'flame' : 'glow', p: [p[0], p[1], p[2] + .1], v: [0, rnd(.1, .5), 0], c: Math.random() < .3 ? PALE : HOT, s: rnd(.22, .36) * (.7 + .6 * k), s1: .05, life: rnd(.25, .45), a: .5 + .5 * k }); }];
  const status = B.e_status; B.e_status = async function (e) { if (e.id === 'pent') { const n = this.n(e.tg); if (n && !(e.v > 0)) { n.pent = [this.t, n.v.st.pent || 0]; } if (n && e.v > 0) { n.v.st.pent = e.v; return this.on(e); } } return status.call(this, e); };
  /* 放出來的那一刀：雙手舉高的重劈，刀光又寬又紅，地上裂開 */
  B.loaded = function (s, o) { if (!o.d || o.d.id !== 'f_slash') return 0; const v = s.v.st.pent || (s.pent && this.t - s.pent[0] < .4 ? s.pent[1] : 0); if (v) { o.anim = 'heavy'; o.big = true; } return v; };
  B.unload = function (c, t, res) {
    const a = c.s.a, k = G.clamp(c.pent / 30, .35, 1), p = G.fxAt(t.a, .5, .35), d = a.flip; if (res === 'miss') return; for (const [w, h, col, al, l] of [[3.4, 2.4, HOT, .8, .4], [3, .8, '#ffffff', 1.2, .2]]) this.fx.add({ t: 'gash', p, c: col, s: 1, w: w * (.8 + k * .5), h, rot: -1.05 * d, life: l, a: al });
    this.fx.add({ t: 'crack', p: [t.a.x, .03, t.a.z + .1], c: HOT, s: 1.6, s1: 2.4 + k, ez: 1, flat: 1, life: 1.3, hold: .35, rot: rnd(0, 6), a: 1.3, layer: 'under' }); this.fx.burst(p, [HOT, PALE, GOLD], { n: 14 + Math.round(k * 14), sp: 6, t: 'spark', s: .22, dx: d * 3, g: 4 }); this.fx.ring(p, HOT, { s: .6, s1: 3.2, life: .34, a: .5, layer: 'under' }); this.st.light([p[0], p[1], p[2] + .8], [2.2, .9, .4], 5.5, .4); this.puff(t.a.x, t.a.z, 7, d); this.shake(.5 + k * .3); this.hitstop(.05, 90); knock(this, t, 1.1);
  };
  /* 不屈滿了：腳下的光往上一衝，多一次行動 */
  B.e_burst = async function (e) {
    const n = this.n(e.u); if (!n || n.gone) return this.on(e); const a = n.a; G.Anim.play(a, 'buff', { slow: .7 }); this.on(e); SND('buff', { pan: this.pan(a) }); a.flash = .5; a.flashC = [1, .8, .45]; a.sweep = -.5; this.fx.ring([a.x, .04, a.z + .1], GOLD, { flat: 1, s: .4, s1: 2.6, life: .5 }); this.st.light([a.x, .9, a.z + .9], [1.6, 1.1, .45], 4.5, .5);
    for (let i = 0; i < 16; i++) { const q = i / 16 * 6.283; this.fx.add({ t: i % 3 ? 'spark' : 'star', p: [a.x + Math.cos(q) * .6, .1, a.z + .2 + Math.sin(q) * .25], v: [0, rnd(2, 4.2), 0], c: i % 2 ? GOLD : HOT, s: .2, s1: .04, life: rnd(.4, .7) }); } await this.wait(.28);
  };
})(globalThis.G);
