/* 每個地方專屬的大擺設放哪裡。圖在 src/art/props/sets1~3.js，新增一種地方時在這裡加一段就會自動擺進戰場與走廊
     big  立在後牆前的大東西   low  矮的，可以放在花窗旁   hang 從天花板垂下來   pier 包住柱子
     boss 首領背後的那一件     每筆寫 [插圖, 放大倍率, 它發出的光（沒有就不寫）, 亮度（首領那件用，和首領顏色太近時調低）] */
(function (G) {
  'use strict';
  const TOP = 4.62; /* 天花板最高處 */
  const SETS = G.SETS = {
    crypt: { big: [['d_tomb', 1.05, [.4, 1.3, .55]], ['d_root', 1.3, [.35, .9, .4]]], low: [['d_coffin', .92, [.5, 1.6, .7]]], boss: ['b_throne', 1.4, [.6, 2.1, .95]] },
    fungal: { big: [['d_nectar', 1.2, [2.6, 1.45, .5]], ['d_nap', 1.12, [2.4, 1.2, .7]], ['d_bigcap', 1.25, [2.2, 1.25, .6]]], low: [['d_caps', .95, [2.0, 1.1, .5]]], hang: [['d_fruits', 1.1, [2.2, 1.2, .6]]], boss: ['b_mother', 1.42, [2.4, 1.3, .7], .46] },
    foundry: { big: [['d_kiln', 1.08, [2.6, 1.0, .3]], ['d_flow', 1.28, [2.4, 1.0, .3]]], low: [['d_rods', .9, [1.4, .6, .25]]], boss: ['b_furnace', 1.4, [1.5, .4, .22]], tone: [.2, .2, .3] /* 爐火壓成暗紅，才不會和首領的橘色黏在一起 */ },
    frost: { big: [['d_icicle', 1.3, [.6, 1.1, 1.8]], ['d_bell', 1.1, [.5, .9, 1.4]]], low: [['d_pew', .92]], boss: ['b_organ', 1.42, [.6, 1.0, 1.7], .5] },
    cathedral: { big: [], low: [['d_candles', .9, [1.8, 1.25, .6]]], hang: [['d_lustre', .95, [1.8, 1.3, .7]], ['d_angel', 1.12, [.9, .7, 1.2]]], boss: ['b_rosewin', 1.0, [1.7, 1.0, 2.1], .5], round: 1 /* 這扇圓窗就是正中間的那扇 */ },
    garden: { big: [['d_arch', 1.12, [1.3, .4, .45]]], low: [['d_bush', .9]], pier: [['d_vine', .92]], boss: ['b_bed', 1.42, [2.2, .6, .8]] }
  };
  /* 這個地方會用到的圖（載入畫面先畫好，進戰鬥才不會頓） */
  G.setFigs = (id, boss) => { const s = SETS[id]; if (!s) return []; return [].concat(s.big || [], G.gfx.quality < .5 ? [] : s.low || [], s.hang || [], s.pier || []).map(q => q[0]).concat(boss && s.boss ? [s.boss[0]] : []).filter(f => G.art.figures[f]); };
  G.setS = () => G.gfx.quality < .5 ? .4 : G.gfx.quality < .7 ? .5 : .8;
  const make = (q, o) => { const F = G.art.figures[q[0]]; if (!F) return null; const h = (F.gy || F.h) * G.PX * (o.scale || q[1]); return Object.assign({ fig: q[0], scale: q[1], c: q[2], dim: q[3], h, y: F.hang ? TOP - h : 0, hang: !!F.hang }, o); };
  /* 決定戰場的擺設。用自己的亂數，不影響其他東西。wins 是有花窗的間，torch 是有火把的柱子 */
  G.placeSets = function (id, seed, o) {
    const s = SETS[id], L = [], R = new G.RNG('sets' + seed); if (!s) return L; const add = (q, p) => { const e = make(q, p); if (e) L.push(e); };
    if (o.boss) { if (s.boss) add(s.boss, s.round ? { x: 12.6, z: -1.7, y: .4, flip: 1, boss: 1, round: 1 } : { x: 14.3, z: 1.5, flip: 1, boss: 1, px: 13, tone: s.tone }); return L; }
    const tall = R.shuffle([].concat(s.big || [], s.hang || [])), low = s.low || [], less = G.gfx.quality < .5; let n = R.int(0, 1), m = 0;
    for (let x = 1; x < 6; x++) {
      if (!o.wins.includes(x)) { if (tall.length) { const q = tall[n++ % tall.length]; add(q, { x: x * 4 + R.range(-.35, .35), z: G.art.figures[q[0]].hang ? .6 : .1, flip: R.chance(.5) ? 1 : -1 }); if (G.art.figures[q[0]].hang && low.length && !less) add(R.pick(low), { x: x * 4 + R.range(-.6, .6), z: -.6, flip: R.chance(.5) ? 1 : -1 }); } }
      else if (low.length && !less && (m++ + n) % 2 === 0) add(R.pick(low), { x: x * 4 + (R.chance(.5) ? 1.35 : -1.35), z: -.9, flip: R.chance(.5) ? 1 : -1 });
    }
    if (s.pier) for (let i = 1; i < 7; i++) if (!o.torch.includes(i) && R.chance(.8)) add(R.pick(s.pier), { x: i * 4 - 2, z: 2.3, flip: R.chance(.5) ? 1 : -1, pier: 1 });
    return L;
  };
  /* 中間的窗最大：擺設在畫面上碰到窗（a～b 是窗的左右緣，px 把世界座標換成畫面位置），就往旁邊移，移太遠就不擺 */
  G.clearSets = (st, a, b, px) => { for (const n of st.actors) { const e = n.set; if (!e || e.round) continue; const z = upright() && !e.boss ? Math.min(e.z, -1.2) : e.z, hw = n.T.a.fig.w * G.PX * n.scale * .46, half = px(e.x + hw, 1, z) - px(e.x, 1, z), c = px(e.x, 1, z), dir = e.boss || c > (a + b) / 2 ? 1 : -1; let d = dir > 0 ? b - (c - half) : c + half - a; if (d < 0) d = 0; d *= hw / half; e.off = e.x + dir * d; e.away = d > (e.boss ? 3.4 : 2.4); } };
  /* 把擺設放上舞台。back 壓暗，才不會搶走角色的注意。
     直拿的手機上敵人站得很後面：擺設退到牆邊，包柱子的藤收起來，首領背後那件往左移才看得到。轉方向時會跟著換 */
  const upright = () => innerWidth / innerHeight < .95, step = G.Actor.prototype.update;
  G.dressSets = (st, L) => { for (const e of L || []) { const a = new G.Actor(e.fig, { x: e.x, y: e.y, z: e.z, scale: e.scale, flip: e.flip, S: G.setS(), back: (e.boss ? e.dim || .62 : .5) * (st.theme.setK || 1), idleAmp: 1, noShadow: e.hang }); a.set = e; a.update = function (dt) { const p = upright(); this.x = e.off != null ? e.off : e.x; this.z = p && !e.boss ? Math.min(e.z, -1.2) : e.z; this.hidden = p && !!e.pier || !!e.away; const w = st.nightAt(this.x, this.y + 1, this.z); const v = e.round ? Math.max(w, .4) : w, T = e.tone || [1, 1, 1]; if (e.round) { this.y = e.y; this.scale = e.scale; } this.tint = T.map(q => q * v); /* 燈火快沒了，遠處的擺設只剩輪廓 */ step.call(this, dt); }; st.actors.push(a); } };
})(globalThis.G);
