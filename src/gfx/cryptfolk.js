/* 沉眠地窖三個事件怪物的演出：棺中騎士、吹笛骨骸、收稅官。規則在 content/monsters/crypt.js，姿勢（poses）和動作（acts）畫在 art/monsters 裡。
   pose 事件換站姿：先播一次同名的動作，再停在那個姿勢等下一回合。say 事件說一句怪物自己的台詞 */
(function (G) {
  'use strict';
  const B = G.Battle3D.prototype, SND = (n, o) => { if (G.ui && G.ui.sfx) G.ui.sfx(n, o); }, foeAct = B.e_foeAct, stances = B.stances, screen = B.screen;
  /* 出手時的聲音；換站姿時的聲音 */
  const ACT = { knock: 'lid_knock', knock2: 'lid_knock2', slam: 'lid_slam', play: 'flute_lull', tax: 'ledger_tax' }, POSE = { raise: 'lid_raise', stuck: 'flute_break', open: 'ledger_open' }, TALL = { raise: 1.42 };
  const hold = (n, id) => { const P = (G.art.figures[n.u.fig] || {}).poses || {}, a = n.a, H = a.hold && a.hold.own ? a.hold : (a.hold = { k: 0, p: {}, own: 1 }); if (P[id]) H.p = P[id]; H.to = P[id] ? 1 : 0; n.posed = id; return H; };
  B.stances = function (dt) {
    stances.call(this, dt);
    for (const n of this.units.values()) { const H = n.a.hold; if (!H || !H.own) continue; const an = n.a.anim, wait = H.to && an && an.name === n.posed && an.t < an.dur * .8; H.k += ((wait ? 0 : H.to) - H.k) * (1 - Math.exp(-dt * 14)); const up = TALL[n.posed] || 1; n.tall = (n.tall || 1) + (up - (n.tall || 1)) * (1 - Math.exp(-dt * 8)); }
  };
  /* 棺蓋舉過頭的時候，頭上的字往上讓 */
  B.screen = function (uid, k) { const n = this.units.get(uid); return screen.call(this, uid, n && n.tall > 1.001 && (k == null || k >= 1) ? n.tall * (k || 1) : k); };
  B.e_pose = async function (e) {
    const n = this.n(e.u); if (!n || n.gone) return this.on(e); const a = n.a, P = this.pan(a);
    if (e.id === 'drop') {
      hold(n, '').k = 0; n.posed = 'raise'; /* 棺蓋還在頭上，字先別放下來 */ const pl = G.Anim.play(a, 'drop'); this.on(e); await this.wait(pl.hit); n.posed = ''; SND('lid_slam', { pan: P }); const p = [a.x, a.height * .62, a.z + .3]; this.fx.burst(p, ['#b3beb8', '#8b9a99', '#8affd4'], { n: 16, sp: 5, t: 'shard', s: .16, vr: 12, g: 9, add: false }); this.puff(a.x, a.z, 8, a.flip); this.shake(.7); this.hitstop(.08, 60); await this.wait(.35); return;
    }
    hold(n, e.id); this.on(e); if (!e.id) return; const pl = G.Anim.play(a, e.id); if (POSE[e.id]) SND(POSE[e.id], { pan: P, vol: .9 }); await this.wait(Math.min(pl.hit, .6));
    if (e.id === 'raise') { this.shake(.18); this.puff(a.x, a.z, 4, a.flip); this.fx.flash(G.fxAt(a, .55), '#ffb04a', .9, .3); }
    if (e.id === 'stuck') { const m = G.fxAt(a, .74, .3); this.fx.burst(m, ['#b8ffe0', '#a89a78'], { n: 7, sp: 2.4, t: 'spark', s: .14 }); }
    if (e.id === 'open') for (let i = 0; i < 7; i++) this.fx.after(i * .05, () => this.fx.burst(G.fxAt(a, .55, .3), ['#ffd35a'], { n: 1, sp: 2, t: 'spark', s: .16 }));
  };
  B.e_say = async function (e) { const bt = G.app && G.app.bt, u = bt && bt.C && bt.C.get(e.u); if (u && G.say) G.say.boss(bt, u, e.key); this.on(e); };
  /* 出手：從停住的姿勢直接接下去。收到的稅變成金幣，從那個人身上飛回帳冊 */
  B.e_foeAct = async function (e, evs, i) {
    const n = this.n(e.src), own = n && G.art.figures[n.u.fig] && G.art.figures[n.u.fig].poses, s = own && ACT[e.move];
    if (own && n.a.hold && n.a.hold.own && ['slam', 'tax'].includes(e.move)) hold(n, '').k = 0;
    if (s) { const act = G.Anim.clip(n.a, e.anim), hit = e.move === 'play' ? .02 : act.hit * act.dur - (e.move === 'tax' ? .02 : 0); this.fx.after(Math.max(0, hit), () => SND(s, { pan: this.pan(n.a) })); }
    return foeAct.call(this, e, evs, i);
  };
})(globalThis.G);
