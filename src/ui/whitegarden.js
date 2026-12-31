/* 結局二的場景：血薔薇女王的花園。女王低下頭，紅色從花瓣上一圈一圈褪掉，最後花簾拉開，外面天亮了。
   介面和 G.sanctum() 一樣（cast、to、who、update、render），另外多一個 beat(i)：第 i 句字出現時演到哪裡 */
(function (G) {
  'use strict';
  const CX = G.Sanctum.CX, L3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  /* 天色：夜裡、褪成白色之後、天亮 */
  const MOOD = [
    { fog: [.030, .010, .026], back: [.80, .62, .74], lamp: [1.5, .8, .8], amb: [.075, .040, .062], bake: .5, tintS: [1.04, .90, 1.02], tintH: [1.05, .96, .98] },
    { fog: [.050, .048, .080], back: [.70, .72, .88], lamp: [.9, .9, 1.15], amb: [.080, .082, .125], bake: .3, tintS: [.96, .96, 1.10], tintH: [1.0, 1.0, 1.02] },
    { fog: [.17, .17, .22], back: [1.02, .98, .86], lamp: [3.4, 2.7, 2.0], amb: [.62, .52, .50], bake: 1.7, tintS: [1.02, .97, 1.02], tintH: [1.05, 1.01, .95] }];
  class WhiteGarden extends G.Sanctum {
    rose() {}
    build() {
      const st = this.st, th = G.get('biome', 'garden'), b = new G.WorldBuilder(); st.panes = []; st.decals = []; st.shafts = []; st.marks = []; st.flames = []; this.mood = 0;
      st.setTheme(Object.assign({}, th, { fog: { c: MOOD[0].fog, d: .012 }, amb: { u: [0, 0, 0], d: [0, 0, 0] } })); st.post = { bloom: .5, vig: .6, expo: 1.05, desat: 0, ab: 0, fade: 0 };
      const jig = p => { const h = Math.sin(p[0] * 1.3 + p[2] * .9) * Math.cos(p[2] * 1.1) * .05; return [p[0], p[1] + Math.max(0, h), p[2]]; };
      for (let x = -16; x < 24; x += 2) for (let z = -14; z < 16; z += 2) { const mid = x >= 2 && x < 6; b.grid([x, 0, z + 2], [2, 0, 0], [0, 0, -2], [0, 1, 0], 4, 4, mid ? 5 : 1, (u, v) => [(x + u * 2) / 2, (z + 2 - v * 2) / 2], () => 1, mid ? null : jig); }
      st.setWorld({ mesh: b.finish([{ p: [CX, 3, 5], c: [2.2, 1.5, 1.6], r: 10 }, { p: [CX, 2.4, -1], c: [2.6, 1.7, 1.5], r: 9 }], null) });
      /* 天空 */
      this.sky = ['night', 'dawn'].map((k, i) => { const p = { tex: G.gfx.tex(G.roseSky(k, G.gfx.quality < .7 ? .6 : 1)), q: [[CX - 22, 19.2, -15], [CX + 22, 19.2, -15], [CX + 22, -5.6, -15], [CX - 22, -5.6, -15]], c: i ? [.86, .84, .84] : [1.2, 1.1, 1.2], a: i ? 0 : 1 }; st.panes.push(p); return p; });
      /* 太陽從出口照進來：地上一道光，拱門裡一團光 */
      const glow = (q, c) => { const p = { tex: G.soft('pool'), q, c, a: 0 }; st.marks.push(p); return p; }; this.sun = [glow([[CX - 4.2, 6.4, -4], [CX + 4.2, 6.4, -4], [CX + 4.2, -1.6, -4], [CX - 4.2, -1.6, -4]], [.5, .36, .2]), glow([[CX - 1.9, .04, -3], [CX + 1.9, .04, -3], [CX + 4.6, .04, 11], [CX - 4.6, .04, 11]], [.75, .55, .34])];
      this.key = st.light([CX, 3.2, 8.6], [1, 1, 1], 9); this.back = st.light([CX, 3, -.6], [1, .6, .6], 10);
      const S = G.gfx.quality < .5 ? .5 : G.gfx.quality < .7 ? .6 : 1, P = (fig, x, z, scale, o) => { const a = new G.Actor(fig, Object.assign({ x: CX + x, z, scale, S, noShadow: true, bleach: 1, back: .9 }, o)); if (a.back > .6 && a.back < .9) a.b0 = a.back; return a; };
      this.props = [
        P('e_topiary', -8.6, -9, 2.0, { S: S * .5, back: .5 }), P('e_topiary', -4.9, -10, 1.7, { S: S * .5, back: .5 }), P('e_topiary', 5.2, -10, 1.75, { S: S * .5, back: .5, flip: -1 }), P('e_topiary', 9.0, -9, 2.1, { S: S * .5, back: .5 }),
        P('e_hedge', -11.6, -5.4, 1.5, { back: .46, S: S * .7 }), P('e_hedge', 11.8, -5.4, 1.5, { back: .46, S: S * .7 }), P('e_hedge', -6.0, -3.4, 1.42, { back: .62 }), P('e_hedge', 6.1, -3.4, 1.42, { back: .62, flip: -1 }), P('d_arch', 0, -2.2, 1.5, { back: .8 }), this.veil = P('e_curtain', 0, -2.5, 1.5, { back: .62 }),
        P('d_bush', -5.1, 1.2, 1.25), P('d_bush', 5.2, 1.0, 1.3, { flip: -1 }),
        this.bed = P('e_queen', .2, .6, 1.22), this.queen = P('e_queen', .2, .62, 1.22), this.rest = P('e_rest', .2, .7, 1.05, { alpha: 0 }),
        P('e_front', -4.4, 9.2, .62, { S, back: .55 }), P('e_front', 4.5, 9.3, .62, { flip: -1, S, back: .55 })];
      /* 女王和她的裙子分成兩張：她散掉以後，裙子慢慢落到地上，變成一朵大白玫瑰 */
      const skirt = new Set(['body', 'cape']); this.queen.mute = new Set(['body', 'cape', 'lids']); this.bed.mute = new Set(this.bed.T.a.parts.map(p => p.id).filter(k => !skirt.has(k))); this.queen.t = this.bed.t = 0;
      st.bleach = [CX + .6, 2.6, .6, 0]; this.fall = 0; this.done = -1; this.seen = 0;
    }
    /* 取景：near 是開場，先看著女王 */
    shot(port, near) { return near ? { x: CX + .3, y: 3.3, z: port ? 13 : 9.8, pitch: .02, yaw: 0, fov: 40, sx: 0, sy: -.04 } : port ? { x: CX, y: 2.2, z: 16.4, pitch: .02, yaw: 0, fov: 50, sx: 0, sy: .16 } : { x: CX, y: 2.2, z: 14.2, pitch: .01, yaw: 0, fov: 40, sx: 0, sy: -.17 }; }
    /* 三個人分站兩邊，中間留給女王和出口 */
    stand(party, port) { const X = port ? [-1.9, -.75, 1.7] : [-2.95, -1.6, 2.35]; return party.map((x, i) => ({ id: x.cls, x: X[i], z: 6.4 - (i === 1 ? .5 : 0), flip: i > 1 ? -1 : 1 })); }
    cast(L) { super.cast(L); this.st.actors.push(...this.props); for (const a of this.who) a.alpha = this.seen; return this.who; }
    /* 每一句字演一段，far 是最後的取景。玩家點得快就接著演，不會跳掉 */
    beat(i, far) {
      const st = this.st, q = this.queen; for (let k = this.done + 1; k <= i; k++) {
        if (k === 0) { q.stance = { k: 0, p: G.art.figures.e_queen.poses.bow }; this.tween(3.2, t => { q.stance.k = t; }); this.tween(1.7, t => { if (t >= 1) q.mute.delete('lids'); }); this.fall = 1; }
        /* 鏡頭退開，三位英雄慢慢出現在前面。連續點過去就退快一點 */
        if (k === 1) { this.to(far, i > 1 ? 2.2 : 5); this.tween(i > 1 ? 1 : 2.4, t => { this.seen = t; for (const a of this.who) a.alpha = t; }, t => t); }
        if (k === 2) { this.tween(6.5, t => { st.bleach[3] = t * 19; }, t => t * t * (1.6 - .6 * t)); this.tween(6, t => { this.mood = Math.max(this.mood, t); }); }
        if (k === 3) { q.flashC = [.9, .88, 1]; st.bleach[3] = Math.max(st.bleach[3], 8); this.tween(3.4, t => { q.dissolve = t * 1.05; if (t >= 1) q.hidden = true; }, t => t); this.fall = 3; const b = this.bed, r = this.rest; this.tween(3.2, t => { b.k[4] = 1 - .4 * t; b.dissolve = Math.max(0, t * 1.6 - .6) * 1.05; r.alpha = Math.min(1, t * 2.2); r.k[4] = 1.5 - .5 * t; if (t >= 1) b.hidden = true; }); this.veil.stance = { k: 0, p: G.art.figures.e_curtain.poses.open }; this.tween(4.2, t => { this.veil.stance.k = t; }); this.tween(4.8, t => { this.mood = 1 + t; }); }
        this.done = k;
      }
    }
    tick(dt) {
      this.drive(dt); const st = this.st, th = st.theme, i = Math.min(1, Math.floor(this.mood)), k = this.mood - i, A = MOOD[i], B = MOOD[i + 1], m = f => L3(A[f], B[f], k), d = Math.max(0, this.mood - 1);
      th.fog.c = m('fog'); th.back = m('back'); const a = m('amb'); th.amb = { u: a, d: a.map(v => v * .7) }; th.tintS = m('tintS'); th.tintH = m('tintH'); st.bakeK = G.lerp(A.bake, B.bake, k); st.lamp = { p: [CX, 3.4, 9], c: m('lamp'), r: 12 };
      this.key.c = L3([1.1, .8, .8], [1.5, 1.35, 1.2], d); this.back.c = L3(L3([1.6, .4, .5], [.8, .8, 1.1], Math.min(1, this.mood)), [3.2, 2.3, 1.5], d); this.sky[1].a = d; this.sky[0].c = L3([1.2, 1.1, 1.2], [.5, 1.05, 1.5], Math.min(1, this.mood)); for (const a of this.props) if (a.b0) a.back = a.b0 + (.95 - a.b0) * d * .7; for (const p of this.sun) p.a = d * (.92 + .08 * Math.sin(this.t * .8));
      /* 花瓣：褪色之前是紅的，之後是白的 */
      if (this.fall && st.fx.ps.length < 500 && Math.random() < dt * 9 * this.fall) { const w = st.bleach[3], x = CX + (Math.random() - .5) * 13, y = 3 + Math.random() * 3.4, z = Math.random() * 9 - 1, red = Math.hypot(x - st.bleach[0], y - 2.6) > w; st.fx.add({ t: 'leaf', p: [x, y, z], c: red ? [.7, .05, .1] : [.72, .72, .8], s: .09 + Math.random() * .05, v: [.25 + (Math.random() - .5) * .3, -.42, 0], vr: 2, life: 7, a: .95, fin: .15, s1: null }); }
    }
    /* 離開結局就整個收掉 */
    free() { const gl = G.gfx.gl; if (this.st.mesh) this.st.mesh.free(); this.st.mesh = null; for (const p of this.sky) gl.deleteTexture(p.tex); }
  }
  G.WhiteGarden = WhiteGarden;
})(globalThis.G);
