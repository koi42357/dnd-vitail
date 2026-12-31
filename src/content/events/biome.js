/* 各生態域專屬事件 */
(function (G) {
  'use strict';
  const V = (id, d) => G.def('event', id, d); const bye = (t, s) => ({ t: t || '離開', leave: 1, go: () => s || '你們繼續往前走。' });

  /* ============ 沉眠地窖 ============ */
  V('knocking', { name: '敲擊聲', art: 'p_sarcophagus', biome: ['crypt'], text: '石棺裡傳來敲擊聲，正在等你回應。', ops: [
    { t: '推開棺蓋', d: '用肩膀頂開石蓋。裡面的不一定友善', check: { s: 'str', dc: 0, tag: 'force' }, ok: E => { if (E.rng.chance(.65)) { E.relic(2); return '「終於有人了。這個拿去，幫我關上，外面好吵。」'; } E.fight({ gid: 'ev_coffin', note: '棺中之物' }); return '棺蓋從裡面被一把掀開。獅子騎士坐了起來：「敲了這麼久，連回都不回？」'; }, bad: E => { E.hurt(.12, E.hi); return '石蓋滑回來，壓到你的手。縫裡伸出一根手指，搖了搖。'; } },
    { t: '敲回去', d: '叩叩，叩。照它的節奏回一段。', check: { s: 'cha', dc: -1, tag: 'music' }, ok: E => { E.insp(2); E.xp(4); return '敲成了曲子，棺材裡有掌聲。'; }, bad: E => { E.light(-6); return '你好像敲了句失禮的話。'; } },
    { t: '壓上石頭', d: '找塊夠重的石頭放上去，當作沒聽見。', check: { s: 'str', dc: -2 }, ok: E => { E.xp(5); return '敲擊聲變成長長的嘆氣。'; }, bad: E => { E.hurt(.08, E.hi); return '砸到腳了。棺材「噗」了一聲。'; } }] });
  V('bone_flute', { name: '骨笛', art: 'p_fluter', biome: ['crypt'], text: '只有一隻手的骨骸在吹骨笛。曲子每次都停在同一個地方，因為後面的音要兩隻手才按得到。', ops: [
    { t: '吹響骨笛', d: '接過笛子，擦一擦，湊到嘴邊。失敗：引來戰鬥', check: { s: 'cha', dc: 0, tag: 'music' }, ok: E => { E.next1('n_weakfoe'); E.insp(1); return '你用兩隻手，把整首曲子吹完了。骨骸拍著膝蓋打拍子，不想打架了。'; }, bad: E => { E.fight({ gid: 'ev_flute', note: '走音的代價' }); return '難聽到死人都受不了。骨骸把笛子搶回去：「我就這一隻手，只吹得出前半段，都比你好聽。」旁邊的鏽骨衛兵也被吵醒了。'; } },
    { t: '幫他按住笛孔', icon: 'note', d: '恢復少許生命，燈火 +8', go: E => { E.heal(.2); E.light(8); return '他吹，你幫他按住按不到的孔。原來是一首搖籃曲，整首吹完，大家都靠著牆睡著了。'; } },
    { t: '搶走笛子', icon: 'coin', d: '賣掉換金幣，但可能受詛咒「失語」', go: E => { E.gold(38); if (E.rng.chance(.4)) E.curse('hush'); return '你從他手裡一把抽走笛子，賣了好價錢。他的手指還在空中按著孔。'; } }] });
  V('tax_tomb', { name: '收稅官之墓', art: 'p_taxtomb', biome: ['crypt'], text: '墓碑上沒有名字，只寫著：「過路費：隨意，但我會記得。」碑前攤著一本帳冊。', ops: [
    { t: '繳 20 金幣', d: '有收據，還有贈品', req: { gold: 20 }, use: { gold: 20 }, go: E => { E.key(1); E.item(); E.reveal(['chest']); return '這筆帳總算收齊了。墓碑底下滑出鑰匙和贈品，還附收據。'; } },
    { t: '竄改帳冊', d: '趁沒人，替自己改幾筆。失敗：罰 25 金幣，反噬進下一戰', check: { s: 'int', dc: 1, tag: 'lie' }, ok: E => { E.gold(70); return `照${E.name}算，是他欠你們。`; }, bad: E => { E.gold(-25); E.next1('n_hex'); return '「逃漏稅，罰款加倍。」'; } },
    { t: '踢開帳冊', d: '引來一場菁英戰', go: E => { E.fight({ gid: 'ev_tax', elite: 1, note: '稅務糾紛' }); return '墓碑底下伸出一隻手，把帳冊撿回去，翻到新的一頁。「妨害公務，再加一筆。」'; } }] });
  V('widow', { name: '守墓的寡婦', art: 'p_widow', biome: ['crypt'], text: '半透明的鬼魂提著熄滅的燈，一塊一塊看墓碑：「你們有看見我先生的名字嗎？」', ops: [
    { t: '陪她找', d: '燈火 -30', go: E => { E.light(-30); E.relic(1, { min: 2 }); return '你們停在一座只寫著過路費、沒有名字的墓碑前，她笑了出來：「就是他。」她的燈自己亮了。她塞給你們一樣東西：「這個，我用不到了。」'; } },
    { t: '分她一點光', d: '燈火 -25', req: { test: r => r.light >= 25, text: '燈火不足' }, go: E => { E.light(-25); E.maxHp(5); return '光照過去，半透明的她有了顏色。她伸出手，替你們每個人把衣領拉好。'; } },
    { t: '隨便指一座', d: '隨手指一塊墓碑，說得很肯定。失敗：受到詛咒', check: { s: 'cha', dc: 0, tag: 'lie' }, ok: E => { E.gold(30); return '她急著過去看，錢包掉了也不知道。你撿了起來。'; }, bad: E => { E.curse(); return '她轉過頭：「這是別人的先生。」'; } }] });
  V('grave_robbers', { name: '盜墓者的洞', art: 'p_barrels', biome: ['crypt'], text: '新挖的洞邊放著三個飯盒，飯還熱著，一口都沒動。盒蓋上歪歪扭扭刻著：「再挖一下就吃。」同一句刻了十幾遍。', ops: [
    { t: '搜刮補給', d: '三件道具，但主人可能回來', go: E => { E.item(); E.item(); E.item('ration'); if (E.rng.chance(.4)) { E.fight({ gid: 'crypt_g3', note: '主人回來了' }); return '最後一個飯盒剛塞進背包，洞裡就傳來腳步聲。'; } return '飯盒塞進背包了。洞裡還在挖，沒有人抬頭。'; } },
    { t: '鑽進洞裡', d: '吸口氣，縮起肩膀往裡爬。頭上的土還很鬆。', check: { s: 'dex', dc: 0 }, ok: E => { E.relic(1, { min: 2 }); return '裡面是間沒人知道的墓室。'; }, bad: E => { E.hurt(.12, 'all'); return '洞塌了一半。幸好是後面那半。'; } },
    { t: '布置陷阱', d: '用牠們的工具準備一個驚喜。別自己踩到。', check: { s: 'dex', dc: 0, tag: 'trap' }, ok: E => { E.gold(50); E.xp(5); return '慘叫聲後，你們從容撿起贓物。'; }, bad: E => { E.hurt(.1, E.hi, 'trap'); return '你示範了陷阱要怎麼踩。'; } }] });

  /* ============ 螢光溶洞 ============ */
  V('silk_cocoon', { name: '懸絲之繭', art: 'p_cocoon', biome: ['fungal'], text: '蛛網上黏著幾顆骰子，旁邊掛著一個人形的繭。裡面的人說：「拜託，我的鼻子好癢。」', ops: [
    { t: '割開繭', d: '一刀劃開，小心別割到鼻子。裡面的不一定是人', check: { s: 'dex', dc: 0 }, ok: E => { if (E.rng.chance(.7)) { E.relic(2); return '裡面是兔子商人：「我只是看到網上有一顆骰子，伸手去拿……」他塞給你們謝禮，一溜煙跑了。'; } E.fight({ biome: 'fungal', ambush: 'foe', note: '繭中的誘餌' }); return '裡面是蜘蛛。剛才是牠在學人說話。'; }, bad: E => { E.next1('n_web'); return '絲線纏了你們一身。兔子商人從破洞鑽出來就跑：「抱歉，抱歉！」'; } },
    { t: '搔搔它的鼻子', d: '伸出一根手指，找找鼻子在哪。希望那是鼻子。', check: { s: 'wis', dc: 0, tag: 'insight' }, ok: E => { E.insp(1); E.gold(40); return '「哈啾！」一個大噴嚏把繭撐破了。兔子商人爬出來，塞給你們一把金幣。'; }, bad: E => { E.hurt(.1, E.hi); return '那不是鼻子，是蜘蛛的嘴。'; } },
    { t: '點火', d: '把暖身酒潑到網上點火，順便叫裡面的人縮起來。', req: { item: 'oil', soft: 1 }, use: { item: 'oil' }, go: E => { E.gold(30); E.dice(3); return '網燒掉了，上面的骰子和金幣掉了一地。兔子商人從繭裡滾出來，拍著尾巴上的火跑了。'; } }] });
  V('spore_feast', { name: '菌靈的宴席', art: 'p_feast', biome: ['fungal'], text: '菌靈煮了一桌熱騰騰的菜，替你們空出三張椅子。先來的客人頭上都長了菇，還在吃。', ops: [
    { t: '入座', d: '挑張椅子坐下，吃了恢復生命。失敗：每個人身上長著孢子進下一戰', check: { s: 'con', dc: 0, tag: 'endure' }, ok: E => { E.heal(.35); E.maxHp(3); return '真的很好吃，傷口也不痛了。菌靈一直替你們夾菜，一直看你們的頭頂。'; }, bad: E => { E.heal(.2); E.next1('n_spore'); return '吃到第三道菜，每個人頭上都冒出一朵小菇。菌靈又替你們盛了一碗。'; } },
    { t: '帶菜來分享', d: '把你們的口糧擺上桌，也分給先來的客人。', req: { item: 'ration', soft: 1 }, use: { item: 'ration' }, go: E => { E.heal(.3); E.relic(2); return '有個客人吃了你們的口糧，停下來，把頭上的菇拔掉。他塞給你們一件東西，頭也不回地走了。'; } },
    { t: '打包帶走', d: '拿走桌上的兩件道具，但可能得罪牠們', go: E => { E.item('herb'); E.item('potion'); if (E.rng.chance(.5)) { E.fight({ gid: 'fungal_g23', note: '失禮的客人' }); return '你把桌上的藥草和藥水收進背包。菌靈白煮了一桌，全都站了起來。'; } return '你把桌上的藥草和藥水收進背包。菌靈忙著勸別人多吃一點，沒空理你們。'; } }] });
  V('glow_pool', { name: '螢光池', art: 'p_pool', biome: ['fungal'], text: '池水又暖又亮。水底有一隻眼睛，對你眨了一下。', ops: [
    { t: '下水泡一泡', d: '恢復少許生命，燈火 +15', go: E => { E.heal(.22); E.light(15); return '暖得讓人不想起來。等你們上岸，毛都在發光，水底那隻眼睛也近了一點。'; } },
    { t: '潛到水底', d: '吸飽氣往下潛，看看是誰在眨眼。', check: { s: 'con', dc: 1, tag: 'endure' }, ok: E => { E.dice(3, { luck: 1.5 }); return `水底散著以前的人掉的骰子。${E.name}趁那隻眼睛閉上，撈了就往上游。`; }, bad: E => { E.hurt(.18, E.hi); return '它也想看看你。用嘴巴看。'; } },
    { t: '法師：研究發光', d: '他已經掏出試管，誰也拉不住。', req: { cls: 'wizard' }, check: { s: 'int', dc: -1, tag: 'arcane' }, ok: E => { E.light(40); E.item('oil'); return '他越研究越高興，燈籠跟著亮了一大截。岸邊有一瓶別人留下的酒，他也收走了。'; }, bad: E => { E.light(10); return '銀狼掉進去了。他說是故意的，大家笑了好久。'; } }] });
  V('goblin_stall', { name: '哥布林地攤', art: 'p_stall', biome: ['fungal'], text: '哥布林把骰子、包裹和別人的靴子擺了一地：「全部真貨！前任主人很滿意，直到最後一刻！」', ops: [
    { t: '買「神祕包裹」', d: '25 金幣，內容隨機', req: { gold: 25 }, use: { gold: 25 }, go: E => { const r = E.rng.next(); if (r < .5) { E.relic(1); return '是好東西。哥布林比你還驚訝。'; } if (r < .86) { E.item(); E.item(); return '兩件日用品，外加一根頭髮。'; } E.die('cracked'); return '骰子是裂的，保證書也是。'; } },
    { t: '殺價', d: '看中一顆骰子，一直殺價，殺到牠受不了。', check: { s: 'cha', dc: 0, tag: 'charm' }, ok: E => { E.dice(3); return '你講個沒完。哥布林受不了，叫你挑一顆骰子快走。'; }, bad: E => { E.gold(-12); return '「光看也要錢！」哥布林從你手上抽走幾枚金幣。'; } },
    { t: '「這是我的骰子！」', d: '沒收贓物，會打起來', go: E => { E.fight({ gid: 'fungal_g20', note: '消費糾紛' }); E.gold(20); return '你抓起攤子上的錢，說是賠你的骰子。哥布林拔出刀：「顧客永遠是錯的！」'; } }] });
  V('singing_stones', { name: '會唱歌的鐘乳石', art: 'p_stalactites', biome: ['fungal'], text: '水滴敲出一首歌，每次都在同一個地方斷掉。石頭底下有一排人坐著睡著了，身上都長了菇。', ops: [
    { t: '補上那個音', d: '等到斷掉的地方，輕輕哼出你覺得對的音。', check: { s: 'cha', dc: 0, tag: 'music' }, ok: E => { E.card('talent'); return '歌唱完了。有個人醒過來，拍掉頭上的菇，教了你一招。'; }, bad: E => { E.insp(1); return '你唱錯了。旁邊睡著的人笑了一聲，沒有醒。'; } },
    { t: '找出原因', d: '提燈湊近石縫，看水滴在哪裡走偏。', check: { s: 'wis', dc: 0, tag: 'see' }, ok: E => { E.gold(35); E.item(); return '石縫裡塞著一個布包。你把它拉出來，歌就一路唱到底了。'; }, bad: E => { E.light(-10); return '你撥開一片菇，底下是一張臉。你嚇得退了好幾步。'; } },
    { t: '坐下來聽', d: '恢復少許生命，靈感 +1', go: E => { E.heal(.16); E.insp(1); return '你坐下來，眼睛閉了一下。隊友把你搖醒，你的衣服上已經長了一朵小菇。'; } }] });

  /* ============ 熔晶窯爐 ============ */
  V('living_forge', { name: '未熄的熔爐', art: 'p_forge', biome: ['foundry'], text: '爐火好像從來沒有熄過。爐門刻著：「投入什麼，就成為什麼。」', ops: [
    { t: '投入 35 金幣', d: '特殊骰 3 選 1', req: { gold: 35 }, use: { gold: 35 }, go: E => { E.dice(3, { luck: 2 }); return '金水凝固，變成二十個面。'; } },
    { t: '投入兩顆素骰', d: '兩顆素骰換一顆特殊骰', req: { test: r => r.dice.filter(d => d.type === 'plain').length >= 2 && r.dice.length > 5, text: '要有 6 顆以上骰子，含 2 顆素骰' }, go: E => { for (let i = 0; i < 2; i++) E.run.dice.splice(E.run.dice.findIndex(d => d.type === 'plain'), 1); E.out('dice', '兩顆素骰熔化了', true); E.dice(3, { luck: 2.5 }); return '兩顆骰子再也分不開。'; } },
    { t: '把手伸進去', d: '投入什麼，就成為什麼。那就投入自己試試。', check: { s: 'con', dc: 1, tag: 'endure' }, ok: E => { E.stat('con', 2); return `${E.name}面不改色。`; }, bad: E => { E.hurt(.25, E.hi); E.next1('n_might'); return '很燙，但你們氣勢洶洶。'; } }] });
  V('glass_mold', { name: '空的模具', art: 'p_forge', biome: ['foundry'], text: '牆邊有一副做盔甲用的模具，大小剛好和你們其中一人一樣。', ops: [
    { t: '躺進去', d: '最大生命 +9，或主屬性 +2 但留下傷痕', who: 1, go: E => { if (E.rng.chance(.6)) { E.maxHp(9, E.hi); return `${E.name}身上多了一層薄光。`; } E.scar(1, E.hi); E.stat(G.get('class', E.h.cls).main, 2); return `${E.name}有些地方變硬了。`; } },
    { t: '讀筆記', d: '把頭探進模具，讀完內側那些小小的字。', check: { s: 'int', dc: 0, tag: 'smith' }, ok: E => { E.card('up'); return '「希望穿上它的人，都能平安回家。」'; }, bad: E => { E.xp(4); return '上面全是改了又改的尺寸。'; } },
    { t: '砸了它', d: '舉起武器往中間砸。做得這麼好，有點可惜。', check: { s: 'str', dc: 0, tag: 'force' }, ok: E => { E.gold(45); E.light(-5); return '掉出金線和一聲嘆息。'; }, bad: E => { E.hurt(.1, E.hi); return '它很結實，畢竟是用來做盔甲的。'; } }] });
  V('bellows', { name: '失控的風箱', art: 'p_forge', biome: ['foundry'], text: '風箱失控，熱風一陣陣掃過。再不停，玻璃都會熔掉。', ops: [
    { t: '抓準間隔衝', d: '數著熱風的空檔，喊一聲就一起衝。別停下來。', check: { s: 'dex', dc: 0 }, ok: E => { E.xp(5); return '空檔有三秒，你們只用了兩秒半。'; }, bad: E => { E.hurt(.12, 'all'); return '有人打滑，全隊燙到尾巴。'; } },
    { t: '修好它', d: '鑽到皮囊後面，找出卡住的零件。風還在噴。', check: { s: 'int', dc: 0, tag: 'smith' }, ok: E => { E.light(30); E.gold(25); return `${E.name}修好了，風箱吐出金幣。`; }, bad: E => { E.hurt(.1, E.hi); E.light(10); return '熱風噴了你一臉。修好了，只是更大聲。'; } },
    { t: '趁熱打鐵', d: '把鐵塊推進熱風裡敲，看能不能敲出裝備。', check: { s: 'str', dc: 1, tag: 'smith' }, ok: E => { E.relic(2, { slot: 'hero' }); return '成品還冒著煙。'; }, bad: E => { E.hurt(.12, E.hi); return '火星濺了你一身，打出來的是很有個性的廢鐵。'; } }] });
  V('apprentice', { name: '學徒的遺作', art: 'p_smith', biome: ['foundry'], text: '沒做完的玻璃小鳥，附紙條：「師父，翅膀我怎麼都做不好。」', ops: [
    { t: '替他完成', d: '照他畫的草圖，把翅膀一點一點拉出來。', check: { s: 'dex', dc: 1, tag: 'smith' }, ok: E => { E.relicId('glassbird'); return '小鳥飛了一圈，停在你肩上。'; }, bad: E => { E.insp(1); return '翅膀一大一小，牠還是飛走了。'; } },
    { t: '寫張回覆', d: '在紙條背面寫幾句，就當師父終於看到了。', check: { s: 'cha', dc: -1, tag: 'insight' }, ok: E => { E.insp(2); E.xp(5); return '紙條浮現小小的「謝謝」。'; }, bad: E => { E.insp(1); return '你畫了一隻很醜的鳥。'; } },
    { t: '拿走材料', d: '換金幣', go: E => { E.gold(50); return '你留下那隻鳥。牠看著你。'; } }] });
  V('imp_contract', { name: '小鬼的合約', art: 'p_lectern', biome: ['foundry'], text: '燒不完的羊皮紙寫滿小字。遠處有人在憋笑。', ops: [
    { t: '看都不看就簽', d: '可能是聖物加詛咒，或金幣加裂骰', go: E => { const r = E.rng.next(); if (r < .45) { E.relic(2, { min: 2 }); E.curse(); return '「成交！」有好東西，也有壞的。'; } E.gold(60); E.die('cracked'); return '「成交！」骰子真的裂了。'; } },
    { t: '讀完小字', d: '一條一條讀到底。字很多，讀久了會很累。', check: { s: 'int', dc: 1, tag: 'curse' }, ok: E => { E.relic(2, { min: 2 }); return `${E.name}抓到矛盾，代價一筆勾銷。`; }, bad: E => { E.light(-14); return '讀到第三十條，小字還在增加。'; } },
    { t: '邪術師：這份我寫過', d: '聖物三選一，不必付代價', req: { cls: 'warlock' }, go: E => { E.relic(3, { min: 2 }); E.insp(1); return '小鬼們看完黑山羊那份，全認輸了。'; } }, bye('燒掉它', '它本來就在燒。你們繞了過去。')] });

  /* ============ 霜寂修道院 ============ */
  V('frozen_confession', { name: '冰封的告解', art: 'p_door', biome: ['frost'], text: '告解室結滿了冰，冰裡封著一句話。', ops: [
    { t: '用光暖開它', d: '燈火 -30', req: { test: r => r.light >= 30, text: '燈火不足' }, go: E => { E.light(-30); E.relic(2); return '「是我放那個人進來的。」掉出一樣東西。'; } },
    { t: '說出自己的', d: '對著冰牆，說出一件你一直沒說的事。', check: { s: 'cha', dc: 0, tag: 'insight' }, ok: E => { E.scar(-1); E.insp(2); return `${E.name}說完，冰也化了。`; }, bad: E => { E.insp(1); return '你沒說出口。冰似乎也懂。'; } },
    { t: '整塊搬走', d: '抱住整塊冰往外拖。祕密比看起來重。', check: { s: 'str', dc: 1, tag: 'force' }, ok: E => { E.item('holywater'); E.item('elixir'); return '融成水，祕密都不剩。'; }, bad: E => { E.hurt(.12, E.hi); return '凍傷了。祕密果然很沉。'; } }] });
  V('ice_organ', { name: '冰管風琴', art: 'p_iceorgan', biome: ['frost'], text: '冰音管裡凍著唱詩班。琴鍵很乾淨，像在等人。', ops: [
    { t: '彈首溫暖的歌', d: '哈口氣暖手，彈一首大家小時候都聽過的歌。', check: { s: 'cha', dc: 1, tag: 'music' }, ok: E => { E.heal(.3); E.relic(1); return '冰化了，唱詩班跟著琴聲把整首歌唱完，在琴鍵上留下一樣東西。'; }, bad: E => { E.hurt(.1, 'all'); return '不協和音震出了冰刀。'; } },
    { t: '彈奏戰歌', d: '挑最響的鍵，彈一首出征的曲子。失敗：引來戰鬥', check: { s: 'cha', dc: -1, tag: 'music' }, ok: E => { E.next1('n_might'); return '步伐自己踏上了拍子。'; }, bad: E => { E.fight({ biome: 'frost', note: '被吵醒的聽眾' }); return '有聽眾了。牠們不喜歡。'; } },
    { t: '敲下音管', d: '骰子 3 選 1，燈火 -5', go: E => { E.dice(3); E.light(-5); return '音管斷了，凍在裡面的骰子滾了出來。'; } }] });
  V('vow_brother', { name: '緘默修士', art: 'p_monk', biome: ['frost'], text: '修士舉著木牌：「我發誓不再說話。」背面：「好啦，可以問一個。」', ops: [
    { t: '怎麼離開？', d: '標示聖印、菁英、營火與首領之門', go: E => { E.reveal(['seal', 'gate', 'elite', 'camp']); return '他畫了地圖，首領還有小鬍子。'; } },
    { t: '怎麼變強？', d: '幾項成長中選 1 項', go: E => { E.card('level'); return '只有一個動作，但你們懂了。'; } },
    { t: '你快樂嗎？', d: '這麼久以來，大概沒有人問過他這個。', check: { s: 'wis', dc: 0, tag: 'insight' }, ok: E => { E.relic(3); E.insp(1); return '他聲音沙啞：「……謝謝你問。」'; }, bad: E => { E.insp(2); return '他沒有答案，只給你一個擁抱。'; } }] });
  V('warm_room', { name: '唯一溫暖的房間', art: 'p_camp', biome: ['frost'], text: '門裡是春天。卡片寫著：「請自便。但離開時，請把冬天帶走。」', ops: [
    { t: '好好休息', d: '全隊恢復 45% 生命，燈火 +20，但下一戰遭伏擊', go: E => { E.heal(.45); E.light(20); E.run.flags.nextAmbush = 1; E.out('exclaim', '下一場戰鬥會遭到伏擊', false); return '睡得太熟，腳步還軟綿綿的。'; } },
    { t: '拿麵包就走', d: '旅人乾糧與治療藥水', go: E => { E.item('ration'); E.item('potion'); E.heal(.08); return '門後傳來一聲滿意的「嗯」。'; } },
    { t: '調查房間', d: '掀開地毯，找找春天是從哪裡來的。', check: { s: 'int', dc: 1, tag: 'arcane' }, ok: E => { E.relic(2, { min: 2 }); return '你拿走寶石，春天也停了。'; }, bad: E => { E.hurt(.12, 'all'); return '冬天從地毯下撲了出來。'; } }] });
  V('snow_statues', { name: '雪人合唱團', art: 'p_snowmen', biome: ['frost'], text: '五個戴頭盔的雪人。最右邊那個，眼睛是濕的。', ops: [
    { t: '細看那雙眼睛', d: '撥開它臉上的雪，再靠近一點。失敗：遭到伏擊', check: { s: 'wis', dc: 0, tag: 'see' }, ok: E => { E.heal(.1); E.relic(2, { slot: 'hero' }); return '是活人。他塞來裝備，去曬太陽了。'; }, bad: E => { E.fight({ biome: 'frost', ambush: 'foe', note: '雪裡的東西' }); return '牠也在看你。'; } },
    { t: '堆第六個', d: '燈火 -6', go: E => { E.light(-6); E.insp(2); return '很醜，但終於有人笑了。'; } },
    { t: '拿走頭盔', d: '換金幣，但反噬進下一戰', go: E => { E.gold(42); E.next1('n_hex'); return '雪人同時轉頭。你們開始跑。'; } }] });

  /* ============ 無光聖堂 ============ */
  V('dark_mass', { name: '無光彌撒', art: 'p_organ', biome: ['cathedral'], text: '講壇無人，佈道卻沒停。滿座的影子替你挪出空位。', ops: [
    { t: '坐下來聽', d: '坐進影子中間，聽到最後。成功得兩項成長，失敗受詛咒', check: { s: 'wis', dc: 1, tag: 'holy' }, ok: E => { E.card('talent'); E.card('up'); return '你不記得內容，心裡卻很清楚。'; }, bad: E => { E.curse(); return '你也沒有影子了。'; } },
    { t: '走上講壇', d: '走上空著的講壇，替他們說說光。失敗：引來戰鬥', check: { s: 'cha', dc: 1, tag: 'charm' }, ok: E => { E.insp(3); E.next1('n_bless'); return `${E.name}說起光，影子們開始鼓掌。`; }, bad: E => { E.fight({ biome: 'cathedral', note: '不滿的會眾' }); return '會眾覺得內容太空泛。'; } },
    { t: '把光分給影子們', d: '燈火 -40', req: { test: r => r.light >= 40, text: '燈火不足' }, go: E => { E.light(-40); E.relic(2, { min: 2 }); E.shard(5); return '影子們點了點頭，一個一個走了，把奉獻的東西留在座位上。'; } }] });
  V('reliquary', { name: '聖物櫃', art: 'p_chest_gold', biome: ['cathedral'], text: '規則寫著：「取一件者受祝福。取兩件者受審判。取三件者──」後面被血蓋住了。', ops: [
    { t: '取一件', d: '聖物三選一，恢復少許生命', go: E => { E.relic(3); E.heal(.12); return '櫃門像在說：做得好。'; } },
    { t: '取兩件', d: '兩件聖物。失敗也拿得到，但受到兩個詛咒', check: { s: 'dex', dc: 2, tag: 'stealth' }, ok: E => { E.relic(2); E.relic(1); return '櫃門沒有發現。'; }, bad: E => { E.relic(2); E.relic(1); E.curse(); E.curse(); return '兩件聖物，兩個詛咒。很公平。'; } },
    { t: '三件全拿', d: '三件聖物，但受到詛咒，並遭菁英伏擊', go: E => { E.relic(1); E.relic(1); E.relic(1); E.curse(); E.fight({ biome: 'cathedral', elite: 1, ambush: 'foe', note: '第三條規則' }); return '血跡下寫著：「請接招。」'; } }] });
  V('fallen_window', { name: '墜落的聖窗', art: 'p_shard', biome: ['cathedral'], text: '一扇彩窗摔了下來，窗裡的聖人正忙著撿自己：「能不能……幫我遞一下左手？」', ops: [
    { t: '幫他拼好', d: '把玻璃一塊一塊遞回去。左手，應該是左手。', check: { s: 'int', dc: 0, tag: 'puzzle' }, ok: E => { E.relic(2, { min: 2 }); E.shard(5); return '「輪到我幫你們了。」'; }, bad: E => { E.shard(5); E.xp(5); return '左手裝到右邊了。他說沒關係。'; } },
    { t: '陪他聊聊', d: '他在那麼高的地方，平常都看得見些什麼？', check: { s: 'cha', dc: 1, tag: 'insight' }, ok: E => { E.shard(12); E.insp(2); return '「很多人提著燈走進來，每一盞的顏色都不一樣。」'; }, bad: E => { E.light(-8); return '他嘴邊那塊玻璃正好缺了。'; } },
    { t: '拿走碎片', d: '大量聖窗碎片，但受到詛咒', go: E => { E.shard(16); E.curse(); return '「喂，那是我的膝蓋。」'; } }] });
  V('holy_font', { name: '倒流的聖水盆', art: 'p_fountain', biome: ['cathedral'], text: '水滴升回盆裡。盆緣寫著：「願所失者歸還。」', ops: [
    { t: '浸入傷口', d: '全隊恢復 30% 生命，每人癒合一道傷痕', go: E => { E.heal(.3); for (let i = 0; i < E.run.party.length; i++) if (E.run.party[i].scars) E.scar(-1, i); return '血倒流回該在的地方。'; } },
    { t: '倒掉詛咒', d: '解除所有詛咒', req: { test: r => r.curses.length > 0, text: '身上沒有詛咒' }, go: E => { while (E.uncurse()); return '水面黑了又清，打了個嗝。'; } },
    { t: '丟進金幣', d: '30 金幣：擲出 9 以上，「歸還」雙倍', req: { gold: 30 }, use: { gold: 30 }, check: { s: 'luck', dc: 0, flat: 9 }, ok: E => { E.gold(60, 1); return '金幣還帶了朋友回來。'; }, bad: E => { E.insp(1); return '還給原主了。你的錢是撿來的。'; } }] });
  V('blind_angel', { name: '蒙眼天使', art: 'p_blindangel', biome: ['cathedral'], text: '蒙眼天使托著兩顆玻璃球：「我不看，所以我公平。」', ops: [
    { t: '選左手', d: '可能是稀有聖物，或炸傷全隊', go: E => { if (E.rng.chance(.5)) { E.relic(2, { min: 3 }); return '金色的光落進你手裡。'; } E.hurt(.18, 'all'); return '紅光一閃。它炸開了。'; } },
    { t: '選右手', d: '可能是一項成長，或是詛咒', go: E => { if (E.rng.chance(.5)) { E.card('level'); E.insp(1); return '裡面是你自己的笑聲。'; } E.curse(); return '空的。空的東西跟著你走了。'; } },
    { t: '解開布條', d: '繞到她背後，輕輕解開那個結。她說過她不看。', check: { s: 'dex', dc: 1, tag: 'stealth' }, ok: E => { E.card('level'); E.insp(2); E.reveal(['chest', 'seal', 'trap', 'mob']); return '她溫柔地看了你們一眼。'; }, bad: E => { E.hurt(.2, E.hi); return '「我說了，我不看。」'; } }] });

  /* ============ 血薔薇園 ============ */
  V('rose_bargain', { name: '飢餓的玫瑰', art: 'p_bigrose', biome: ['garden'], text: '最大的那朵花對你張開：餵我，我就給你開花的東西。', ops: [
    { t: '餵它血', d: '一人失去 30% 生命，獲得玫瑰骰', who: 1, go: E => { E.hurt(.3, E.hi); E.die('rose'); return '花瓣染紅，吐出溫熱的骰子。'; } },
    { t: '餵它藥水', d: '換罕見以上的聖物', req: { item: 'potion', soft: 1 }, use: { item: 'potion' }, go: E => { E.relic(2, { min: 2 }); return '它害羞地遞出一樣東西。'; } },
    { t: '剪下它', d: '對準花莖，一刀剪斷。失敗：全隊受傷，流血進下一戰', check: { s: 'str', dc: 1, tag: 'wild' }, ok: E => { E.gold(60); E.item('elixir'); return '花莖流出別人的血，和別人的錢。'; }, bad: E => { E.hurt(.15, 'all'); E.next1('n_bleed'); return '整片花叢都被冒犯了。'; } }] });
  V('tea_party', { name: '永恆的午茶', art: 'p_teaparty', biome: ['garden'], text: '三位貴婦的臉是花。「遲到這麼久，真有個性。」', ops: [
    { t: '優雅入座', d: '挺直背，拿起正確的那支湯匙。失敗：中毒進下一戰', check: { s: 'cha', dc: 0, tag: 'charm' }, ok: E => { E.heal(.25); E.relic(2); return '「你們是百年來最有禮貌的客人。」'; }, bad: E => { E.next1('n_poison'); E.insp(1); return '你用錯湯匙，換來更濃的一杯。'; } },
    { t: '指出茶有毒', d: '放下杯子，客氣地請她們先喝。', check: { s: 'wis', dc: 1, tag: 'insight' }, ok: E => { E.relic(2, { min: 2 }); return '「終於！我們都快無聊死了。」'; }, bad: E => { E.insp(1); return '「當然有毒，不然怎麼會好喝？」'; } },
    { t: '掀桌', d: '雙手抓住桌沿，數到三。失敗：引來戰鬥', check: { s: 'str', dc: -1 }, ok: E => { E.gold(55); E.next1('n_dice'); return '你們邊跑邊撿銀器，心情很好。'; }, bad: E => { E.fight({ biome: 'garden', note: '沒有禮貌的客人' }); return '桌子是釘死的。她們站了起來。'; } }] });
  V('stone_guests', { name: '石像賓客', art: 'p_guests', biome: ['garden'], text: '石像都舉著酒杯。有一尊表情驚恐，戒指還在發光。', ops: [
    { t: '取下戒指', d: '握住石手，把戒指一點一點轉出來。他好像在看你。', check: { s: 'dex', dc: 0, tag: 'lock' }, ok: E => { E.relic(2, { slot: 'hero' }); return '你一圈一圈慢慢轉，戒指拿下來了。'; }, bad: E => { E.gold(25); E.hurt(.08, E.hi); return '石手指斷了，割傷你的手，戒指也裂成幾塊金子。你把手指擺回去。'; } },
    { t: '解除石化', d: '摸摸石頭底下還有沒有脈搏，再慢慢喚醒他。', check: { s: 'wis', dc: 1, tag: 'heal' }, ok: E => { E.stat(G.get('class', E.h.cls).main, 2); E.insp(1); return '老騎士臨走前教了你們一招。'; }, bad: E => { E.xp(5); return '石頭只流下一滴眼淚。'; } },
    { t: '乾一杯', d: '全隊恢復 15% 生命，燈火 -5', go: E => { E.heal(.15); E.light(-5); return '石像似乎笑了。'; } }] });
  V('hedge_maze', { name: '會移動的樹籬', art: 'p_hedge', biome: ['garden'], text: '樹籬在背後合上，又在面前打開。', ops: [
    { t: '記住規律', d: '站著不動，數它多久換一次。數錯就得重頭來過。', check: { s: 'int', dc: 0, tag: 'puzzle' }, ok: E => { E.reveal(['seal', 'chest', 'gate']); E.xp(6); E.insp(1); return `「每十七步換一次。」${E.name}說。`; }, bad: E => { E.light(-15); return '你們一直回到同一座噴泉。'; } },
    { t: '直接砍過去', d: '舉起武器，照直線走。失敗：流血進下一戰', check: { s: 'str', dc: 0, tag: 'force' }, ok: E => { E.gold(35); E.item(); return '樹籬裡藏了不少東西。'; }, bad: E => { E.next1('n_bleed'); return '樹籬有刺。很多刺。'; } },
    { t: '閉眼走', d: '閉上眼，跟著風走。樹籬騙得了的只有眼睛。', check: { s: 'wis', dc: 1, tag: 'insight' }, ok: E => { E.relic(2, { min: 2 }); return '你站在沒人來過的涼亭裡。'; }, bad: E => { E.hurt(.12, 'all'); return '你走進了玫瑰叢。姿勢很堅定。'; } }] });
  V('last_waltz', { name: '最後的圓舞曲', art: 'p_masked', biome: ['garden'], text: '面具紳士伸出手。他胸口插著玫瑰，根從背後穿出。', ops: [
    { t: '與他共舞', d: '握住他的手，跟上那個沒人聽見的拍子。', check: { s: 'dex', dc: 0, tag: 'music' }, ok: E => { E.stat('dex', 1); E.next1('n_twenty'); return `他向${E.name}鞠躬，化成滿地花瓣。`; }, bad: E => { E.hurt(.12, E.hi); E.insp(1); return '你踩到他的腳，腳掉了。'; } },
    { t: '拔出玫瑰', d: '抓住花莖，一口氣往外拔。根扎得很深。', check: { s: 'str', dc: 1, tag: 'heal' }, ok: E => { E.relic(2); E.heal(.1); return '「啊，原來這就是不痛的感覺。」'; }, bad: E => { E.hurt(.18, E.hi); return '根比花長，而且不想出來。'; } },
    { t: '替他伴奏', d: '撿起地上的琴，替這支舞補上音樂。', check: { s: 'cha', dc: 0, tag: 'music' }, ok: E => { E.insp(2); E.gold(40); return '整座花園都在跳舞，小費亂飛。'; }, bad: E => { E.insp(1); return '你搶拍了。他轉得太快，面具都歪了。'; } }] });
  G.def('relic', 'firefly', { name: '小光團・啾', icon: 'lantern', c: '#ffe9a0', rar: 2, nodrop: 1, desc: '每走 4 步，有 1 步不耗燈火；戰鬥開始時，隨機一顆骰子 +5。', on: { lightLoss(run, e) { if (e.step && run.steps % 4 === 0) e.v = 0; } }, hooks: { roundStart(C) { if (C.round === 1) { const L = C.dice.filter(d => C.usable(d)); if (L.length) C.boost(C.rng.pick(L), 5); } } } });
  G.def('relic', 'glassbird', { name: '歪翅膀的玻璃鳥', icon: 'feather', c: '#a0e0ff', rar: 2, nodrop: 1, desc: '每場戰鬥第一顆擲出 1 點的骰子，換成 15 點。', hooks: { roundStart(C) { if (C.flags.bird) return; const d = C.dice.find(x => x.face === 1 && C.usable(x)); if (d) { C.flags.bird = 1; C.setFace(d, 15); } } } });
})(globalThis.G);
