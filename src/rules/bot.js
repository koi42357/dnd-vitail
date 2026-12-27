/* 會「試算」的機器人：把每個可能的行動在複製的戰局裡真的做一次，再比較局面分數。
   用途：1. 大量模擬以調整平衡  2. 遊戲內的「守窗人的建議」 3. 自動檢查新增內容會不會出錯 */
(function (G) {
  'use strict';
  const FOE = { burn: n => n * .9, poison: n => Math.min(n * (n + 1) / 2, n * 3) * .55, bleed: n => n * .8, exposed: n => n * 1.5, weak: () => 1, stun: () => 3.5, fear: () => .6, chill: n => n * .7, charm: () => 7, silence: () => .5, hex: n => n * 2.2, marked: () => 3, sunder: n => n * 1.5, might: n => -n * 1.4, thorns: n => -n * .8, reflect: () => -2, evade: n => -n * 5, fortify: () => -4 };
  const HERO = { regen: n => n * (n + 1) * .4, might: n => n * 2.6, haste: n => n * 5, hidden: () => 3, thorns: n => n * 1.1, evade: n => n * 4, riposte: () => 2.5, frenzy: n => n * 4.5, hymn: (n, h) => n * .55 * h.acts, spirits: (n, h, C) => n * 2.5 * C.live().length, bless: (n, h) => 1.2 * h.acts + (n - 1) * 3, ward: n => (n - 1) * 3, aura: n => (n - 1) * 2, taunt: () => .2, poison: n => -Math.min(n * (n + 1) / 2, n * 3), burn: n => -n * 1.7, bleed: n => -n * 1.3, numb: () => -6, silence: () => -4, stun: () => -12, jinx: n => -n * 2, engulf: () => -13, exposed: n => -n, weak: n => -n * 1.5, fear: n => -n * 2, chill: n => -n, marked: () => -3, doom: () => -6 };
  const B = G.Bot = {
    value(C) {
      if (C.phase === 'over') { let v = C.win ? 1000 : -1000; for (const h of C.heroes) v += h.down ? -45 : h.hp; return v; }
      let v = 0; const hp = {}, inc = {}; const k = .5 + .06 * C.tier;
      for (const h of C.heroes) { if (h.down) { v -= 50; continue; } hp[h.uid] = h.hp; inc[h.uid] = 0; v += h.hp + h.res * .9 + Math.min(4, h.acts) * .15; for (const s in h.st) if (HERO[s]) v += HERO[s](h.st[s], h, C); }
      /* 打進下一階段是進展：沒有這一項，只看眼前盤面的試算會因為「怕觸發第二階段」而停手 */
      for (const f of C.foes) if (f.boss) v += (f.dead ? 3 : f.phase || 0) * 70;
      for (const f of C.live()) {
        v -= f.hp * k + 5 + 3 * C.tier; for (const s in f.st) if (FOE[s]) v += FOE[s](f.st[s], f); v -= Math.min(f.block, 20) * .12; const I = C.intentInfo(f); if (!I || I.stunned) continue; if (f.st.charm) continue; const m = f.intent.m; if (m.d) for (const t of I.tg) { if (t.dmg) inc[t.id] = (inc[t.id] || 0) + t.dmg * t.hits; if (t.hit && (m.on || m.use)) v -= 2 + C.tier; } else if (m.vs) { for (const t of I.tg) if (t.hit) v -= 3 + C.tier; } else v -= 1.5;
      }
      for (const h of C.up()) { const d = Math.max(0, (inc[h.uid] || 0) - h.block); v -= Math.min(d, h.hp); if (d >= h.hp) v -= 42; else if (d > h.hp * .7) v -= 6; v += Math.min(h.block, 6) * .08; }
      v += (C.gold || 0) * .1; for (const d of C.dice) if (d.held) v += (d.face + d.plus - 10) * .5; for (const d of C.free()) if (d.temp) v += 1.5; v += C.run.insp * 2.2; return v;
    },
    /* 每個技能只試最低、中間、最高與剛好命中的骰子，避免組合爆炸 */
    dice(C, h, s) { const L = C.dice.filter(d => C.dieOk(h, s, d)).sort((a, b) => a.face + a.plus - b.face - b.plus); if (L.length <= 4) return L; return [L[0], L[Math.floor(L.length / 3)], L[Math.floor(L.length * 2 / 3)], L[L.length - 1]]; },
    options(C) {
      const O = []; for (const h of C.up()) h.skills.forEach((s, si) => { if (C.why(h, s)) return; const d = s.def, t = d.target || 'foe'; const DL = d.die === 0 && t !== 'die' ? [null] : B.dice(C, h, s); const TL = ['foe', 'ally', 'other'].includes(t) ? C.targets(h, s) : [null]; for (const x of DL) for (const y of TL) O.push({ t: 'act', h: h.uid, si, die: x && x.id, tid: y && y.uid, id: d.id }); });
      C.run.items.forEach((id, i) => { if (C.run.items.indexOf(id) !== i || C.itemWhy(id)) return; const d = G.get('item', id); const TL = ['foe', 'ally', 'down', 'die'].includes(d.target) ? C.itemTargets(id) : [null]; for (const y of TL.slice(0, 5)) O.push({ t: 'item', i, tid: y && (y.uid || y.id), id }); }); return O;
    },
    do(C, o) { return o.t === 'act' ? C.act(C.get(o.h), o.si, o.die, o.tid) : C.useItem(o.i, o.tid); },
    best(C, o) {
      o = o || {}; const opts = B.options(C); if (!opts.length) return null; const base = B.value(C); let best = null, bv = base + (o.min == null ? .4 : o.min); const reps = o.reps || 1;
      for (const x of opts) { let v = 0; for (let r = 0; r < reps; r++) { const c = C.clone(); c.rng.s = (c.rng.s + r * 7919) >>> 0; if (!B.do(c, x)) { v = -1e9; break; } v += B.value(c); } v /= reps; if (x.t === 'item') v -= C.bt && (C.bt.boss || C.bt.elite) ? 3 : 9; if (o.noise) v += (Math.random() - .5) * o.noise; x.v = v - base; if (v > bv) { bv = v; best = x; } } return best;
    },
    turn(C, o) { let n = 0; while (C.phase === 'player' && n++ < 40) { const x = B.best(C, o); if (!x) break; if (!B.do(C, x)) break; if (o && o.log) o.log.push(x.id); } if (C.phase === 'player') C.endTurn(); },
    battle(C, o) { let n = 0; while (C.phase !== 'over' && n++ < 40) B.turn(C, o); if (C.phase !== 'over') { C.win = false; C.phase = 'over'; } return C.win; }
  };
})(globalThis.G);
