/* 被搶走的骰子和躺好的骨兵。
   骰子：用骰盤上同一顆 G.Dice 骰子（點數和顏色都不變），從骰盤飛到搶的人手上，舉在面前一整個回合；
   獻給首領時拉出一道光；打倒舉著的人，骰子飛回骰盤；整回合沒搶回來就碎掉。
   介面先處理完事件（骰盤少一格、多一格），這裡再接手那顆骰子的位置。 */
(function (G) {
  'use strict';
  const B = G.Battle3D.prototype, OZ = G.ARENA.OZ, sm = G.smooth, out = t => 1 - Math.pow(1 - t, 3), GOLD = '#ffd35a', rnd = (a, b) => a + Math.random() * (b - a);
  const SND = (n, o) => { if (G.ui && G.ui.sfx) G.ui.sfx(n, o); };
  /* 舉高的姿勢。at 是骰子停在哪裡：離中線多遠（往面向的那邊）、多高，都是身高的倍數 */
  const GRAB = { skeleton: { p: { armB: [-46, 6, -52], body: [-6], head: [-10] }, at: [.5, .98] } }, BIPED = { p: { armF: [-46, 0, -12], armB: [-50, 0, -12], head: [-8] }, at: [.4, 1], r: .5 }; /* 頭頂正上方是出招預告，所以舉在面前那一側 */
  const pose = n => GRAB[n.u.fig] || BIPED;

  class Loot {
    constructor(b) { this.b = b; this.m = new Map(); this.rest = []; this.t = 0; }
    of(uid) { return [...this.m.entries()].find(([, h]) => h.u === uid); }
    /* 骰子該在的螢幕位置和大小 */
    seat(h) { const n = this.b.n(h.u); if (!n) return h.last; if (n.u.def.prop) return h.last = this.b.palm(n, h); /* 骨手：握在掌心 */ const a = n.a, q = pose(n).at, H = a.height, p = [a.x + a.flip * (a.k[0] + H * q[0]), H * q[1] + a.lift + a.k[1] + Math.sin(this.t * 2.4) * .025, a.z + .3], s = this.b.st, c = s.project(p), d = s.project([p[0] + (pose(n).r || .62), p[1], p[2]]); h.p = p; return h.last = [c[0], c[1], Math.max(26, d[0] - c[0])]; }
    /* 從現在的位置沿著弧線飛到 to()，最後停好 */
    fly(D, from, to, sec, up) { return this.b.tween(sec, t => { const q = to(), e = sm(t); D.tx = null; D.x = G.lerp(from[0], q[0], e); D.y = G.lerp(from[1], q[1], e) - Math.sin(t * Math.PI) * up; D.s = G.lerp(from[2], q[2], e); D.alpha = D.ta = 1; D.z = 6; G.Dice.touch(); }, t => t); }
    update(dt) {
      this.t += dt; const st = this.b.st;
      for (const n of this.b.units.values()) { if (n.u.def.prop) continue; const on = !n.gone && this.of(n.u.uid), g = n.a.grab; if (!on && !g) continue; const H = g || (n.a.grab = { k: 0, p: pose(n).p, part: 'armF' }); H.k += ((on ? 1 : 0) - H.k) * Math.min(1, dt * 9); if (!on && H.k < .01) n.a.grab = null; }
      for (const [id, h] of this.m) {
        if (!G.Dice.has(id)) { this.m.delete(id); continue; } if (h.fly) continue; const D = G.Dice.get(id), q = this.seat(h); if (!q) continue; D.tx = null; [D.x, D.y, D.s] = q; D.ta = 1; D.glow = .3; D.dim = 0; D.z = 6; G.Dice.touch();
        /* 獻給誰，就一直有光點往他那邊飄 */
        const k = h.to && this.b.n(h.to); if (k && !k.gone && !this.b.reduce && Math.random() < dt * 9) { const a = h.p, T = G.fxAt(k.a, .74), v = T.map((x, i) => (x - a[i]) / .9); st.fx.add({ t: 'glow', p: a.slice(), v: [v[0], v[1] + .5, v[2]], g: 1.1, c: GOLD, s: .13, s1: .05, life: .9, a: .9 }); }
      }
    }
    /* 搶走：介面確定骰子已經在骰盤上了才叫這裡 */
    async grab(e) {
      const n = this.b.n(e.u), had = G.Dice.has(e.id) && G.Dice.get(e.id), from = had && [had.x, had.y, had.s]; if (!n || n.gone || !from) return; const D = had, h = { u: e.u, fly: 1 }; this.m.set(e.id, h); const hand = n.u.def.prop; if (hand) this.b.reach(n); else G.Anim.play(n.a, 'cast', { slow: .7 });
      const go = this.fly(D, from, () => this.seat(h) || from, .5, innerHeight * .1); if (!this.b.reduce) D.roll(D.face, { dur: .5, turns: 1.2, fx: 0, fy: 0 }); await go; h.fly = 0; if (hand) { D.glow = 0; await this.b.clutch(n); return; } D.glow = 1; this.b.fx.ring(h.p, GOLD, { s: .3, s1: 1.5, life: .35 }); this.b.fx.burst(h.p, [GOLD, '#fff3c0'], { n: 10, sp: 2.2, t: 'star', s: .16 }); await this.b.wait(.12);
    }
    /* 躺哪裡：在敵人這一側挑腳邊最空的地方，離倒下的位置越近越好。
       首領戰會一直有人補上來站他兩側，所以固定躺在首領腳前，頭朝外、腳交錯，和營火邊一樣。回傳 [位置, 頭朝哪邊] */
    bed(x0, me) {
      const F = this.b.living('foe').filter(n => !n.u.boss && n.home), tall = innerWidth / innerHeight < .95; if (!tall && this.b.living('foe').some(n => n.u.boss)) return [[3.55, 1], [2.8, -1]].map(q => [G.ARENA.OX + q[0], q[1]]).sort((p, q) => Math.abs(p[0] - x0) - Math.abs(q[0] - x0)).find(q => !this.rest.some(b => b !== me && Math.abs(b.bed - q[0]) < .5)) || [x0, 1];
      const lo = G.ARENA.OX + (tall ? -1.2 : 0), hi = G.ARENA.OX + (tall ? 1.6 : this.b.limit() - .5); let best = [1e9, x0];
      for (let x = lo; x <= hi + .01; x += .1) { let c = .1 * Math.abs(x - x0); for (const n of F) c += Math.max(0, 1.5 - Math.abs(x - n.home[0])) * 2; for (const b of this.rest) if (b !== me) c += Math.max(0, 1.5 - Math.abs(x - b.bed)); if (c < best[0]) best = [c, x]; }
      return [best[1], me ? me.flip : 1];
    }
    /* 又有人站上來：被佔到的先淡掉，換到空的地方再出現 */
    tidy() {
      for (const b of this.rest) { const x = this.bed(b.bed, b)[0], d = x - b.bed; if (Math.abs(d) < .35) continue; b.bed = x; const y = b.x + d; this.b.tween(.22, k => { b.alpha = 1 - k; }).then(() => { b.x = y; return this.b.tween(.3, k => { b.alpha = k; }); }); }
    }
    /* 骰子回到骰盤：介面放好新的一顆之後，讓它從原本的地方飛過去 */
    back(e, ui) {
      const h = this.m.get(e.id), D0 = h && G.Dice.has(e.id) && G.Dice.get(e.id); this.m.delete(e.id); const from = D0 && [D0.x, D0.y, D0.s]; const r = ui(); if (!from) return r; const D = G.Dice.get(e.id), home = D !== D0 || D.tx != null ? [D.x, D.y, D.s] : null;
      if (h.p) { this.b.fx.ring(h.p, '#8ff0a0', { s: .3, s1: 1.8, life: .4 }); this.b.fx.burst(h.p, [GOLD, '#c8ffd0'], { n: 14, sp: 3, t: 'star', s: .18 }); } SND('die_swap', { rate: 1.25 });
      if (home) this.fly(D, from, () => home, .5, innerHeight * .12).then(() => { D.at(home[0], home[1], home[2], 1); D.z = 0; G.Dice.touch(); if (this.b.on) SND('die_land', { vol: .6 }); });
      else { D.tx = null; this.fly(D, from, () => [innerWidth * .3, innerHeight * .8, from[2] * .7], .45, innerHeight * .08).then(() => { D.ta = 0; this.b.fx.after(.3, () => { if (!this.m.has(e.id)) G.Dice.drop(e.id); }); }); }
      return r;
    }
    /* 沒搶回來：在舉著的人手上碎掉 */
    spend(id) { const h = this.m.get(id); if (!h) return; this.m.delete(id); if (h.p) { this.b.fx.burst(h.p, [GOLD, '#ffffff', '#c8a040'], { t: 'shard', n: 16, sp: 3, s: .14, vr: 12, g: 8 }); SND('glass_crack', { vol: .5 }); } if (G.Dice.has(id)) { const D = G.Dice.get(id); D.ta = 0; D.glow = 0; this.b.fx.after(.35, () => { if (!this.m.has(id)) G.Dice.drop(id); }); } }
    clear(all) { for (const [id, h] of [...this.m]) { const n = this.b.n(h.u); if (!all && n && !n.gone && n.u.def.prop) continue; /* 骨手沒打碎就一直抓著 */ this.spend(id); } }
  }
  G.Loot = Loot;

  B.e_dieBack = async function (e) { const r = this.loot.back(e, () => this.on(e)); if (r && r.then) await r; };
  /* 獻給首領：一道光從骰子連過去，他身上亮起來 */
  B.e_tribute = async function (e) {
    const s = this.n(e.u), k = this.n(e.to), h = this.loot.m.get(e.id); if (!s || !k || !h) return this.on(e); h.to = e.to; this.look(s.a, k.a, .84); G.Anim.play(s.a, 'buff', { slow: .9 }); await this.wait(.18); const p = h.p || G.fxAt(s.a, 1), q = G.fxAt(k.a, .74);
    for (let i = 0; i < 14; i++) this.fx.after(i * .022, () => { const j = rnd(-.12, .12); this.fx.shoot([p[0], p[1] + j, p[2]], [q[0], q[1] + j * 2, q[2]], { t: 'glow', s: .3, dur: .3, c: i % 3 ? GOLD : '#fff3c0', core: i % 4 ? 0 : 1, trail: 1 }); }); SND('bless', { vol: .5 }); await this.wait(.36);
    G.Anim.play(k.a, 'buff'); k.a.flash = .5; k.a.flashC = [1, .82, .35]; k.a.sweep = -.5; this.fx.ring(q, GOLD, { s: .6, s1: 4.4, life: .5 }); this.fx.rune([k.a.x, .04, k.a.z], GOLD, { flat: 1, s: 2.6, life: .9 }); this.st.light([k.a.x, 1.6, k.a.z + 1], [2, 1.5, .5], 5, .8); const r = this.on(e); if (r && r.then) await r; await this.wait(.4); this.home();
  };
  B.e_tributeEnd = async function (e) {
    const k = this.n(e.to); if (e.back) { this.on(e); if (k && !k.gone) { G.Anim.play(k.a, 'hurt', { slow: 1.3 }); this.fx.burst(G.fxAt(k.a, .74), [GOLD, '#8a6a20'], { t: 'shard', n: 18, sp: 3.4, s: .16, vr: 12, g: 8 }); this.fx.ring(G.fxAt(k.a, .74), '#8ff0a0', { s: 2.2, s1: .4, life: .35 }); } await this.wait(.2); } else { this.loot.spend(e.id); this.on(e); await this.wait(.15); }
  };

  /* ---------- 骨兵 ---------- */
  /* 沒守夜：骨頭散一地，綠光把它們拉回來站好 */
  B.e_reform = async function (e) {
    const t = this.n(e.u); if (!t || t.gone) return this.on(e); const a = t.a, c = G.fxAt(a, .3); await this.finish(true); t.v.hp = e.hp; t.v.st = {}; this.wards.drop(t); this.fx.shatter(a, { dir: -a.flip, power: .7, mode: 'crush' }); a.hidden = true; SND('shatter', { pan: this.pan(a), vol: .7 }); await this.wait(.42);
    for (let i = 0; i < 26; i++) { const q = rnd(0, 6.28), r = rnd(1, 1.9), life = rnd(.32, .5), p = [c[0] + Math.cos(q) * r, rnd(.05, .5), c[2] + Math.sin(q) * .4], T = [a.x + rnd(-.3, .3), rnd(.2, 1) * a.height]; this.fx.add({ t: i % 3 ? 'shard' : 'glow', p, v: [(T[0] - p[0]) / life, (T[1] - p[1]) / life, 0], c: i % 3 ? a.chips[i % a.chips.length] : '#7dffa8', s: i % 3 ? .2 : .3, s1: .1, life, vr: rnd(-9, 9), add: i % 3 === 0 }); }
    await this.wait(.3); a.hidden = false; a.crack = this.crackOf(t); a.dissolve = 1; a.flashC = [.35, 1, .55]; const r = this.on(e); this.fx.ring([a.x, .05, a.z], '#7dffa8', { flat: 1, s: .4, s1: 2.6, life: .5 }); SND('summon', { pan: this.pan(a), vol: .6 }); G.Anim.play(a, 'buff', { slow: .8 }); await this.tween(.4, k => { a.dissolve = 1 - k; }); if (r && r.then) await r;
  };
  /* 守過夜：不碎，放下武器慢慢躺平，蓋上披風睡著，留在地上不再起來 */
  const BED = new Set(['helm', 'glow', 'back', 'kit', 'stone', 'lamp', 'flame']);
  B.lay = async function (t, e) {
    const a = t.a; t.gone = 1; t.v.hp = 0; this.wards.drop(t); this.unmark(e.u); await this.finish(true); a.flash = .35; a.flashC = [1, .92, .7]; G.Anim.play(a, 'down', { hold: 1, slow: 1.35 }); SND('foe_bone', { vol: .3, rate: .8, pan: this.pan(a) }); const r = this.on(e);
    const R = this.loot.rest; if (R.length > 1) { const q = R.shift(); this.tween(.6, k => { q.alpha = 1 - k; }).then(() => this.st.remove(q)); } /* 地上最多留兩個 */
    const x0 = a.x, [x, face] = this.loot.bed(x0), n = R.some(q => q.z > OZ + .2) ? 0 : 1, b = new G.Actor('p_vigil', { flip: face, scale: .72, dissolve: 1, flashC: [1, .85, .5] }); b.mute = BED; b.noShadow = false; const f = b.T.a.fig, off = (430 - f.w / 2) * G.PX * b.scale, z = a.z + (innerWidth / innerHeight < .95 ? .25 : Math.min(0, OZ + .1 + n % 2 * .22 - a.z)); await this.tween(.75, k => { a.x = G.lerp(x0, x, sm(k)); });
    b.bed = x; b.x = x - b.flip * off; b.z = z; b.back = .5; b.tint = [.66, .68, .68]; /* 比站著的暗，不搶眼 */ this.st.actors.push(b); this.loot.rest.push(b);
    for (let i = 0; i < 12; i++) this.fx.add({ t: 'glow', p: [a.x + rnd(-1, 1), rnd(.1, .5), a.z + .2], v: [0, rnd(.3, .7), 0], c: i % 2 ? '#ffd890' : '#bfffd0', s: .12, s1: .03, life: rnd(.9, 1.5), a: .8 }); this.st.light([a.x, .6, a.z + .9], [1.3, .95, .5], 3.4, 1.6);
    await this.tween(.45, k => { b.dissolve = 1 - k; a.alpha = 1 - k; }); this.st.remove(a); if (r && r.then) await r; await this.wait(.1);
  };
  const layout = B.layout; B.layout = function (now) { const q = layout.call(this, now); if (this.loot) this.loot.tidy(); return q; };
  const die = B.e_die; B.e_die = function (e) { const t = this.n(e.u); return e.laid && t && !t.gone && !t.u.boss ? this.lay(t, e) : die.call(this, e); };
  const setup = B.setup; B.setup = function (...a) { this.loot = new Loot(this); return setup.apply(this, a); };
  const tick = B.tick; B.tick = function (dt) { tick.call(this, dt); if (this.loot) this.loot.update(dt); };
  const round = B.e_round; B.e_round = function (e) { this.loot.clear(); return round.call(this, e); };
  const end = B.e_end; B.e_end = function (e) { this.loot.clear(1); return end.call(this, e); };
})(globalThis.G);
