/* 第一人稱迷宮：把 run.map 變成 3D 場景，負責移動、轉向、實體立牌與特寫鏡頭。
   只負責「看得到的東西」，規則一律由 G.Dungeon / G.Explore 決定。 */
(function (G) {
  'use strict';
  const D = G.Dungeon, DX = D.DX, DY = D.DY, S = 4, BACK = 1.05, EYE = 1.6, Q = Math.PI / 2, opp = d => (d + 2) % 4, sm = G.smooth, out3 = t => 1 - Math.pow(1 - t, 3);
  /* 完成後會離開的角色；其餘物件會移到牆邊留在原地 */
  const LEAVE = new Set(['p_ghost', 'p_smith', 'p_gambler', 'p_keeper', 'p_merchant', 'p_shard', 'p_cage', 'p_barrels', 'p_widow', 'p_monk', 'p_masked', 'p_stall', 'p_hedge', 'p_furball']);
  /* 會說話的角色：有英雄上前時轉過去看他 */
  const TALK = new Set(['p_smith', 'p_gambler', 'p_keeper', 'p_merchant', 'p_ghost', 'p_widow', 'p_monk', 'p_masked']);
  const SCALE = { p_stairs: 1.5, p_chest: .92, p_chest_open: .92, p_chest_empty: .92, p_chest_gold: 1, p_chest_cursed: .95, p_lamp: .86, p_lamp_off: .86, p_shard: .8, p_door: 1.2, p_organ: 1.25, p_forge: 1.05, p_statue: 1.1, p_fountain: 1.1, p_tree: 1.1, p_pool: 1.15,
    p_bigrose: 1.05, p_furball: 1.05, p_hedge: 1.08, p_snowmen: .95, p_guests: 1.02, p_chess: 1.05, p_headless: .98, p_banners: 1.05, p_widow: .92, p_monk: .92, p_masked: .92, p_teaparty: .92, p_feast: .95, p_stall: .95, p_stalactites: 1.18, p_puppets: .95, p_bigdie: 1.05, p_fluter: 1.05, p_taxtomb: .94, p_lostguard: .95, p_lostarmor: .95, p_iceorgan: 1.05, p_threedoors: .93 };
  const LIGHT = { p_camp: [2.6, 1.3, .5], p_lamp: [2.0, 1.45, .8], p_forge: [2.6, 1.1, .4], p_merchant: [1.5, 1.05, .6], p_stairs: [.7, .8, 2.2], p_shard: [1.5, 1.3, 1.9], p_altar: [1.6, 1.1, .5], p_fountain: [.4, 1.0, 1.5], p_chest_gold: [1.5, 1.1, .4], p_chest_cursed: [.9, .3, 1.4], p_ghost: [.4, .8, 1.3], p_pool: [.6, .5, 1.5], p_tree: [.5, 1.2, .8], p_lectern: [1.4, 1.1, .5], p_trap_rune: [1.7, .5, .2], p_trap_gas: [.4, 1.4, .3], p_trap_glass: [1.0, .5, 1.6], p_keeper: [1.5, 1.1, .6], p_smith: [1.5, .8, .3], p_gambler: [.6, 1.1, .7], p_mirror: [.5, .7, 1.2],
    p_bigrose: [1.7, .5, .5], p_hedge: [1.5, 1.2, .5], p_blindangel: [1.0, 1.1, 1.4], p_guests: [1.3, 1.1, .5], p_chess: [.8, .7, 1.5], p_headless: [1.2, 1.1, .8], p_banners: [1.4, 1.2, .7], p_widow: [.7, .6, 1.3], p_monk: [.7, .9, 1.4], p_masked: [1.4, .5, .6], p_teaparty: [1.4, .9, 1.0], p_feast: [.8, 1.4, .5], p_stall: [1.5, 1.1, .5], p_stalactites: [.4, 1.2, 1.6], p_puppets: [1.8, 1.1, .4], p_bigdie: [1.6, .7, .5], p_furball: [1.3, .9, .5], p_snowmen: [.8, 1.0, 1.4], p_fluter: [.6, 1.3, 1.0], p_taxtomb: [1.5, 1.1, .5], p_vigil: [1.8, 1.15, .5], p_lostguard: [.5, .65, 1.1], p_threedoors: [.85, .68, .5], p_iceorgan: [.45, .65, 1.0], p_fourglass: [.9, .75, .6] };
  /* 事情結束後換一張圖：士兵交班離開，空盔甲還靠在牆邊 */
  const AFTER = { p_lostguard: 'p_lostarmor' };
  /* 首領之門：每個地方一扇（圖在 art/props/gates.js，光的顏色也在那裡）。聖印左、上、右三塊 */
  const GATE = 1.3, SEALS = ['#ff4f68', '#ffcf4a', '#4ab4ff'], snd = (n, o) => { if (G.ui && G.ui.sfx) G.ui.sfx(n, o); }, calm = () => !!(G.app && G.app.quiet && G.app.quiet());
  const DUST = { crypt: 'dust', fungal: 'spore', foundry: 'ember', frost: 'snow', cathedral: 'gold', garden: 'petal' };

  /* 一眼分得出來的地方：有事的東西靠牆，頭上有一道光；擺設熄了燈貼著牆，退成背景；怪物完全相反，站在路中間、身上沒有光，遠遠只看得到一個黑影和一雙眼睛 */
  /* em、tint 是擺設留下多少光和亮度，out 是整個熄掉的部件，rim 是怪物黑影邊緣那一圈微光，照石頭的顏色 */
  const PLAIN = {
    crypt: { em: 0, rim: [.05, .085, .078], tint: [.62, .66, .62], out: ['fl', 'soul'] }, fungal: { em: .22, rim: [.075, .062, .1], tint: [.6, .58, .66], out: ['bug'] }, foundry: { em: .12, rim: [.07, .035, .022], tint: [.6, .56, .56], out: ['glob'] },
    frost: { em: .15, rim: [.04, .055, .08], tint: [.56, .62, .7], out: [] }, cathedral: { em: .1, rim: [.075, .064, .115], tint: [.6, .57, .66], out: [] }, garden: { em: .1, rim: [.075, .04, .046], tint: [.6, .54, .56], out: [] } }, SITE = [1.5, 1.2, .7], site = e => e.k === 'event' || (e.k === 'seal' && e.guard !== 'fight');

  /* 怪物的眼睛在插圖的哪裡：[部件, x, y, 半徑]，顏色放最後。新增怪物時在這裡加一筆，沒寫的就只有黑影 */
  const EYES = {
    skeleton: [['eyes', 364, 192, 15], ['eyes', 412, 189, 11], '#4dff8a'], ghoul: [['head', 553, 147, 12], ['head', 597, 146, 6], '#ffc400'], goblin: [['head', 345, 172, 16], ['head', 403, 160, 10], '#ffd21a'], wraith: [['head', 393, 207, 13], ['head', 445, 207, 10], '#5ae0ff'],
    cube: [['core', 397, 322, 11], ['core', 442, 326, 8], '#c6f52a'], spider: [['head', 533, 289, 15], ['head', 574, 284, 10], ['head', 501, 287, 9], ['head', 511, 314, 6], ['head', 556, 316, 6], ['head', 491, 264, 6], ['head', 549, 249, 5], '#ff3a58'], moth: [['head', 408, 216, 18], ['head', 454, 212, 11], '#ff9a1f'],
    myconid: [['eyes', 331, 367, 18], ['eyes', 389, 365, 13], '#ffe23a'], imp: [['head', 235, 154, 17], ['head', 295, 149, 11], '#fff04a'], hound: [['head', 526, 213, 18], '#ffc03e'], golem: [['head', 488, 193, 20], ['head', 580, 189, 16], '#ffc845'], armor: [['head', 337, 217, 15], ['head', 387, 218, 11], '#ff6a22'],
    mirror: [['head', 274, 228, 18], ['head', 358, 230, 14], '#ff64cc'], gargoyle: [['head', 509, 253, 17], '#66fff0'], frostmonk: [['head', 345, 209, 15], ['head', 394, 207, 11], '#e8f8ff'], frostspirit: [['head', 320, 168, 12], ['head', 359, 167, 9], '#7df4ff'], chorister: [['jaw', 352, 242, 13], '#ff8a26'],
    goldknight: [['head', 403, 224, 13], ['head', 452, 220, 10], '#b878ff'], seraph: [['core', 399, 319, 17], '#ffc233'], roseeye: [['wheel', 385, 334, 20], '#ffb030'], raven: [['head', 536, 235, 18], '#ffb21e'], thorndancer: [['head', 367, 176, 11], ['head', 400, 175, 7], '#ff3b55'], maneater: [['tongue', 450, 388, 22], '#ffc23a'],
    medusa: [['head', 447, 267, 17], ['head', 488, 266, 11], '#d9ff4a'], mimic: [['core', 238, 292, 20], ['core', 306, 264, 13], ['core', 186, 318, 11], '#b6f02c'] };
  const foeOf = e => e.k === 'mob' || e.k === 'elite' || (e.k === 'seal' && e.guard === 'fight'), boss = e => foeOf(e) && (e.k !== 'mob' || !!e.big), lin = h => G.art.color.hex2rgb(h).map(v => Math.pow(v, 1.6));

  class Dungeon3D {
    constructor() {
      const st = this.st = new G.Stage(); st.fx = new G.FX(); st.post = { bloom: .6, vig: .72, expo: 1.08, desat: 0, fade: 0 }; st.onUpdate = dt => this.tick(dt);
      this.ents = new Map(); this.tw = []; this.cam = { x: 0, z: 0, yaw: 0, back: BACK, y: EYE, pitch: -.035, sx: 0, sy: 0, zoom: 1 }; this.bob = 0; this.busy = false; this.focused = null; this.lampK = 1;
    }
    /* ---------- 建場景 ---------- */
    figs(run) { const L = new Set(['p_chest_open', 'p_chest_empty', 'p_lamp', 'p_lamp_off', 'p_shard', 'p_stairs', 'p_bones', 'p_barrels', 'p_merchant', 'p_camp', 'mimic']); for (const e of run.map.ents) { for (const f of this.figOf(e, run)) L.add(f); if (e.no) L.add('p_no' + e.no); } { const w = { briar: 'p_thorns', moth: 'p_moth', jail: 'p_bars' }[run.woe]; if (w) L.add(w); } const H = (G.HALLS || {})[run.biome]; if (H) for (const f of H.low.concat(H.tall)) L.add(f); if (run.biome === 'crypt') L.add('p_vigil'); /* 守夜、躺好的骨兵 */ if (run.biome === 'fungal' && G.bedFig) L.add(G.bedFig(run)); /* 睡在菌床上的人 */ return [...L].filter(f => G.art.figures[f]); }
    figOf(e, run) {
      const mem = g => G.get('group', g).m.slice(0, 3).map(id => G.get('monster', id).art || id);
      if (e.k === 'mob' || e.k === 'elite') return mem(e.g); if (e.k === 'seal') return e.guard === 'fight' ? mem(e.g) : [G.get('event', e.ev).art || 'p_altar'];
      if (e.k === 'chest') return [e.st === 'mimic' ? 'mimic' : G.CHEST.art(e.kind)]; if (e.k === 'event') { const d = G.get('event', e.ev), n = e.node && d.nodes && d.nodes[e.node]; return [(n && n.art) || d.art || 'p_statue']; } if (e.k === 'trap') return [G.get('trap', e.kind).art];
      if (e.k === 'camp') return [e.cold ? 'p_camp_cold' : 'p_camp']; if (e.k === 'shop') return ['p_merchant']; if (e.k === 'candle') return ['p_lamp_off']; if (e.k === 'gate') return ['p_gate_' + (run || this.run).biome]; if (e.k === 'secret') return [G.SECRET[e.kind].art]; return [];
    }
    load(run) {
      const m = this.m = run.map, st = this.st, th = G.get('biome', run.biome); this.run = run; this.th = th; this.plain = PLAIN[run.biome]; this.tw = []; this.focused = null; this.busy = false;
      const sb = this.theme = Object.assign({}, th, { fog: { c: th.fog.c, d: th.fog.d } }); st.setTheme(sb); this.build(); st.actors = []; st.lights = []; this.ents.clear(); st.fx = new G.FX();
      for (const e of m.ents) this.addEnt(e); this.decor(); this.weeds = new Map(); this.thorns(1); this.moths(); this.place(); this.sync();
    }
    /* 荊棘：走過、還沒再踩過的格子長出一叢。踩爛就碎掉 */
    thorns(now) {
      if (this.run.woe !== 'briar') return; const st = this.st, p = this.run.pos, R = new G.RNG('weed' + this.run.floor); for (const q of D.walk(this.m)) {
        const on = q.c.v && !q.c.b && !(q.x === p.x && q.y === p.y), a = this.weeds.get(q.k), f = R.chance(.5) ? 1 : -1; if (on && !a) { const a = new G.Actor('p_thorns', { bill: true, scale: 1.05, S: G.gfx.quality < .7 ? .6 : 1, x: q.x * S, z: q.y * S, flip: f }); a.noShadow = true; this.weeds.set(q.k, a); st.actors.push(a); if (!now) this.tween(.5, t => { a.k[4] = a.k[3] = Math.max(.02, t); }, sm); }
        else if (!on && a) { this.weeds.delete(q.k); st.remove(a); if (q.c.b) st.fx.burst([a.x, .5, a.z], ['#ff6a80', '#7e3454'], { n: 18 }); } }
    }
    /* 飛蛾：繞著提燈飛，一直在畫面右下角 */
    moths() { this.flies = []; if (this.run.woe !== 'moth') return; for (let i = 0; i < 7; i++) { const a = new G.Actor('p_moth', { bill: true, scale: .13 + i % 3 * .04, S: .6 }); a.noShadow = true; a.fly = i * 2.4; this.flies.push(a); this.st.actors.push(a); } }
    has(x, y) { const c = D.at(this.m, x, y); return !!c && c.r !== 0; }
    open(x, y, d) { return D.open(this.m, x, y, d) && this.has(x + DX[d], y + DY[d]); }
    build() {
      const m = this.m, th = this.th, st = this.st, R = new G.RNG('deco' + this.run.seed + this.run.floor), W = []; st.panes = []; st.decals = []; st.shafts = []; st.flames = []; const lights = [], cells = D.walk(m).filter(q => q.c.r !== 0), taken = new Set(), key = (x, y, d) => x + ',' + y + ',' + d; const gate = m.ents.find(e => e.k === 'gate');
      /* 花窗放在視線的盡頭；牆後必須是實心的岩層 */
      for (const q of cells) if (q.c.r !== -2) for (let d = 0; d < 4; d++) { if (this.open(q.x, q.y, d) || q.c.e[d] === 2 || (gate && gate.x === q.x && gate.y === q.y && gate.dir === d)) continue; if (this.has(q.x + DX[d], q.y + DY[d])) continue; let n = 0, x = q.x, y = q.y; while (n < 5 && this.open(x, y, opp(d))) { x -= DX[d]; y -= DY[d]; n++; } W.push({ x: q.x, y: q.y, d, s: n * 1.1 + (q.c.r > 0 ? .8 : 0) + R.next() * 1.6 }); }
      W.sort((a, b) => b.s - a.s); const wins = []; for (const w of W) { if (wins.length >= Math.round(cells.length / 5.5)) break; if (wins.some(o => Math.abs(o.x - w.x) + Math.abs(o.y - w.y) < 2)) continue; wins.push(w); taken.add(key(w.x, w.y, w.d)); }
      const wk = th.cast == null ? 1 : th.cast; for (const w of wins) { const cx = w.x * S, cz = w.y * S; G.addWindow(st, th, [cx + DX[w.d] * 2, 0, cz + DY[w.d] * 2], [-DX[w.d], 0, -DY[w.d]], { w: 1.5, y: .8, k: 1, shaft: .8 }); lights.push({ p: [cx + DX[w.d] * .8, 2.6, cz + DY[w.d] * .8], c: th.light.map(v => v * 2.5 * wk), r: 7.2 }, { p: [cx - DX[w.d] * 1.2, .5, cz - DY[w.d] * 1.2], c: th.light.map(v => v * .9 * wk), r: 4.4 }); }
      /* 壁燈 */
      const sc = []; for (const w of R.shuffle(W)) { if (sc.length >= Math.round(cells.length / 4.5)) break; if (taken.has(key(w.x, w.y, w.d)) || sc.some(o => Math.abs(o.x - w.x) + Math.abs(o.y - w.y) < 2) || wins.some(o => o.x === w.x && o.y === w.y) || (this.plain && m.ents.some(e => e.x === w.x && e.y === w.y && !['mob', 'elite', 'trap', 'gate'].includes(e.k) && (q => q && q[0] === DX[w.d] && q[1] === DY[w.d])(this.wallSide(e)))) /* 火把不疊在靠牆的東西上 */) continue; sc.push(w); }
      const br = []; for (const w of sc) { const cx = w.x * S + DX[w.d] * 1.72, cz = w.y * S + DY[w.d] * 1.72; st.flames.push({ p: [cx, 1.72, cz], w: .36, h: .66, c: th.flame, s: R.next() }); lights.push({ p: [cx - DX[w.d] * .4, 2.0, cz - DY[w.d] * .4], c: th.flame.map(v => v * 1.9), r: 5.6 }); br.push([cx, cz, w.d]); }
      this.halls = this.placeHalls(cells, taken, new Set(sc.map(w => key(w.x, w.y, w.d))), key, gate); for (const h of this.halls) if (h.c && !this.plain) lights.push({ p: [h.x - DX[h.d] * .45, h.tall ? 1.3 : .7, h.z - DY[h.d] * .45], c: h.c, r: 3.4 });
      const alt = new Set(); for (const q of cells) for (let d = 0; d < 4; d++) if (q.c.e[d] === 2 || R.chance(.07)) alt.add(key(q.x, q.y, d));
      const w = G.buildWorld({ w: m.w, h: m.h, has: (x, y) => this.has(x, y), open: (x, y, d) => this.open(x, y, d) }, { seed: 'w' + this.run.seed + this.run.floor, lights, rough: th.rough || 0, flatWall: (x, y, d) => taken.has(key(x, y, d)), wallAlt: (x, y, d) => alt.has(key(x, y, d)), floorAlt: (x, y) => { const c = D.at(m, x, y); return c.r > 0 ? 1 : 0; }, extra: b => { for (const [x, z, d] of br) { const a = DX[d], c = DY[d]; b.box(x - .13 + Math.min(0, a * .26), 1.52, z - .13 + Math.min(0, c * .26), x + .13 + Math.max(0, a * .26), 1.62, z + .13 + Math.max(0, c * .26), 3, .8); b.box(x - .07, 1.62, z - .07, x + .07, 1.76, z + .07, 3, .7); } } });
      st.setWorld(w); this.wins = wins; this.sconces = sc;
    }
    /* 靠牆的位置：優先選正對通道的牆 */
    wallSide(e) { const cl = [0, 1, 2, 3].filter(d => !this.open(e.x, e.y, d)), g = cl.find(d => this.open(e.x, e.y, opp(d))); const d = g == null ? cl[0] : g; return d == null ? null : [DX[d], DY[d]]; }
    addEnt(e) {
      if (this.ents.has(e.id) || (e.k === 'secret' && !this.m.secret.found) || (e.k === 'trap' && (!e.seen || e.done))) return; const o = { e, a: [], off: [0, 0], light: null }; this.ents.set(e.id, o); this.dress(o); return o;
    }
    /* 依實體目前狀態決定外觀。旁邊有上前的英雄時人不動，換了樣子的東西也要讓在同一個位置 */
    dress(o) { const g = this.guests(o); const nr = o.near; o.a = o.a.filter(a => !a.guest); this.clothe(o); if (!g.length) return; o.near = o.lean ? nr : 0; for (const x of o.a) { x.bx = x.px || 0; x.px = x.bx + (o.dx || 0); if (TALK.has(x.fig)) x.flip = -1; } o.a.push(...g); this.put(o); }
    clothe(o) {
      const st = this.st, e = o.e; o.a.forEach(a => st.remove(a)); o.a = []; if (o.light) { st.lights = st.lights.filter(l => l !== o.light); o.light = o.gc = null; } o.shard = null;
      const foe = e.k === 'mob' || e.k === 'elite' || (e.k === 'seal' && e.guard === 'fight'); if (e.gone || (e.done && foe)) return; let F = this.figOf(e); if (!F.length) return;
      if (e.done) { if (e.k === 'chest' && !e.left) F = [this.focused === o ? 'p_chest_open' : 'p_chest_empty']; /* 正在開的箱子金光滿溢，離開後就是空箱 */ if (e.k === 'candle') F = ['p_lamp']; if (e.k === 'gate') F = ['p_stairs']; if ((e.k === 'event' || e.k === 'seal') && LEAVE.has(F[0])) return; if (AFTER[F[0]]) F = [AFTER[F[0]]]; if (e.k === 'trap') return; }
      const side = ['chest', 'candle', 'camp', 'shop', 'secret'].includes(e.k) || (e.done && e.k !== 'gate') ? this.wallSide(e) : null; o.off = side ? side.map(v => v * 1.05) : e.done && e.k !== 'gate' ? [1.3, 1.3] : [0, 0]; o.wall = null; o.near = o.lean = 0;
      const el = e.k === 'elite'; const pos = foe ? [[0, 0], [-1.05, -.55], [1.05, -.6]] : [[0, 0]];
      F.forEach((f, i) => { if (!G.art.figures[f]) return; const a = new G.Actor(f, { bill: true, x: 0, z: 0, scale: (e.k === 'gate' && !e.done ? GATE : SCALE[f] || 1) * (i === 0 && boss(e) ? 1.28 : foe ? .95 : e.k === 'trap' ? 1.15 : 1), S: G.gfx.quality < .7 ? .6 : 1, flip: foe && i === 1 ? 1 : foe ? -1 : 1 }); a.px = pos[i][0] * (F.length === 2 ? .75 : 1); a.pz = pos[i][1]; if (e.ai === 'sleep' && e.k === 'mob') { a.idleAmp = .25; a.back = .55; } if (e.done && e.k !== 'gate' && e.k !== 'candle') { a.back = .42; a.idleAmp = .15; } o.a.push(a); st.actors.push(a); });
      if (el || (e.k === 'seal' && !e.done && F[0] !== 'p_shard')) { const h = Math.max(...o.a.map(a => a.height)); const s = new G.Actor(e.no ? 'p_no' + e.no : 'p_shard', { bill: true, scale: e.no ? .62 : .34, S: .6 }); s.px = 0; s.pz = .1; s.py = Math.min(3.1, h + .18); s.noShadow = true; o.shard = s; o.a.push(s); st.actors.push(s); }
      if (e.k === 'shop' && !e.done && D.ent(this.m, e.x, e.y) !== e) { const b = new G.Actor('p_bars', { bill: true, scale: 1.05, S: 1 }); b.px = 0; b.pz = .25; b.noShadow = true; o.a.push(b); st.actors.push(b); o.bars = 1; }
      if (this.plain && site(e)) this.lean(o);
      if (o.shard && F[0] === 'p_fourglass') { /* 聖印在四塊玻璃後面，不浮在上面 */ const k = o.a[0].scale; o.shard.scale = .68 * k; o.shard.pz = -.12; o.shard.py = .86 * k; }
      const c = foe && this.plain ? null : el ? [1.7, .5, .9] : e.done && !['candle', 'gate'].includes(e.k) ? null : LIGHT[F[0]] || (e.k === 'gate' && G.HALLS.light[F[0]]) || (this.plain && site(e) && SITE); if (c) { o.light = st.light([0, 1.3, 0], c, el ? 5 : e.k === 'gate' ? 6 : 4.6); } this.put(o);
    }
    /* 事件靠牆：正對通道的牆貼得最近；側牆依寬度留一點，邊邊才不會插進牆裡。四面都通的地方靠角落的柱子 */
    lean(o) { const w = this.wallSide(o.e), H = () => Math.max(.6, ...o.a.filter(a => a.fig !== 'p_shard').map(a => a.width / 1.64)), wall = this.th.rough ? 1.6 : 1.95; let h = H(); if (!w) { o.lean = 1; o.off = [1.15, 1.15]; return; } const d = [0, 1, 2, 3].find(k => DX[k] === w[0] && DY[k] === w[1]), go = k => this.open(o.e.x, o.e.y, k % 4), end = go(d + 2) && !go(d + 1) && !go(d + 3) /* 只會從正面走過來 */, n0 = () => G.clamp(wall - h, .15, 1.3); if (!end && wall - h < .6) { /* 太寬的縮小一點，才靠得過去 */ const k = Math.max(.84, (wall - .6) / h); for (const a of o.a) if (a.fig !== 'p_shard') a.scale *= k; h = H(); } const n = end ? (this.th.rough ? 1.1 : 1.4) : n0(); o.wall = w; o.lean = 1; o.off = [w[0] * n, w[1] * n]; }
    /* 每一格畫面重算：有事的東西頭上那道光、牆上和地上的光，怪物背後的薄霧。遠一點反而更清楚，才看得到前面有什麼 */
    marks() {
      const st = this.st, M = st.marks = []; st.shades = []; st.glints = []; if (!this.plain) return; const E = st.cam.p, r = st.right || [1, 0, 0], own = this.focused, t = st.time, fd = this.th.fog.d, add = (tex, q, c, a) => M.push({ tex: G.soft(tex), q, c, a });
      const card = (tex, x, y, z, w, h, c, a) => add(tex, [[x - r[0] * w, y + h, z - r[2] * w], [x + r[0] * w, y + h, z + r[2] * w], [x + r[0] * w, y, z + r[2] * w], [x - r[0] * w, y, z - r[2] * w]], c, a), pool = (x, z, w, c, a) => add('pool', [[x - w, .025, z - w], [x + w, .025, z - w], [x + w, .025, z + w], [x - w, .025, z + w]], c, a);
      for (const o of this.ents.values()) {
        const e = o.e, a = o.a[0]; if (!a || e.done || e.gone || (own && own !== o)) continue; const D = Math.hypot(a.x - E[0], a.z - E[2]); if (D > 24) continue; const far = G.clamp((D - 3) / 7, 0, 1), up = Math.exp(D * fd * .6), b = this.st.fwd || [0, 0, 1], bx = a.x - b[0] * .3, bz = a.z - b[2] * .3;
        if (foeOf(e)) { this.lurk(o, D, up, own); continue; }
        /* 能調查的都有光：事件和聖印最亮，寶箱、商人、聖燭、營火小一點。擺設一律沒有 */ const big = site(e), sm1 = big ? 1 : .6; if (!big && !['chest', 'shop', 'candle', 'camp', 'secret'].includes(e.k)) continue; const c = (o.light && o.light.c) || SITE, m = Math.max(...c), k = c.map(v => .25 + v / m * .75), g = (.92 + .08 * Math.sin(t * 1.3 + a.seed)) * up, w = o.wall;
        pool(a.x, a.z, big ? 1.75 : 1.4, k, .5 * sm1 * g); card('beam', bx, 0, bz, big ? 1.15 : .85, 3.9, k, (.22 + .34 * far) * sm1 * g);
        if (w && !o.near && !this.th.rough /* 岩壁凹凸不平，貼上去會被切成一塊一塊 */) { const x = (e.x * S) + w[0] * 1.96, z = (e.y * S) + w[1] * 1.96, u = [w[1] * 1.9, w[0] * 1.9]; add('pool', [[x - u[0], 3.5, z - u[1]], [x + u[0], 3.5, z + u[1]], [x + u[0], -.3, z + u[1]], [x - u[0], -.3, z - u[1]]], k, .42 * g); }
      }
    }
    /* 怪物：遠的時候是一個黑影，四周也比走廊暗，只有眼睛亮著；隔一格就看得清楚長相。睡著的不睜眼。菁英和守衛影子更大、眼睛更亮，腳邊拖著黑煙 */
    lurk(o, D, up, own) {
      const st = this.st, e = o.e, big = boss(e), sleep = e.ai === 'sleep' && e.k === 'mob', dark = own ? 0 : sm(G.clamp((D - 5.2) / 3.4, 0, 1)), r = st.right || [1, 0, 0], f = st.fwd || [0, 0, 1], t = st.time, tex = G.soft('pool');
      const box = (L, p, w, h, c, a) => L.push({ tex, q: [[p[0] - r[0] * w, p[1] + h, p[2] - r[2] * w], [p[0] + r[0] * w, p[1] + h, p[2] + r[2] * w], [p[0] + r[0] * w, p[1] - h, p[2] + r[2] * w], [p[0] - r[0] * w, p[1] - h, p[2] - r[2] * w]], c, a });
      const rims = []; for (const m of o.a) { if (m.guest) continue; const k = 1 - dark; m.tint = [1, 1, 1].map(v => v * G.lerp(.07, 1, k)); m.em = m.fig === 'p_shard' ? k : sleep ? .4 * k : k; m.cast = k; if (!dark) continue; if (m.fig !== 'p_shard') rims.push(m); if (sleep) continue;
        const E = EYES[m.fig]; if (!E) continue; const F = m.T.a.fig, u = G.PX * m.scale, M = m.mats(), c = lin(E[E.length - 1]), wink = Math.sin(t * .9 + m.seed * 7) > .985 ? .1 : 1;
        for (const q of E) { if (!Array.isArray(q)) continue; const g = M(q[0]), x = (g[0] * q[1] + g[2] * q[2] + g[4] - F.w / 2) * u * m.flip, y = m.y + ((F.gy || F.h) - (g[1] * q[1] + g[3] * q[2] + g[5])) * u + m.lift, p = [m.x + r[0] * x + f[0] * .12, y, m.z + r[2] * x + f[2] * .12], R = Math.max(q[3], 9) * u * (big ? 1.35 : 1), a = dark * up * wink * m.alpha;
          box(st.glints, p, R * 3.4, R * 3.4 * (big ? .7 : 1), c, (big ? .75 : .5) * a); box(st.glints, p, R * 1.5, R * 1.1, c.map(v => .35 + v), 2.2 * a); } }
      const a = o.a[0], W = Math.max(...o.a.map(m => m.width)); box(st.shades, [a.x - f[0] * .5, a.height * .5, a.z - f[2] * .5], W * .6 + (big ? 2 : 1.2), a.height * .75 + (big ? 1.3 : .7), [0, 0, 0], (big ? .85 : .6) * dark);
      /* 輪廓光畫在壓暗的影子上面、身體後面：很暗的地方也看得出那裡站著什麼 */
      for (const m of rims) { const F = m.T.a.fig, u = G.PX * m.scale, n = m.T.sw, g = 1.01, w = (F.w / 2 + n) * u * g * m.flip, y0 = m.y + ((F.gy || F.h) - F.h - n) * u, y1 = m.y + ((F.gy || F.h) + n) * u * g, x = m.x - f[0] * .1, z = m.z - f[2] * .1; st.shades.push({ tex: G.outline(m.T), q: [[x - r[0] * w, y1, z - r[2] * w], [x + r[0] * w, y1, z + r[2] * w], [x + r[0] * w, y0, z + r[2] * w], [x - r[0] * w, y0, z - r[2] * w]], c: this.plain.rim.map(v => v * (big ? 1.25 : 1)), a: .85 * dark * m.alpha }); }
      const w = W * .5 + (big ? 2.1 : 1.3); st.shades.push({ tex, q: [[a.x - w, .02, a.z - w], [a.x + w, .02, a.z - w], [a.x + w, .02, a.z + w], [a.x - w, .02, a.z + w]], c: [0, 0, 0], a: big ? 1 : .8 });
    }
    /* 營火旁邊躺著誰：守過夜是兩個骨兵，睡過菌床是隊伍裡的一個人。o.vig 是演到哪裡（秒）；之後再回來看，他們還睡在那裡 */
    sleeper(o) { const R = G.Run, f = R.vigil(this.run) ? 'p_vigil' : R.bed && R.bed(this.run) && G.bedFig ? o.bedFig || (o.bedFig = G.bedFig(this.run)) : null; return f && G.art.figures[f] ? f : null; }
    vigil(o, t, fig) { if (o.vig == null) o.vig = t; const a = new G.Actor(fig, { bill: true, scale: .66, S: G.gfx.quality < .7 ? .6 : 1, back: .85 }); a.pz = .3; a.vig = 1; a.em = .12; o.a.push(a); this.st.actors.push(a); return a; }
    /* 火和兩個骨兵並排。旁邊是牆就整組往另一邊挪，兩邊都是牆就靠緊一點，誰都不會插進牆裡。從另一頭走來左右會對調，所以轉向後重算 */
    bunk(o, a, now) {
      const r = this.st.right || [1, 0, 0], d = [0, 1, 2, 3].reduce((m, k) => DX[k] * r[0] + DY[k] * r[2] > DX[m] * r[0] + DY[m] * r[2] ? k : m, 0), c = o.a[0]; if (a.dir !== d) { a.dir = d; const f = o.off[0] * r[0] + o.off[1] * r[2], lim = k => this.open(o.e.x, o.e.y, k) ? 3.6 : 1.72, hi = lim(d) - f, lo = -lim(opp(d)) - f, L = c.width * .47; a.scale = .66; const v = a.width, x = 1.76, over = Math.max(0, x + v / 2 - hi), go = Math.min(over, Math.max(0, -L - lo)), k = G.clamp(1 - (over - go) * .5 / v, .74, 1); a.scale *= k; c.bx = -go; a.bx = over > go ? hi - v * k / 2 : x - go; a.px = a.bx; if (now) c.px = c.bx; a.from = c.px || 0; }
      if (c.px !== c.bx) { c.px = G.lerp(a.from, c.bx, G.clamp(o.vig / .6, 0, 1)); } this.put(o);
    }
    /* 這個結果由場景自己演，不用派人上前：先把要入鏡的東西放好，取景才會算進去 */
    acts(o) { if (o.e.k !== 'camp' || !this.sleeper(o)) return false; this.vigilTick(o, 0); return o.a.some(a => a.vig); }
    vigilTick(o, dt) {
      const fig = this.sleeper(o); if (!fig) return; let a = o.a.find(x => x.vig); if (!a) { if (!o.a.length) return; a = this.vigil(o, this.focused === o ? 0 : 9, fig); } this.bunk(o, a, o.vig > 2); o.vig += dt * (calm() ? 4 : 1); const t = o.vig, on = (s, d) => out3(G.clamp((t - s) / d, 0, 1)), set = (id, x, y) => { const q = a.pose[id]; if (q) { q[3] *= Math.max(.001, x); q[4] *= Math.max(.001, y); } };
      if (fig !== 'p_vigil') { /* 菌床：大菇先冒出來，床攤開，人蓋著毯子躺好，最後頭上啵一聲長出一朵小菇 */
        const pop = (s, d) => { const u = G.clamp((t - s) / d, 0, 1), q = u - 1; return u ? 1 + 2.7 * q * q * q + 1.7 * q * q : 0; }, big = pop(.1, .6), bed = on(.4, .6), small = pop(.75, .45), who = on(.9, .5), sp = pop(1.65, .4);
        set('glow', bed, bed); set('big', big, big); set('bed', bed, bed); set('small', small, small); set('body', who, who); set('head', who, who); set('spore', sp, sp);
        if (t >= 1.7 && !a.lit) { a.lit = 1; if (t < 2.4) { const p = this.spot(a, 'spore'); this.st.fx.ring(p, '#ffb070', { s: .1, s1: .9, life: .5 }); for (let i = 0; i < 7; i++) this.st.fx.add({ t: 'glow', p: [p[0], p[1] + .1, p[2]], v: [(Math.random() - .5) * .9, .3 + Math.random() * .6, (Math.random() - .5) * .3], c: i % 2 ? '#8ff0dc' : '#ffb070', s: .07, s1: .02, life: 1.1, a: .9 }); } }
        return;
      }
      const k1 = on(.1, .7), k2 = on(.55, .7), lamp = on(1.25, .35), fire = on(1.6, .45); set('back', k1 && 1, k1); set('front', k2 && 1, k2); set('kit', k1, k1); set('helm', k2, k2); set('stone', lamp, lamp); set('lamp', lamp, lamp); set('flame', fire, fire); set('glow', fire, fire);
      if (t >= 1.6 && !a.lit) { a.lit = 1; if (t < 2.4) { const p = this.spot(a, 'flame'); this.st.fx.flash(p, '#ffd890', .9, .3); this.st.fx.ring(p, '#ffe0a0', { s: .2, s1: 1.8, life: .6 }); snd('candle_light'); } }
    }
    put(o) { const e = o.e, nr = 1 - (o.near || 0), x = (o.vx == null ? e.x : o.vx) * S + o.off[0] * nr, z = (o.vz == null ? e.y : o.vz) * S + o.off[1] * nr, r = this.st.right || [1, 0, 0], f = this.st.fwd || [0, 0, 1]; for (const a of o.a) { a.x = x + r[0] * (a.px || 0) + f[0] * (a.pz || 0); a.z = z + r[2] * (a.px || 0) + f[2] * (a.pz || 0); a.y = a.py || 0; } if (o.light) o.light.p = [x + f[0] * .7, o.e.k === 'camp' ? .7 : 1.4, z + f[2] * .7]; }
    /* 走廊的擺設放哪裡（圖和清單在 art/props/halls.js 的 G.HALLS）。tall 立在走道盡頭正對著你的牆前，low 放在兩側牆腳。
       用自己的亂數，不影響地圖；同一層只決定一次，開了密室或打完回來都不會換位置。光直接算進牆面，不佔即時燈光。不放在密室的暗門前，免得擋住線索 */
    placeHalls(cells, wins, fires, key, gate) {
      const m = this.m; if (this.hallOf === m) return this.halls; this.hallOf = m; const R = new G.RNG('halls' + this.run.seed + this.run.floor), H = (G.HALLS || {})[this.run.biome] || { low: [], tall: [] }, lit = (G.HALLS || {}).light || {}, out = [], has = L => L.filter(f => G.art.figures[f]);
      const busy = (x, y) => m.ents.some(e => e.k !== 'mob' && e.x === x && e.y === y), near = (x, y) => m.ents.some(e => e.k !== 'mob' && Math.abs(e.x - x) + Math.abs(e.y - y) < 2), far = (q, n) => out.every(o => Math.abs(o.cx - q.x) + Math.abs(o.cy - q.y) >= n);
      const add = (f, q, d, off, s, tall) => out.push({ f, d, tall, cx: q.x, cy: q.y, x: q.x * S + DX[d] * off + DY[d] * s, z: q.y * S + DY[d] * off + DX[d] * s, flip: R.chance(.5) ? 1 : -1, c: lit[f] });
      const free = cells.filter(q => q.c.r !== -2 && !busy(q.x, q.y) && !(m.start.x === q.x && m.start.y === q.y)), wall = (q, d) => !this.open(q.x, q.y, d) && q.c.e[d] !== 2 && !(gate && gate.x === q.x && gate.y === q.y && gate.dir === d);
      const T = []; for (const q of free) for (let d = 0; d < 4; d++) { if (!wall(q, d) || wins.has(key(q.x, q.y, d)) || fires.has(key(q.x, q.y, d))) continue; let n = 0, x = q.x, y = q.y; while (n < 4 && this.open(x, y, opp(d))) { x -= DX[d]; y -= DY[d]; n++; } if (n && !busy(q.x - DX[d], q.y - DY[d])) T.push({ q, d, s: n + R.next() * 1.5 }); }
      const tall = has(H.tall), low = R.shuffle(has(H.low)), junk = has(['p_bones', 'p_barrels']); let i = 0; if (tall.length) for (const t of T.sort((a, b) => b.s - a.s)) { if (i >= 3) break; if (!far(t.q, 5)) continue; add(tall[i++ % tall.length], t.q, t.d, 1.5, 0, 1); }
      i = 0; let k = 0; const n = low.length ? 9 : 5; for (const q of R.shuffle(free)) { if (i >= n) break; const D4 = [0, 1, 2, 3].filter(d => wall(q, d)); if (!D4.length || !far(q, 2)) continue; let f = low.length && i % 4 !== 3 ? low[k % low.length] : R.pick(junk); const turn = f === low[k % low.length]; if (/prayers/.test(f) && near(q.x, q.y)) f = low.find(g => g !== f) || f; /* 有書，靠近能調查的東西會看錯，留到下一格再試 */ else if (turn) k++; add(f, q, R.pick(D4), 1.3, R.range(-.8, .8)); i++; }
      return out;
    }
    decor() { for (const h of this.halls) { const own = h.f[0] === 'd', a = new G.Actor(h.f, { bill: true, scale: own ? 1 : .72, S: G.gfx.quality < .7 ? .6 : 1, x: h.x, z: h.z, flip: h.flip, back: h.tall ? .62 : .54, idleAmp: own ? 1 : .1 }); a.deco = 1; if (this.plain) { a.x += DX[h.d] * .2; a.z += DY[h.d] * .2; a.em = own ? this.plain.em : 0; a.mute = new Set(this.plain.out); a.back = .3; a.noShadow = true; a.tint = this.plain.tint.slice(); a.idleAmp = 0; } this.st.actors.push(a); } }
    refresh(e) { const o = this.ents.get(e.id); if (o) this.dress(o); else this.addEnt(e); }
    /* 讓立牌跟上規則層的位置與狀態 */
    sync(instant) {
      for (const e of this.m.ents) { if (!this.ents.has(e.id)) this.addEnt(e); const o = this.ents.get(e.id); if (!o) continue; if (e.k === 'mob' && !e.done) { if (o.vx == null || instant) { o.vx = e.x; o.vz = e.y; } else if (o.vx !== e.x || o.vz !== e.y) { const x0 = o.vx, z0 = o.vz, x1 = e.x, z1 = e.y; this.tween(.42, t => { o.vx = G.lerp(x0, x1, t); o.vz = G.lerp(z0, z1, t); for (const a of o.a) a.lift = Math.abs(Math.sin(t * Math.PI * 2)) * .06; }, sm); } } if (o.bars && D.ent(this.m, e.x, e.y) === e) { o.bars = 0; this.dress(o); } if ((e.done || e.gone) && !o.fin && !(this.focused === o && this.isGate(o)) /* 正要推的門留著，打贏才換成階梯 */) { o.fin = 1; this.dress(o); } }
    }
    /* 首領擊破後，門變成往下的光之階梯 */
    openGate() { const g = this.m.ents.find(e => e.k === 'gate'); if (g) { g.done = 1; const o = this.ents.get(g.id); if (o) { o.fin = 1; this.dress(o); } } }
    /* 門的樣子：lit 三塊聖印各亮了多少、wake 眼睛、open 門扇，都是 0～1。看得到門的時候才補上新拿到的聖印，一塊一塊亮，玩家才看得見 */
    isGate(o) { return !!o.a[0] && o.a[0].fig.startsWith('p_gate_'); } /* 看圖不看 done：推門的那一刻規則層已經標成完成，畫面上還是門 */
    gateOf(o) { return o.gate || (o.gate = { lit: [0, 0, 0], wake: 0, open: 0, wait: .3 }); }
    seesGate(e) { if (this.focused) return this.focused.e === e; const p = this.run.pos; let x = p.x, y = p.y; for (let i = 0; i < 3; i++) { if (!this.open(x, y, p.d)) return false; x += DX[p.d]; y += DY[p.d]; if (e.x === x && e.y === y) return true; } return false; }
    spot(a, id) { const q = a.T.a.parts.find(v => v.id === id), F = a.T.a.fig; if (!q) return [a.x, 2, a.z]; const u = G.PX * a.scale, l = (q.pv[0] - F.w / 2) * u, r = this.st.right, f = this.st.fwd; return [a.x + r[0] * l + f[0] * .15, a.y + (F.gy - q.pv[1]) * u, a.z + r[2] * l + f[2] * .15]; }
    gateTick(o, dt) {
      if (!this.isGate(o)) return; const a = o.a[0], g = this.gateOf(o), n = Math.min(3, this.run.seals), fx = this.st.fx;
      if (g.open || this.seesGate(o.e)) { if ((g.wait -= dt) <= 0) { const i = g.lit.findIndex((v, k) => !v && k < n); if (i >= 0) { g.lit[i] = .001; g.wait = i === n - 1 ? .75 : .5; const p = this.spot(a, 'seal' + i); fx.flash(p, SEALS[i], 1.1, .3); fx.ring(p, SEALS[i], { s: .2, s1: 1.5, life: .5 }); fx.burst(p, [SEALS[i], '#fff0c0'], { n: 16, sp: 2, s: .09 }); snd('candle_light', { rate: [1, 1.15, 1.32][i] }); } else if (n >= 3 && !g.wake) { g.wake = .001; const p = this.spot(a, 'wake'); fx.flash(p, '#fff0c0', 1, .22); fx.ring(p, '#ffe08a', { s: .4, s1: 4, life: .7 }); snd('bell'); } } } else g.wait = .3;
      for (let i = 0; i < 3; i++) if (g.lit[i]) g.lit[i] = Math.min(1, g.lit[i] + dt / .4); if (g.wake) g.wake = Math.min(1, g.wake + dt / .55);
      const set = (id, x, y) => { const q = a.pose[id]; if (q) { q[3] *= Math.max(.001, x); q[4] *= Math.max(.001, y); } }, pop = v => v && 1 + 2.2 * Math.pow(v - 1, 3) + 1.2 * Math.pow(v - 1, 2);
      g.lit.forEach((v, i) => set('seal' + i, pop(v), pop(v))); set('wake', g.wake && .7 + .3 * out3(g.wake), out3(g.wake)); const w = 1 - .86 * g.open; set('leafL', w, 1); set('leafR', w, 1);
      if (o.light) { const c0 = o.gc || (o.gc = o.light.c.slice()), k = .5 + g.lit.reduce((t, v) => t + v, 0) * .1 + g.wake * .3 + g.open * .5; o.light.c = c0.map(v => v * k); }
    }
    /* 推開大門：沒亮完的先補齊，門往裡開，鏡頭走進去 */
    async enterGate(o) {
      const g = this.gateOf(o), c = this.cam, s = Object.assign({}, c), a = o.a[0], q = calm(), dx = a.x - c.x, dz = a.z - c.z, L = Math.hypot(dx, dz) || 1, go = q ? 0 : Math.max(0, L - 1.5), yaw = Math.atan2(dx, -dz), dy = G.mod(yaw - s.yaw + Math.PI, Math.PI * 2) - Math.PI; g.lit = [1, 1, 1]; g.wake = Math.max(g.wake, .5); g.open = .001;
      await this.tween(q ? .5 : 1.25, t => { g.open = Math.max(.001, sm(Math.min(1, t / .62))); const k = sm(G.clamp((t - .3) / .7, 0, 1)); c.back = 0; c.yaw = s.yaw + dy * sm(Math.min(1, t * 1.6)); c.x = s.x + dx / L * go * k; c.z = s.z + dz / L * go * k; if (!q) { const m = 1 - sm(Math.min(1, t * 1.6)); c.sx = s.sx * m; c.sy = s.sy * m; c.y = G.lerp(s.y, 1.05, k); this.st.post.ab = .018 * k * k; } }, t => t); this.st.post.ab = 0;
    }
    rebuild() { this.build(); this.sync(); }

    /* ---------- 鏡頭 ---------- */
    tween(d, fn, ease) { return new Promise(res => this.tw.push({ t: 0, d: d / (this.rate || 1), fn, ease: ease || sm, res })); }
    place() { const p = this.run.pos; Object.assign(this.cam, { x: p.x * S, z: p.y * S, yaw: p.d * Q, back: BACK, y: EYE, pitch: -.035, sx: 0, sy: 0, zoom: 1 }); this.focused = null; for (const o of this.ents.values()) if (o.gate) o.gate.open = 0; }
    async walk(x, y) { this.busy = true; const x0 = this.cam.x, z0 = this.cam.z, x1 = x * S, z1 = y * S; this.sync(); await this.tween(.34, t => { this.cam.x = G.lerp(x0, x1, t); this.cam.z = G.lerp(z0, z1, t); this.bob = Math.sin(t * Math.PI); }, t => t < .5 ? 2 * t * t * .9 + .1 * t : 1 - Math.pow(-2 * t + 2, 2) / 2); this.bob = 0; this.busy = false; }
    async turn(d) { this.busy = true; const a = this.cam.yaw, b = d * Q, df = G.mod(b - a + Math.PI, Math.PI * 2) - Math.PI; await this.tween(Math.abs(df) > 2 ? .34 : .24, t => { this.cam.yaw = a + df * t; }, sm); this.cam.yaw = b; this.busy = false; }
    async bump() { this.busy = true; await this.tween(.2, t => { this.cam.back = BACK - Math.sin(t * Math.PI) * .34; }, t => t); this.cam.back = BACK; this.busy = false; }
    entAt(x, y) { for (const o of this.ents.values()) if (o.e.x === x && o.e.y === y && !o.e.gone && o.a.length) return o; return null; }
    /* 特寫：把鏡頭推到實體前，並依畫面形狀把它放在左側或上方。k 退多遠、sx 往左多少 */
    async focus(e, o) {
      o = Object.assign({ k: 1.14, sx: .5 }, o); let q = this.ents.get(e.id); if (!q || !q.a.length) { if (e.k === 'trap') { e.seen = 1; if (q) this.dress(q); else q = this.addEnt(e); } } if (!q || !q.a.length) return; this.focused = q; this.fo = o; const c = this.cam, wide = innerWidth > innerHeight * 1.05, h = Math.min(3.4, Math.max(...q.a.map(a => a.height))), ex = q.a[0].x, ez = q.a[0].z, px = c.x - Math.sin(c.yaw) * c.back, pz = c.z + Math.cos(c.yaw) * c.back, dx = ex - px, dz = ez - pz, L = Math.hypot(dx, dz) || 1, yaw = Math.atan2(dx, -dz), bw = Math.max(...q.a.map(a => (a.width || 1.6))) , want = Math.max(2.7, h * (wide ? 1.5 : 2.3), bw * (wide ? 1.62 : 2.0)) * o.k, go = Math.max(0, L - want), s = Object.assign({}, c), dy = G.mod(yaw - c.yaw + Math.PI, Math.PI * 2) - Math.PI;
      const nx = px + dx / L * go, nz = pz + dz / L * go, back = .01; const tx = nx + Math.sin(c.yaw + dy) * back, tz = nz - Math.cos(c.yaw + dy) * back; this.saved = this.saved || { x: s.x, z: s.z, yaw: s.yaw };
      await this.tween(o.dur || .55, t => { const y = s.yaw + dy * t; c.yaw = y; c.back = 0; c.x = G.lerp(px, tx, t); c.z = G.lerp(pz, tz, t); c.sx = G.lerp(s.sx, wide ? o.sx : 0, t); this.fk = t; c.sy = G.lerp(s.sy, wide ? -.04 : -.5, t); c.y = G.lerp(s.y, G.clamp(h * .55 + .25, 1.05, 1.6), t); c.pitch = G.lerp(s.pitch, -.03, t); this.st.post.vig = G.lerp(.72, .85, t); }, sm);
    }
    /* 視窗大小或方向改變：從原位重新取景。reframe：取景完之後，事件介面再依窗的位置微調 */
    refocus() { const q = this.focused; if (!q) return; const own = q.a.filter(x => !x.guest), set = dx => { if (own.length < q.a.length) { for (const x of own) x.px = (x.bx || 0) + dx; this.put(q); } }; set(0); this.place(); this.saved = null; const r = this.focus(q.e, Object.assign({}, this.fo, { dur: .2 })); set(q.dx || 0); return r.then(() => { if (this.reframe) this.reframe(); }); }
    async unfocus(dur) {
      const q = this.focused, g = this.guests(q); if (g.length) { for (const a of g) this.leave(q, a); this.slide(q, 0, .3); const p = q.a.find(x => !x.guest); if (p) this.face(p, 1); }
      if (!this.saved) return; const c = this.cam, s = Object.assign({}, c), v = this.saved; this.saved = null; this.focused = null; const p = this.run.pos, yaw = p.d * Q, dy = G.mod(yaw - s.yaw + Math.PI, Math.PI * 2) - Math.PI, tx = p.x * S - Math.sin(yaw) * BACK, tz = p.y * S + Math.cos(yaw) * BACK, fx = s.x - Math.sin(s.yaw) * s.back, fz = s.z + Math.cos(s.yaw) * s.back; await this.tween(dur || .4, t => { c.back = 0; c.yaw = s.yaw + dy * t; c.x = G.lerp(fx, tx, t); c.z = G.lerp(fz, tz, t); c.sx = s.sx * (1 - t); this.fk = 1 - t; c.sy = s.sy * (1 - t); c.y = G.lerp(s.y, EYE, t); c.pitch = G.lerp(s.pitch, -.035, t); this.st.post.vig = G.lerp(.85, .72, t); }, sm); this.place(); return v; }

    /* ---------- 上前的英雄：事件裡走到東西旁邊的那一位。a.guest：1 在場、2 正在離開 ---------- */
    guests(o) { return o ? o.a.filter(a => a.guest) : []; }
    /* 事件的東西讓到右邊，騰出人站的位置；兩個人一起置中在走道裡，才不會插進牆。x.bx 是它原本的位置，o.dx 是讓開多少 */
    slide(o, dx, sec) { const L = o.a.filter(x => !x.guest).map(x => [x, x.bx == null ? x.bx = x.px || 0 : x.bx, x.px || 0]); o.dx = dx; /* 靠著側牆的先回到走道中間，旁邊才站得下人；鏡頭跟著平移，構圖不變 */ const c = this.cam, n1 = dx && o.lean ? 1 : 0, n0 = o.near || 0; let was = n0; return this.tween(sec, t => { const n = o.near = G.lerp(n0, n1, t); if (dx) { c.x -= o.off[0] * (n - was); c.z -= o.off[1] * (n - was); } was = n; for (const [x, b, s] of L) x.px = G.lerp(s, b + dx, t); }, sm); }
    face(p, f) { if (!TALK.has(p.fig) || p.flip === f) return; this.tween(.26, t => { if (t > .5) p.flip = f; p.k[3] = Math.max(.08, Math.abs(1 - 2 * t)); }).then(() => { p.flip = f; p.k[3] = 1; }); }
    drop(o, a) { a.guest = 0; o.a = o.a.filter(x => x !== a); this.st.remove(a); }
    leave(o, a) { const x = a.px; a.guest = 2; return this.tween(.32, t => { a.px = x - 1.1 * t; a.dissolve = t; }, t => t * t).then(() => this.drop(o, a)); }
    /* 事件中途結束（開打、離開畫面）：還站著的人直接收掉 */
    clear() { for (const o of this.ents.values()) for (const a of this.guests(o)) if (a.guest === 1) this.drop(o, a); }

    /* 換圖（事件進入下一段時） */
    morph(e) { const o = this.ents.get(e.id); if (!o || !o.a.length) return; const f = this.figOf(e)[0]; if (o.a[0].fig !== f) { const p = o.a[0]; this.st.fx.ring([p.x, 1, p.z], [1, .9, .6], { s1: 3 }); this.dress(o); } }
    /* 衝向敵人（進入戰鬥前） */
    async lunge() { const T = this.focused; if (T && this.isGate(T)) return this.enterGate(T); const c = this.cam, s = Object.assign({}, c), px = c.x - Math.sin(c.yaw) * c.back, pz = c.z + Math.cos(c.yaw) * c.back; await this.tween(.3, t => { const k = t * t; c.back = 0; c.x = px + Math.sin(c.yaw) * 1.5 * k; c.z = pz - Math.cos(c.yaw) * 1.5 * k; c.zoom = 1 - .22 * k; this.st.post.ab = .05 * k; this.roll = .05 * k; }, t => t); this.st.post.ab = 0; this.roll = 0; c.zoom = 1; c.back = s.back; }
    /* 頭頂名牌的螢幕位置 */
    label(o) { const a = o.a[0]; if (!a) return null; return this.st.project([a.x, a.y + Math.min(3, a.height) + .12, a.z]); }

    tick(dt) {
      const st = this.st, c = this.cam, run = this.run; if (!run) return; for (const w of this.tw.slice()) { w.t += dt; const k = Math.min(1, w.t / w.d); w.fn(w.ease(k)); if (k >= 1) { this.tw.splice(this.tw.indexOf(w), 1); w.res(); } }
      const asp = innerWidth / innerHeight, hf = 74 * Math.PI / 180; st.cam.fov = G.clamp(2 * Math.atan(Math.tan(hf / 2) / asp), .76, 1.16) * c.zoom; const b = this.bob; st.cam.p = [c.x - Math.sin(c.yaw) * c.back + Math.cos(c.yaw) * Math.sin(st.time * 9) * .025 * b, c.y + Math.sin(st.time * 1.3) * .008 - Math.abs(Math.sin(st.time * 9)) * .05 * b, c.z + Math.cos(c.yaw) * c.back]; st.cam.yaw = c.yaw; st.cam.pitch = c.pitch; st.cam.roll = (this.roll || 0) + Math.sin(st.time * 9) * .004 * b; st.cam.sx = c.sx; st.cam.sy = c.sy;
      /* 提燈：亮度、半徑、霧氣都跟著燈火變化 */
      const L = run.light / 100, k = this.lampK += (L - this.lampK) * Math.min(1, dt * 2.5), f = [Math.sin(c.yaw), -Math.cos(c.yaw)], r = [Math.cos(c.yaw), Math.sin(c.yaw)]; st.lamp = { p: [st.cam.p[0] + f[0] * .5 + r[0] * .45, 1.45 + Math.sin(st.time * 2.1) * .03, st.cam.p[2] + f[1] * .5 + r[1] * .45], c: this.th.lamp.map((v, i) => v * [1, .92, .8][i] * (.3 + .85 * k)), r: 5.5 + 8 * k, k: 1 };
      /* 燈火越弱，牆上的火把與環境光也跟著黯淡 */ const ak = .28 + .72 * G.clamp(k * 1.25, 0, 1), am = this.th.amb; this.theme.amb = { u: am.u.map(v => v * ak), d: am.d.map(v => v * ak) }; st.bakeK = .42 + .58 * G.clamp(k * 1.3, 0, 1); this.theme.fog.d = this.th.fog.d * (1.05 + (1 - k) * 1.5); st.post.desat = Math.max(0, .35 - k) * .9;
      for (const o of this.ents.values()) { this.put(o); if (o.e.k === 'gate') this.gateTick(o, dt); if (o.e.k === 'camp') this.vigilTick(o, dt); if (o.shard) { o.shard.y += Math.sin(st.time * 1.7) * .06; } }
      for (const a of st.actors) { const dx = a.x - st.cam.p[0], dz = a.z - st.cam.p[2], d = Math.hypot(dx, dz); a.hidden = d > 25 || dx * f[0] + dz * f[1] < -.6; if (a.deco || this.focused) { /* 太近的裝飾物淡出，避免擋住視線 */ const own = this.focused && this.focused.a.includes(a); a.alpha = own ? 1 : G.clamp((d - .9) / 1.1, 0, 1) * (this.focused && !a.deco ? 1 - .88 * (this.fk || 0) : 1); } else a.alpha = G.clamp((d - .55) / .6, 0, 1); }
      /* 有人上前時，附近的怪和雜物整個讓開 */ const own = this.focused, gk = this.gk = G.clamp((this.gk || 0) + (this.guests(own).length ? dt : -dt) * 4, 0, 1); if (gk && own) for (const a of st.actors) if (!own.a.includes(a)) a.alpha *= 1 - gk;
      for (const a of this.flies) { const t = st.time * (1.1 + a.fly % 1 * .5) + a.fly, u = Math.sin(t * 1.7) * .34 + .62, v = Math.cos(t * 1.3 + a.fly) * .3 + 1.18, w = 1.5 + Math.sin(t) * .3; a.x = st.cam.p[0] + f[0] * w + r[0] * u; a.z = st.cam.p[2] + f[1] * w + r[1] * u; a.y = v + Math.sin(t * 5) * .03; a.hidden = !!this.focused; a.em = 1; }
      this.marks(); const p = st.cam.p; st.fx.ambient(st, DUST[run.biome] || 'dust', [p[0] - 5, .1, p[2] - 5, p[0] + 5, 3.6, p[2] + 5], .5);
      for (const o of this.ents.values()) if (o.e.ai === 'sleep' && o.e.k === 'mob' && o.a.length && !o.e.done && Math.random() < dt * 1.1) st.fx.add({ t: 'glow', p: [o.a[0].x, o.a[0].height * .9, o.a[0].z], v: [.12, .32, 0], c: [.42, .44, .5], s: .08, s1: .18, life: 1.8, a: .3 });
      if (this.plain && !calm() && !this.focused) for (const o of this.ents.values()) { const b = o.a[0]; if (!b || o.e.done || !boss(o.e) || b.hidden || Math.random() > dt * 9) continue; const w = b.width, k = Math.random() - .5; st.fx.add({ t: 'smoke', p: [b.x + r[0] * k * w * 1.4, .1, b.z + r[1] * k * w * 1.4], v: [k * .5, .2 + Math.random() * .45, 0], c: '#07060c', s: .9, s1: 2.1, life: 2.6, a: .6, add: false, drag: .3 }); }
      for (const o of this.ents.values()) if (o.e.k === 'camp' && !o.e.done && Math.random() < dt * 14) st.fx.add({ t: 'glow', p: [o.a[0].x + (Math.random() - .5) * .4, .5, o.a[0].z], v: [(Math.random() - .5) * .3, .9 + Math.random(), 0], c: [1, .45, .12], s: .05, s1: .01, life: 1.2, a: 1.2 });
    }
    update(dt) { this.st.update(dt); }
    render() { this.st.render(); }
  }
  G.Dungeon3D = Dungeon3D;
})(globalThis.G);
