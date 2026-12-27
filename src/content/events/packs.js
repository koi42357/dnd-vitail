/* 需要解鎖的事件包 */
(function (G) {
  'use strict';
  const V = (id, lock, d) => G.def('event', id, Object.assign({ lock, w: 1.3 }, d));
  /* ---- 迴廊傳聞 ---- */
  V('pet_shop', 'ev1', { name: '深淵寵物店', art: 'p_cage', text: '籠子裡關著各式各樣的東西：會打嗝的火焰、三隻腳的影子、一顆很生氣的眼球。店員是空的，只有一件圍裙自己在走動。', ops: [
    { t: '領養打嗝的火焰', d: '30 金幣：燈火 +60 並獲得餘燼骰', req: { gold: 30 }, use: { gold: 30 }, go: E => { E.light(60); E.die('ember'); return '它一路上都在打嗝。每打一次，走廊就亮一下。'; } },
    { t: '跟眼球互瞪', d: '失敗會帶著厄咒進入下一戰', check: { s: 'cha', dc: 1, tag: 'charm' }, ok: E => { E.relic(2, { min: 2 }); return '它先眨了。圍裙鼓起掌來，從櫃臺底下拿出獎品。'; }, bad: E => { E.next1('n_hex'); return '它贏了，而且會記得你。'; } },
    { t: '把籠子全部打開', d: '自由！牠們可能會報答你，也可能很餓', go: E => { if (E.rng.chance(.5)) { E.insp(2); E.reveal(['chest', 'seal', 'secret']); return '牠們四散而去。過了一會兒，影子回來了，畫了一張地圖給你。'; } E.fight({ note: '重獲自由的寵物' }); return '自由的滋味讓牠們很餓。'; } }] });
  V('lost_luggage', 'ev1', { name: '遺失行李招領處', art: 'p_barrels', text: '堆積如山的行李箱，每一只都貼著名牌。你在最底下看見一只寫著自己名字的箱子，可是你從來沒有寄放過。', ops: [
    { t: '打開寫著自己名字的', d: '可能是裝備、骰子，或是一個詛咒', go: E => { const r = E.rng.next(); if (r < .4) { E.relic(2, { slot: 'hero' }); return '裡面是一件完全合身的裝備，和一張紙條：「下次別忘了。──你」'; } if (r < .75) { E.dice(3); return '裡面是一袋磨損的骰子。你認得每一道刮痕，雖然它們明明是新的。'; } E.curse(); E.gold(50); return '裡面是一面鏡子，和鏡子裡的你。鏡子裡的你鬆了一口氣。'; } },
    { t: '打開最貴的那只', check: { s: 'dex', dc: 1, tag: 'lock' }, ok: E => { E.gold(65); return '貴族的箱子裡全是假髮和真金幣。'; }, bad: E => { E.hurt(.14, E.hi, 'trap'); return '貴族的箱子裡還有貴族的捕獸夾。'; } },
    { t: '寄放一件東西', d: '寄放一顆骰子，換回三件道具', req: { test: r => r.dice.length > 4, text: '骰子太少' }, go: E => { E.cut(); E.item(); E.item(); E.item(); return '櫃臺後面伸出一隻手，蓋了章，推過來一個補給包。'; } }] });
  V('puppet_show', 'ev1', { name: '沒有觀眾的木偶戲', art: 'p_door', text: '小舞臺上，三個木偶正在演出一場冒險。你越看越不對勁：那三個木偶，就是你們。', ops: [
    { t: '看到最後', check: { s: 'wis', dc: 0, tag: 'insight' }, ok: E => { E.reveal(['trap', 'elite', 'mob']); E.next1('n_dice'); return '戲演到你們推開首領的門。木偶轉過頭，用嘴型說了三個字：「往左閃。」'; }, bad: E => { E.light(-14); return '戲很長。中場休息時，你們發現燈油少了一大截。'; } },
    { t: '剪斷操線', check: { s: 'dex', dc: 0, tag: 'trap' }, ok: E => { E.card('talent'); return '線斷的那一刻，你們每個人都覺得身體輕了一點。好像有什麼一直拉著的東西，鬆開了。'; }, bad: E => { E.hurt(.12, 'all'); return '你剪斷了木偶的線。然後你們一起跌倒了。'; } },
    { t: '上臺即興演出', check: { s: 'cha', dc: 1, tag: 'music' }, ok: E => { E.insp(3); E.gold(35); return '空蕩蕩的觀眾席傳來如雷的掌聲，還有錢幣落地的聲音。'; }, bad: E => { E.insp(1); return '你忘詞了。木偶替你提詞，語氣有點不耐煩。'; } }] });
  V('honest_box', 'ev1', { name: '誠實商店', art: 'p_barrels', text: '一張無人看管的攤子，上面擺著道具和一只錢箱。告示寫著：「自助。我相信你。」底下的字比較小：「真的。」', ops: [
    { t: '照價付錢', d: '35 金幣：道具三件', req: { gold: 35 }, use: { gold: 35 }, go: E => { E.item(); E.item(); E.item(); E.insp(1); return '投錢的聲音特別清脆。不知道為什麼，心情很好。'; } },
    { t: '拿了就走', d: '三件道具與箱裡的金幣，但會受到詛咒', go: E => { E.item(); E.item(); E.item(); E.gold(30); E.curse(E.rng.chance(.6) ? 'greedeye' : null); return '告示上的字慢慢變了：「……好吧。」'; } },
    { t: '留下多餘的東西', d: '留下一件道具，換取聖物', req: { test: r => r.items.length > 0, text: '沒有道具' }, go: E => { E.give(); E.relic(2); return '你轉身時，背後傳來「叮」的一聲。錢箱打開了，裡面有你需要的東西。'; } }] });
  V('time_door', 'ev1', { name: '慢了一拍的門', art: 'p_door', text: '你推開門，看見三分鐘前的自己正要推開門。他們也看見你們了，表情和你們當時一模一樣。', ops: [
    { t: '警告他們', check: { s: 'cha', dc: 0, tag: 'insight' }, ok: E => { E.heal(.25); return '「小心左邊那塊石板！」說完，你們身上三分鐘前的傷就不見了。'; }, bad: E => { E.insp(1); return '他們跟你們當時一樣，完全聽不懂。'; } },
    { t: '跟他們借東西', check: { s: 'cha', dc: 1, tag: 'lie' }, ok: E => { E.gold(45); E.item(); return '你們猶豫了一下，還是借了。你想起來了，難怪三分鐘前錢包變輕了。'; }, bad: E => { E.gold(-20); return '等等，是三分鐘前的你們跟現在的你們借走了錢。'; } },
    { t: '交換一位隊友', d: '那位英雄失去 10% 生命，隨機一項屬性 +3', who: 1, go: E => { E.stat(E.rng.pick(['str', 'dex', 'con', 'int', 'wis', 'cha']), 3); E.hurt(.1, E.hi); return `兩個${E.name}擦身而過，互相點了點頭。換來的這一位，好像哪裡不太一樣。`; } }] });
  V('giant_dice', 'ev1', { name: '巨人的骰桌', art: 'p_pool', text: '你們走在一張巨大的絨布桌上。遠方傳來雷鳴般的笑聲，一顆房子大小的骰子正朝你們滾過來。', ops: [
    { t: '跑！', check: { s: 'dex', dc: 0 }, ok: E => { E.xp(6); E.gold(30); return '骰子擦著尾巴滾過去。桌邊掉下幾枚盾牌大小的金幣，你們合力推走了一枚。'; }, bad: E => { E.hurt(.15, 'all'); return '「七點，」巨人失望地說。你們躺在數字七裡面。'; } },
    { t: '用力把它推成二十', check: { s: 'str', dc: 2, tag: 'force' }, ok: E => { E.dice(3, { luck: 3 }); return '「二十！」整個天花板都在歡呼。巨人用小指頭推過來一堆「小」獎品。'; }, bad: E => { E.hurt(.2, E.hi); return '骰子不為所動，但是推的人動了，往後動了很遠。'; } },
    { t: '抬頭跟巨人打招呼', check: { s: 'cha', dc: 0, tag: 'charm' }, ok: E => { E.heal(.3); E.insp(1); return '「唉呀，有小客人！」一塊餅乾從天而降，大小夠你們吃三天。'; }, bad: E => { E.light(-10); return '巨人湊近看。他的呼吸把燈吹熄了一半。'; } }] });

  /* ---- 第十三族 ---- */
  V('blank_banner', 'ev2', { name: '空白的旗幟', art: 'p_statue', text: '十二面旗幟掛在牆上，各繡著一族的獸首。第十三面是空白的，但布料比其他的都舊，被縫補過很多次。', ops: [
    { t: '摸摸那些針腳', check: { s: 'wis', dc: 0, tag: 'see' }, ok: E => { E.shard(12); E.xp(6); return '圖案不是被拆掉的，是被人一針一針、很小心地藏到背面去的。藏它的人在哭。'; }, bad: E => { E.shard(4); return '針腳很密。你只感覺到有人花了很多時間。'; } },
    { t: '把自己的族徽縫上去', d: '那位英雄最大生命 +14，但會留下傷痕', who: 1, go: E => { E.maxHp(14, E.hi); E.scar(1, E.hi); return `${E.name}扎破了手指，血在布上暈開，慢慢變成一個陌生的獸首。牠看起來很高興。`; } },
    { t: '取下來當披風', d: '獨一無二的聖物，但會受到詛咒', go: E => { E.relicId('blankflag'); E.curse(); return '披上去的瞬間，你忽然記起一首從來沒聽過的搖籃曲。'; } }] });
  V('two_keepers', 'ev2', { name: '年輕的守窗人', art: 'p_keeper', text: '一段凝固在玻璃裡的記憶：年輕的渡鴉站在完整的花窗前，身旁有個看不清臉的人。兩個人笑得很開心。', ops: [
    { t: '聽他們在說什麼', check: { s: 'int', dc: 0, tag: 'lore' }, ok: E => { E.shard(10); E.insp(2); return '「等窗做好了，你要把自己放在哪一格？」渡鴉問。那個人指著正中央：「放在大家都看得見的地方。」'; }, bad: E => { E.shard(4); return '聲音像隔著水。你只聽懂了一個詞：「弟弟」。'; } },
    { t: '敲敲玻璃', d: '恢復少許生命，燈火 +25', go: E => { E.light(25); E.heal(.12); return '年輕的渡鴉轉過頭，看見了你們。他愣了一下，然後對你們比了個「噓」。'; } },
    { t: '打破這段記憶', d: '換得金幣，但會受到詛咒', go: E => { E.gold(60); E.curse(); return '碎片落地之前，那個看不清臉的人終於轉了過來。你希望自己沒有看見。'; } }] });
  V('unlit_child', 'ev2', { name: '沒有影子的孩子', art: 'p_ghost', text: '一個孩子坐在路邊玩彈珠。燈光照過去，他沒有影子；燈移開，影子卻留在牆上，也在玩彈珠。', ops: [
    { t: '陪他玩一局', check: { s: 'dex', dc: 0 }, ok: E => { E.dice(3, { luck: 1.5 }); return '他輸了，卻笑得很開心。「哥哥說，輸了要給人家東西。」他掏出口袋裡最漂亮的幾顆。'; }, bad: E => { E.insp(2); return '你輸得很慘。他安慰地拍拍你的膝蓋。'; } },
    { t: '問他哥哥在哪裡', check: { s: 'cha', dc: 1, tag: 'insight' }, ok: E => { E.shard(14); return '他指著下面。「在最下面。他說他在挖一扇窗，挖好了就來接我。」'; }, bad: E => { E.light(-10); return '他低下頭繼續玩彈珠。牆上的影子對你搖了搖頭。'; } },
    { t: '把燈留給他', d: '燈火 -35', req: { test: r => r.light >= 35, text: '燈火不足' }, go: E => { E.light(-35); E.relic(3, { min: 2 }); return '他抱著燈，影子慢慢從牆上走回他腳下。「謝謝，」他說，「好溫暖。」'; } }] });
  V('thirteenth_pew', 'ev2', { name: '第十三張長椅', art: 'p_altar', text: '禮拜堂裡有十三張長椅。前十二張的扶手都磨得發亮，最後一張像新的一樣，坐墊上卻有人坐過的凹痕。', ops: [
    { t: '坐上去', d: '可能獲得成長，也可能受到詛咒', go: E => { const r = E.rng.next(); if (r < .6) { E.card('level'); E.shard(6); return '有人在你旁邊坐下，嘆了口氣：「你是三百年來第一個。」'; } E.curse(); E.shard(12); return '有人已經坐在那裡了。'; } },
    { t: '檢查椅子底下', check: { s: 'wis', dc: 0, tag: 'see' }, ok: E => { E.key(1); E.relic(2); return '底下用小刀刻著兩個名字，其中一個是「渡鴉」。刻痕裡藏著一個小盒子。'; }, bad: E => { E.xp(5); return '底下黏著三百年前的口香糖。歷史真是無所不在。'; } },
    { t: '替那個人禱告', check: { s: 'wis', dc: 1, tag: 'holy' }, ok: E => { E.heal(.3); while (E.uncurse()); return '你不知道他的名字，所以就說了「那個人」。有某個地方，某個人停下了鏟子。'; }, bad: E => { E.insp(1); return '禱告詞說到一半，十二張長椅同時發出嘎吱聲。'; } }] });
  V('lightless_smith', 'ev2', { name: '無光的工匠', art: 'p_smith', text: '他把黑色的玻璃吹成一朵朵玫瑰，再一朵朵敲碎。「不對，」他喃喃自語，「中間那一片的顏色，我怎麼都想不起來。」', ops: [
    { t: '描述你記得的顏色', check: { s: 'cha', dc: 0, tag: 'insight' }, ok: E => { E.relic(3, { min: 2 }); return '他聽著聽著就停下了手。「啊，」他說，「原來是體溫的顏色。」'; }, bad: E => { E.insp(1); return '你形容了很久，最後兩個人都同意：語言真是不夠用。'; } },
    { t: '請他打造黑玻璃骰', d: '獲得虛空骰，燈火 -20', go: E => { E.die('void'); E.light(-20); return '他從你的燈裡抽走一縷光，包進玻璃裡。骰子是黑的，握在手裡卻很燙。'; } },
    { t: '偷走一朵玫瑰', check: { s: 'dex', dc: 1, tag: 'stealth' }, ok: E => { E.die('rose'); E.gold(25); return '他背對著你說：「拿去吧。反正也不對。」'; }, bad: E => { E.hurt(.16, E.hi); return '玫瑰在你手裡碎了。他幫你把碎片一片一片挑出來，動作很輕。'; } }] });
  V('missing_piece', 'ev2', { name: '中央的空洞', art: 'p_shard', text: '牆上有一扇小小的、完整的玫瑰花窗，是真窗的模型。你伸手去摸正中央，手指穿了過去，摸到另一隻手的手指。', ops: [
    { t: '握住那隻手', d: '大量聖窗碎片，但全隊失去 12% 生命', go: E => { E.shard(16); E.hurt(.12, 'all'); return '很冷。對方也握緊了，像溺水的人抓住繩子。過了很久，他先鬆開了。'; } },
    { t: '把靈感遞過去', d: '靈感 -2', req: { insp: 2 }, use: { insp: 2 }, go: E => { E.relic(2, { min: 3 }); return '那隻手愣了一下，把某個東西放進你掌心，再把你的手指一根根合上。'; } },
    { t: '透過洞往裡看', check: { s: 'int', dc: 1, tag: 'occult' }, ok: E => { E.shard(10); E.card('up'); return '另一邊也有一座大教堂，也有一扇破掉的窗，也有三個人正往下走。他們也在看你。'; }, bad: E => { E.light(-15); E.shard(5); return '有一隻眼睛也正湊過來看。你們同時嚇了一跳。'; } }] });
  G.def('relic', 'blankflag', { name: '無名之旗', icon: 'cloak', c: '#d8d0e8', rar: 3, nodrop: 1, desc: '每場戰鬥第一回合，你的 1 點全部視為 20 點。', hooks: { roundStart(C) { if (C.round === 1) for (const d of C.dice) if (d.face === 1) C.setFace(d, 20); } } });
})(globalThis.G);
