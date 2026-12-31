/* 編隊：同一組怪物、不同組合帶來不同的戰術問題。text 是遭遇時的一句話。elite:1 為菁英編隊（首位帶詞綴） */
(function (G) {
  'use strict';
  let n = 0; const add = (biome, elite) => L => L.forEach(([name, m, text, w]) => G.def('group', biome + '_' + (elite ? 'e' : 'g') + (++n), { biome, name, m: m.split(' '), text, elite, w }));
  add('crypt')([
    ['守夜的骨兵', 'skeleton skeleton', '兩具骸骨在換班，其中一具嫌對方遲到。'],
    ['空墓的主人', 'ghoul skeleton', '有東西蹲在石棺邊，啃自己的墓誌銘。'],
    ['拾荒小隊', 'goblin goblin goblin', '三隻哥布林在搶骰子，然後看見你的骰袋。'],
    ['送葬行列', 'skeleton skeleton wraith', '骨兵抬著空棺，棺材裡傳出哭聲。'],
    ['清道夫', 'cube', '走廊盡頭的空氣太亮了，還往前挪了一格。'],
    ['餓鬼宴', 'ghoul ghoul', '兩張臉從同一具屍體上抬起來，都在笑。'],
    ['盜墓賊的下場', 'goblin ghoul', '哥布林用鎖鏈拴著牠以前的老闆。'],
    ['哭牆', 'wraith skeleton', '牆上的名字一個個滲出水來。'],
    ['地下納骨堂', 'spider spider', '頭骨堆的眼窩同時亮了八次。'],
    ['方塊與寵物', 'cube goblin', '哥布林躲在凝膠後面，以為那是牠養的。'],
    ['熄燈時分', 'moth skeleton skeleton', '翅膀拍過，燈籠暗了一截，盔甲聲靠近。'],
    ['無名者', 'wraith ghoul goblin', '「借我一個名字。」她說。']
  ]);
  add('fungal')([
    ['傘下的合唱', 'myconid myconid goblin', '菌靈齊聲低鳴，哥布林的拍子打得很爛。'],
    ['絲線走廊', 'spider spider', '腳步聲慢了半拍。那不是你的。'],
    ['夜間採集', 'goblin goblin myconid', '哥布林在翻一個睡著的人的口袋：「小聲點，這個還會動。」菌靈先看到你了。'],
    ['燈下的影子', 'moth moth', '兩雙翅膀上的眼睛對準了你的燈。'],
    ['腐殖之床', 'myconid cube', '菌靈坐著的透明東西，也在看你。'],
    ['垂絲', 'spider moth', '網中的蛾，其實在替蜘蛛調角度。'],
    ['走失的礦工', 'ghoul myconid myconid', '他的礦燈還亮著，頭上多了三朵蘑菇。'],
    ['扒手的新據點', 'goblin goblin spider', '牠們把贓物掛滿蛛網，當作招牌。'],
    ['獵食的光', 'moth moth goblin', '蛾追光，哥布林追錢，都追上了你。'],
    ['大溶解', 'cube spider', '蛛網盡頭閃著水光。那不是水。'],
    ['孢子雲', 'myconid myconid myconid', '霧變綠了。千萬別在這裡打哈欠。'],
    ['母巢斥候', 'spider goblin myconid', '三種不該合作的東西，用同一個節奏呼吸。']
  ]);
  add('foundry')([
    ['爐邊的玩笑', 'imp imp hound', '兩個小鬼在賭獵犬會先咬誰。'],
    ['廢料坑', 'golem', '你以為是坍塌聲，結果它站了起來。'],
    ['夜班守衛', 'armor armor', '甲冑同時舉劍行禮，然後開戰。'],
    ['獵火', 'hound hound', '灰燼裡亮起四隻眼睛，然後是六隻。'],
    ['失敗的學徒', 'imp golem', '小鬼騎著魔像，假裝是自己造的。'],
    ['品管檢驗', 'mirror armor', '鏡子裡的你先皺眉，像是不滿意成品。'],
    ['爐心竄火', 'imp imp imp', '「三缺一！」牠們尖叫。那個一是你。'],
    ['門口的雕像', 'gargoyle hound', '獵犬對石像吠。石像吠了回去。'],
    ['鐵鎚節拍', 'golem armor', '一下，兩下。走廊跟著震動。'],
    ['煙道裡的眼睛', 'gargoyle imp imp', '牠們倒掛在煙囪裡，朝你笑。'],
    ['灰燼狼群', 'hound hound imp', '小鬼吹了聲口哨，狼群從三面圍上。'],
    ['玻璃倒影', 'mirror imp', '玻璃牆裡的隊伍，有一個人沒有倒影。']
  ]);
  add('frost')([
    ['晨禱', 'frostmonk frostmonk', '兩名修士朝你比了個噓。'],
    ['屋簷上的缺口', 'gargoyle gargoyle', '牆上少了兩尊雕像。你抬頭，後悔了。'],
    ['沒有腳印的雪', 'frostspirit frostspirit', '雪上只有你們的腳印，影子卻有五個。'],
    ['迴廊的鏡子', 'mirror frostspirit', '冰鏡裡的你在搖頭，叫你別過來。'],
    ['守門僧', 'gargoyle frostmonk', '修士敲三下木魚，石像睜開眼睛。'],
    ['凍原的甲冑', 'armor frostspirit', '結霜的甲冑裡，像有人在呼吸。'],
    ['無聲的彌撒', 'frostmonk frostmonk frostspirit', '所有人張著嘴，卻沒有聲音。包括你。'],
    ['裂鏡', 'mirror mirror', '兩面鏡子的倒影，一路延伸到你身後。'],
    ['掃雪人', 'armor frostmonk', '它掃著雪，雪下露出更多盔甲。'],
    ['冰封的走獸', 'gargoyle frostspirit', '冰柱裂開的聲音，和骨頭很像。'],
    ['守靈', 'frostmonk mirror', '他跪在鏡前懺悔，鏡裡的他在笑。'],
    ['凍誓騎士', 'armor armor frostmonk', '修士替空甲冑披上聖帶，它們便醒了。']
  ]);
  add('cathedral')([
    ['無詞的頌歌', 'chorister chorister', '歌聲沒有詞，但聽得出是你的名字。'],
    ['處刑隊', 'goldknight chorister', '黃金的腳步聲，步步踩在拍點上。'],
    ['墜落的聖像', 'seraph', '牠懸在半空，羽毛映出你做過的選擇。'],
    ['眨眼的花窗', 'roseeye chorister', '聖人全都閉上眼，中央那隻卻睜開了。'],
    ['審判席', 'seraph goldknight', '「肅靜。」斧刃替牠敲下木槌。'],
    ['告解室', 'raven chorister', '「說吧。」木格後面，有人在磨斧頭。'],
    ['彩光之下', 'roseeye goldknight', '七色光照到哪裡，哪裡就開始移動。'],
    ['雙重凝視', 'roseeye roseeye', '兩扇花窗，一左一右盯著你。'],
    ['唱詩班', 'chorister chorister goldknight', '合聲越疊越厚，像一堵推過來的牆。'],
    ['天使的葬禮', 'seraph chorister', '他們在唱安魂曲，牠卻不打算躺下。'],
    ['黑羽', 'raven raven', '一片羽毛落在你肩上。第二片帶著刃。'],
    ['聖堂衛士', 'goldknight goldknight', '兩具黃金甲冑讓出路，通往斧頭底下。']
  ]);
  add('garden')([
    ['午夜舞會', 'thorndancer thorndancer', '她們同時伸出手，手上都是刺。'],
    ['溫室', 'maneater', '聞起來像小時候的家。藤蔓壓低了你的燈。'],
    ['沉默的賓客', 'medusa', '滿園石像都在舉杯，她從中間走來。'],
    ['修枝', 'raven thorndancer', '高過他肩膀的，他一律剪掉。'],
    ['蔓生', 'maneater thorndancer', '花開了，花裡有人在跳舞。'],
    ['蛇與玫瑰', 'medusa thorndancer', '「別看她的眼睛。」一尊石像說。'],
    ['鴉棲之籬', 'raven raven', '籬笆停滿烏鴉，有兩隻拿著斧頭。'],
    ['肥沃之土', 'maneater maneater', '小徑上的白石子有牙齒。'],
    ['園丁的收藏', 'medusa maneater', '她替花澆水，花替她處理客人。'],
    ['帶刺的花窗', 'roseeye thorndancer', '玫瑰從花窗裂縫長出，花心是隻眼睛。'],
    ['處刑臺', 'raven medusa', '一個讓人站好，一個揮斧頭。'],
    ['春之祭', 'thorndancer thorndancer maneater', '花瓣像雪，全落在傷口上。']
  ]);
  add('crypt', 1)([['墓室執事', 'skeleton skeleton', '牠的盔甲亮得照見你身後站起來的東西。'], ['肉宴之主', 'ghoul goblin', '牠坐在一堆皮靴上，替自己圍上餐巾。'], ['哀悼者', 'wraith skeleton', '她哭了好久好久，走廊都蝕成她的形狀。'], ['巨型方塊', 'cube goblin', '裡頭漂著的騎士，對你眨了眨眼。'], ['飢餓雙子', 'ghoul ghoul', '牠們共用一個名字，也打算共用你。']]);
  add('fungal', 1)([['織命者', 'spider goblin', '牠的網上掛滿骰子，每顆都是 1 點。'], ['百歲傘主', 'myconid myconid', '牠的傘蓋上有座迷你森林，還亮著燈。'], ['蝕月之蛾', 'moth moth', '牠一展翅，整個洞窟都忘了光。'], ['哥布林大老', 'goblin goblin goblin', '牠轉著四顆骰子，其中兩顆是你的。'], ['深淵凝塊', 'cube spider', '牠比走廊還寬，所以走廊正在變寬。']]);
  add('foundry', 1)([['典爐長', 'golem imp', '牠的胸口是爐門，正燒著教堂長椅。'], ['百戰甲冑', 'armor armor', '盔甲上的刀痕排列整齊，像獎章。'], ['灰燼之母', 'hound hound', '她不吠。她在聽你的心跳。'], ['掉包大師', 'imp imp mirror', '「哪顆是真的？」牠手裡全是你的骰子。'], ['煙囪之王', 'gargoyle imp', '牠蹲的地方，連火都燒得很小心。']]);
  add('frost', 1)([['副院長', 'frostmonk frostspirit', '他翻開名冊，在你們名字上打勾。'], ['千面鏡', 'mirror mirror', '每片裂痕裡都有一個你，正在吵架。'], ['冰簷守望者', 'gargoyle frostmonk', '牠收攏結冰的翅膀，響得像管風琴。'], ['永凍之息', 'frostspirit frostspirit', '你呼出的白霧飄向牠，再也沒回來。'], ['冰封騎士長', 'armor frostspirit', '它單膝跪著。一站起來，地板就裂了。']]);
  add('cathedral', 1)([['大審判長', 'seraph chorister', '牠的光環缺一角，審判總是不太公平。'], ['領唱者', 'chorister chorister', '指揮棒落下，整座聖堂倒吸一口氣。'], ['萬華之眼', 'roseeye chorister', '牠的瞳孔裡，有你的七種死法。'], ['黃金行刑官', 'goldknight raven', '牠向你鞠躬，然後舉起斧頭。'], ['破曉之翼', 'seraph seraph', '兩道影子在你頭頂交疊成十字。']]);
  add('garden', 1)([['首席舞伶', 'thorndancer thorndancer', '她的裙擺掃過，連石頭都在流血。'], ['蛇后', 'medusa thorndancer', '每一條蛇都戴著小小的皇冠。'], ['百年巨口', 'maneater thorndancer', '它的花瓣印滿手印，由內往外。'], ['大典刑官', 'raven raven', '他的名單很長，今天輪到你們。'], ['凝視之庭', 'roseeye medusa', '花窗與女妖互瞪，你夾在中間。']]);
  /* 後來補的編隊一律接在最後面：編號是照順序給的，插在中間會讓舊存檔的編隊全部錯位。w 是出現的權重（沒寫就是 1）；這一組教的兩招墓王都會考，所以比較常見 */
  add('crypt')([['站崗與扒手', 'skeleton goblin', '骨兵在站崗，哥布林在打量你的骰袋。兩邊都不打算放你過去。', 2]]);
})(globalThis.G);
