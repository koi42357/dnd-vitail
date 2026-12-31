/* 打法：每種攻擊的身體怎麼動。畫面上的光由 battlefx.js 的 G.FXT 負責，這裡負責「人」。
   G.STRIKE[特效名稱] = {
     way   怎麼接近、怎麼出手（G.WAY）。只有近戰會用到
     re    被打中的人怎麼反應（G.REACT）；沒寫就依傷害類型決定（G.REACT_BY）
     die   被這招打倒時怎麼碎（fx.js 的 BREAK）；沒寫就依傷害類型決定（G.BREAK_BY）
     sw    出手時的聲音（沒寫：近戰 whoosh、法術 cast）
     arc   武器揮過留下的光帶顏色；false＝不要光帶
     limb  光帶跟著哪個部位（預設拿武器的手；leg＝踢的那隻腳；tail＝尾巴）
     wide  光帶寬度佔武器長度的幾成（預設 .42）
     stop  命中瞬間定格幾毫秒
     push  命中瞬間鏡頭往前頂多少 }
   技能或怪物招式也可以直接寫 way、re、brk 蓋過這裡的 way、re、die。
   新增打法：在 G.WAY 或 G.REACT 加一個函式，再到 G.STRIKE 指定給某個特效名稱。 */
(function (G) {
  'use strict';
  const rnd = (a, b) => a + Math.random() * (b - a), sm = G.smooth, out = t => 1 - Math.pow(1 - t, 3), inn = t => t * t, lerp = G.lerp, PI = Math.PI, clamp = G.clamp;
  /* 很快到頂、再慢慢回來 */
  const pk = (t, p) => t < p ? Math.sin(t / p * PI / 2) : 1 - sm((t - p) / (1 - p));
  const REST = () => [0, 0, 0, 1, 1, 0];

  /* ---------- 武器尖端 ---------- */
  const TIP = new Map();
  /* 靜止姿勢下，手（或腳）這條肢體離關節最遠的一點，就是武器尖端 */
  const tipOf = (a, limb) => {
    const key = a.fig + ':' + (limb || 'arm'); if (TIP.has(key)) return TIP.get(key); const P = a.T.a.parts, F = a.T.a.fig, by = id => P.find(p => p.id === id);
    let root = limb === 'leg' ? by('legB') || by('legF') : limb === 'head' ? by('jaw') || by('head') : limb === 'tail' ? by('tail') : F.tip ? by(F.tip) : by('armF') || by('legFF') || by('head'); if (!root) { TIP.set(key, null); return null; }
    const under = p => { for (let q = p, n = 0; q && n < 9; q = by(q.par), n++) if (q === root) return true; return false; }; let best = null, d = 0; for (const p of P) if (under(p)) for (const q of p.shards) for (const v of q) { const l = Math.hypot(v[0] - root.pv[0], v[1] - root.pv[1]); if (l > d) { d = l; best = { id: p.id, x: v[0], y: v[1], root: root.id, rx: root.pv[0], ry: root.pv[1] }; } } TIP.set(key, best); return best;
  };
  G.weaponTip = tipOf;
  /* 武器光帶：[刀尖, 往握把方向 k 成的位置] */
  const blade = (a, limb, k) => () => { const T = tipOf(a, limb); if (!T || a.dead) return null; const M = a.mats(), t = a.at(T.id, T.x, T.y, M), r = a.at(T.root, T.rx, T.ry, M); return [t, t.map((v, i) => v + (r[i] - v) * (k || .42))]; };

  /* ---------- Battle3D 的共用動作 ---------- */
  Object.assign(G.Battle3D.prototype, {
    /* 走位：同一個角色同時只會有一段 */
    move(a, d, fn, ease) { const id = a.mv = (a.mv || 0) + 1; return this.tween(d, t => { if (a.mv === id) fn(t); }, ease || (t => t)); },
    /* 身體變形（受擊反應、蓄力…）：同一個角色同時只會有一段 */
    bend(a, d, fn) { const id = a.bn = (a.bn || 0) + 1, K = this.reduce ? .45 : 1; return this.tween(Math.max(.02, d), t => { if (a.bn !== id) return; if (t >= 1) { a.k = REST(); return; } const k = REST(); fn(t, k); if (K < 1) for (let i = 0; i < 5; i++) k[i] = i > 2 ? 1 + (k[i] - 1) * K : k[i] * K; a.k = k; }, t => t); },
    /* 殘影：把目前的姿勢留在原地淡出 */
    ghost(a, o) {
      o = o || {}; if (this.reduce || G.gfx.quality < .5) return null; const g = new G.Actor(a.fig, { S: a.S, x: a.x, y: a.y, z: a.z - .04, flip: a.flip, scale: a.scale, lift: a.lift, alpha: o.a || .5, noShadow: 1, ice: 9, crack: a.crack, seed: a.seed }); for (const k in a.pose) g.pose[k] = a.pose[k].slice(); g.root = a.root.slice(); g.k = a.k.slice(); g.flashC = G.art.color.hex2rgb(o.c || '#cfe4ff').map(v => v * .8); g.flash = 1; const f0 = o.f == null ? .5 : o.f, a0 = g.alpha; if (o.dx) g.x += o.dx; if (o.dy) g.lift += o.dy; if (o.flip) g.flip = o.flip; this.st.actors.push(g);
      this.tween(o.life || .26, t => { g.alpha = a0 * (1 - t); g.flash = f0; if (o.vx) g.x += o.vx * .016; if (t >= 1) this.st.remove(g); }, t => t); return g;
    },
    /* 移動時每隔一段距離留一個殘影 */
    echo(a, o) { const e = a.eco; if (e && this.t - e[2] < .4 && Math.hypot(a.x - e[0], a.lift - e[1]) < (o.gap || 1)) return; a.eco = [a.x, a.lift, this.t]; this.ghost(a, o); },
    /* 武器殘光：從現在起 delay 秒後開始，持續 on 秒 */
    arc(a, o) { if (G.gfx.quality < .35) return null; return this.fx.trail(o.reel ? () => a.reel === o.reel ? o.reel.blade(o.reel.t) : null : blade(a, o.limb, o.k), { age: -(o.delay || 0), on: o.on || .16, life: o.life || .2, c: o.c || '#dff0ff', c2: o.c2 || '#ffffff', a: o.a || .8 }); },
    /* 腳下揚塵 */
    puff(x, z, n, d) { for (let i = 0; i < (n || 5); i++) this.fx.add({ t: 'smoke', p: [x + rnd(-.25, .25), .1, z + rnd(0, .3)], v: [rnd(-1, 1) + (d || 0), rnd(.15, .6), 0], c: '#8a8070', s: .25, s1: .85, life: rnd(.35, .7), a: .34, add: false, drag: 2 }); },
    /* 受擊反應 */
    react(n, name, m, src, c) {
      const a = n.a, boss = n.u.boss; let R = G.REACT[name]; if (!R) R = G.REACT[name = 'jab']; if (boss && R.boss) R = G.REACT[R.boss]; m *= boss ? .5 : 1; const side = src && src !== a ? ((src.x - a.x) * a.flip >= 0 ? 1 : -1) : 1, st = { r: Math.random() < .5 ? -1 : 1, q: 0 };
      if (R.at) R.at(this, a, m, c, side); return this.bend(a, R.d * (.85 + .15 * m), (t, k) => { R.f(t, k, m, a, this, st); k[0] *= side; k[2] *= side; });
    },
    /* 收招後回到原位 */
    goHome(n, how) {
      const a = n.a, [hx, hz] = n.home, x0 = a.x, z0 = a.z, f = n.side === 'hero' ? 1 : -1, go = (t, h) => { a.x = lerp(x0, hx, t); a.z = lerp(z0, hz, t); a.lift = h; };
      if (how === 'smoke') { this.smoke(a); a.alpha = .02; a.flip = f; a.x = hx; a.z = hz; a.lift = 0; this.fx.after(.05, () => this.smoke(a, .7)); a.mv = (a.mv || 0) + 1; return; }
      a.flip = f; if (how === 'flip') { this.bend(a, .36, (t, k) => { k[2] = -360 * sm(t); k[5] = .48; k[4] = 1 - .1 * Math.sin(t * PI); }); return this.move(a, .36, t => go(sm(t), Math.sin(t * PI) * .95)); }
      if (how === 'reel') { for (const q of n.yield || []) if (!q.gone) { const x = q.a.x, z = q.a.z; if (Math.abs(x - q.home[0]) > .02) this.move(q.a, .27, t => { q.a.x = lerp(x, q.home[0], sm(t)); q.a.z = lerp(z, q.home[1], t); q.a.lift = Math.sin(t * PI) * (this.reduce ? 0 : .07); }); } n.yield = null; this.fx.after(.27, () => this.puff(hx, hz, 5)); return this.move(a, .27, t => go(sm(t), Math.sin(t * PI) * (this.reduce ? .06 : .26))); }
      if (how === 'spin') return this.move(a, .26, t => go(out(t), 0));
      return this.move(a, .26, t => go(out(t), Math.sin(out(t) * PI) * .16));
    },
    smoke(a, k) { k = k || 1; for (let i = 0; i < 13 * k; i++) this.fx.add({ t: 'smoke', p: [a.x + rnd(-.4, .4), rnd(.05, a.height * .9), a.z + rnd(.1, .4)], v: [rnd(-1.2, 1.2), rnd(0, .9), 0], c: i % 3 ? '#4a4a66' : '#2c2c40', s: rnd(.4, .7), s1: rnd(1.1, 1.8), life: rnd(.4, .85), a: .8 * k, add: false, drag: 2.4, vr: rnd(-2, 2) }); }
  });

  /* ---------- 怎麼接近 ----------
     c：{a 自己, s 自己的單位, T 第一個目標, all 全部目標, hit 命中時間, dur 動作長度, d 朝向(1 往右), x0,z0 起點, tx,tz 貼身位置, reach 貼身距離, big, far}
     負責在 hit 秒的時候把人帶到 tx；可以設定 c.ret（怎麼回來）、c.on（光帶何時開始，相對命中） */
  const at = (c, u, x) => { c.a.x = lerp(c.x0, x == null ? c.tx : x, u); c.a.z = lerp(c.z0, c.tz, u); };
  const W = G.WAY = {
    /* 逐格動畫（reel.js）：先蹲、往前跳一步落地，剩下的重心都畫在每一張裡，不再另外壓扁或傾斜 */
    reel(B, c) {
      const r = c.a.reel, [T0, T1] = r.d.hop, d = c.d, tx = c.T.a.x - d * (r.reach + (r.d.gap || 0) - .12 - (c.big && c.T.u.boss ? c.T.w * .2 : 0)); let x1 = d > 0 ? Math.max(c.x0, tx) : Math.min(c.x0, tx);
      /* 前面有隊友：落在他們前方的空地上。先往目標多靠近一點，還不夠就請他們往他空出來的位子退，收招時再走回來 */
      const pals = B.living(c.s.side).filter(n => n !== c.s && (n.home[0] - c.s.home[0]) * d > 0), lead = pals.length ? Math.max(...pals.map(n => n.home[0] * d)) * d : null;
      if (lead != null) { const lack = () => (r.d.room || 1.96) - (x1 - lead) * d; /* 斧頭往後舉要這麼寬才不會掃到臉 */ x1 += d * clamp(lack(), 0, .4); const back = clamp(lack(), 0, 1.5); c.s.yield = pals; for (const n of pals) { const x = n.a.x, to = n.home[0] - d * back, z = n.a.z; if (back > .05) B.move(n.a, Math.max(.22, T1), t => { n.a.x = lerp(x, to, sm(t)); n.a.z = lerp(z, n.home[1], t); n.a.lift = Math.sin(t * PI) * (B.reduce ? 0 : .07); }); } }
      const far = Math.min(1, Math.abs(x1 - c.x0) / 1.5), h = (B.reduce ? .1 : .5) * (.4 + .6 * far) * (r.d.lift == null ? 1 : r.d.lift);
      c.tz = Math.max(c.tz, ...B.living(c.s.side).filter(n => n !== c.s && Math.abs(n.home[0] - x1) < 2.2).map(n => n.home[1] + .32));
      B.move(c.a, T1, t => { const s = t * T1, u = clamp((s - T0) / (T1 - T0), 0, 1); at(c, u, x1); c.a.lift = h * Math.sin(u * PI); });
      B.fx.after(T0, () => B.puff(c.x0, c.z0, 5)); B.fx.after(T1, () => { B.puff(x1, c.tz, 8); B.shake(.16); }); c.on = [-.09, .22]; c.ret = 'reel';
      /* 砍穿之後斧頭砸到地上，比命中輕一點 */
      if (r.d.ground) B.fx.after(r.d.ground, () => { if (c.a.reel !== r) return; const p = r.blade(r.t)[0]; B.puff(p[0], c.tz, 9, c.d * .6); B.shake(.3); });
    },
    /* 小跑上前（預設） */
    step: (B, c) => B.move(c.a, Math.max(.12, c.hit * .82), t => { at(c, inn(t)); c.a.lift = Math.sin(t * PI) * .12; }),
    /* 居合：拉開架勢 → 一步掠過，人停在對手背後 */
    pass(B, c) {
      const T0 = c.hit * .62, T1 = c.hit - T0, T2 = .1, D = T0 + T1 + T2, b = c.x0 - c.d * .3, end = c.T.a.x + c.d * c.reach * .95; 
      B.move(c.a, D, t => { const s = t * D; if (s < T0) { c.a.x = lerp(c.x0, b, sm(s / T0)); return; } if (s < c.hit) { const u = inn((s - T0) / T1); c.a.x = lerp(b, c.tx + c.d * .2, u); c.a.z = lerp(c.z0, c.tz + .2, u); } else { c.a.x = lerp(c.tx + c.d * .2, end, out((s - c.hit) / T2)); } if (s > T0) B.echo(c.a, { c: c.c, a: .42, life: .24 }); });
      B.bend(c.a, D + .06, (t, k) => { const s = t * (D + .06); if (s < T0) { const u = sm(s / T0); k[4] = 1 - .07 * u; k[3] = 1 + .03 * u; k[2] = -5 * u; } else { const u = Math.min(1, (s - T0) / T1); k[2] = lerp(-5, 9, u) * (1 - Math.max(0, (s - c.hit) / .16)); k[3] = 1 + .1 * Math.sin(u * PI); } });
      B.puff(c.x0, c.z0, 4, -c.d); c.ret = 'hop';
    },
    /* 突刺：往後拉弓 → 一直線刺進去 → 停住 */
    thrust(B, c) {
      const T0 = c.hit * .68, b = c.x0 - c.d * .42, tx = c.tx - c.d * .12; 
      B.move(c.a, c.hit, t => { const s = t * c.hit; if (s < T0) c.a.x = lerp(c.x0, b, sm(s / T0)); else { const u = Math.pow((s - T0) / (c.hit - T0), 1.6); c.a.x = lerp(b, tx, u); c.a.z = lerp(c.z0, c.tz, u); B.echo(c.a, { c: c.c, a: .3, life: .16 }); } });
      B.bend(c.a, c.hit + .22, (t, k) => { const s = t * (c.hit + .22); if (s < T0) { const u = sm(s / T0); k[4] = 1 - .09 * u; k[3] = 1 - .04 * u; } else { const u = Math.min(1, (s - T0) / (c.hit - T0)), v = Math.max(0, (s - c.hit) / .22); k[3] = 1 + .16 * u * (1 - v); k[4] = 1 - .07 * u * (1 - v); } });
    },
    /* 花劍：小碎步、小碎步、長弓步 */
    fence(B, c) {
      const T0 = c.hit * .72, m = lerp(c.x0, c.tx, .5), tx = c.tx - c.d * .3; B.move(c.a, c.hit, t => { const s = t * c.hit; if (s < T0) { const u = s / T0, q = u * 2 % 1, i = Math.floor(u * 2); c.a.x = lerp(lerp(c.x0, m, i / 2), lerp(c.x0, m, (i + 1) / 2), sm(q)); c.a.z = lerp(c.z0, c.tz, u * .6); c.a.lift = Math.sin(q * PI) * .07; } else { const u = out((s - T0) / (c.hit - T0)); c.a.x = lerp(m, tx, u); c.a.z = lerp(lerp(c.z0, c.tz, .6), c.tz, u); c.a.lift = 0; } });
      B.bend(c.a, c.hit + .2, (t, k) => { const s = t * (c.hit + .2), u = clamp((s - T0) / (c.hit - T0), 0, 1), v = Math.max(0, (s - c.hit) / .2); k[3] = 1 + .12 * u * (1 - v); k[4] = 1 - .08 * u * (1 - v); });
    },
    /* 躍起下砸 */
    leap(B, c) {
      const T0 = Math.max(c.hit * .34, c.hit - .4), h = c.big ? .8 : .62; B.move(c.a, c.hit, t => { const s = t * c.hit; if (s < T0) return; const u = (s - T0) / (c.hit - T0); at(c, sm(Math.min(1, u * 1.12))); c.a.lift = h * Math.sin(Math.pow(u, .72) * PI); if (u > .55) B.echo(c.a, { c: c.c, a: .32, life: .18 }); });
      B.bend(c.a, c.hit + .26, (t, k) => { const s = t * (c.hit + .26); if (s < T0) { const u = Math.sin(s / T0 * PI * .5); k[4] = 1 - .17 * u; k[3] = 1 + .09 * u; } else if (s < c.hit) { const u = (s - T0) / (c.hit - T0); k[4] = 1 + .1 * Math.sin(u * PI); k[2] = lerp(-15, 12, sm(u)); k[5] = .5; } else { const v = (s - c.hit) / .26; k[4] = 1 - .2 * (1 - v) * Math.cos(v * PI * 1.5); k[3] = 1 + .14 * (1 - v) * Math.cos(v * PI * 1.5); } });
      B.fx.after(T0, () => B.puff(c.x0, c.z0, 6)); B.fx.after(c.hit, () => B.puff(c.tx, c.tz, 7)); c.ret = 'hop';
    },
    /* 沉重地踏上前，整個身體扭過去揮 */
    swing(B, c) {
      B.move(c.a, c.hit * .94, t => { at(c, sm(t)); c.a.lift = Math.abs(Math.sin(t * PI * 2)) * .06; }); B.fx.after(c.hit * .47, () => B.puff((c.x0 + c.tx) / 2, c.tz, 3)); B.fx.after(c.hit * .92, () => B.puff(c.tx, c.tz, 4));
      B.bend(c.a, c.hit + .3, (t, k) => { const s = t * (c.hit + .3), u = s / c.hit; if (u < .72) { const q = sm(u / .72); k[2] = -11 * q; k[3] = 1 - .04 * q; } else if (u < 1) { const q = inn((u - .72) / .28); k[2] = lerp(-11, 13, q); k[3] = 1 + .08 * q; } else { const v = (s - c.hit) / .3; k[2] = 13 * (1 - sm(v)); k[3] = 1 + .08 * (1 - v); } });
    },
    /* 用身體撞上去（盾擊、衝撞） */
    ram(B, c) {
      const T0 = c.hit * .5, b = c.x0 - c.d * .25; B.move(c.a, c.hit, t => { const s = t * c.hit; if (s < T0) c.a.x = lerp(c.x0, b, sm(s / T0)); else { const u = inn((s - T0) / (c.hit - T0)); c.a.x = lerp(b, c.tx + c.d * .16, u); c.a.z = lerp(c.z0, c.tz, u); if (Math.random() < .4) B.puff(c.a.x - c.d * .4, c.a.z, 1, -c.d); } });
      B.bend(c.a, c.hit + .26, (t, k) => { const s = t * (c.hit + .26), u = clamp((s - T0) / (c.hit - T0), 0, 1), v = Math.max(0, (s - c.hit) / .26); k[2] = s < T0 ? -6 * sm(s / T0) : lerp(-6, 15, u) * (1 - v); k[3] = 1 + (s > c.hit ? -.1 * (1 - v) : .05 * u); });
    },
    /* 貼地滑進去掃腿 */
    low(B, c) {
      const T0 = c.hit * .4; B.move(c.a, c.hit + .12, t => { const s = t * (c.hit + .12); if (s < T0) return; const u = Math.min(1, (s - T0) / (c.hit - T0)), v = Math.max(0, (s - c.hit) / .12); at(c, inn(u) * .92 + u * .08); c.a.x += c.d * .34 * out(v); if (Math.random() < .5) B.puff(c.a.x + c.d * .3, c.a.z, 1, -c.d * 1.4); });
      B.bend(c.a, c.hit + .34, (t, k) => { const s = t * (c.hit + .34), u = s < T0 ? sm(s / T0) * .6 : s < c.hit + .1 ? 1 : 1 - sm((s - c.hit - .1) / .24); k[4] = 1 - .3 * u; k[3] = 1 + .16 * u; k[2] = -13 * (s < T0 ? 0 : u); });
    },
    /* 貼身連步 */
    rush(B, c) {
      const m = lerp(c.x0, c.tx, .55), tx = c.tx + c.d * .2; B.move(c.a, c.hit * .9, t => { if (t < .5) { const u = out(t * 2); c.a.x = lerp(c.x0, m, u); c.a.z = lerp(c.z0, c.tz + .22, u); } else { const u = out(t * 2 - 1); c.a.x = lerp(m, tx, u); c.a.z = lerp(c.tz + .22, c.tz, u); } c.a.lift = Math.abs(Math.sin(t * PI * 2)) * .05; B.echo(c.a, { c: c.c, a: .34, life: .2 }); });
      B.bend(c.a, c.hit + .14, (t, k) => { k[4] = 1 - .06 * Math.sin(t * PI); k[3] = 1 + .07 * Math.sin(t * PI); });
    },
    /* 打空氣般的殘影連打：每一下都換位置（後續由 hop 接手） */
    phantom(B, c) { W.rush(B, c); c.hop = (B2, i) => { const a = c.a, T = c.T.a, q = i % 2 ? 1 : -1; B2.ghost(a, { c: c.c, a: .55, life: .3 }); B2.ghost(a, { c: c.c, a: .3, life: .24, dx: -c.d * rnd(.15, .4), dy: rnd(.1, .4) }); const x0 = a.x, x1 = c.tx + c.d * rnd(.02, .34), l0 = a.lift, l1 = q > 0 ? rnd(.12, .34) : 0; B2.move(a, .09, t => { a.x = lerp(x0, x1, out(t)); a.lift = lerp(l0, l1, out(t)); a.z = T.z + .12 + q * .1; }); }; },
    /* 飛踢：蹬地、身體打平飛過去，踢完借力後空翻回來 */
    fly(B, c) {
      const T0 = c.hit * .36, h = c.far ? .85 : .5; B.move(c.a, c.hit, t => { const s = t * c.hit; if (s < T0) return; const u = (s - T0) / (c.hit - T0); at(c, u); c.a.x += c.d * .12 * u; c.a.lift = c.far ? h * Math.sin(Math.pow(u, .62) * PI * .82) : h * out(u); B.echo(c.a, { c: c.c, a: .36, life: .2 }); });
      B.bend(c.a, c.hit + .12, (t, k) => { const s = t * (c.hit + .12); if (s < T0) { const u = Math.sin(s / T0 * PI * .5); k[4] = 1 - .2 * u; k[3] = 1 + .1 * u; } else { const u = Math.min(1, (s - T0) / (c.hit - T0)); k[2] = c.far ? lerp(-14, 26, u) : -10 * u; k[5] = .5; k[3] = 1 + .06 * u; } });
      B.fx.after(T0, () => B.puff(c.x0, c.z0, 6, -c.d)); c.ret = 'flip';
    },
    /* 背刺：化成煙消失，從背後冒出來 */
    shadow(B, c) {
      const a = c.a, T = c.T, back = !T.u.boss, T0 = c.hit * .3, x1 = back ? T.a.x + c.d * Math.max(.72, c.reach * .8) : c.tx, f0 = a.flip; let st = 0;
      B.move(a, c.hit, t => { const s = t * c.hit; if (s >= T0 && !st) { st = 1; B.smoke(a); a.alpha = .02; a.x = x1; a.z = c.tz + .06; if (back) a.flip = -f0; } if (st) { const u = clamp((s - T0) / (c.hit - T0), 0, 1); a.alpha = u < .35 ? .02 : Math.min(1, (u - .35) * 2.6); a.x = x1 + a.flip * -1 * .22 * (1 - inn(u)); if (st === 1 && u > .3) { st = 2; B.smoke(a, .6); } } });
      c.ret = 'smoke';
    },
    /* 橫掃：從第一個敵人面前一路斬到最後一個 */
    across(B, c) {
      const xs = c.all.map(n => n.a.x), x1 = (c.d > 0 ? Math.max(...xs) : Math.min(...xs)) + c.d * c.reach * .55, T2 = .1 + .09 * c.all.length, D = c.hit + T2, z = Math.max(...c.all.map(n => n.a.z)) + .34; 
      B.move(c.a, D, t => { const s = t * D; if (s < c.hit) { const u = inn(s / c.hit); c.a.x = lerp(c.x0, c.tx, u); c.a.z = lerp(c.z0, z, u); } else { c.a.x = lerp(c.tx, x1, sm((s - c.hit) / T2)); B.echo(c.a, { c: c.c, a: .4, life: .24 }); } });
      B.bend(c.a, D + .1, (t, k) => { const s = t * (D + .1), u = clamp((s - c.hit * .8) / (D - c.hit * .8), 0, 1); k[2] = 12 * Math.sin(u * PI); k[3] = 1 + .08 * Math.sin(u * PI); }); c.on = [-.08, T2 + .1];
    },
    /* 旋風：像陀螺一樣轉進敵群 */
    spin(B, c) {
      const xs = c.all.map(n => n.a.x), xa = Math.min(...xs), xb = Math.max(...xs), x1 = c.all.length > 1 ? (xa + xb) / 2 : c.tx + c.d * .3, T2 = .16 + .1 * c.all.length, D = c.hit + T2, z = Math.max(...c.all.map(n => n.a.z)) + .36, T0 = c.hit * .45;
      B.move(c.a, D, t => { const s = t * D, u = Math.min(1, s / (c.hit + T2 * .5)); c.a.x = lerp(c.x0, x1, sm(u)); c.a.z = lerp(c.z0, z, sm(u)); if (Math.random() < .5 && s > T0) B.puff(c.a.x, c.a.z, 1); });
      B.bend(c.a, D + .04, (t, k) => { const s = t * (D + .04); if (s < T0) { k[4] = 1 - .08 * Math.sin(s / T0 * PI / 2); k[2] = -8 * s / T0; return; } const w = Math.cos((s - T0) / (D + .04 - T0) * PI * 2 * Math.round(2 + c.all.length * .5)); k[3] = Math.abs(w) < .16 ? (w < 0 ? -.16 : .16) : w; k[2] = 5 * Math.sin(s * 40); }); c.on = [-c.hit + T0, T2 + c.hit - T0]; c.ret = 'spin';
    },
    /* 獸類：伏低、撲上去 */
    pounce(B, c) {
      const T0 = c.hit * .46; B.move(c.a, c.hit, t => { const s = t * c.hit; if (s < T0) { c.a.x = c.x0 - c.d * .22 * sm(s / T0); return; } const u = (s - T0) / (c.hit - T0); c.a.x = lerp(c.x0 - c.d * .22, c.tx + c.d * .12, u); c.a.z = lerp(c.z0, c.tz, u); c.a.lift = .62 * Math.sin(u * PI * .86); });
      B.bend(c.a, c.hit + .2, (t, k) => { const s = t * (c.hit + .2); if (s < T0) { const u = sm(s / T0); k[4] = 1 - .16 * u; k[3] = 1 + .08 * u; } else { const u = Math.min(1, (s - T0) / (c.hit - T0)), v = Math.max(0, (s - c.hit) / .2); k[2] = lerp(-16, 10, u) * (1 - v); k[5] = .35; k[3] = 1 + .06 * Math.sin(u * PI); } });
      B.fx.after(T0, () => B.puff(c.x0, c.z0, 5, -c.d));
    },
    /* 俯衝：飛到畫面上方再斜斜砸下來 */
    dive(B, c) {
      const T0 = c.hit * .62; B.move(c.a, c.hit, t => { const s = t * c.hit; if (s < T0) { const u = sm(s / T0); c.a.lift = 1.2 * u; c.a.x = c.x0 - c.d * .3 * u; } else { const u = inn((s - T0) / (c.hit - T0)); c.a.x = lerp(c.x0 - c.d * .3, c.tx, u); c.a.z = lerp(c.z0, c.tz, u); c.a.lift = 1.2 * (1 - u); B.echo(c.a, { c: c.c, a: .34, life: .2 }); } });
      B.bend(c.a, c.hit + .2, (t, k) => { const s = t * (c.hit + .2); k[5] = .5; if (s < T0) k[2] = -12 * sm(s / T0); else { const u = Math.min(1, (s - T0) / (c.hit - T0)), v = Math.max(0, (s - c.hit) / .2); k[2] = lerp(-12, 34, u) * (1 - v); } }); B.fx.after(c.hit, () => B.puff(c.tx, c.tz, 6));
    },
    /* 原地跺地 */
    stomp(B, c) {
      const T0 = c.hit * .4; B.move(c.a, c.hit, t => { const s = t * c.hit, u = clamp((s - T0) / (c.hit - T0), 0, 1); c.a.lift = .85 * Math.sin(Math.pow(u, .7) * PI); c.a.x = c.x0 + c.d * .5 * sm(u); }); B.bend(c.a, c.hit + .28, (t, k) => { const s = t * (c.hit + .28); if (s < T0) { const u = Math.sin(s / T0 * PI * .5); k[4] = 1 - .16 * u; k[3] = 1 + .1 * u; } else if (s >= c.hit) { const v = (s - c.hit) / .28; k[4] = 1 - .2 * (1 - v) * Math.cos(v * 5); k[3] = 1 + .14 * (1 - v) * Math.cos(v * 5); } });
    },
    /* 留在原地出手（鞭子、長舌、紮根的怪物） */
    stay: (B, c) => B.move(c.a, c.hit, t => { c.a.x = c.x0 + c.d * .28 * (t < .6 ? -.5 * sm(t / .6) : lerp(-.5, 1, inn((t - .6) / .4))); }),
    /* 首領轉身甩尾：要靠得夠近，尾巴才掃得到人 */
    lash: (B, c) => B.move(c.a, c.hit, t => { const u = sm(t); c.a.x = lerp(c.x0, c.x0 + clamp(c.tx - c.x0, -1.7, 1.7), u); c.a.z = lerp(c.z0, c.z0 + 1.35, u); }),
    /* 首領：只往前探身 */
    lean: (B, c) => B.move(c.a, Math.max(.12, c.hit * .82), t => { c.a.x = lerp(c.x0, c.x0 + clamp(c.tx - c.x0, -1.1, 1.1), inn(t)); })
  };

  /* ---------- 被打中的反應 ----------
     f(t 0~1, k 變形, m 強度, a, B, st)；k＝[前後（負數是被推開）, 高低, 傾斜（負數是往後仰）, 寬, 高, 支點高度]
     hurt:0 不播一般的縮身動作；boss 首領改用哪一種；at 開始時執行一次 */
  const tint = (a, c, v) => { a.flashC = c; a.flash = Math.max(v, 0); };
  G.REACT = {
    cut: { d: .36, f(t, k, m) { k[0] = -.2 * m * pk(t, .16); k[2] = -8 * m * pk(t, .16); } },
    pierce: { d: .52, hurt: 0, f(t, k, m) { if (t < .4) { k[0] = .05 + Math.sin(t * 160) * .012; k[2] = -4 * m; k[4] = .97; } else { const u = pk((t - .4) / .6, .22); k[0] = -.34 * m * u; k[2] = -9 * m * u; } } },
    crush: { d: .52, hurt: 0, boss: 'jab', f(t, k, m) { const s = Math.cos(t * PI * 3.1) * Math.pow(1 - t, 1.7) * Math.min(1.25, m); k[4] = 1 - .42 * s; k[3] = 1 + .32 * s; } },
    knock: { d: .62, boss: 'jab', f(t, k, m) { k[0] = -.86 * m * pk(t, .26); k[2] = -16 * m * pk(t, .2); k[1] = .14 * m * Math.sin(Math.min(1, t / .34) * PI); }, at(B, a) { for (let i = 0; i < 4; i++) B.fx.after(.05 + i * .04, () => B.puff(a.x + a.flip * a.k[0], a.z, 1)); } },
    jab: { d: .24, f(t, k, m) { k[0] = -.17 * m * pk(t, .2); k[2] = -6 * m * pk(t, .2); } },
    launch: { d: .78, hurt: 1.5, boss: 'jab', f(t, k, m) { const u = Math.min(1, t / .66); k[1] = m * .95 * 4 * u * (1 - u) + (t > .66 ? .1 * Math.sin((t - .66) / .34 * PI) : 0); k[0] = -.5 * m * pk(t, .55); k[2] = -40 * m * Math.sin(u * PI) ; k[5] = .5; }, at(B, a) { B.fx.after(.5, () => B.puff(a.x, a.z, 6)); } },
    topple: { d: .98, hurt: 0, boss: 'jab', f(t, k, m) { const r = t < .2 ? inn(t / .2) : t < .66 ? 1 : 1 - sm((t - .66) / .34); k[2] = 82 * r; k[1] = (t < .2 ? .24 * Math.sin(t / .2 * PI) : 0) + .02; k[0] = -.35 * r; }, at(B, a) { B.fx.after(.19, () => { B.puff(a.x + a.flip * .5, a.z, 9); B.shake(.3); }); } },
    shove: { d: .5, f(t, k, m) { k[0] = -.55 * m * pk(t, .3); k[2] = -15 * m * pk(t, .24); } },
    juggle: { d: .17, hurt: 0, f(t, k, m, a, B, st) { const u = pk(t, .3); k[0] = -.12 * m * u; k[1] = .07 * m * u; k[2] = st.r * 10 * m * u; } },
    yank: { d: .52, f(t, k, m) { k[0] = .62 * m * pk(t, .26); k[2] = 14 * m * pk(t, .2); k[1] = .1 * m * Math.sin(Math.min(1, t / .5) * PI); } },
    gnaw: { d: .52, hurt: 0, f(t, k, m) { k[0] = .1 * pk(t, .2); k[2] = 11 * m * Math.sin(t * PI * 6) * (1 - t); k[1] = .06 * Math.abs(Math.sin(t * PI * 6)) * (1 - t); } },
    rake: { d: .4, f(t, k, m) { const i = Math.floor(t * 3), u = Math.sin(t * 3 % 1 * PI) * (1 - t * .6); k[0] = -.14 * m * (i + 1) * .5 * u - .05; k[2] = (i % 2 ? 8 : -9) * m * u; } },
    stagger: { d: .78, hurt: 0, boss: 'jab', f(t, k, m, a, B, st) { if (t < .17) { k[4] = .96; k[3] = 1.03; return; } const u = (t - .17) / .83; if (!st.q) { st.q = 1; const p = G.fxAt(a, .55, -.25); B.fx.ring(p, '#ffffff', { s: .3, s1: 2.6, life: .3 }); B.fx.burst(p, ['#ffe9a0', '#ffffff'], { n: 14, sp: 6, dx: -a.flip * 5, g: 2 }); B.shake(.45); } k[0] = -.7 * m * pk(u, .24); k[2] = -13 * m * pk(u, .2) + 6 * Math.sin(u * PI * 4) * (1 - u); } },
    burn: { d: .72, f(t, k, m, a) { k[2] = 5 * Math.sin(t * 44) * (1 - t) * m; k[1] = .09 * Math.abs(Math.sin(t * 16)) * (1 - t); tint(a, [1.15, .42, .08], .72 * (1 - t) * (.62 + .38 * Math.sin(t * 46))); }, at(B, a, m) { for (let i = 0; i < 16; i++) B.fx.after(i * .035, () => B.fx.stick(a, { t: 'flame', ox: rnd(-.4, .4), oy: rnd(.02, .75), c: i % 3 ? '#ff6a1a' : '#ffc04a', s: rnd(.4, .75) * m, s1: .08, life: rnd(.25, .45), h: 1.5 })); } },
    freeze: { d: .82, hurt: 0, f(t, k, m, a, B, st) { if (t < .72) { a.ice = .05; tint(a, [.52, .86, 1.12], .62); if (t > .56) k[0] = Math.sin(t * 260) * .03; } else { if (!st.q) { st.q = 1; B.fx.burst(G.fxAt(a, .45), ['#e8faff', '#8fd8ff', '#5ab0f0'], { n: 20, sp: 5, t: 'shard', s: .26, vr: 12, g: 9 }); } k[0] = -.12 * pk((t - .72) / .28, .3); } }, at(B, a, m) { for (const [x, h, r] of [[-.42, .72, .16], [.4, .82, -.14], [-.14, 1.05, .04], [.2, .92, -.03], [.02, .66, 0]]) B.fx.stick(a, { t: 'ice', ox: x * a.width * .42, oy: h * .26 * m, c: '#9fe0ff', s: h * a.height * .78 * m, w: .5, life: .6, hold: .86, fin: .14, rot: r, a: .58 }); } },
    jolt: { d: .46, hurt: 0, f(t, k, m, a, B, st) { k[0] = .075 * (Math.sin(t * 118) > 0 ? 1 : -1) * (1 - t * .5); k[2] = 4 * Math.sin(t * 93); k[4] = 1.04; tint(a, [1.35, 1.2, .5], Math.sin(t * 74) > 0 ? 1.05 : .04); if (t > st.q) { st.q += .16; const p = G.fxAt(a, rnd(.15, .9), rnd(-.4, .4)); B.fx.line(p, [p[0] + rnd(-.8, .8), p[1] + rnd(-.6, .6), p[2]], '#ffe95a', { t: 'bolt', w: .5, life: .1, a: 1.7 }); } } },
    lifted: { d: .66, hurt: 0, f(t, k, m, a) { k[1] = .3 * m * pk(t, .34); k[4] = 1 + .05 * pk(t, .3); k[2] = -5 * pk(t, .3); tint(a, [1.3, 1.12, .66], .85 * (1 - t)); }, at(B, a) { for (let i = 0; i < 7; i++) B.fx.add({ t: 'feather', p: [a.x + rnd(-.8, .8), rnd(1.2, 2.6), a.z + rnd(.1, .5)], v: [rnd(-.3, .3), rnd(-1, -.4), 0], c: i % 2 ? '#fff6d8' : '#ffe08a', s: rnd(.2, .34), life: rnd(.7, 1.2), vr: rnd(-2.4, 2.4), rot: rnd(0, 6), hold: .5 }); } },
    drag: { d: .62, hurt: 0, f(t, k, m, a) { k[0] = .46 * m * pk(t, .5); k[4] = 1 - .13 * pk(t, .4); k[3] = 1 + .06 * pk(t, .4); k[2] = 8 * pk(t, .45); tint(a, [.34, .07, .62], .72 * (1 - t)); }, at(B, a) { for (let i = 0; i < 5; i++) B.fx.after(i * .035, () => B.fx.stick(a, { t: 'hand', ox: (i - 2) * .27 + rnd(-.06, .06), oy: .2 + (i % 2) * .16, c: i % 2 ? '#8a3ae0' : '#5a1ab0', s: rnd(.75, 1.15), s1: rnd(.95, 1.3), life: .5, hold: .55, fin: .22, rot: (2 - i) * .16, a: 1.2 })); } },
    quiver: { d: .68, hurt: 0, f(t, k, m, a) { const w = Math.sin(t * 58) * (1 - t); k[3] = 1 + .07 * w * m; k[4] = 1 - .06 * w * m; k[2] = 4 * Math.sin(t * 33) * (1 - t) * m; tint(a, [.42, .95, .2], .62 * (1 - t)); }, at(B, a) { for (let i = 0; i < 8; i++) B.fx.after(i * .05, () => B.fx.stick(a, { t: 'drop', ox: rnd(-.36, .36), oy: rnd(.2, .8), c: i % 2 ? '#8fe04a' : '#c8ff8a', s: rnd(.12, .22), life: .4, h: 1.3 })); } },
    sway: { d: .86, hurt: 0, f(t, k, m, a) { const w = Math.sin(t * PI * 3.2) * (1 - t); k[2] = 14 * w * m; k[0] = .1 * w; tint(a, [1.25, .5, .95], .5 * (1 - t)); }, at(B, a) { for (let i = 0; i < 2; i++) B.fx.stick(a, { t: 'swirl', ox: i ? .16 : -.1, oy: 1.02 + i * .05, c: i ? '#ffc0e8' : '#ff7ad0', s: .34, s1: 1.1 - i * .3, life: .85, hold: .5, ez: 1, vr: i ? 5 : -7, a: 1 }); } },
    /* 藍光照暈：慢慢晃，不冒粉紅漩渦 */
    daze: { d: .86, hurt: 0, f(t, k, m, a) { const w = Math.sin(t * PI * 3) * (1 - t); k[2] = 12 * w * m; k[0] = .08 * w; tint(a, [.35, .6, 1.4], .6 * (1 - t)); } },
    /* 被吸血：往對方那邊拉，身上泛紅 */
    bled: { d: .62, hurt: 0, f(t, k, m, a) { k[0] = .4 * m * pk(t, .5); k[2] = 9 * pk(t, .45); k[4] = 1 - .08 * pk(t, .4); tint(a, [1.3, .16, .26], .6 * (1 - t)); } },
    push: { d: .5, f(t, k, m, a) { k[0] = -.46 * m * pk(t, .3); k[2] = -8 * m * pk(t, .24); tint(a, [.6, .66, 1.3], .7 * (1 - t)); } },
    rattle: { d: .56, hurt: 0, f(t, k, m) { const u = 1 - t; k[3] = 1 + .1 * Math.sin(t * 130) * u * m; k[0] = .05 * Math.sin(t * 150) * u * m; k[4] = 1 - .04 * Math.sin(t * 110) * u; } },
    petrify: { d: .85, hurt: 0, f(t, k, m, a) { if (t < .74) { a.ice = .05; tint(a, [.5, .48, .42], .85); } else k[0] = -.06 * Math.sin(t * 200) * (1 - t) * 4; } },
    blind: { d: .62, hurt: 0, f(t, k, m) { k[2] = 9 * Math.sin(t * PI * 5) * (1 - t) * m; k[0] = -.08 * pk(t, .3); } }
  };
  G.REACT_BY = { slash: 'cut', pierce: 'pierce', blunt: 'knock', fire: 'burn', cold: 'freeze', bolt: 'jolt', poison: 'quiver', holy: 'lifted', shadow: 'drag', arcane: 'push', mind: 'sway' };
  G.BREAK_BY = { slash: 'cleave', pierce: 'burst', blunt: 'crush', fire: 'ember', cold: 'ice', bolt: 'zap', poison: 'melt', holy: 'ascend', shadow: 'void', arcane: 'fade', mind: 'whirl' };

  /* ---------- 哪種特效用哪種打法 ---------- */
  /* 出手聲從開始到最響的秒數：會提早這麼久播放，讓破風聲的尾巴正好接上命中聲 */
  G.SW_LEAD = { sw_blade: .14, sw_wide: .24, sw_spin: .4, sw_heavy: .44, sw_beast: .18, sw_thrust: .12, sw_fence: .14, sw_smoke: 9, sw_step: .2, sw_slide: .22, sw_swing: .22, sw_fist: .09, sw_leap: .37, sw_whip: .19, sw_wing: .65, sw_bow: .1 };
  G.STRIKE = {
    /* 刀劍 */
    slash: { way: 'pass', re: 'cut', sw: 'sw_blade', arc: '#bfe0ff', stop: 45 },
    sweep: { way: 'across', re: 'cut', sw: 'sw_wide', arc: '#ffd0a0', stop: 25 },
    whirl: { way: 'spin', re: 'cut', sw: 'sw_spin', arc: '#ff9a5a', stop: 25 },
    heavy: { way: 'leap', re: 'crush', die: 'crush', sw: 'sw_heavy', arc: '#ffb07a', stop: 70, push: .1 },
    execute: { way: 'leap', re: 'crush', die: 'split', sw: 'sw_heavy', arc: '#ffffff', stop: 95, push: .14 },
    lust: { way: 'rush', re: 'rake', sw: 'sw_beast', arc: '#ff3a4a', stop: 45 },
    /* 尖刃 */
    stab: { way: 'thrust', re: 'pierce', sw: 'sw_thrust', arc: '#9affe0', stop: 60 },
    rapier: { way: 'fence', re: 'pierce', sw: 'sw_fence', arc: '#ffe9b0', stop: 45 },
    backstab: { way: 'shadow', re: 'shove', sw: 'sw_smoke', arc: '#7affd8', stop: 90, push: .1 },
    envenom: { way: 'thrust', re: 'quiver', sw: 'sw_thrust', arc: '#a8ff5a', stop: 45 },
    /* 鈍器 */
    impact: { way: 'ram', re: 'knock', sw: 'sw_step', arc: false, stop: 45, push: .08 },
    trip: { way: 'low', re: 'topple', die: 'crush', sw: 'sw_slide', arc: false, stop: 30 },
    mace: { way: 'swing', re: 'knock', sw: 'sw_swing', arc: '#ffb83a', wide: .26, stop: 65, push: .1 },
    smash: { way: 'leap', re: 'crush', sw: 'sw_heavy', arc: '#ff8a5a', stop: 85, push: .12 },
    hammer: { way: 'leap', re: 'crush', sw: 'sw_heavy', arc: '#ffb83a', wide: .3, stop: 80, push: .12 },
    wrath: { way: 'leap', re: 'lifted', die: 'ascend', sw: 'sw_heavy', arc: '#ffd98a', wide: .3, stop: 100, push: .14 },
    quake: { way: 'stomp', re: 'launch', die: 'crush', sw: 'sw_heavy', arc: false, stop: 30 },
    /* 拳腳 */
    punch: { way: 'rush', re: 'jab', sw: 'sw_fist', arc: '#ffe9b0', stop: 40 },
    kick: { way: 'fly', re: 'launch', die: 'fling', sw: 'sw_leap', limb: 'leg', arc: '#ffd98a', stop: 60, push: .1 },
    palm: { way: 'rush', re: 'stagger', die: 'burst', sw: 'sw_fist', arc: false, stop: 70 },
    flurry: { way: 'phantom', re: 'juggle', die: 'fling', sw: 'sw_fist', arc: false },
    /* 野獸 */
    claw: { way: 'pounce', re: 'rake', sw: 'sw_beast', arc: '#ffb0a0', stop: 30 },
    bite: { way: 'pounce', re: 'gnaw', sw: 'sw_beast', arc: false, stop: 60 },
    whip: { way: 'stay', re: 'yank', sw: 'sw_whip', arc: false, stop: 30 },
    acid: { way: 'step', re: 'crush', die: 'melt', sw: 'sw_slide', arc: false, stop: 60, push: .08 },
    engulf: { way: 'step', re: 'quiver', die: 'melt', sw: 'sw_slide', arc: false, stop: 50 },
    tail: { way: 'lash', re: 'shove', sw: 'sw_wide', limb: 'tail', arc: '#9affe0', wide: .7, stop: 60, push: .1 },
    dive: { way: 'dive', re: 'crush', sw: 'sw_wing', arc: false, stop: 70, push: .12 },
    /* 遠程與法術（只用到反應與碎法） */
    knife: { re: 'pierce', sw: 'sw_fist' }, fan: { re: 'jab', sw: 'sw_wide', lead: .1 }, arrow: { re: 'pierce', sw: 'sw_bow' }, axe: { re: 'cut', sw: 'sw_spin', lead: .04 },
    missile: { re: 'jab' }, eldritch: { re: 'push' }, beam: { re: 'push' }, prism: { re: 'push' }, wave: { re: 'push' }, breath: {}, fire: {}, fireball: { re: 'burn' }, frost: {}, nova: { re: 'knock' }, chain: {},
    holy: {}, smite: {}, guide: { re: 'pierce', die: 'ascend' }, brand: { re: 'lifted' }, drain: { re: 'drag' }, dark: { re: 'drag' }, curse: {}, poison: {}, sound: { re: 'sway' }, whisper: { re: 'sway' }, souls: { re: 'jab', die: 'void' }, song: { re: 'sway' }, shatter: { re: 'rattle', die: 'zap' }, glass: { re: 'jab' }, stone: { re: 'petrify', die: 'crush' }, dust: { re: 'blind' }, web: { re: 'jab' }, coins: { re: 'jab' }, petal: { re: 'cut' }, crow: { re: 'rake' }, sleep: { re: 'sway' }, ray_sleep: { re: 'daze' }, ray_curse: { re: 'drag' }, freeze: {}, kiss: { re: 'bled' }
  };
  /* 某一招的完整打法：特效的預設值，再疊上技能自己指定的 */
  G.strikeOf = (fx, d) => Object.assign({}, G.STRIKE[fx], d && d.way ? { way: d.way } : null, d && d.re ? { re: d.re } : null, d && d.brk ? { die: d.brk } : null);
})(globalThis.G);
