/* 需要解鎖的事件包 */
(function (G) {
  'use strict';
  const V = (id, lock, d) => G.def('event', id, Object.assign({ lock, w: 1.3 }, d));
  /* ---- 迴廊傳聞 ---- */
  V('pet_shop', 'ev1', { name: '異界寵物店', art: 'p_cage', text: '籠裡有打嗝的火焰、三腳的影子和生氣的眼球。店員是一件圍裙。', ops: [
    { t: '領養火焰', d: '30 金幣：燈火 +60，得到餘燼骰', req: { gold: 30 }, use: { gold: 30 }, go: E => { E.light(60); E.die('ember'); return '它每打一次嗝，走廊就亮一下。'; } },
    { t: '跟眼球互瞪', d: '湊到籠子前，比誰先眨眼。失敗：反噬進下一戰', check: { s: 'cha', dc: 1, tag: 'charm' }, ok: E => { E.relic(2, { min: 2 }); return '它先眨了。圍裙拿出獎品。'; }, bad: E => { E.next1('n_hex'); return '它贏了，而且會記得你。'; } },
    { t: '打開所有籠子', d: '牠們可能報答你，也可能很餓', go: E => { if (E.rng.chance(.5)) { E.insp(2); E.reveal(['chest', 'seal', 'secret']); return '影子回來，畫了張地圖給你。'; } E.fight({ note: '重獲自由的寵物' }); return '自由讓牠們很餓。'; } }] });
  V('lost_luggage', 'ev1', { name: '遺失行李招領處', art: 'p_barrels', text: '有只行李箱寫著你的名字。可是你從來沒寄放過。', ops: [
    { t: '打開自己那只', d: '可能是裝備、骰子或詛咒', go: E => { const r = E.rng.next(); if (r < .4) { E.relic(2, { slot: 'hero' }); return '附紙條：「下次別忘了。──你」'; } if (r < .75) { E.dice(3); return '骰子是新的，你卻認得每道刮痕。'; } E.curse(); E.gold(50); return '裡面是一袋金幣和一面鏡子。鏡子裡的你在笑，可是你沒有笑。'; } },
    { t: '打開最貴的', d: '挑鑲金的那只撬開。有錢人通常都很小心。', check: { s: 'dex', dc: 1, tag: 'lock' }, ok: E => { E.gold(65); return '裡面全是假髮和真金幣。'; }, bad: E => { E.hurt(.14, E.hi, 'trap'); return '裡面還有貴族的捕獸夾。'; } },
    { t: '寄放東西', d: '一顆骰子換三件道具', req: { test: r => r.dice.length > 4, text: '骰子太少' }, go: E => { E.cut(); E.item(); E.item(); E.item(); return '一隻手伸出來蓋章，推來補給包。'; } }] });
  V('puppet_show', 'ev1', { name: '沒有觀眾的木偶戲', art: 'p_puppets', text: '三個木偶在演一場冒險。越看越不對勁：那就是你們。', ops: [
    { t: '看到最後', d: '找個位子坐好，看看你們的結局。越看心裡越毛。', check: { s: 'wis', dc: 0, tag: 'insight' }, ok: E => { E.reveal(['trap', 'elite', 'mob']); E.next1('n_dice'); return '木偶用嘴型說：「往左閃。」'; }, bad: E => { E.light(-14); return '中場休息時才發現，燈籠暗了一大截。'; } },
    { t: '剪斷操線', d: '順著木偶的手往上摸，剪斷線。另一頭不知道連著誰。', check: { s: 'dex', dc: 0, tag: 'trap' }, ok: E => { E.card('talent'); return '線一斷，你們都覺得輕了一點。'; }, bad: E => { E.hurt(.12, 'all'); return '線斷了，跌倒的是你們。'; } },
    { t: '上臺即興', d: '跳上舞臺，把這段改成你們想要的樣子。', check: { s: 'cha', dc: 1, tag: 'music' }, ok: E => { E.insp(3); E.gold(35); return '空蕩蕩的觀眾席掌聲如雷。'; }, bad: E => { E.insp(1); return '你忘詞了。木偶不耐煩地提詞。'; } }] });
  V('honest_box', 'ev1', { name: '誠實商店', art: 'p_barrels', text: '無人的攤子，只有道具、錢箱和告示：「自助。我相信你。」', ops: [
    { t: '照價付錢', d: '35 金幣換三件道具', req: { gold: 35 }, use: { gold: 35 }, go: E => { E.item(); E.item(); E.item(); E.insp(1); return '投錢的聲音特別清脆。'; } },
    { t: '拿了就走', d: '三件道具和箱裡的金幣，但受詛咒', go: E => { E.item(); E.item(); E.item(); E.gold(30); E.curse(E.rng.chance(.6) ? 'greedeye' : null); return '告示的字變了：「……好吧。」'; } },
    { t: '留下道具', d: '一件道具換聖物', req: { test: r => r.items.length > 0, text: '沒有道具' }, go: E => { E.give(); E.relic(2); return '「叮」，錢箱裡有你需要的東西。'; } }] });
  V('time_door', 'ev1', { name: '慢了一拍的門', art: 'p_door', text: '你推開門，看見三分鐘前的自己正要推開門。', ops: [
    { t: '警告他們', d: '揮手大喊，告訴他們等一下會發生什麼。', check: { s: 'cha', dc: 0, tag: 'insight' }, ok: E => { E.heal(.25); return '「小心左邊！」你們的傷不見了。'; }, bad: E => { E.insp(1); return '他們跟當時的你們一樣聽不懂。'; } },
    { t: '跟他們借東西', d: '編個理由，跟三分鐘前的自己借點錢。', check: { s: 'cha', dc: 1, tag: 'lie' }, ok: E => { E.gold(45); E.item(); return '難怪三分鐘前錢包變輕了。'; }, bad: E => { E.gold(-20); return '等等，被借走錢的是你們。'; } },
    { t: '交換隊友', d: '一人失去 10% 生命，隨機屬性 +3', who: 1, go: E => { E.stat(E.rng.pick(['str', 'dex', 'con', 'int', 'wis', 'cha']), 3); E.hurt(.1, E.hi); return `換來的這位${E.name}好像不太一樣。`; } }] });
  V('giant_dice', 'ev1', { name: '巨人的骰桌', art: 'p_bigdie', text: '這是巨人的桌子。一顆房子大的骰子正滾過來。', ops: [
    { t: '跑！', d: '往桌邊跑，別回頭。它滾得比看起來快。', check: { s: 'dex', dc: 0 }, ok: E => { E.xp(6); E.gold(30); return '桌邊掉下盾牌大的金幣。'; }, bad: E => { E.hurt(.15, 'all'); return '「七點。」你們躺在七裡面。'; } },
    { t: '推成二十', d: '趁它快停下來，再推最後一把。它有一棟房子重。', check: { s: 'str', dc: 2, tag: 'force' }, ok: E => { E.dice(3, { luck: 3 }); return '「二十！」巨人推來「小」獎品。'; }, bad: E => { E.hurt(.2, E.hi); return '骰子沒動。你動了，往後很遠。'; } },
    { t: '跟巨人打招呼', d: '把手圈在嘴邊，朝天花板喊一聲「你好」。', check: { s: 'cha', dc: 0, tag: 'charm' }, ok: E => { E.heal(.3); E.insp(1); return '「有小客人！」天上掉下巨大的餅乾。'; }, bad: E => { E.light(-10); return '他湊得太近，你們嚇得燈籠都暗了一截。'; } }] });

  /* ---- 窗影軼聞 ---- */
  V('blank_banner', 'ev2', { name: '空白的旗幟', art: 'p_banners', text: '牆上的旗子都繡著獸首，只有一面是空白的，看起來卻最舊。', ops: [
    { t: '摸摸針腳', d: '指尖順著針腳走，看看這裡曾經縫過什麼。', check: { s: 'wis', dc: 0, tag: 'see' }, ok: E => { E.shard(12); E.xp(6); return '圖案原來繡在背面，是一隻睡著的小獸。'; }, bad: E => { E.shard(4); return '有人花了很多時間縫它。'; } },
    { t: '縫上自己的圖案', icon: 'needle', d: '一人最大生命 +14，但留下傷痕', who: 1, go: E => { E.maxHp(14, E.hi); E.scar(1, E.hi); return `${E.name}的血暈成了陌生的獸首。`; } },
    { t: '當披風', d: '獨特聖物，但受到詛咒', go: E => { E.relicId('blankflag'); E.curse(); return '你忽然記起一首陌生的搖籃曲。'; } }] });
  V('two_keepers', 'ev2', { name: '年輕的守窗人', art: 'p_keeper', text: '玻璃裡映著以前的事。年輕的渡鴉站在花窗前面，和朋友一起笑著。', ops: [
    { t: '聽他們說什麼', d: '貼近玻璃，讀他們的嘴型。隔著玻璃，什麼都聽不到。', check: { s: 'int', dc: 0, tag: 'lore' }, ok: E => { E.shard(10); E.insp(2); return '渡鴉問他最喜歡哪一格，他指著正中央：「大家都看得見的地方。」'; }, bad: E => { E.shard(4); return '你只看懂一個詞：「吃飯」。'; } },
    { t: '敲敲玻璃', d: '恢復少許生命，燈火 +25', go: E => { E.light(25); E.heal(.12); return '年輕的渡鴉對你們比了個「噓」。'; } },
    { t: '打破記憶', d: '換金幣，但受到詛咒', go: E => { E.gold(60); E.curse(); return '你把鑲在玻璃邊的金線拆下來。碎片裡，年輕的渡鴉轉過頭看你。'; } }] });
  V('unlit_child', 'ev2', { name: '沒有影子的孩子', art: 'p_ghost', text: '孩子在玩彈珠，沒有影子。燈移開，牆上的影子還在玩。', ops: [
    { t: '陪他玩一局', d: '蹲下來，跟他要一顆彈珠。影子也讓出了位子。', check: { s: 'dex', dc: 0 }, ok: E => { E.dice(3, { luck: 1.5 }); return '「哥哥說，輸了要給東西。」'; }, bad: E => { E.insp(2); return '你輸得很慘。他拍拍你的膝蓋。'; } },
    { t: '問哥哥在哪裡', d: '小聲問他，是誰叫他在這裡等。', check: { s: 'cha', dc: 1, tag: 'insight' }, ok: E => { E.shard(14); return '「他去找光了。他說找到就會來接我。」'; }, bad: E => { E.light(-10); return '牆上的影子對你搖了搖頭。'; } },
    { t: '把光分給他', d: '燈火 -35', req: { test: r => r.light >= 35, text: '燈火不足' }, go: E => { E.light(-35); E.relic(3, { min: 2 }); return '影子走回他腳下。「好溫暖。」'; } }] });
  V('thirteenth_pew', 'ev2', { name: '角落的長椅', art: 'p_altar', text: '每張長椅都磨得發亮，只有角落那張還像新的，坐墊卻有個凹痕。', ops: [
    { t: '坐上去', d: '可能獲得成長，或受到詛咒', go: E => { const r = E.rng.next(); if (r < .6) { E.card('level'); E.shard(6); return '「好久沒有人坐我旁邊了。」'; } E.curse(); E.shard(12); return '有人已經坐在那裡了。'; } },
    { t: '檢查椅子底下', d: '趴到地上，摸摸看椅子底下藏了什麼。', check: { s: 'wis', dc: 0, tag: 'see' }, ok: E => { E.key(1); E.relic(2); return '底下黏著一把鑰匙，旁邊還有一包忘了帶走的東西。'; }, bad: E => { E.xp(5); return '只有一塊不知道黏了多久的口香糖。'; } },
    { t: '替那個人禱告', d: '不知道他的名字，就說一聲「願你平安」。', check: { s: 'wis', dc: 1, tag: 'holy' }, ok: E => { E.heal(.3); E.light(20); while (E.uncurse()); return '好像有人在很遠的地方輕輕說了聲謝謝，心裡踏實多了。'; }, bad: E => { E.insp(1); return '所有長椅同時嘎吱作響。'; } }] });
  V('lightless_smith', 'ev2', { name: '黑玻璃工匠', art: 'p_smith', text: '他把黑玻璃玫瑰一朵朵敲碎。「那個顏色，我怎麼樣都想不起來。」', ops: [
    { t: '描述那個顏色', d: '閉上眼想一想，再把那個顏色說給他聽。', check: { s: 'cha', dc: 0, tag: 'insight' }, ok: E => { E.relic(3, { min: 2 }); return '「啊，原來是體溫的顏色。」他把架上的作品推過來，讓你挑一件。'; }, bad: E => { E.insp(1); return '你們同意：語言真不夠用。'; } },
    { t: '請他做黑玻璃骰', d: '得到虛空骰，燈火 -20', go: E => { E.die('void'); E.light(-20); return '燈光包進黑玻璃，握著很燙。'; } },
    { t: '偷一朵玫瑰', d: '他敲得很專心。少了旁邊那朵，應該不會發現。', check: { s: 'dex', dc: 1, tag: 'stealth' }, ok: E => { E.die('rose'); E.gold(25); return '「拿去吧。反正也不對。」'; }, bad: E => { E.hurt(.16, E.hi); return '玫瑰碎了。他輕輕替你挑出碎片。'; } }] });
  V('missing_piece', 'ev2', { name: '花窗上的破洞', art: 'p_shard', text: '牆上的小花窗破了一個洞。你伸手進去，摸到另一隻手。', ops: [
    { t: '握住那隻手', d: '大量聖窗碎片，但全隊失去 12% 生命', go: E => { E.shard(16); E.hurt(.12, 'all'); return '他握得很緊，過了很久才鬆開。'; } },
    { t: '遞出靈感', d: '靈感 -2', req: { insp: 2 }, use: { insp: 2 }, go: E => { E.relic(2, { min: 3 }); return '那隻手把東西放進你掌心。'; } },
    { t: '往洞裡看', d: '把眼睛湊上去。另一邊好像也有光。', check: { s: 'int', dc: 1, tag: 'occult' }, ok: E => { E.shard(10); E.card('up'); return '另一邊也有人提著燈，正好往你這裡看。'; }, bad: E => { E.light(-15); E.shard(5); return '有隻眼睛也正湊過來看。'; } }] });
  G.def('relic', 'blankflag', { name: '無名之旗', icon: 'cloak', c: '#d8d0e8', rar: 3, nodrop: 1, desc: '每場戰鬥第一回合，1 點全部視為 20 點。', hooks: { roundStart(C) { if (C.round === 1) for (const d of C.dice) if (d.face === 1) C.setFace(d, 20); } } });
})(globalThis.G);
