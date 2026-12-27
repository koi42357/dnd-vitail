/* 各生態域專屬事件 */
(function (G) {
  'use strict';
  const V = (id, d) => G.def('event', id, d); const bye = (t, s) => ({ t: t || '離開', leave: 1, go: () => s || '你們繼續往前走。' });

  /* ============ 沉眠地窖 ============ */
  V('knocking', { name: '敲擊聲', art: 'p_sarcophagus', biome: ['crypt'], text: '叩、叩叩、叩。石棺裡的敲擊聲很有禮貌，而且正在等你回應。', ops: [
    { t: '推開棺蓋', d: '裡面的東西不一定友善', check: { s: 'str', dc: 0, tag: 'force' }, ok: E => { if (E.rng.chance(.65)) { E.relic(2); return '裡面躺著一位乾巴巴的老太太。她塞給你一樣東西，說：「終於有人了。幫我關上，外面好吵。」'; } E.fight({ biome: 'crypt', note: '棺中之物' }); return '裡面的東西鬆了一口氣，然後撲了過來。'; }, bad: E => { E.hurt(.12, E.hi); return '棺蓋只開了一條縫。裡面伸出一根手指，搖了搖，又縮回去。'; } },
    { t: '敲回去', d: '叩叩？', check: { s: 'cha', dc: -1, tag: 'music' }, ok: E => { E.insp(2); E.xp(4); return '一來一往，敲成了一首曲子。結束時，棺材裡傳來掌聲。'; }, bad: E => { E.light(-6); return '你好像敲出了一句很失禮的話。敲擊聲停了，氣氛很僵。'; } },
    { t: '壓上更多石頭', check: { s: 'str', dc: -2 }, ok: E => { E.xp(5); return '安全第一。敲擊聲變成了一聲很長的嘆氣。'; }, bad: E => { E.hurt(.08, E.hi); return '砸到腳了。棺材裡傳來一聲「噗」。'; } }] });
  V('bone_flute', { name: '骨笛', art: 'p_bones', biome: ['crypt'], text: '一副坐著的骨骸，雙手捧著用自己手臂骨做成的笛子，姿勢像是正要遞給你。', ops: [
    { t: '吹響骨笛', d: '失敗會引來戰鬥', check: { s: 'cha', dc: 0, tag: 'music' }, ok: E => { E.next1('n_weakfoe'); E.insp(1); return '周圍的骸骨跟著打起拍子。至少有一陣子，牠們不想打架了。'; }, bad: E => { E.fight({ biome: 'crypt', note: '走音的代價' }); return '你吹出的音符讓死人都受不了。這次不是比喻。'; } },
    { t: '把笛子放回他嘴邊', d: '恢復少許生命，燈火 +8', go: E => { E.heal(.2); E.light(8); return '風穿過骨骸，自己吹起了一首很老的搖籃曲。'; } },
    { t: '拿去賣', d: '換得金幣，但可能受到詛咒「失語」', go: E => { E.gold(38); if (E.rng.chance(.4)) E.curse('hush'); return '你把笛子塞進背包。它偶爾會自己嗚一聲。'; } }] });
  V('tax_tomb', { name: '收稅官之墓', art: 'p_sarcophagus', biome: ['crypt'], text: '墓碑上寫著：「生前收取一切。死後亦然。過路費：隨意，但我會記得。」旁邊放著一本厚厚的帳冊。', ops: [
    { t: '乖乖繳 20 金幣', d: '他會開收據，還有贈品', req: { gold: 20 }, use: { gold: 20 }, go: E => { E.key(1); E.item(); E.reveal(['chest']); return '帳冊自己翻頁、蓋章。墓碑後滑出一把鑰匙、一份贈品，附收據。'; } },
    { t: '竄改帳冊', d: '失敗會被罰 25 金幣，並帶著厄咒進入下一戰', check: { s: 'int', dc: 1, tag: 'lie' }, ok: E => { E.gold(70); return `根據${E.name}的計算，是他欠你們。帳冊勉強同意了。`; }, bad: E => { E.gold(-25); E.next1('n_hex'); return '「逃漏稅。」墓碑上浮現新的字，「罰款加倍。」'; } },
    { t: '一腳踢開帳冊', d: '會引來一場菁英戰', go: E => { E.fight({ biome: 'crypt', elite: 1, note: '稅務糾紛' }); return '棺材開了。收稅官這輩子（和上輩子）沒受過這種氣。'; } }] });
  V('widow', { name: '守墓的寡婦', art: 'p_ghost', biome: ['crypt'], text: '她提著一盞滅掉的燈，一座一座墓碑地找。「不好意思，」她問，「你們有看見我先生的名字嗎？」', ops: [
    { t: '陪她一起找', d: '燈火 -30', go: E => { E.light(-30); E.relic(1, { min: 2 }); return '你們找了很久，在最角落找到了。她把燈放在墓前，燈自己亮了。「謝謝。這個，我用不到了。」'; } },
    { t: '把火分給她', d: '燈火 -25', req: { test: r => r.light >= 25, text: '燈火不足' }, go: E => { E.light(-25); E.maxHp(5); return '兩盞燈靠在一起。她的臉終於清楚起來，原來很年輕。'; } },
    { t: '隨便指一座墓', d: '失敗會受到詛咒', check: { s: 'cha', dc: 0, tag: 'lie' }, ok: E => { E.gold(30); return '她開心地走過去，忘了拿走她的錢包。你忽然有點睡不著。'; }, bad: E => { E.curse(); return '她蹲下來，摸了摸名字，慢慢轉過頭。「這是……收稅官。」'; } }] });
  V('grave_robbers', { name: '盜墓者的洞', art: 'p_barrels', biome: ['crypt'], text: '牆上有個新挖的洞，洞邊堆著鏟子、油燈，和三個還溫熱的飯盒。人不在。', ops: [
    { t: '搜刮補給', d: '三件道具，但主人可能會回來', go: E => { E.item(); E.item(); E.item('ration'); if (E.rng.chance(.4)) E.fight({ gid: 'crypt_g3', note: '主人回來了' }); return '收穫不少。你把最後一口飯吃完時，聽見了腳步聲。'; } },
    { t: '鑽進洞裡看看', check: { s: 'dex', dc: 0 }, ok: E => { E.relic(1, { min: 2 }); return '洞的盡頭是一間沒被標在任何地圖上的墓室。'; }, bad: E => { E.hurt(.12, 'all'); return '洞塌了一半。幸好是後面那一半。'; } },
    { t: '布置陷阱等他們', check: { s: 'dex', dc: 0, tag: 'trap' }, ok: E => { E.gold(50); E.xp(5); return '慘叫聲、腳步聲、更多慘叫聲。你們從容地撿起他們丟下的贓物。'; }, bad: E => { E.hurt(.1, E.hi, 'trap'); return '你示範了一次陷阱要怎麼踩。'; } }] });

  /* ============ 螢光溶洞 ============ */
  V('silk_cocoon', { name: '懸絲之繭', art: 'p_cocoon', biome: ['fungal'], text: '人形的繭倒掛在洞頂，裡面傳來模糊的聲音：「有人嗎？拜託，我的鼻子好癢。」', ops: [
    { t: '割開繭', d: '說話的不一定是人', check: { s: 'dex', dc: 0 }, ok: E => { if (E.rng.chance(.7)) { E.relic(2); return '掉出來一位滿臉通紅的兔子商人。「我會報答你的！」他報答完就跑了。'; } E.fight({ biome: 'fungal', ambush: 'foe', note: '繭中的誘餌' }); return '裡面是一隻學會說話的蜘蛛。牠的鼻子確實很癢。'; }, bad: E => { E.next1('n_web'); return '絲線彈回來，黏了你們一身。繭裡的聲音說：「啊，抱歉。」'; } },
    { t: '先搔搔它的鼻子', d: '確認一下', check: { s: 'wis', dc: 0, tag: 'insight' }, ok: E => { E.insp(1); E.gold(40); return '「哈啾！」一整串戰利品被噴了出來。這是一隻把打噴嚏當捕獵方式的蜘蛛。你們帶著戰利品快速離開。'; }, bad: E => { E.hurt(.1, E.hi); return '那不是鼻子。'; } },
    { t: '點火', req: { item: 'oil', soft: 1 }, use: { item: 'oil' }, go: E => { E.gold(30); E.dice(3); return '繭燒了起來，掉下好幾位前輩的遺物。聲音沒有再出現。'; } }] });
  V('spore_feast', { name: '菌靈的宴席', art: 'p_tree', biome: ['fungal'], text: '一圈菌靈圍著長桌，桌上擺滿顏色可疑的菜。牠們挪了挪位置，空出三張椅子。', ops: [
    { t: '入座', d: '恢復生命。失敗會帶著毒進入下一戰', check: { s: 'con', dc: 0, tag: 'endure' }, ok: E => { E.heal(.35); E.maxHp(3); return '味道出乎意料地好。菌靈們滿意地噴出一點點孢子，那是牠們的掌聲。'; }, bad: E => { E.heal(.2); E.next1('n_poison'); return '第三道菜開始跟你說話。你覺得它說得很有道理。'; } },
    { t: '帶一道菜來分享', req: { item: 'ration', soft: 1 }, use: { item: 'ration' }, go: E => { E.heal(.3); E.relic(2); return '牠們輪流聞了聞乾糧，全體起立。你們成了榮譽菌絲。'; } },
    { t: '打包帶走', d: '兩件道具，但可能會得罪牠們', go: E => { E.item('herb'); E.item('potion'); if (E.rng.chance(.5)) E.fight({ gid: 'fungal_g23', note: '失禮的客人' }); return '在菌靈的文化裡，打包是一種侮辱。你是後來才知道的。'; } }] });
  V('glow_pool', { name: '螢光池', art: 'p_pool', biome: ['fungal'], text: '池水發著藍綠色的光，每一滴落下的水珠都會激起一圈音符。水底有什麼東西在對你眨眼。', ops: [
    { t: '下水泡一泡', d: '恢復少許生命，燈火 +15', go: E => { E.heal(.22); E.light(15); return '毛皮沾了光，走到哪裡亮到哪裡。至少洗乾淨之前是這樣。'; } },
    { t: '潛到水底', check: { s: 'con', dc: 1, tag: 'endure' }, ok: E => { E.dice(3, { luck: 1.5 }); return `${E.name}憋著氣，從一具抱著寶箱的骸骨懷裡取出了幾顆還在發光的骰子。`; }, bad: E => { E.hurt(.18, E.hi); return '眨眼的東西也想看看你。用嘴巴看。'; } },
    { t: '法師：研究發光原理', req: { cls: 'wizard' }, check: { s: 'int', dc: -1, tag: 'arcane' }, ok: E => { E.light(40); E.item('oil'); return '「其實就是很小的星星在吵架。」銀狼解釋。沒有人聽懂，但燈變得更亮了。'; }, bad: E => { E.light(10); return '銀狼掉進去了。他說是故意的。'; } }] });
  V('goblin_stall', { name: '哥布林地攤', art: 'p_barrels', biome: ['fungal'], text: '一塊破布、三樣商品、一隻笑得太開的哥布林。「全部真貨！只用過一次！前任主人很滿意，直到最後一刻！」', ops: [
    { t: '買「神祕包裹」', d: '25 金幣，內容隨機', req: { gold: 25 }, use: { gold: 25 }, go: E => { const r = E.rng.next(); if (r < .5) { E.relic(1); return '裡面真的有好東西。哥布林比你還驚訝。'; } if (r < .86) { E.item(); E.item(); return '兩件日用品，外加一根頭髮。不是你的。'; } E.die('cracked'); return '一顆骰子，裂的。「附贈品質保證書！」保證書也是裂的。'; } },
    { t: '殺價', check: { s: 'cha', dc: 0, tag: 'charm' }, ok: E => { E.dice(3); return '你們激烈交涉了半小時，用的是互相聽不懂的語言。你贏了。大概。'; }, bad: E => { E.gold(-12); return '等你回過神來，已經付了入場費。'; } },
    { t: '「這是我的骰子！」', d: '沒收贓物，會打起來', go: E => { E.fight({ gid: 'fungal_g20', note: '消費糾紛' }); E.gold(20); return '「顧客永遠是錯的！」牠吹了聲口哨。'; } }] });
  V('singing_stones', { name: '會唱歌的鐘乳石', art: 'p_organ', biome: ['fungal'], text: '水滴落在長短不一的石筍上，敲出一段重複了幾千年的旋律。每次都在同一個地方斷掉。', ops: [
    { t: '補上缺的那個音', check: { s: 'cha', dc: 0, tag: 'music' }, ok: E => { E.card('talent'); return '旋律第一次完整地走到了終點。整座洞窟安靜了一秒，然後所有的石頭一起鼓掌。'; }, bad: E => { E.insp(1); return '不對。但很接近。石頭們似乎很感動有人願意試。'; } },
    { t: '找出斷掉的原因', check: { s: 'wis', dc: 0, tag: 'see' }, ok: E => { E.gold(35); E.item(); return '有個布包卡在石縫裡，擋住了水滴。拿走之後，音樂順暢多了。'; }, bad: E => { E.light(-10); return '你找了很久，只找到了自己的回音。'; } },
    { t: '安靜地聽完', d: '恢復少許生命，靈感 +1', go: E => { E.heal(.16); E.insp(1); return '誰也沒說話。走的時候，每個人都在小聲哼著。'; } }] });

  /* ============ 熔晶窯爐 ============ */
  V('living_forge', { name: '未熄的熔爐', art: 'p_forge', biome: ['foundry'], text: '三百年沒有人添柴，爐火卻越燒越旺。爐門上刻著：「投入什麼，就成為什麼。」', ops: [
    { t: '投入 35 金幣', d: '從 3 顆高品質的骰子中選 1 顆', req: { gold: 35 }, use: { gold: 35 }, go: E => { E.dice(3, { luck: 2 }); return '金幣熔成一汪金水，凝固時變成了二十個面。'; } },
    { t: '投入兩顆素骰', d: '換取一顆更好的', req: { test: r => r.dice.filter(d => d.type === 'plain').length >= 2 && r.dice.length > 5, text: '骰袋要有 6 顆以上，其中 2 顆是素骰' }, go: E => { for (let i = 0; i < 2; i++) E.run.dice.splice(E.run.dice.findIndex(d => d.type === 'plain'), 1); E.out('dice', '兩顆素骰熔化了', true); E.dice(3, { luck: 2.5 }); return '兩顆骰子在火裡抱在一起，再也分不開。'; } },
    { t: '把手伸進去', check: { s: 'con', dc: 1, tag: 'endure' }, ok: E => { E.stat('con', 2); return `${E.name}面不改色。爐火似乎覺得遇到了知己。`; }, bad: E => { E.hurt(.25, E.hi); E.next1('n_might'); return '很燙。但接下來你們都氣勢洶洶。'; } }] });
  V('glass_mold', { name: '空的模具', art: 'p_forge', biome: ['foundry'], text: '地上躺著一組人形模具，大小正好和你們其中一人相同。內側刻滿了測量筆記，字跡很溫柔。', ops: [
    { t: '躺進去試試', d: '最大生命 +9，或是主屬性 +2 但留下傷痕', who: 1, go: E => { if (E.rng.chance(.6)) { E.maxHp(9, E.hi); return `完全吻合。${E.name}起身時，皮毛上多了一層薄薄的光。`; } E.scar(1, E.hi); E.stat(G.get('class', E.h.cls).main, 2); return `模具合上了。等大家把${E.name}挖出來時，有些地方已經變得比較硬。`; } },
    { t: '讀完筆記', check: { s: 'int', dc: 0, tag: 'smith' }, ok: E => { E.card('up'); return '筆記最後寫著：「希望你們這次能走得比較遠。」'; }, bad: E => { E.xp(4); return '大部分是數字，還有很多小小的、被劃掉的名字。'; } },
    { t: '砸了它', check: { s: 'str', dc: 0, tag: 'force' }, ok: E => { E.gold(45); E.light(-5); return '裡面掉出金線和一聲嘆息。'; }, bad: E => { E.hurt(.1, E.hi); return '它比看起來結實。畢竟是照著你們做的。'; } }] });
  V('bellows', { name: '失控的風箱', art: 'p_forge', biome: ['foundry'], text: '巨大的風箱自己鼓動著，熱風一陣陣掃過通道。再這樣下去，整區的玻璃都會熔掉。', ops: [
    { t: '抓準間隔衝過去', check: { s: 'dex', dc: 0 }, ok: E => { E.xp(5); return '熱風掃過之後有三秒的空檔。你們只用了兩秒半。'; }, bad: E => { E.hurt(.12, 'all'); return '有人在最後一秒打滑。一整隊都燙到了尾巴。'; } },
    { t: '修好它', check: { s: 'int', dc: 0, tag: 'smith' }, ok: E => { E.light(30); E.gold(25); return `${E.name}把閥門轉回正確的方向。風箱打了個嗝，吐出一口溫暖的風和幾枚燙手的金幣。`; }, bad: E => { E.hurt(.1, E.hi); E.light(10); return '修是修好了，只是修成了更大聲的版本。'; } },
    { t: '趁熱打鐵', d: '用熱風鍛造裝備', check: { s: 'str', dc: 1, tag: 'smith' }, ok: E => { E.relic(2, { slot: 'hero' }); return '叮叮噹噹一陣敲打，成品還冒著煙。'; }, bad: E => { E.hurt(.12, E.hi); return '你打出了一塊形狀很有個性的廢鐵。'; } }] });
  V('apprentice', { name: '學徒的遺作', art: 'p_smith', biome: ['foundry'], text: '工作臺上放著一尊做到一半的玻璃小鳥，旁邊的紙條寫著：「師父，翅膀我怎麼樣都做不好。」筆跡被淚水暈開。', ops: [
    { t: '替他完成翅膀', check: { s: 'dex', dc: 1, tag: 'smith' }, ok: E => { E.relicId('glassbird'); return '最後一筆落下，小鳥抖了抖身子，試飛了一圈，停在你的肩上。'; }, bad: E => { E.insp(1); return '翅膀一邊大一邊小。但牠看起來很開心，歪歪斜斜地飛走了。'; } },
    { t: '寫一張回覆', check: { s: 'cha', dc: -1, tag: 'insight' }, ok: E => { E.insp(2); E.xp(5); return '「已經很好了。」你寫。紙條慢慢變暖，字跡底下浮現一個小小的「謝謝」。'; }, bad: E => { E.insp(1); return '你想了很久，最後畫了一隻鳥。畫得很醜。'; } },
    { t: '拿走值錢的材料', d: '換得金幣', go: E => { E.gold(50); return '你沒有拿那隻鳥。牠看著你拿走其他所有東西。'; } }] });
  V('imp_contract', { name: '小鬼的合約', art: 'p_lectern', biome: ['foundry'], text: '一張燃燒卻燒不完的羊皮紙飄在半空，底下排著一整列小字。遠處傳來憋不住的竊笑聲。', ops: [
    { t: '看都不看就簽', d: '可能是聖物加詛咒，也可能是金幣加一顆裂骰', go: E => { const r = E.rng.next(); if (r < .45) { E.relic(2, { min: 2 }); E.curse(); return '「成交！」你得到了很好的東西，和很壞的東西。'; } E.gold(60); E.die('cracked'); return '「成交！」金幣是真的。骰子也是真的裂了。'; } },
    { t: '讀完所有小字', check: { s: 'int', dc: 1, tag: 'curse' }, ok: E => { E.relic(2, { min: 2 }); return `${E.name}指出第四十七條和第三條互相矛盾。小鬼們當場吵了起來，忘了收代價。`; }, bad: E => { E.light(-14); return '讀到第三十條時，燈油已經燒掉一截，小字還在增加。'; } },
    { t: '邪術師：這份我寫過', d: '從 3 件聖物中選 1 件，不必付出代價', req: { cls: 'warlock' }, go: E => { E.relic(3, { min: 2 }); E.insp(1); return '黑山羊冷笑一聲，拿出自己那一份。小鬼們看完，恭恭敬敬地把東西全部推了過來。'; } }, bye('燒掉它', '它本來就在燒。你們繞了過去。')] });

  /* ============ 霜寂修道院 ============ */
  V('frozen_confession', { name: '冰封的告解', art: 'p_door', biome: ['frost'], text: '告解室的木格後面結滿了冰，冰裡封著一句話。你把手貼上去，就能聽見它一點一點融化。', ops: [
    { t: '用火融開它', d: '燈火 -30', req: { test: r => r.light >= 30, text: '燈火不足' }, go: E => { E.light(-30); E.relic(2); return '「是我開的門。」冰裡的聲音說，「是我放那個人進來的。」木格後掉出一樣東西。'; } },
    { t: '也說出自己的', check: { s: 'cha', dc: 0, tag: 'insight' }, ok: E => { E.scar(-1); E.insp(2); return `${E.name}對著冰說了很久。說完時，冰和別的什麼東西都化了。`; }, bad: E => { E.insp(1); return '話到嘴邊又吞了回去。冰的那一邊似乎也懂。'; } },
    { t: '把冰整塊搬走', check: { s: 'str', dc: 1, tag: 'force' }, ok: E => { E.item('holywater'); E.item('elixir'); return '融化之後，它是一壺很乾淨的水。誰的祕密都不剩。'; }, bad: E => { E.hurt(.12, E.hi); return '凍傷了。祕密果然很沉。'; } }] });
  V('ice_organ', { name: '冰管風琴', art: 'p_organ', biome: ['frost'], text: '每一根音管都是冰做的，裡面凍著一個張著嘴的唱詩班員。琴鍵是乾淨的，像在等人。', ops: [
    { t: '彈一首溫暖的曲子', check: { s: 'cha', dc: 1, tag: 'music' }, ok: E => { E.heal(.3); E.relic(1); return '冰管一根一根融化。唱詩班員們眨眨眼，唱完了三百年前的那個音，然後安心地倒下。'; }, bad: E => { E.hurt(.1, 'all'); return '不協和音把冰震成了刀片。'; } },
    { t: '彈奏戰歌', d: '失敗會引來戰鬥', check: { s: 'cha', dc: -1, tag: 'music' }, ok: E => { E.next1('n_might'); return '低音震得胸口發麻。你們的步伐自己踏上了拍子。'; }, bad: E => { E.fight({ biome: 'frost', note: '被吵醒的聽眾' }); return '有聽眾了。牠們不太喜歡這首。'; } },
    { t: '敲下一根音管', d: '從 3 顆骰子中選 1 顆，燈火 -5', go: E => { E.dice(3); E.light(-5); return '裡頭的班員朝你點頭致謝，順手遞出他口袋裡的東西。'; } }] });
  V('vow_brother', { name: '緘默修士', art: 'p_ghost', biome: ['frost'], text: '修士盤腿坐在雪裡，舉著一塊木牌：「我發誓不再說話。請勿發問。」翻到背面：「好啦，可以問一個。」', ops: [
    { t: '問：怎麼離開這裡？', d: '標示聖印、菁英、營火與首領之門', go: E => { E.reveal(['seal', 'gate', 'elite', 'camp']); return '他想了想，在雪地上畫了一張完整的地圖，還替首領畫了個小鬍子。'; } },
    { t: '問：怎麼變強？', d: '從幾項成長中選 1 項', go: E => { E.card('level'); return '他站起來，示範了一個動作。只有一個。但你們看懂了。'; } },
    { t: '問：你快樂嗎？', check: { s: 'wis', dc: 0, tag: 'insight' }, ok: E => { E.relic(3); E.insp(1); return '他愣了很久，久到肩上的雪滑了下來。然後他開口了，聲音沙啞：「……謝謝你問。」'; }, bad: E => { E.insp(2); return '他把木牌翻來翻去，找不到這一題的答案。最後他給了你一個擁抱，很冷。'; } }] });
  V('warm_room', { name: '唯一溫暖的房間', art: 'p_camp', biome: ['frost'], text: '推開門，裡面居然是春天。壁爐、地毯、剛烤好的麵包。桌上的卡片寫著：「請自便。但離開時，請把冬天帶走。」', ops: [
    { t: '好好休息', d: '全隊恢復 45% 生命，但下一場戰鬥會遭到伏擊', go: E => { E.heal(.45); E.run.flags.nextAmbush = 1; E.out('exclaim', '下一場戰鬥會遭到伏擊', false); return '睡得太熟了。離開時，每個人的腳步都還軟綿綿的。'; } },
    { t: '拿了麵包就走', d: '旅人乾糧與治療藥水', go: E => { E.item('ration'); E.item('potion'); E.heal(.08); return '你們很有禮貌地關上門。門後傳來一聲滿意的「嗯」。'; } },
    { t: '調查這個房間', check: { s: 'int', dc: 1, tag: 'arcane' }, ok: E => { E.relic(2, { min: 2 }); return '春天是從一顆拳頭大的寶石裡漏出來的。房間在你拿走它之後，嘆了一口白氣。'; }, bad: E => { E.hurt(.12, 'all'); return '你掀開地毯，冬天從底下撲了出來。'; } }] });
  V('snow_statues', { name: '雪人合唱團', art: 'p_statue', biome: ['frost'], text: '五個雪人排成一排，每個都戴著一頂真的頭盔。最右邊那個，頭盔底下的眼睛是濕的。', ops: [
    { t: '仔細看看那雙眼睛', d: '失敗會遭到伏擊', check: { s: 'wis', dc: 0, tag: 'see' }, ok: E => { E.heal(.1); E.relic(2, { slot: 'hero' }); return '裡面是一個還活著的人。你們把他挖出來，他把裝備塞給你們，說他要去曬太陽。'; }, bad: E => { E.fight({ biome: 'frost', ambush: 'foe', note: '雪裡的東西' }); return '牠也在看你。'; } },
    { t: '堆第六個雪人', d: '燈火 -6', go: E => { E.light(-6); E.insp(2); return '你們堆得很醜，但很開心。這是這趟旅程裡第一次有人笑出聲來。'; } },
    { t: '拿走頭盔', d: '換得金幣，但下一戰會受到厄咒', go: E => { E.gold(42); E.next1('n_hex'); return '五個雪人同時轉過頭。你們決定跑步前進。'; } }] });

  /* ============ 無光聖堂 ============ */
  V('dark_mass', { name: '無光彌撒', art: 'p_organ', biome: ['cathedral'], text: '長椅上坐滿了影子。講壇上沒有人，佈道卻一直在進行。影子們一起轉頭，挪出一個空位。', ops: [
    { t: '坐下來聽', d: '成功可獲得兩項成長，失敗會受到詛咒', check: { s: 'wis', dc: 1, tag: 'holy' }, ok: E => { E.card('talent'); E.card('up'); return '佈道的內容你一個字也不記得，但你站起來時，心裡有某個地方變得很清楚。'; }, bad: E => { E.curse(); return '佈道結束時，你發現自己也沒有影子了。'; } },
    { t: '走上講壇', d: '失敗會引來戰鬥', check: { s: 'cha', dc: 1, tag: 'charm' }, ok: E => { E.insp(3); E.next1('n_bless'); return `${E.name}講了一段關於光的話。最後一排的影子站了起來，開始鼓掌。`; }, bad: E => { E.fight({ biome: 'cathedral', note: '不滿的會眾' }); return '會眾覺得內容太空泛。'; } },
    { t: '點亮所有蠟燭', d: '燈火 -40', req: { test: r => r.light >= 40, text: '燈火不足' }, go: E => { E.light(-40); E.relic(2, { min: 2 }); E.shard(5); return '光從第一排亮到最後一排。影子們消失前，每個都向你點了點頭。'; } }] });
  V('reliquary', { name: '聖物櫃', art: 'p_chest_gold', biome: ['cathedral'], text: '三個格子，三件聖物，一條規則：「取一件者受祝福。取兩件者受審判。取三件者──」後面的字被血蓋住了。', ops: [
    { t: '取一件', d: '從 3 件聖物中選 1 件，恢復少許生命', go: E => { E.relic(3); E.heal(.12); return '櫃門輕輕合上，像是在說：做得好。'; } },
    { t: '取兩件', d: '失敗也拿得到，但會受到兩個詛咒', check: { s: 'dex', dc: 2, tag: 'stealth' }, ok: E => { E.relic(2); E.relic(1); return '你在櫃門發現之前就把手抽了回來。'; }, bad: E => { E.relic(2); E.relic(1); E.curse(); E.curse(); return '審判很公平：兩件聖物，兩個詛咒。'; } },
    { t: '三件全拿', d: '受到詛咒，並遭到菁英伏擊', go: E => { E.relic(1); E.relic(1); E.relic(1); E.curse(); E.fight({ biome: 'cathedral', elite: 1, ambush: 'foe', note: '第三條規則' }); return '血跡底下的字終於顯露出來：「──取三件者，請接招。」'; } }] });
  V('fallen_window', { name: '墜落的聖窗', art: 'p_shard', biome: ['cathedral'], text: '半扇花窗斜靠在祭壇上，畫裡的聖人正努力把破掉的自己拼回去。他抬頭看你：「能不能……幫我遞一下左手？」', ops: [
    { t: '幫他拼好', check: { s: 'int', dc: 0, tag: 'puzzle' }, ok: E => { E.relic(2, { min: 2 }); E.shard(5); return '最後一塊嵌進去，光從他背後亮起。「輪到我幫你們了。」'; }, bad: E => { E.shard(5); E.xp(5); return '左手裝到了右邊。他說沒關係，他本來就是左撇子。'; } },
    { t: '問他當年的事', check: { s: 'cha', dc: 1, tag: 'insight' }, ok: E => { E.shard(12); E.insp(2); return '「窗不是被外面的人打破的。」他壓低聲音，「裂縫是從畫裡面開始的。」'; }, bad: E => { E.light(-8); return '他的嘴唇動了動，那一塊玻璃卻正好缺了。'; } },
    { t: '拿走幾塊碎片', d: '大量聖窗碎片，但會受到詛咒', go: E => { E.shard(16); E.curse(); return '「喂，」他說，「那是我的膝蓋。」'; } }] });
  V('holy_font', { name: '倒流的聖水盆', art: 'p_fountain', biome: ['cathedral'], text: '水從地上往盆裡滴，一滴一滴地升起來。盆緣寫著：「願所失者歸還。」', ops: [
    { t: '把傷口浸入水中', d: '全隊恢復 30% 生命，每人癒合一道傷痕', go: E => { E.heal(.3); for (let i = 0; i < E.run.party.length; i++) if (E.run.party[i].scars) E.scar(-1, i); return '血也跟著倒流，回到了它該在的地方。'; } },
    { t: '把詛咒倒進去', d: '解除所有詛咒', req: { test: r => r.curses.length > 0, text: '身上沒有詛咒' }, go: E => { while (E.uncurse()); return '水面黑了一下，然後又清了。盆子打了個嗝。'; } },
    { t: '把金幣丟進去', d: '30 金幣：擲出 9 以上，「歸還」雙倍', req: { gold: 30 }, use: { gold: 30 }, check: { s: 'luck', dc: 0, flat: 9 }, ok: E => { E.gold(60, 1); return '金幣從盆裡一枚一枚飛出來，還多帶了朋友。'; }, bad: E => { E.insp(1); return '「願所失者歸還。」它歸還給了原本的主人。你的錢是撿來的，記得嗎？'; } }] });
  V('blind_angel', { name: '蒙眼天使', art: 'p_statue', biome: ['cathedral'], text: '天使像的雙眼被布條綁住，雙手各托著一顆玻璃球。布條上寫著：「我不看，所以我公平。」', ops: [
    { t: '選左手', d: '可能是稀有聖物，也可能炸傷全隊', go: E => { if (E.rng.chance(.5)) { E.relic(2, { min: 3 }); return '玻璃球裡有一點金色的光。它落進你手裡，變成了實物。'; } E.hurt(.18, 'all'); return '玻璃球裡有一點紅色的光。它炸開了。'; } },
    { t: '選右手', d: '可能是一項成長，也可能是詛咒', go: E => { if (E.rng.chance(.5)) { E.card('level'); E.insp(1); return '玻璃球裡是你自己的笑聲。聽完之後，你覺得什麼都做得到。'; } E.curse(); return '玻璃球裡是空的。空的東西跟著你走了。'; } },
    { t: '解開布條', check: { s: 'dex', dc: 1, tag: 'stealth' }, ok: E => { E.card('level'); E.insp(2); E.reveal(['chest', 'seal', 'trap', 'mob']); return '底下是一雙很溫柔的眼睛。她看了你們一眼，那一眼就夠了。'; }, bad: E => { E.hurt(.2, E.hi); return '「我說了，」她開口，「我不看。」'; } }] });

  /* ============ 血薔薇園 ============ */
  V('rose_bargain', { name: '飢餓的玫瑰', art: 'p_tree', biome: ['garden'], text: '花叢讓出一條路，最大的那朵花對你張開。它的意思很清楚：餵我，我就給你開花的東西。', ops: [
    { t: '餵它血', d: '一位英雄失去 30% 生命，獲得玫瑰骰', who: 1, go: E => { E.hurt(.3, E.hi); E.die('rose'); return '花瓣一片片染紅，最後吐出一顆溫熱的骰子。'; } },
    { t: '餵它藥水', d: '換取罕見以上的聖物', req: { item: 'potion', soft: 1 }, use: { item: 'potion' }, go: E => { E.relic(2, { min: 2 }); return '它打了個嗝，花粉噴了你一臉，然後害羞地遞出一樣東西。'; } },
    { t: '剪下它', d: '失敗會全隊受傷，並流著血進入下一戰', check: { s: 'str', dc: 1, tag: 'wild' }, ok: E => { E.gold(60); E.item('elixir'); return '花莖斷開時流出了很多不屬於它的血。也流出了很多不屬於它的錢。'; }, bad: E => { E.hurt(.15, 'all'); E.next1('n_bleed'); return '整片花叢都覺得被冒犯了。'; } }] });
  V('tea_party', { name: '永恆的午茶', art: 'p_ghost', biome: ['garden'], text: '長桌上的茶還在冒煙，三位貴婦同時轉頭，她們的臉是三朵不同顏色的花。「遲到了三百年，」紅色的那位說，「真有個性。」', ops: [
    { t: '優雅地入座', d: '失敗會帶著毒進入下一戰', check: { s: 'cha', dc: 0, tag: 'charm' }, ok: E => { E.heal(.25); E.relic(2); return '你們聊了天氣、詩歌，和誰被誰吃掉。她們說你們是近百年來最有禮貌的客人。'; }, bad: E => { E.next1('n_poison'); E.insp(1); return '你用錯了湯匙。她們笑著替你又倒了一杯，特別濃的那種。'; } },
    { t: '指出茶裡有毒', check: { s: 'wis', dc: 1, tag: 'insight' }, ok: E => { E.relic(2, { min: 2 }); return '「終於！」三位貴婦一起鼓掌，「我們都快無聊死了。拿去吧，聰明的孩子。」'; }, bad: E => { E.insp(1); return '「當然有毒，」黃色的那位說，「不然怎麼會好喝？」'; } },
    { t: '掀桌', d: '失敗會引來戰鬥', check: { s: 'str', dc: -1 }, ok: E => { E.gold(55); E.next1('n_dice'); return '銀器灑了一地。你們一邊跑一邊撿，心情意外地好。'; }, bad: E => { E.fight({ biome: 'garden', note: '沒有禮貌的客人' }); return '桌子是釘在地上的。她們站了起來。'; } }] });
  V('stone_guests', { name: '石像賓客', art: 'p_statue', biome: ['garden'], text: '滿園的石像都舉著酒杯。其中一尊的表情特別驚恐，手上的戒指還在發光。', ops: [
    { t: '取下戒指', check: { s: 'dex', dc: 0, tag: 'lock' }, ok: E => { E.relic(2, { slot: 'hero' }); return '石頭手指似乎自己鬆開了一點。他大概希望有人能帶它出去。'; }, bad: E => { E.gold(25); E.hurt(.08, E.hi); return '手指斷了。你默默把它放回去，擺成原來的樣子。'; } },
    { t: '試著解除石化', check: { s: 'wis', dc: 1, tag: 'heal' }, ok: E => { E.stat(G.get('class', E.h.cls).main, 2); E.insp(1); return '石殼剝落，一位老騎士跪倒在地。他用最後的時間教了你們一招。'; }, bad: E => { E.xp(5); return '只有一滴眼淚從石頭裡流了出來。'; } },
    { t: '跟他們乾一杯', d: '全隊恢復 15% 生命，燈火 -5', go: E => { E.heal(.15); E.light(-5); return '酒是三百年的陳釀。石像們的嘴角似乎揚了起來。'; } }] });
  V('hedge_maze', { name: '會移動的樹籬', art: 'p_door', biome: ['garden'], text: '樹籬在你背後合上，又在你面前打開。整座花園像一隻手，正慢慢地把你們往手心推。', ops: [
    { t: '記住變化的規律', check: { s: 'int', dc: 0, tag: 'puzzle' }, ok: E => { E.reveal(['seal', 'chest', 'gate']); E.xp(6); E.insp(1); return `「它每十七步換一次。」${E.name}說。接下來的路，是花園跟著你們走。`; }, bad: E => { E.light(-15); return '你們繞了很久，每次都回到同一座噴泉。'; } },
    { t: '直接砍過去', d: '失敗會流著血進入下一戰', check: { s: 'str', dc: 0, tag: 'force' }, ok: E => { E.gold(35); E.item(); return '枝葉紛飛。樹籬裡藏了不少迷路的人留下的東西。'; }, bad: E => { E.next1('n_bleed'); return '樹籬有刺。很多刺。'; } },
    { t: '閉上眼睛走', check: { s: 'wis', dc: 1, tag: 'insight' }, ok: E => { E.relic(2, { min: 2 }); return '花香越來越淡。你睜開眼，站在一座誰也沒進來過的涼亭裡。'; }, bad: E => { E.hurt(.12, 'all'); return '你走進了玫瑰叢。姿勢很堅定。'; } }] });
  V('last_waltz', { name: '最後的圓舞曲', art: 'p_ghost', biome: ['garden'], text: '看不見的樂隊奏起圓舞曲，一位戴著面具的紳士朝你們伸出手。他的胸口插著一朵玫瑰，根從背後穿出來。', ops: [
    { t: '與他共舞', check: { s: 'dex', dc: 0, tag: 'music' }, ok: E => { E.stat('dex', 1); E.next1('n_twenty'); return `一圈、兩圈、三圈。音樂停下時，他向${E.name}深深一鞠躬，化成滿地花瓣。`; }, bad: E => { E.hurt(.12, E.hi); E.insp(1); return '你踩到了他的腳。他的腳掉了下來。氣氛有點尷尬。'; } },
    { t: '拔出他胸口的玫瑰', check: { s: 'str', dc: 1, tag: 'heal' }, ok: E => { E.relic(2); E.heal(.1); return '「啊，」他說，「原來這就是不痛的感覺。」'; }, bad: E => { E.hurt(.18, E.hi); return '根比花長得多，而且它不想出來。'; } },
    { t: '替他們伴奏', check: { s: 'cha', dc: 0, tag: 'music' }, ok: E => { E.insp(2); E.gold(40); return '整座花園都跳起舞來。小費從四面八方飛過來。'; }, bad: E => { E.insp(1); return '你搶了半拍。整支看不見的樂隊同時轉頭看你。'; } }] });
  G.def('relic', 'firefly', { name: '小光團・啾', icon: 'lantern', c: '#ffe9a0', rar: 2, nodrop: 1, desc: '會自己發光的小傢伙：每走 4 步，有 1 步不消耗燈火；戰鬥開始時，隨機一顆骰子 +5。', on: { lightLoss(run, e) { if (e.step && run.steps % 4 === 0) e.v = 0; } }, hooks: { roundStart(C) { if (C.round === 1) { const L = C.dice.filter(d => C.usable(d)); if (L.length) C.boost(C.rng.pick(L), 5); } } } });
  G.def('relic', 'glassbird', { name: '歪翅膀的玻璃鳥', icon: 'feather', c: '#a0e0ff', rar: 2, nodrop: 1, desc: '每場戰鬥第一次擲出 1 點的骰子，會被牠叼走，換成 15 點。', hooks: { roundStart(C) { if (C.flags.bird) return; const d = C.dice.find(x => x.face === 1 && C.usable(x)); if (d) { C.flags.bird = 1; C.setFace(d, 15); } } } });
})(globalThis.G);
