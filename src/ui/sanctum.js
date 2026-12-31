/* 曙光大教堂：標題與據點共用的 3D 場景。盡頭的玫瑰窗會隨局外成長一片片亮起來 */
(function (G) {
  'use strict';
  const Art = G.art, TAU = Math.PI * 2, CX = 4, Z0 = -2, sm = G.smooth;
  const L = (wall, floor, vault, trim, alt, falt) => [wall, floor, vault, trim, alt, falt];
  const TH = {
    id: 'sanctum', fog: { c: [.012, .011, .024], d: .026 }, amb: { u: [.052, .050, .086], d: [.040, .034, .050] }, lamp: [2.1, 1.5, .95], back: [1.12, 1.08, 1.06], wet: 1.9, tintS: [.94, .95, 1.12], tintH: [1.05, 1.0, .93],
    glass: ['#24489a', '#5a86d8', '#e0a83a', '#fff0c0', '#2a2458'], win: 'medal', flame: [1.0, .7, .32], light: [.62, .78, 1.45],
    layers: L({ pat: 'ashlar', a: '#6e6a7c', b: '#8d889a', joint: '#14121c', grime: '#38324a', gr: .4, bev: .025, rough: .55, seed: 61 }, { pat: 'tile', a: '#2c2a40', b: '#8f88a0', joint: '#b08a3c', grime: '#2a2440', gr: .3, bev: .01, rough: .1, seed: 62 }, { pat: 'ashlar', a: '#565268', b: '#6e6a80', grime: '#2c2840', gr: .4, bev: .02, seed: 63 }, { pat: 'trim', a: '#9a92a0', b: '#b6aaa8', grime: '#4a4050', gr: .35, bev: .02, rough: .5, seed: 64 }, { pat: 'panel', a: '#746e84', b: '#928a9c', grime: '#38324a', gr: .4, bev: .03, seed: 65 }, { pat: 'tile', a: '#3a3654', b: '#a89cae', joint: '#c9a040', grime: '#2a2440', gr: .25, bev: .01, rough: .08, seed: 66 })
  };

  /* ---------- 玫瑰窗：中心圓窗＋8＋12＋16 片＋珠飾外框。lit(node) 回傳是否點亮 ---------- */
  const RING = [[0, 0, 0], [66, 176, 8], [184, 292, 12], [300, 408, 16]];
  G.ROSE = { D: 1000, RING, angle: n => (n.slot + .5) / RING[n.ring][2] * TAU - Math.PI / 2, mid: n => { const r = (RING[n.ring][0] + RING[n.ring][1]) / 2 + (n.ring === 1 ? 14 : 4), a = G.ROSE.angle(n); return [500 + Math.cos(a) * r, 500 + Math.sin(a) * r]; } };
  G.roseCanvas = function (key, S, lit, core) {
    const nodes = {}; for (const n of G.Meta.nodes()) nodes[n.ring + ':' + n.slot] = n; const c = 500;
    return Art.pane('rose:' + key, 1000, 1000, S, {}, g => {
      const dim = (h, t) => Art.color.css(Art.color.ramp(h, t)).replace(/rgba\((\d+),(\d+),(\d+).*/, (m, r, a, b) => '#' + [r, a, b].map(v => (+v).toString(16).padStart(2, '0')).join('')); const off = h => { const [r, a, b] = Art.color.hex2rgb(h), l = r * .3 + a * .59 + b * .11; return '#' + [r, a, b].map((v, i) => Math.round((l * .55 + v * .45) * [.2, .21, .28][i] * 255 + 8).toString(16).padStart(2, '0')).join(''); };
      /* 外框 */
      g.circle('#151220', c, c, 492, { n: 64, cut: '0', lead: 0 }); for (let i = 0; i < 64; i++) { const a = i / 64 * TAU, all = nodes['3:' + Math.floor(i / 4)], on = all && lit(all); g.s(i % 4 === 0 ? (on ? '#ffe9b0' : '#2a2533') : i % 2 ? (on ? '#b8862c' : '#221d2a') : (on ? '#7c2436' : '#1e1822'), Art.ringSeg(c, c, 452, 488, a, a + TAU / 64, 2), { cut: '0', lead: 3, glow: on ? .35 : 0 }); }
      for (let i = 0; i < 32; i++) { const a = (i + .5) / 32 * TAU, on = nodes['3:' + Math.floor(i / 2)] && lit(nodes['3:' + Math.floor(i / 2)]); g.gem(on ? '#ffd870' : '#2c2632', c + Math.cos(a) * 430, c + Math.sin(a) * 430, 14, { glow: on ? .9 : 0, lead: 2.6, cut: '0' }); }
      for (let r = 3; r >= 1; r--) {
        const [r0, r1, N] = RING[r]; for (let k = 0; k < N; k++) {
          const n = nodes[r + ':' + k], on = n && lit(n), h = n ? n.c : '#888888', a0 = k / N * TAU - Math.PI / 2, a1 = (k + 1) / N * TAU - Math.PI / 2, am = (a0 + a1) / 2, col = on ? h : off(h), hi = on ? dim(h, .66) : off(h), lo = on ? dim(h, .24) : '#100d18', mid = on ? dim(h, .4) : off(h);
          g.s(lo, Art.ringSeg(c, c, r0, r1, a0, a1, 6), { cut: r === 1 ? 'x30' : 'x36', lead: 5, jit: .2, hexFn: (x, y, R) => on ? R.pick([lo, mid, mid, col]) : R.pick([lo, col, col]) });
          const rm = (r0 + r1) / 2, mx = c + Math.cos(am) * rm, my = c + Math.sin(am) * rm; if (r === 1) { g.s(col, Art.petal(c, c, am, r0 + 8, r1 - 6, 34), { cut: `r12@${mx},${my}`, lead: 3.4, glow: on ? .2 : 0, jit: .14 }); g.circle(hi, c + Math.cos(am) * (rm + 14), c + Math.sin(am) * (rm + 14), 21, { n: 10, lead: 3, glow: on ? .5 : 0, cut: '0' }); }
          else { const R = r === 2 ? 44 : 45; for (let j = 0; j < 8; j++) g.s(j % 2 ? hi : col, Art.petal(mx, my, am + j / 8 * TAU, 12, R + 2, 15), { cut: '0', lead: 2.6, glow: on ? .12 : 0, jit: .12 }); g.circle(hi, mx, my, 17, { n: 10, cut: '0', lead: 3, glow: on ? .6 : 0 }); }
        }
      }
      /* 中央：黑色的那一片 */
      const L13 = core ? '#e8d8ff' : '#0d0b14'; g.circle('#0a0910', c, c, 64, { n: 24, cut: '0', lead: 6 }); for (let i = 0; i < 12; i++) g.s(core ? (i % 2 ? '#7a4ae0' : '#c8a0ff') : (i % 2 ? '#15121e' : '#1c1828'), Art.ringSeg(c, c, 30, 60, i / 12 * TAU, (i + 1) / 12 * TAU, 2), { cut: '0', lead: 2.6, glow: core ? .5 : 0 }); g.circle(L13, c, c, 28, { n: 12, cut: `r7@${c},${c}`, lead: 3, glow: core ? 1 : 0 });
    });
  };

  class Sanctum {
    constructor() {
      const st = this.st = new G.Stage(); st.fx = new G.FX(); st.post = { bloom: .62, vig: .66, expo: 1.06, desat: 0, ab: 0, fade: 0 }; st.setTheme(TH); this.t = 0; this.tw = []; this.build(); this.view = { x: CX, y: 2.7, z: 15.4, pitch: .075, yaw: 0, fov: 40, sx: 0, sy: 0 }; this.cam = Object.assign({}, this.view); st.onUpdate = dt => this.tick(dt); this.rose('cur', true);
    }
    build() {
      const st = this.st, b = new G.WorldBuilder(), W = G.W; st.panes = []; st.decals = []; st.shafts = []; st.flames = []; const HP = 4.2, HV = 7.6, x0 = 0, x1 = 8, zE = 18; const arch = (t, w, r) => { const R = w * r, o = R - w; return Math.sqrt(Math.max(0, R * R - Math.pow(Math.abs(t) * w + o, 2))); };
      /* 地板：中殿的菱格走道與側廊 */
      for (let x = -4; x < 12; x += 2) for (let z = Z0; z < zE; z += 2) { const mid = x >= 2 && x < 6; b.grid([x, 0, z + 2], [2, 0, 0], [0, 0, -2], [0, 1, 0], 4, 4, mid ? 5 : 1, (u, v) => [(x + u * 2) / 2, (z + 2 - v * 2) / 2], () => 1); }
      /* 後牆與玫瑰窗的石圈 */
      b.grid([-4, 0, Z0], [16, 0, 0], [0, 12.4, 0], [0, 0, 1], 32, 26, 0, (u, v) => [u * 8, -v * 6.2], (u, v) => .55 + .45 * Math.min(1, v * 5)); const cy = this.cy = 6.15, RR = this.RR = 3.5; const cir = R => { const a = []; for (let i = 0; i <= 48; i++) { const t = i / 48 * TAU; a.push([CX + Math.cos(t) * R, cy + Math.sin(t) * R, Z0 + .03]); } return a; }; b.sweep(cir(RR + .1), [0, 0, 1], .2, .24, 3); b.sweep(cir(RR + .55), [0, 0, 1], .1, .12, 3);
      /* 柱列、拱廊、上層牆、肋拱與尖筒拱 */
      const zs = [Z0 + .5, 2.5, 6.5, 10.5, 14.5]; for (const s of [x0, x1]) { const nx = s === x0 ? 1 : -1; for (const z of zs) { b.pier(s, z, .36, 3, HP); b.box(s - .13 + nx * .12, HP, z - .13, s + .13 + nx * .12, HV, z + .13, 3, .95); }
        for (let i = 0; i < zs.length; i++) { const a = zs[i], e = i + 1 < zs.length ? zs[i + 1] : a + 4, m = (a + e) / 2, w = (e - a) / 2, pts = []; for (let k = 0; k <= 16; k++) { const t = k / 16 * 2 - 1; pts.push([s, HP + arch(t, w, 1.3), m + t * w]); } b.sweep(pts, [1, 0, 0], .2, .2, 3); const N = 16, q = b.c; for (let k = 0; k <= N; k++) { const t = k / N * 2 - 1, y0 = HP + arch(t, w, 1.3), z = m + t * w; for (let j = 0; j <= 6; j++) { const y = y0 + (HV + .6 - y0) * j / 6; b.v([s, y, z], [nx, 0, 0], z / 2, -y / 2, 4, .55 + .45 * j / 6); } } for (let k = 0; k < N; k++) for (let j = 0; j < 6; j++) { const p = q + k * 7 + j; b.ix.push(p, p + 1, p + 7, p + 1, p + 8, p + 7); } } }
      for (const z of zs.concat(17.8)) { const pts = []; for (let k = 0; k <= 22; k++) { const t = k / 22 * 2 - 1; pts.push([CX + t * 4, HV + arch(t, 4, 1.12) - .02, z]); } b.sweep(pts, [0, 0, 1], .16, .26, 3); } { const A = 26, B = 20, q = b.c; for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const t = i / A * 2 - 1, z = Z0 + (zE - Z0) * j / B, y = HV + arch(t, 4, 1.12), dy = (arch(t + .02, 4, 1.12) - arch(t - .02, 4, 1.12)) / .16, l = Math.hypot(dy, 1); b.v([CX + t * 4, y, z], [dy / l, -1 / l, 0], t * 3, z / 2, 2, .55); } for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const k = q + j * (A + 1) + i; b.ix.push(k, k + 1, k + A + 1, k + 1, k + A + 2, k + A + 1); } } b.sweep([[CX, HV + arch(0, 4, 1.12) - .05, Z0], [CX, HV + arch(0, 4, 1.12) - .05, zE]], [1, 0, 0], .13, .2, 3);
      /* 側廊外牆 */
      for (const [x, n] of [[-4, 1], [12, -1]]) b.grid([x, 0, n > 0 ? zE : Z0], [0, 0, n > 0 ? -(zE - Z0) : zE - Z0], [0, 6.4, 0], [n, 0, 0], 30, 10, 0, (u, v) => [u * 10, -v * 3.2], (u, v) => .5 + .5 * Math.min(1, v * 4)); for (const [a, e] of [[-4, 0], [8, 12]]) b.grid([a, 6.4, Z0], [e - a, 0, 0], [0, 0, zE - Z0], [0, -1, 0], 4, 16, 2, (u, v) => [u * 2, v * 10], () => .5);
      /* 祭壇階梯 */
      b.box(CX - 3.2, 0, Z0, CX + 3.2, .16, 1.7, 3, 1); b.box(CX - 2.5, .16, Z0, CX + 2.5, .32, 1.0, 3, 1); b.box(CX - 1.9, .32, Z0, CX + 1.9, .48, .3, 3, 1);
      /* 燭台 */
      const lights = [], can = (x, y, z, h) => { b.box(x - .05, y, z - .05, x + .05, y + h, z + .05, 3, .9); b.box(x - .2, y + h, z - .2, x + .2, y + h + .06, z + .2, 3, .9); st.flames.push({ p: [x, y + h + .02, z], w: .3, h: .56, c: TH.flame, s: Math.random() }); lights.push({ p: [x, y + h + .5, z + .3], c: [1.9, 1.15, .5], r: 5.2 }); }; for (const [x, z] of [[1.25, 1.5], [6.75, 1.5], [1.0, 5.2], [7.0, 5.2], [1.0, 9.2], [7.0, 9.2]]) can(x, z < 2 ? .16 : 0, z, z < 2 ? 1.5 : 1.3); for (let i = 0; i < 7; i++) can(CX - 1.5 + i * .5, .48, Z0 + .45, .35 + Math.abs(3 - i) * -.05 + .2);
      /* 側窗 */
      for (const z of [4.5, 8.5, 12.5]) for (const [x, n] of [[-4, 1], [12, -1]]) { G.addWindow(st, TH, [x, 0, z], [n, 0, 0], { w: 1.7, y: 1.1, k: .8, shaft: .5, sl: .95 }); lights.push({ p: [x + n * 1.2, 2.8, z], c: TH.light.map(v => v * 2.6), r: 7.5 }, { p: [x + n * 4.2, .8, z], c: TH.light.map(v => v * .8), r: 4 }); }
      lights.push({ p: [CX, cy, 1.2], c: [1.1, 1.0, 1.3], r: 10 }, { p: [CX, 1.4, 3.6], c: [.7, .62, .9], r: 7 }); st.setWorld({ mesh: b.finish(lights, null) });
      st.roseP = { q: [[CX - RR, cy + RR, Z0 + .06], [CX + RR, cy + RR, Z0 + .06], [CX + RR, cy - RR, Z0 + .06], [CX - RR, cy - RR, Z0 + .06]], c: [2.5, 2.5, 2.5], a: 1 }; const R2 = 2.9, fz = 5.2; st.roseD = { q: [[CX - R2, .02, fz + R2 * 1.25], [CX + R2, .02, fz + R2 * 1.25], [CX + R2, .02, fz - R2 * 1.25], [CX - R2, .02, fz - R2 * 1.25]], c: [1, 1, 1], a: .6, fl: 0 }; st.panes.push(st.roseP); st.decals.push(st.roseD); this.sh = []; const N = 20; for (let i = 1; i <= N; i++) { const t = i / N, z = Z0 + .1 + t * 9.6, y = cy - t * cy * .96, r = RR * (1 + t * .06); this.sh.push({ q: [[CX - r, y + r * (1 - t * .55), z - t * 1.0], [CX + r, y + r * (1 - t * .55), z - t * 1.0], [CX + r, y - r * (1 - t * .55), z + t * 1.0], [CX - r, y - r * (1 - t * .55), z + t * 1.0]].map(p => [p[0], Math.max(.02, p[1]), p[2]]), c: [1, 1, 1], a: .042 * (1 - t * .72), fl: 1 }); } st.shafts.push(...this.sh); this.glow = st.light([CX, 3.4, 3.2], [1, .9, 1.1], 9); this.glow2 = st.light([CX, 5, 8.5], [.5, .45, .55], 8);
    }
    /* full：窗還完整時的樣子；cur：目前修復的進度 */
    rose(mode, force) {
      const M = G.Meta, key = mode === 'full' ? 'full' : 'n' + M.d.nodes.slice().sort().join(',') + (M.d.nodes.length >= 36 ? '*' : ''); if (this.rk === key && !force) return; this.rk = key; const c = G.roseCanvas(mode === 'full' ? 'full' : 'cur' + G.hash(key), .9, n => mode === 'full' || M.has(n.id), mode === 'full'); if (this.tex) G.gfx.gl.deleteTexture(this.tex); this.tex = G.gfx.tex(c); const st = this.st; for (const p of [st.roseP, st.roseD, ...this.sh]) p.tex = this.tex; const k = mode === 'full' ? 1 : .16 + .84 * Math.pow(M.d.nodes.length / 36, .7); this.k = k; st.roseP.c = [2.6, 2.6, 2.6].map(v => v * (mode === 'full' ? .62 : .8)); st.roseD.a = .62 * (.25 + .75 * k);
    }
    /* 站位：[{id, x, z, y, flip, scale, dim}] */
    cast(L) { const st = this.st; st.actors = []; this.who = []; for (const o of L) { const a = new G.Actor(o.id, { x: CX + o.x, y: o.y || 0, z: o.z, flip: o.flip || 1, scale: o.scale || 1, S: G.gfx.quality < .7 ? .6 : 1 }); if (o.dim) { a.back = .1; a.tint = [.35, .35, .45]; a.idleAmp = .3; a.partA = { lanternL: 0 }; } a.cls = o.id; st.actors.push(a); this.who.push(a); } return this.who; }
    tween(d, fn, e) { return new Promise(r => this.tw.push({ t: 0, d, fn, e: e || sm, r })); }
    /* 移動鏡頭。新的運鏡會取消還沒走完的上一段，否則快速跳過結局時，舊的運鏡會把鏡頭拉回去 */
    to(v, d) { const i = this.tw.indexOf(this.vt); if (i >= 0) { this.tw.splice(i, 1); this.vt.r(); } this.vt = null; const s = Object.assign({}, this.view); if (!d) { Object.assign(this.view, v); return Promise.resolve(); } const p = this.tween(d, k => { for (const q in v) this.view[q] = G.lerp(s[q], v[q], k); }); this.vt = this.tw[this.tw.length - 1]; return p; }
    frame() { if (this.onframe) this.onframe(); }
    /* 時間、補間、鏡頭。白玫瑰花園（whitegarden.js）也用這一段 */
    drive(dt) {
      this.t += dt; const st = this.st; for (const w of this.tw.slice()) { if (!this.tw.includes(w)) continue; w.t += dt; const k = Math.min(1, w.t / w.d); w.fn(w.e(k)); if (k >= 1) { this.tw.splice(this.tw.indexOf(w), 1); w.r(); } } const v = this.view, c = st.cam; c.p = [v.x + Math.sin(this.t * .23) * .09, v.y + Math.sin(this.t * .31) * .04, v.z]; c.yaw = v.yaw + Math.sin(this.t * .19) * .004; c.pitch = v.pitch; c.fov = v.fov * Math.PI / 180; c.sx = v.sx; c.sy = v.sy;
    }
    tick(dt) {
      this.drive(dt); const st = this.st, v = this.view; st.lamp = { p: [CX, 3.0, Math.min(v.z - 2.6, 8.5)], c: TH.lamp.map(q => q * .9), r: 11 }; const k = this.k, p = .92 + .08 * Math.sin(this.t * .9); this.glow.c = [1.9, 1.6, 2.0].map(q => q * k * p); this.glow2.c = [1.0, .85, 1.1].map(q => q * k * p); for (const s of this.sh) s.c = [p, p, p].map(q => q * (.2 + .8 * k)); st.fx.ambient(st, 'gold', [CX - 4, .2, 0, CX + 4, 6, Math.min(13, v.z - 1)], .5);
    }
    update(dt) { this.st.update(dt); } render() { this.st.render(); }
  }
  G.Sanctum = Sanctum; G.Sanctum.CX = CX; G.sanctum = () => G._sanctum || (G._sanctum = new Sanctum());
})(globalThis.G);
