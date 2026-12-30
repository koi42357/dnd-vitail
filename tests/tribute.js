/* 墓王的骨手：骰子先擲出來再被抓住，看得出抓著幾點，打碎就拿回來；倒下的骨兵站起來；守過夜就鬆手、躺好；守夜的卡片和台詞。
   由 tests/run.py 的 tribute 項目呼叫，每換一個螢幕大小呼叫一次 TRIBUTE(名稱, 有沒有守過夜)。 */
window.TRIBUTE = async (name, vigil) => {
  const $$ = s => [...document.querySelectorAll(s)].filter(e => e.offsetWidth), box = e => e.getBoundingClientRect(), out = [], said = [];
  const ck = (n, ok, d) => out.push(`${ok ? 'OK' : 'NG'} ${name} ${n}${ok || d == null ? '' : '：' + JSON.stringify(d)}`), has = t => said.some(s => s.includes(t));
  const eye = new MutationObserver(L => { for (const m of L) for (const n of m.addedNodes) if (n.classList && (n.classList.contains('bsay') || n.classList.contains('bark') || n.classList.contains('fl'))) said.push(n.textContent); }); eye.observe(document.body, { childList: true, subtree: true });
  await T.battle({ party: 'fighter,rogue,wizard', seed: 's4', floor: 1, biome: 'crypt', lvl: 5, boss: 1 });
  const B = G.app.bt, C = B.C, K = C.foes.find(f => f.boss), run = async f => { f(); await B.flow(C.take()); };
  if (vigil) B.run.flags.vigil = B.run.floor;
  for (const h of C.heroes) h.hp = h.max = 300;
  const inside = r => r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1, held = () => $$('.sts .held');

  /* 第二回合：地上伸出骨手 */
  let rolled = 0; const roll = B.rollIn; B.rollIn = function () { const p = roll.call(this); rolled = Math.max(rolled, this.tray.length); return p; };
  for (const d of C.dice) d.used = true; await run(() => { C.nextRound(); }); B.rollIn = roll;
  const H = C.foes.find(f => f.def.prop), d = C.dice.find(q => H && q.stolenBy === H.uid);
  ck('被抓的骰子先擲給玩家看', rolled === C.dice.length, [rolled, C.dice.length]);
  if (vigil) { ck('守過夜：骨手自己鬆開，骰子都在骰盤上', !C.live().some(f => f.def.prop) && !d && B.tray.length === C.dice.length && !held().length, B.tray.length); ck('墓王罵自己的手', has('誰准你放手的'), said); }
  else {
    ck('有一顆骰子被骨手抓住', !!H && !H.dead && !!d); if (!d) { eye.disconnect(); return out.join('\n'); }
    const chip = held(); ck('骰盤上少了那一顆', !B.tray.includes(d.id)); ck('看得到骨手抓著幾點', chip.length === 1 && B.u.get(H.uid).plate.contains(chip[0]) && chip[0].textContent === String(d.face) && inside(box(chip[0])), chip.map(e => e.textContent));
    await run(() => C.damage(C.heroes[0], H, 1, 'slash', {})); ck('打碎骨手，骰子回到骰盤', B.tray.includes(d.id) && !held().length && H.dead);
  }

  /* 靈魂之火：第一次著火說火是冰的，治療弄熄說暖起來了，各說一次；自己燒完不說 */
  const [h0, h1] = C.heroes, L0 = G.BARKS[h0.cls], fire = h => run(() => C.stack(h, 'soulfire', 3)), n = t => said.filter(s => s.includes(t)).length;
  await fire(h0); await run(() => C.stack(h0, 'soulfire', -9)); ck('著火的人說火是冰的，自己燒完不說暖', n(L0.cold[0]) === 1 && !n(L0.warm[0]), said); await fire(h0); await run(() => C.heal(h0, 5, h1)); ck('治療弄熄火，被治療的人說暖起來了', n(L0.warm[0]) === 1 && n(L0.cold[0]) === 1 && !h0.st.soulfire, said);

  /* 剩一半血：倒下的骨兵站起來；守過夜就不加入 */
  await run(() => { C.summon('skeleton'); C.summon('skeleton'); }); await run(() => { for (const f of C.live()) if (f !== K) { f.mem.re = 1; C.kill(f, C.heroes[0]); } });
  ck(vigil ? '守過夜的骨兵寫「躺好了」' : '沒守夜不會寫「躺好了」', has('躺好了') === !!vigil, said);
  await run(() => C.damage(C.heroes[0], K, K.hp - K.max * .5 + 3, 'slash', {}));
  ck(vigil ? '守過夜，墓王會說另一句' : '沒守夜，墓王說原本那句', has(vigil ? '我還沒說可以睡' : '誰准你們躺下'), said);
  ck(vigil ? '守過夜，沒有骨兵加入' : '倒下的兩名骨兵站起來', C.army().length === (vigil ? 1 : 3), C.army().length);

  /* 結束回合以後才打碎：留到下一回合，點數不變、不重擲，下面寫「奪回」 */
  if (!vigil) {
    for (const q of C.dice) q.used = true; await run(() => { C.nextRound(); }); const t2 = C.live().find(f => f.def.prop), d2 = t2 && C.dice.find(q => q.stolenBy === t2.uid); said.length = 0;
    if (d2) {
      const spun = []; await run(() => { C.late = 1; C.ev('enemyTurn', {}); C.damage(C.heroes[0], t2, 1, 'blunt', {}); }); ck('敵人回合裡拿回來也會寫「奪回！」', has('奪回！'), said);
      for (const h of C.heroes) h.hp = h.max; const D = G.Dice.get; B.rollIn = async function () { const r0 = Object.getPrototypeOf(D('zz')).roll; Object.getPrototypeOf(D('zz')).roll = function (f, o) { spun.push(this.id); return r0.call(this, f, o); }; try { return await roll.call(this); } finally { Object.getPrototypeOf(D('zz')).roll = r0; G.Dice.drop('zz'); } };
      await run(() => { C.nextRound(); }); B.rollIn = roll; const k = C.dice.find(q => C.fresh(q)), s = k && document.querySelector(`.slot[data-id="${k.id}"]`);
      ck('留到下一回合，點數一樣', k && k.face === d2.face, [k && k.face, d2.face]); ck('那顆不重擲，其他的照擲', k && !spun.includes(k.id) && spun.length >= 3, spun.length); ck('骰子下面寫「奪回」', s && s.textContent.includes('奪回'), s && s.textContent); ck('說明寫了不會再被搶', k && /不會再被搶/.test(B.dieTip(k.id)));
    } else ck('第二隻手也抓到骰子', false);
  }
  eye.disconnect(); return out.concat(G.app.errs.splice(0).map(e => 'NG ' + e)).join('\n');
};
/* 守夜的卡片：一眼看得出骨兵會躺好 */
window.VIGIL = async () => {
  await T.delve({ party: 'fighter,rogue,wizard', seed: 's4', floor: 1, biome: 'crypt', at: 'camp' }); G.app.dv.act(0); await T.until(T.see('.evp .wn'));
  const w = [...document.querySelectorAll('.evp .op')].find(e => /守夜/.test(e.getAttribute('aria-label') || e.textContent)), t = w ? w.textContent : '', n = w ? w.querySelectorAll('.ok .hn').length : 0;
  return `${/躺好/.test(t) && /30/.test(t) && n === 3 ? 'OK' : 'NG'} 守夜的卡片寫出燈火、骨兵躺好和道具 ${t} ${n}`;
};
