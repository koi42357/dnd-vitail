/* 護盾：架起來之後一直留在場上，被打會震，打破會碎。
   DRAW 畫一片玻璃（只用深淺分塊，不描黑線），PAL 是顏色，KIND 把玻璃片排成一種盾，pick 決定誰用哪一種。
   新增一種盾：在 KIND 加一筆，再把職業（CLS）、怪物招式的 fx（FXK）、單一招式（MOVE）或道具（ITEM）指過去。
   panes 回傳這一刻有哪幾片：{tex, p 中心, w, h, yaw 轉向, rot 在盾面上轉, a 透明度} */
(function (G) {
  'use strict';
  const X = G.gfx, TAU = Math.PI * 2, clamp = G.clamp, rnd = (a, b) => a + Math.random() * (b - a), mix = (a, b, k) => a + (b - a) * k, back = t => { const q = t - 1; return 1 + 2.6 * q * q * q + 1.6 * q * q; }, out = t => 1 - Math.pow(1 - t, 3);
  /* ---------- 玻璃片 ---------- */
  const heater = (x, W, H, m) => { const l = m, r = W - m, t = H * .07 + m; x.beginPath(); x.moveTo(W / 2, t - H * .045); x.quadraticCurveTo(W * .72, t + H * .015, r, t); x.bezierCurveTo(r + 1, H * .5, W * .86, H * .76, W / 2, H - m * 1.5); x.bezierCurveTo(W * .14, H * .76, l - 1, H * .5, l, t); x.quadraticCurveTo(W * .28, t + H * .015, W / 2, t - H * .045); x.closePath(); };
  const lin = (x, a, b, L) => { const g = x.createLinearGradient(...a, ...b); L.forEach(([k, c]) => g.addColorStop(k, c)); return g; }, rad = (x, p, r0, r1, L) => { const g = x.createRadialGradient(...p, r0, ...p, r1); L.forEach(([k, c]) => g.addColorStop(k, c)); return g; };
  const poly = (x, P, c) => { x.beginPath(); P.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); x.fillStyle = c; x.fill(); };
  /* 每種顏色：[深, 中, 亮, 邊, 最亮] */
  const PAL = {
    blue: ['#3a48c8', '#6a5ce8', '#5aa8f8', '#cfe2ff', '#ffffff'], gold: ['#b8741c', '#eaa830', '#ffd868', '#fff0c0', '#ffffff'], shade: ['#2c1458', '#5a2a98', '#8a4ad0', '#c8a0ff', '#f0dcff'], mirror: ['#5a7898', '#9ab8d0', '#d0e4f0', '#ffffff', '#ffffff'],
    bronze: ['#5a2c18', '#8a4a28', '#b87444', '#e8b880', '#fff0d0'], stone: ['#54525e', '#7a7884', '#a09eaa', '#d0ccd8', '#f4f0f8'], forge: ['#8a2408', '#d8501a', '#ff9838', '#ffd890', '#fff4d0'], jade: ['#1e7a68', '#3ab898', '#90e8cc', '#d8fff0', '#ffffff'],
    rose: ['#a02868', '#e0609a', '#ffb060', '#ffe4c0', '#ffffff'], dusk: ['#1e2c5a', '#3a5a9a', '#4a9ab0', '#a0e8e0', '#e8fffa'], petal: ['#7a0c24', '#c02440', '#f05a68', '#ffc0c0', '#ffffff'], ice: ['#2a6ab8', '#5aa8e8', '#a8dcff', '#e8f8ff', '#ffffff'], steel: ['#4a5670', '#76869e', '#a8b8cc', '#e4ecf4', '#ffffff']
  };
  const pts = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * TAU, i));
  /* 一塊多角玻璃：外框亮、裡面照方向分深淺 */
  const gem = (x, P, c, C, m) => { poly(x, P, C[3]); const Q = P.map(p => [c[0] + (p[0] - c[0]) * m, c[1] + (p[1] - c[1]) * m]); x.save(); x.globalCompositeOperation = 'destination-out'; poly(x, Q, 'rgba(0,0,0,.32)'); x.restore(); x.save(); x.globalCompositeOperation = 'source-atop'; Q.forEach((p, i) => { const q = Q[(i + 1) % Q.length], v = (p[0] + q[0]) / 2 - c[0], w = (p[1] + q[1]) / 2 - c[1], l = -(v * .6 + w) / Math.hypot(v, w); poly(x, [c, p, q], l > .45 ? C[2] : l > -.35 ? C[1] : C[0]); }); x.restore(); };
  const DRAW = {
    /* 盾牌：四塊底色加十字，中間一顆釘 */
    heater: [320, 440, (x, W, H, C, red) => {
      const cx = W / 2, cy = H * .42, Q = red ? ['#dc3a40', '#ec5a52', '#a01c2c', '#b42430'] : [C[1], C[2], C[0], C[0]]; heater(x, W, H, 6); x.fillStyle = red ? lin(x, [0, 0], [W, H], [[0, '#ffe9a0'], [.45, '#e0a63a'], [1, '#8a5a18']]) : lin(x, [0, 0], [W, H], [[0, C[4]], [.5, C[3]], [1, C[1]]]); x.fill();
      x.save(); heater(x, W, H, 26); x.clip(); x.globalCompositeOperation = 'destination-out'; x.globalAlpha = .34; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 1;
      poly(x, [[0, 0], [cx, 0], [cx, cy], [0, cy]], Q[0]); poly(x, [[cx, 0], [W, 0], [W, cy], [cx, cy]], Q[1]); poly(x, [[cx, cy], [W, cy], [W, H], [cx, H]], Q[2]); poly(x, [[0, cy], [cx, cy], [cx, H], [0, H]], Q[3]);
      const b = W * .085; x.fillStyle = lin(x, [0, 0], [0, H], [[0, '#ffffff'], [1, '#d8d4e4']]); x.fillRect(cx - b, 0, b * 2, H); if (red) x.fillRect(0, cy - b, W, b * 2); poly(x, [[cx, 0], [cx + b, 0], [cx + b, H], [cx, H]], 'rgba(120,110,150,.22)');
      x.fillStyle = lin(x, [0, 0], [W, H * .7], [[0, 'rgba(255,255,255,.5)'], [.28, 'rgba(255,255,255,.12)'], [.281, 'rgba(255,255,255,0)'], [1, 'rgba(60,0,20,.25)']]); x.fillRect(0, 0, W, H); x.restore();
      x.beginPath(); x.arc(cx, cy, W * .125, 0, TAU); x.fillStyle = red ? rad(x, [cx - 10, cy - 12], 2, W * .15, [[0, '#fff8d8'], [.5, '#f0bc4a'], [1, '#a06a1c']]) : C[3]; x.fill();
    }],
    /* 甲片：上寬下尖，一片疊一片 */
    plate: [256, 300, (x, W, H, C) => { const c = [W / 2, H * .44]; gem(x, [[W * .1, H * .06], [W * .5, 3], [W * .9, H * .06], [W * .98, H * .56], [W * .5, H * .98], [W * .02, H * .56]], c, C, .87); poly(x, [[W * .5, H * .2], [W * .62, H * .44], [W * .5, H * .72], [W * .38, H * .44]], C[3]); }],
    /* 冰晶 */
    crystal: [160, 460, (x, W, H, C) => gem(x, [[W * .46, 4], [W * .86, H * .24], [W * .97, H - 4], [W * .05, H - 4], [W * .14, H * .3]], [W * .56, H * .42], C, .88)],
    /* 葉片：花瓣、影子 */
    leaf: [180, 420, (x, W, H, C) => { const c = W / 2, sh = m => { x.beginPath(); x.moveTo(c, m); x.bezierCurveTo(W - m, H * .26, W - m, H * .66, c, H - m); x.bezierCurveTo(m, H * .66, m, H * .26, c, m); }; sh(2); x.fillStyle = C[3]; x.fill(); x.save(); sh(15); x.clip(); x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,.14)'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-atop'; x.fillStyle = lin(x, [0, 0], [0, H], [[0, C[2]], [1, C[0]]]); x.fillRect(0, 0, c, H); x.fillStyle = lin(x, [0, 0], [0, H], [[0, C[1]], [1, C[0]]]); x.fillRect(c, 0, c, H); x.restore(); }],
    /* 圓環：只有一圈寬窄不一的光帶 */
    hoop: [384, 384, (x, W, H, C, n) => { const c = W / 2, R = c - 6; for (const [a, b, r, w, k] of [[.2, 2.9, .9, .13, 1], [3.2, 5.9, .9, .13, 2], [1.4, 4.2, .74, .05, 3]]) { const P = [], Q = []; for (let i = 0; i <= 30; i++) { const t = i / 30, q = a + (b - a) * t, h = w * Math.sin(t * Math.PI); P.push([c + Math.cos(q) * R * (r + h / 2), c + Math.sin(q) * R * (r + h / 2)]); Q.unshift([c + Math.cos(q) * R * (r - h / 2), c + Math.sin(q) * R * (r - h / 2)]); } poly(x, P.concat(Q), C[k]); } if (n) pts(n, (a, i) => { const p = [c + Math.cos(a) * R * .8, c + Math.sin(a) * R * .8]; x.fillStyle = C[4]; x.beginPath(); x.ellipse(...p, R * .06, R * .045, -.4, 0, TAU); x.fill(); x.fillRect(p[0] + R * .035, p[1] - R * .2, R * .022, R * .2); }); }]
  };
  const TEX = {}, tex = k => { const e = TEX[k]; if (e && X.gl.isTexture(e)) return e; const [d, p, o] = k.split(':'), [W, H, f] = DRAW[d], c = document.createElement('canvas'); c.width = W; c.height = H; f(c.getContext('2d'), W, H, PAL[p] || PAL.steel, +o || 0); return TEX[k] = X.tex(c); };

  /* ---------- 怎麼擺 ----------
     w.o 是架起的進度 0～1，f 是面向，H 是身高，S 是身形寬度；lead 為假時只畫簡單的一片（全隊一起拿到、或天賦順手給的） */
  const ease = (w, dl, k) => clamp((w.o - dl) / (k || 1 - dl), 0, 1);
  const rows = T => w => (w.lead ? [[.2, .42, .74, .16, .62], [1.16, .3, .74, .09, .62], [.72, .5, 1, 0, 1]] : [[.62, .45, .74, 0, .9]]).map(([x, z, s, dl, a]) => { const k = ease(w, dl, .84), h = w.h * .74 * s; return { tex: T, p: [w.f * x * w.S, h * .5 + .04 + (1 - back(k)) * .9, z], w: h * .727, h, yaw: -w.f * .62, a: a * Math.min(1, k * 3) }; });
  const plates = T => (w, t) => (w.lead ? [[.36, .24, .42, .24], [.84, .22, .42, .16], [.6, .44, .46, 0]] : [[.6, .46, .42, 0]]).map(([x, y, s, dl], i) => { const k = ease(w, dl, .7), h = w.h * s; return { tex: T, p: [w.f * (x * w.S + (1 - back(k)) * .8), w.h * y + Math.sin(t * 1.7 + i * 1.9) * .018, .55 + i * .03], w: h * .889, h, yaw: -w.f * .5, a: Math.min(1, k * 2) * (i ? .86 : 1) }; });
  const spikes = T => w => (w.lead ? [[.24, .52, -.2, .2], [1.12, .6, .24, .1], [.5, .86, -.1, .05], [.82, .78, .1, 0]] : [[.5, .5, -.1, 0], [.78, .62, .1, .1]]).map(([x, s, r, dl], i) => { const k = back(ease(w, dl, .8)), h = w.h * s; return { tex: T, p: [w.f * x * w.S, h * (k - .5), .5 + i * .03], w: h * .36, h, yaw: -w.f * .3, rot: -r * w.f, a: Math.min(1, k * 2) }; });
  const orbit = (T, n) => (w, t) => pts(w.lead ? n : 3, (a, i) => { const k = ease(w, i * .06, .6), q = a + t * .55, r = (.62 + (1 - out(k)) * .9) * w.S, h = w.h * .66, near = Math.sin(q); return { tex: T, p: [Math.cos(q) * r, w.h * .46 + Math.sin(t * 1.3 + i) * .03, .15 + near * .55], w: h * .43, h, yaw: Math.PI / 2 - q, rot: .16 * w.f, a: k * (.84 + .16 * near) }; });
  const hoops = T => (w, t) => (w.lead ? [[.62, 1.02, .3, .5, 1], [.3, .9, -.35, .62, -1.3]] : [[.42, .8, .25, .6, 1]]).map(([y, s, r, e, v], i) => { const k = out(ease(w, i * .15, .8)), q = w.h * s * (1.5 - .5 * k) * Math.max(1, w.S * .8); return { tex: T, p: [0, w.h * y, .5 + i * .05], w: q, h: q, sq: e * .6, tilt: r * w.f, rot: t * 1.5 * v + (1 - k) * 4, a: k }; });
  const dust = (B, w) => { const a = w.n.a; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) B.fx.add({ t: 'smoke', p: [a.x + w.f * .7, .1, a.z + .4], v: [s * rnd(.8, 2.4), rnd(.1, .5), 0], c: '#9a8e7a', s: .3, s1: .95, life: rnd(.4, .8), a: .4, add: false, drag: 3, age: -.2 }); if (w.lead && !B.reduce) B.fx.after(.22, () => B.shake(.32)); };
  const motes = (t, cs) => (B, w) => { const a = w.n.a; for (let i = 0; i < (w.lead ? 14 : 6); i++) { const q = i / 14 * TAU; B.fx.add({ t, p: [a.x + Math.cos(q) * .8 * w.S, .1, a.z + .3 + Math.sin(q) * .2], v: [-Math.cos(q) * .3, rnd(1.6, 2.6), 0], c: cs[i % cs.length], s: .16, s1: .03, life: rnd(.5, .9), drag: .8 }); } };
  const mk = (p, y, x, open, panes, raise) => { const C = PAL[p]; return { c: C[2], chips: C.slice(0, 4), y, x, open, panes, raise: raise || motes('star', [C[2], C[3]]) }; };
  /* 拿盾的人：護盾附在自己手上那面盾，撐著的時候一直舉著。part 是哪個部件，c 盾心、u 盾高的一半（插圖座標），pose 是舉盾的姿勢 */
  const HOLD = {
    fighter: { part: 'armB', shape: 'guard', c: [496, 348], u: 126, pose: { armB: [-19, 14, -30, 1.1, 1.1], body: [-3], head: [3], cape: [5] } },
    skeleton: { part: 'armB', shape: 'round', c: [492, 406], u: 97, pose: { armB: [-24, 8, -22, 1.12, 1.12], body: [-3], head: [3] } },
    goldknight: { part: 'armB', shape: 'tower', c: [599, 562], u: 250, pose: { armB: [-5, 6, -34, 1.03, 1.03], body: [-2], head: [2] } }
  };
  /* 切面玻璃（形狀和彩光在 facets.js）：shape 是罩子或盾，line 稜線粗細，body 玻璃本身多濃，face 中間留多淡才不會蓋住臉 */
  const lin2 = c => G.art.color.hex2rgb(c).map(v => v * v);
  const cut = (p, shape, o) => Object.assign(mk(p, .5, .7, .55, () => []), { shape, rgb: lin2(PAL[p][2]), tint: .8, bevel: .035 }, o);
  const KIND = {
    wall: cut('gold', 'guard', { y: .56, line: .0055, bevel: .026, body: .2, face: .7, pow: .62 }), steel: mk('steel', .42, .7, .42, rows('heater:steel'), dust), bulwark: cut('steel', 'guard', { y: .5, line: .0055, bevel: .026, body: .2, face: .7, pow: .6 }),
    arcane: cut('blue', 'dome', { line: .0065, body: .16, face: .2, pow: .58 }), sun: cut('gold', 'dome', { line: .0065, body: .16, face: .2, pow: .52, tint: .5 }), shade: cut('shade', 'dome', { line: .0065, body: .22, face: .2, pow: .62, tint: .45, raise: motes('smoke', ['#8a4ad0', '#5a2a98']) }), mirror: cut('mirror', 'dome', { line: .0065, body: .18, face: .26, pow: .52, tint: .62 }),
    aegis: cut('gold', 'arch', { line: .0065, bevel: .034, body: .24, face: .6, pow: .8, tint: .5 }), hide: mk('bronze', .46, .6, .45, plates('plate:bronze'), dust), stone: mk('stone', .46, .6, .45, plates('plate:stone'), dust), forge: mk('forge', .46, .6, .5, plates('plate:forge'), motes('flame', ['#ff9838', '#ffd890'])),
    veil: mk('dusk', .46, .5, .5, orbit('leaf:dusk', 6), motes('smoke', ['#34466a', '#5a7a98'])), petal: mk('petal', .46, .5, .55, orbit('leaf:petal', 7)), wind: mk('jade', .46, .5, .5, hoops('hoop:jade')), song: mk('rose', .46, .5, .55, hoops('hoop:rose:6')), ice: mk('ice', .36, .66, .45, spikes('crystal:ice'))
  };
  /* 誰的盾長什麼樣：英雄看職業，怪物看招式的 fx */
  const CLS = { fighter: 'wall', wizard: 'arcane', cleric: 'sun', paladin: 'aegis', barbarian: 'hide', rogue: 'veil', monk: 'wind', bard: 'song', warlock: 'shade' }, FXK = { fire: 'forge', frost: 'ice', petal: 'petal', heal: 'petal', holy: 'sun', dark: 'shade', mirror: 'mirror' }, MOVE = { 'gargoyle.stone': 'stone', 'glasssmith.forge': 'forge' }, ITEM = { scrollward: 'arcane' };
  /* 回傳 [種類, 是不是完整的那一種] */
  const pick = (B, t) => { const c = B.cur, u = t.u, own = c && c.s.side === t.side, by = own ? c.s.u : u; if (t.side === 'foe') return [own && MOVE[by.def.id + '.' + c.move] || own && FXK[c.fxn] || (/^(mirror|gargoyle)/.test(u.def.id) ? { m: 'mirror', g: 'stone' }[u.def.id[0]] : 'steel'), !!own && c.s === t]; if (!own && B.itemWard) return [B.itemWard, true]; return [CLS[by.cls] || 'steel', !!own && (c.s === t || c.one)]; };

  G.WARD_ITEM = ITEM; G.WARD_KINDS = Object.keys(KIND);
  G.Wards = class {
    constructor(B) { this.B = B; this.m = new Map(); this.sh = []; this.gl = []; /* 切面的碎片 */ this.t = 0; this.b = null; }
    has(n) { const w = this.m.get(n.u.uid); return !!w && !w.end; }
    /* 得到護盾。一個人身上可以疊著好幾層：手上的盾（hand）、罩住全身的（dome）、其他圍在身邊的（body），各留最新的一種。
       同一種再拿一次就原地再亮一次；拿盾的人不管是誰給的護盾，手上那面都會亮。層（w.L）沿用 w 的位置、受擊和淡出，只有種類和架起進度是自己的 */
    gain(n) {
      let [kind, lead] = pick(this.B, n); const own = HOLD[n.u.fig], foe = n.side === 'foe', B = this.B, a = n.a; if (kind === 'steel' && own) kind = 'bulwark'; let w = this.m.get(n.u.uid);
      if (!w || w.end) this.m.set(n.u.uid, w = { n, L: [], f: a.flip, h: clamp(a.height, 1.1, 2.6), S: clamp(n.w / 1.1, 1, 2), hit: 0, max: n.v.block, end: 0, vis: 1, ph: [...B.units.keys()].indexOf(n.u.uid) * .382 }); w.max = Math.max(w.max, n.v.block);
      const form = k => KIND[k].shape === 'dome' ? 'dome' : own && KIND[k].shape === 'guard' ? 'hand' : 'body', put = (k, lead) => { const F = form(k), i = w.L.findIndex(q => q.form === F), q = w.L[i]; if (q && (q.kind === k || !lead)) { if (lead && !q.lead) { q.lead = lead; q.o = 0; } q.glow = 1; return; } if (!q && !lead && w.L.length) { for (const v of w.L) v.glow = 1; return; } const v = Object.assign(Object.create(w), { kind: k, K: KIND[k], form: F, lead, o: 0, glow: 1 }); if (q) w.L[i] = v; else w.L.push(v); v.K.raise(B, v); B.st.light([a.x + v.f * .7, 1.1, a.z + 1], G.art.color.hex2rgb(v.K.c).map(c => c * 1.4), 4.5, .5); };
      put(KIND[kind] ? kind : 'steel', lead); if (own && !w.L.some(q => q.form === 'hand')) put(foe ? 'bulwark' : 'wall', true); w.L.sort((p, q) => (p.form === 'dome') - (q.form === 'dome')); const top = w.L[w.L.length - 1]; w.kind = top.kind; w.K = top.K; /* 最外面那一層先被打到 */
    }
    spot(w) { return [w.n.a.x + w.f * w.K.x * w.S, w.n.a.y + w.h * w.K.y, w.n.a.z + .7]; }
    /* 擋下來了：往後一震，從被打的地方濺出玻璃屑 */
    shape(w) { const h = HOLD[w.n.u.fig]; return w.K.shape === 'guard' && h ? h.shape : w.K.shape; }
    /* 切面玻璃的點換成世界座標：盾跟著手走，罩子包住全身。沒拿盾的人拿到舉盾的護盾，就立在身前 */
    at(w) {
      const a = w.n.a, e = w.hit * w.hit * (w.pow || 0), j = this.B.reduce ? 0 : e * Math.sin(w.hit * 34), dx = -w.f * e * .1 + j * .03, h = HOLD[w.n.u.fig];
      if (this.shape(w) === 'dome') { const R = w.h * .62, rx = Math.min(R * .86, 1.12) * Math.max(1, w.S * .9); /* 太寬會壓到隔壁的人 */ return p => [a.x + p.x * rx * w.f + dx, a.y + a.lift * .5 + w.h * .53 - p.y * R, a.z + .75 + (p.z || 0) * .3]; }
      if (!h || w.K.shape === 'arch') { const big = w.K.shape === 'arch', u = w.h * (big ? .5 : .25), y = big ? u * .98 : w.h * .5; return p => [a.x + w.f * ((big ? .62 : .5) * w.S + p.x * u * (big ? .86 : 1)) + dx, a.y + a.lift * .5 + y - p.y * u, a.z + .5]; }
      const F = a.T.a.fig, m = a.mats()(h.part), s = G.PX * a.scale, zi = a.T.a.parts.findIndex(p => p.id === h.part) * .003 + .0015; return p => { const x = h.c[0] + p.x * h.u, y = h.c[1] + p.y * h.u; return [a.x + (m[0] * x + m[2] * y + m[4] - F.w / 2) * s * a.flip, a.y + (F.gy - (m[1] * x + m[3] * y + m[5])) * s + a.lift, a.z + zi + (p.z || 0) * .2]; };
    }
    /* 平常淡淡的，慢慢地淡出淡入，每個人錯開（ph）；剛架起、被打到的那一下才整個亮起來，再退回去。減少動態時停在中間。
       k 是 0（平常）～1（全亮），face 是玻璃面、edge 是稜線的濃淡：稜線退得比較少，才看得出多面體的形狀 */
    calm(w) { const e = clamp(Math.max(w.glow, w.hit * 1.6, (1 - w.o) * 2), 0, 1), k = e * e * (3 - 2 * e), b = this.B.reduce ? 0 : Math.sin((this.t / 4.6 + w.ph) * TAU); return { k, face: mix(.27 + .11 * b, 1, k), edge: mix(.55 + .2 * b, 1, k) }; }
    /* 這一刻的彩光：剩越少越淡，被打的地方往外盪一圈 */
    look(w) { const K = w.K, q = this.calm(w), f = q.face / q.edge, left = clamp(w.n.v.block / (w.max || 1), 0, 1); return { t: this.t, c: K.rgb, o: w.o, glow: w.glow * .22, hit: w.hit, from: this.shape(w) === 'dome' ? [.8, -.1] : [.2, 0], calm: this.B.reduce, tint: K.tint, bevel: K.bevel, pow: K.pow * (.72 + .28 * left) * f, body: K.body * f, line: K.line, dim: f => f.zone ? .8 : mix(K.face, 1, clamp((f.d - .3) / .5, 0, 1)) }; }
    hurt(n, k) { const w = this.m.get(n.u.uid), B = this.B; w.hit = 1; w.pow = clamp(.5 + k, .5, 1.3); for (const q of w.L) q.glow = 1; const p = this.spot(w); B.fx.flash(p, w.K.c, (.8 + k * .5) * (w.K.shape ? .5 : 1), .16); B.fx.burst(p, w.K.chips, { t: 'shard', n: 7, sp: 3, s: .13, vr: 14, g: 9, dx: w.f * 2, up: 1.4, life: .7, add: false }); if (!B.reduce) B.shake(.16 + k * .2); }
    /* 打破：照盾面切成一塊一塊飛出去 */
    smash(n) {
      const w = this.m.get(n.u.uid), B = this.B, p = this.spot(w), dir = -w.f; w.hit = .5;
      for (const l of w.L) { l.o = 1; if (l.K.shape) this.gl.push(...G.Facets.shatter(this.shape(l), this.at(l), this.look(l), dir)); for (const q of l.K.panes(l, this.t)) this.cut(q, l, dir); } this.m.delete(n.u.uid);
      B.fx.flash(p, '#ffffff', w.K.shape ? .5 : 1.5, .16); /* 切面玻璃自己會裂開，白光太大反而看不到 */ if (!w.K.shape) B.fx.ring(p, w.K.c, { s: .5, s1: 3.2, life: .35 }); B.fx.burst(p, w.K.chips, { t: 'shard', n: 16, sp: 5, s: .16, vr: 14, g: 9, dx: dir * 2, up: 1.6, life: .9, add: false }); B.st.light([p[0], p[1], p[2] + .5], G.art.color.hex2rgb(w.K.c).map(v => v * 2), 6, .35); if (!B.reduce) { B.shake(.5); B.hitstop(.08, 70); }
    }
    cut(q, w, dir) {
      const N = 4, M = 5, P = [], C = this.corner(q, w), low = X.quality < .5; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) P.push([(i + (i && i < N ? rnd(-.32, .32) : 0)) / N, (j + (j && j < M ? rnd(-.32, .32) : 0)) / M]);
      for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = P[j * (N + 1) + i], b = P[j * (N + 1) + i + 1], c = P[(j + 1) * (N + 1) + i + 1], d = P[(j + 1) * (N + 1) + i]; for (const V of low ? [[a, b, c, d]] : Math.random() < .5 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]) { const u = V.reduce((s, v) => s + v[0], 0) / V.length, v = V.reduce((s, r) => s + r[1], 0) / V.length, o = C(u, v), x = u - .5, y = .5 - v; this.sh.push({ tex: q.tex, a: q.a, p: o, V: V.map(r => { const z = C(r[0], r[1]); return [z[0] - o[0], z[1] - o[1], z[2] - o[2], r[0], r[1]]; }), v: [dir * rnd(.6, 3.2) + x * 3.4, y * 3 + rnd(.6, 2.8), rnd(-.2, 1.6)], r: 0, vr: rnd(-7, 7), q: 0, vq: rnd(-8, 8), t: 0, life: rnd(.8, 1.25) }); } }
    }
    /* 時間到或主人倒下：淡掉，不碎 */
    drop(n) { const w = this.m.get(n.u.uid); if (w) w.end = w.end || .001; }
    sync() { for (const w of this.m.values()) if (w.n.gone || !(w.n.v.block > 0)) this.drop(w.n); }
    update(dt) {
      this.t += dt; for (const [id, w] of this.m) { for (const q of w.L) { q.o = Math.min(1, q.o + dt / q.K.open); q.glow = Math.max(0, q.glow - dt * 1.7); } w.hit = Math.max(0, w.hit - dt * 2.4); if (w.end) w.end += dt * 3; if (w.end > 1 || w.n.gone && !w.end) { this.m.delete(id); continue; } for (const q of w.L) if (q.K.shape && !this.B.reduce && w.vis > .8 && !w.end && Math.random() < dt * 1.5) { const p = G.Facets.spark(this.shape(q), this.at(q)); this.B.fx.add({ t: 'star', p: [p[0], p[1], p[2] + .02], c: ['#ffd0f0', '#c8f4ff', '#fff4c0', '#d8ffd8'][Math.floor(Math.random() * 4)], s: .34, s1: .08, life: .5, a: .9, vr: 1.2 }); } const a = w.n.a, far = Math.abs(a.x - w.n.home[0]) + Math.abs(a.k[0]) + a.lift; w.vis += ((far > .7 ? .25 : 1) - w.vis) * Math.min(1, dt * 10); }
      for (const s of this.sh) { s.t += dt; s.v[1] -= 9.5 * dt; for (let i = 0; i < 3; i++) s.p[i] += s.v[i] * dt; s.r += s.vr * dt; s.q += s.vq * dt; if (s.p[1] < .04) { s.p[1] = .04; s.v[1] *= -.3; s.v[0] *= .5; s.vr *= .4; s.vq *= .4; } } this.sh = this.sh.filter(s => s.t < s.life); this.gl = G.Facets.step(this.gl, dt);
      for (const n of this.B.units.values()) { const h = HOLD[n.u.fig]; if (!h) continue; const w = this.m.get(n.u.uid), on = w && !w.end && !n.gone && !(n.a.anim && n.a.anim.name === 'down'), H = n.a.hold || (n.a.hold = { k: 0, p: h.pose, part: h.part }); H.k += ((on ? 1 : 0) - H.k) * Math.min(1, dt * (on ? 11 : 6)); }
    }
    /* 盾面上 (u, v) 對應的世界座標 */
    corner(q, w) { const a = w.n.a, e = w.hit * w.hit * (w.pow || 0), j = this.B.reduce ? 0 : e * Math.sin(w.hit * 34), dx = -w.f * e * .16 + j * .05, yaw = (q.yaw || 0) + j * .12, cy = Math.cos(yaw), sy = Math.sin(yaw), c = Math.cos(q.rot || 0), s = Math.sin(q.rot || 0), o = [a.x + q.p[0] + dx, a.y + a.lift * .5 + q.p[1], a.z + q.p[2]]; return (u, v) => { const x = (u - .5) * q.w, y = (.5 - v) * q.h; let X0 = x * c - y * s, Y0 = x * s + y * c; if (q.sq) { /* 躺平的圓環 */ const m = Math.cos(q.tilt), k = Math.sin(q.tilt), Z = Y0 * q.sq; [X0, Y0] = [X0 * m - Z * k, X0 * k + Z * m]; } return [o[0] + X0 * cy, o[1] + Y0, o[2] + X0 * sy]; }; }
    draw(st, P) {
      if (!this.m.size && !this.sh.length && !this.gl.length) return; const gl = X.gl, b = this.b || (this.b = X.batch([3, 2, 4], 1500)), u = P.pane.use(), by = {}; gl.uniformMatrix4fv(u.vp, false, st.vp); gl.uniform3fv(u.eye, st.eye); gl.uniform3fv(u.fogC, st.theme.fog.c); gl.uniform1f(u.fogD, st.theme.fog.d); gl.uniform1f(u.lod, 0); gl.uniform1i(u.tc, 0); gl.enable(gl.BLEND); gl.depthMask(false); gl.disable(gl.CULL_FACE);
      const L = [...this.m.values()].sort((p, q) => p.n.a.z - q.n.a.z);
      for (const w of L.flatMap(w => w.L)) { const left = clamp(w.n.v.block / (w.max || 1), 0, 1), idle = this.calm(w), al = mix((.5 + .16 * left) * 1.5 * idle.face, .92, idle.k) * w.vis * (w.end ? Math.max(0, 1 - w.end) : 1); const fade = w.vis * (w.end ? Math.max(0, 1 - w.end) : 1); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); if (w.K.shape) { /* 好幾個人都罩著時，只有最前面那個完整，疊在後面的淡一點，臉才看得清楚 */ const back = w.form === 'dome' && L.some(q => q.n.a.z > w.n.a.z + .05 && Math.sign(q.f) === Math.sign(w.f) && q.L.some(v => v.form === 'dome')); G.Facets.draw(st, this.shape(w), this.at(w), this.look(w), fade * idle.edge * (back ? .62 + .38 * w.hit : 1)); continue; } P.pane.use(); const SH = []; for (const q of w.K.panes(w, this.t)) { if (q.w < .02 || q.a < .01) continue; const C = this.corner(q, w), k = 1.12 + w.glow * .4 + w.hit * w.hit * .75; gl.uniform1f(u.add, 0); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); X.bind(0, tex(q.tex)); for (const [s, t] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) b.push(...C(s, t), s, t, k, k, k, q.a * al); b.flush(); SH.push([tex(q.tex), [C(0, 0), C(1, 0), C(1, 1), C(0, 1)], SH.length + 1, q.a * fade * idle.edge]); } G.Facets.sheen(st, SH, { t: this.t, c: w.K.rgb || (w.K.rgb = lin2(w.K.c)), tint: .72, pow: .6, body: 0, line: .01, bevel: .01, hit: 0, from: [0, 0], glow: w.glow * .15, calm: this.B.reduce }); }
      G.Facets.bits(st, this.gl); P.pane.use();
      gl.uniform1f(u.add, 0); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); for (const s of this.sh) (by[s.tex] = by[s.tex] || []).push(s);
      for (const k in by) { X.bind(0, tex(k)); for (const s of by[k]) { const c = Math.cos(s.r), n = Math.sin(s.r), e = Math.cos(s.q), al = s.a * Math.min(1, (s.life - s.t) * 3), g = 1.3 + 1.6 * Math.max(0, 1 - s.t * 4), V = s.V.map(v => { const x = v[0] * e; return [s.p[0] + x * c - v[1] * n, s.p[1] + x * n + v[1] * c, s.p[2] + v[2], v[3], v[4]]; }); for (let i = 1; i < V.length - 1; i++) for (const v of [V[0], V[i], V[i + 1]]) b.push(...v, g, g, g, al); } b.flush(); }
    }
  };
})(globalThis.G);
