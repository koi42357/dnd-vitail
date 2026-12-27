/* 通用事件：三層都可能出現 */
(function (G) {
  'use strict';
  const V = (id, d) => G.def('event', id, d);
  const bye = (t, s) => ({ t: t || '離開', leave: 1, go: () => s || '你們決定不要招惹麻煩，繼續往深處走。' });

  V('nameless_altar', { name: '無名聖壇', art: 'p_altar', text: '石壇上沒有神的名字，只有一道道刀痕，和一只乾淨得可疑的碗。碗底刻著一行小字：「給得越多，留下越多。」', ops: [
    { t: '獻上鮮血', d: '一位英雄失去 25% 生命，最大生命 +10', who: 1, go: E => { E.hurt(.25, E.hi); E.maxHp(10, E.hi); return `血落進碗裡就不見了。${E.name}覺得心跳得比以前更用力。`; } },
    { t: '獻上金幣', d: '40 金幣換取聖物', req: { gold: 40 }, use: { gold: 40 }, go: E => { E.relic(2); return '金幣融化，沿著刻痕流成兩個圖案。壇上多了點東西。'; } },
    { t: '誠心祈禱', check: { s: 'wis', dc: 0, tag: 'holy' }, ok: E => { if (!E.uncurse()) E.insp(2); E.heal(.15); return '沒有聲音回答你，但有一隻手輕輕放在你頭上。'; }, bad: E => { E.light(-8); return '沒有聲音回答你。燈焰倒是縮了一下。'; } },
    { t: '搬走整座石壇', d: '非常值錢，但搬走它的人會受到詛咒', check: { s: 'str', dc: 2, tag: 'force' }, ok: E => { E.gold(75); E.curse(); return '底座是純銀的。你扛著它走了十步，才發現影子多了一隻手。'; }, bad: E => { E.hurt(.18, E.hi); return '石壇動也不動。扭到的腰倒是很會動。'; } }] });

  V('still_spring', { name: '倒映之泉', art: 'p_fountain', text: '泉水清得看不見水面。倒影裡的你們少了一個人，但數來數去，誰都在。', ops: [
    { t: '大口喝下', d: '恢復生命。失敗會帶著毒進入下一戰', check: { s: 'con', dc: -1, tag: 'endure' }, ok: E => { E.heal(.35); return '甘甜，帶一點點鐵味。力氣從腳底湧上來。'; }, bad: E => { E.heal(.15); E.next1('n_poison'); return '甘甜，帶一點點鐵味……還有一點點別的味道。'; } },
    { t: '裝滿空瓶', d: '得到一瓶治療藥水', go: E => { E.item('potion'); return '水在瓶子裡依然映著不屬於這裡的天空。'; } },
    { t: '投一枚硬幣許願', d: '12 金幣', req: { gold: 12 }, use: { gold: 12 }, go: E => { const r = E.rng.next(); if (r < .3) { E.gold(45); return '噗通。泉水想了想，把找零吐了出來。它的數學很差。'; } if (r < .7) { E.insp(2); return '噗通。漣漪散開時，你忽然知道該怎麼做了。'; } E.next1('n_twenty'); return '噗通。硬幣沉下去，正面朝上。'; } },
    { t: '找出少了的那個人', d: '凝視倒影。失敗會留下傷痕', check: { s: 'wis', dc: 2, tag: 'insight' }, ok: E => { E.stat('wis', 3); E.insp(2); return `少的是「提燈的人」。${E.name}對著水面說了聲謝謝。倒影裡的燈亮了一點。`; }, bad: E => { E.scar(1); return `${E.name}看得太入神，差點就成了倒影那一邊的人。`; } }] });

  V('gambler', { name: '骰子賭徒', art: 'p_gambler', text: '他坐在通道正中央，面前擺著一張不屬於這裡的牌桌。「一局定勝負。」他笑得很客氣，「我從不作弊──除非你也作弊。」', ops: [
    { t: '賭 30 金幣', d: '擲出 11 以上，贏得雙倍', req: { gold: 30 }, use: { gold: 30 }, check: { s: 'luck', dc: 0, flat: 11 }, ok: E => { E.gold(60, 1); return '「漂亮。」他把金幣推過來，順手替你把桌子擦乾淨。'; }, bad: () => '「運氣而已。」他把你的金幣疊成一座小塔，疊得很慢，讓你看清楚。' },
    { t: '用一顆骰子來賭', d: '擲出 11 以上，從 3 顆好骰子中選 1 顆；輸了失去一顆素骰', req: { test: r => r.dice.length > 4 && r.dice.some(d => d.type === 'plain'), text: '沒有多餘的素骰' }, check: { s: 'luck', dc: 0, flat: 11 }, ok: E => { E.dice(3, { luck: 2.5 }); return '他把珍藏的木盒打開。「選一顆吧。它們跟著贏家比較開心。」'; }, bad: E => { const i = E.run.dice.findIndex(d => d.type === 'plain'); if (i >= 0) { E.run.dice.splice(i, 1); E.out('dice', '失去一顆素玻璃骰', false); } return '他把你的骰子收進袖子裡。「會好好待它的。」'; } },
    { t: '遊蕩者：換掉他的骰子', req: { cls: 'rogue' }, check: { s: 'dex', dc: 0, tag: 'stealth' }, ok: E => { E.gold(70); E.die('lucky'); return '他看著桌上的結果，愣了三秒，然後大笑起來。「七十年了！終於有人贏了我！」'; }, bad: E => { E.hurt(.15, E.hi); E.gold(-20); return '他握住了那隻毛茸茸的手腕。「手法不錯。罰金二十。」'; } },
    bye('婉拒', '「下次吧。」他說，「你們總會回來的。大家都會。」')] });

  V('lost_soldier', { name: '迷途亡魂', art: 'p_ghost', text: '半透明的士兵站得筆直，肩上的隊徽是三百年前的樣式。「請問……戰爭結束了嗎？沒有人來換班。」', ops: [
    { t: '告訴他：結束了', check: { s: 'cha', dc: -1, tag: 'insight' }, ok: E => { E.reveal(['seal', 'chest', 'camp']); E.xp(6); return '「這樣啊。」他放鬆了肩膀，指了指幾個方向，然後像晨霧一樣散去。'; }, bad: E => { E.light(-6); return '「你在騙我。」他搖搖頭，站得更直了。空氣冷了一點。'; } },
    { t: '替他站一班崗', d: '全隊休息片刻，燈火 -12', go: E => { E.light(-12); E.heal(.18); E.insp(1); return '你們在走廊裡靜靜站了一會兒。他靠著牆睡著了，臉上是終於可以睡著的表情。'; } },
    { t: '牧師：引渡亡魂', req: { cls: 'cleric' }, check: { s: 'wis', dc: -2, tag: 'holy' }, ok: E => { E.relic(2); E.insp(1); return '白鹿角上的小燈亮起一盞。士兵敬了個禮，把一件東西留在原地。'; }, bad: E => { E.insp(1); return '他還沒準備好。但他記住了那盞燈的樣子。'; } },
    { t: '搜他的遺物', d: '得到金幣，但他會動手', go: E => { E.gold(35); E.fight({ gid: null, note: '亡魂的怒火' }); return '「小偷！」整條走廊的盔甲同時站了起來。'; } }] });

  V('silent_bell', { name: '沉默之鐘', art: 'p_bell', text: '一口裂了縫的大鐘懸在半空，沒有鐘架，也沒有鐘舌。鐘身上刻著各族的名字，最底下那一行被刮掉了。', ops: [
    { t: '用力敲響它', d: '成功可照亮四周，但整層的怪物都會醒來', check: { s: 'str', dc: -1, tag: 'force' }, ok: E => { E.light(30); E.insp(2); for (const e of E.run.map ? E.run.map.ents : []) if (e.k === 'mob' && !e.done) { e.ai = 'hunt'; e.alert = 1; } E.out('horn', '怪物開始搜尋你們', false); return '噹──！裂縫裡迸出光來，照亮了整層地底。遠處有很多東西同時抬起了頭。'; }, bad: E => { E.hurt(.12, E.hi); return '震回來的力道比敲下去的還大。鐘依然沉默。'; } },
    { t: '把耳朵貼上去', check: { s: 'wis', dc: 0, tag: 'see' }, ok: E => { E.reveal(['mob', 'elite', 'trap']); E.xp(4); return `鐘聲還留在裡面。${E.name}聽見了整層樓的呼吸聲。`; }, bad: E => { E.hurt(.08, E.hi); return '鐘裡傳來一聲尖叫。'; } },
    { t: '吟遊詩人：替它唱出聲音', req: { cls: 'bard' }, check: { s: 'cha', dc: -1, tag: 'music' }, ok: E => { E.heal(.25); E.insp(2); return '獅子用喉音補上了鐘缺少的那個音。裂縫慢慢合攏，像聽懂了搖籃曲。'; }, bad: E => { E.insp(1); return '差了半個音。鐘很有禮貌地沒有評論。'; } },
    bye('不要吵醒任何東西')] });

  V('wet_library', { name: '受潮的藏書', art: 'p_lectern', text: '書架倒了一半，書頁黏成一塊一塊。只有講臺上那本還乾著，因為有人一直在翻它。沒有看見那個「人」。', ops: [
    { t: '加入閱讀', check: { s: 'int', dc: 0, tag: 'lore' }, ok: E => { E.card('up'); return `書頁自己翻到了${E.name}最需要的那一章。`; }, bad: E => { E.xp(5); return '讀了半天，發現是一本食譜。不過還滿有意思的。'; } },
    { t: '撕下幾頁帶走', d: '兩件道具，但可能受到詛咒', go: E => { E.item('scrollward'); E.item('incense'); if (E.rng.chance(.35)) E.curse('hush'); return '紙張離開書的時候，發出一聲很小的「噓」。'; } },
    { t: '拿來當柴燒', d: '燈火 +40', go: E => { E.light(40); return '知識就是力量，也是熱量。你盡量不去看標題。'; } },
    { t: '法師：和那個「人」討論', req: { cls: 'wizard' }, check: { s: 'int', dc: -2, tag: 'arcane' }, ok: E => { E.stat('int', 2); E.insp(1); return '銀狼對著空氣點頭、搖頭、大笑，最後鞠了個躬。沒有人問他剛才在跟誰說話。'; }, bad: E => { E.xp(6); return '他們吵了起來。關於一個逗號。'; } }] });

  V('judging_scale', { name: '審判天秤', art: 'p_scale', text: '比人還高的天秤立在路中央。左盤空著，右盤上堆著光。底座上寫：「公平是一種昂貴的東西。」', ops: [
    { t: '放上生命', d: '全隊失去 16% 生命，換取聖物三選一', go: E => { E.hurt(.16, 'all'); E.relic(3); return '左盤下沉。你們同時覺得冷，但右盤的光變成了可以拿走的東西。'; } },
    { t: '放上 40 金幣', d: '換取 3 選 1 的特殊骰', req: { gold: 40 }, use: { gold: 40 }, go: E => { E.dice(3, { luck: 1.5 }); return '金幣排成一列，滾進天秤的底座。右盤升起，光裡有骰子在轉。'; } },
    { t: '放上一段回憶', d: '失去 2 點靈感，獲得經驗', req: { insp: 2 }, use: { insp: 2 }, go: E => { E.xp(14); return '你忘了某個夏天的味道。但你忽然懂了很多別的事。'; } },
    { t: '偷偷用手壓', d: '失敗會受到詛咒', check: { s: 'dex', dc: 2, tag: 'lie' }, ok: E => { E.relic(2); return '天秤假裝沒有看見。它可能很久沒有遇過這麼有趣的客人了。'; }, bad: E => { E.curse(); return '天秤緩緩轉過來「看」著你。它沒有臉，但你知道它不高興。'; } }] });

  V('broken_hero', { name: '無頭英雄像', art: 'p_statue', text: '石像舉著劍，頭卻不見了。臺座上寫著他的事蹟，最後一行是：「他回頭了。」', ops: [
    { t: '替他修好頭', d: '在碎石堆中找出碎片', check: { s: 'int', dc: 0, tag: 'smith' }, ok: E => { E.card('stat'); return `拼好的臉和${E.name}有點像。石像把劍往下一點，像在授勳。`; }, bad: E => { E.xp(4); return '你裝上去的好像是別尊石像的頭。他看起來有點困惑。'; } },
    { t: '學他的姿勢', check: { s: 'str', dc: 0, tag: 'guard' }, ok: E => { E.next1('n_might'); E.xp(4); return `${E.name}照著擺好架勢。有什麼東西從三百年前傳了過來。`; }, bad: E => { E.hurt(.08, E.hi); return '抽筋了。英雄果然不好當。'; } },
    { t: '拿走他的劍', check: { s: 'str', dc: 2, tag: 'force' }, ok: E => { E.relic(2, { slot: 'hero' }); return '石手鬆開了。他大概也覺得，劍該給還會往前走的人。'; }, bad: E => { E.hurt(.15, E.hi); return '石像沒有回頭，但它的手握得更緊了。'; } }] });

  V('caged_light', { name: '籠中之光', art: 'p_cage', text: '鐵籠裡縮著一團毛茸茸的光，大概兩個拳頭大。它看著你們，發出一聲「啾」。籠子的鎖上寫著：危險。', ops: [
    { t: '打開籠子', check: { s: 'dex', dc: 0, tag: 'lock' }, ok: E => { E.relicId('firefly'); return '它繞著你們飛了三圈，然後鑽進提燈裡，舒舒服服地住下了。'; }, bad: E => { E.light(25); return '鎖斷在裡面。它從縫隙擠了出來，用力蹭了蹭你的燈，然後飛走了。'; } },
    { t: '用鑰匙', d: '一定能打開', req: { key: 1 }, use: { key: 1 }, go: E => { E.relicId('firefly'); return '喀嗒。它歪頭看著打開的門，然後決定跟你們走。'; } },
    { t: '拿食物和它交朋友', req: { item: 'ration', soft: 1 }, use: { item: 'ration' }, go: E => { E.relicId('firefly'); E.insp(1); return '它吃得很快，快到你懷疑它有沒有嘴。吃完後，籠子自己打開了。'; } },
    { t: '連籠子一起賣掉', d: '換得金幣，但受到詛咒「渴光」', go: E => { E.gold(55); E.curse('thirst'); return '你很快就把它賣給了路過的影子。之後的路，好像特別暗。'; } }] });

  V('wounded_trader', { name: '受傷的行商', art: 'p_merchant', text: '浣熊商人靠著牆坐著，按著側腹。「別擔心，是別人的血……大部分是。」他的貨箱散了一地。', ops: [
    { t: '分他一瓶藥水', d: '他向來不喜歡欠人情', req: { item: 'potion' }, use: { item: 'potion' }, go: E => { E.relic(3); E.run.flags.friend = 1; E.out('coin', '商店價格下降', true); return '他一口喝完，尾巴重新蓬了起來。「我這人不欠債。挑一件吧，算你友情價──免費。以後到我店裡，一律八折。」'; } },
    { t: '替他包紮', check: { s: 'wis', dc: 0, tag: 'heal' }, ok: E => { E.item(); E.item(); E.run.flags.friend = 1; E.out('coin', '商店價格下降', true); return '「手真巧。下次來我店裡，打八折。」他塞了兩樣東西給你。'; }, bad: E => { E.item(); return '你把他包得像個粽子。他說謝謝，語氣很微妙。'; } },
    { t: '「撿」起他的貨', d: '他現在追不上你，但你會受到詛咒「貪婪之眼」', go: E => { E.gold(30); E.relic(1); E.curse('greedeye'); return '他沒有喊，只是看著你，用爪子在地上畫了一個小小的記號。'; } },
    { t: '聖騎士：護送他一程', d: '會遇上一場戰鬥，獲勝後他會答謝你們', req: { cls: 'paladin' }, go: E => { E.fight({ note: '護送行商', reward: 'escort' }); return '「小心，牠們跟著我的血來的。」龍裔把盾立在他身前。'; } }] });

  V('other_self', { name: '另一個你', art: 'p_mirror', text: '鏡裡的那支隊伍比較年輕，盔甲比較亮，每個人都在笑。他們停下腳步，隔著鏡面看著你們。', ops: [
    { t: '和倒影交換', d: '一位英雄：主屬性 +3，體質 -2', who: 1, go: E => { const m = G.get('class', E.h.cls).main; E.stat(m, 3); E.stat('con', -2); return `一陣暈眩後，沒有人能確定現在站在這裡的是哪一個${E.name}。`; } },
    { t: '問他們後來怎麼了', check: { s: 'cha', dc: 0, tag: 'insight' }, ok: E => { E.insp(2); E.xp(5); return '「我們走了另一條路。」倒影說，「你們的比較難，也比較好。」'; }, bad: E => { E.light(-10); return '他們的笑容慢慢停住，像是第一次想到這個問題。'; } },
    { t: '打碎鏡子', check: { s: 'str', dc: -1, tag: 'force' }, ok: E => { E.die('mirror'); return '玻璃落了一地。其中一塊正好是二十個面。'; }, bad: E => { E.hurt(.12, E.hi); E.die('mirror'); return '你打碎了它，它也打碎了你一點點。'; } },
    bye('別開視線', '你們走過去之後，才發現背後的腳步聲少了一組。')] });

  V('glass_tree', { name: '玻璃之樹', art: 'p_tree', text: '一棵樹從石板中長出來，葉子全是薄玻璃，風一吹就響。枝頭結著一顆會發光的果實，看起來熟過頭了。', ops: [
    { t: '摘下果實', check: { s: 'dex', dc: 0 }, ok: E => { E.maxHp(4); return '每人一瓣。味道像冰，也像小時候第一次看見的彩虹。'; }, bad: E => { E.hurt(.1, E.hi); E.heal(.15); return '葉子割破了手，果實摔成好幾瓣。撿起來吃還是很甜。'; } },
    { t: '用聖水澆它', req: { item: 'holywater', soft: 1 }, use: { item: 'holywater' }, go: E => { E.maxHp(7); E.shard(6); return '樹抖了一下，瞬間開滿花。每一朵花都是一小片聖窗。'; } },
    { t: '折一根樹枝', d: '可以當火把，但全隊會帶著流血進入下一戰', go: E => { E.light(30); E.item('oil'); E.next1('n_bleed'); return '樹枝在你手上亮了很久。你的手也流血了很久。'; } },
    { t: '野蠻人：抱抱它', req: { cls: 'barbarian' }, go: E => { E.stat('con', 2, E.run.party.findIndex(h => h.cls === 'barbarian')); return '沒有人笑他。因為樹也抱了回去。'; } }] });

  V('old_bones', { name: '前人的遺骸', art: 'p_bones', text: '他背靠著牆坐著，手裡還握著筆。日記攤在膝上，最後一行只寫了一半：「如果你讀到這裡，千萬不要──」', ops: [
    { t: '翻找行囊', d: '能找到金幣。失敗會帶著毒進入下一戰', check: { s: 'wis', dc: -1, tag: 'see' }, ok: E => { E.gold(22); E.item(); if (E.rng.chance(.5)) E.key(1); return '他準備得很周全，只是少準備了一點運氣。'; }, bad: E => { E.gold(12); E.next1('n_poison'); return '行囊裡有金幣，還有一窩住得很習慣的東西。'; } },
    { t: '讀完日記', check: { s: 'int', dc: 0, tag: 'lore' }, ok: E => { E.reveal(['trap', 'elite', 'chest', 'seal']); E.xp(5); return '「千萬不要」後面翻過頁，寫著：「──忘記帶繩子。」附一張仔細的地圖。'; }, bad: E => { E.xp(3); return '後面的字跡越來越潦草，最後變成了一幅畫：很多眼睛。'; } },
    { t: '好好安葬他', d: '燈火 -8', go: E => { E.light(-8); E.insp(2); if (E.run.curses.length) E.uncurse(); return '你們用石頭堆了個小小的塚。離開時，每個人都覺得肩膀輕了一點。'; } }] });

  V('fate_shrine', { name: '命運祭壇', art: 'p_altar', text: '壇上沒有神像，只有一顆巨大的二十面骰，每一面都刻著一個名字。最上面那一面是空白的。', ops: [
    { t: '獻上一顆骰子', d: '從骰袋移除一顆骰子', req: { test: r => r.dice.length > 4, text: '骰子太少' }, go: E => { E.cut(); E.insp(1); return '骰子沉進石頭裡。你的骰袋輕了，手感也準了。'; } },
    { t: '複製命運', d: '25 金幣：再得到一顆你最好的骰子', req: { gold: 25, test: r => r.dice.some(d => G.get('die', d.type).rar > 0), text: '沒有特殊骰' }, use: { gold: 25 }, go: E => { const L = E.run.dice.map(d => d.type).filter(t => G.get('die', t).rar > 0).sort((a, b) => G.get('die', b).rar - G.get('die', a).rar); E.die(L[0]); return '巨骰滾了半圈，吐出一顆一模一樣的小骰子。'; } },
    { t: '擲那顆大骰子', d: '純粹的運氣', check: { s: 'luck', dc: 0, flat: 11 }, crit: E => { E.relic(3, { min: 3 }); E.insp(2); return '空白的那一面朝上。然後，它慢慢浮現出你們的名字。'; }, ok: E => { E.dice(3); return '骰子停下時，壇上多了幾顆小的。'; }, bad: E => { E.hurt(.1, 'all'); return '骰子從你們身上輾了過去。字面上的意思。'; }, fumble: E => { E.curse(); E.dice(3, { luck: 3 }); return '一點。巨骰似乎很抱歉，塞了點東西給你們當作補償。'; } }] });

  V('stranger_fire', { name: '營火旁的陌生人', art: 'p_camp', text: '有人先生好了火，鍋裡在滾湯。兜帽底下看不見臉，只聽見一個疲倦的聲音：「坐吧。講個故事當飯錢。」', ops: [
    { t: '說一段冒險故事', check: { s: 'cha', dc: -1, tag: 'music' }, ok: E => { E.heal(.3); E.insp(1); return `${E.name}講得口沫橫飛。陌生人笑了很久，湯也續了三碗。`; }, bad: E => { E.heal(.15); return '故事講到一半，陌生人睡著了。湯還是熱的。'; } },
    { t: '安靜地喝湯', d: '恢復少許生命，燈火 +10', go: E => { E.heal(.18); E.light(10); return '誰也沒有說話。火堆劈啪作響，像在替大家說。'; } },
    { t: '問他是誰', check: { s: 'wis', dc: 1, tag: 'insight' }, ok: E => { E.relic(2); E.shard(5); return '他掀開兜帽。底下什麼都沒有，只有一片暗下來的玻璃。「我以前是一扇窗。」他說，「你們走快一點。」'; }, bad: E => { E.light(-12); return '火熄了。人不見了。湯也不見了。只有碗是真的。'; } }] });

  V('echo_well', { name: '回音井', art: 'p_pool', text: '井口很乾淨，沒有繩子，也沒有水桶。你對著井底說「喂」，過了很久，底下回了一聲「來了」。', ops: [
    { t: '垂繩下去', req: { item: 'rope' }, use: { item: 'rope' }, go: E => { E.gold(12); E.relic(2); return '井底是一間小小的圖書館。回答你的是一隻鸚鵡，牠說牠是館長。'; } },
    { t: '直接跳', check: { s: 'dex', dc: 1 }, ok: E => { E.dice(3); E.gold(25); return `${E.name}踩著井壁一路跳下去，再一路跳上來，手上多了一個布包。`; }, bad: E => { E.hurt(.22, E.hi); E.gold(25); return '井比想像中淺。這是好消息，也是壞消息。'; } },
    { t: '丟一顆玻璃雷', req: { item: 'bomb', soft: 1 }, use: { item: 'bomb' }, go: E => { E.gold(30); E.item(); E.item(); return '「來了」的聲音沒有再出現。倒是有不少東西飛了上來。'; } },
    { t: '跟它聊天', check: { s: 'cha', dc: 0, tag: 'charm' }, ok: E => { E.insp(2); E.reveal(['chest', 'shop', 'camp']); return '它知道很多事，而且很久沒有人陪它說話了。'; }, bad: E => { E.xp(3); return '它只會重複你說的話，而且每次都改一個字。越改越傷人。'; } }] });

  V('ghost_smith', { name: '幽靈鐵匠', art: 'p_smith', text: '鐵砧前的人影一下一下敲著，火花穿過他的身體。「工具留下，」他頭也不抬，「錢也留下。活兒我來。」', ops: [
    { t: '請他精鍊技藝', d: '35 金幣：強化一個技能', req: { gold: 35 }, use: { gold: 35 }, go: E => { E.card('up'); return '他敲的不是武器，是你握武器的方法。'; } },
    { t: '請他重鑄骰子', d: '30 金幣：一顆素骰變成鎏金骰', req: { gold: 30, test: r => r.dice.some(d => d.type === 'plain'), text: '沒有素骰' }, use: { gold: 30 }, go: E => { E.run.dice.splice(E.run.dice.findIndex(d => d.type === 'plain'), 1); E.die('gilded'); return '骰子在火裡轉了三圈，出來時鑲著一道金邊。'; } },
    { t: '戰士：跟他比試鍛打', req: { cls: 'fighter' }, check: { s: 'str', dc: -1, tag: 'smith' }, ok: E => { E.relic(2, { slot: 'hero', luck: 1 }); return '兩把鎚子交替落下，節奏越來越快。最後他停手，點點頭，把成品遞給老虎。'; }, bad: E => { E.xp(5); return '「力氣有，耐心沒有。」他說。這大概是稱讚。'; } },
    { t: '偷走他的鎚子', check: { s: 'dex', dc: 2, tag: 'stealth' }, ok: E => { E.gold(60); return '鎚子在你手裡變成了實體，還滿值錢的。他繼續敲著空氣。'; }, bad: E => { E.hurt(.2, E.hi); return '他沒有抬頭，只是下一鎚落在了你的影子上。'; } }] });

  V('window_vision', { name: '窗之殘片', art: 'p_shard', text: '一塊比門還高的聖窗碎片斜插在地上，畫面還在動：各族的人站在光裡，把手疊在一起。然後，有人先把手抽了回去。', ops: [
    { t: '看清楚是誰', check: { s: 'wis', dc: 1, tag: 'see' }, ok: E => { E.shard(10); E.xp(6); return '畫面在那人轉身前碎了。但你看見他戴著和你們一樣的徽章。'; }, bad: E => { E.shard(5); return '光太強了。你流著眼淚，仍舊什麼也沒看清。'; } },
    { t: '敲下一角帶走', d: '大量聖窗碎片，但會讓燈火變暗', check: { s: 'str', dc: 0 }, ok: E => { E.shard(14); E.light(-10); return '碎片離開時，畫面裡的光暗了一塊。守窗人會知道怎麼用它。'; }, bad: E => { E.hurt(.1, 'all'); E.shard(6); return '它裂得比你預期的更熱烈。'; } },
    { t: '把手也疊上去', d: '恢復少許生命，靈感 +1', go: E => { E.heal(.2); E.insp(1); return '玻璃是溫的。有那麼一瞬間，你覺得站在那裡的人都握了握你的手。'; } }] });

  V('three_doors', { name: '三扇門', art: 'p_door', text: '三扇一模一樣的門，三個一模一樣的門環。左邊的說：「右邊說謊。」中間的說：「我不想工作。」右邊的打了個呵欠。', ops: [
    { t: '走左邊的門', go: E => { const r = E.rng.next(); if (r < .5) { E.gold(40); return '門後是一個小金庫。「看吧，」左邊的門環說。'; } E.fight({ note: '門後的客人' }); return '門後是一群正在吃飯的東西。「我說的是右邊說謊，」門環小聲說，「又沒說我不說謊。」'; } },
    { t: '走中間的門', go: E => { E.heal(.2); return '門後是一張床。中間的門環說：「噓，借你睡，別告訴主管。」'; } },
    { t: '走右邊的門', go: E => { const r = E.rng.next(); if (r < .5) { E.relic(2); return '門後是收藏室。右邊的門環睜開一隻眼，「我從來沒說話，怎麼說謊？」'; } E.hurt(.12, 'all', 'trap'); return '門後是一面牆，牆上有很多箭孔。'; } },
    { t: '推理', check: { s: 'int', dc: 0, tag: 'puzzle' }, ok: E => { E.relic(2); E.heal(.1); return `「誰沒說話，誰就在藏東西。」${E.name}說。三個門環沉默了很久，然後右邊的門自己開了。`; }, bad: E => { E.insp(1); return '三個門環開始互相指責，吵到你們只好離開。'; } }] });

  V('sleeping_beast', { name: '擋路的巨獸', art: 'p_cocoon', text: '一團比馬車還大的毛球睡在走廊正中央，堵得死死的。它每次呼吸，牆上的灰都會抖一下。', ops: [
    { t: '從旁邊擠過去', check: { s: 'dex', dc: 0, tag: 'stealth' }, ok: E => { E.item(); return `${E.name}順手從牠毛裡摸出了一樣前人掉的東西。`; }, bad: E => { E.hurt(.12, 'all'); return '牠翻了個身。只是翻了個身而已。'; } },
    { t: '梳理牠的毛', check: { s: 'wis', dc: 0, tag: 'wild' }, ok: E => { E.heal(.25); E.next1('n_shield'); return '牠發出的呼嚕聲讓整條走廊都放鬆了。你們靠著牠睡了一會兒，暖得像冬天的家。'; }, bad: E => { E.light(-10); return '牠打了一個噴嚏。你們重新點燈花了不少時間。'; } },
    { t: '在牠耳邊大吼', check: { s: 'cha', dc: 1, tag: 'force' }, ok: E => { E.gold(30); return '牠睜開一隻眼，嘆了口氣，慢吞吞地挪開了。底下壓著一個錢箱。'; }, bad: E => { E.hurt(.2, E.hi); return '牠也吼了回來。'; } }] });

  V('candle_procession', { name: '燭火行列', art: 'p_lamp', text: '一排蠟燭自己在走。它們排得整整齊齊，最後一根很短，跟得很吃力。', ops: [
    { t: '捧起最短的那根', d: '燈火 +25，靈感 +1', go: E => { E.light(25); E.insp(1); return '它在你掌心站直了身子。整排蠟燭回過頭，一起亮了一下。'; } },
    { t: '跟著它們走', check: { s: 'wis', dc: -1, tag: 'see' }, ok: E => { E.reveal(['secret', 'chest', 'seal']); return '它們繞過一面牆，又繞回來，特地在某塊磚前停了很久。'; }, bad: E => { E.light(-8); return '你跟著它們繞了三圈，才發現它們也迷路了。'; } },
    { t: '借走幾根', d: '燈火 +45，但可能受到詛咒「渴光」', go: E => { E.light(45); if (E.rng.chance(.5)) E.curse('thirst'); return '剩下的蠟燭停下腳步，看著你。它們沒有眼睛，但你知道它們在看。'; } }] });

  V('chess', { name: '石之棋局', art: 'p_statue', text: '地板是棋盤，棋子和人一樣高。黑方只剩國王，白方正等著誰來走下一步。', ops: [
    { t: '替白方下完', check: { s: 'int', dc: 0, tag: 'puzzle' }, ok: E => { E.relic(2); return `三步將死。黑王脫下王冠，恭敬地遞給${E.name}。`; }, bad: E => { E.hurt(.1, 'all'); return '你讓城堡走了斜線。棋子們用行動表達了抗議。'; } },
    { t: '替黑王掩護撤退', check: { s: 'str', dc: 1, tag: 'guard' }, ok: E => { E.stat(G.get('class', E.h.cls).main, 1); E.insp(1); return '你們護著他走到棋盤邊緣。跨出去的瞬間，他變回了一個很老很老的人。「謝謝。」'; }, bad: E => { E.hurt(.18, E.hi); return '白方的騎士比看起來重得多。'; } },
    { t: '站上空著的格子', d: '當一回棋子：可能得到戰意，也可能白白燒掉燈油', go: E => { if (E.rng.chance(.5)) { E.next1('n_might'); return '某種規則流進身體裡。你知道自己可以怎麼走，以及誰該讓開。'; } E.light(-15); return '你站了好像很久。回過神時，燈油少了一截。'; } }] });

  /* ---- 連續劇情：無光者的信。每趟最多推進一封，寫進永久存檔 ---- */
  const LET = [
    ['第一封信', '「致撿到這封信的人：別急著討厭我。打破那扇窗的人是我，沒錯。但你們有沒有想過，窗的另一邊是什麼？」', '信紙是黑色的，字是光寫成的。'],
    ['第二封信', '「他們告訴你們，玫瑰花窗上有十二片花瓣，代表十二個族。數數看。再數一次。第十三個釘孔，是做什麼用的？」', '你想起聖窗中央那個從來沒有人解釋過的空洞。'],
    ['第三封信', '「守窗人是個好人。所以他才沒有告訴你們，每一次你們碎掉，回來的都不完全是同一個。問他，他會說實話。他只是在等你們問。」', '信紙邊緣有被水滴過的痕跡。'],
    ['第四封信', '「維特拉爾不是怪物。牠是窗上那幅畫本來的樣子。你們以為自己在收集碎片，其實是在一片一片拆掉牠的骨頭。」', '遠處傳來一聲像玻璃摩擦的低鳴。'],
    ['第五封信', '「第十三族沒有名字，因為名字被刮掉了。刮掉它的人，就站在窗的最上面，戴著光環。去看看鐘上最底下那一行。」', '你記得那口鐘。'],
    ['第六封信', '「我會在第四層等。別擔心，它還沒有被挖出來，但你們每下來一次，它就近一點。帶著燈來。帶很多燈。──你們的兄弟，無光者。」', '這一次，信的背面畫著一張地圖。你認得它的前三層。']
  ];
  G.LETTERS = LET;
  V('letter', { name: '黑色的信', art: 'p_lectern', w: 1.6, again: 1, /* 每次的內容都不同，不受「最近遇過」限制 */ need: run => (run.story || 0) < LET.length, text: run => { const L = LET[Math.min(LET.length - 1, run.story || 0)]; return `石臺上放著一封黑色的信，封蠟是一朵沒有花瓣的玫瑰。\n${L[1]}`; }, ops: [
    { t: '收好這封信', d: '聖窗碎片 +12，靈感 +1', go: E => { E.run.story = (E.run.story || 0) + 1; E.run.flags.letter = 1; E.shard(12); E.insp(1); return LET[E.run.story - 1][2] + '（記錄於圖鑑「信件」）'; } },
    { t: '在燈上燒掉', d: '燈火 +30，但下次還會再遇見它', go: E => { E.light(30); return '火焰是黑色的。燒完之後，灰燼自己排成了一個笑臉。'; } }] });
})(globalThis.G);
