/* 通用事件：三層都可能出現 */
(function (G) {
  'use strict';
  const V = (id, d) => G.def('event', id, d);
  const bye = (t, s) => ({ t: t || '離開', leave: 1, go: () => s || '你們不招惹麻煩，繼續往深處走。' });

  V('nameless_altar', { name: '無名聖壇', art: 'p_altar', text: '石壇的碗底刻著：「給得越多，留下越多。」', ops: [
    { t: '獻上鮮血', d: '一人失去 25% 生命，最大生命 +10', who: 1, go: E => { E.hurt(.25, E.hi); E.maxHp(10, E.hi); return `${E.name}的心跳更有力了。`; } },
    { t: '獻上金幣', d: '40 金幣換聖物', req: { gold: 40 }, use: { gold: 40 }, go: E => { E.relic(2); return '金幣融化，變成別的東西。'; } },
    { t: '誠心祈禱', d: '跪下來，把心裡的話說給碗底聽。也許有人在。', check: { s: 'wis', dc: 0, tag: 'holy' }, ok: E => { if (!E.uncurse()) E.insp(2); E.heal(.15); E.light(20); return '一隻手輕輕放在你頭上。'; }, bad: E => { E.light(-8); return '沒有回答，只有燈籠暗了一下。'; } },
    { t: '搬走石壇', d: '紮穩馬步，整座抬走。很值錢，但會受詛咒', check: { s: 'str', dc: 2, tag: 'force' }, ok: E => { E.gold(75); E.curse(); return '外層的石頭掉了，裡面是純銀的。只是你的影子多了一隻手。'; }, bad: E => { E.hurt(.18, E.hi); return '石壇沒動，你的腰動了。'; } }] });

  V('still_spring', { name: '倒映之泉', art: 'p_fountain', text: '倒影裡少了一個人。但數來數去，誰都在。', ops: [
    { t: '大口喝下', d: '捧起泉水喝個痛快，恢復生命。失敗：中毒進下一戰', check: { s: 'con', dc: -1, tag: 'endure' }, ok: E => { E.heal(.35); return '甘甜，力氣從腳底湧上來。'; }, bad: E => { E.heal(.15); E.next1('n_poison'); return '甘甜，還有點別的味道。'; } },
    { t: '裝滿空瓶', d: '得到治療藥水', go: E => { E.item('potion'); return '瓶裡映著別處的天空。'; } },
    { t: '投幣許願', d: '把錢彈進水裡。它偶爾會找零，偶爾會回應。', req: { gold: 12 }, use: { gold: 12 }, go: E => { const r = E.rng.next(); if (r < .3) { E.gold(45); return '泉水吐出找零。它數學很差。'; } if (r < .7) { E.insp(2); return '噗通。你忽然有了靈感。'; } E.next1('n_twenty'); return '噗通。正面朝上。'; } },
    { t: '找出少了的人', d: '盯著倒影，一張臉一張臉對過去。失敗：留下傷痕', check: { s: 'wis', dc: 2, tag: 'insight' }, ok: E => { E.stat('wis', 3); E.insp(2); return `少的是提燈的人。${E.name}把燈舉高，水裡的人數就對了。`; }, bad: E => { E.scar(1); return `${E.name}差點變成倒影。`; } }] });

  V('gambler', { name: '骰子賭徒', art: 'p_gambler', text: '「一局定勝負。」他笑著說，「我從不作弊──除非你也作弊。」', ops: [
    { t: '賭 30 金幣', d: '擲出 11 以上，贏得雙倍', req: { gold: 30 }, use: { gold: 30 }, check: { s: 'luck', dc: 0, flat: 11 }, ok: E => { E.gold(60, 1); return '「漂亮。」他把金幣推過來。'; }, bad: () => '「運氣而已。」他疊起你的金幣。' },
    { t: '賭一顆骰子', d: '擲出 11 以上：特殊骰 3 選 1；輸了失去一顆素骰', req: { test: r => r.dice.length > 4 && r.dice.some(d => d.type === 'plain'), text: '沒有多餘的素骰' }, check: { s: 'luck', dc: 0, flat: 11 }, ok: E => { E.dice(3, { luck: 2.5 }); return '「它們跟著贏家比較開心。」'; }, bad: E => { const i = E.run.dice.findIndex(d => d.type === 'plain'); if (i >= 0) { E.run.dice.splice(i, 1); E.out('dice', '失去一顆素骰', false); } return '「會好好待它的。」'; } },
    { t: '盜賊：換掉骰子', d: '趁他低頭數錢，換成妳袖子裡那顆。他也是老手。', req: { cls: 'rogue' }, check: { s: 'dex', dc: 0, tag: 'stealth' }, ok: E => { E.gold(70); E.die('lucky'); return '「七十年了！終於有人贏了我！」'; }, bad: E => { E.hurt(.15, E.hi); E.gold(-20); return '他用骰盅敲了妳的手。「手法不錯。罰金二十。」'; } },
    bye('婉拒', '「下次吧。你們會回來的。」')] });

  V('lost_soldier', { name: '迷途亡魂', art: 'p_lostguard', text: '穿著舊盔甲的士兵還守在這裡：「戰爭結束了嗎？沒有人來換班。」', ops: [
    { t: '告訴他結束了', d: '坐到他身邊，把後來的事慢慢說完。他未必肯信。', check: { s: 'cha', dc: -1, tag: 'insight' }, ok: E => { E.reveal(['seal', 'chest', 'camp']); E.xp(6); return '「這樣啊。」他指了路，像晨霧般散去。'; }, bad: E => { E.light(-6); return '「你在騙我。」空氣冷了一點。'; } },
    { t: '替他站一班崗', d: '恢復少許生命，燈火 -12', go: E => { E.light(-12); E.heal(.18); E.insp(1); return '你站完這一班，隊友也睡飽了。士兵已經走了，牆邊只剩幾副空盔甲。'; } },
    { t: '牧師：引渡亡魂', d: '舉起角上的燈，陪他走最後一段路。', req: { cls: 'cleric' }, check: { s: 'wis', dc: -2, tag: 'holy' }, ok: E => { E.relic(2); E.insp(1); return '士兵敬禮，留下一件東西。'; }, bad: E => { E.insp(1); return '他還沒準備好，但記住了那盞燈。'; } },
    { t: '搜他的遺物', d: '得到金幣，但會打起來', go: E => { E.gold(35); E.fight({ gid: null, note: '亡魂的怒火' }); return '「小偷！」整條走廊的盔甲都動了。'; } }] });

  V('silent_bell', { name: '沉默之鐘', art: 'p_bell', text: '沒有鐘舌的大鐘，上面刻滿了名字，最底下那行已經看不清楚了。', ops: [
    { t: '用力敲響', d: '掄起武器當鐘槌。照亮四周，但整層怪物會醒來', check: { s: 'str', dc: -1, tag: 'force' }, ok: E => { E.light(30); E.insp(2); for (const e of E.run.map ? E.run.map.ents : []) if (e.k === 'mob' && !e.done) { e.ai = 'hunt'; e.alert = 1; } E.out('horn', '怪物開始搜尋你們', false); return '噹──！光亮了，怪物也醒了。'; }, bad: E => { E.hurt(.12, E.hi); return '反震更大力。鐘依然沉默。'; } },
    { t: '貼上耳朵', d: '閉上眼，聽鐘裡還留著什麼。有些聲音不想被聽見。', check: { s: 'wis', dc: 0, tag: 'see' }, ok: E => { E.reveal(['mob', 'elite', 'trap']); E.xp(4); return `${E.name}聽見整層樓的呼吸。`; }, bad: E => { E.hurt(.08, E.hi); return '鐘裡傳來一聲尖叫。'; } },
    { t: '吟遊詩人：替它唱', d: '它少了一個音。獅子清了清喉嚨。', req: { cls: 'bard' }, check: { s: 'cha', dc: -1, tag: 'music' }, ok: E => { E.heal(.25); E.insp(2); return '獅子唱出那個音，整口鐘嗡嗡響了起來。'; }, bad: E => { E.insp(1); return '差半個音。鐘沒有評論。'; } },
    bye('不要吵醒任何東西')] });

  V('wet_library', { name: '受潮的藏書', art: 'p_lectern', text: '講臺上的書還乾著，因為有「人」一直在翻。', ops: [
    { t: '加入閱讀', d: '在那個「人」旁邊坐下，跟著一起讀。它翻頁很快。', check: { s: 'int', dc: 0, tag: 'lore' }, ok: E => { E.card('up'); return `書翻到${E.name}最需要的那章。`; }, bad: E => { E.xp(5); return '原來是食譜。還滿有意思的。'; } },
    { t: '撕幾頁帶走', d: '兩件道具，但可能受詛咒', go: E => { E.item('scrollward'); E.item('incense'); if (E.rng.chance(.35)) E.curse('hush'); return '你撕下幾頁護身的咒文，書裡還夾著一支香。書小聲地「噓」了一下。'; } },
    { t: '拿來當柴燒', d: '圍著火堆取暖，燈火 +40', go: E => { E.light(40); return '知識就是熱量。別看標題。'; } },
    { t: '法師：和「人」討論', d: '對著空椅子攤開筆記。總算有誰能跟他聊了。', req: { cls: 'wizard' }, check: { s: 'int', dc: -2, tag: 'arcane' }, ok: E => { E.stat('int', 2); E.insp(1); return '銀狼對著空氣大笑。沒人敢問。'; }, bad: E => { E.xp(6); return '他們為了一個逗號吵起來。'; } }] });

  V('judging_scale', { name: '審判天秤', art: 'p_scale', text: '天秤左盤空著，右盤堆著光：「公平是一種昂貴的東西。」', ops: [
    { t: '放上生命', d: '全隊失去 16% 生命，聖物三選一', go: E => { E.hurt(.16, 'all'); E.relic(3); return '你們一陣發冷，聖物到手。'; } },
    { t: '放上 40 金幣', d: '特殊骰三選一', req: { gold: 40 }, use: { gold: 40 }, go: E => { E.dice(3, { luck: 1.5 }); return '光裡有骰子在轉。'; } },
    { t: '放上一段回憶', d: '靈感 -2，獲得經驗', req: { insp: 2 }, use: { insp: 2 }, go: E => { E.xp(14); return '你忘了某個夏天的味道。'; } },
    { t: '偷偷用手壓', d: '假裝看風景，手指悄悄搭上左盤。失敗：受到詛咒', check: { s: 'dex', dc: 2, tag: 'lie' }, ok: E => { E.relic(2); return '天秤假裝沒看見。'; }, bad: E => { E.curse(); return '天秤沒有臉，但它在瞪你。'; } }] });

  V('broken_hero', { name: '無頭英雄像', art: 'p_headless', text: '舉劍的石像沒有頭。臺座最後一行：「他回頭了。」', ops: [
    { t: '修好他的頭', d: '在碎石堆裡找出他的臉，一塊一塊拼回去。', check: { s: 'int', dc: 0, tag: 'smith' }, ok: E => { E.card('stat'); return `石像點了點劍，為${E.name}授勳。`; }, bad: E => { E.xp(4); return '裝成別座石像的頭了。他有點困惑。'; } },
    { t: '學他的姿勢', d: '站到他旁邊，把武器舉到一樣高。小心閃到腰。', check: { s: 'str', dc: 0, tag: 'guard' }, ok: E => { E.next1('n_might'); E.xp(4); return `${E.name}學會了石像的架勢。`; }, bad: E => { E.hurt(.08, E.hi); return '抽筋了。英雄不好當。'; } },
    { t: '拿走他的劍', d: '扳開石手指。他握了這麼久，不會輕易放。', check: { s: 'str', dc: 2, tag: 'force' }, ok: E => { E.relic(2, { slot: 'hero' }); return '石手鬆開了。劍該給往前走的人。'; }, bad: E => { E.hurt(.15, E.hi); return '石像的手握得更緊了。'; } }] });

  V('caged_light', { name: '籠中之光', art: 'p_cage', text: '籠裡毛茸茸的光「啾」了一聲。鎖上寫著：危險。', ops: [
    { t: '打開籠子', d: '拿細針探進鎖孔。裡面的光也湊過來看。', check: { s: 'dex', dc: 0, tag: 'lock' }, ok: E => { E.relicId('firefly'); return '它飛了三圈，在提燈裡住下了。'; }, bad: E => { E.light(25); return '鎖斷了。它蹭蹭你的燈，飛走了。'; } },
    { t: '用鑰匙', d: '一定能打開', req: { key: 1 }, use: { key: 1 }, go: E => { E.relicId('firefly'); return '喀嗒。它決定跟你們走。'; } },
    { t: '拿食物交朋友', d: '掰一小塊，從欄杆的縫遞進去。', req: { item: 'ration', soft: 1 }, use: { item: 'ration' }, go: E => { E.relicId('firefly'); E.insp(1); return '它一口吃完，把自己擠得扁扁的，從欄杆縫裡鑽了出來。'; } },
    { t: '連籠子賣掉', d: '換金幣，但受到詛咒「渴光」', go: E => { E.gold(55); E.curse('thirst'); return '之後的路好像特別暗。'; } }] });

  V('wounded_trader', { name: '受傷的行商', art: 'p_merchant', text: '浣熊商人按著側腹：「別擔心，是別人的血……大部分是。」', ops: [
    { t: '分他藥水', d: '把瓶子塞進他手裡。他不喜歡欠人情。', req: { item: 'potion' }, use: { item: 'potion' }, go: E => { E.relic(3); E.run.flags.friend = 1; E.out('coin', '商店價格下降', true); return '「我不欠債，挑一件吧。以後一律八折。」'; } },
    { t: '替他包紮', d: '按住傷口，一圈一圈纏上繃帶。他會假裝不痛。', check: { s: 'wis', dc: 0, tag: 'heal' }, ok: E => { E.item(); E.item(); E.run.flags.friend = 1; E.out('coin', '商店價格下降', true); return '「手真巧。以後打八折。」'; }, bad: E => { E.item(); return '你把他包成了粽子。他用露出來的那隻手，塞給你一樣謝禮。'; } },
    { t: '「撿」起貨物', d: '他追不上，但會受到詛咒「貪婪之眼」', go: E => { E.gold(30); E.relic(1); E.curse('greedeye'); return '他在地上畫了個小小的記號。'; } },
    { t: '聖騎士：護送他', d: '打一場，獲勝後他會答謝', req: { cls: 'paladin' }, go: E => { E.fight({ note: '護送行商', reward: 'escort' }); return '「牠們跟著我的血來的。」'; } }] });

  V('other_self', { name: '另一個你', art: 'p_mirror', text: '鏡裡的隊伍比較年輕，每個人都在笑。', ops: [
    { t: '和倒影交換', d: '一人主屬性 +3，體質 -2', who: 1, go: E => { const m = G.get('class', E.h.cls).main; E.stat(m, 3); E.stat('con', -2); return `沒人確定這是哪個${E.name}。`; } },
    { t: '問他們的後來', d: '把手貼上鏡面，問他們後來怎麼了。也許不該問。', check: { s: 'cha', dc: 0, tag: 'insight' }, ok: E => { E.insp(2); E.xp(5); return '「你們的路比較難，也比較好。」'; }, bad: E => { E.light(-10); return '他們的笑容慢慢停住。'; } },
    { t: '打碎鏡子', d: '趁他們還在笑，用力敲下去。鏡子碎了可不認主人。', check: { s: 'str', dc: -1, tag: 'force' }, ok: E => { E.die('mirror'); return '有塊碎片正好二十個面。'; }, bad: E => { E.hurt(.12, E.hi); E.die('mirror'); return '鏡子碎了，碎片劃傷了你的手。'; } },
    bye('別開視線', '背後的腳步聲少了一組。')] });

  V('glass_tree', { name: '玻璃之樹', art: 'p_tree', text: '玻璃的樹上，結著發光的果實。', ops: [
    { t: '摘下果實', d: '踮起腳尖，挑最亮的那顆。葉子全是刀口。', check: { s: 'dex', dc: 0 }, ok: E => { E.maxHp(4); return '一人一瓣，像第一次看見的彩虹。'; }, bad: E => { E.hurt(.1, E.hi); E.heal(.15); return '手割破了，果實還是很甜。'; } },
    { t: '用聖水澆它', d: '慢慢倒在樹根上。它渴了很久。', req: { item: 'holywater', soft: 1 }, use: { item: 'holywater' }, go: E => { E.maxHp(7); E.shard(6); return '樹開滿花，每朵都是小小的聖窗。'; } },
    { t: '折根樹枝', d: '樹枝自己會發光，帶著照亮前面的路，但全隊流血進下一戰', go: E => { E.light(30); E.item('oil'); E.next1('n_bleed'); return '樹枝亮了很久，你也流血很久。樹汁聞起來像酒，你順手裝了一瓶。'; } },
    { t: '野蠻人：抱抱它', d: '布倫覺得它看起來很冷。', req: { cls: 'barbarian' }, go: E => { E.stat('con', 2, E.run.party.findIndex(h => h.cls === 'barbarian')); return '樹也抱了回去。'; } }] });

  V('old_bones', { name: '前人的遺骸', art: 'p_bones', text: '他的日記停在：「如果你讀到這裡，千萬不要──」', ops: [
    { t: '翻找行囊', d: '掀開破背包，摸摸有沒有金幣。失敗：中毒進下一戰', check: { s: 'wis', dc: -1, tag: 'see' }, ok: E => { E.gold(22); E.item(); if (E.rng.chance(.5)) E.key(1); return '他準備周全，只少了點運氣。'; }, bad: E => { E.gold(12); E.next1('n_poison'); return '有金幣，還有一窩毒蟲。'; } },
    { t: '讀完日記', d: '翻到最後一頁，看他到底叫你千萬不要什麼。', check: { s: 'int', dc: 0, tag: 'lore' }, ok: E => { E.reveal(['trap', 'elite', 'chest', 'seal']); E.xp(5); return '「──忘記帶繩子。」還附了地圖。'; }, bad: E => { E.xp(3); return '最後只剩一幅畫：很多眼睛。'; } },
    { t: '好好安葬他', d: '燈火 -8', go: E => { E.light(-8); E.insp(2); if (E.run.curses.length) E.uncurse(); return '每個人的肩膀都輕了一點。'; } }] });

  V('fate_shrine', { name: '命運祭壇', art: 'p_altar', text: '巨大的二十面骰刻滿名字，只有最上面是空白的。', ops: [
    { t: '獻上一顆骰子', d: '從骰袋移除一顆骰子', req: { test: r => r.dice.length > 4, text: '骰子太少' }, go: E => { E.cut(); E.insp(1); return '骰袋輕了，手感準了。'; } },
    { t: '複製命運', d: '25 金幣：再得一顆你最好的骰子', req: { gold: 25, test: r => r.dice.some(d => G.get('die', d.type).rar > 0), text: '沒有特殊骰' }, use: { gold: 25 }, go: E => { const L = E.run.dice.map(d => d.type).filter(t => G.get('die', t).rar > 0).sort((a, b) => G.get('die', b).rar - G.get('die', a).rar); E.die(L[0]); return '巨骰吐出一顆一樣的。'; } },
    { t: '擲大骰子', d: '把它推下祭壇，看哪一面朝上。記得站遠一點。', check: { s: 'luck', dc: 0, flat: 11 }, crit: E => { E.relic(3, { min: 3 }); E.insp(2); return '空白面朝上，浮現你們的名字。'; }, ok: E => { E.dice(3); return '壇上多了幾顆小的。'; }, bad: E => { E.hurt(.1, 'all'); return '巨骰輾過你們。字面上的意思。'; }, fumble: E => { E.curse(); E.dice(3, { luck: 3 }); return '一點。巨骰塞了點補償給你們。'; } }] });

  V('stranger_fire', { name: '營火旁的陌生人', art: 'p_camp', text: '鍋裡滾著湯，兜帽下的人說：「講個故事當飯錢。」', ops: [
    { t: '說段冒險故事', d: '挑一段最驚險的，加油添醋講給他聽。', check: { s: 'cha', dc: -1, tag: 'music' }, ok: E => { E.heal(.3); E.insp(1); return `陌生人給${E.name}續了三碗湯。`; }, bad: E => { E.heal(.15); return '他睡著了。湯還是熱的。'; } },
    { t: '安靜喝湯', d: '恢復少許生命，燈火 +10', go: E => { E.heal(.18); E.light(10); return '只有火堆劈啪作響。'; } },
    { t: '問他是誰', d: '盯著兜帽底下看。他一直不讓火光碰到臉。', check: { s: 'wis', dc: 1, tag: 'insight' }, ok: E => { E.relic(2); E.shard(5); return '他拉下兜帽，笑了笑：「我也是來找彩窗的，只是走得比較慢。這些東西給你們先用。」'; }, bad: E => { E.light(-12); return '人和湯都不見了。只有碗是真的。'; } }] });

  V('echo_well', { name: '回音井', art: 'p_pool', text: '你對井底喊「喂」。很久後，底下回了聲「來了」。', ops: [
    { t: '垂繩下去', d: '綁緊繩結，一個人慢慢往下放。', req: { item: 'rope' }, use: { item: 'rope' }, go: E => { E.gold(12); E.relic(2); return '井底有隻鸚鵡，說這裡是牠的收藏室，准你帶走一件。'; } },
    { t: '直接跳', d: '反正底下都說「來了」。希望有水。', check: { s: 'dex', dc: 1 }, ok: E => { E.dice(3); E.gold(25); return `${E.name}帶回一個布包。`; }, bad: E => { E.hurt(.22, E.hi); E.gold(25); return '井很淺。是好消息，也是壞消息。'; } },
    { t: '丟顆玻璃炸彈', d: '丟下去，摀住耳朵，看什麼會飛上來。', req: { item: 'bomb', soft: 1 }, use: { item: 'bomb' }, go: E => { E.gold(30); E.item(); E.item(); return '井底飛上來不少東西。'; } },
    { t: '跟它聊天', d: '再喊一句，等它回。它好像很久沒人陪了。', check: { s: 'cha', dc: 0, tag: 'charm' }, ok: E => { E.insp(2); E.reveal(['chest', 'shop', 'camp']); return '它知道很多事，也很寂寞。'; }, bad: E => { E.xp(3); return '它每次都改一個字，越改越傷人。'; } }] });

  V('ghost_smith', { name: '幽靈鐵匠', art: 'p_smith', text: '火花穿過鐵匠的身體。「工具和錢留下。活兒我來。」', ops: [
    { t: '精鍊技藝', d: '35 金幣：強化一個技能', req: { gold: 35 }, use: { gold: 35 }, go: E => { E.card('up'); return '他敲的是你握武器的方法。'; } },
    { t: '重鑄骰子', d: '30 金幣：素骰變鎏金骰', req: { gold: 30, test: r => r.dice.some(d => d.type === 'plain'), text: '沒有素骰' }, use: { gold: 30 }, go: E => { E.run.dice.splice(E.run.dice.findIndex(d => d.type === 'plain'), 1); E.die('gilded'); return '骰子鑲上了一道金邊。'; } },
    { t: '戰士：比試鍛打', d: '捲起袖子，站到鐵砧另一邊。他從不誇人。', req: { cls: 'fighter' }, check: { s: 'str', dc: -1, tag: 'smith' }, ok: E => { E.relic(2, { slot: 'hero', luck: 1 }); return '他把成品遞給老虎。'; }, bad: E => { E.xp(5); return '「力氣有，耐心沒有。」'; } },
    { t: '偷走鎚子', d: '等他背過身就下手。他的背後好像也長了眼睛。', check: { s: 'dex', dc: 2, tag: 'stealth' }, ok: E => { E.gold(60); return '鎚子是銀的，很值錢。他繼續敲著空氣。'; }, bad: E => { E.hurt(.2, E.hi); return '他一鎚敲在你的影子上。'; } }] });

  V('window_vision', { name: '窗之殘片', art: 'p_shard', text: '窗片裡映著好多雙手，全都疊在一起。後來，有人先把手抽了回去。', ops: [
    { t: '看清楚是誰', d: '湊近玻璃，追著那隻抽回的手往上看。光很刺眼。', check: { s: 'wis', dc: 1, tag: 'see' }, ok: E => { E.shard(10); E.xp(6); return '抽手的人低著頭，看起來比誰都捨不得。'; }, bad: E => { E.shard(5); return '光太強，你什麼也沒看清。'; } },
    { t: '敲下一角', d: '大量聖窗碎片，但燈火變暗', check: { s: 'str', dc: 0 }, ok: E => { E.shard(14); E.light(-10); return '守窗人會知道怎麼用它。'; }, bad: E => { E.hurt(.1, 'all'); E.shard(6); return '它裂得比預期更熱烈。'; } },
    { t: '把手疊上去', d: '恢復少許生命，靈感 +1', go: E => { E.heal(.2); E.insp(1); return '好像有人握了握你的手。'; } }] });

  V('three_doors', { name: '三扇門', art: 'p_threedoors', text: '左門環說：「右邊說謊。」中間的說：「我不想工作。」右邊的打了個呵欠。', ops: [
    { t: '走左門', d: '它說右邊說謊。它看起來很誠懇。', go: E => { const r = E.rng.next(); if (r < .5) { E.gold(40); return '門後是小金庫。「看吧。」'; } E.fight({ note: '門後的客人' }); return '「我又沒說我不說謊。」門環小聲說。'; } },
    { t: '走中門', d: '它不想工作，大概也懶得害你。', go: E => { E.heal(.2); return '門後是一張床。「噓，別告訴主管。」'; } },
    { t: '走右門', d: '它什麼都沒說。這算好事還是壞事？', go: E => { const r = E.rng.next(); if (r < .5) { E.relic(2); return '「我從來沒說話，怎麼說謊？」'; } E.hurt(.12, 'all', 'trap'); return '門後的牆上滿是箭孔。'; } },
    { t: '推理', d: '請三個門環把話再說一遍，慢慢說，一個一個說。', check: { s: 'int', dc: 0, tag: 'puzzle' }, ok: E => { E.relic(2); E.heal(.1); return `「誰沒說話，誰就在藏東西。」${E.name}說。`; }, bad: E => { E.insp(1); return '門環吵到你們只好離開。'; } }] });

  V('sleeping_beast', { name: '擋路的巨獸', art: 'p_furball', text: '一團比馬車還大的毛球，睡在走廊正中央。', ops: [
    { t: '從旁邊擠過', d: '縮起肚子貼著牆，從牠旁邊蹭過去。千萬別吵醒牠。', check: { s: 'dex', dc: 0, tag: 'stealth' }, ok: E => { E.item(); return `${E.name}從牠毛裡摸出一樣東西。`; }, bad: E => { E.hurt(.12, 'all'); return '牠翻了個身。只是翻了個身。'; } },
    { t: '梳理牠的毛', d: '慢慢梳開打結的毛，也許牠會睡得更熟。', check: { s: 'wis', dc: 0, tag: 'wild' }, ok: E => { E.heal(.25); E.next1('n_shield'); return '你們靠著牠睡著了，很暖。'; }, bad: E => { E.light(-10); return '牠打了個噴嚏，你們嚇得一動也不敢動。'; } },
    { t: '在耳邊大吼', d: '湊到牠耳邊，用盡全力喊「起床」。牠有起床氣嗎？', check: { s: 'cha', dc: 1, tag: 'force' }, ok: E => { E.gold(30); return '牠嘆氣挪開，底下有個錢箱。'; }, bad: E => { E.hurt(.2, E.hi); return '牠也吼了回來。'; } }] });

  V('candle_procession', { name: '燭火行列', art: 'p_lamp', text: '一排蠟燭自己在走，最短的那根跟得很吃力。', ops: [
    { t: '捧起最短的', d: '燈火 +25，靈感 +1', go: E => { E.light(25); E.insp(1); return '整排蠟燭一起亮了一下。'; } },
    { t: '跟著它們走', d: '放輕腳步，跟在隊伍最後面。它們好像知道要去哪。', check: { s: 'wis', dc: -1, tag: 'see' }, ok: E => { E.reveal(['secret', 'chest', 'seal']); return '它們在某塊磚前停了很久。'; }, bad: E => { E.light(-8); return '繞了三圈，原來它們也迷路了。'; } },
    { t: '借走幾根', d: '燈火 +45，但可能受詛咒「渴光」', go: E => { E.light(45); if (E.rng.chance(.5)) E.curse('thirst'); return '剩下的蠟燭都在看你。'; } }] });

  V('chess', { name: '石之棋局', art: 'p_chess', text: '棋子和人一樣高。黑方只剩國王，輪到白方。', ops: [
    { t: '替白方下完', d: '站到棋盤邊，走完剩下的幾步。棋子們都在看。', check: { s: 'int', dc: 0, tag: 'puzzle' }, ok: E => { E.relic(2); return `三步將死。${E.name}得到黑王的王冠。`; }, bad: E => { E.hurt(.1, 'all'); return '城堡走了斜線，棋子們很不滿。'; } },
    { t: '掩護黑王撤退', d: '舉盾擋在黑王前面。白騎士已經壓低了長槍。', check: { s: 'str', dc: 1, tag: 'guard' }, ok: E => { E.stat(G.get('class', E.h.cls).main, 1); E.insp(1); return '他變回一個很老的人：「謝謝。」'; }, bad: E => { E.hurt(.18, E.hi); return '白騎士比看起來重得多。'; } },
    { t: '站上空格', d: '可能得激昂，也可能燈火 -15', go: E => { if (E.rng.chance(.5)) { E.next1('n_might'); return '你忽然知道誰該讓開。'; } E.light(-15); return '回過神時，燈籠暗了一截。'; } }] });

  /* ---- 連續劇情：以前走過迷宮的人留下的筆記。每趟最多推進一封，寫進永久存檔 ---- */
  const LET = [
    ['第一張筆記', '「第一次進來的人記得先看燈籠，再看路。光夠的時候怎麼走都好，光不夠的時候，連自己的腳都會騙你。」', '字很醜，不過看得出來寫得很認真。'],
    ['第二張筆記', '「我是來找錢的，同行的人有的來找美，有的來找力量。走到第二天，大家找的都是同一樣東西，就是營火。」', '紙上有一圈湯漬。'],
    ['第三張筆記', '「今天遇到一隻假裝成箱子的怪物。以後看到箱子，我都會先跟它打招呼，有回話的就不要開。」', '旁邊畫了一個長牙齒的箱子。'],
    ['第四張筆記', '「聽說最裡面的彩窗會照出自己的樣子。我有點不敢去看，可是又很想知道，所以今天還是多走了一段。」', '最後一個字寫得特別用力。'],
    ['第五張筆記', '「夥伴問我為什麼一直寫筆記。我說，要是後面有人走到這裡，知道以前也有人來過，應該就不會那麼怕了。」', '走廊好像沒有剛才那麼冷了。'],
    ['第六張筆記', '「我看到了。我沒辦法告訴你那是什麼樣子，因為你看到的一定跟我不一樣。快去吧，記得先吃飽。」', '背面還有一行小字：「謝謝你讀到這裡。」']
  ];
  G.LETTERS = LET;
  V('letter', { name: '前人的筆記', art: 'p_lectern', w: 1.6, again: 1, /* 每次的內容都不同，不受「最近遇過」限制 */ need: run => (run.story || 0) < LET.length, text: run => { const L = LET[Math.min(LET.length - 1, run.story || 0)]; return `石臺上壓著一張舊筆記。\n${L[1]}`; }, ops: [
    { t: '收好筆記', icon: 'scroll', d: '聖窗碎片 +12，靈感 +1', go: E => { E.run.story = (E.run.story || 0) + 1; E.run.flags.letter = 1; E.shard(12); E.insp(1); return LET[E.run.story - 1][2] + '（收錄於圖鑑「筆記」）'; } },
    { t: '燒來取暖', d: '燈火 +30，但下次還會遇見它', go: E => { E.light(30); return '灰燼排成了一個笑臉。'; } }] });
})(globalThis.G);
