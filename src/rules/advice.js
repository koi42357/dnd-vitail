/* 守窗人的理由：把機器人選好的步驟，說成玩家看得懂的一句話。
   數字一律取自 C.preview 與 C.foresee，也就是玩家在畫面上看到的同一份結果；說不準的（要擲骰才知道）就不寫數字。
   改骰子的招式帶著 follow（改完要接的那一步）。畫面不在這裡處理 */
(function (G) {
  'use strict';
  const B = G.Bot, skill = (C, o) => C.get(o.h).skills[o.si], die = (C, id) => C.dice.find(d => d.id === id);
  const look = (C, o) => { const t = o.tid && C.get(o.tid); return t && t.side === 'foe' && !t.dead ? C.preview(C.get(o.h), o.si, die(C, o.die), t) : null; };
  /* 照現在的預告：敵人打得中幾下、這回合總共會失去多少生命、誰會倒下 */
  const threat = C => { const sum = {}, r = { hits: 0, loss: 0, down: [] }; if (C.phase === 'over') return r; for (const x of C.foresee() || []) { if (x.hit) r.hits++; sum[x.id] = (sum[x.id] || 0) + x.n; } for (const h of C.up()) { const n = Math.max(0, (sum[h.uid] || 0) - h.block); r.loss += Math.min(n, h.hp); if (n >= h.hp) r.down.push(h.uid); } return r; };
  /* 做完這一步的戰局。擲兩次：兩次一樣的才能當成確定的事說出來 */
  const after = (C, o, r) => { const c = C.clone(), d = o.die && !B.dieOf(o) && die(c, o.die); c.rng.s = (c.rng.s + r * 7919) >>> 0; if (d && d.st.veil) d.face = r ? 21 - (r - 1) % 20 - 1 : 1; /* 蓋著的骰子：先試 1 點和 20 點，再把其他的輪一遍 */ return B.do(c, o) ? c : null; };
  const both = (L, fn) => L.every(Boolean) && L.every(fn);

  G.Advice = {
    /* 分段想：每算滿 ms 毫秒就讓畫面喘口氣。戰局變了或 stop() 為真就放棄，回傳 undefined；想不到要做什麼是 null */
    async think(C, o) {
      o = o || {}; const g = B.think(C, { reps: o.reps || 1 }), ms = o.ms == null ? 40 : o.ms, now = () => [C.rng.s, C.acted, C.round, C.flags.items].join(), mark = now(); let r;
      do { const t = performance.now(); do r = g.next(); while (!r.done && performance.now() - t < ms); if (!r.done) { await new Promise(z => setTimeout(z)); if ((o.stop && o.stop()) || mark !== now()) return undefined; } } while (!r.done);
      return r.value && Object.assign({}, r.value, { why: this.reason(C, r.value) });
    },
    reason(C, x) {
      C = B.blind(C);
      const L = [after(C, x, 0), after(C, x, 1)], now = threat(C), id = B.dieOf(x); if (!L.every(Boolean)) return ''; if (id && x.follow) return this.dice(C, x, id, L);
      const N = L.map(threat), t = x.t === 'act' && x.tid && C.get(x.tid), r = t && look(C, x), gone = (c, u) => c.phase === 'over' || c.get(u).dead;
      /* 「能打倒」要多擲幾次都倒，預覽寫的最低傷害也要夠 */
      if (t && t.side === 'foe' && both(L, c => gone(c, t.uid))) { let n = 2; for (; n < 48; n++) { const c = after(C, x, n); if (!c || !gone(c, t.uid)) break; } if (n >= 48 && !(r && r.min < t.hp + t.block)) return `這一擊能打倒${t.name}`; }
      const saved = now.down.find(u => L.every((c, i) => !c.get(u).down && !N[i].down.includes(u))); if (saved) return `不然${C.get(saved).name}撐不過這回合`;
      if (t && t.st.charge && both(L, c => !c.get(t.uid).st.charge)) return `打斷${t.name}的蓄力`;
      /* 色之律法：手上有會犯規的骰子，選的這顆沒有 */
      const law = G.LAWS && G.LAWS[C.flags.law], d = x.die && die(C, x.die), safe = law && d && !d.st.veil && !law.bad(d.face) && C.free().some(q => q !== d && !q.st.veil && law.bad(q.face)) ? `，也不觸犯${law.name}` : '';
      if (r && r.veil && r.need > 1 && r.odds >= .5) return `這顆蓋著，但 ${r.need} 點以${r.under ? '下' : '上'}就打得中`;
      if (r && r.max != null) { if (r.crit) return '這顆骰子會重擊' + safe; if (r.hit && safe) return '這顆骰子打得中' + safe; if (r.hit && d && G.dieHeat(d) && r.total - G.dieHeat(d) < r.def) return `骰子${G.DIE_ST[d.st.molten ? 'molten' : 'hot'][0]}，多 ${G.dieHeat(d)} 點剛好打得中`; if (r.hit) return (t.def.weak || []).includes(skill(C, x).def.type) ? '打在弱點上' : '這顆骰子打得中'; }
      if (x.follow && L[0].dice.length > C.dice.length) return `多一顆骰子，給${C.get(x.follow.h).name}的${skill(C, x.follow).def.name}用`;
      const hurt = c => C.live().filter(f => c.phase === 'over' || c.get(f.uid).dead || c.get(f.uid).hp < f.hp).length; if (both(L, c => hurt(c) > 1)) return `一次打中 ${Math.min(...L.map(hurt))} 個敵人`;
      if (N.every(n => n.hits < now.hits)) return '敵人會少打中一下';
      const less = Math.min(...N.map(n => now.loss - n.loss)); if (less >= 1) return `這回合少受 ${less} 點傷害`;
      const heal = C.up().filter(h => L.every(c => !c.get(h.uid).down && c.get(h.uid).hp > h.hp)).sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; return !heal ? '' : heal.hp < heal.max * .5 ? `${heal.name}只剩 ${heal.hp} 點生命` : `替${heal.name}補回生命`;
    },
    /* 改骰子的招式本身沒有效果，理由是「改完要拿去做什麼」 */
    dice(C, x, id, L) {
      const n = x.follow, u = C.get(n.h), D = L.map(c => die(c, id)), a = look(C, n), b = L.map(c => look(c, n)); if (!D.every(Boolean)) return '';
      const same = D[0].face === D[1].face && D[0].plus === D[1].plus, d = D[0], to = same ? `變成 ${d.face}${d.plus > 0 ? '＋' + d.plus : ''} 點` : '加點', who = `${u.name}的${skill(C, n).def.name}`;
      if (both(b, r => r.crit) && !(a && a.crit)) return `${to}，${who}就會重擊`;
      if (both(b, r => r.hit) && !(a && a.hit)) return `${to}，${who}就打得中`;
      return `${to}，給${who}用`;
    }
  };
})(globalThis.G);
