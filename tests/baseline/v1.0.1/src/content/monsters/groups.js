/* 編隊：同一組怪物、不同組合帶來不同的戰術問題。text 是遭遇時的一句話。elite:1 為菁英編隊（首位帶詞綴） */
(function (G) {
  'use strict';
  let n = 0; const add = (biome, elite) => L => L.forEach(([name, m, text]) => G.def('group', biome + '_' + (elite ? 'e' : 'g') + (++n), { biome, name, m: m.split(' '), text, elite }));
  add('crypt')([
    ['守夜的骨兵', 'skeleton skeleton', '兩具骸骨仍在換班。其中一具的手勢，明顯是在嫌對方遲到。'],
    ['空墓的主人', 'ghoul skeleton', '石棺被從裡面推開。有東西蹲在邊上啃自己的墓誌銘。'],
    ['拾荒小隊', 'goblin goblin goblin', '三隻哥布林正在為一顆骰子爭吵，然後牠們同時看見了你的骰袋。'],
    ['送葬行列', 'skeleton skeleton wraith', '骨兵抬著空棺緩緩走來，女人的哭聲從棺材裡傳出。'],
    ['清道夫', 'cube', '走廊盡頭的空氣有點太亮、太乾淨了。然後它往前挪了一格。'],
    ['餓鬼宴', 'ghoul ghoul', '兩張臉從同一具屍體上抬起來，嘴角掛著同樣的笑。'],
    ['盜墓賊的下場', 'goblin ghoul', '哥布林拉著鎖鏈，鎖鏈另一頭拴著牠以前的老闆。'],
    ['哭牆', 'wraith skeleton', '牆上的名字一個接一個滲出水來。'],
    ['地下納骨堂', 'spider spider', '頭骨堆裡的眼窩同時亮了八次。'],
    ['方塊與寵物', 'cube goblin', '哥布林躲在凝膠後面丟石頭，牠似乎以為那東西是牠養的。'],
    ['熄燈時分', 'moth skeleton skeleton', '翅膀拍過，火把矮了一截，骨兵的盔甲聲從黑暗中靠近。'],
    ['無名者', 'wraith ghoul goblin', '「借我一個名字。」她說。她的同伴們已經不需要名字了。']
  ]);
  add('fungal')([
    ['傘下的合唱', 'myconid myconid goblin', '菌靈搖擺著齊聲低鳴。哥布林在旁邊打拍子，打得很爛。'],
    ['絲線走廊', 'spider spider', '你聽見自己的腳步聲慢了半拍，才發現那是別人的。'],
    ['夜間採集', 'goblin goblin myconid', '哥布林揹著籃子採蘑菇，其中一朵蘑菇跳下來擋在前面。'],
    ['燈下的影子', 'moth moth', '兩雙翅膀上的眼睛對準了你的燈。'],
    ['腐殖之床', 'myconid cube', '菌靈坐在一塊透明的東西上。那塊東西也在看你。'],
    ['垂絲', 'spider moth', '蛾在網中掙扎。走近才發現，牠是在替蜘蛛調整角度。'],
    ['走失的礦工', 'ghoul myconid myconid', '他的礦燈還亮著，只是頭上長出了三朵新的帽子。'],
    ['扒手的新據點', 'goblin goblin spider', '牠們在蛛網上掛滿偷來的東西，當作招牌。'],
    ['獵食的光', 'moth moth goblin', '蛾群追著光，哥布林追著錢，兩邊都把你當成目標。'],
    ['大溶解', 'cube spider', '蛛網盡頭閃著水光。那不是水。'],
    ['孢子雲', 'myconid myconid myconid', '霧變成綠色時，你想起老人說過：不要在這裡打哈欠。'],
    ['母巢斥候', 'spider goblin myconid', '三種絕對不該合作的東西，正以同一個節奏呼吸。']
  ]);
  add('foundry')([
    ['爐邊的玩笑', 'imp imp hound', '兩個小鬼在賭獵犬會先咬哪一個人。'],
    ['廢料坑', 'golem', '你以為是坍塌聲。它站起來之後你才知道什麼叫坍塌。'],
    ['夜班守衛', 'armor armor', '甲冑同時舉劍行禮。禮畢之後就是開戰。'],
    ['獵火', 'hound hound', '灰燼裡亮起四隻眼睛，然後是六隻。你希望自己數錯了。'],
    ['失敗的學徒', 'imp golem', '小鬼騎在魔像肩上，假裝那是自己造的。'],
    ['品管檢驗', 'mirror armor', '鏡子裡的你先皺起眉頭，似乎對成品不太滿意。'],
    ['爐心竄火', 'imp imp imp', '「三缺一！」牠們尖叫。你發現牠們說的一是指你。'],
    ['門口的雕像', 'gargoyle hound', '獵犬對著石像吠。石像吠了回去。'],
    ['鐵鎚節拍', 'golem armor', '一下，兩下。整條走廊的節奏都不是你決定的。'],
    ['煙道裡的眼睛', 'gargoyle imp imp', '煤灰簌簌落下，牠們從煙囪倒掛著朝你笑。'],
    ['灰燼狼群', 'hound hound imp', '小鬼吹了聲口哨，狼群從三面圍上來。'],
    ['玻璃倒影', 'mirror imp', '玻璃牆裡站著另一支隊伍。你們之中有人沒有倒影。']
  ]);
  add('frost')([
    ['晨禱', 'frostmonk frostmonk', '兩名修士朝你舉起一根手指，貼在早已凍裂的嘴唇上。'],
    ['屋簷上的缺口', 'gargoyle gargoyle', '牆上少了兩尊雕像。你抬頭，然後後悔抬頭。'],
    ['沒有腳印的雪', 'frostspirit frostspirit', '雪地上只有你們的腳印，但你數到了五個人的影子。'],
    ['迴廊的鏡子', 'mirror frostspirit', '冰鏡裡的你正在搖頭，叫你不要過來。'],
    ['守門僧', 'gargoyle frostmonk', '修士敲了三下木魚，石像睜開眼睛。'],
    ['凍原的甲冑', 'armor frostspirit', '甲冑的縫隙裡結滿冰霜，像有人在裡面呼吸。'],
    ['無聲的彌撒', 'frostmonk frostmonk frostspirit', '所有人都張著嘴，沒有人發出聲音。包括剛才還在說話的你。'],
    ['裂鏡', 'mirror mirror', '兩面鏡子互相照映，倒影一路延伸到你身後。'],
    ['掃雪人', 'armor frostmonk', '它一下一下掃著雪，掃過的地方露出更多盔甲。'],
    ['冰封的走獸', 'gargoyle frostspirit', '冰柱裂開的聲音，和骨頭很像。'],
    ['守靈', 'frostmonk mirror', '他跪在鏡前懺悔，而鏡子裡的他正在笑。'],
    ['凍誓騎士', 'armor armor frostmonk', '修士替兩副空甲冑披上聖帶，它們於是相信自己還活著。']
  ]);
  add('cathedral')([
    ['無詞的頌歌', 'chorister chorister', '歌聲沒有詞，但你聽得出來那是你的名字。'],
    ['處刑隊', 'goldknight chorister', '黃金的腳步聲踩在拍點上，每一步都正好是一個小節。'],
    ['墜落的聖像', 'seraph', '牠懸在半空，翅膀的每一片羽毛都映出一個你做過的選擇。'],
    ['眨眼的花窗', 'roseeye chorister', '花窗上所有聖人同時閉上眼，中央那隻卻睜開了。'],
    ['審判席', 'seraph goldknight', '「肅靜。」牠說。金色的斧刃替牠敲下木槌。'],
    ['告解室', 'raven chorister', '「說吧。」隔著木格，有人在磨斧頭。'],
    ['彩光之下', 'roseeye goldknight', '七色光掃過甲冑，照到哪裡，哪裡就開始移動。'],
    ['雙重凝視', 'roseeye roseeye', '兩扇花窗，一左一右。你忽然懂了被兩面鏡子夾住的蟲。'],
    ['唱詩班', 'chorister chorister goldknight', '合聲越疊越厚，厚得像一堵正在往前推的牆。'],
    ['天使的葬禮', 'seraph chorister', '他們在替牠唱安魂曲，牠卻還沒有打算躺下。'],
    ['黑羽', 'raven raven', '一片羽毛落在你肩上。第二片落下時帶著刃。'],
    ['聖堂衛士', 'goldknight goldknight', '兩具黃金甲冑讓出一條路。那條路只通往斧頭底下。']
  ]);
  add('garden')([
    ['午夜舞會', 'thorndancer thorndancer', '她們同時向你伸出手。你只有兩隻手，她們有很多刺。'],
    ['溫室', 'maneater', '空氣聞起來像你小時候的家。藤蔓輕輕把你的燈往下壓。'],
    ['沉默的賓客', 'medusa', '滿園的石像都朝著同一個方向舉杯。她從他們中間走來。'],
    ['修枝', 'raven thorndancer', '他修剪花園的方式很俐落：高過肩膀的，一律剪掉。'],
    ['蔓生', 'maneater thorndancer', '花開了，花裡有人在跳舞。'],
    ['蛇與玫瑰', 'medusa thorndancer', '「別看她的眼睛。」有人提醒你。說話的是一尊石像。'],
    ['鴉棲之籬', 'raven raven', '籬笆上停滿烏鴉，中間兩隻特別高，而且拿著斧頭。'],
    ['肥沃之土', 'maneater maneater', '你發現小徑上的白石子有牙齒。'],
    ['園丁的收藏', 'medusa maneater', '她替花澆水，花替她處理不夠安靜的客人。'],
    ['帶刺的花窗', 'roseeye thorndancer', '玫瑰從花窗的裂縫裡長出來，花心是一隻眼睛。'],
    ['處刑臺', 'raven medusa', '一個負責讓人站好，一個負責斧頭。'],
    ['春之祭', 'thorndancer thorndancer maneater', '花瓣像雪一樣落下，落在傷口上，一片都沒有浪費。']
  ]);
  add('crypt', 1)([['墓室執事', 'skeleton skeleton', '牠的盔甲擦得很亮，亮得能照見你身後那些正在站起來的東西。'], ['肉宴之主', 'ghoul goblin', '牠坐在一堆皮靴上，慢條斯理地替自己圍上餐巾。'], ['哀悼者', 'wraith skeleton', '她哭了三百年，眼淚把整條走廊都侵蝕成了她的形狀。'], ['巨型方塊', 'cube goblin', '裡頭漂著一整套騎士甲冑。甲冑裡的騎士對你眨了眨眼。'], ['飢餓雙子', 'ghoul ghoul', '牠們共用一個名字，也打算共用你。']]);
  add('fungal', 1)([['織命者', 'spider goblin', '牠的網上掛著骰子，每一顆都停在 1 點。'], ['百歲傘主', 'myconid myconid', '牠的傘蓋上長著一整座迷你森林，森林裡有燈火。'], ['蝕月之蛾', 'moth moth', '牠展開翅膀的瞬間，整個洞窟都忘了什麼是光。'], ['哥布林大老', 'goblin goblin goblin', '牠戴著三頂王冠，手上轉著四顆骰子，其中兩顆是你的。'], ['深淵凝塊', 'cube spider', '牠比走廊還寬，所以走廊正在變寬。']]);
  add('foundry', 1)([['典爐長', 'golem imp', '牠的胸口是一扇爐門，裡頭燒的是一整套教堂長椅。'], ['百戰甲冑', 'armor armor', '盔甲上的刀痕排列整齊，像獎章。'], ['灰燼之母', 'hound hound', '她不吠。她讓孩子們先聽你的心跳。'], ['掉包大師', 'imp imp mirror', '「猜猜哪一顆是真的？」牠攤開手，手心有六顆你的骰子。'], ['煙囪之王', 'gargoyle imp', '牠蹲踞的地方，連火焰都燒得很小心。']]);
  add('frost', 1)([['副院長', 'frostmonk frostspirit', '他翻開名冊，在你們的名字上一一打勾。'], ['千面鏡', 'mirror mirror', '每一片裂痕裡都有一個你，而他們彼此並不同意該怎麼處理你。'], ['冰簷守望者', 'gargoyle frostmonk', '牠的翅膀結滿冰柱，收攏時發出管風琴般的聲音。'], ['永凍之息', 'frostspirit frostspirit', '你呼出的白霧飄向牠，再也沒有回來。'], ['冰封騎士長', 'armor frostspirit', '它單膝跪地，像在祈禱。它站起來時，地板跟著裂開。']]);
  add('cathedral', 1)([['大審判長', 'seraph chorister', '牠的光環缺了一角，於是審判總是不太公平。'], ['領唱者', 'chorister chorister', '指揮棒落下。整座聖堂替牠倒吸一口氣。'], ['萬華之眼', 'roseeye chorister', '你在牠的瞳孔裡看見七種死法，每一種都很漂亮。'], ['黃金行刑官', 'goldknight raven', '牠向你鞠躬，因為接下來你會需要別人記得你被尊重過。'], ['破曉之翼', 'seraph seraph', '兩道影子在你頭頂交疊，形成一個完美的十字。']]);
  add('garden', 1)([['首席舞伶', 'thorndancer thorndancer', '她的裙擺掃過之處，連石頭都開始流血。'], ['蛇后', 'medusa thorndancer', '每一條蛇都戴著小小的皇冠。'], ['百年巨口', 'maneater thorndancer', '它的花瓣上印著無數手印，由內往外。'], ['大典刑官', 'raven raven', '他的名單很長，而你們的名字在今天。'], ['凝視之庭', 'roseeye medusa', '花窗與女妖互相凝視。你夾在中間，暫時沒有變成石頭。']]);
})(globalThis.G);
