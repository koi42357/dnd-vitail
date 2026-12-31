/* 沉眠地窖的打法：骨手、靈魂之火、起來、燈火變暗、鏽蝕。
   骨手的動作只有幾個數字：u 沉在地下多深（0～1）、f 每根手指彎多少（0 張開，1 剛好握住骰子）、hole 裂縫開多大、dip 往下壓多少；
   每一格畫面由 posed() 換成各部件的角度。骰子的位置在 palm()，角度和位置的來源是 G.BONEHAND（插圖檔）。
   事件的順序與欄位見 rules/combat.js 的 grab、drop */
(function (G) {
  'use strict';
  const B = G.Battle3D.prototype, OZ = G.ARENA.OZ, sm = G.smooth, rnd = (a, b) => a + Math.random() * (b - a), out = t => 1 - Math.pow(1 - t, 3), inn = t => t * t * t, back = t => 1 + 2.6 * Math.pow(t - 1, 3) + 1.6 * Math.pow(t - 1, 2);
  const COLD = '#2fe08a', PALE = '#b8ffd8', STONE = ['#6d7768', '#89937f', '#4b5447'], FING = ['thumb', 'index', 'middle', 'ringf', 'pinky'], HAND = new Set(['sleeve', 'wrist', 'palm', 'glow', ...FING, ...FING.map(f => f + '2')]);
  const SND = (n, o) => { if (G.ui && G.ui.sfx) G.ui.sfx(n, o); }, prop = n => n && n.u.def.prop && G.BONEHAND && n.a.fig === 'bonehand';

  /* ---------- 骨手 ---------- */
  const H = n => n.hand || (n.hand = { u: 0, f: [1, 1, 1, 1, 1], hole: 1, dip: 0, roll: 0, sq: 0, t: 0, held: 0 });
  B.posed = function (n, dt) {
    const h = H(n), Q = G.BONEHAND, A = n.a.add || (n.a.add = {}); h.t += dt; if (h.broken) h.broken += dt;
    /* 握著的時候，每隔兩秒多用力捏一下 */ const p = h.held ? (h.t % 2.3) / .5 : 9, sq = p < 1 ? Math.sin(Math.min(1, p * 2.2) * Math.PI / 2) * (p > .45 ? 1 - (p - .45) / .55 : 1) : 0;
    A.sleeve = [h.roll, 0, Q.under * h.u + h.dip + sq * 5]; A.palm = [h.roll * .6 - sq * 2.2];
    FING.forEach((id, i) => { const g = Q.grip[id], k = h.f[i] + sq * .13; A[id] = [g[0] * k]; A[id + '2'] = [g[1] * k]; });
    const s = Math.max(.001, h.hole); A.hole = [0, 0, 0, s, s]; A.rim = [0, 0, (1 - Math.min(1, s)) * 16, s, Math.min(1, s)]; n.a.cast = h.hole * (1 - h.u);
  };
  /* 掌心在螢幕上的位置，和骰子該有的大小（投影半徑的兩倍） */
  B.palm = function (n, h) { const [x, y, r] = G.BONEHAND.die, a = n.a, p = a.at('palm', x, y), s = this.st, q = n.hand && n.hand.broken; if (q) p[1] = Math.max(.24, p[1] - 5 * q * q); /* 手垮了，骰子掉到地上 */ const c = s.project(p), d = s.project([p[0] + r * G.PX * a.scale, p[1], p[2]]); if (h) h.p = p; return [c[0], c[1], (d[0] - c[0]) * 2]; };
  const pt = (n, x, y) => n.a.at('palm', x, y);
  B.grit = function (n, k) {
    const a = n.a; for (let i = 0; i < 16 * k; i++) this.fx.add({ t: 'shard', p: [a.x + rnd(-.5, .5), .06, a.z + rnd(0, .3)], v: [rnd(-2.2, 2.2), rnd(1.6, 4.4) * (.6 + k * .4), rnd(0, 1)], c: STONE[i % 3], s: rnd(.08, .2), s1: .06, life: rnd(.5, .9), g: 11, vr: rnd(-12, 12), add: false, floor: 1 });
    for (let i = 0; i < 8 * k; i++) this.fx.add({ t: 'smoke', p: [a.x + rnd(-.7, .7), .1, a.z + rnd(-.1, .35)], v: [rnd(-1.6, 1.6), rnd(.2, .7), 0], c: '#7d8574', s: .35, s1: 1.1, life: rnd(.5, .95), a: .4, add: false, drag: 2 });
  };
  /* 破土：石板先震一下裂開，手再一口氣竄出來，衝過頭一點才停住 */
  B.riseHand = async function (e) {
    const u = this.C.get(e.u); if (!u || this.units.has(e.u)) return this.on(e); await this.finish(); const n = this.addUnit(u); n.fresh = 1; if (!prop(n)) { this.layout(); this.frame(); return this.on(e); }
    const h = H(n), a = n.a; Object.assign(h, { u: 1, f: [.5, .5, .5, .5, .5], hole: 0 }); this.posed(n, 0); this.layout(); this.frame(); const k = this.n(u.mem && u.mem.by); if (k && !k.gone) G.Anim.play(k.a, 'cast', { slow: .9 });
    this.want.x = (a.x - this.base.x) * .4; this.want.zoom = .9; this.fx.ring([a.x, .05, a.z], COLD, { flat: 1, s: .3, s1: 2.2, life: .4, a: .7 }); this.grit(n, .5); this.shake(.22); await this.tween(.16, t => { h.hole = .55 * out(t); }, t => t); await this.wait(.12);
    this.grit(n, 1.2); this.shake(.5); this.st.light([a.x, .5, a.z + .8], [.35, 1.7, .9], 4.5, .7); for (let i = 0; i < 7; i++) this.fx.add({ t: 'flame', p: [a.x + rnd(-.45, .45), .1, a.z + .2], v: [0, rnd(1.4, 2.8), 0], c: i % 2 ? COLD : PALE, s: rnd(.3, .5), s1: .04, life: rnd(.3, .55) });
    this.tween(.2, t => { h.hole = .55 + .45 * back(t); }, t => t); this.tween(.16, t => { h.f = h.f.map(() => G.lerp(.5, -.35, t)); }); await this.tween(.2, t => { h.u = 1 - out(t); h.dip = -44 * t; h.roll = -5 * t; }, t => t); this.on(e);
    await this.tween(.22, t => { h.dip = -44 * (1 - t); h.roll = -5 * (1 - t); h.f = h.f.map(() => G.lerp(-.35, -.1, t)); }); this.home();
  };
  /* 骰子飛過來時手指張到最開，手迎上去一點 */
  B.reach = function (n) { const h = H(n), f = h.f.slice(); return this.tween(.4, t => { h.dip = -24 * t; h.roll = 4 * t; h.f = f.map(v => G.lerp(v, -.45, t)); }); };
  /* 抓緊：手指一下子扣住，整隻手連骰子往地面壓，再慢慢鬆回來 */
  B.clutch = async function (n) {
    const h = H(n), f = h.f.slice(), a = n.a; SND('hand_grab', { pan: this.pan(a) }); await this.tween(.07, t => { h.f = f.map(v => G.lerp(v, 1.22, t)); }, inn); const p = pt(n, 314, 214); h.held = 1; h.t = 0; this.shake(.34); this.fx.ring(p, PALE, { s: .5, s1: 1.7, life: .26, a: .8 }); this.fx.burst(p, [PALE, COLD, '#eadfbd'], { n: 12, sp: 3, t: 'star', s: .15 }); this.hitstop(.1, 60);
    await this.tween(.08, t => { h.dip = G.lerp(-24, 34, t); h.roll = G.lerp(4, 0, t); }, out); this.grit(n, .4); await this.tween(.3, t => { h.dip = 34 * (1 - t); h.f = h.f.map(() => G.lerp(1.22, 1, t)); });
  };
  /* 石板合起來，拿掉這隻手 */
  B.seal = function (n) { const h = H(n), s = h.hole; return this.tween(.45, t => { h.hole = s * (1 - t); }).then(() => this.st.remove(n.a)); };
  /* 打碎：骨頭四散，掌心的火噴出來再熄掉；裂縫還留著 */
  B.crumble = function (n, limp) {
    const h = H(n); if (h.broken) return; h.broken = .001; h.held = 0; const a = n.a, p = pt(n, 314, 260), by = n.hitBy || {}; this.fx.shatter(a, { skip: new Set(['hole', 'rim', 'glow']), mode: limp ? 'crush' : null, dir: by.dir || 1, power: limp ? 1 : .8, c: [.6, 1, .8] }); a.mute = HAND;
    this.fx.flash(p, COLD, .9, .16); this.st.light([p[0], p[1], p[2] + .8], [.5, 2, 1.1], 4.5, .5); for (let i = 0; i < 9; i++) this.fx.add({ t: 'flame', p: [p[0] + rnd(-.3, .3), p[1] + rnd(-.4, .3), p[2]], v: [rnd(-.8, .8), rnd(1, 2.4), 0], c: i % 2 ? COLD : PALE, s: rnd(.25, .5), s1: .04, life: rnd(.35, .6) });
    if (!limp) { this.shake(.45); this.hitstop(.06, 110); }
  };
  B.e_handRise = async function (e) { const r = this.on(e); if (r && r.then) await r; await this.wait(.12); };
  B.e_handBreak = async function (e) { const n = this.n(e.u); if (prop(n) && !n.gone) { this.crumble(n); const r = this.on(e); if (r && r.then) await r; await this.wait(.1); } else await this.on(e); };
  B.wilt = async function (n) { const h = H(n), f = h.f.slice(); h.held = 0; await this.tween(.16, t => { h.f = f.map(v => G.lerp(v, 1.3, t)); }); await this.tween(.2, t => { h.f = h.f.map(() => G.lerp(1.3, .1, t)); h.roll = 10 * t; }); this.crumble(n, 1); };
  B.e_handFall = async function (e) { const n = this.n(e.u); if (prop(n) && !n.gone && !H(n).broken) await this.wilt(n); const r = this.on(e); if (r && r.then) await r; };
  /* 墓王倒下：鏡頭先看手垮掉，再輪到他 */
  B.handsFirst = async function () { const L = this.living('foe').filter(n => prop(n) && !H(n).broken && this.C.get(n.u.uid).dead); if (!L.length) return; this.want.x = (L[0].a.x - this.base.x) * .5; this.want.zoom = .86; await this.wait(.12); await Promise.all(L.map(n => this.wilt(n))); await this.wait(.42); };
  /* 認出你們了：手指從小指開始，一根一根張開，把骰子托出來 */
  B.e_handOpen = async function (e) {
    const n = this.n(e.u); if (prop(n) && !n.gone) { const h = H(n); await this.finish(); h.held = 0; const go = this.on(e); await this.wait(.7); [4, 3, 2, 1, 0].forEach((i, j) => this.fx.after(j * .14, () => { const v = h.f[i]; this.tween(.34, t => { h.f[i] = G.lerp(v, -.3, t); }); })); this.tween(1.1, t => { h.dip = -26 * t; h.roll = -4 * t; }); const p = pt(n, 314, 214); this.st.light([p[0], p[1], p[2] + 1], [1.4, 1.05, .5], 4, 2); if (go && go.then) await go; } else await this.on(e);
  };
  const summon = B.e_summon, die = B.e_die, setup = B.setup, tick = B.tick, status = B.e_status, dmg = B.e_dmg, foeAct = B.e_foeAct;
  B.e_die = async function (e) {
    const n = this.n(e.u); if (!prop(n)) return die.call(this, e); if (n.gone) return e.by ? 0 : this.on(e); n.gone = 1; n.v.hp = 0; this.unmark(e.u); const h = H(n);
    if (e.by && !h.broken) this.crumble(n, 1); if (h.broken) { this.on(e); this.fx.after(.25, () => this.seal(n)); return; }
    /* 沒被打碎：慢慢縮回地下，石板合起來 */ this.on(e); const f = h.f.slice(), d = h.dip, r = h.roll; this.tween(.9, t => { h.u = t * t; h.dip = d * (1 - t); h.roll = r * (1 - t); h.f = f.map(v => G.lerp(v, .45, t)); }, t => t).then(() => { this.grit(n, .3); return this.seal(n); }); await this.wait(.45);
  };

  /* ---------- 起來 ---------- */
  /* 墓王舉起手，綠光貼著地面掃過整個戰場 */
  B.callUp = async function (k, ev) {
    ev.mute = 1; SND(ev.laid ? 'rise_laid' : 'rise_all'); await this.finish(); if (!k || k.gone) return; const a = k.a; this.dimW = .5; this.want.zoom = .92; G.Anim.play(a, 'cast', { slow: 1.1 }); await this.wait(.42); this.shake(.5);
    for (let i = 0; i < 3; i++) this.fx.after(i * .09, () => this.fx.ring([a.x, .05, a.z + .4], i ? COLD : PALE, { flat: 1, s: .6, s1: 11, life: .8, a: .9 })); this.st.light([a.x, .6, a.z + 1.6], [.5, 2.4, 1.3], 9, 1.2);
    for (let i = 0; i < 26; i++) this.fx.add({ t: 'flame', p: [a.x + rnd(-4, 2.4), .08, a.z + rnd(.2, 1.4)], v: [0, rnd(.8, 1.9), 0], c: i % 3 ? COLD : PALE, s: rnd(.2, .45), s1: .04, life: rnd(.5, .9), age: -rnd(0, .3) });
  };
  /* 散在地上的骨頭聚起來，由腳到頭站好 */
  B.riseBones = async function (e) {
    const u = this.C.get(e.u), n = this.addUnit(u); n.fresh = 1; const a = n.a; a.hidden = true; this.layout(); this.frame(); const col = a.chips; for (let i = 0; i < 10; i++) this.fx.add({ t: 'shard', p: [a.x + rnd(-.8, .8), .06, a.z + rnd(-.1, .3)], c: col[i % col.length], s: rnd(.14, .24), life: .34, rot: rnd(0, 6), add: false, hold: .9, fin: .2 }); SND('foe_bone', { pan: this.pan(a), vol: .5 });
    for (let i = 0; i < 30; i++) { const life = rnd(.3, .46), p = [a.x + rnd(-1.1, 1.1), rnd(.04, .2), a.z + rnd(-.1, .35)], T = [a.x + rnd(-.3, .3), rnd(.1, .95) * a.height]; this.fx.add({ t: i % 3 ? 'shard' : 'flame', p, v: [(T[0] - p[0]) / life, (T[1] - p[1]) / life, 0], c: i % 3 ? col[i % col.length] : COLD, s: i % 3 ? .2 : .34, s1: .1, life, vr: rnd(-10, 10), age: -T[1] * .06, add: i % 3 === 0 }); }
    await this.wait(.3); a.hidden = false; a.crack = this.crackOf(n); a.dissolve = 1; a.flashC = [.35, 1, .6]; this.on(e); this.st.light([a.x, .8, a.z + .9], [.35, 1.7, .9], 3.6, .6); const d = this.tween(.36, t => { a.dissolve = 1 - t; }); this.tween(.34, t => { a.k = [0, 0, 0, 1 + .12 * (1 - t), .55 + .45 * back(t), 0]; }, t => t).then(() => { a.k = [0, 0, 0, 1, 1, 0]; }); await d;
  };
  B.e_summon = async function (e, evs, i) {
    if (e.hand) return this.riseHand(e); const up = evs && evs.slice(i + 1).find(q => q.t === 'riseAll'); if (!up || !up.to.includes(e.u) || this.units.has(e.u)) return summon.call(this, e);
    if (!up.mute) await this.callUp(this.n(up.u), up); const go = this.riseBones(e); up.to[up.to.length - 1] === e.u ? await go : await this.wait(.2);
  };
  /* 守過夜：躺著的骨兵坐起來，左右聽一聽，又躺回去睡 */
  const SIT = { legF: -82, legB: -76, body: -6, armF: 26, armB: 18 };
  B.sitUp = async function (b, i) {
    const F = b.T.a.fig, x = b.x + (80 - F.w / 2) * G.PX * b.scale * b.flip, a = new G.Actor('skeleton', { flip: b.flip, scale: .8, x, z: b.z + .02, alpha: 0, back: .7 }); a.tint = [.8, .82, .8]; a.mute = new Set(['hair', 'cape', 'armB']); const hip = 150, mute = b.mute; a.idleAmp = .4; a.add = {}; const pose = k => { for (const id in SIT) a.add[id] = [SIT[id] * (id[0] === 'l' ? 1 : k)]; a.add.body = [-6 - 58 * (1 - k)]; a.lift = -hip * G.PX * a.scale; }; pose(0); this.st.actors.push(a); await this.wait(i * .16);
    this.tween(.22, t => { a.alpha = t; }); await this.wait(.12); b.mute = new Set([...(mute || []), 'front']); await this.tween(.42, pose, back); this.fx.after(.05, () => SND('foe_bone', { vol: .25, rate: 1.2 })); for (const r of [-14, 16, 0]) { const r0 = (a.add.head || [0])[0]; await this.tween(.22, t => { a.add.head = [G.lerp(r0, r, t)]; }); await this.wait(.2); }
    await this.tween(.6, t => pose(1 - t)); b.mute = mute; await this.tween(.22, t => { a.alpha = 1 - t; }); this.st.remove(a);
  };
  B.e_riseAll = async function (e) {
    if (e.laid) { await this.callUp(this.n(e.u), e); await this.wait(.3); const L = this.loot.rest.slice(-2); await Promise.all(L.map((b, i) => this.sitUp(b, i))); } const r = this.on(e); if (r && r.then) await r; if (!e.laid) await this.wait(.25); this.dimW = 1; this.home();
  };

  /* ---------- 靈魂之火 ---------- */
  G.FXT.soulflame = {
    go: (b, s, ts) => { const t = ts[0], a = [s.x + s.flip * .5, s.lift + s.height * .72, s.z + .35]; for (let i = 0; i < 9; i++) b.fx.add({ t: 'flame', p: [a[0] + rnd(-.6, .6), a[1] + rnd(-.5, .3), a[2]], v: [0, .5, 0], c: i % 2 ? COLD : PALE, s: .5, s1: .1, life: .2 }); [0, 1, 2].forEach(i => b.fx.after(.06 + i * .07, () => b.fx.shoot(a, G.fxAt(t, .35 + i * .14), { t: 'flame', s: .52 - i * .08, dur: .34, arc: [.5, -.25, .2][i], c: COLD, trail: 1, tt: 'flame', tc: COLD, tup: .6 }))); return .42; },
    hit: (b, s, t) => { const p = G.fxAt(t, .45); b.fx.flash(p, COLD, 1.5, .2); b.fx.ring(p, PALE, { s1: 2.2, life: .3 }); b.shake(.16); }
  };
  if (G.STRIKE) G.STRIKE.soulflame = { re: 'jab', die: 'void' };
  /* 點在身上：火從腳邊燒到胸口，不燒到臉；層數越多越旺 */
  G.AURA.soulfire = [15, (b, a) => { const n = b.n(a.uid), k = G.clamp((n && n.v.st.soulfire || 1) / 5, .2, 1), w = Math.random(); if (w > .45 + k * .55) return; b.fx.add({ t: 'flame', p: [a.x + rnd(-.42, .42), rnd(.04, a.height * (.18 + k * .3)), a.z + .26], v: [0, rnd(.6, 1.3), 0], c: w < .2 ? PALE : COLD, s: rnd(.2, .34) * (.8 + k * .6), s1: .04, life: rnd(.45, .7), a: .8 }); }];
  B.e_foeAct = function (e, evs, i) { const n = this.n(e.src), m = n && n.u.def.moves && n.u.def.moves[e.move]; if (m && m.adds && m.adds.soulfire && m.ranged && !m.show) m.show = { fx: 'soulflame' }; return foeAct.call(this, e, evs, i); };
  B.e_status = function (e) {
    const t = e.id === 'soulfire' && this.n(e.tg); if (t && !t.gone) { const a = t.a, q = (c, n, v, s) => { for (let i = 0; i < n; i++) this.fx.add({ t: 'flame', p: [a.x + rnd(-.5, .5), rnd(.04, .5), a.z + .28], v: [0, rnd(v * .6, v), 0], c: c[i % c.length], s: rnd(s * .7, s), s1: .04, life: rnd(.4, .75), age: -rnd(0, .15) }); };
      if (e.n > 0) { q([COLD, COLD, PALE], 18, 3, .55); this.fx.ring([a.x, .05, a.z + .1], COLD, { flat: 1, s: .4, s1: 2.6, life: .45 }); this.st.light([a.x, .8, a.z + .9], [.35, 1.7, .95], 3.8, .8); a.flash = .4; a.flashC = [.35, 1, .65]; }
      else if (!e.v) { /* 熄了：剩一縷煙；被治療熄掉的話多一圈暖光 */ for (let i = 0; i < 9; i++) this.fx.add({ t: 'smoke', p: [a.x + rnd(-.35, .35), rnd(.2, a.height * .5), a.z + .28], v: [0, rnd(.7, 1.3), 0], c: '#9fc8b4', s: .22, s1: .7, life: rnd(.7, 1.1), a: .35, add: false }); if (!e.n) this.fx.ring([a.x, .05, a.z + .1], '#ffe0a0', { flat: 1, s: 2.2, s1: .5, life: .4 }); } }
    return status.call(this, e);
  };

  /* ---------- 燈火 ---------- */
  /* 60 以上不變黑，60 到 10 一點一點加深 */ const gloom = v => G.clamp((60 - v) / 50, 0, 1);
  const GLIM = [1, .9, .74, .58];
  /* 莫倫手上那把火現在在哪裡；其他人沒有，就用身體前面一點 */
  const palmFire = a => { const q = a.T.a.parts.find(p => p.id === 'flame'), F = a.T.a.fig; if (!q || !q.pv) return G.fxAt(a, .35); const m = a.mats()('flame'), u = G.PX * a.scale, X = m[0] * q.pv[0] + m[2] * q.pv[1] + m[4], Y = m[1] * q.pv[0] + m[3] * q.pv[1] + m[5]; return [a.x + (X - F.w / 2) * u * a.flip, a.y + a.lift + ((F.gy || F.h) - Y) * u, a.z + .4]; };
  B.e_light = async function (e) {
    const box = document.querySelector('.blt'), Q = box && box.getBoundingClientRect(), fx = this.fx, seen = n => n && !n.gone && Q && Q.width;
    /* 畫面角落那盞燈籠，換算成角色 a 那個深度的位置 */
    const corner = (a, z) => { const o = this.st.project([a.x, 1, z]), x = this.st.project([a.x + 1, 1, z]), y = this.st.project([a.x, 2, z]); return [a.x + (Q.left + Q.height / 2 - o[0]) / (x[0] - o[0]), 1 + (Q.top + Q.height / 2 - o[1]) / (y[1] - o[1]), z]; };
    const blink = k => { if (!this.reduce && box.animate) box.animate([{ filter: 'brightness(1)' }, { filter: `brightness(${k})`, offset: .25 }, { filter: 'brightness(1)' }], { duration: 520 }); };
    const t = e.n < 0 && this.n(e.u);
    if (seen(t)) { /* 燒燈：燈籠裡的火一團一團落進他手上那把火，火吃進去就竄高。落在手上、不碰身體，才不會看成他被打 */
      const a = t.a, h = palmFire(a), from = corner(a, h[2]), N = Math.min(4, 1 + Math.round(-e.n / 4)); blink(.45); const follow = k => { const q = palmFire(a); h[0] = q[0]; h[1] = q[1]; h[2] = q[2]; if (k) fx.after(.03, () => follow(k - 1)); }; follow(26); /* 他正在舉手，落點跟著手走 */
      for (let i = 0; i < N; i++) fx.after(i * .09, () => { fx.shoot(from, h, { t: 'flame', s: .62, dur: .4, arc: .35 + i * .12, c: '#ffc46a', tt: 'glow', tc: '#ffd890', trail: 3 }); fx.after(.4, () => { const q = palmFire(a); fx.add({ t: 'flame', p: q, v: [0, 1.1, 0], c: '#a45aff', s: .5 + i * .12, s1: .1, life: .4, a: 1 }); fx.add({ t: 'glow', p: q, c: '#c08aff', s: .5, s1: 1.3, life: .3, a: .55 }); }); });
    }
    /* 收靈魂：先從倒下的怪物身上浮起來，再飛進角落的燈籠，燈籠收到才變亮 */
    const m = e.n > 0 && e.soul && this.n(e.soul);
    if (m && Q && Q.width) {
      const a = m.a, z = a.z + .4, y0 = Math.min(1.6, a.height * .5), up = [a.x, y0 + .75, z], to = corner(a, z), N = Math.min(6, 2 + Math.round(e.n / 3));
      fx.add({ t: 'skull', p: [a.x, y0, z], v: [0, 3, 0], c: '#d8a8ff', s: .4, s1: 1, life: .25, hold: .95 }); fx.add({ t: 'glow', p: [a.x, y0 + .3, z], v: [0, 1.6, 0], c: '#9a5aff', s: .8, s1: 1.8, life: .4, a: .6 });
      fx.after(.24, () => { fx.shoot(up, to, { t: 'skull', s: .95, dur: .5, arc: .5, c: '#d8a8ff', tc: '#ffd890', trail: 3 }); for (let i = 1; i < N; i++) fx.after(i * .05, () => fx.shoot([up[0] + rnd(-.4, .4), up[1] + rnd(-.5, .2), z], to, { t: 'glow', s: .34, dur: .5, arc: .4 + i * .2, c: '#d8a8ff', tc: '#ffd890', trail: 1 })); });
      await this.wait(.74); blink(2.4); fx.add({ t: 'glow', p: to, c: '#ffd890', s: .7, s1: 2.4, life: .45, a: .9 }); fx.ring(to, '#ffe0a0', { s: .2, s1: 1.5, life: .45 });
    }
    if (e.left != null) this.gloomW = gloom(e.left); if (e.dark != null) { const w = GLIM[e.dark] || 1; if (w < this.glimW) { /* 跨段：先整個暗掉再回到新的亮度 */ this.glimW = w * .45; this.fx.after(.45, () => { this.glimW = w; }); } else if (e.n > 0) this.glimW = w; } const r = this.on(e); if (r && r.then) await r; await this.wait(.08);
  };
  B.setup = function (C, run, o) { const r = setup.call(this, C, run, o); this.glim = this.glimW = GLIM[C.dark || 0] || 1; this.gloom = this.gloomW = gloom(run && run.light != null ? run.light - (C.lightLoss || 0) : 100); return r; };
  /* 打瞌睡：站著，刀垂在身後，頭一點一點往下掉，掉到底又抬起來睜一下眼；頭上的魂火變小 */
  B.nod = function (n, dt) {
    const a = n.a; if (!n.v.st.doze || a.dead) { if (n.nod != null) { n.nod = null; delete a.add; a.idleAmp = 1; } return; } if (n.nod == null) { n.nod = n.u.uid.length + n.u.slot * 1.7; a.idleAmp = .35; }
    n.nod += dt; const T = 3.4, t = n.nod % T / T, k = t < .78 ? Math.pow(t / .78, 1.6) : 1 - back(Math.min(1, (t - .78) / .16)), w = Math.sin(n.nod * .9) * 2; const o = t > .8 && t < .97 ? .8 : .08; n.eye = G.lerp(n.eye == null ? o : n.eye, o, Math.min(1, dt * 12)); a.add = { head: [12 + 24 * k], body: [5 + 5 * k + w], armF: [-122 - 5 * k], armB: [10 + 5 * k], eyes: [0, 0, 0, 1, n.eye], hair: [0, 0, 0, .5, .42] };
  };
  G.AURA.doze = [1.3, (b, a) => b.fx.add({ t: 'glow', p: [a.x + rnd(-.1, .3), a.height * .92, a.z + .2], v: [.18, .5, 0], c: '#b9c6ff', s: .12, s1: .34, life: 1.7, a: .55 })];
  B.tick = function (dt) { tick.call(this, dt); for (const n of this.units.values()) if (prop(n)) { if (!n.a.dead) this.posed(n, dt); } else if (n.u.def.reform) this.nod(n, dt); };
  /* 鏽劍砍中：掉鏽屑，帶一點毒的顏色 */
  B.e_dmg = function (e) { const c = this.cur, t = this.n(e.tg); if (c && c.foe && c.d && c.d.adds && c.d.adds.poison && t && e.n > 0 && !e.dot) this.fx.burst(G.fxAt(t.a, .52), ['#b8622a', '#7a4422', '#d08a3a', '#8fc24a'], { t: 'shard', n: 18, sp: 3.4, s: .13, vr: 14, g: 8, life: .8, add: false }); return dmg.call(this, e); };
})(globalThis.G);
