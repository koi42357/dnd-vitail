/* 螢光溶洞的菇：種下去、長大、連根拔走、接到怪物身上。
   菇是一張一張獨立的小圖，貼在角色的某個部件上跟著動。圖是 p_spore1～5（英雄身上，五層五種）和 p_graft1 起（怪物身上），
   位置表 G.SPORE 在 art/props/spores.js：一格是 [部件, x, y, 角度, 高度]，怪物的多一個「用哪一張 p_graft」，照順序往後接。
   身上有幾朵每一格都照狀態 spore、grown 對一次，所以快轉或略過動畫也不會不一致；事件只負責中間的過程。
   事件的順序與欄位見 content/monsters/_base.js。菌絲（threads）也畫在這裡：path(s) 給出 0～1 這一段走到哪裡 */
(function (G) {
  'use strict';
  const X = G.gfx, B = G.Battle3D.prototype, Art = G.art, rnd = (a, b) => a + Math.random() * (b - a), clamp = G.clamp, sm = G.smooth, lerp = G.lerp, back = t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2), out = t => 1 - Math.pow(1 - t, 3);
  const WARM = '#ffb45a', PALE = '#ffe2a8', DEEP = '#ff7a3c', GREY = '#8f8478', FLY = .4, SND = (n, o) => { if (G.ui && G.ui.sfx) G.ui.sfx(n, o); };
  /* ---------- 圖 ---------- */
  const TEX = {}, art = id => {
    const e = TEX[id]; if (e && X.gl.isTexture(e.t)) return e; const F = Art.figures[id]; if (!F) return null; const S = Math.min(1, 220 / F.h), c = Art.still(id, { scale: S, cache: false }), gy = F.gy || F.h; return TEX[id] = { t: X.tex(c), w: F.w, h: F.h, gy, H: G.SPORE.tall[id] || gy - (F.top || 0) };
  };
  let strand = null; const thread = () => { if (strand && X.gl.isTexture(strand)) return strand; const c = document.createElement('canvas'); c.width = 4; c.height = 32; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 32); for (const [k, al] of [[0, 0], [.3, .3], [.44, 1], [.56, 1], [.7, .3], [1, 0]]) g.addColorStop(k, `rgba(255,255,255,${al})`); x.fillStyle = g; x.fillRect(0, 0, 4, 32); return strand = X.tex(c); };
  const slotsOf = n => { const S = G.SPORE || {}, f = n.u.fig; return n.side === 'hero' ? (S.hero && S.hero[f] ? [S.hero[f]] : []) : (S.graft && S.graft[f]) || []; };
  /* 某一格的根部在世界的哪裡 */
  const root = (n, q, M) => q ? n.a.at(q[0], q[1], q[2], M) : G.fxAt(n.a, .55, .34);

  class Mush {
    constructor(b) { this.B = b; this.m = new Map(); this.fly = []; this.th = []; this.t = 0; }
    of(n) { let m = this.m.get(n.u.uid); if (!m) this.m.set(n.u.uid, m = { n, S: slotsOf(n), L: [], vis: 1, g: 0, hold: 0 }); return m; }
    /* 一朵：lv 是第幾層的圖（英雄）、id 圖名、t 出現多久、from 從多大長起、end 怎麼離開 */
    put(m, j, id, o) { const q = Object.assign({ j, id, t: 0, from: 0, glow: 1, end: null, e: 0, ph: j * 1.7 + rnd(0, 1) }, o); m.L.push(q); return q; }
    live(m) { return m.L.filter(q => !q.end); }
    leave(m, how) { for (const q of m.L) if (!q.end) { q.end = how; q.e = 0; } }
    /* 照狀態把朵數對好 */
    match(n) {
      const st = n.v.st, hero = n.side === 'hero', v = hero ? st.spore || 0 : st.grown || 0; if (!v && !this.m.has(n.u.uid)) return; const m = this.of(n), L = this.live(m);
      if (hero) {
        const q = L[0]; if (!v) { if (q) { this.leave(m, n.v.hp > 0 ? 'cut' : 'wither'); if (n.v.hp > 0) this.scrap(n, m); } return; } if (m.hold > 0) return;
        const id = 'p_spore' + clamp(v, 1, 5), T = art(id); if (!T) return; if (!q) this.put(m, 0, id, { lv: v }); else if (q.lv !== v) { q.from = .74; q.id = id; q.lv = v; q.t = 0; q.glow = 1; } return;
      }
      if (this.fly.some(f => f.to === n)) return; const want = Math.min(m.S.length, v); for (let i = L.length; i < want; i++) this.put(m, i, 'p_graft' + (m.S[i][5] || 1)); m.v = v;
    }
    /* 收得越多越大、越亮，越後面長得越慢 */
    size(n, v) { return 1 + (n.u.boss ? .13 : .26) * (1 - Math.exp(-v / 6)); }
    scrap(n, m) { const p = root(n, m.S[0]); this.B.fx.burst(p, [WARM, PALE, DEEP], { t: 'shard', n: 12, sp: 3, s: .13, vr: 12, g: 9, up: 1.6, life: .7, add: false }); this.B.fx.ring(p, PALE, { s: .2, s1: 1.2, life: .25, a: .6 }); }
    /* 拔下來的一朵飛到怪物身上的下一格 */
    launch(n, foe, k) {
      const m = this.of(n), f = this.of(foe), p = root(n, m.S[0]), used = this.live(f).length + this.fly.filter(q => q.to === foe).length;
      for (let i = 0; i < k; i++) { const j = used + i, slot = f.S.length ? f.S[Math.min(j, f.S.length - 1)] : null; this.fly.push({ to: foe, f, j, slot, id: 'p_spore' + (k > 3 && i < 2 ? 3 : 1 + i % 2), p, t: -i * .07, arc: rnd(.5, 1.1), sp: rnd(-1, 1), side: rnd(-.25, .25), keep: j < f.S.length, H: m.S[0] ? m.S[0][4] * n.a.scale : 60 }); } return FLY + (k - 1) * .07;
    }
    left(foe) { return Math.max(0, ...this.fly.filter(f => !foe || f.to === foe).map(f => FLY - f.t)); }
    land(f) {
      const n = f.to, a = n.a, b = this.B; if (n.gone) return; if (f.keep) this.put(f.f, f.j, 'p_graft' + (f.slot[5] || 1), { from: .4 }); const p = root(n, f.slot); b.fx.burst(p, [PALE, WARM], { n: 6, sp: 2.2, t: 'glow', s: .16 }); b.fx.ring(p, WARM, { s: .15, s1: .7, life: .2, a: .4 }); a.flash = Math.max(a.flash, .14); a.flashC = [1, .72, .36]; f.f.kick = 1; SND('step_dirt', { vol: .5, rate: 1.3 + f.j * .05, pan: b.pan(a) });
    }
    /* ---------- 菌絲 ---------- */
    strands(from, to, o) { const L = []; for (let i = 0; i < (o.n || 3); i++) { const h = { from, to, i, t: -i * .03, u: 0, end: 0, w: (o.w || .04) * rnd(.6, 1), d: rnd(-.22, .22), bow: rnd(.1, .5), y: rnd(-.12, .12), ph: rnd(0, 6), reach: o.reach || .28, slip: o.slip, wrap: o.wrap && i === 0 ? o.wrap : 0 }; this.th.push(h); L.push(h); } return L; }
    path(h, s) {
      const a = h.from.a, f = Math.sign(h.to.a.x - a.x) || -1, A = [a.x + f * .3, .12, a.z + .3], n = h.to, q = this.of(n).S[0]; let E;
      if (h.slip) { /* 碰到玻璃，滑下來 */ const w = clamp(n.w / 1.1, 1, 2), k = clamp((h.t - h.reach) / .34, 0, 1), y = n.a.height * lerp(.62, .1, sm(k)) + h.y * 2; E = [n.a.x - f * (.98 * w * Math.sqrt(Math.max(.2, 1 - Math.pow(y / n.a.height - .5, 2) * 1.6))), y, n.a.z + .85]; } else E = root(n, q);
      const u = 1 - s, C = [lerp(A[0], E[0], .45), .05 + h.bow * .3, A[2] + .3 + h.d], D = [E[0] - f * .55, Math.max(.05, E[1] * .2), E[2] + .15 + h.d], w = this.B.reduce ? 0 : Math.sin(s * 9 + this.t * 7 + h.ph) * .05 * Math.sin(s * Math.PI);
      return [0, 1, 2].map(j => u * u * u * A[j] + 3 * u * u * s * C[j] + 3 * u * s * s * D[j] + s * s * s * E[j] + (j === 1 ? w + h.y * Math.sin(s * Math.PI) : 0));
    }
    let(L, how) { for (const h of L || []) h.end = h.end || how || 1; }
    update(dt) {
      this.t += dt; const b = this.B; for (const n of b.units.values()) if (!n.gone) this.match(n);
      for (const [id, m] of this.m) {
        const n = m.n, a = n.a; if (n.gone) { if (m.L.length && n.side === 'foe') { const M = a.mats(); for (const q of m.L) b.fx.burst(root(n, m.S[q.j], M), [WARM, PALE, DEEP], { t: 'shard', n: 4, sp: 3.4, s: .15, vr: 12, g: 8, up: 1.8, life: .9, add: false }); } this.m.delete(id); continue; }
        m.hold = Math.max(0, m.hold - dt); m.kick = Math.max(0, (m.kick || 0) - dt * 4.5); for (const q of m.L) { q.t += dt; q.glow = Math.max(0, q.glow - dt * 1.5); if (q.end) q.e += dt / { pull: .01, cut: .2, wither: .75 }[q.end]; } m.L = m.L.filter(q => q.e < 1); m.vis += ((a.reel && a.reel.solo ? 0 : 1) - m.vis) * Math.min(1, dt * 14);
        if (n.side === 'foe') { const v = this.fly.some(f => f.to === n) || m.wait ? m.v || 0 : n.v.st.grown || 0, w = this.size(n, v); m.g = m.g ? m.g + (w - m.g) * (1 - Math.exp(-dt * 7)) : w; const p = Math.sin(m.kick * Math.PI) * .07, k = (m.g - 1) / (n.u.boss ? .13 : .26); a.grow = [m.g * (1 + p), m.g * (1 - p * .7)]; a.em = 1 + .7 * k; if (k > .02) { const f = .9 + .1 * Math.sin(this.t * 2.2); b.fx.add({ t: 'glow', p: [a.x, a.height * .55 * m.g, a.z - .25], c: DEEP, s: n.w * (1.5 + .5 * k) * m.g, life: Math.max(.02, dt * 1.6), a: (.1 + .3 * k) * f, layer: 'under' }); if (!b.reduce && Math.random() < dt * 7 * k) b.fx.add({ t: 'glow', p: [a.x + rnd(-.6, .6) * n.w, a.height * rnd(.3, 1), a.z + .3], v: [rnd(-.2, .2), rnd(.2, .5), 0], c: Math.random() < .4 ? PALE : WARM, s: .1, s1: .03, life: rnd(1, 1.8), a: .9 }); } }
        else if (m.L.length && !m.L[0].end && !b.reduce && a.alpha > .5 && m.vis > .5 && Math.random() < dt * (1 + m.L[0].lv)) { const p = root(n, m.S[0]); b.fx.add({ t: 'glow', p: [p[0] + rnd(-.12, .12), p[1] + rnd(.05, .3), p[2]], v: [rnd(-.1, .1), rnd(.12, .35), 0], c: Math.random() < .4 ? PALE : WARM, s: .07, s1: .02, life: rnd(.8, 1.4), a: .8 }); }
      }
      for (const f of this.fly) { f.t += dt; if (f.t >= FLY) this.land(f); } this.fly = this.fly.filter(f => f.t < FLY && !f.to.gone);
      for (const h of this.th) { h.t += dt; if (h.end) h.u += dt / (h.end === 1 ? .22 : h.end); } this.th = this.th.filter(h => h.u < 1 && h.t < 3 && !h.from.gone);
      for (const n of b.units.values()) if (n.u.fig === 'spider' && !n.gone) this.crouch(n, dt);
    }
    /* 骰子黏在網上的時候，織影蛛縮在旁邊等 */
    crouch(n, dt) { const D = b => b.C && b.C.dice && b.C.dice.some(d => d.st && d.st.web === n.u.uid), on = D(this.B) && !(this.B.cur && this.B.cur.s === n) && !(n.a.anim) ? 1 : 0; n.sq = (n.sq || 0) + (on - (n.sq || 0)) * (1 - Math.exp(-dt * (on ? 5 : 16))); const A = n.a.add || (n.a.add = {}), k = n.sq, g = n.gaze || 0; n.a.grow = [1 + .05 * k, 1 - .15 * k]; A.head = [6 * k - 17 * g, 6 * k + 10 * g, 8 * k - 6 * g, 1 + .08 * g, 1 + .08 * g]; A.legFF = [-5 * k]; A.legFB = [-4 * k]; }
    draw(st, P) {
      if (!this.m.size && !this.fly.length && !this.th.length) return; const gl = X.gl, b = this.b || (this.b = X.batch([3, 2, 4], 1800)), u = P.pane.use(), by = new Map(), put = (t, V, c, a) => { if (!by.has(t)) by.set(t, []); by.get(t).push([V, c, a]); };
      gl.uniformMatrix4fv(u.vp, false, st.vp); gl.uniform3fv(u.eye, st.eye); gl.uniform3fv(u.fogC, st.theme.fog.c); gl.uniform1f(u.fogD, st.theme.fog.d); gl.uniform1f(u.lod, 0); gl.uniform1f(u.add, 0); gl.uniform1i(u.tc, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE);
      for (const m of this.m.values()) {
        const n = m.n, a = n.a, al = a.alpha * m.vis; if (!m.L.length || a.hidden || al < .02) continue; const F = a.T.a.fig, s = G.PX * a.scale, M = a.mats(), dk = a.tint;
        for (const q of m.L) {
          const S = m.S[q.j], T = S && art(q.id); if (!T) continue; const zi = a.T.a.parts.findIndex(p => p.id === S[0]) * .003 + .0016 + q.j * .00004, k0 = Math.min(1, q.t / .42), g = lerp(q.from, 1, k0 < 1 ? back(k0) : 1), br = this.B.reduce ? 0 : Math.sin(this.t * 1.8 + q.ph), w = q.end === 'wither' ? sm(q.e) : 0, k = S[4] / T.H * g * (q.end === 'cut' ? 1 - q.e : 1 - .55 * w), sx = k * (1 + .015 * br) * (k0 < 1 ? 1 + .25 * Math.sin(k0 * Math.PI) : 1), sy = k * (1 - .02 * br), r = (S[3] + 1.6 * br + 62 * w) * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r), m0 = M(S[0]);
          const V = [[-T.w / 2, -T.gy, 0, 0], [T.w / 2, -T.gy, 1, 0], [T.w / 2, T.h - T.gy, 1, 1], [-T.w / 2, T.h - T.gy, 0, 1]].map(([x, y, uu, vv]) => { x *= sx; y *= sy; const X0 = S[1] + x * cs - y * sn, Y0 = S[2] + x * sn + y * cs; return [a.x + (m0[0] * X0 + m0[2] * Y0 + m0[4] - F.w / 2) * s * a.flip, a.y + ((F.gy || F.h) - (m0[1] * X0 + m0[3] * Y0 + m0[5])) * s + a.lift, a.z + zi, uu, vv]; });
          const gw = (1.22 + .1 * br + 1.1 * q.glow * q.glow) * (1 - .6 * w); put(T.t, V, [dk[0] * gw, dk[1] * gw * (1 - .1 * w), dk[2] * gw * (1 - .08 * w)], al * (w > .7 ? (1 - w) / .3 : 1));
        }
      }
      for (const f of this.fly) {
        if (f.t < 0) continue; const T = art(f.id); if (!T) continue; const t = f.t / FLY, e = t * t * (1.6 - .6 * t), E = root(f.to, f.slot), to = f.slot ? f.slot[4] * f.to.a.scale : 60, H = lerp(f.H, to, e) * G.PX * (t < .2 ? .6 + 2 * t : 1), p = f.p.map((v, j) => lerp(v, E[j], e)), st2 = t < .25 ? 1 + .5 * Math.sin(t / .25 * Math.PI) : 1; p[1] += Math.sin(e * Math.PI) * f.arc; p[2] += .3 + f.side; const k = H / T.H, r = Math.sin(t * Math.PI) * f.sp * 1.5 + (E[0] > f.p[0] ? .5 : -.5) * Math.sin(t * Math.PI), cs = Math.cos(r), sn = Math.sin(r);
        put(T.t, [[-T.w / 2, T.gy, 0, 0], [T.w / 2, T.gy, 1, 0], [T.w / 2, T.gy - T.h, 1, 1], [-T.w / 2, T.gy - T.h, 0, 1]].map(([x, y, uu, vv]) => { x *= k; y *= k * st2; return [p[0] + x * cs - y * sn, p[1] + x * sn + y * cs, p[2], uu, vv]; }), [1.9, 1.8, 1.7], 1); if (!this.B.reduce && Math.random() < .5) this.B.fx.add({ t: 'glow', p: p.slice(), v: [0, -.3, 0], c: WARM, s: .16, s1: .03, life: .35, a: .7 });
      }
      const Q = []; for (const h of this.th) {
        if (h.t <= 0) continue; const k1 = out(clamp(h.t / h.reach, 0, 1)) * (1 - sm(clamp(h.u, 0, 1))); if (k1 < .02) continue; const N = 18, L = []; for (let i = 0; i <= N; i++) L.push(this.path(h, i / N * k1));
        if (h.wrap && k1 > .96) { /* 抱住：在身上繞兩圈 */ const a = h.to.a, q = clamp((h.t - h.reach) / .3, 0, 1), W = clamp(h.to.w * .52, .42, .8), W0 = L[N], M = Math.round(44 * q); for (let i = 1; i <= M; i++) { const g = i / 44 * Math.PI * 4 * -1, y = a.height * lerp(.3, .6, i / 44); const w = Math.min(1, i / 6), P1 = [a.x + a.k[0] * a.flip + Math.cos(g) * W, y + Math.sin(g) * .06, a.z + .2 + Math.sin(-g) * .3]; L.push(P1.map((v, j) => lerp(W0[j], v, w))); } }
        const n = L.length - 1, hue = j => { const k = clamp(j / N, 0, 1) ** 2 * (h.slip ? .3 : 1); return [lerp(.62, 1.5, k), lerp(.3, .75, k), lerp(1.05, .5, k)]; }; for (let i = 0; i < n; i++) { const p = L[i], q = L[i + 1], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, W = j => h.w * (j > n - 5 && !h.wrap ? .25 + .75 * (n - j) / 5 : 1), v = (z, j, s) => [z[0] - dy / l * W(j) * s, z[1] + dx / l * W(j) * s, z[2], .5, s > 0 ? 0 : 1]; Q.push([[v(p, i, 1), v(q, i + 1, 1), v(q, i + 1, -1), v(p, i, -1)], hue(i), .95 * Math.min(1, (i + .5) / 3)]); }
      } if (Q.length) by.set(thread(), Q);
      for (const [t, L] of by) { X.bind(0, t); for (const [V, c, a] of L) for (const i of [0, 1, 2, 0, 2, 3]) { const v = V[i]; b.push(v[0], v[1], v[2], v[3], v[4], c[0], c[1], c[2], a); } b.flush(); }
    }
  }
  const setup = B.setup; B.setup = function (...a) { this.mush = this.st.mush = new Mush(this); return setup.apply(this, a); };
  const tick = B.tick; B.tick = function (dt) { tick.call(this, dt); if (this.mush) this.mush.update(dt); };
  /* 頭上的字跟著長高 */
  const screen = B.screen; B.screen = function (uid, k) { const n = this.units.get(uid), g = n && n.side === 'foe' && n.a.grow; return screen.call(this, uid, g && g[1] > 1 && (k == null || k >= 1) ? (k == null ? 1 : k) * this.mush.of(n).g : k); };

  /* ---------- 種 ---------- */
  G.FXT.spores = {
    go(b, s, ts) {
      const n = b.n(s.uid), N = Math.max(12, Math.round(30 / Math.sqrt(ts.length))); for (let i = 0; i < 18; i++) b.fx.add({ t: 'glow', p: [s.x + rnd(-.7, .7), s.height * rnd(.7, .95), s.z + rnd(0, .4)], v: [rnd(-1.4, 1.4), rnd(.4, 1.8), 0], c: i % 3 ? WARM : PALE, s: rnd(.1, .22), s1: .04, drag: 2.4, life: rnd(.5, 1), a: .9 });
      for (const t of ts) { const m = b.n(t.uid), q = m && b.mush.of(m).S[0]; for (let i = 0; i < N; i++) { const p = [s.x + s.flip * rnd(-.2, .7), s.height * rnd(.65, .95), s.z + .35], d = rnd(.36, .52), arc = rnd(.1, .9), w = rnd(0, 6), h = b.fx.add({ t: 'glow', p, c: i % 3 ? WARM : PALE, s: rnd(.09, .2), life: d, hold: .9, age: -rnd(0, .12) }); if (h) h.tick = x => { const u = clamp(x.age / d, 0, 1), e = u * u * (3 - 2 * u), E = root(m, q); for (let j = 0; j < 3; j++) x.p[j] = lerp(p[j], E[j] + (j === 2 ? .15 : 0), e); x.p[1] += Math.sin(e * Math.PI) * arc + Math.sin(u * 9 + w) * .1 * (1 - u); x.p[0] += Math.cos(u * 7 + w) * .14 * (1 - u); }; } } return n ? .46 : 0;
    },
    hit(b, s, t) { const m = b.n(t.uid), p = root(m, b.mush.of(m).S[0]); b.fx.flash(p, WARM, .8, .2); b.fx.burst(p, [PALE, WARM], { n: 8, sp: 2, t: 'glow', s: .12 }); if (m.v.block > 0) for (let i = 0; i < 8; i++) b.fx.add({ t: 'glow', p: [t.x + t.flip * rnd(.7, 1), t.height * rnd(.3, .7), t.z + .8], v: [t.flip * rnd(.1, .6), rnd(-.2, .3), 0], g: 2.4, c: i % 3 ? WARM : PALE, s: .14, s1: .03, life: rnd(.4, .7), a: .9 }); }
  };
  /* ---------- 收：菌絲貼著地伸過去，纏住根；有護盾的只能從玻璃上滑下來 ---------- */
  G.FXT.uproot = {
    go(b, s, ts) { const f = b.n(s.uid); f.reapT = new Map(); for (const t of ts) { const n = b.n(t.uid), slip = n.v.block > 0; f.reapT.set(t.uid, b.mush.strands(f, n, { n: 5, w: .042, reach: .26, slip })); if (slip) b.fx.after(.26, () => { b.wards.has(n) && b.wards.hurt(n, .05); }); } return .27; },
    hit(b, s, t) { const n = b.n(t.uid); if (n.v.block > 0) return; const p = root(n, b.mush.of(n).S[0]); b.fx.flash(p, WARM, .7, .16); }
  };
  /* 打到的反應：種菇只輕輕一震（不是中毒的綠光），拔菇的那一扯在 e_pluck */ G.STRIKE.spores = { re: 'jab' }; G.STRIKE.uproot = { re: 'jab' };
  const looks = (d, k) => d && !d.show && (k === 'sow' ? { fx: 'spores' } : k === 'reap' && d.tg === 'spored' ? { fx: 'uproot' } : null);
  const foeAct = B.e_foeAct; B.e_foeAct = function (e, evs, i) { const n = this.n(e.src), M = n && n.u.def.sower && n.u.def.moves, w = M && looks(M[e.move], e.move); if (w) M[e.move].show = w; return foeAct.call(this, e, evs, i); };
  const status = B.e_status; B.e_status = async function (e) {
    const n = this.n(e.tg), m = n && !n.gone && this.mush && this.mush.of(n); if (!m || e.id !== 'spore' && e.id !== 'grown') return status.call(this, e);
    if (e.id === 'grown') { if (e.v > 0) n.v.st.grown = e.v; else delete n.v.st.grown; m.wait = 0; this.on(e); return this.wait(.05); }
    if (!(e.v > 0)) { delete n.v.st.spore; return this.on(e); } const p = root(n, m.S[0]);
    if (e.grow) { this.fx.add({ t: 'glow', p: [p[0], p[1] + .1, p[2]], c: WARM, s: .3, s1: 1, life: .35, a: .6 }); n.v.st.spore = e.v; this.on(e); return this.wait(.09); }
    /* 鑽進傷口，裡面先亮，再冒出來 */ m.hold = 2; n.v.st.spore = e.v; for (let i = 0; i < 9; i++) { const g = i / 9 * 6.283, d = .2; this.fx.add({ t: 'glow', p: [p[0] + Math.cos(g) * .5, p[1] + Math.sin(g) * .5, p[2] + .1], v: [-Math.cos(g) * .5 / d, -Math.sin(g) * .5 / d, 0], c: i % 3 ? WARM : PALE, s: .15, s1: .05, life: d, hold: .9 }); } this.on(e); SND('debuff', { pan: this.pan(n.a), vol: .4 }); await this.wait(.17);
    n.a.flash = .5; n.a.flashC = [1, .6, .22]; this.st.light([p[0], p[1], p[2] + .7], [1.5, .8, .35], 3.2, .5); this.fx.add({ t: 'glow', p, c: DEEP, s: .2, s1: 1.2, life: .35, a: .9 }); await this.wait(.1); m.hold = 0; await this.wait(.14);
  };
  B.e_pluck = async function (e) {
    const n = this.n(e.u), f = this.n(e.by); if (!n || !f || n.gone || f.gone) return this.on(e); const M = this.mush, m = M.of(n), p = root(n, m.S[0]), d = Math.sign(f.a.x - n.a.x) || 1; M.of(f).wait = 1; M.of(f).v = M.of(f).v == null ? f.v.st.grown || 0 : M.of(f).v;
    /* 先繃緊，再整叢扯出來 */ this.bend(n.a, .42, (u, k) => { const w = u < .3 ? sm(u / .3) : u < .5 ? 1 - 2.2 * (u - .3) / .2 : -1.2 * (1 - (u - .5) / .5); k[0] = .2 * w * d * n.a.flip; k[2] = 7 * w; k[1] = Math.max(0, w) * .05; }); await this.wait(this.t - (f.plT || -9) < 1 ? .04 : .13); f.plT = this.t;
    M.launch(n, f, e.n); delete n.v.st.spore; M.leave(m, 'pull'); M.let(f.reapT && f.reapT.get(e.u), .4); this.on(e); this.fx.burst(p, [PALE, WARM, DEEP], { n: 14, sp: 3.6, t: 'glow', s: .16, dx: d * 2 }); this.fx.burst(p, ['#6a4a3a', '#a88a6a', PALE], { t: 'shard', n: 8, sp: 3, s: .09, vr: 12, g: 9, up: 1.4, life: .6, add: false }); this.fx.flash(p, PALE, .9, .14); if (!this.reduce) this.shake(.3); this.hitstop(.02, 70); await this.wait(.03);
  };
  B.e_reap = async function (e) {
    const f = this.n(e.u); if (!f || f.gone) return this.on(e); const M = this.mush, m = M.of(f), a = f.a; if (f.reapT) for (const L of f.reapT.values()) if (L[0] && L[0].slip) this.fx.after(.2, () => M.let(L, .3));
    if (!e.n) { /* 什麼都沒拔到：菌絲從玻璃上滑下來，縮回去 */ await this.wait(.42); this.bend(a, .4, (u, k) => { const w = Math.sin(Math.min(1, u * 1.4) * Math.PI); k[0] = -.18 * w; k[2] = -5 * w; }); this.on(e); f.reapT = null; return this.wait(.25); }
    f.reapT = null; await this.wait(M.left(f) + .02); m.v = e.v; m.wait = 0; const p = G.fxAt(a, .5), big = f.u.boss ? 1.5 : 1; this.on(e); a.flash = .4; a.flashC = [1, .62, .26]; m.kick = 1; this.st.light([a.x, a.height * .6, a.z + 1], [2.2, 1.2, .5], 5.5 * big, .6); this.fx.ring(p, WARM, { s: .8 * big, s1: 2.6 * big, life: .4, a: .3, layer: 'under' }); this.fx.ring([a.x, .05, a.z], WARM, { flat: 1, s: .5, s1: 2.6 * big, life: .5, a: .7 }); for (let i = 0; i < 16; i++) this.fx.add({ t: 'glow', p: [a.x + rnd(-.5, .5) * f.w, a.height * rnd(.2, .9), a.z + .3], v: [rnd(-.8, .8), rnd(.6, 2), 0], c: i % 3 ? WARM : PALE, s: .18, s1: .03, life: rnd(.6, 1.1), drag: 1 }); SND('buff', { pan: this.pan(a), vol: .6 }); await this.wait(.34);
  };
  /* ---------- 聖母抱住全隊 ---------- */
  B.e_hug = async function (e) {
    const s = this.n(e.u), T = (e.tg || []).map(u => this.n(u)).filter(n => n && !n.gone); if (!s || s.gone || !T.length) return this.on(e); await this.finish(true); const a = s.a, M = this.mush; this.on(e); this.want.zoom = .92; this.want.x = (T[0].a.x + a.x) / 2 - this.base.x; this.dimW = .5; G.Anim.play(a, 'cast', { slow: 1.25 }); this.bend(a, 1.5, (u, k) => { const w = u < .3 ? sm(u / .3) : u < .75 ? 1 : 1 - sm((u - .75) / .25); k[0] = .75 * w; k[2] = 5 * w; k[3] = 1 + .05 * w; k[4] = 1 + .03 * w; }); await this.wait(.3);
    const L = T.map(n => M.strands(s, n, { n: 5, w: .05, reach: .34, wrap: 1 })); SND('cast', { vol: .5 }); await this.wait(.36); for (const n of T) { const d = Math.sign(a.x - n.a.x) || 1; this.bend(n.a, .85, (u, k) => { const w = u < .35 ? sm(u / .35) : u < .7 ? 1 : 1 - sm((u - .7) / .3); k[0] = .32 * w * d * n.a.flip; k[2] = 8 * w; k[4] = 1 - .03 * w; }); this.st.light([n.a.x, 1, n.a.z + 1], [1.3, .75, .4], 3.4, .8); this.fx.add({ t: 'glow', p: G.fxAt(n.a, .45, .4), c: WARM, s: .6, s1: 2, life: .7, a: .45 }); } await this.wait(.5); L.forEach(l => M.let(l, .3)); await this.wait(.1); this.dimW = 1; this.home();
  };
  B.e_wither = async function (e) { for (const u of e.tg || []) { const n = this.n(u), m = n && !n.gone && this.mush.of(n); if (!m) continue; delete n.v.st.spore; this.mush.leave(m, 'wither'); const p = root(n, m.S[0]); for (let i = 0; i < 9; i++) this.fx.add({ t: i % 2 ? 'smoke' : 'shard', p: [p[0] + rnd(-.15, .15), p[1] + rnd(0, .25), p[2]], v: [rnd(-.3, .3), rnd(-.2, .3), 0], c: GREY, s: i % 2 ? .22 : .08, s1: i % 2 ? .5 : .05, g: i % 2 ? 0 : 3, life: rnd(.5, 1), age: -rnd(.1, .5), a: .5, add: false, vr: 4 }); } this.on(e); await this.wait(.3); };
  /* 誰伸手扯網，織影蛛就站起來，轉頭看誰：網絲在兩人之間繃直，牠的眼睛亮起來 */
  B.e_lure = async function (e) {
    const s = this.n(e.u), t = this.n(e.tg); if (!s || !t || s.gone) return this.on(e); const a = s.a, eye = () => a.at('head', 506, 296), E = eye(), p = G.fxAt(t.a, .55, .4); this.on(e); this.tween(.12, k => { s.gaze = k; }); for (const y of [0, .05]) this.fx.line(E, [p[0], p[1] + y, p[2]], '#e8f0ff', { w: .05, life: .4, a: .8 }); this.bend(a, .5, (u, k) => { const w = Math.sin(Math.min(1, u * 1.3) * Math.PI); k[1] = .06 * w; k[0] = .1 * w; }); await this.wait(.13);
    const q = eye(); this.fx.flash(q, '#ff3a4a', .8, .3); for (let i = 0; i < 4; i++) this.fx.add({ t: 'star', p: [q[0] + rnd(-.12, .12), q[1] + rnd(-.07, .07), q[2] + .1], c: '#ff6a6a', s: .2, s1: .05, life: .45 }); this.fx.after(.7, () => this.tween(.3, k => { s.gaze = 1 - k; })); await this.wait(.18);
  };
})(globalThis.G);
