/* 墓王納貢：骰子先擲出來再被搶走，看得出在哪個骨兵手上、墓王的點數是搶來的，打倒骨兵就都還原；守夜的卡片和台詞。
   由 tests/run.py 的 tribute 項目呼叫，每換一個螢幕大小呼叫一次 TRIBUTE(名稱, 有沒有守過夜)。 */
window.TRIBUTE = async (name, vigil) => {
  const $$ = s => [...document.querySelectorAll(s)].filter(e => e.offsetWidth), box = e => e.getBoundingClientRect(), out = [], said = [];
  const ck = (n, ok, d) => out.push(`${ok ? 'OK' : 'NG'} ${name} ${n}${ok || d == null ? '' : '：' + JSON.stringify(d)}`), has = t => said.some(s => s.includes(t));
  const eye = new MutationObserver(L => { for (const m of L) for (const n of m.addedNodes) if (n.classList && (n.classList.contains('bsay') || n.classList.contains('fl'))) said.push(n.textContent); }); eye.observe(document.body, { childList: true, subtree: true });
  await T.battle({ party: 'fighter,rogue,wizard', seed: 's4', floor: 1, biome: 'crypt', lvl: 5, boss: 1 });
  const B = G.app.bt, C = B.C, K = C.foes.find(f => f.boss), run = async f => { f(); await B.flow(C.take()); };
  if (vigil) B.run.flags.vigil = B.run.floor;
  for (const h of C.heroes) h.hp = h.max = 300;
  await run(() => C.damage(C.heroes[0], K, K.hp - K.max * .5 + 3, 'slash', {}));
  ck(vigil ? '守過夜，墓王會說另一句' : '沒守夜，墓王說原本那句', has(vigil ? '我還沒說可以睡' : '誰准你們躺下'), said);

  /* 新回合：墓王自己只有 5 點，一定會用搶來的 */
  let rolled = 0; const roll = B.rollIn, plan = C.plan;
  B.rollIn = function () { const p = roll.call(this); rolled = Math.max(rolled, this.tray.length); return p; };
  C.plan = function (f) { plan.call(this, f); if (f === K) f.intent = { id: 'cleave', m: K.def.moves.cleave, face: 5, plus: 0, tg: [C.heroes[0].uid] }; };
  for (const d of C.dice) d.used = true;
  await run(() => { C.nextRound(); }); C.plan = plan; B.rollIn = roll;
  const by = C.get(K.mem.tax), d = C.dice.find(q => q.stolenBy === K.mem.tax), chip = $$('.sts .held'), top = B.u.get(K.uid).top;
  ck('有一顆骰子被搶走', !!by && !!d); if (!by || !d) { eye.disconnect(); return out.join('\n'); }
  ck('被搶的骰子先擲給玩家看', rolled === C.dice.length, [rolled, C.dice.length]);
  ck('骰盤上少了那一顆', !B.tray.includes(d.id));
  ck('骰子掛在搶的那個骨兵身上', chip.length === 1 && B.u.get(by.uid).plate.contains(chip[0]) && chip[0].textContent === String(d.face), chip.map(e => e.textContent));
  const own = top.querySelector('.own'), got = top.querySelector('.txd .held');
  ck('墓王頭上劃掉自己的點數、換成搶來的', own && got && own.textContent === '5' && got.textContent === String(C.foeRoll(K)), top.textContent);
  ck('第一次搶會說話', has('都該獻給王'), said);
  const inside = r => r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1;
  ck('骰子和墓王的預告都在畫面裡', chip[0] && inside(box(chip[0])) && inside(box(top)));
  ck('說明寫了打倒誰會變回幾點', /變回 5/.test(B.intentTip(K.uid)));

  await run(() => C.damage(C.heroes[0], by, 9999, vigil ? 'slash' : 'blunt', {}));
  ck('打倒骨兵，骰子回到骰盤', B.tray.includes(d.id) && !$$('.sts .held').length);
  ck('墓王變回自己的點數', !top.querySelector('.own') && top.querySelector('.d20') && top.querySelector('.d20').textContent === '5', top.textContent);
  ck(vigil ? '守過夜的骨兵寫「躺好了」' : '沒守夜不會寫「躺好了」', has('躺好了') === !!vigil, said);

  /* 結束回合以後才搶回來：留到下一回合，點數不變、不重擲，下面寫「奪回」 */
  const thief = C.live().find(f => f !== K) || C.summon('skeleton'); for (const q of C.dice) q.used = true; C.plan = function (f) { plan.call(this, f); if (f === K) f.intent = { id: 'cleave', m: K.def.moves.cleave, face: 5, plus: 0, tg: [C.heroes[0].uid] }; };
  await run(() => { C.nextRound(); }); const t2 = C.get(K.mem.tax), d2 = C.dice.find(q => q.stolenBy === K.mem.tax); said.length = 0;
  if (thief && t2 && d2) {
    const spun = []; await run(() => { C.late = 1; C.ev('enemyTurn', {}); C.damage(C.heroes[0], t2, 9999, 'blunt', {}); }); ck('敵人回合裡搶回來也會寫「奪回！」', has('奪回！'), said);
    for (const h of C.heroes) h.hp = h.max; const D = G.Dice.get; B.rollIn = async function () { const r0 = Object.getPrototypeOf(D('zz')).roll; Object.getPrototypeOf(D('zz')).roll = function (f, o) { spun.push(this.id); return r0.call(this, f, o); }; try { return await roll.call(this); } finally { Object.getPrototypeOf(D('zz')).roll = r0; G.Dice.drop('zz'); } };
    await run(() => { C.nextRound(); }); B.rollIn = roll; const k = C.dice.find(q => C.fresh(q)), s = k && document.querySelector(`.slot[data-id="${k.id}"]`);
    ck('留到下一回合，點數一樣', k && k.face === d2.face, [k && k.face, d2.face]); ck('那顆不重擲，其他的照擲', k && !spun.includes(k.id) && spun.length >= 3, spun.length); ck('骰子下面寫「奪回」', s && s.textContent.includes('奪回'), s && s.textContent); ck('說明寫了不會再被搶', k && /不會再被搶/.test(B.dieTip(k.id)));
  } else ck('第二次也有骰子被搶', false);
  C.plan = plan; eye.disconnect(); return out.concat(G.app.errs.splice(0).map(e => 'NG ' + e)).join('\n');
};
/* 守夜的卡片：一眼看得出骨兵會躺好 */
window.VIGIL = async () => {
  await T.delve({ party: 'fighter,rogue,wizard', seed: 's4', floor: 1, biome: 'crypt', at: 'camp' }); G.app.dv.act(0); await T.until(T.see('.evp .wn'));
  const w = [...document.querySelectorAll('.evp .op')].find(e => /守夜/.test(e.getAttribute('aria-label') || e.textContent)), t = w ? w.textContent : '', n = w ? w.querySelectorAll('.ok .hn').length : 0;
  return `${/躺好/.test(t) && /30/.test(t) && n === 3 ? 'OK' : 'NG'} 守夜的卡片寫出燈火、骨兵躺好和道具 ${t} ${n}`;
};
