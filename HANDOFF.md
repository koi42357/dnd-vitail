# 萬獸聖窗 VITRAIL・交接文件

更新日期：2026-12-27

## 先看這裡

- 正式網站 <https://koi42357.github.io/vitrail/> 是 **v1.0.1**。
- 這個 repo 的 `main` 是 **v1.0.1 加上開發中的 1.1.0**。1.1.0 的五項改善和手機版面修正都寫完，自動測試全部通過，**還沒打包、還沒上線**。
- 要玩開發版請開 `dev.html`。**`index.html` 還是舊的 v1.0.1**，版本號（`src/core/ns.js`）也還沒改，要等專案主人同意更新才會重新打包。
- 第一個 commit 就是上線的 v1.0.1，所以想看這一輪改了什麼：`git diff $(git rev-list --max-parents=0 HEAD) HEAD -- src css dev.html`。
- 接手第一步：照「測試環境」裝好，跑 `python tests/run.py`，全部通過後照「接下來的順序」做。

## 1.1.0 改了什麼

| 玩家的回饋 | 做法 | 主要程式 |
|---|---|---|
| 滑鼠想一直停在敵人身上 | Q／E 換角色、1～6 選技能（同一個數字再按一次就出手）、A／D 選骰、R 重擲、F 解骰、空白結束回合；滑鼠指著誰就瞄準誰 | `src/ui/battlekeys.js`、`src/ui/battle.js` |
| 各種攻擊看起來都像撞擊 | 每種攻擊有自己的接近方式、武器光帶、命中反應、碎裂方式與音效；11 種傷害類型的數字各有字形、顏色與圖示 | `src/gfx/strikes.js`、`battlefx.js`、`fx.js`、`battle3d.js`，`src/audio/sfx.js` |
| 看不懂傷害怎麼算 | 出手前把算式一格一格排出來：骰子＋加值 對 防禦、基礎傷害、倍率、最後的數字 | `src/ui/ledger.js`；規則透過事件的 `K` 欄位交出帳本 |
| 職業資源不明顯 | 移到骰盤上方的行動者列，直接用大圖示畫出還剩幾個 | `src/ui/battle.js`、`css/style.css` |
| 解開被困的骰子會誤花行動力 | 先開小窗選由誰付，選了才扣；連點、連按都不會誤扣 | `src/ui/battle.js` |

新手教學（戰鬥 7 步）和說明頁（新增「傷害」分頁）也一起更新了。規則與平衡完全沒有動。

### 手機版面與特殊設定的修正

前三項的初版來自 `claude/mobile-layout-fixes` 分支（雲端工作階段做的，已經合併進 `main`，不要再接著它做），合併時重新量過再補強；後面幾項是合併後查出來的。標 ★ 的在正式站 v1.0.1 也有。

| 問題 | 做法 |
|---|---|
| 花費標籤蓋住技能名稱 | 標籤縮小、名稱往下移。初版把標籤往上推，結果改成壓到職業資源列，所以重算位置，兩邊都不碰 |
| 戰鬥中旋轉手機，骰子偏離骰盤 | 真正的原因是按鈕的過場動畫連版面尺寸一起漸變，量位置時還沒變完。`.ht`、`.tb`、`.skb` 改成只對顏色與位移做過場 |
| 直拿時說明頁分頁掉到第二行 | 分頁平均分配寬度 |
| ★ 手機橫拿帶 5～6 招時，技能名稱被切掉 | `fitSk()`：放不下時依序省掉小圖示、把大圖示退到背景、縮小字 |
| ★ 戰鬥中改文字大小，骰子偏 17 px | `A.apply` 改了字級就重新對位 |
| ★ 系統開「減少動態」時，傷害數字、回合橫幅、招式名稱完全看不到，提示動畫變成高速閃爍 | 這些文字改成原地停留再淡出，循環動畫停掉，鏡頭不震 |
| 直拿時血條被頭像列蓋住 | `hudTop()` 把介面最上緣告訴鏡頭，戰場往上移（`battle3d.js` 的 `frame`） |
| 資源列超出畫面 | `fitAct()`：依序省掉文字標籤、英雄名字、把圖示靠攏；圖示和數字永遠都在 |
| 選卡、選英雄對話框的按鈕超出畫面 | 卡片列可以捲動，按鈕固定留在畫面裡 |
| ★ 連不上 Google 字型時，整頁空白 22 秒 | 字型改成不擋頁面，最多等 2.6 秒就先用系統字；字型晚到時標題會重畫 |
| ★ 手機直拿的結算畫面，角色被面板擋住 | 鏡頭讓角色站到畫面底部，面板最高只到角色頭頂，內容放不下時可以捲動（`src/ui/end.js` 的 `place`） |

| ★ 最後一個敵人消失的瞬間剛好重排版面（旋轉手機、自動降畫質），版面計算會出錯 | `battle3d.js` 的 `layout`：沒有敵人就不排（新的模擬工具第一次跑就抓到的） |

## 模擬遊戲的工具

給開發測試用，**玩家看不到，也不會打包進遊戲**。入口是 `tools/play.py`，完整選項直接執行 `python tools/play.py` 就會列出來。

| 要做什麼 | 指令 |
|---|---|
| 只跑規則，看通關率與死在哪裡 | `python tools/play.py fast --seed a --n 100` |
| 不畫圖，自動操作真的介面找錯誤 | `python tools/play.py auto --seed a --n 4 --size 1280x720,844x390` |
| 從第二層首領開始玩 | `python tools/play.py auto --at 2-boss` |
| 跳到某處，在指定的毫秒截圖 | `python tools/play.py shot --at 2-boss --t 0,1500,4000` |
| 重看 `auto` 第 150.5 虛擬秒發生的事 | `python tools/play.py shot --seed a --auto --vt 150.5`（`--at`、`--party`、`--size`、`--opt` 要和 `auto` 一樣） |
| 確認結果真的可以重現 | 任何 `auto` 指令加上 `--twice` |

- **種子**：`?rs=種子` 固定畫面亂數、日期與排序，並關掉聲音；遊戲本身的種子由 `T.jump`、`T.auto` 的 `seed` 決定。`play.py` 的 `--seed` 會一起設定。
- **時間**：`WARP` 可以暫停、單步、走到某個時刻或某個條件成立（`tools/clock.js`）。
- **跳關**：`T.jump({at:'2-boss'})`（`tools/ui.html`）。會先用規則模擬從第一層真的打到那裡，所以等級、裝備、傷勢都合理。中途全滅就換下一個種子重來。
- **不畫圖**：`?draw=0` 連貼圖都不做。結果和有畫圖時完全相同，但看不出美術或繪圖的問題，那些要用 `shot` 或實際看畫面。
- **給專案主人試玩的版本**：`python tools/playtest/make.py` 會做出帶控制面板的單一檔案，放在 `out/playtest/`。做好後更新 claude.ai 上的「萬獸聖窗・試玩版」：<https://claude.ai/artifact/2jbsDAGiG7sjhFHNeABEbP>（只有專案主人看得到，沒有雲端存檔，進度和正式版分開），不要放進 repo 或正式網站。改了 `T.jump`、`auto.js`、`walk.js` 之後要重做一份，確認面板還能用。
- **十種介面版本（等專案主人挑）**：樣式在 `tools/playtest/ui.css`，鏡頭調整與切換在 `tools/playtest/ui.js`，只存在試玩版，遊戲本體還沒改。1 單列、2 手牌、3 圓盤、4 指令窗、5 骰台、6 無框、7 羊皮書、8 大磚、9 尖窗、10 側欄。都共用同一套精簡（同一件事只說一次、拿掉副標籤）。重新排版只做了桌機與平板；手機只換顏色材質，排列要等選定後再做。選定後：把那一版搬進 `css/style.css`、鏡頭搬進 `battle3d.js` 的 `frame`，其餘刪掉，再跑 layout。
- `tests/run.py sim` 檢查以上的保證。`tools/autoplay.py` 用真實秒數截止，也不固定亂數，適合隨機找問題；找到後要重現就用 `play.py`。
- 模擬時地圖會和玩家用同一個種子玩到的不同，因為排序法換掉了（見「還沒修的問題」第 1 項）。

## 測試進度

環境：Windows 10、Edge、RTX 2060，2026-12-27。除了最後兩列，都是用合併手機修正之後的程式跑的。

| 測試 | 結果 |
|---|---|
| `tests/run.py` 回歸測試 | 828 項全過 |
| `tests/compare.py` 新舊規則比對 | 48 趟、666 場戰鬥、129,160 個事件，不同 0 |
| `tests/lost.py` 繪圖資源遺失 | 10 個情境全過（43 項） |
| `tests/flow.py` 第一次遊玩流程 | 三種裝置，加上「字型網站沒有回應」，全過（56 項） |
| `tools/autoplay.py` 自動試玩 | 手機橫拿、直拿與有網址列的矮螢幕，加上最大文字、低畫質、減少動態、claude.ai 版面都跑過，找到的問題都修了。「不會死」模式有一趟從標題玩到通關結局；一般模式打到第三層戰敗，結算也正常 |
| `tests/capture/screens.py` 全部畫面 | 電腦、手機直拿、手機橫拿各 20 個畫面，沒有錯誤，截圖總覽也看過 |
| `tests/capture/perf.py` 招式效能（合併前量的） | 114 招播放無錯誤，粒子最多 365 顆，1920×1080 平均每格約 1 毫秒 |
| 新音效的響度（合併前量的，之後沒有動過音效） | 都在標準內 |

另外，雲端工作階段回報在合併前的分支上跑過 `run.py`（143 項，不含雲端存檔）與 `compare.py`（不同 0），所以測試工具在雲端應該能用。這是對方的回報，這裡沒有另外驗證。

加入模擬工具之後，在雲端（Linux、沒有顯示卡）跑過：`compare.py` 不同 0；`run.py` 的 `sim` 26 項、`layout` 297 項、`pick` 100 項、`ending` 126 項全過；`play.py auto` 從第二層起玩四種尺寸，0 個問題。加入之前的 `main` 在雲端跑過 `content`、`rules`、`keys`、`coach`、`calm`，全過；`cloud` 有 2～3 項不過，每次不同，是測試裡固定的等待時間對雲端太短（放寬等待後全過）。`flow.py` 只跑完電腦版：16 項過，1 項不過是沒有顯示卡產生的 WebGL 效能警告；手機兩種和字型那一項這次沒跑完。

### 還沒測的

只剩需要真人的兩項：

1. **真的手機**：到目前為止都是桌機瀏覽器模擬觸控與尺寸。最該看的是旋轉螢幕、網址列收放、切到別的 App 再回來。
2. **音效用耳朵聽**：只量過響度與頻譜，需要真人聽聽看各種打擊聲像不像。

## 還沒修的問題

1. **每日試煉在不同瀏覽器的地圖不一樣。** 只影響和別人比成績，自己玩沒有差別。專案主人說**先不用修**，除非他們提起，或剛好要改地圖生成。原因有兩個：
   - `src/rules/dungeon.js` 的 `spread` 在 `sort` 的比較函式裡抽亂數，抽幾次取決於瀏覽器。改成先替每一格算好分數再挑最高的，就會一致（在副本上試過 60 天）。後來發現同一個瀏覽器裡也會變：程式跑久了被瀏覽器最佳化之後，同一個種子會長出不同的地圖。模擬工具用固定的排序法避開（`tools/steady.js`），遊戲本體沒有動。
   - 讀完六封信的玩家，「黑色的信」會退出事件池（`src/content/events/general.js` 的 `need`），所以事件和別人不同。
2. **`docs/MODDING.md` 的特效清單還是舊的。** 要補：
   - 新特效名稱：`acid axe backstab blood brand dive engulf envenom execute guide hammer lust mace palm rapier revive smash souls trip whirl whisper wrath`。
   - 文件列了、但其實不能當招式特效的：`burn charm chill hex stun`（它們是狀態的持續特效，要從清單拿掉）。完整清單在主控台輸入 `Object.keys(G.FXT)`。
   - 新的寫法：招式可寫 `way`（怎麼接近）、`re`（命中反應）、`brk`（怎麼碎），可用的名稱在 `src/gfx/strikes.js`；叫做 `fx_特效名稱` 的音效會自動對應。
   - `tools/strikes.html` 連環圖的用法。

## 測試環境

遊戲本身不需要安裝任何東西。測試需要 Python 3.10 以上，和 Edge、Chrome、Chromium 任一個。

```bash
pip install -r tests/requirements.txt
```

在 Linux 或雲端上：

```bash
# 沒有瀏覽器時
pip install playwright && playwright install --with-deps chromium
# 截圖裡的中文變成方框時
sudo apt-get install -y fonts-noto-cjk
```

- 瀏覽器會自動尋找；找不到就用環境變數 `CDP_BROWSER` 指定執行檔的完整路徑。
- 沒有顯示卡時會改用處理器畫圖，**慢很多**。先跑不用畫圖的 `compare.py`、`balance.py`、`run.py content`；需要畫面的加上 `--jobs 1`，並放寬等待：`run.py --timeout 400`、`lost.py --slow 5`、`flow.py --slow 5`。逾時不一定是遊戲壞掉，先放寬再判斷。上面那台電腦改用處理器畫圖時的參考時間：`layout` 一項約 30 秒、`calm` 與 `ending` 一項約 1 分鐘、`pick` 約 2 分鐘，都通過。
- 連不到外網時，`flow.py` 的「字型載入」和「晚到的字型會補上」會失敗，這是正常的。遊戲本身最多等字型 2.6 秒。
- 正式站還是 v1.0.1 的時候，用 `flow.py --url` 去測它，「字型網站沒有回應」會不過；更新到 1.1.0 之後就會過。
- 測試跑完或被中止時，背景的瀏覽器都會自動關掉；被中止時留下的暫存檔，下次執行會自動清掉。同時跑好幾支時，每支要用不同的 `CDP_PORT`（例如 9341、9342）。

## 測試指令

都在專案根目錄執行。時間是上面那台電腦的大約值，輸出放在 `out/`（不進版控）。

| 指令 | 檢查什麼 | 時間 |
|---|---|---|
| `python tests/run.py` | 下面這張表的全部項目 | 約 3 分鐘 |
| `python tests/run.py rules keys --jobs 1` | 只跑名字開頭符合的項目，一次一項 | 約 30 秒 |
| `python tests/compare.py` | 規則和 v1.0.1 是否完全相同 | 約 30 秒 |
| `python tests/lost.py` | 手機收回繪圖資源後，能不能接回原處 | 約 1.5 分鐘 |
| `python tests/flow.py` | 第一次打開到走進迷宮、重新整理後接續、字型網站沒有回應時打不打得開 | 約 1.5 分鐘 |
| `python tools/autoplay.py --n 4 --sec 80 --opt "{god:1,kb:.6}" --size 1366x768,390x844,844x390,1920x1080` | 機器人真的操作介面玩，找錯誤、卡住、版面超出 | 約 80 秒 |
| `python tools/balance.py` | 通關率、職業、首領與每組編隊的強弱 | 約 50 秒 |

`tests/run.py` 裡面有這些項目：

| 名稱 | 檢查什麼 |
|---|---|
| `content`、`rules` | 內容有沒有錯字與缺圖、規則細節 |
| `cloud` | 雲端存檔同步（用假的雲端） |
| `coach`、`keys` | 新手教學、鍵盤與解骰 |
| `layout` | 戰鬥版面：九個職業的全部技能 × 8 種螢幕 × 標準字與大字，看名稱、標籤、骰子、血條、資源列 |
| `pick` | 選卡與選英雄對話框：用說明最長的卡片，看按鈕按不按得到 |
| `ending` | 兩個通關結局，以及通關、戰敗、中途折返的結算 |
| `sim` | 模擬工具：同種子完全相同、不畫圖不影響結果、時鐘控制、跳關 |
| `calm` | 系統開「減少動態」時，數字與橫幅是否看得到、介面會不會閃 |

看畫面用的工具，沒有自動判斷對錯，要自己看圖：

| 指令 | 用途 |
|---|---|
| `python tools/multi.py tests/ui/battle-status.json out/battle --sheet 3` | 執行 `tests/ui/` 的任一個步驟檔並截圖 |
| `python tests/capture/screens.py --size 390x844` | 遊戲的 20 種畫面各截一張 |
| `python tests/capture/strikes.py melee f_slash,r_stab,skeleton.slash` | 招式連環圖，比較各種攻擊的差別 |
| `python tests/capture/slow.py smash barbarian,cleric,wizard 0 b_smash` | 在戰鬥介面慢動作連拍一招 |
| `python tests/capture/numbers.py` | 11 種傷害數字的樣式 |
| `python tests/capture/perf.py --part 1/3` | 每一招的粒子數與耗時 |
| `python tests/capture/spectro.py blunt fx_mace,fx_punch` | 音效的頻譜圖 |
| `python tools/cdp.py eval tools/audio.html "await testAll({only:'^fx_'})"` | 音效的響度 |

## 平衡基準

- `tests/baseline/v1.0.1/`：v1.0.1 的規則與內容原始碼，`compare.py` 拿它來比。
- `tests/baseline/balance-v1.0.1.md`：定案時的通關率、職業、首領與編隊數字，附上重跑的指令。
- 刻度 0、沒有局外加成：熟練玩家 85%、一般玩家 67%。設計目標是 80% 與 60% 左右，各職業與平均相差一成以內。
- 之後如果刻意調整規則，`compare.py` 本來就會出現不同。確認影響符合預期、平衡重新跑過後，再把新版放進 `tests/baseline/` 當新的基準。

## 接下來的順序

1. 更新 `docs/MODDING.md` 的特效清單（見「還沒修的問題」第 2 項）與 `docs/DESIGN.md`。
2. 請專案主人用自己的手機玩一輪開發版、聽聽看音效，有問題就修。
3. `src/core/ns.js` 的版本改成 `1.1.0`，執行 `python tools/build.py` 重新打包，再對打包好的檔案跑一次：`python tests/flow.py --url index.html`。
4. **問過專案主人之後**，才更新正式網站。

## 更新正式網站

網站在另一個**公開** repo `koi42357/vitrail`，推上去就等於公開更新，**每次都要先得到專案主人同意**。這裡沒有收進 `site/`，因為它是產生出來的：

```bash
git clone https://github.com/koi42357/vitrail.git site
python tools/site.py https://koi42357.github.io/vitrail/
git -C site add -A && git -C site commit -m "這次改了什麼" && git -C site push
```

claude.ai 上另有一份只有專案主人看得到的版本，標題是「萬獸聖窗」，目前也是 v1.0.1。更新時換掉它的 `index.html` 就好，其他設定（雲端存檔等）會保留；一樣要先問過。

## 改程式前要知道的事

- **規則和畫面完全分開**：`src/rules` 不碰畫面，只送出事件；`src/gfx/battle3d.js` 依序演出。只改介面或演出時，改完一定要跑 `compare.py`，不同要是 0。
- 不要改變 `rng` 的呼叫順序，否則同一個種子會變成不同的冒險。
- 全部是傳統 `<script>`，掛在全域的 `G`，沒有套件也沒有編譯步驟。新增檔案要列進 `src/manifest.js`。
- `css/style.css` 是全域的。加新的類別名稱前先搜尋有沒有重複，曾經因為 `.me` 重名，讓圖示放大到蓋住整個畫面。
- 版面有三種：電腦、手機直拿、手機橫拿（高度 560px 以下）。改介面三種都要看，改完跑 `python tests/run.py layout pick ending`。
- 介面上的 `transition` 不要寫成「全部屬性」。骰子畫在另一張畫布上，位置是量按鈕算出來的，尺寸有過場就會量錯。
- `dev.html` 的字型不要改回直接寫 `<link rel="stylesheet">`，否則連不上字型網站的人會看到二十幾秒的空白頁。
- 新增「出現後會自己消失」的文字時，要同時在 `css/style.css` 的 `prefers-reduced-motion` 區塊給它停留時間，否則開了「減少動態」的人會看不到。
- 所有插圖、特效、音樂、音效都由程式產生，不放外部素材，也不使用受版權保護的 D&D 專有怪物與名稱。
- 遊戲文字用繁體中文、台灣用語。專案主人最重視美術與代入感。
- 加內容看 `docs/MODDING.md`，設計理由看 `docs/DESIGN.md`，畫圖看 `docs/ART.md`。

## 之後的想法（專案主人說先不做）

- 多人合作模式，每人帶一隻自己養的角色、自己選職業。
- 單人模式維持固定職業角色；之後可以考慮帶自己養的角色下去探索。

當時給過的建議（專案主人還沒表態）：

- 多人最多三人合作，每人一隻獸人，共用桌上的骰子；不做對戰，也不做陌生人配對。最大的風險是等待太悶、由老手一個人指揮全部，所以先做「兩個人打一場首領戰」試水溫。
- 自己養的角色以「選擇變多」為主、數值為輔，每趟仍從 1 級開始。每日試煉只用固定英雄。
- 先在單人模式做出自己的角色，再接多人。

已經確認過的事：

- 同一串操作在 Edge 與 Firefox 重播 72 場戰鬥，結果完全相同（要用順序編號代替引擎內部的 `uid`），所以連線同步在技術上可行。
- 戰鬥畫面只有 5 個地方把操作交給規則；戰鬥以外約有 40 個地方由畫面直接修改 `run`，那會是多人模式的主要工程。
