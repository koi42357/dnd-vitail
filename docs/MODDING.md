# 萬獸聖窗・擴充指南

這個遊戲的引擎不認識任何一隻怪物、一張技能或一個事件。它們全部是「資料＋一小段函式」，寫好登記進去，
地圖、圖鑑、商店、獎勵、平衡測試就會自動用到。加內容不需要安裝任何東西，用記事本就可以。

## 五分鐘上手

1. 用瀏覽器開 `dev.html?mods=example`，會載入範例擴充包 [`mods/example.js`](../mods/example.js)（一隻新怪物、兩組編隊、一個事件、兩件聖物、一顆骰子、一個道具、一個技能、一個天賦）。
2. 複製 `mods/example.js`，改名成 `mods/my.js`，把裡面的內容換成你的。每個編號（第一個參數）都要是獨一無二的英文代號，建議加上自己的前綴，例如 `my_`。
3. 開 `dev.html?mods=my` 試玩；開 `tools/check.html?mods=my` 檢查有沒有打錯字，並讓機器人跑幾十趟看強弱。
4. 滿意之後正式加入：在 `src/manifest.js` 最下面的 `mods` 清單加上 `'../mods/my'`，再執行 `python tools/build.py`，重新產生可以分享的單一檔案 `index.html`。

> 進行中的冒險如果用到已經拿掉的內容，標題畫面會說明「暫時無法繼續」，存檔不會被刪除；把擴充包放回來就能接著玩。

## 檔案在哪裡

| 路徑 | 內容 |
|---|---|
| `index.html` | 打包好的單檔版，由 `tools/build.py` 產生，**不要直接改它** |
| `dev.html` | 開發版，直接讀 `src/` 的每個檔案，改完重新整理就看得到 |
| `mods/` | 擴充包 |
| `src/content/` | 所有內容：職業、怪物、事件、聖物、骰子、道具、生態域、花窗、對白 |
| `src/rules/` | 規則引擎（戰鬥、地圖、事件、局外成長），不碰畫面，所以能大量模擬 |
| `src/art/` | 每張插圖一個檔案，規範見 [`ART.md`](ART.md) |
| `src/gfx/`、`src/audio/`、`src/ui/` | 3D 與特效、音樂音效、介面 |
| `tools/` | 檢查、平衡、預覽、打包、自動試玩 |
| `tests/` | 回歸測試、新舊規則比對、截圖工具，以及 v1.0.1 的平衡基準 |

設計理由與數值定案寫在 [`DESIGN.md`](DESIGN.md)。

## 兩個基本觀念

**登記內容**：`G.def(種類, 編號, 資料)`。查詢用 `G.get('monster', 'goblin')`、`G.all('relic')`、`G.has(…)`。
要修改既有內容也很簡單，擴充包最後才載入，直接改就好：

```js
G.get('monster', 'goblin').hp = 30;
G.get('relic', 'lens').desc = '每回合使用的第一顆骰子 +4。';
```

**掛勾（hooks）**：在某個時機插入一段函式。戰鬥中的效果寫在 `hooks`，探索中的效果寫在 `on`。

```js
hooks: { battleStart(C) { … } }                    // C＝整場戰鬥
hooks: { dmg(C, e, owner) { … } }                  // e＝這次事件，owner＝持有這個效果的人（全隊聖物為 null）
hooks: { hit: mine((C, e, o) => { … }) }           // mine：只有「自己」是行動者（e.u）時才觸發
on:    { rest(run, e, hero) { e.v += .1; } }       // run＝這一趟冒險
```

## 戰鬥掛勾一覽

| 名稱 | 時機 | 可用／可改的欄位 |
|---|---|---|
| `battleStart` `roundStart` `turnEnd` `roundEnd` | 開戰／回合開始（骰子已抽好）／玩家回合結束／回合結束 | `C.round` 是第幾回合 |
| `dieUse` | 骰子放上技能、還沒結算 | `e.u` `e.die` `e.a.val`（可改點數） |
| `dieUsed` | 用掉骰子之後 | `e.u` `e.die` `e.a` |
| `attack` | 計算命中 | `e.plus`（加值）`e.crit`（重擊門檻）`e.force='hit'`（必中）`e.noCrit=1`（不會重擊）；`e.pre` 表示只是預覽 |
| `strike` | 計算基礎傷害 | `e.once`（一招只加一次）`e.base`（每一擊都加）`e.mul` `e.type` `e.r.hit` `e.r.crit` |
| `dmg` | 傷害套用前 | `e.u` 攻擊者、`e.t` 目標、`e.n`、`e.type`、`e.add`（加傷，一招對每個敵人只加一次）`e.each`（每一擊都加）`e.mul`（倍率）、`e.o.dot`（持續傷害） |
| `damaged` | 傷害算完、扣護盾之前，最後一次調整的機會 | `e.t` `e.u` `e.n`（可改，例如設上限）`e.type` `e.o.dot` |
| `hit` `missed` `crit` | 英雄打中／失手／重擊 | `e.u` `e.t` `e.a` |
| `hurt` `lethal` `death` | 失去生命／即將倒下（`e.save=true` 可救回）／倒下 | `e.t` `e.u` `e.n` |
| `heal` `healed` `gainBlock` `gainRes` | 治療前／治療後（`e.over` 溢補）／得到護盾／得到職業資源 | `e.n` 可改 |
| `applyStatus` | 附加狀態前 | `e.id` `e.n` `e.t` `e.u` |
| `heroDown` `victory` | 有英雄倒下／打贏這一場 | `e.t` |
| `foePlan` `foeAct` `foeStrike` `foeHit` `foeMiss` `foeActed` | 敵人決定意圖／開始行動／出手前／打中／落空／行動後 | `e.it` 意圖、`e.t` 目標、`e.hit` |
| `foeTarget` | 決定這一擊由誰承受。頭上的預告也會呼叫它，所以不可以有副作用 | `e.t` 可改成別的英雄（例如「代受苦難」） |
| `dieRoll` `dieChanged` `reroll` `rerollCost` `dieHex` | 擲出／點數改變／重擲／重擲費用／骰子異常（`e.stop=true` 可擋下） | `e.die`；`rerollCost` 的 `e.pre` 表示只是詢問價格，不要扣次數 |
| `sneak` `smite` `flip` `hold` | 內建技能自己觸發的時機：偷襲、天罰、翻面、預留骰子 | `e.u`，以及 `e.t` 或 `e.die` |
| `skillCost` `afterAct` `itemUsed` `summon` | 計算技能花費／行動完成／用道具／召喚 | `e.res` `e.acts` `e.hp`；`afterAct` 可從 `a.cost` 讀到實際花費 |

兩個補充：

- `whenDown: 1` 不是時機，而是標記。怪物倒下後，掛勾預設就不再執行；要寫「死亡時爆炸」這類效果，就同時加上它（見 `affixes.js` 的「爆裂」）。
- 你也可以自訂時機：在技能裡呼叫 `C.fire('my_event', { u: a.src })`，其他內容就能寫 `hooks: { my_event(C, e, o) { … } }`。請順手登記 `(G.customHooks = G.customHooks || []).push('my_event')`，檢查頁才不會把它當成打錯字。

**數值掛勾**以 `q_` 開頭，改 `e.v` 就會影響結果：`q_draw`（每回合抽幾顆）、`q_acts`（行動點）、`q_ac` `q_fort` `q_ref` `q_will` `q_def`（防禦）、`q_atk`（命中）、`q_val`（英雄骰值）、`q_die`（敵人骰值）、`q_crit`（重擊門檻）、`q_critMul`（重擊倍率）、`q_graze`（擦傷比例）、`q_half`（「成功者減半」的比例）、`q_keepBlock`（回合開始保留多少護盾）、`q_resMax` `q_resStart`（職業資源）、`q_cd` `q_uses` `q_perTurn_技能編號`、`q_reach`、`q_itemsPerRound`、`q_mod_str`…（屬性加值）。

**探索掛勾**（寫在 `on`）：`floor`（進新樓層）、`battleEnd`、`rest`（營地恢復比例）、`campExtra`（營地多幾個行動）、`price`（商店價格）、`loot`（戰利品倍率）、`xp`、`goldGain`、`lightLoss`（`e.step` 表示走路造成）、`sense`（察覺陷阱與暗門）、`ambush`（遭伏擊機率；設成 -9 就完全不會遭到伏擊）、`fieldHeal`、`fieldHurt`（`e.why==='trap'` 為陷阱）。

## 戰鬥中常用的工具

```js
C.live()  C.up()                 // 還活著的敵人／英雄
C.tier                           // 第幾層；數值用 3 + 2 * C.tier 這種寫法就會隨樓層成長
C.strike(a, 目標)                 // 依技能的 d 擲傷害並判定命中，回傳 {hit, crit}
C.damage(來源, 目標, n, 'fire', { dot: 1 })   // 直接傷害；dot 不會再觸發一般攻擊加成
C.heal(目標, n, 來源)  C.block(目標, n, 來源)  C.gain(英雄, n)      // 治療、護盾、職業資源
C.stack(目標, 'burn', 3, 來源)  C.clear(目標, 'burn')  C.cleanse(目標, 1)   // 狀態
C.boost(骰子, 3)  C.flip(骰子)  C.addDie({ face: 20 })              // 自己的骰子
C.foeDie(敵人, -4)  C.setFoeDie(敵人, 1)  C.hexDice(2, 'web')       // 敵人的骰子；讓玩家的骰子陷入異常
C.counter(英雄, 敵人, [1, 8], 'slash')  C.contest(a, 目標, 'will')   // 反擊；純檢定
C.summon('skeleton', { pow: .6 })  C.steal(敵人, 骰子)
C.rl(e, [2, 6])                  // 擲 2d6；在預覽時自動改取平均
C.ev('text', { u: 單位.uid, s: '跳出來的字', c: '#ffd35a' })
```

骰式寫成 `[顆數, 面數, 加值]`，`[2, 8, 1]` 就是 2d8+1。

## 各種內容怎麼寫

以下只列必要欄位，完整可執行的例子都在 `mods/example.js`。

### 特殊骰
```js
G.def('die', 'my_die', { name, c: '#顏色', rar: 1, desc,
  roll: (C, r) => Math.max(8, r.die(20)),          // 自訂擲法（選填）
  hit(C, a, d, t, x) { x.once += 5; }, pure: 1,     // 用它打中時；pure 表示沒有副作用，預覽會算進去
  used(C, a, d) { … } });                           // 使用後
```

### 聖物與裝備
`rar` 1 常見、2 罕見、3 稀有、4 首領。加上 `slot:'hero'` 就是由一位英雄配戴的裝備（每人最多三件）。`gain(run)` 會在取得當下執行一次；`nodrop:1` 表示只能由事件給。

### 道具
`target` 可用 `ally` `allies` `foe` `foes` `self`。`battle(C, t)` 是戰鬥效果，`field(run, h)` 是探索效果（回傳一句描述）；兩個都沒有就只在事件裡有用。

### 技能、天賦、子職業
```js
const { skill, talent, sub, mine } = G.H;
skill('fighter', 'my_skill', {
  name, icon: 'sword', kind: 'attack',      // attack／spell／support／trick
  reach: 'melee',                           // melee／ranged／leap（可跳過前排）
  target: 'foe',                            // foe foes ally allies self other die
  vs: 'ac',                                 // 對抗 ac／fort／ref／will；half:1 表示被抵抗仍有一半傷害
  type: 'slash', anim: 'attack', fx: 'slash',
  cd: 1, res: 0, acts: 1, uses: 0, perTurn: 0, need: { min: 10 }, rar: 1,
  lv: [{ d: [1, 8] }, { d: [1, 10] }, { d: [2, 8] }],           // ★ ★★ ★★★ 三級的數值
  desc: (p, x) => `造成 ${x.d} 點斬擊傷害。`,                      // p＝目前等級的數值；x.d 會自動加上屬性
  use(C, a, p) { if (C.strike(a, a.tgt).hit) C.stack(a.tgt, 'bleed', 2, a.src); } });
```
`lv` 裡也可以寫 `acts`／`res`／`cd`／`uses`／`perTurn`／`hpCost`，那一級就會改用新的花費（例如 `{ n: 5, acts: 0 }` 表示升到這級後不耗行動點）。
`die: 0` 表示不需要骰子（通常搭配 `res`）；`pmul: (C, a, t) => 倍率` 會同時套用到預覽；`changesDie: 1` 表示會改變骰子。
天賦可以加 `check: { dex: 2 }` 給檢定加值；子職業可以用 `grant: ['技能編號']` 直接教會一招。

### 新職業
複製 `src/content/classes/` 裡任何一段 `G.def('class', …)`，改掉編號與數值即可，選角畫面會自動多一扇窗。需要：

- 4 個起始技能（`start`），總共 8 個以上技能、6 個天賦、2 個子職業
- 一張插圖，編號與職業相同（見下方「插圖」）
- 台詞 `G.BARKS.職業編號 = { biome: {…}, start: […], … }`，情境名稱見 `src/content/barks.js` 開頭
- `locked: 1` 表示要先解鎖

### 怪物
```js
const { monster } = G.M;
monster('my_foe', { name, tier: 1, cr: 1, hp: 24, ac: 13, fort: 11, ref: 12, will: 10, atk: 4, row: 0,   // row 1＝後排
  weak: ['fire'], resist: ['cold'], immune: ['poison'], tags: ['beast'], voice: ['foe_growl', 1.2], desc, trait: ['特性名', '說明'], tip: '給玩家的提示',
  moves: { bite: { name: '撕咬', w: 3, d: [1, 8], type: 'pierce', fx: 'bite', vs: 'ac', cd: 0,
                   tg: 'one',                                   // one two all weak(最虛弱) back(後排) self ally allies
                   on: (C, f, h) => C.stack(h, 'bleed', 2), text: '命中時流血' } } });
```
- 數值一律以「第一層」為準，引擎會依樓層、燈火、異界刻度自動放大。
- `cr` 是「這隻有多難」，數字越大，同一場戰鬥分到的強度越低。發現某隻太強，先調高 `cr`。
- `w` 是出招權重；`when: (C, f) => …` 是出招條件；`ai(C, f, rng)` 可以完全自己決定（回傳招式名稱）。至少要有一招沒有 `cd` 也沒有 `when`。
- `use(C, f)` 寫非攻擊的招式；`kind` 可用 `curse` `guard` `summon` `buff` `heal` `charge`。
- 需要階段變化的首領請參考 `src/content/monsters/bosses.js`；血條刻度 `marks` 要和階段門檻一致。招式寫 `anim: 'heavy'` 會拉近鏡頭；加 `big: 1` 會先跳出招式特寫，留給招牌大招就好。首領倒下時，在場的其他敵人會一起碎裂（不算擊殺、不觸發死亡效果），所以召喚技可以放心給。
- 招式可以加 `show: { fx, anim }`，只換畫面上的特效與動作，不影響規則、傷害類型和 `compare.py`。例如規則上是咬，畫面上要甩尾時用。
- `voice` 是叫聲（可再給音高），遇敵、出大招與倒下時會播放；不寫就依 `tags` 自動挑。長在地上、不該跑到目標面前的怪物加 `rooted: 1`。可用的有 `foe_growl` `foe_shriek` `foe_clank` `foe_squish` `foe_hiss` `foe_chant`。

**編隊**決定怪物怎麼出現：
```js
G.def('group', 'my_g1', { biome: 'crypt', name: '隊伍名稱', m: ['my_foe', 'skeleton'], text: '遭遇時的一句話。' });   // elite: 1＝菁英
```

### 事件
```js
G.def('event', 'my_event', { name, art: 'p_altar', text: '場景描述', biome: ['crypt'], floor: [1, 2],   // 後兩項選填
  ops: [
    { t: '選項文字', d: '後果提示', go: E => { E.gold(30); return '結果描述'; } },
    { t: '需要檢定', check: { s: 'dex', dc: 0, tag: 'lock' }, ok: E => '成功', bad: E => { E.hurt(.1, E.hi); return '失敗'; } },
    { t: '需要道具', req: { item: 'rope' }, use: { item: 'rope' }, go: E => '…' },
    { t: '離開', leave: 1, go: () => '…' }],
  nodes: { 下一頁: { text, ops: […] } } });          // 在 go／ok 裡用 E.goto('下一頁')
```
- `check.s` 是屬性，`dc` 是難度修正（0 普通、2 困難、-2 簡單），`tag` 是專長，擁有該專長的職業會有加值。寫成 `s:'luck', flat: 11` 則是純運氣。
- `req` 可用 `item` `gold` `insp` `key`，條件不符時選項會變灰；`item` 再加 `soft: 1` 就改成沒有那件道具時直接隱藏。`cls`（隊伍裡要有某職業）不符時一律隱藏。其他條件寫成 `req: { test: run => run.light >= 30, text: '燈火不足' }`。
- `d` 是選項底下的小字，寫一句有代入感的動作，大致暗示會發生什麼，不寫扣多少。重的代價（詛咒、傷痕、戰鬥、負面狀態）接在後面寫「失敗：…」；交易要寫清楚數字。小字裡的詞會自動配上圖示（`src/ui/choice.js` 的 `HK`），動作句要避開那些詞，以免冒出不相干的圖示。
- 說明裡會隨樓層變的數字，把三層都寫出來，例如 9／15／21；之後改數值時說明要一起改。
- 窗上的小圖示是從 `d` 的文字推出來的：好處在左、壞處在右。一件事一個短句，用逗號隔開，用詞照現有的寫：`燈火 +20`、`全隊失去 16% 生命`、`三件道具`、`一顆骰子換聖物`（換字前面算代價）、`成功：先手突襲。失敗：流血進下一戰`。認得的字列在 `src/ui/choice.js` 的 `HK`，有新的好處或代價就加在那裡。
- 每個選項在畫面上是一扇花窗。不用派人的選項，窗裡鑲的圖樣會依選項文字自動挑（`src/ui/choice.js` 的 `DEED`）；挑得不對就寫 `icon: '圖示名稱'`。
- `who: 1` 會請玩家指定一位英雄。`E.hi` 是目前行動的英雄、`E.name` 是名字。
- 常用結果：`E.gold E.heal E.hurt E.light E.insp E.xp E.key E.item E.relic E.dice E.die E.card E.cut E.give E.curse E.uncurse E.stat E.maxHp E.scar E.shard E.fight E.reveal E.next1`。比例寫小數（`E.heal(.2)` 是 20% 最大生命），固定值寫整數。`E.cut()` 讓玩家交出一顆骰子、`E.give()` 交出一件道具，兩者都不能反悔（`E.cut(1)` 可以）。
- 開戰用 `E.fight({ biome: 'crypt', note: '棺中之物' })`：`note` 是這場戰鬥的標題，另可加 `gid`（指定編隊）、`elite: 1`、`ambush: 'hero'`（我方突襲）或 `'foe'`（遭到伏擊）。
- 遇過的事件接下來兩趟幾乎不會再出現。如果每次內容都不同（例如連續劇情），加上 `again: 1` 就不受限制。
- 專長標籤：`force` 蠻力、`guard` 護衛、`smith` 鍛造、`lock` 開鎖、`trap` 機關、`stealth` 潛行、`endure` 耐力、`wild` 野性、`arcane` 奧術、`lore` 學識、`puzzle` 解謎、`holy` 神聖、`heal` 醫療、`insight` 洞察、`charm` 交涉、`music` 音律、`lie` 欺瞞、`occult` 祕儀、`curse` 咒術、`see` 觀察。
- 聖印謎題（`special: 'seal'`）與陷阱的寫法見 `src/content/events/hazards.js`。

### 新的樓層
加一段 `G.def('biome', …)`（格式見 `src/content/biomes.js` 開頭），再替它寫幾組編隊與一位首領，路線選擇、地圖、材質、燈光、首領、結局就全部接上。

### 新增麻煩（異界刻度 4 以上，每下一層之前二選一）

在 `src/content/woes.js` 加一段 `G.def('woe', …)`，欄位說明在檔案開頭；卡片上的圖加在 `src/ui/places.js` 的 `P.woeArt`。`line` 只能有一句話。`w` 是輕重，兩種差太多不會放在一起，用 `Sim.walk(隊伍, 種子, { asc: 4, woe: '編號' })` 量通關率再決定。想看某一種在迷宮裡的樣子：`python tools/play.py shot --at 1 --asc 4 --woe 編號`。
**把 `tier` 寫成 4，遊戲就會變成四層**，數值表會自動往上推算。最後一層的生態域需要 `ending`。

### 其他
- **狀態**：`G.def('status', …)`，見 `src/content/status.js`。`bad: 1` 是負面（可被淨化）、`dur: 1` 每回合 -1、`decay` 每回合衰減比例、`max` 上限、`boss` 對首領的效力（0＝免疫）、`lock: '原因'` 使該英雄完全不能行動。
- **異變**（每日試煉與自訂冒險）：`G.defNode('my_mut', { mut: 1, name, icon, c, desc, apply(run, rng) {…}, hooks, on })`。
- **誓言**：`G.def('feat', 'my_feat', { n: 獎勵碎片, name, desc, test: (run, win, meta) => … })`。
- **營火對話**：`G.BANTER.push({ id: 'my1', who: ['fighter', 'rogue'], lines: [['fighter', '台詞'], ['*', '旁白']] })`。
- **詞綴、詛咒、個性**：`affix`、`curse`、`trait`，照著同名檔案的格式即可。

## 插圖、圖示、特效與音效

- **換色**最快：`G.figureVariant('my_foe', 'goblin', { skin: '#6a7fb8' })` 沿用原圖的動作與裂紋，只換顏色。開 `tools/gallery.html`、點一下圖，就會列出它所有顏色的名稱。
- **全新插圖**：照 [`ART.md`](ART.md) 寫一個 `G.figure(…)`。同一份資料會自動變成圖鑑插圖、頭像、骨架動畫與死亡時碎裂的玻璃片。預覽開 `tools/gallery.html?mods=my&fig=編號`。
- **圖示**：可用名稱全部列在 `tools/icons.html`。
- **招式特效**（`fx`）：
  - 近戰：`slash` `sweep` `whirl` `heavy` `execute` `lust` `stab` `rapier` `backstab` `envenom` `impact` `trip` `mace` `smash` `hammer` `wrath` `quake` `punch` `kick` `palm` `flurry` `claw` `bite` `whip` `acid` `engulf` `dive`
  - 遠程與法術：`knife` `fan` `arrow` `axe` `missile` `eldritch` `beam` `prism` `wave` `breath` `fire` `fireball` `frost` `nova` `chain` `holy` `smite` `guide` `brand` `drain` `dark` `curse` `poison` `sound` `whisper` `souls` `song` `shatter` `glass` `stone` `dust` `web` `coins` `petal` `crow` `sleep`
  - 給自己人與其他：`heal` `bless` `ward` `guard` `buff` `haste` `rage` `roar` `smoke` `summon` `spirits` `mirror` `dice` `mark` `blood` `revive`
  - 新增一種：在 `src/gfx/battlefx.js` 的 `G.FXT` 加一段。火燒、冰寒、魅惑、暈眩這些是狀態自己的持續特效，不能當招式的 `fx`。
- **打法**：同一種特效可以換一種出手的樣子，技能或怪物招式多寫一欄就好；不寫會依特效與傷害類型自動挑（`src/gfx/strikes.js` 的 `G.STRIKE`）。
  - `way` 怎麼接近：`step` 踏步、`pass` 掠過、`thrust` 突刺、`fence` 擊劍、`leap` 躍起劈下、`swing` 橫掄、`ram` 衝撞、`low` 滑鏟、`rush` 近身連打、`phantom` 殘影、`fly` 飛踢、`shadow` 繞到背後、`across` 橫掃全場、`spin` 旋身、`pounce` 撲咬、`dive` 俯衝、`stomp` 踏地、`stay` 原地出手、`lean` 探身。
  - `re` 命中反應：`cut` `pierce` `crush` `knock` `jab` `launch` `topple` `shove` `juggle` `yank` `gnaw` `rake` `stagger` `burn` `freeze` `jolt` `lifted` `drag` `quiver` `sway` `push` `rattle` `petrify` `blind`。
  - `brk` 被這招打倒時怎麼碎：名稱在 `src/gfx/fx.js` 的 `BREAK`。
  - 改完用連環圖比較：`python tests/capture/strikes.py melee 你的技能編號`，或直接開 `tools/strikes.html?s=技能編號,怪物.招式`（用法寫在檔案開頭）。
- **動作**（`anim`）：`attack` `stab` `heavy` `shoot` `kick` `cast` `buff` `block`。
- **音效**：`src/audio/sfx.js` 加一筆 `def`；全部可在 `tools/audio.html` 試聽。叫做 `fx_特效名稱` 的音效，會在用到那種特效時自動播放。

## 檢查與平衡

| 做什麼 | 怎麼做 |
|---|---|
| 找出打錯字、缺插圖、會卡住玩家的選項 | 開 `tools/check.html?mods=my`，沒有紅字就可以 |
| 看強弱（不用裝任何東西） | 同一頁按「跑 60 趟」 |
| 看強弱（完整報告，需要 Python） | `python tools/balance.py --mods my`，會列出每個職業、子職業、首領、每組編隊 |
| 試改數值而不動檔案 | `python tools/balance.py --pre 試改.js` |
| 讓機器人真的操作介面找錯誤 | `python tools/autoplay.py --mods my --opt "{god:1}"`（加上 `keys:.2` 會同時隨機亂按鍵盤，`hosted:1` 會用 claude.ai 檢視器的版面） |

目標值（異界刻度 0、沒有任何局外加成）：熟練玩家約八成通關、一般玩家約六成；各職業與平均相差不超過一成；一般戰鬥 2~4 回合、菁英 3~5 回合、首領 5~8 回合。
整體難度旋鈕是 `src/rules/combat.js` 的 `G.BAL`。

改完程式後執行 `python tests/run.py` 做一次回歸測試；只改介面或演出時，再用 `python tests/compare.py` 確認規則沒有被動到。所有測試的說明在專案根目錄的 [`HANDOFF.md`](../HANDOFF.md)。

Python 工具會自己開一個看不見的瀏覽器（Edge、Chrome 或 Chromium），結束時自動關掉。需要的套件用 `pip install -r tests/requirements.txt` 安裝。

## 放上網站

`python tools/site.py https://你的網址/` 會重新打包，並在 `site/` 產生可以直接上傳的版本：遊戲本體、分享預覽圖、分頁圖示、加入手機主畫面的設定。把資料夾裡的檔案原封不動傳到任何靜態網站（例如 GitHub Pages）就能玩，放在子目錄也沒問題。美術改過之後加 `--art` 重畫預覽圖與圖示。

目前的網站是 <https://koi42357.github.io/dnd-vitail/>，檔案在 `gh-pages` 分支。`site/` 就是那個分支（第一次先執行 `git worktree add site gh-pages`）。之後要更新，在專案根目錄依序做：

1. 改 `src/core/ns.js` 的版本號，並在 `src/content/news.js` 最上面加一筆更新日誌。遊戲裡（標題與聖堂的「更新日誌」）和網站的說明頁都用這一份，寫玩家看得懂的話，一行一件事；忘了寫，`python tests/run.py content` 不會過
2. `python tools/site.py https://koi42357.github.io/dnd-vitail/`
3. `git -C site add -A`
4. `git -C site commit -m "這次改了什麼"`
5. `git -C site push origin gh-pages`

推上去約半分鐘後網站就會換成新版，玩家的進度會保留。

## 常見問題

- **畫面沒有變**：確認開的是 `dev.html`，不是打包好的 `index.html`；後者要重新執行 `tools/build.py`。
- **新怪物從來沒出現**：要編進 `group` 才會出現；檢查頁會提醒。
- **說明裡出現 undefined**：`lv` 三級的欄位名稱要一致；檢查頁會列出是哪一個。
- **效果完全沒發動**：多半是掛勾名稱打錯字，檢查頁會直接指出哪一個不存在。
- **想完全取代某個內容**：用同一個編號再 `G.def` 一次即可，主控台會提示「重複定義」，以最後一次為準。
