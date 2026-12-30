/* 玫瑰花窗的 36 片玻璃（局外成長）、異變（每日與自訂挑戰）、誓言（成就） */
(function (G) {
  'use strict';
  const R = () => G.Run; const N = (id, ring, slot, cost, name, icon, c, desc, d) => G.defNode(id, Object.assign({ ring, slot, cost, name, icon, c, desc }, d));
  /* ---- 內環：八片 ---- */
  N('r1_gold', 1, 0, 30, '旅費', 'coin', '#f0b840', '起始金幣 +25。', { apply(run) { run.gold += 25; } });
  N('r1_monk', 1, 1, 45, '月之窗', 'fist', '#cfe0ff', '解鎖職業：武僧（玉兔）。', { unlock: 'monk' });
  N('r1_hp', 1, 2, 40, '溫熱的玻璃', 'heart', '#ff5a6a', '全隊最大生命 +2。', { apply(run) { run.hpPlus = (run.hpPlus || 0) + 2; } });
  N('r1_paladin', 1, 3, 45, '星之窗', 'shield', '#5a8aff', '解鎖職業：聖騎士（蒼藍龍裔）。', { unlock: 'paladin' });
  N('r1_insp', 1, 4, 40, '靈光', 'star', '#ffe95a', '起始靈感 +1。', { apply(run) { run.insp = Math.min(run.inspMax, run.insp + 1); } });
  N('r1_warlock', 1, 5, 45, '山之窗', 'void', '#9a5ae0', '解鎖職業：邪術師（黑山羊）。', { unlock: 'warlock' });
  N('r1_bag', 1, 6, 35, '多縫一格', 'bag', '#c89060', '背包多 1 格。', { apply(run) { run.itemMax++; } });
  N('r1_light', 1, 7, 35, '長燈芯', 'lantern', '#ffb04a', '燈火上限 +15，滿燈火出發。', { apply(run) { run.lightMax = (run.lightMax || 100) + 15; run.light = run.lightMax; } });
  /* ---- 中環：十二片 ---- */
  N('r2_potion', 2, 0, 65, '臨行的包裹', 'potion_red', '#ff7a8a', '出發時多帶 1 瓶治療藥水。', { apply(run) { if (run.items.length < run.itemMax) run.items.push('potion'); } });
  N('r2_dice1', 2, 1, 80, '窯變', 'dice', '#b080ff', '解鎖骰子包「窯變」：6 種新骰子。', { pack: 'dice1' });
  N('r2_shop', 2, 2, 75, '老主顧', 'bag', '#d8a860', '商店價格 -8%。', { on: { price(run, e) { e.v *= .92; } } });
  N('r2_die', 2, 3, 95, '行前擲骰', 'dice', '#ffd35a', '出發時，特殊骰 3 選 1。', { apply(run, rng) { run.tasks.push({ t: 'dice', ids: R().pickDice(run, rng, 3), why: '行前擲骰' }); } });
  N('r2_ev1', 2, 4, 80, '迴廊傳聞', 'scroll', '#8fd8c8', '解鎖事件包「迴廊傳聞」：6 個新事件。', { pack: 'ev1' });
  N('r2_rest', 2, 5, 80, '更暖的火', 'flame', '#ff8a3a', '紮營恢復量 +5%。', { on: { rest(run, e) { e.v += .05; } } });
  N('r2_relic1', 2, 6, 85, '百獸遺產', 'chalice', '#ffd35a', '解鎖聖物包「百獸遺產」：10 件新聖物。', { pack: 'relic1' });
  N('r2_check', 2, 7, 90, '老鴉的教誨', 'eye', '#a0d8d0', '所有檢定 +1，更易發現陷阱與密牆。', { check: { all: 1 }, on: { sense(run, e) { e.v += 2; } } });
  N('r2_block', 2, 8, 95, '玻璃餘溫', 'shield', '#8fb8ff', '開戰時，全隊獲得 3 點護盾。', { hooks: { roundStart(C) { if (C.round === 1) for (const h of C.up()) C.block(h, 3); } } });
  N('r2_hp', 2, 9, 85, '厚一點的邊', 'heart', '#ff6a5a', '全隊最大生命 +2。', { apply(run) { run.hpPlus = (run.hpPlus || 0) + 2; } });
  N('r2_reroll', 2, 10, 90, '再想一想', 'spiral', '#ffb0e0', '每趟可重抽 3 次升級或學習的選項。', { apply(run) { run.rerolls = (run.rerolls || 0) + 3; } });
  N('r2_key', 2, 11, 70, '守窗人的備鑰', 'key', '#f0c060', '出發時帶 1 把鑰匙；每層開始時標示營地。', { apply(run) { run.keys++; }, on: { floor(run) { G.Dungeon.reveal(run, ['camp']); } } });
  /* ---- 外環：十六片 ---- */
  N('r3_relic', 3, 0, 180, '臨別的餽贈', 'star', '#ffe08a', '出發時，聖物 3 選 1。', { apply(run, rng) { run.tasks.push({ t: 'relic', ids: R().pickRelics(run, rng, 3, {}), why: '臨別的餽贈' }); } });
  N('r3_gold', 3, 1, 120, '金線鑲邊', 'coin', '#ffd040', '起始金幣 +35；放棄獎勵換得的金幣加倍。', { apply(run) { run.gold += 35; run.flags.skip2 = 1; } });
  N('r3_dice2', 3, 2, 150, '星落', 'dice', '#ff8ad0', '解鎖骰子包「星落」：6 種新骰子。', { pack: 'dice2' });
  N('r3_hp', 3, 3, 150, '厚厚的釉', 'heart', '#ff4a5a', '全隊最大生命 +3。', { apply(run) { run.hpPlus = (run.hpPlus || 0) + 3; } });
  N('r3_ev2', 3, 4, 150, '窗影軼聞', 'scroll', '#b46bff', '解鎖事件包「窗影軼聞」：6 個奇怪的新事件。', { pack: 'ev2' });
  N('r3_insp', 3, 5, 150, '不眠之眼', 'star', '#fff0a0', '靈感上限 +1，起始靈感 +1。', { apply(run) { run.inspMax++; run.insp++; } });
  N('r3_light', 3, 6, 130, '永晝', 'sun', '#ffd35a', '進入新樓層時，燈火 +20。', { on: { floor(run) { if (run.floor > 1) R().light(run, 20); } } });
  N('r3_relic2', 3, 7, 160, '無光遺物', 'void', '#8a5ae0', '解鎖聖物包「無光遺物」：10 件危險的新聖物。', { pack: 'relic2' });
  N('r3_boss', 3, 8, 170, '最後的光', 'target', '#ff8a5a', '首領戰開始時，獲得 1 顆 20 點的臨時骰。', { hooks: { roundStart(C) { if (C.round === 1 && C.foes.some(f => f.boss)) C.addDie({ face: 20 }); } } });
  N('r3_scar', 3, 9, 150, '金繕', 'broken', '#f0c040', '每層開始時，全隊癒合 1 道傷痕並恢復 5% 生命。', { on: { floor(run) { for (const h of run.party) h.scars = Math.max(0, h.scars - 1); R().healAll(run, .05); } } });
  N('r3_card', 3, 10, 190, '第四扇窗', 'cards', '#c0a0ff', '升級時多 1 個選項。', { apply(run) { run.flags.card4 = 1; } });
  N('r3_elite', 3, 11, 160, '獵人的眼光', 'skull', '#e0a060', '菁英戰利品多 1 件聖物可選。', { apply(run) { run.flags.elite3 = 1; } });
  N('r3_item', 3, 12, 130, '補給線', 'potion_blue', '#7ad0ff', '每層開始時，獲得 1 件隨機道具。', { on: { floor(run) { const id = R().pickItem(run, new G.RNG(run.seed + ':sup' + run.floor)); if (!R().addItem(run, id)) run.tasks.push({ t: 'item', id }); } } });
  N('r3_xp', 3, 13, 150, '前人的筆記', 'book', '#a0c0ff', '獲得的經驗 +5%。', { on: { xp(run, e) { e.v *= 1.05; } } });
  N('r3_shard', 3, 14, 140, '回收的邊角料', 'shard', '#8fe0ff', '每趟帶回的碎片 +20%。', {});
  N('r3_lvl', 3, 15, 200, '老練的靈魂', 'horn', '#ff9a4a', '以 2 級出發。', { apply(run) { R().gainXp(run, G.xpNeed(1)); } });

  /* ---- 異變：每日試煉固定兩個，自訂冒險可自由選擇 ---- */
  const X = (id, name, icon, c, desc, d) => G.defNode(id, Object.assign({ mut: 1, name, icon, c, desc }, d));
  X('m_wild', '骰子大亂鬥', 'dice', '#ff8ad0', '起始骰子全換成隨機特殊骰。', { apply(run, rng) { run.dice = Array.from({ length: 5 }, () => ({ type: R().pickDie(run, rng) })); } });
  X('m_night', '長夜', 'moon', '#7a8ae0', '燈火上限 50；戰利品 +30%。', { apply(run) { run.lightMax = 50; run.light = 50; }, on: { loot(run, e) { e.v *= 1.3; } } });
  X('m_cannon', '鋒利易碎', 'broken', '#ff5a5a', '全隊傷害 +40%，最大生命 -30%。', { apply(run) { run.hpMul = .7; }, hooks: { dmg(C, e) { if (e.u && e.u.side === 'hero') e.mul *= 1.4; } } });
  X('m_rush', '淘金熱', 'coin', '#ffd040', '起始金幣 +160；商店價格 +40%。', { apply(run) { run.gold += 160; }, on: { price(run, e) { e.v *= 1.4; } } });
  X('m_pact', '不祥的行囊', 'curse', '#9a5ae0', '帶 2 個詛咒與 2 件罕見以上的聖物出發。', { apply(run, rng) { for (const c of rng.sample(G.all('curse'), 2)) R().addCurse(run, c.id); for (const id of R().pickRelics(run, rng, 2, { min: 2, slot: 'party' })) R().addRelic(run, id); } });
  X('m_polar', '非黑即白', 'moon', '#e8e0ff', '素骰全變成兩極骰（只擲出 1 或 20）。', { apply(run) { for (const d of run.dice) if (d.type === 'plain') d.type = 'polar'; } });
  X('m_vets', '百戰之身', 'sword', '#d8a060', '以 3 級出發；敵人傷害 +12%。', { apply(run) { R().gainXp(run, G.xpNeed(1) + G.xpNeed(2)); }, hooks: { dmg(C, e) { if (e.u && e.u.side === 'foe') e.mul *= 1.12; } } });
  X('m_inspire', '靈感泉湧', 'star', '#ffe95a', '靈感上限 8 並全滿；每場戰鬥後靈感 +1。', { apply(run) { run.inspMax = 8; run.insp = 8; }, on: { battleEnd(run) { R().insp(run, 1); } } });
  X('m_haste', '急促的心跳', 'bolt', '#8affe0', '每回合每位英雄多 1 個行動點，但少抽 1 顆骰子。', { hooks: { q_acts(C, e) { if (e.u && e.u.side === 'hero' && e.v > 0) e.v += 1; }, q_draw(C, e) { e.v -= 1; } } });
  X('m_thorn', '荊棘冠冕', 'thorn', '#8ab85a', '雙方開戰時都有 3 層荊棘。', { hooks: { battleStart(C) { for (const u of C.units()) C.stack(u, 'thorns', 3); } } });
  X('m_arsenal', '傳家武具', 'gauntlet', '#c0c8d8', '每位英雄帶 1 件裝備出發。', { apply(run, rng) { run.party.forEach((h, i) => { const id = R().pickRelic(run, rng, { slot: 'hero' }); if (id) R().addRelic(run, id, i); }); } });
  X('m_giant', '巨人出沒', 'golem', '#a8a0a0', '敵人生命 +25%；每場第一回合多抽 2 顆骰子。', { hooks: { battleStart(C) { for (const f of C.foes) { f.max = Math.round(f.max * 1.25); f.hp = Math.round(f.hp * 1.25); } }, summon(C, e) { e.u.max = Math.round(e.u.max * 1.25); e.u.hp = Math.round(e.u.hp * 1.25); }, q_draw(C, e) { if (C.round === 1) e.v += 2; } } });

  /* ---- 誓言（成就）：test(run, win, meta)；at:'live' 由遊戲當下觸發 ---- */
  const F = (id, n, name, desc, test, o) => G.def('feat', id, Object.assign({ n, name, desc, test }, o));
  F('first', 15, '第一道裂痕', '完成第一趟冒險，不論輸贏。', () => true); F('floor2', 15, '更深的地方', '抵達第二層。', r => r.floor >= 2); F('floor3', 25, '光照不到之處', '抵達第三層。', r => r.floor >= 3); F('win', 50, '聖窗重光', '擊敗最終首領。', (r, w) => w);
  F('win_v', 35, '拆下牠的翅膀', '擊敗維特拉爾，看見聖堂結局。', (r, w, d) => d.codex.ending.cathedral); F('win_r', 35, '花期已盡', '擊敗血薔薇女王，看見花園結局。', (r, w, d) => d.codex.ending.garden); F('six', 50, '六座王座', '擊敗過全部六位首領。', (r, w, d) => G.all('monster').filter(m => m.boss).every(m => (d.codex.monster[m.id] || {}).k));
  F('full', 20, '不留死角', '完全探索一層樓。', r => r.stats.full >= 1); F('full3', 50, '地圖繪製師', '一趟中完全探索三層樓。', r => r.stats.full >= 3); F('nat20', 25, '命運的寵兒', '一趟中擲出 40 次天然 20。', r => r.stats.nat20 >= 40); F('nofall', 50, '一片都沒少', '沒有英雄倒下過就通關。', (r, w) => w && !r.stats.falls); F('rich', 20, '收稅官的繼承人', '同時持有 450 枚金幣。', r => (r.stats.maxGold || 0) >= 450); F('bag12', 20, '骰子收藏家', '骰袋有 12 顆以上的骰子。', r => r.dice.length >= 12); F('thin', 25, '極簡主義', '帶 5 顆以下的骰子抵達第三層。', r => r.stats.dice3 <= 5);
  F('cursed', 30, '與影同行', '帶 3 個以上的詛咒擊敗首領。', null, { at: 'live' }); F('dark', 25, '摸黑前進', '燈火 10 以下時擊敗菁英或首領。', null, { at: 'live' }); F('mimic', 15, '以牙還牙', '擊敗寶箱怪。', null, { at: 'live' }); F('oneturn', 20, '電光石火', '第一回合就結束戰鬥。', null, { at: 'live' }); F('flawless', 25, '完美的舞步', '首領戰中沒有英雄倒下。', null, { at: 'live' }); F('big', 25, '粉碎', '單次攻擊造成 110 點以上的傷害。', r => r.stats.best >= 110); F('relic10', 25, '移動的聖物庫', '一趟中持有 24 件以上的聖物與裝備。', r => r.relics.length + G.sum(r.party.map(h => h.items.length)) >= 24); F('secret', 20, '牆裡的光', '一趟中找到 2 間密室。', r => (r.stats.secrets || 0) >= 2); F('disarm', 20, '拆彈專家', '一趟中化解 8 個陷阱。', r => (r.stats.disarm || 0) >= 8);
  F('letters', 40, '前人的腳步', '讀完前人留下的六張筆記。', (r, w, d) => d.letters >= 6); F('classes', 35, '眾獸集結', '用過全部九種職業。', (r, w, d) => G.all('class').every(c => d.classes[c.id])); F('classwin', 120, '九盞燈籠', '九種職業各通關一次。', (r, w, d) => G.all('class').every(c => (d.classes[c.id] || {}).wins)); F('zoo', 40, '異界圖鑑', '遇見過所有怪物。', (r, w, d) => G.all('monster').every(m => d.codex.monster[m.id])); F('events', 35, '說書人', '經歷 40 種事件。', (r, w, d) => Object.keys(d.codex.event).length >= 40); F('asc3', 40, '三尺之下', '通關異界刻度 3。', (r, w) => w && r.asc >= 3); F('asc6', 70, '六尋之深', '通關異界刻度 6。', (r, w) => w && r.asc >= 6); F('asc10', 150, '無光之底', '通關異界刻度 10。', (r, w) => w && r.asc >= 10); F('daily3', 30, '每日的禱告', '完成 3 天的每日試煉。', (r, w, d) => Object.keys(d.daily).length >= 3); F('window', 60, '玫瑰盛開', '點亮玫瑰花窗的每一片玻璃。', (r, w, d) => G.Meta.nodes().every(n => d.nodes.includes(n.id)));
})(globalThis.G);
