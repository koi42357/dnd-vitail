/* 墓王的骨手：骰子先擲出來再被抓住，看得出抓著幾點，打碎就拿回來；倒下的骨兵站起來；守過夜就鬆手、躺好；守夜的卡片和台詞。
   由 tests/run.py 的 tribute 項目呼叫，每換一個螢幕大小呼叫一次 TRIBUTE(名稱, 有沒有守過夜)。 */
window.TRIBUTE = async (name, vigil) => {
  const $$ = s => [...document.querySelectorAll(s)].filter(e => e.offsetWidth), box = e => e.getBoundingClientRect(), out = [], said = [];
  const ck = (n, ok, d) => out.push(`${ok ? 'OK' : 'NG'} ${name} ${n}${ok || d == null ? '' : '：' + JSON.stringify(d)}`), has = t => said.some(s => s.includes(t));
  const eye = new MutationObserver(L => { for (const m of L) for (const n of m.addedNodes) if (n.classList && (n.classList.contains('bsay') || n.classList.contains('bark') || n.classList.contains('fl'))) said.push(n.textContent); }); eye.observe(document.body, { childList: true, subtree: true });
  const go = G.Run.startBattle; G.Run.startBattle = function (r, b, o) { if (vigil) r.flags.vigil = r.floor; return go.call(this, r, b, o); }; await T.battle({ party: 'fighter,rogue,wizard', seed: 's4', floor: 1, biome: 'crypt', lvl: 5, boss: 1 }); G.Run.startBattle = go;
  const B = G.app.bt, C = B.C, K = C.foes.find(f => f.boss), run = async f => { f(); await B.flow(C.take()); };
  for (const h of C.heroes) h.hp = h.max = 300;
  const inside = r => r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1, held = () => $$('.sts .held');

  /* 開場就站著兩名衛兵；守過夜的站著打瞌睡，頭上沒有招式 */
  const W = C.army().filter(f => f !== K), top = f => B.u.get(f.uid).top.textContent.trim(); await T.wait(200);
  ck('開場兩名衛兵站在墓王左右', W.length === 2 && W.every(f => f.def.id === 'skeleton') && W.map(f => B.b3.units.get(f.uid).a.x - B.b3.units.get(K.uid).a.x).sort((a, b) => a - b).every((d, i) => innerWidth < innerHeight || (i ? d > 0 : d < 0)), W.map(f => f.name)); /* 直式畫面照原本的隊形 */
  ck('墓王第一回合照樣出手', !!K.intent && K.intent.id !== 'legion', K.intent);
  ck(vigil ? '守過夜的衛兵打瞌睡，沒有招式' : '沒守夜的衛兵醒著，看得到招式', W.every(f => vigil ? f.st.doze && !f.intent && !top(f) && B.b3.units.get(f.uid).nod != null : !f.st.doze && f.intent && top(f)), W.map(f => [f.st, top(f)]));

  /* 第二回合：地上伸出骨手 */
  let rolled = 0; const roll = B.rollIn; B.rollIn = function () { const p = roll.call(this); rolled = Math.max(rolled, this.tray.length); return p; };
  for (const d of C.dice) d.used = true; await run(() => { C.nextRound(); }); B.rollIn = roll;
  const H = C.foes.find(f => f.def.prop), d = C.dice.find(q => H && q.stolenBy === H.uid);
  ck('被抓的骰子先擲給玩家看', rolled === C.dice.length, [rolled, C.dice.length]);
  if (vigil) { ck('守過夜：骨手自己鬆開，骰子都在骰盤上', !C.live().some(f => f.def.prop) && !d && B.tray.length === C.dice.length && !held().length, B.tray.length); ck('墓王罵自己的手', has('誰准你放手的'), said); ck('鬆手還回來的寫「還你了」', has('還你了') && !has('奪回！'), said); }
  else {
    ck('有一顆骰子被骨手抓住', !!H && !H.dead && !!d); if (!d) { eye.disconnect(); return out.join('\n'); }
    ck('骰盤上少了那一顆', !B.tray.includes(d.id)); { const D = G.Dice.has(d.id) && G.Dice.get(d.id), tp = B.unitTip(H.uid); ck('骰子握在骨手掌心，腳邊沒有第二顆', !!D && !held().length, held().length); ck('指著骨手，說得出抓著幾點、怎麼拿回來', tp.includes(`<b>${d.face}</b> 點`) && tp.includes('骰子馬上回來'), tp); } ck('骨手沒有血條', !B.u.get(H.uid).hp.offsetWidth);
    await run(() => C.damage(C.heroes[0], H, 1, 'slash', {})); ck('打碎骨手，骰子回到骰盤', B.tray.includes(d.id) && !held().length && H.dead);
  }

  /* 意圖後面標出命中會附加的狀態；燈籠跟著當場變暗，寫出少了多少 */
  const P = C.plan; C.plan = function (f) { P.call(this, f); if (f === K) f.intent = { id: 'decree', m: K.def.moves.decree, face: 15, plus: 0, tg: C.heroes.map(q => q.uid) }; }; C.plan(K); B.intents(); C.plan = P; const ad = [...B.u.get(K.uid).top.querySelectorAll('.ad')];
  ck('意圖標出恐懼和靈魂之火', ad.length === 2 && ad[1].textContent === '2' && ad.every(e => e.offsetWidth && e.querySelector('svg')), ad.map(e => e.textContent)); /* 位置等下一格畫面才排 */ await T.wait(60); ck('意圖沒有超出畫面', inside(box(B.u.get(K.uid).top)), JSON.stringify(box(B.u.get(K.uid).top)));
  const lamp = document.querySelector('.blt'), num = () => +lamp.querySelector('.num').textContent, l0 = num(); ck('戰鬥中看得到燈火', l0 === B.run.light - (C.lightLoss || 0) && inside(box(lamp)), [l0, B.run.light]);
  await run(() => C.dim(4, C.heroes[0])); ck('燈火當場變少，寫出少了多少', num() === l0 - 4 && lamp.classList.contains('dim') && lamp.textContent.includes('-4'), lamp.textContent);
  { const d = lamp.querySelector('.dln').getBoundingClientRect(), q = document.querySelector('.bn').getBoundingClientRect(); ck('少掉的數字沒有壓到首領名字', d.right <= q.left + 1, [d.right, q.left]); }
  for (const [n, e] of [['首領血條', document.querySelector('.bosshp')], ['首領名字', document.querySelector('.bn')], ['回合', B.eRound]]) { const a = box(lamp), b = box(e); ck('燈籠沒有壓到' + n, !(Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1)); }

  /* 靈魂之火：第一次著火說火是冰的，治療弄熄說暖起來了，各說一次；自己燒完不說 */
  const [h0, h1] = C.heroes, L0 = G.BARKS[h0.cls], fire = h => run(() => C.stack(h, 'soulfire', 3)), n = t => said.filter(s => s.includes(t)).length;
  await fire(h0); await run(() => C.stack(h0, 'soulfire', -9)); ck('著火的人說火是冰的，自己燒完不說暖', n(L0.cold[0]) === 1 && !n(L0.warm[0]), said); await fire(h0); await run(() => C.heal(h0, 5, h1)); ck('治療弄熄火，被治療的人說暖起來了', n(L0.warm[0]) === 1 && n(L0.cold[0]) === 1 && !h0.st.soulfire, said);
  said.length = 0; C.heroes[0].hp = 50; await run(() => { C.stack(C.heroes[0], 'soulfire', 3); C.heal(C.heroes[0], 5, C.heroes[0]); }); ck('治療熄掉靈魂之火，寫出「火熄了」', has('火熄了') && !C.heroes[0].st.soulfire, said);

  /* 剩一半血：倒下的骨兵站起來；守過夜就不加入 */
  if (vigil) { /* 一名打倒，一名留著打瞌睡 */ await run(() => C.kill(W[0], C.heroes[0])); } else await run(() => { for (const f of C.live()) if (f !== K) { f.mem.re = 1; C.kill(f, C.heroes[0]); } });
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
