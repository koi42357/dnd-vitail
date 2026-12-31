/* 骨架動畫：待機由各部件的擺動疊加，動作由關鍵影格定義。
   關鍵影格格式：[時間0~1, {部件:[旋轉,dx,dy,sx,sy], root:[dx,dy,旋轉,sx,sy]}]；hit 為命中時間點。 */
(function (G) {
  'use strict';
  const A = G.Anim = { sets: {} };
  const IDLE = {
    biped: { body: { r: 1, sp: 1.6, sy: .008 }, head: { r: 1.6, sp: 1.6, ph: .7 }, armF: { r: 2.2, sp: 1.6, ph: .4 }, armB: { r: 1.8, sp: 1.6, ph: 1.1 }, cape: { r: 2.4, sp: 1.1, ph: .5 }, tail: { r: 5, sp: 1.5, ph: 1.4 }, hair: { r: 2.5, sp: 1.3, ph: 1 } },
    beast: { body: { r: .8, sp: 1.9, sy: .012 }, head: { r: 2.4, sp: 1.9, ph: .8 }, tail: { r: 8, sp: 2.2, ph: 1 }, jaw: { r: 2, sp: 1.9 }, wingF: { r: 7, sp: 2.2 }, wingB: { r: 7, sp: 2.2, ph: .5 } },
    float: { root: { dy: 9, sp: 1.5 }, body: { r: 1.5, sp: 1.2 }, head: { r: 2, sp: 1.3, ph: .6 }, armF: { r: 4, sp: 1.4, ph: .5 }, armB: { r: 4, sp: 1.4, ph: 1.5 }, cape: { r: 3, sp: 1.2, ph: .9 }, tail: { r: 6, sp: 1.3, ph: 1.2 }, wingF: { r: 12, sp: 5 }, wingB: { r: 12, sp: 5, ph: .4 } },
    blob: { root: { sq: .035, sp: 2.1 }, body: { r: .6, sp: 2.1 }, core: { r: 5, sp: 1.3, dy: 4 } },
    static: { root: { sq: .008, sp: 1.6 } }
  };
  const K = (hit, dur, ...keys) => ({ hit, dur, keys });
  A.sets.biped = {
    attack: K(.44, .78, [0, {}], [.3, { root: [-16, 0, -3], armF: [-48], armB: [10], body: [-8], head: [5], cape: [6], legB: [-6] }], [.42, { root: [46, 0, 5], armF: [92], armB: [-14], body: [13], head: [-4], cape: [-16], tail: [14], legF: [14], legB: [-12] }], [.6, { root: [50, 0, 5], armF: [100], armB: [-12], body: [14], head: [-5], cape: [-10], tail: [10], legF: [14], legB: [-12] }], [1, {}]),
    heavy: K(.55, 1, [0, {}], [.4, { root: [-22, 6, -6, .98, .97], armF: [-88], armB: [-60], body: [-14], head: [8], cape: [10] }], [.47, { root: [10, -40, 0, 1, 1.05], armF: [-70], armB: [-40], body: [-6] }], [.55, { root: [56, 8, 9, 1.05, .93], armF: [118], armB: [46], body: [20], head: [-8], cape: [-22], legF: [16], legB: [-16] }], [.74, { root: [56, 8, 8, 1.03, .95], armF: [114], armB: [42], body: [18], head: [-6], cape: [-12], legF: [16], legB: [-16] }], [1, {}]),
    stab: K(.4, .66, [0, {}], [.28, { root: [-24, 4, -4], armF: [-26, -20, 0], body: [-9], head: [5], cape: [8] }], [.38, { root: [64, 4, 8], armF: [58, 42, -4], armB: [-20], body: [16], head: [-8], cape: [-20], tail: [18], legF: [18], legB: [-16] }], [.55, { root: [66, 4, 8], armF: [58, 40, -4], armB: [-20], body: [16], head: [-8], cape: [-14], tail: [14], legF: [18], legB: [-16] }], [1, {}]),
    shoot: K(.46, .8, [0, {}], [.36, { root: [-8, 0, -4], armF: [-34, -8], armB: [-16], body: [-7], head: [4] }], [.46, { root: [10, 0, 2], armF: [30, 16], armB: [6], body: [6], head: [-3], cape: [-10] }], [.62, { root: [6, 0, 1], armF: [22, 10], body: [4] }], [1, {}]),
    cast: K(.5, 1, [0, {}], [.34, { root: [-4, -10, -2, 1, 1.03], armF: [-30, 0, -14], armB: [-34, 0, -10], body: [-5], head: [-7], cape: [12, 0, 0, 1.06, 1] }], [.5, { root: [14, 0, 3], armF: [36, 12, 0], armB: [20, 8], body: [7], head: [-2], cape: [-16, 0, 0, 1.1, 1] }], [.72, { root: [12, 0, 3], armF: [32, 10], armB: [16, 6], body: [6], cape: [-8] }], [1, {}]),
    buff: K(.45, .95, [0, {}], [.2, { root: [0, 8, 0, 1.02, .97], body: [4], head: [6], armF: [14], armB: [10] }], [.45, { root: [0, -10, 0, 1, 1.04], armF: [-42, 0, -10], armB: [-44, 0, -10], body: [-4], head: [-12], cape: [0, 0, 0, 1.12, 1] }], [.72, { root: [0, -8, 0, 1, 1.03], armF: [-38, 0, -8], armB: [-40, 0, -8], body: [-4], head: [-11], cape: [3, 0, 0, 1.1, 1] }], [1, {}]),
    kick: K(.42, .74, [0, {}], [.28, { root: [-14, -6, -8], legB: [-42, 0, -10], body: [-10], armF: [-16], armB: [10] }], [.4, { root: [58, -22, -16], legB: [-78, 10, -20], legF: [16], body: [-14], armF: [-34], armB: [-10], tail: [20], cape: [-20] }], [.56, { root: [58, -14, -14], legB: [-74, 8, -16], legF: [14], body: [-12], armF: [-30], armB: [-8] }], [1, {}]),
    block: K(.3, .6, [0, {}], [.3, { root: [-6, 5, -2, 1, .97], armB: [-22, 10, -8], armF: [-10], body: [-4], head: [4] }], [.7, { root: [-6, 5, -2, 1, .97], armB: [-22, 10, -8], armF: [-10], body: [-4], head: [4] }], [1, {}]),
    hurt: K(.1, .5, [0, {}], [.18, { root: [-34, 2, -9], body: [-9], head: [16], armF: [22], armB: [18], cape: [14], tail: [-16] }], [.5, { root: [-20, 0, -4], body: [-4], head: [8], armF: [10], armB: [8] }], [1, {}]),
    down: K(.5, .9, [0, {}], [.4, { root: [-24, 30, -18, 1, .92], body: [16], head: [26], armF: [40], armB: [36] }], [1, { root: [-60, 26, -84, 1, 1], body: [4], head: [10], armF: [30], armB: [24], cape: [10] }]),
    win: K(.4, 1.4, [0, {}], [.3, { root: [0, -6, 0, 1, 1.02], armF: [-20, 0, -30], body: [-3], head: [-8] }], [.75, { root: [0, -6, 0, 1, 1.02], armF: [-24, 0, -30], body: [-3], head: [-8] }], [1, {}])
  };
  A.sets.beast = {
    attack: K(.42, .74, [0, {}], [.3, { root: [-34, 12, -4, 1.02, .93], head: [10, -10, 8], body: [-3], tail: [-14], jaw: [6] }], [.42, { root: [76, -10, 5, 1.08, .97], head: [-14, 20, -2], jaw: [30], body: [5], tail: [24], legFF: [-20], legFB: [-24], legBF: [18], legBB: [20] }], [.58, { root: [70, 0, 5, 1.03, .98], head: [6, 16, 6], jaw: [0], body: [4], tail: [16] }], [1, {}]),
    cast: K(.5, 1, [0, {}], [.36, { root: [-16, 6, -5, .98, .98], head: [-24, -8, -10], jaw: [4], tail: [12], wingF: [-24], wingB: [-20] }], [.5, { root: [20, 0, 5, 1.04, 1], head: [10, 18, 4], jaw: [34], tail: [-12], wingF: [22], wingB: [18] }], [.76, { root: [16, 0, 4, 1.03, 1], head: [8, 14, 4], jaw: [32], tail: [-8], wingF: [16], wingB: [12] }], [1, {}]),
    buff: K(.45, .95, [0, {}], [.4, { root: [0, -6, -6, 1, 1.05], head: [-28, 0, -10], jaw: [26], tail: [22], wingF: [-34], wingB: [-30] }], [.75, { root: [0, -4, -5, 1, 1.04], head: [-26, 0, -8], jaw: [24], tail: [16], wingF: [-28], wingB: [-24] }], [1, {}]),
    hurt: K(.1, .5, [0, {}], [.18, { root: [-36, 0, -7], head: [18, -8, 4], jaw: [16], tail: [-22] }], [1, {}]),
  };
  A.sets.float = {
    attack: K(.42, .74, [0, {}], [.3, { root: [-36, -16, -8, .97, 1.03], armF: [-46], armB: [-40], head: [8], cape: [10], tail: [12] }], [.42, { root: [84, 10, 11, 1.08, .96], armF: [58], armB: [44], head: [-8], cape: [-22], tail: [-22], jaw: [24] }], [.6, { root: [74, 6, 8], armF: [50], armB: [36], cape: [-12], tail: [-12] }], [1, {}]),
    cast: K(.5, 1, [0, {}], [.36, { root: [-6, -28, -4, .95, 1.07], armF: [-60], armB: [-54], head: [-10], cape: [0, 0, 0, 1.1, 1], core: [0, 0, 0, 1.25, 1.25] }], [.5, { root: [18, 0, 5, 1.07, .97], armF: [38], armB: [30], head: [6], jaw: [22], core: [0, 0, 0, 1.4, 1.4] }], [.74, { root: [12, 0, 4, 1.03, 1], armF: [30], armB: [24], jaw: [16], core: [0, 0, 0, 1.2, 1.2] }], [1, {}]),
    buff: K(.45, .95, [0, {}], [.42, { root: [0, -30, 0, 1.07, 1.07], armF: [-58], armB: [-52], head: [-10], jaw: [18], cape: [0, 0, 0, 1.12, 1] }], [.74, { root: [0, -24, 0, 1.05, 1.05], armF: [-52], armB: [-46], head: [-8], cape: [0, 0, 0, 1.08, 1] }], [1, {}]),
    hurt: K(.1, .5, [0, {}], [.18, { root: [-44, -8, -13, .96, 1.03], head: [16], armF: [30], armB: [26], cape: [16] }], [1, {}]),
  };
  A.sets.blob = {
    attack: K(.46, .8, [0, {}], [.28, { root: [-22, 0, 0, 1.18, .76] }], [.4, { root: [50, -46, 8, .84, 1.22] }], [.48, { root: [82, 0, 4, 1.24, .76], jaw: [-30], lid: [-38] }], [.66, { root: [60, 0, 0, .95, 1.06], jaw: [-8], lid: [-10] }], [1, {}]),
    cast: K(.5, 1, [0, {}], [.36, { root: [0, 0, 0, 1.14, .84], core: [0, 0, 0, 1.2, 1.2] }], [.5, { root: [10, 0, 0, .9, 1.17], core: [0, 0, 0, 1.4, 1.4], lid: [-34] }], [.72, { root: [6, 0, 0, 1.04, .97], lid: [-24] }], [1, {}]),
    buff: K(.45, .95, [0, {}], [.4, { root: [0, 0, 0, .9, 1.18], core: [0, 0, 0, 1.3, 1.3], lid: [-30] }], [.7, { root: [0, 0, 0, 1.08, .94], lid: [-14] }], [1, {}]),
    hurt: K(.1, .5, [0, {}], [.18, { root: [-26, 0, -4, .86, 1.12] }], [.45, { root: [-10, 0, 0, 1.1, .92] }], [1, {}]),
  };
  A.sets.static = { attack: A.sets.blob.attack, cast: A.sets.float.cast, buff: A.sets.float.buff, hurt: A.sets.float.hurt };
  const ease = [t => t, t => t * t * (3 - 2 * t), t => 1 - Math.pow(1 - t, 3), t => t * t * t];
  const DEF = { root: [0, 0, 0, 1, 1], part: [0, 0, 0, 1, 1] };
  A.clip = function (a, name) { const f = a.T.a.fig, own = f.acts && f.acts[name], set = A.sets[a.rig] || A.sets.float; if (own) return own; if (name === 'down') return set.down || A.sets.biped.down; if (['hurt', 'cast', 'buff', 'block', 'win'].includes(name) && set[name]) return set[name]; if (name === 'win' || name === 'block') return (f.acts && f.acts.buff) || set.buff; return (a.rig === 'biped' && set[name]) || (f.acts && f.acts.attack) || set.attack; };
  /* 播放動作；回傳 {hit, dur} 秒數 */
  A.play = function (a, name, o) { o = o || {}; if (a.reel && name !== 'hurt' && a.reel.t < a.reel.d.end) a.reel.stop(); const c = A.clip(a, name), dur = c.dur * (o.slow || 1); a.anim = { c, name, t: 0, dur, hold: o.hold || name === 'down' }; return { hit: c.hit * dur, dur }; };
  A.step = function (a, dt) {
    const f = a.T.a.fig, idle = Object.assign({}, IDLE[a.rig] || IDLE.float, f.idle || {}), pose = a.pose, amp = a.still ? 0 : a.idleAmp == null ? 1 : a.idleAmp; const root = [0, 0, 0, 1, 1];
    for (const p of a.T.a.parts) { const s = idle[p.id]; let q = pose[p.id] || (pose[p.id] = [0, 0, 0, 1, 1]); if (s) { const w = Math.sin(a.t * (s.sp || 1.5) + (s.ph || 0)) * amp; q[0] = (s.r || 0) * w; q[1] = (s.dx || 0) * w; q[2] = (s.dy || 0) * w; q[3] = 1 + (s.sx || 0) * w; q[4] = 1 + (s.sy || 0) * w; } else { q[0] = q[1] = q[2] = 0; q[3] = q[4] = 1; } }
    const r = idle.root; if (r) { const w = Math.sin(a.t * r.sp + (r.ph || 0)) * amp; root[1] = (r.dy || 0) * w; if (r.sq) { root[3] = 1 + r.sq * w; root[4] = 1 - r.sq * w; } }
    const n = a.anim; if (n) {
      n.t += dt; const t = Math.min(1, n.t / n.dur), ks = n.c.keys; let i = 0; while (i < ks.length - 2 && ks[i + 1][0] <= t) i++; const A0 = ks[i], B0 = ks[i + 1], u = G.clamp((t - A0[0]) / (B0[0] - A0[0]), 0, 1), e = (Math.abs(B0[0] - n.c.hit) < .06 ? ease[3] : i === ks.length - 2 ? ease[1] : ease[2])(u);
      const mix = (k, out, d) => { const p = A0[1][k], q = B0[1][k]; if (!p && !q) return; for (let j = 0; j < 5; j++) { const v0 = p && p[j] != null ? p[j] : d[j], v1 = q && q[j] != null ? q[j] : d[j], v = v0 + (v1 - v0) * e; if (j < 3) out[j] += v; else out[j] *= v; } };
      for (const p of a.T.a.parts) mix(p.id, pose[p.id], DEF.part); mix('root', root, DEF.root); if (t >= 1 && !n.hold) a.anim = null;
    }
    /* 一直維持的姿勢（stance 選好的應對、hold 舉盾、grab 把搶來的骰子舉高）：往那個姿勢靠過去，出招時照樣疊得上別的部件 */
    for (const H of [a.stance, a.hold, a.grab]) if (H && H.k > .001) for (const p of a.T.a.parts) { const w = H.p[p.id], q = pose[p.id]; if (w) for (let j = 0; j < 5; j++) q[j] += ((w[j] == null ? DEF.part[j] : w[j]) - q[j]) * H.k * (p.id === H.part ? .9 : n ? .2 : .8); }
    /* 疊在待機和動作上面的變形（骨手的手指、裂縫的大小） */
    if (a.add) for (const id in a.add) { const q = pose[id], w = a.add[id]; if (q) { q[0] += w[0] || 0; q[1] += w[1] || 0; q[2] += w[2] || 0; if (w[3] != null) q[3] *= w[3]; if (w[4] != null) q[4] *= w[4]; } }
    /* 整個人變大或壓低（收了菇的怪物、縮著等人的蜘蛛） */ if (a.grow) { root[3] *= a.grow[0]; root[4] *= a.grow[1]; }
    a.root = root;
    /* 掛在身上的小燈籠：身體怎麼歪它都往下垂，往前衝、收回來的時候會甩 */
    const L = pose.lantern; if (L) {
      let w = root[2], p = a.T.a.parts.find(q => q.id === 'lantern').par; for (let i = 0; i < 6 && p && p !== 'root'; i++) { w += pose[p] ? pose[p][0] : 0; p = (a.T.a.parts.find(q => q.id === p) || {}).par; }
      const S = a.swing || (a.swing = { a: -w, v: 0, r: root[0], x: a.x }), h = Math.min(.04, dt) / 2, to = G.clamp(-w * (n && n.name === 'down' ? .25 : 1), -60, 60); S.v += G.clamp((root[0] - S.r) * 3.2 + (a.x - S.x) * a.flip * 260, -90, 90); S.r = root[0]; S.x = a.x;
      for (let i = 0; i < 2; i++) { S.v += ((to - S.a) * 90 - S.v * 5) * h; S.a = G.clamp(S.a + S.v * h, -75, 75); } L[0] = S.a + Math.sin(a.t * 1.7) * 2.4 * amp;
    }
  };
  /* 小燈籠亮多少：r 是剩下的生命（0～1）。狀態好的時候亮，快倒下的時候暗，而且一閃一閃 */
  A.lamp = function (a, r, dt) { if (!a.pose.lanternL && !a.T.a.parts.some(p => p.id === 'lanternL')) return; const w = r <= 0 ? 0 : G.clamp((r - .08) / .45, .16, 1), q = a.lit == null || !dt ? w : a.lit + (w - a.lit) * Math.min(1, dt * 3); a.lit = q; a.partA = { lanternL: q * (r > 0 && r < .3 && !a.still ? .8 + .2 * Math.sin(a.t * 9) * Math.sin(a.t * 3.7) : 1) }; };
})(globalThis.G);
