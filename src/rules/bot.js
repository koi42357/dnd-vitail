/* 會「試算」的機器人：把每個可能的行動在複製的戰局裡真的做一次，再比較局面分數。
   用途：1. 大量模擬以調整平衡  2. 遊戲內的「守窗人的建議」 3. 自動檢查新增內容會不會出錯 */
(function (G) {
  'use strict';
  const FOE = { burn: n => n * .9, poison: n => Math.min(n * (n + 1) / 2, n * 3) * .55, bleed: n => n * .8, exposed: n => n * 1.5, weak: () => 1, stun: () => 3.5, fear: () => .6, chill: n => n * .7, charm: () => 7, silence: () => .5, hex: n => n * 2.2, marked: () => 3, sunder: n => n * 1.5, might: n => -n * 1.4, grown: n => -n * 24 * G.BAL.reap, wrath: n => -n * 1.5, thorns: n => -n * .8, reflect: () => -2, evade: n => -n * 5, fortify: () => -4 };
  const HERO = { regen: n => n * (n + 1) * .4, might: n => n * 2.6, haste: n => n * 5, hidden: () => 3, thorns: n => n * 1.1, evade: n => n * 4, pent: n => n * .5, frenzy: n => n * 4.5, hymn: (n, h) => n * .55 * h.acts, spirits: (n, h, C) => n * 2.5 * C.live().length, bless: (n, h) => 1.2 * h.acts + (n - 1) * 3, ward: n => (n - 1) * 3, aura: n => (n - 1) * 2, taunt: () => .2, poison: n => -Math.min(n * (n + 1) / 2, n * 3), spore: n => -n * 2.4 - 2, burn: n => -n * 1.7, soulfire: n => -n * (n + 1) / 2 * 1.4, bleed: n => -n * 1.3, numb: () => -6, silence: () => -4, stun: () => -12, jinx: n => -n * 2, engulf: () => -13, exposed: n => -n, weak: n => -n * 1.5, fear: n => -n * 2, chill: n => -n, marked: () => -3, doom: () => -6 };
  const B = G.Bot = {
    W: { HERO, FOE },
    value(C) {
      const lamp = C.heroes.some(h => C.lampy(h)) ? B.lamp(C) : 0;
      if (C.phase === 'over') { let v = (C.win ? 1000 : -1000) + lamp; for (const h of C.heroes) v += h.down ? -45 : h.hp; return v; }
      let v = lamp; const hp = {}, inc = {}, naive = B.naive; const k = .5 + .06 * C.tier;
      for (const h of C.heroes) { if (h.down) { v -= 50; continue; } hp[h.uid] = h.hp; inc[h.uid] = 0; v += h.hp + ((C.lampy(h) ? 0 : h.res) + (h.res2 || 0)) * .9 + Math.min(4, h.acts) * .15; for (const s in h.st) if (HERO[s]) v += HERO[s](h.st[s], h, C); }
      /* 打進下一階段是進展：沒有這一項，只看眼前盤面的試算會因為「怕觸發第二階段」而停手 */
      for (const f of C.foes) if (f.boss) v += (f.dead ? 3 : f.phase || 0) * 70;
      for (const f of C.army()) {
        if (f.st.doze) continue; /* 打瞌睡的不必理他 */
        v -= f.hp * k + 5 + 3 * C.tier; for (const s in f.st) if (FOE[s]) v += FOE[s](f.st[s], f); v -= Math.min(f.block, 20) * .12; const I = naive ? null : C.intentInfo(f); if (!I || I.stunned) continue; if (f.st.charm) continue; const m = f.intent.m; if (m.dread) v -= m.dread(C, f, I); if (m.d) for (const t of I.tg) { if (t.dmg) inc[t.id] = (inc[t.id] || 0) + t.dmg; if (t.hit && !m.dread && (m.on || m.use || m.adds)) v -= 2 + C.tier; } else if (m.vs) { for (const t of I.tg) if (t.hit) v -= 3 + C.tier; } else v -= 1.5;
      }
      for (const h of C.up()) { if (h.def.foresee && !naive) { const R = C.reactInfo(h, h.mem.rea); inc[h.uid] = R.inc; v += h.def.foresee(C, h, R); } const d = Math.max(0, (inc[h.uid] || 0) - h.block); v -= Math.min(d, h.hp); if (d >= h.hp) v -= 42; else if (d > h.hp * .7) v -= 6; v += Math.min(h.block, 6) * .08; }
      /* 被搶走的骰子還在別人手上：越大越想搶回來（打倒牠就會還）。骨手一碰就碎，換回來的骰子還來得及用時更值得 */
      if (C.phase === 'player') { const acts = C.up().reduce((n, h) => n + h.acts, 0), n = C.free().length; for (const d of C.dice) if (d.stolenBy && !d.used) v -= 1.5 + d.face * (acts > n && (C.get(d.stolenBy) || { def: {} }).def.prop ? .4 : .15); }
      v += (C.gold || 0) * .1; for (const d of C.dice) if (d.held) v += (d.face + d.plus - 10) * .5; for (const d of C.free()) if (d.temp) v += 1.5; v += C.run.insp * 2.2; return v;
    },
    /* 有人拿燈火出招時，燈火值多少分。越暗越貴：掉過 85、60 全隊都會變弱，之後的路也要用；首領戰打完這一層就結束，可以大方一點 */
    lamp(C) { const n = C.light(), b = C.bt || {}; return (Math.min(n, 100) * .8 + Math.min(n, 60) * .6 + Math.min(n, 25)) * (b.boss ? .5 : 1); },
    /* 每個技能只試最低、中間、最高與剛好命中的骰子，避免組合爆炸 */
    dice(C, h, s) { const L = C.dice.filter(d => C.dieOk(h, s, d)).sort((a, b) => G.seen(a) + a.plus - G.seen(b) - b.plus); if (L.length <= 4) return L; return [L[0], L[Math.floor(L.length / 3)], L[Math.floor(L.length * 2 / 3)], L[L.length - 1]]; },
    options(C) {
      const O = []; for (const h of C.up()) h.skills.forEach((s, si) => { if (C.why(h, s)) return; const d = s.def, t = d.target || 'foe'; const DL = d.die === 0 && t !== 'die' ? [null] : B.dice(C, h, s); const TL = ['foe', 'ally', 'other'].includes(t) ? C.targets(h, s) : [null]; for (const x of DL) for (const y of TL) O.push({ t: 'act', h: h.uid, si, die: x && x.id, tid: y && y.uid, id: d.id }); });
      C.run.items.forEach((id, i) => { if (C.run.items.indexOf(id) !== i || C.itemWhy(id)) return; const d = G.get('item', id); const TL = ['foe', 'ally', 'down', 'die'].includes(d.target) ? C.itemTargets(id) : [null]; for (const y of TL.slice(0, 5)) O.push({ t: 'item', i, tid: y && (y.uid || y.id), id }); }); if (B.moves) for (const h of C.up()) for (let to = 0; to < C.heroes.length; to++) if (!C.moveWhy(h, to)) O.push({ t: 'move', h: h.uid, to, id: 'move' }); return O;
    },
    /* 會不會換位置。G.Bot.moves = 0 可以關掉，用來比較差別 */
    moves: 1,
    do(C, o) { return o.t === 'move' ? C.move(C.get(o.h), o.to) :  o.t === 'act' ? C.act(C.get(o.h), o.si, o.die, o.tid) : C.useItem(o.i, o.tid); },
    /* 選出最好的一步。遇到改骰子、生出新骰子的招式與道具，會多想一步：改完接著出手能多拿多少分，
       再扣掉這顆骰子不改也能拿到的分數。改骰子本身不加分，只看一步的話永遠不會用千術、導氣。
       寫成產生器，每試一種就停一下：模擬用 best 一口氣跑完，介面用 G.Advice.think 分段算，手機才不會卡住。
       回傳的那一步帶著 follow（改完要接的那一步），給守窗人說理由用 */
    *think(C, o) {
      o = o || {}; C = B.blind(C); const opts = B.options(C); if (!opts.length) return null; const base = B.value(C), reps = o.reps || 1, was = new Set(C.dice.map(d => d.id)), plain = {}, later = []; let best = null, bv = base + (o.min == null ? .4 : o.min);
      const put = (x, v) => { if (x.t === 'item') v -= C.bt && (C.bt.boss || C.bt.elite) ? 3 : 9; if (o.noise) v += (Math.random() - .5) * o.noise; x.v = v - base; if (v > bv) { bv = v; best = x; } };   // 道具用掉就沒了，所以要多扣一點
      for (const x of opts) {
        if (x.t === 'item' && o.items != null && Math.random() > o.items) continue; const id = B.dieOf(x), L = [], cov = !id && x.die && C.dice.find(q => q.id === x.die).st.veil ? B.FACES : [0]; let v = 0;
        for (let r = 0; r < reps * cov.length; r++) { const c = C.clone(), f = cov[r % cov.length]; c.rng.s = (c.rng.s + r * 7919) >>> 0; if (f) c.dice.find(q => q.id === x.die).face = f; if (!B.do(c, x)) break; L.push(c); v += B.value(c); }
        yield; if (L.length < reps * cov.length) continue; v /= L.length;
        const c = L[0], d = id && c.dice.find(q => q.id === id), more = c.phase === 'player' && (id ? d && !d.held && !d.used : c.dice.some(q => !was.has(q.id)));
        if (more) later.push([x, L, v, id]); else { if (x.die && !(plain[x.die] > v)) plain[x.die] = v; put(x, v); }
      }
      for (const [x, L, v0, id] of later) {
        let v = 0, all = true;
        const n = yield* B.next(L[0], id ? [id] : L[0].dice.filter(q => !was.has(q.id)).map(q => q.id)); if (!n) all = false; else { v = n.v; x.follow = n.o; }
        /* 骰子重擲第二次時只驗證同一步，不必整個重想；新骰子的編號每次不同，照順序對 */
        for (const c of L.slice(1)) { if (!all) break; const k = L[0].dice.findIndex(q => q.id === n.o.die); v += B.do(c, Object.assign({}, n.o, { die: c.dice[k] && c.dice[k].id })) ? B.value(c) : v0; yield; }
        if (id && all && plain[id] == null) { const n = yield* B.next(C, [id]); plain[id] = n ? n.v : base; }
        v = all ? v / L.length - (id ? Math.max(0, plain[id] - base) : 0) : v0; if (v <= v0) { v = v0; delete x.follow; } put(x, v);
      }
      return best;
    },
    /* 蓋著的骰子不能偷看：想的時候換成一份假的戰局，它的點數先當 11，真的要用它時再拿 FACES 各試一次平均。亂數的位置照舊，沒有蓋著的骰子時就是原本的戰局 */
    FACES: [3, 8, 13, 18],
    blind(C) { if (!C.dice.some(d => d.st.veil && !d.used)) return C; const c = C.clone(); c.rng.s = C.rng.s; c.silent = C.silent; for (const d of c.dice) if (d.st.veil && !d.used) d.face = 11; return c; },
    /* 改的是哪顆骰子；不是改骰子的招式就是 null */
    dieOf(x) { return x.t === 'move' ? null : x.t === 'item' ? G.get('item', x.id).target === 'die' ? x.tid : null : G.get('skill', x.id).target === 'die' ? x.die : null; },
    /* 用指定的骰子出手，最好的一步是什麼 */
    *next(C, ids) {
      let m = null; for (const h of C.up()) for (let si = 0; si < h.skills.length; si++) {
        const s = h.skills[si], d = s.def, t = d.target || 'foe'; if (d.die === 0 || t === 'die' || C.why(h, s)) continue; const TL = ['foe', 'ally', 'other'].includes(t) ? C.targets(h, s) : [null];
        for (const id of ids) { const q = C.dice.find(z => z.id === id); if (!q || !C.dieOk(h, s, q)) continue; for (const y of TL) { const c = C.clone(); if (!c.act(c.get(h.uid), si, id, y && y.uid)) continue; const v = B.value(c); if (!m || v > m.v) m = { v, o: { t: 'act', h: h.uid, si, die: id, tid: y && y.uid, id: d.id } }; yield; } }
      } return m;
    },
    best(C, o) { const g = B.think(C, o); let r; do r = g.next(); while (!r.done); return r.value; },
    /* 靈感留著還能用在事件檢定，比多數的重擲值錢，所以重擲要多賺到這個分數才划算。照手上剩幾點定價：剩越少越貴，快滿了再省也沒用；首領戰不必省 */
    RE: [24, 18, 12, 6, 3],
    thrift(C, n, k) { const r = C.run, b = C.bt || {}, gap = Math.max(0, 5 - r.inspMax); let v = 0; for (let i = 0; i < n; i++) v += B.RE[G.clamp(r.insp - i - 1 + gap, 0, 4)]; return v * (k || 1) * (b.boss ? .6 : 1); },
    /* 要不要先重擲再出手。x 是正打算做的那一步；沒事可做但還有行動點時，看最小的那顆。
       這顆骰子可能擲出的點數分成六段，各想一次「擲到這裡的話最好能怎樣」，平均起來比現在好、又超過靈感的價值才擲。回傳要重擲的骰子 */
    again(C, x, o) {
      o = o || {}; if (C.phase !== 'player' || !(C.run.insp > 0) || x && (x.follow || !x.die)) return null; const d = x ? C.dice.find(q => q.id === x.die) : C.up().some(h => h.acts > 0) && C.free().filter(q => C.usable(q)).sort((a, b) => a.face + a.plus - b.face - b.plus)[0]; if (!d || !C.usable(d) || d.st.frozen || d.st.veil) return null;
      const n = C.rerollCost(d, true); if (n > C.run.insp) return null; const run = g => { let r = g.next(); while (!r.done) r = g.next(); return r.value; }, c = C.clone(); if (!c.reroll(c.dice.find(q => q.id === d.id))) return null; c.rng.s = C.rng.s;
      const t = C.clone(), F = []; t.rng.s = (t.rng.s ^ 0x2f6b) >>> 0; const td = t.dice.find(q => q.id === d.id); for (let i = 0; i < 60; i++) { t.tumble(td); t.fire('dieRoll', { die: td, re: true }); F.push(td.face); } F.sort((a, b) => a - b);
      const floor = B.value(c) + 2.2 * n, was = run(B.next(C, [d.id])), cur = Math.max(B.value(C), was ? was.v : -1e9), price = n ? B.thrift(C, n, o.re) : 0, at = q => { const y = c.clone(); y.dice.find(k => k.id === d.id).face = F[q]; const m = run(B.next(y, [d.id])); return Math.max(floor, m ? m.v + 2.2 * n : -1e9); };
      const top = at(58); if (top - cur < price) return null; let v = top * .05; for (const q of [5, 17, 28, 40, 51]) v += at(q) * .19; if (o.noise) v += (Math.random() - .5) * o.noise * .3; return v - cur > price ? d : null;
    },
    turn(C, o) { let n = 0; while (C.phase === 'player' && n++ < 40) { const x = B.best(C, o); if (o && o.re) { const d = o.whims ? o.whims(C, x) : B.again(C, x, o); if (d && C.reroll(d)) { if (o.log) o.log.push('重擲'); if (o.onRe) o.onRe(C, d); continue; } } if (!x) break; if (!B.do(C, x)) break; if (o && o.log) o.log.push(x.id); } if (C.phase === 'player') C.endTurn(); },
    battle(C, o) { let n = 0; while (C.phase !== 'over' && n++ < 40) B.turn(C, o); if (C.phase !== 'over') { C.win = false; C.phase = 'over'; } return C.win; }
  };
})(globalThis.G);
