/* 戰鬥演出：依序播放規則引擎送出的事件（C.take()），負責走位、動作、鏡頭、特效與打擊感。
   介面（血條、數字、骰子）透過 on(e) 回呼在「畫面真的發生」的那一刻更新。 */
(function (G) {
  'use strict';
  const { OX, OZ } = G.ARENA, rnd = (a, b) => a + Math.random() * (b - a), sm = G.smooth, out = t => 1 - Math.pow(1 - t, 3), inn = t => t * t;
  const LIFT = -.085, LIFTP = -.13; /* 腳底線往上挪的量（畫面高度的一半為 1） */
  const FWD = () => innerWidth / innerHeight < .95 ? 1.9 : 0; /* 直拿時敵人站得很後面：整個隊形（連鏡頭和燈）往前移，才不會被場景的柱子擋住 */
  const PITCH = -.022; /* 鏡頭略微往下看 */
  const TALL = () => innerHeight < 560 ? .55 : .52; /* 最高的角色最多佔畫面高度的幾成 */
  const tone = h => G.art.color.hex2rgb(h).map(v => Math.pow(v, 2.2));
  const DUST = { crypt: 'dust', fungal: 'spore', foundry: 'ember', frost: 'snow', cathedral: 'gold', garden: 'petal' };

  const SND = (n, o) => { if (G.ui && G.ui.sfx) G.ui.sfx(n, o); };
  /* 插圖的輪廓：每格 .07 單位的小遮罩，加上左右範圍（略去細長的觸鬚與翅尖）。用來排站位，免得後排被前排整個擋住 */
  const SIL = new Map(), CELL = .07, silhouette = id => {
    let e = SIL.get(id); if (e) return e; const f = G.art.figures[id], S = G.PX / CELL, c = G.art.still(id, { scale: S, cache: false }), w = c.width, H = c.height, d = c.getContext('2d').getImageData(0, 0, w, H).data, m = new Uint8Array(w * H), col = new Float32Array(w); let sum = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 90) { m[y * w + x] = 1; col[x]++; sum++; }
    let a = 0, l = 0, r = w; for (let x = 0; x < w; x++) { a += col[x]; if (a < sum * .05) l = x; if (a < sum * .95) r = x; } let top = 0; while (top < H - 1 && !m.subarray(top * w, (top + 1) * w).some(Boolean)) top++; e = { m, w, h: H, top, sum, gy: (f.gy || f.h) * S, l: (w / 2 - l) * CELL, r: (r - w / 2) * CELL }; SIL.set(id, e); return e;
  };
  /* b 站在 a 前面、中心相距 dx 時，a 被遮住的比例 */
  const covered = (a, b, dx) => {
    const A = silhouette(a.u.fig), B = silhouette(b.u.fig), ka = a.a.scale, kb = b.a.scale, fa = a.a.flip, fb = b.a.flip; let n = 0;
    for (let y = 0; y < A.h; y++) { const v = Math.round(B.gy - (A.gy - y) * ka / kb); if (v < 0 || v >= B.h) continue; for (let x = 0; x < A.w; x++) if (A.m[y * A.w + x]) { const u = Math.round(B.w / 2 + ((x - A.w / 2) * fa * ka - dx / CELL) * fb / kb); if (u >= 0 && u < B.w && B.m[v * B.w + u]) n++; } } return n / Math.max(1, A.sum);
  };
  /* 直拿用：站在 (x, z) 的 a 被更靠近鏡頭的 b 遮住多少，臉在的上半身加倍計算。far：鏡頭離舞台多遠，PY：鏡頭多高 */
  const PY = 10, hidden = (p, q, far) => {
    const A = silhouette(p.n.u.fig), B = silhouette(q.n.u.fig), ka = p.n.a.scale, kb = q.n.a.scale, k = (far - q.z) / (far - p.z), top = A.top; let n = 0, all = 0;
    for (let y = top; y < A.h; y += 2) { const Y = (A.gy - y) * CELL * ka, v = Math.round(B.gy - ((Y - PY) * k + PY) / kb / CELL), w = y < top + (A.gy - top) * .5 ? 2 : 1, sky = v < 0 || v >= B.h; for (let x = 0; x < A.w; x += 2) if (A.m[y * A.w + x]) { all += w; if (sky) continue; const u = Math.round(B.w / 2 + ((p.x + (x - A.w / 2) * CELL * p.n.a.flip * ka) * k - q.x) * q.n.a.flip / kb / CELL); if (u >= 0 && u < B.w && B.m[v * B.w + u]) n += w; } } return n / Math.max(1, all);
  };
  /* 左右相鄰兩者的最小間距：讓站後面的那個最多被擋住 lim */
  const spacing = (l, r, rFront, lim) => { let q = .9; while (q < 3.4 && (rFront ? covered(l, r, q) : covered(r, l, -q)) > lim) q += .08; return q; };
  /* 同一排相鄰的兩位英雄（l 在左、站前面）要隔多遠：身體最多擋住一成，臉幾乎不能擋到 */
  const apart = (l, r) => {
    const A = silhouette(r.u.fig), B = silhouette(l.u.fig), f = G.art.figures[r.u.fig], S = G.PX / CELL, c = (f.crop || [f.w * .3, 0, f.w * .4, f.w * .4]).map(v => v * S), up = Math.round(B.gy - A.gy);
    const face = q => { let n = 0, all = 0; for (let y = Math.floor(c[1]); y < c[1] + c[3]; y++) for (let x = Math.floor(c[0]); x < c[0] + c[2]; x++) if (A.m[y * A.w + x]) { all++; const u = Math.round(B.w / 2 + x - A.w / 2 + q / CELL), v = y + up; if (v >= 0 && v < B.h && u >= 0 && u < B.w && B.m[v * B.w + u]) n++; } return n / Math.max(1, all); };
    let q = 1.36; while (q < 1.66 && (covered(r, l, -q) > .1 || face(q) > .04)) q += .06; return q;
  };
  class Battle3D {
    constructor() { const st = this.st = new G.Stage(); this.fx = st.fx = new G.FX(); st.fxTop = true; st.post = { bloom: .55, vig: .62, expo: 1.06, desat: 0, ab: 0, fade: 0 }; this.units = new Map(); this.timers = []; this.tw = []; this.speed = 1; this.slow = 1; this.on = () => { }; this.cam = { x: 0, y: 0, zoom: 1, roll: 0 }; this.want = { x: 0, y: 0, zoom: 1, roll: 0 }; this.shakeK = 1; st.onUpdate = dt => this.tick(dt); this.marks = new Map(); this.t = 0; this.frames = 0; this.dim = 1; this.dimW = 1; this.glim = 1; }
    get playing() { return !!this._playing; }
    /* ---------- 佈置 ---------- */
    setup(C, run, o) {
      o = o || {}; this.C = C; this.run = run; this.boss = !!(C.bt && C.bt.boss); const th = G.get('biome', run.biome || 'crypt'); this.th = th; this.fx = this.st.fx = new G.FX(); G.buildArena(this.st, th, run.seed + ':' + run.fights, { boss: this.boss }); this.st.actors = []; this.st.lights = []; G.dressSets(this.st, this.st.sets); this.wards = this.st.wards = new G.Wards(this); this.units.clear(); this.marks.clear(); this.timers = []; this.tw = [];
      for (const h of C.heroes) this.addUnit(h); for (const f of C.foes) if (!f.dead) this.addUnit(f); this.layout(true); this.frame(true); this.st.speed = this.speed; this.warm = C.heroes.map(h => [h.fig, h.skills.map(s => s.def.id)]);
    }
    addUnit(u) {
      const big = u.boss; const a = new G.Actor(u.fig, { flip: u.side === 'hero' ? 1 : -1, scale: u.elite ? 1.14 : u.summoned ? .86 : 1, S: big ? (G.gfx.quality < .7 ? .6 : .9) : G.gfx.quality < .5 ? .7 : 1 }); a.uid = u.uid; const w = a.T.a.fig.w * G.PX * a.scale; const pal = Object.values(a.T.a.fig.pal || {}).filter(c => /^#[0-9a-f]{6}$/i.test(c)); a.chips = pal.length ? pal.slice(0, 8) : ['#ffffff'];
      const n = { u, a, side: u.side, w: big ? w * .62 : Math.min(2, w * ({ beast: .56, blob: .5, float: .46 }[a.rig] || .42)), v: { hp: u.hp, max: u.max, block: u.block, st: Object.assign({}, u.st), res: u.res }, home: [0, 0], au: {} }; if (big) n.L = n.R = n.w * .5; else { const e = silhouette(u.fig), k = a.scale, f = a.flip > 0; n.L = (f ? e.l : e.r) * k; n.R = (f ? e.r : e.l) * k; } this.units.set(u.uid, n); this.st.actors.push(a); a.crack = this.crackOf(n); if (u.down) { a.pose = {}; G.Anim.play(a, 'down', { hold: 1 }); a.anim.t = a.anim.dur; a.back = .4; } return n;
    }
    crackOf(n) { const k = 1 - n.v.hp / n.v.max; return k <= .02 ? 0 : Math.pow(k, 1.15) * (n.side === 'hero' ? .95 : .85); }
    living(side) { return [...this.units.values()].filter(n => n.side === side && !n.gone); }
    /* 站位：英雄在左、敵人在右，前後排錯開；首領居中，僕從站兩側 */
    layout(now) {
      if (innerWidth / innerHeight < .95) return this.stairs(now);
      const put = (n, x, z) => { n.home = [OX + x, OZ + z]; if (now || n.fresh) { n.a.x = n.home[0]; n.a.z = n.home[1]; n.fresh = 0; } else this.tween(.45, t => { n.a.x = G.lerp(sx, n.home[0], t); n.a.z = G.lerp(sz, n.home[1], t); }, sm); const sx = n.a.x, sz = n.a.z; };
      const H = this.living('hero').sort((a, b) => a.u.i - b.u.i); let gap = 1.36; H.forEach((n, i) => { if (i) gap = Math.max(gap, apart(n, H[i - 1])); }); /* 英雄的腳踩在同一條線上，間距都一樣寬：以最需要空間的那兩位為準。大家面向右邊，所以左邊的站前面一點點，才不會擋到臉 */ H.forEach((n, i) => put(n, -1.35 - i * gap, .42 + i * .01));
      /* 縮小一點（大隻的怪物擠在一起時），人和影子一起縮 */ const size = (n, k) => { if (n.s0 == null) n.s0 = n.a.scale; const s = n.s0 * k; if (now || n.fresh) n.a.scale = s; else if (Math.abs(n.a.scale - s) > .001) { const from = n.a.scale; this.tween(.45, t => { n.a.scale = G.lerp(from, s, t); }, sm); } n.sk = k; };
      const all = this.living('foe'), F = all.filter(n => !n.u.def.prop), B = F.find(n => n.u.boss); /* 骨手：英雄和骨兵中間，站在大家前面 */ for (const n of all) if (n.u.def.prop) put(n, .1, 1.5);
      if (B) { /* 首領的僕從：一左一右，第三隻站正中間的前面（只到首領胸口，擋不到臉），四隻就平均散開 */
        put(B, 2.9, -.55); const m = F.filter(n => n !== B), at = m.length > 3 ? [.8, 5, 2.2, 3.6] : [1, 4.8, 2.9], wide = Math.max(0, ...m.map(n => n.L + n.R)), k = m.length < 2 ? 1 : G.clamp((m.length > 3 ? 1.45 : 1.95) / wide, .8, 1); m.forEach((n, i) => { size(n, k * (i > 1 ? .86 : 1)); put(n, at[i % at.length], .7 + (i > 1 ? .12 : 0)); }); } else { const fr = F.filter(n => !n.u.row).sort((a, b) => a.u.slot - b.u.slot), bk = F.filter(n => n.u.row).sort((a, b) => a.u.slot - b.u.slot); if (!fr.length) fr.push(...bk.splice(0, bk.length)); 
        /* 前排在左、後排在右，依輪廓寬度排開；放不下時一起縮緊。敵人面向左邊，所以同一排由右邊的站前面，才不會擋到臉 */
        const row = fr.concat(bk), X = []; if (!row.length) return; /* 最後一個敵人剛消失時也可能重排（旋轉手機、自動降畫質） */ let q = 0; row.forEach((n, i) => { if (i) q += spacing(row[i - 1], n, i !== fr.length, .05); X.push(q); });
        const last = row[row.length - 1], L0 = row[0].L, lim = this.limit() + .08, x1 = Math.max(1.2, .45 + L0), k = q ? G.clamp((lim - x1 - last.R) / q, .4, 1) : 1, z = Math.max(innerHeight <= 560 ? 1 : .8, Math.min(1, k * 1.04)) /* 放不下就整組縮小一點，最多縮兩成；矮的手機畫面本來就小，不再縮 */, x0 = Math.max(1.2, .45 + L0 * z); row.forEach(n => size(n, z)); const kk = q ? Math.min(z, Math.max(.4, (lim - x0 - last.R * z) / q)) : 1;
        const zf = (f, j) => f ? .44 - (fr.length - 1 - j) * .02 : .12 - (bk.length - 1 - j) * .02; /* 和英雄同一條線 */
        row.forEach((n, i) => { const f = i < fr.length; put(n, x0 + X[i] * kk, zf(f, f ? i : i - fr.length)); }); }
    }
    /* 直拿：兩排。英雄在前排左邊攤開，敵人在後排高出一截；敵人的位置用輪廓一個一個試，挑大家的臉和身形露出最多的 */
    stairs(now) {
      for (const n of this.units.values()) if (n.sk && n.sk !== 1) { n.a.scale = n.s0; n.sk = 1; }
      const put = (n, x, z) => { const sx = n.a.x, sz = n.a.z; n.home = [OX + x, OZ + z + FWD()]; if (now || n.fresh) { n.a.x = n.home[0]; n.a.z = n.home[1]; n.fresh = 0; } else this.tween(.45, t => { n.a.x = G.lerp(sx, n.home[0], t); n.a.z = G.lerp(sz, n.home[1], t); }, sm); };
      const H = this.living('hero').sort((a, b) => a.u.i - b.u.i), all = this.living('foe'), F = all.filter(n => !n.u.def.prop), B = F.find(n => n.u.boss), row = F.filter(n => n !== B).sort((a, b) => a.u.row - b.u.row || a.u.slot - b.u.slot), N = row.length, mob = B && N; /* 首領帶著小怪：英雄再往前站，矮的畫面兩側還有空位就站開 */
      const asp = innerWidth / innerHeight, wide = G.clamp(asp / .5, 1, 1.6), S = mob ? G.clamp(5.1 + (asp - .462) * 28, 5.1, 8.6) : 4.7 * wide, far = G.clamp(22 + (asp - .462) * 40, 22, 26) * (mob ? 1.22 : 1) /* frame() 算出來的鏡頭距離，大約值 */, on = [], set = (n, x, z) => { const o = { n, x, z }; on.push(o); return o; };
      const Z = [-1.6, -2.4, -3.2], step = 1.25 * Math.min(1.3, wide), hide = (a, b) => a.z < b.z ? hidden(a, b, far) : hidden(b, a, far);
      H.forEach((n, i) => set(n, -S / 2 + .68 + (H.length - 1 - i) * step, [1.9, 1.65, 1.4, 1.8][i] + (mob ? .8 : 0))); if (B) set(B, S / 2 - B.R - .1, -1.5);
      const M = row.map((n, i) => { const lo = -S / 2 + n.L * .8, hi = S / 2 - n.R * .9, mid = N < 2 ? hi : G.lerp(lo, hi, B ? i / N : (i + 1) / (N + .001)); return Object.assign(set(n, G.clamp(mid, lo, hi), Z[n.u.row ? 1 : i % 2 && N > 3 ? 1 : 0]), { lo, hi, mid }); });
      const cost = m => { let c = .12 * Math.abs(m.x - m.mid); for (const o of on) if (o !== m) { const h = hide(m, o); c += h * h * 4 + h * .5; } return c; };
      for (let t = 0; t < 3; t++) { let moved = 0; for (const m of M) { let best = [cost(m) - .01, m.x, m.z]; for (const z of Z) { if (m.n.u.row && z === Z[0]) continue; for (let x = m.lo; x <= m.hi + .001; x += (m.hi - m.lo) / 14 || 9) { m.x = x; m.z = z; const c = cost(m); if (c < best[0]) { best = [c, x, z]; moved = 1; } } } m.x = best[1]; m.z = best[2]; } if (!moved) break; }
      for (const n of all) if (n.u.def.prop) put(n, S / 2 - .8, 2.15 + (mob ? .8 : 0)); /* 骨手：英雄右邊的空位，站在盾牌前面 */
      /* 同一排的錯開一點點，前後才分明 */ on.forEach((o, i) => put(o.n, o.x, o.z - i * .01));
    }
    /* 敵方最右邊可以站到哪裡：以「不必把鏡頭拉遠」為準 */
    limit() { const H = this.living('hero'), xa = Math.min(-1.5, ...H.map(n => n.home[0] - OX - Math.max(n.w * .5, n.L))) - .15, tall = Math.max(...[...this.units.values()].filter(n => !n.gone).map(n => n.a.height)), t = Math.tan(13.5 * Math.PI / 180), dz = (tall + .55) / (2 * t) / TALL(); return G.clamp(xa + 2 * t * innerWidth / innerHeight * dz * 1.04 - .15, 4.1, 5.4); }
    /* 讓雙方剛好填滿畫面 */
    frame(now) {
      const L = [...this.units.values()].filter(n => !n.gone), xa = Math.min(...L.map(n => n.home[0] - Math.max(n.side === 'hero' ? n.w * .5 : 0, n.L))) - .15, xb = Math.max(...L.map(n => n.home[0] + n.R)) + .2, asp = innerWidth / innerHeight, port = asp < .95, fov = (port ? 34 : 27) * Math.PI / 180, hw = Math.max(port ? 2.6 : 3.2, (xb - xa) / 2), tall = Math.max(...L.map(n => n.a.height)); let dz = hw / (Math.tan(fov / 2) * asp); dz = Math.max(dz, (tall + .55) / (2 * Math.tan(fov / 2)) / (port ? .42 : TALL())); const cam = () => ({ x: (xa + xb) / 2, y: port ? PY : 1.5, z: OZ + .4 + FWD() + dz, fov, sy: port ? .126 + LIFTP - PY / (dz * Math.tan(fov / 2)) : (innerHeight < 560 ? 0 : LIFT) + G.clamp(.2316 - 1.5 / (dz * Math.tan(fov / 2)), -.32, -.1) }); let b = cam(); /* 橫向畫面：不論鏡頭多遠，腳底線都固定在畫面高度的 57% 左右（桌面再往上挪一點，下方留給算式列） */
      /* 橫拿的手機：畫面矮，血條和算式會擠在一起。鏡頭退一點、戰場往上一點，頭頂仍留得住空間 */ if (!port && innerHeight <= 560 && (innerWidth >= 760 || asp >= 1.3)) { b.fov = 2 * Math.atan(Math.tan(fov / 2) / .93); b.sy = b.sy * .93 - .055; }
      /* 直向畫面：介面變高（技能多、字大）就把整個戰場往上移，血條和腳才不會被頭像列蓋住；頭頂會碰到上方資訊時，鏡頭再退遠一點 */
      if (port && this.hud) { const H = innerHeight, sp = Math.sin(PITCH), cp = Math.cos(PITCH), t = Math.tan(fov / 2), at = (y, z) => (.5 - ((cp * (y - b.y) - sp * (b.z - z)) / (sp * (y - b.y) + cp * (b.z - z)) / t - b.sy) / 2) * H; for (let i = 0; i < 5; i++) { const heads = L.map(n => at(n.a.height, n.home[1])), foot = Math.max(...L.map(n => at(0, n.home[1]))), up = foot + this.hud.plate - this.hud.top, room = Math.min(...L.map((n, j) => heads[j] - this.hud.head(n))); if (up > Math.max(0, room) + 1 && i < 4) { dz *= 1 + (up - Math.max(0, room)) / (foot - Math.min(...heads)); b = cam(); continue; } b.sy -= G.clamp(up, 0, Math.max(0, room)) / H * 2; break; } }
      if (this.base && !now) { const s = Object.assign({}, this.base); this.tween(.6, t => { for (const k in b) this.base[k] = G.lerp(s[k], b[k], t); }, sm); } else this.base = b;
    }
    /* ---------- 時間 ---------- */
    wait(s) { return new Promise(r => this.timers.push({ t: s, r })); }
    tween(d, fn, ease) { return new Promise(res => { this.tw.push({ t: 0, d, fn, ease: ease || sm, res }); }); }
    shake(k) { this.st.addShake(k * this.shakeK); }
    /* 頓格：短暫放慢時間，強調重擊 */
    hitstop(k, ms) { if (this.reduce) return; this.hsK = k; this.hs = ms / 1000 / Math.max(1, this.speed); }
    look(a, b, zoom) { const ax = a ? a.x : this.base.x, bx = b ? b.x : ax, mid = (ax * .4 + bx * .6); this.want.x = (mid - this.base.x) * .42; this.want.zoom = zoom || .86; this.want.roll = (bx > ax ? -1 : 1) * .012; }
    home() { this.want.x = 0; this.want.y = 0; this.want.zoom = 1; this.want.roll = 0; }
    tick(dt) {
      if (this.warm && ++this.frames % 3 === 0 && !G.reelWarm(this.warm)) this.warm = null; /* 逐格動畫趁空檔先畫好，三格畫面畫一張 */
      this.t += dt; const st = this.st; if (this.wards) this.wards.update(dt); for (const w of this.timers.slice()) { w.t -= dt; if (w.t <= 0) { this.timers.splice(this.timers.indexOf(w), 1); w.r(); } } for (const w of this.tw.slice()) { w.t += dt; const k = Math.min(1, w.t / w.d); w.fn(w.ease(k)); if (k >= 1) { this.tw.splice(this.tw.indexOf(w), 1); w.res(); } }
      const c = this.cam, w = this.want, q = 1 - Math.exp(-dt * 7); for (const k in c) c[k] += (w[k] - c[k]) * q; const b = this.base; if (!b) return; const f = this.free || { dx: 0, dy: 0, dz: 1 };
      st.cam.fov = b.fov * c.zoom; st.cam.p = [b.x + c.x + Math.sin(this.t * .35) * .07 + f.dx, b.y + c.y + Math.sin(this.t * .5) * .03 + f.dy, OZ + .4 + (b.z - OZ - .4) * f.dz]; st.cam.yaw = 0; st.cam.pitch = PITCH; st.cam.roll = c.roll; st.cam.sy = b.sy * (2 - c.zoom); st.cam.sx = 0;
      const gl = this.glimW == null ? 1 : this.glimW; this.glim += (gl - this.glim) * (1 - Math.exp(-dt * 2.4)); /* 燈火剩幾成：跨段時整個戰場跟著暗一階（bonehand.js） */ this.dim += (this.dimW - this.dim) * q; st.bakeK = .35 + .65 * this.glim; st.lamp = { p: [b.x, 3.3, OZ + 3.6 + FWD()], c: this.th.lamp.map(v => v * .95 * this.dim * this.glim), r: 14 }; st.post.expo = 1.06 * (.72 + .28 * this.dim * this.glim);
      const D = DUST[this.th.id]; st.fx.ambient(st, D, [b.x - 6, .1, OZ - 1.4, b.x + 6, 3.4, OZ + 2.4], .45);
      for (const n of this.units.values()) { if (n.gone) continue; const a = n.a, S = n.v.st; const hid = S.hidden || S.phased; const ta = hid ? .42 : 1; a.alpha += (ta - a.alpha) * q; const cold = S.chill ? Math.min(1, S.chill / 6) : 0, rock = S.fortify ? 1 : 0; a.tint = [1 - cold * .35 - rock * .3, 1 - cold * .08 - rock * .28, 1 - rock * .22]; for (const id in S) { const A = G.AURA[id]; if (!A || a.alpha < .1) continue; n.au[id] = (n.au[id] || 0) + dt * A[0]; while (n.au[id] > 1) { n.au[id]--; A[1](this, a); } } if (n.v.hp > 0 && n.v.hp / n.v.max < .25 && n.side === 'hero' && Math.random() < dt * 3) st.fx.add({ t: 'shard', p: [a.x + rnd(-.3, .3), a.height * rnd(.3, .9), a.z + .2], v: [rnd(-.4, .4), .2, 0], c: G.art.color.hex2rgb(n.u.def.color || '#ffffff'), s: .1, life: 1, g: 5, vr: 8, a: .8 }); }
      for (const [uid, m] of this.marks) { const n = this.units.get(uid); if (!n || n.gone) continue; const r = Math.max(1.1, n.w * 1.05); st.fx.add({ t: 'ring', p: [n.a.x, .03, n.a.z + .1], c: m.c, s: r * (1 + Math.sin(this.t * 5) * .03), life: Math.max(.02, dt * 1.6), flat: 1, layer: 'under', a: m.a || .9 }); if (m.rune) st.fx.add({ t: 'rune', p: [n.a.x, .02, n.a.z + .1], c: m.c, s: r * 1.15, life: Math.max(.02, dt * 1.6), flat: 1, layer: 'under', a: .5, rot: this.t * .5 }); }
    }
    update(dt) { let k = this.slow; if (this.hs > 0) { this.hs -= dt; k = this.hsK; } this.st.speed = this.speed * k; this.st.update(dt); }
    render() { this.st.render(); }
    mark(uid, c, o) { this.marks.set(uid, Object.assign({ c: tone(c) }, o)); }
    unmark(uid) { if (uid) this.marks.delete(uid); else this.marks.clear(); }
    /* 給介面用：單位某個高度的螢幕座標（以站位為準，避免血條跟著衝刺亂跑） */
    screen(uid, k) { const n = this.units.get(uid); if (!n) return null; return this.st.project([n.home[0], n.a.height * (k == null ? 1 : k) + (k == null || k >= 1 ? .1 : 0), n.home[1]]); }
    screenNow(uid, k) { const n = this.units.get(uid); if (!n) return null; return this.st.project([n.a.x + n.a.flip * n.a.k[0], n.a.height * (k == null ? .6 : k) + n.a.lift + n.a.k[1], n.a.z + .2]); }

    /* ---------- 播放事件 ---------- */
    async play(evs) { this._playing = (this._playing || 0) + 1; try { for (let i = 0; i < evs.length; i++) await this.step(evs[i], evs, i); await this.finish(); } finally { this._playing--; } }
    async step(e, evs, i) { if (!e.mute && G.audio && G.audio.event) G.audio.event(e); const f = this['e_' + e.t]; if (f) await f.call(this, e, evs, i); else { const r = this.on(e); if (r && r.then) await r; } }
    n(uid) { return this.units.get(uid); }
    col(e, d) { const ty = e.type || (d && d.type); if (d && d.c) return d.c; if (ty && G.DTYPES[ty]) return G.DTYPES[ty][1]; const s = this.n(e.src); return (s && s.u.def && s.u.def.color) || '#ffe9c0'; }
    /* 出手：衝刺（近戰）→ 蓄力 → 命中瞬間交給後續的 atk／dmg 事件 */
    async e_act(e, evs, i) { const d = G.get('skill', e.skill); await this.perform(e, { d, anim: e.anim, fx: e.fx, melee: d.reach === 'melee' || d.reach === 'leap', sup: !d.vs && !d.auto, big: (d.rar || 0) >= 2 || e.anim === 'heavy' }, evs, i); }
    async e_foeAct(e, evs, i) { const n = this.n(e.src), m = n && n.u.def.moves && n.u.def.moves[e.move] || {}; /* 招式可以寫 show: { fx, anim }，只換畫面，聲音與規則照原本的 fx、anim */ const v = m.show || {}; await this.perform(e, { d: m, anim: v.anim || e.anim, fx: e.fx, look: v.fx, melee: !!m.d && !m.ranged && ['attack', 'heavy', 'stab', 'kick'].includes(e.anim) && !n.u.row, sup: !m.d, big: e.anim === 'heavy', foe: 1 }, evs, i); }
    async perform(e, o, evs, i) {
      await this.finish(); const s = this.n(e.src); if (!s || s.gone) { this.on(e); return; } const ts = (e.tg || []).map(u => this.n(u)).filter(n => n && !n.gone), enemy = ts.filter(n => n.side !== s.side), c = this.col(e, o.d), F = G.FXT[o.look || o.fx] || G.FXT.impact, S = G.strikeOf(o.look || o.fx, o.d), a = s.a; this.cur = { s, F, S, c, d: o.d, fxn: o.fx, n: 0, melee: 0, last: null, big: o.big, foe: o.foe, move: e.move, one: ts.length === 1 }; this.itemWard = null; const p = this.on(e); if (p && p.then) await p; a.sweep = -.4;
      const T = enemy[0], fly = o.melee && ['leap', 'dive', 'stomp'].includes(S.way); this.look(a, T ? T.a : null, fly ? 1.08 : o.big ? .76 : T ? .86 : .92); if (o.d && (o.d.kind === 'spell' || o.big)) this.dimW = .45; if (o.d && o.d.kind === 'spell') { this.fx.rune([a.x, .04, a.z], c, { flat: 1, s: 2.2, life: .7 }); }
      const reel = o.d && G.reelOf(a, o.d.id), pl = reel ? new G.Reel(a, reel).d : G.Anim.play(a, o.anim || 'attack'), hit = pl.hit, dur = reel ? pl.end : pl.dur; this.cur.back = dur - hit; const spell = o.sup || o.d && o.d.kind === 'spell' || !o.melee && !S.sw; { const w = spell ? 'cast' : S.sw || 'whoosh', play = () => SND(w, { vol: spell ? .5 : .75, pan: this.pan(a) }), dt = spell ? 0 : hit - (S.lead == null ? G.SW_LEAD[w] || .15 : S.lead); dt > .015 ? this.fx.after(dt, play) : play(); }
      if (o.melee && T) { /* 依打法接近（見 strikes.js）；首領與紮根的怪物只往前探身 */
        this.cur.melee = 1; const still = s.u.boss || s.u.def.rooted, near = enemy.slice().sort((p, q) => Math.abs(p.a.x - a.x) - Math.abs(q.a.x - a.x))[0], many = enemy.length > 1 && (S.way === 'across' || S.way === 'spin'), M = many ? near : T, d = a.flip, reach = Math.max(.85, (M.w + s.w) * .5), k = { a, s, T: M, all: enemy, hit, dur, d, c, x0: a.x, z0: a.z, tx: M.a.x - d * reach, tz: M.a.z + .12, reach, big: o.big, far: o.d && o.d.reach === 'leap' }; (still ? ['stay', 'lash'].includes(S.way) ? G.WAY[S.way] : G.WAY.lean : reel ? G.WAY.reel : G.WAY[S.way] || G.WAY.step)(this, k); Object.assign(this.cur, { ret: k.ret, hop: k.hop });
        if (S.arc !== false) { const w = k.on || [-.1, .2]; this.arc(a, { delay: Math.max(0, hit + w[0]), on: w[1], c: S.arc || c, limb: S.limb, k: S.wide, life: many ? .26 : .2, reel: a.reel }); }
      }
      await this.wait(hit); let dl = 0; if (F.go) dl = F.go(this, a, (enemy.length ? enemy : ts).map(n => n.a), c, e) || 0; if (dl) await this.wait(dl); if (o.sup || !enemy.length) { const L = ts.length ? ts : [s]; const up = ['guard', 'ward'].includes(o.fx) && evs && evs.slice(i + 1, i + 8).some(q => q.t === 'block'); if (up) ; /* 盾會自己架起來（shields.js），不用再閃一圈 */ else if (F.on) L.forEach(n => F.on(this, a, n.a, c)); else if (F.hit && enemy.length) L.forEach(n => F.hit(this, a, n.a, c, 'hit')); this.sfxFor(o.fx, a); await this.wait(.08); }
    }
    pan(a) { return G.clamp((a.x - OX) / 6, -.8, .8); }
    sfxFor(fx, a, r) { SND('fx_' + (fx || 'impact'), { pan: this.pan(a), vol: r === 'graze' || r === 'miss' ? .5 : .9 }); }
    /* 收招：等動作做完並回到原位 */
    async finish(quick) { const c = this.cur; if (!c) return; this.cur = null; { const r = c.s.a.reel; await this.wait(r ? Math.max(.02, r.d.home - r.t) : quick ? .02 : c.foe ? .16 : .1); } this.dimW = 1; this.home(); if (c.melee && !c.s.gone && c.s.v.hp > 0) this.goHome(c.s, c.ret); await this.wait(c.ret === 'reel' ? .27 : c.melee ? .16 : .06); }
    async e_atk(e) {
      const c = this.cur, t = this.n(e.tg), s = this.n(e.src); if (!t || !s) return this.on(e); const F = c && c.s === s ? c.F : G.FXT.impact, col = c ? c.c : '#ffffff'; if (c) { if (c.n++) { const same = c.last === e.tg; await this.wait(same ? .13 : .06); if (same && s.a.reel) s.a.reel.again(); else if (same) { G.Anim.play(s.a, c.d && c.d.anim || 'attack', { slow: .5 }); if (c.hop) c.hop(this, c.n); } } c.last = e.tg; c.res = e.res; }
      const f = F.hit || (F.on ? (B, sa, ta, cc) => F.on(B, sa, ta, cc) : null) || G.FXT.impact.hit; if (e.res !== 'miss' && e.res !== 'resist') { f(this, s.a, t.a, col, e.res); this.sfxFor(c && c.fxn, t.a, e.res); } else { if (t.v.hp > 0) this.dodge(t); SND('miss', { pan: this.pan(t.a) }); }
      if (e.res === 'crit') { this.want.zoom = .7; this.want.x = (t.a.x - this.base.x) * .6; this.shake(.75); const p = G.fxAt(t.a), one = !c || !c.crit; if (c) c.crit = 1; /* 重擊：金色十字閃光疊在招式自己的特效上，不要整片白掉、蓋住打法 */ this.fx.flash(p, '#ffd98a', one ? 1 : .55, .13); this.fx.burst(p, ['#ffd35a', '#fff3c0'], { n: one ? 16 : 5, sp: 6.5, t: 'star', s: .26, g: 3 }); if (one) { this.fx.ring(p, '#ffd35a', { s: 1.4, s1: 4.4, life: .38, a: .5 }); for (const [r, w] of [[0, 5.6], [Math.PI / 2, 3.6]]) this.fx.add({ t: 'gash', p: [p[0], p[1], p[2] + .14], c: '#ffe08a', s: 1, w, h: .6, rot: r, life: .36, a: 1.1 }); } this.st.post.ab = .035; this.tween(.4, k => { this.st.post.ab = .035 * (1 - k); }); SND('crit', { pan: this.pan(t.a) }); this.on(e); this.hitstop(.06, 130); await this.wait(.02); } else this.on(e);
    }
    dodge(t) { const a = t.a; this.ghost(a, { a: .35, life: .24, f: .5 }); this.bend(a, .34, (u, k) => { const s = Math.sin(u * Math.PI); k[0] = -.55 * s; k[2] = -13 * s; k[4] = 1 - .05 * s; }); }
    async e_dmg(e) {
      const t = this.n(e.tg); if (!t) return this.on(e); t.v.hp = e.hp; t.v.block = e.block; const held = e.bl > 0 && this.wards.has(t); if (held) { if (e.block > 0) this.wards.hurt(t, e.bl / t.v.max * 3); else { this.wards.smash(t); SND('glass_shatter', { pan: this.pan(t.a), vol: .55 }); } } const a = t.a, big = e.n / t.v.max, tot = e.n + (e.bl || 0); a.crack = Math.max(a.crack, this.crackOf(t)); a.crack = this.crackOf(t);
      if (tot > 0) { a.flash = e.dot ? .35 : e.n > 0 ? .7 : .3; a.flashC = e.n > 0 ? [1, 1, 1] : [.6, .8, 1]; if (e.n > 0) { const src = e.src && this.n(e.src), dx = src ? Math.sign(a.x - src.a.x) || 1 : 0, c = this.cur, own = c && c.s === src, S = own ? c.S : null, re = (S && S.re) || G.REACT_BY[e.type] || 'jab', R = G.REACT[re] || {}; t.hitBy = { mode: (S && S.die) || G.BREAK_BY[e.type], dir: dx }; this.fx.burst(G.fxAt(a, rnd(.4, .65)), a.chips, { t: 'shard', n: Math.min(22, 4 + Math.round(big * 50)), sp: 3 + big * 5, s: .14, vr: 14, g: 9, dx: dx * 2.4, up: 1.6, life: .8, add: false }); if (!e.dot && !e.cost && e.hp > 0) { if (!(c && c.s === t)) { if (R.hurt !== 0) G.Anim.play(a, 'hurt', { slow: R.hurt || 1 }); this.react(t, re, G.clamp((e.crit ? 1.3 : 1) * (.74 + big * 1.1), .7, 1.45) * (!own ? .8 : c.res === 'graze' ? .4 : c.res === 'half' ? .62 : 1), src && src.a, S ? c.c : null); } } if (!e.dot) { this.shake(G.clamp(big * 1.3, .06, .7)); if (S && S.push && !this.reduce) { this.cam.x += dx * S.push * 1.6; this.cam.zoom -= S.push * .3; } if (S && S.stop && c.res !== 'graze') this.hitstop(.05, S.stop); else if (big > .3) this.hitstop(.12, 70); } } else { if (!held) { this.fx.ring(G.fxAt(a, .5, .3), '#a8c8ff', { s: 1, s1: 1.8, life: .3 }); this.fx.add({ t: 'blast', p: G.fxAt(a, .52, .34), c: '#d8e8ff', s: .7, s1: 1.2, life: .16, rot: rnd(0, 6) }); } if (!(this.cur && this.cur.s === t)) this.react(t, 'jab', .8, e.src && this.n(e.src) && this.n(e.src).a); SND('block', { pan: this.pan(a) }); } }
      if (G.audio && G.audio.damage) { G.audio.damage(e, t.u, t.side, big, this.pan(a)); if (e.crit && !e.dot && t.side === 'foe' && !t.u.boss && e.hp > 0 && G.ui && G.ui.voice) G.ui.voice(t.u.def, { vol: .5, rate: 1.15, delay: .14, pan: this.pan(a) }); }
      this.on(e); if (e.dot) await this.wait(.1);
    }
    /* 治療：腳下亮起一圈光，玻璃葉片往上飄，身上的裂紋慢慢癒合。補得越多越亮 */
    async e_heal(e) {
      const t = this.n(e.tg); if (t) { t.v.hp = e.hp; const a = t.a, k = G.clamp((e.n || 0) / t.v.max * 2.5, .25, 1), c0 = a.crack, c1 = this.crackOf(t); a.flash = .3 + k * .3; a.flashC = [.55, 1, .65]; a.sweep = -.5; this.tween(.7, q => { if (a.crack >= c1) a.crack = Math.max(c1, c0 + (c1 - c0) * q); });
        this.fx.ring([a.x, .04, a.z + .1], '#8af0a0', { flat: 1, s: .4, s1: 2 + k * 1.4, life: .6 }); this.fx.add({ t: 'glow', p: G.fxAt(a, .3), c: '#5ad080', s: 1.2 + k, s1: 2 + k, life: .55, a: .35 + k * .25 }); this.st.light([a.x, .9, a.z + .9], [.7 * k, 1.5 * k, .8 * k], 4, .7);
        for (let i = 0, n = 7 + Math.round(k * 11); i < n; i++) { const q = i / n * 6.283; this.fx.add({ t: i % 3 ? 'leaf' : 'star', p: [a.x + Math.cos(q) * .6, a.y + rnd(0, a.height * .4), a.z + .3 + Math.sin(q) * .25], v: [-Math.sin(q) * .5, rnd(1, 2), 0], c: ['#8af0a0', '#d8ffb0', '#ffffff'][i % 3], s: i % 3 ? .24 : .16, s1: .05, life: rnd(.7, 1.15), vr: rnd(-3, 3), rot: q, age: -rnd(0, .18) }); } } this.on(e); await this.wait(.05);
    }
    async e_block(e) { const t = this.n(e.tg); if (t) { t.v.block = e.block; this.wards.gain(t); SND('shield', { pan: this.pan(t.a), vol: .6 }); } this.on(e); await this.wait(.04); }
    async e_status(e) { const t = this.n(e.tg); if (t) { if (e.v > 0) t.v.st[e.id] = e.v; else delete t.v.st[e.id]; if (e.n > 0) { const S = G.get('status', e.id); this.fx.add({ t: 'ring', p: G.fxAt(t.a, .5, .2), c: S.c, s: 1.8, s1: .5, life: .3, a: .7 }); SND((G.ST_SOUND || {})[e.id] || (S.bad ? 'debuff' : 'buff'), { pan: this.pan(t.a), vol: .5 }); } } this.on(e); if (e.n > 0) await this.wait(.07); }
    async e_res(e) { const t = this.n(e.u); if (t) t.v.res = e.v; this.on(e); }
    /* 反擊：用自己最基本的近戰招式還手 */
    async e_counter(e) { const s = this.n(e.src), t = this.n(e.tg); if (s && t && s.v.hp > 0) { const L = s.u.skills ? s.u.skills.map(k => k.def) : Object.values(s.u.def.moves || {}), b = L.find(d => (d.reach === 'melee' || !s.u.skills && d.d && !d.ranged) && G.FXT[d.fx] && !['heavy', 'cast'].includes(d.anim)), fx = b ? b.fx : 'slash', S = G.strikeOf(fx, b), a = s.a, c = (b && G.DTYPES[b.type] || [])[1] || s.u.def.color || '#ffd35a'; const nm = b && b.anim || 'attack', cl = G.Anim.clip(a, nm), h0 = cl.hit * cl.dur, H = G.clamp(h0 * .72, .18, .3), D = H + .26; G.Anim.play(a, nm, { slow: H / h0 }); this.bend(a, D, (u, k) => { const x = u * D, w = Math.sin((x < H ? x / H : 1 - (x - H) / .26) * Math.PI / 2); k[0] = .42 * w; k[2] = 9 * w; }); if (S.arc !== false) this.arc(a, { delay: H - .1, on: .2, c: S.arc || c, limb: S.limb, k: S.wide, life: .2 }); SND(S.sw || 'whoosh', { vol: .6, pan: this.pan(a) }); this.on(e); await this.wait(H); (G.FXT[fx].hit || G.FXT.slash.hit)(this, a, t.a, c, 'hit'); this.sfxFor(fx, t.a); } else this.on(e); }
    async e_smite(e) { const t = this.n(e.tg); if (t) { G.FXT.brand.hit(this, t.a, t.a, '#ffd35a', 'hit'); this.sfxFor('brand', t.a); } this.on(e); await this.wait(.12); }
    async e_fx(e) { const L = (Array.isArray(e.tg) ? e.tg : [e.tg || e.u]).map(u => this.n(u)).filter(Boolean), F = G.FXT[e.fx]; for (const t of L) if (F) (F.on || F.hit).call(F, this, t.a, t.a, e.c || '#ffffff', 'hit'); this.on(e); if (L.length) { this.sfxFor(e.fx, L[0].a); await this.wait(.15); } }
    async e_item(e) { await this.finish(); this.itemWard = G.WARD_ITEM[e.id]; const L = (e.tg || []).map(u => this.n(u)).filter(Boolean), d = G.get('item', e.id), F = G.FXT[e.fx || 'buff'] || G.FXT.buff, s = this.living('hero').find(n => n.v.hp > 0); this.on(e); SND('item', {}); if (s && L.length) { const foe = L[0].side === 'foe'; if (foe) { G.Anim.play(s.a, 'shoot'); await this.wait(.3); const dl = F.go ? F.go(this, s.a, L.map(n => n.a), d.c || '#ffffff', e) || 0 : 0; await this.wait(dl); } for (const t of L) (foe ? F.hit || F.on : F.on || F.hit).call(F, this, s.a, t.a, d.c || '#ffffff', 'hit'); this.sfxFor(e.fx, L[0].a); } await this.wait(.2); }
    async e_die(e) { const t = this.n(e.u); if (!t || t.gone) return t && e.by ? 0 : this.on(e); t.gone = 1; t.v.hp = 0; const a = t.a; if (t.u.boss) return this.bossDeath(t, e); a.flash = 1.4; if (!e.by) { this.hitstop(.1, 90); await this.wait(.03); } const by = t.hitBy || {}; this.fx.shatter(a, { dir: by.dir || a.flip * -1, power: 1.15, mode: by.mode }); this.fx.flash(G.fxAt(a), '#fff4d8', 1.1, .16); this.shake(.4); this.st.remove(a); this.unmark(e.u); SND('shatter', { pan: this.pan(a) }); this.on(e); await this.wait(e.by ? .16 : .3); }
    /* 首領：裂紋蔓延、定格，然後整隻炸成一場光雨 */
    async bossDeath(t, e) {
      const a = t.a; this.want.zoom = .7; this.want.x = (a.x - this.base.x) * .75; this.dimW = .25; for (let i = 0; i < 7; i++) { a.crack = .7 + i * .06; a.flash = .7; this.shake(.35 + i * .08); this.fx.flash(G.fxAt(a, rnd(.2, .9), rnd(-.6, .6)), '#fff0c0', 1.4 + i * .2, .24); this.fx.burst(G.fxAt(a, rnd(.2, .9)), a.chips, { t: 'shard', n: 16, sp: 5, s: .26, vr: 12, g: 9 }); SND('crack', { pan: this.pan(a), rate: 1 - i * .05 }); await this.wait(.2 - i * .016); }
      a.flash = 2; this.slow = .25; await this.wait(.08); this.slow = 1; this.fx.shatter(a, { power: 1.9, life: 3.2, dir: .001 }); for (let i = 0; i < 3; i++) this.fx.ring(G.fxAt(a), ['#ffffff', '#ffd35a', '#ff9ad0'][i], { s1: 9 + i * 3, life: .7 + i * .15 }); this.fx.flash(G.fxAt(a), '#fff8e0', 9, .6); this.st.light([a.x, 2, a.z + 1], [4, 3.4, 2.4], 12, 1.4); for (let i = 0; i < 90; i++) this.fx.add({ t: ['star', 'shard', 'glow'][i % 3], p: [a.x + rnd(-1.4, 1.4), rnd(.3, 3.2), a.z + rnd(0, .8)], v: [rnd(-2.4, 2.4), rnd(1, 5), 0], c: a.chips[i % a.chips.length], s: rnd(.12, .36), s1: .03, life: rnd(1, 2.8), g: 2.4, drag: .6, vr: rnd(-6, 6) }); this.shake(1.4); this.st.remove(a); this.unmark(e.u); SND('boss_die', {}); this.on(e); await this.wait(.5); const L = this.living('foe').filter(n => this.C.get(n.u.uid).dead); for (const n of L) await this.e_die({ t: 'die', u: n.u.uid, by: t.u.uid }); await this.wait(1); this.dimW = 1; this.home();
    }
    async e_down(e) { const t = this.n(e.u); if (t) { t.v.hp = 0; t.v.st = {}; t.v.block = 0; this.wards.drop(t); if (this.cur && this.cur.s === t) this.cur = null; G.Anim.play(t.a, 'down', { hold: 1 }); t.a.crack = 1; this.tween(.7, k => { t.a.back = 1 - .62 * k; }); this.fx.burst(G.fxAt(t.a), t.a.chips, { t: 'shard', n: 30, sp: 5, s: .22, vr: 12, g: 9 }); this.want.x = (t.a.x - this.base.x) * .5; this.want.zoom = .84; this.shake(.6); SND('hero_down', { pan: this.pan(t.a) }); } this.on(e); await this.wait(.6); this.home(); }
    async e_revive(e) { const t = this.n(e.u); if (t) { t.v.hp = e.hp; t.v.st = {}; t.a.anim = null; t.a.back = 1; t.a.crack = this.crackOf(t); G.FXT.revive.on(this, t.a, t.a); G.Anim.play(t.a, 'buff'); SND('revive', {}); } this.on(e); await this.wait(.6); }
    async e_flee(e) { const t = this.n(e.u); if (t) { t.gone = 1; const a = t.a, x0 = a.x; a.flip *= -1; this.on(e); await this.tween(.5, k => { a.x = x0 + 5 * k; a.alpha = 1 - k; }, inn); this.st.remove(a); } else this.on(e); }
    async e_summon(e) { const u = this.C.get(e.u); if (!u || this.units.has(e.u)) return this.on(e); const n = this.addUnit(u); n.fresh = 1; n.a.dissolve = 1; n.a.flashC = [.8, .5, 1]; this.layout(); this.frame(); G.FXT.summon.on(this, n.a, n.a, '#b46bff'); SND('summon', { pan: this.pan(n.a) }); this.on(e); await this.tween(.5, k => { n.a.dissolve = 1 - k; }); }
    async e_skip(e) { const t = this.n(e.u); this.on(e); if (t) { t.a.sweep = 3; } await this.wait(.4); }
    async e_enemyTurn(e) { await this.finish(); this.on(e); await this.wait(.42); }
    async e_round(e) { await this.finish(); for (const n of this.units.values()) { const u = this.C.get(n.u.uid); if (u && !n.gone && n.side === 'hero' && n.v.hp > 0) { n.v.block = 0; if (!this.C.q(u, 'keepBlock', 0)) this.wards.drop(n); } } this.on(e); if (e.n > 1) { this.layout(); this.frame(); } await this.wait(.12); }
    async e_phase(e) { const t = this.n(e.u); await this.finish(true); if (t && !t.gone) { this.want.zoom = .7; this.want.x = (t.a.x - this.base.x) * .7; this.dimW = .3; this.slow = .5; G.Anim.play(t.a, 'buff', { slow: 1.3 }); this.on(e); SND('boss_phase', {}); if (G.ui && G.ui.voice) G.ui.voice(t.u.def, { delay: .85, vol: .8 }); await this.wait(.32); this.slow = 1; const c = '#ff5a6a'; for (let i = 0; i < 4; i++) this.fx.after(i * .1, () => this.fx.ring(G.fxAt(t.a), i % 2 ? '#ffffff' : c, { s1: 8, life: .6 })); this.fx.ring([t.a.x, .05, t.a.z], c, { flat: 1, s1: 11, life: .8 }); this.fx.burst(G.fxAt(t.a), t.a.chips, { t: 'shard', n: 50, sp: 8, s: .3, vr: 12, g: 8 }); this.shake(1.2); await this.wait(.8); this.dimW = 1; this.home(); } else this.on(e); }
    async e_end(e) { await this.finish(); this.unmark(); this.on(e); if (e.win) for (const n of this.living('hero')) if (n.v.hp > 0) G.Anim.play(n.a, 'win'); await this.wait(e.win ? .7 : 1); }
    /* 開場：先看敵人，再拉回全景 */
    async intro() { this.free = { dx: this.boss ? 2.4 : 1.6, dy: this.boss ? .3 : -.15, dz: this.boss ? .55 : .7 }; const f = this.free, s = Object.assign({}, f); if (this.boss) { const b = this.living('foe').find(n => n.u.boss); await this.wait(.5); if (b) { G.Anim.play(b.a, 'buff', { slow: 1.4 }); if (G.ui && G.ui.voice) G.ui.voice(b.u.def); await this.wait(.55); this.shake(1); this.fx.ring(G.fxAt(b.a), '#ffffff', { s1: 8, life: .7 }); await this.wait(.9); } } await this.tween(this.boss ? .9 : .7, k => { f.dx = s.dx * (1 - k); f.dy = s.dy * (1 - k); f.dz = G.lerp(s.dz, 1, k); }, sm); this.free = null; }
    /* 動畫播完後，把畫面數值校正成規則引擎的真實狀態 */
    sync() { for (const n of this.units.values()) { const u = this.C.get(n.u.uid); if (!u) continue; n.u = u; n.v.hp = u.hp; n.v.max = u.max; n.v.block = u.block; n.v.st = Object.assign({}, u.st); n.v.res = u.res; if (!n.gone && !u.dead) n.a.crack = this.crackOf(n); } this.wards.sync(); }
  }
  G.Battle3D = Battle3D;
})(globalThis.G);
