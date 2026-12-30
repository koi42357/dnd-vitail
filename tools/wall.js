/* 全部畫面的牆：每一格怎麼走到那個畫面。給 tools/wall.py 用，新增一個畫面就多加一行 [分類, 名字, 做法] */
window.WALL = (() => {
  const A = () => G.app, M = () => G.Meta.d, $ = s => document.querySelector(s), W = ms => T.wait(ms), P = 'fighter,wizard,cleric', L = [], add = (g, n, f) => L.push([g, n, async () => { if ($('.coach')) await go('hub'); /* 教學還開著就先離開，才不會留到下一張 */ M().tips = { battle: 1, delve: 1 }; await f(); }]);
  const shut = async () => { for (const m of G.ui.modals.slice()) m.close(null); await W(260); }, go = async (n, o) => { await A().go(n, o || {}, { cut: 1 }); await W(900); };
  /* ---- 大廳 ---- */
  add('大廳', '標題', async () => { M().runs = 3; await go('title'); await W(1800); });
  add('大廳', '更新日誌', async () => { G.news(); await W(600); });
  const save = () => { const r = T.run({ party: 'fighter,rogue,wizard', seed: 's5' }); G.Dungeon.enterFloor(r, 'crypt'); A().save(r); };
  add('大廳', '聖堂：第一次來', async () => { G.Meta.dropRun(); M().shards = 0; M().runs = 0; await go('hub'); await W(900); });
  add('大廳', '聖堂：有存檔', async () => { M().shards = 640; M().asc = 4; M().runs = 12; save(); await go('hub'); await W(900); G.Meta.dropRun(); });
  add('大廳', '選隊伍', async () => { await go('select'); await W(900); });
  add('大廳', '玫瑰花窗', async () => { M().shards = 640; M().nodes = G.Meta.nodes().slice(0, 9).map(n => n.id); await go('rose'); await W(600); });
  const seen = () => { const C = M().codex, all = (k, L) => { for (const x of L) C[k][x.id] = k === 'monster' ? { n: 6, k: 4 } : 1; }; all('monster', G.all('monster')); all('relic', G.all('relic')); all('die', G.all('die')); all('event', G.all('event')); all('item', G.all('item')); M().letters = 9; M().runs = 24; M().wins = 6; };
  const book = async () => { if (A().name !== 'codex') { seen(); await go('codex'); } };
  for (const [i, n] of ['怪物', '聖物', '骰子', '英雄', '誓言', '筆記', '紀錄'].entries()) add('圖鑑與說明', '圖鑑・' + n, async () => { await book(); [...document.querySelectorAll('.ctabs button')].find(b => b.textContent.includes(n)).click(); await W(700); });
  add('圖鑑與說明', '圖鑑・一隻怪物', async () => { await book(); $('.ctabs button').click(); await W(400); const b = [...document.querySelectorAll('.cbody button')].find(e => /凝膠方塊/.test(e.textContent)); if (!b) throw Error('找不到怪物的格子'); b.click(); await W(500); });
  for (const [k, n] of [['goal', '目標'], ['battle', '戰鬥'], ['dmg', '傷害'], ['delve', '探索'], ['check', '檢定'], ['grow', '成長'], ['st', '狀態'], ['key', '快捷鍵']]) add('圖鑑與說明', '說明・' + n, async () => { await shut(); if (A().name !== 'hub') await go('hub'); G.help(k); await W(600); });
  add('圖鑑與說明', '設定', async () => { await shut(); G.settings({}); await W(600); });
  /* ---- 迷宮 ---- */
  for (const [i, b] of ['crypt', 'fungal', 'foundry', 'frost', 'cathedral', 'garden'].entries()) add('迷宮', { crypt: '沉眠地窖', fungal: '螢光溶洞', foundry: '熔晶窯爐', frost: '霜寂修道院', cathedral: '無光聖堂', garden: '血薔薇園' }[b], async () => { await T.delve({ party: P, seed: 'w' + i, floor: (i >> 1) + 1, biome: b, lvl: 2 + i }); await W(900); });
  add('迷宮', '第一次走迷宮', async () => { M().tips = { battle: 1 }; await T.delve({ party: P, seed: 'co1', floor: 1, biome: 'crypt' }); await T.until(T.see('.coach')); await W(700); });
  add('迷宮', '燈火快熄了', async () => { await T.delve({ party: P, seed: 'w1', floor: 1, biome: 'crypt', set: r => { r.light = 6; } }); await W(900); });
  add('迷宮', '大地圖', async () => { await T.delve({ party: P, seed: 'w1', floor: 1, biome: 'crypt' }); const m = T.r.map, N = G.Dungeon; for (let x = 0; x < 40; x++) for (let y = 0; y < 40; y++) { const c = N.at(m, x, y); if (c) c.v = c.s = 1; } m.ents.forEach(e => { e.known = 1; }); dispatchEvent(new KeyboardEvent('keydown', { key: 'm', bubbles: true })); await W(700); });
  const walk = async () => { await shut(); if (A().name !== 'delve') await T.delve({ party: P, seed: 'w1', floor: 1, biome: 'crypt' }); };
  add('迷宮', '隊伍', async () => { await walk(); G.ui.partyModal(T.r, 0); await W(600); });
  add('迷宮', '迷宮裡的設定', async () => { await walk(); G.settings({ run: T.r }); await W(600); });
  add('迷宮', '首領之門', async () => { await T.jump({ at: '1-gate', seed: '7', party: P, set: r => { r.floorDone = true; } }); await W(900); });
  add('迷宮', '選下一層', async () => { await T.jump({ at: '2-route', seed: '7', party: P }); await W(1200); });
  /* ---- 事件 ---- */
  let ent; const ready = async () => { if (A().name !== 'delve' || !ent) { await T.jump({ at: '1-event', seed: '7', party: P }); await W(400); ent = A().dv.run.map.ents.find(x => x.k === 'event'); } const r = A().dv.run; Object.assign(r, { gold: 180, keys: 1, insp: 3, light: 80, items: ['bomb', 'holywater', 'oil', 'potion'] }); return r; };
  const EV = (n, o, act) => add('事件', n, async () => {
    const p0 = $('.evp:not(.out)'), k0 = G.scene.kit || ent && ent.__k; await shut(); if (p0) { await T.jump({ at: '1-event', seed: '7', party: P }); ent = A().dv.run.map.ents.find(x => x.k === 'event'); } const run = await ready(), at = { id: ent.id, x: ent.x, y: ent.y }; for (const k in ent) delete ent[k]; Object.assign(ent, at, typeof o === 'function' ? o() : o); const sc = G.Explore.scene(run, ent); A().dv.dg.refresh(ent); G.scene.open(A().dv, ent); await T.until(T.see('.evp:not(.out) .op')); await W(900); if (act) await act($('.evp:not(.out)'), run, sc);
  });
  for (const id of ['s_mirror', 'window_vision', 'fallen_window']) EV(G.get('event', id).name, () => ({ k: 'event', ev: id }));
  const told = ok => async (p, run, sc) => { const o = G.Event.ops(run, sc).map(x => x.o).find(o => o.check), E = G.Explore.play(run, ent, o, 0, ok ? { ok: 1, crit: 1, die: 20 } : { ok: 0, die: 5 }, new G.RNG('w')); G.scene.tell(p, sc, E, { roll: ok ? { ok: 1, crit: 1, die: 20 } : { ok: 0, die: 5 }, next: '繼續', cls: 'gold' }); await W(900); };
  EV('檢定大成功', () => ({ k: 'event', ev: 'window_vision' }), told(1)); EV('檢定失敗', () => ({ k: 'event', ev: 'window_vision' }), told(0));
  EV('寶箱', { k: 'chest', kind: 'plain', st: 'lock' }); EV('金寶箱', { k: 'chest', kind: 'gold', st: 'lock' }); EV('詛咒寶箱', { k: 'chest', kind: 'cursed', st: '' }); EV('陷阱', () => ({ k: 'trap', kind: G.all('trap')[0].id, seen: 1 }));
  EV('機關聖印', () => ({ k: 'seal', guard: 'puzzle', ev: G.all('event').find(e => e.special === 'seal').id }));
  EV('菁英擋路', () => { const g = G.all('group').find(g => g.elite); return { k: 'elite', g: g.id, fig: g.m[0] }; });
  add('事件', '商店', async () => { await T.delve({ party: P, seed: 's4', floor: 1, biome: 'crypt', at: 'shop', set: r => { r.gold = 160; } }); A().dv.act(0); await T.until(T.see('.evp.shop')); await W(1000); });
  add('事件', '營火', async () => { await T.delve({ party: P, seed: 's4', floor: 1, biome: 'crypt', at: 'camp' }); A().dv.act(0); await T.until(T.see('.evp')); await W(1000); });
  add('事件', '聖燭', async () => { await T.delve({ party: P, seed: 's4', floor: 1, biome: 'crypt', at: 'candle' }); await W(900); });
  /* ---- 戰鬥 ---- */
  const fight = o => { G.ui.ledOpen = 0; return T.battle(Object.assign({ party: P, seed: 'gn7', lvl: 5, floor: 1, biome: 'crypt' }, o)).then(() => W(700)).then(() => A().bt); };
  const pick = async (S, h, s, k, tga) => { S.sel.h = S.C.heroes[h].uid; S.sel.s = s; const D = S.C.dice.filter(d => S.C.dieOk(S.C.heroes[h], S.C.heroes[h].skills[s], d)).sort((a, b) => b.face - a.face); S.sel.d = D[k || 0] && D[k || 0].id; if (tga) S.tga = S.C.heroes[tga - 1].uid; S.refresh(); await W(500); S.place(true); }, hurt = (S, i, p) => { const h = S.C.heroes[i]; h.hp = Math.round(h.max * p); S.b3.units.get(h.uid).v.hp = h.hp; S.bar(h.uid); };
  add('戰鬥', '第一次戰鬥', async () => { M().tips = { delve: 1 }; await fight(); await T.until(T.see('.coach')); await W(700); });
  add('戰鬥', '第一次戰鬥：選了招式', async () => { M().tips = { delve: 1 }; const S = await fight(); await T.until(T.see('.coach')); document.querySelector('.skb').click(); await W(900); });
  add('戰鬥', '輪到你', () => fight());
  add('戰鬥', '選了攻擊', async () => pick(await fight(), 0, 0));
  add('戰鬥', '攤開算式', async () => { const S = await fight(); G.ui.ledOpen = 1; await pick(S, 0, 0); });
  add('戰鬥', '範圍法術', async () => pick(await fight({ g: G.all('group').find(g => g.m.length === 3 && !g.boss).id }), 1, 1));
  add('戰鬥', '治療預覽', async () => { const S = await fight(); hurt(S, 0, .45); await pick(S, 2, 1, 0, 1); });
  add('戰鬥', '補滿會浪費', async () => { const S = await fight(); hurt(S, 0, .92); await pick(S, 2, 1, 0, 1); });
  add('戰鬥', '護盾預覽', async () => { const S = await fight(); hurt(S, 0, .45); await pick(S, 0, 1); });
  add('戰鬥', '有護盾的時候', async () => { const S = await fight(); hurt(S, 0, .45); await pick(S, 0, 1); S.C.act(S.C.heroes[0], 1, S.sel.d, null); S.reset(); S.flow(S.C.take()); await W(2600); S.place(true); });
  add('戰鬥', '用道具', async () => { const S = await fight(); hurt(S, 0, .45); S.tapItem(0); await W(500); });
  add('戰鬥', '骰子被困住', async () => { const S = await fight(), D = S.C.dice.filter(d => S.C.usable(d)); D[0].st.web = 1; D[1].st.stone = 1; S.slots(); S.refresh(); S.tapDie(D[0].id); await W(600); });
  add('戰鬥', '菁英', async () => { const S = await fight({ elite: 1, seed: 'el1', lvl: 6, floor: 2 }); await pick(S, 0, 0); });
  add('戰鬥', '菁英迸發', async () => { const S = await fight({ elite: 1, seed: 'el1', lvl: 6, floor: 2 }), C = S.C, E = C.live().find(f => f.st.shard); E.hp = S.b3.units.get(E.uid).v.hp = Math.round(E.max * .56); S.bar(E.uid); C.damage(C.heroes[0], E, Math.round(E.max * .16), 'slash', {}); S.flow(C.take()); await W(900); });
  add('戰鬥', '五隻敵人', async () => { const g = G.all('group').find(g => g.m.length === 3 && !g.boss), S = await fight({ g: g.id }), C = S.C; for (const id of g.m.slice(0, 2)) C.summon(id, { pow: .6 }); for (const f of C.live()) if (!f.intent) C.plan(f); await S.flow(C.take()); await W(900); await pick(S, 0, 0); });
  for (const b of ['crypt', 'fungal', 'foundry', 'frost', 'cathedral', 'garden']) add('戰鬥', '首領・' + { crypt: '萬骨墓王', fungal: '孢子聖母', foundry: '熔窯匠主', frost: '凜冬院長', cathedral: '碎光之龍', garden: '血薔薇女王' }[b], async () => { const S = await fight({ boss: 1, biome: b, lvl: 7, floor: 2, seed: 'b1' }); await pick(S, 0, 0); });
  add('戰鬥', '敵方行動', async () => { const S = await fight(); S.end(); await W(500); });
  add('戰鬥', '戰鬥紀錄', async () => { const S = await fight(); await pick(S, 0, 0); S.C.act(S.C.heroes[0], 0, S.sel.d, S.C.live()[0].uid); S.reset(); await S.flow(S.C.take()); S.showLog(); await W(600); });
  /* ---- 獎勵 ---- */
  const run = () => T.run({ party: 'bard,paladin,warlock', lvl: 9, floor: 3, seed: 'p1' }), K = () => G.tasks, foot = r => ({ party: r, re: 2, skip: '放棄（+15 金幣）' }), over = (n, f) => add('獎勵', n, async () => { await shut(); if (A().name !== 'delve') await T.delve({ party: P, seed: 'w1', floor: 1, biome: 'crypt' }); f(run()); await W(700); });
  over('升級・強化招式', r => K().pick(Object.assign({ cards: r.party.flatMap((h, i) => h.skills.filter(s => s.lv < 3).slice(0, 1).map(s => K().info(r, { t: 'up', h: i, id: s.id }))), title: '磨練一項技能', icon: 'up', ic: '#ffd98a' }, foot(r))));
  over('升級・子職業', r => K().pick({ title: '莫倫的子職業', icon: 'star', ic: '#ffb04a', cards: G.all('subclass').filter(d => d.cls === 'warlock').map(d => K().info(r, { t: 'sub', h: 2, id: d.id })), skip: '換一位英雄' }));
  over('選聖物', r => K().pick(Object.assign({}, foot(r), { title: '選擇一件聖物', icon: 'chalice', cards: G.all('relic').filter(d => d.slot !== 'hero' && !d.nodrop).slice(3, 6).map(d => ({ icon: d.icon, c: '#ffd98a', rar: d.rar, tag: G.ui.RAR[d.rar][0] + '・聖物', name: d.name, desc: d.desc })) })));
  over('誰來裝備', r => { const g = G.all('relic').find(d => d.slot === 'hero'); K().hero(r, { title: `誰來裝備「${g.name}」？`, icon: g.icon, ic: g.c, back: '返回' }); });
  add('獎勵', '戰利品', async () => { await shut(); const S = await fight(), C = S.C; for (const f of C.live()) { f.hp = 1; C.damage(C.heroes[0], f, 9999, 'slash', {}); } C.cleanup(); C.checkEnd(); S.flow(C.take()); await T.until(T.see('.loots'), 20000); await W(900); });
  /* ---- 結局 ---- */
  const mk = (b, i) => { const r = T.run({ party: 'bard,paladin,warlock', lvl: 9, floor: 3, biome: b, seed: 'e' + i }); r.steps = 412; r.fights = 31; r.relics = G.all('relic').slice(0, 7).map(x => ({ id: x.id })); Object.assign(r.stats, { kills: 64, best: 88, nat20: 17, falls: 3 }); return r; };
  for (const [i, b] of ['cathedral', 'garden'].entries()) add('結局', ['結局一', '結局二'][i], async () => { await shut(); await go('ending', { run: mk(b, i) }); await W(5000); });
  add('結局', '通關結算', async () => { await go('end', { run: mk('cathedral', 0), win: true }); await T.until(T.see('.endp')); await W(6000); });
  add('結局', '倒下結算', async () => { await go('end', { run: Object.assign(mk('crypt', 3), { killer: '萬骨墓王' }), win: false }); await T.until(T.see('.endp')); await W(6000); });
  return L;
})();
