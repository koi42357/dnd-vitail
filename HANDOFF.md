# 萬獸聖窗 VITRAIL・交接文件

更新日期：2026-12-27

## 先看這裡

- 正式網站 <https://koi42357.github.io/vitrail/> 是 **v1.0.1**。
- 這個 repo 的 `main` 是 **v1.0.1 加上開發中的 1.1.0**。1.1.0 的五項改善程式都寫完了，正在測試，**還沒打包、還沒上線**。
- 要玩開發版請開 `dev.html`。**`index.html` 還是舊的 v1.0.1**，版本號（`src/core/ns.js`）也還沒改，等測試全部通過才會重新打包。
- 第一個 commit 就是上線的 v1.0.1，所以想看這一輪改了什麼：`git diff $(git rev-list --max-parents=0 HEAD) HEAD -- src css`。
- 接手第一步：照「測試環境」裝好，跑 `python tests/run.py`，全部通過後從「還沒測的」第 1 項開始。

## 1.1.0 改了什麼

| 玩家的回饋 | 做法 | 主要程式 |
|---|---|---|
| 滑鼠想一直停在敵人身上 | Q／E 換角色、1～6 選技能（同一個數字再按一次就出手）、A／D 選骰、R 重擲、F 解骰、空白結束回合；滑鼠指著誰就瞄準誰 | `src/ui/battlekeys.js`、`src/ui/battle.js` |
| 各種攻擊看起來都像撞擊 | 每種攻擊有自己的接近方式、武器光帶、命中反應、碎裂方式與音效；11 種傷害類型的數字各有字形、顏色與圖示 | `src/gfx/strikes.js`、`battlefx.js`、`fx.js`、`battle3d.js`，`src/audio/sfx.js` |
| 看不懂傷害怎麼算 | 出手前把算式一格一格排出來：骰子＋加值 對 防禦、基礎傷害、倍率、最後的數字 | `src/ui/ledger.js`；規則透過事件的 `K` 欄位交出帳本 |
| 職業資源不明顯 | 移到骰盤上方的行動者列，直接用大圖示畫出還剩幾個 | `src/ui/battle.js`、`css/style.css` |
| 解開被困的骰子會誤花行動力 | 先開小窗選由誰付，選了才扣；連點、連按都不會誤扣 | `src/ui/battle.js` |

新手教學（戰鬥 7 步）和說明頁（新增「傷害」分頁）也一起更新了。規則與平衡完全沒有動。

## 測試進度

環境：Windows 10、Edge、RTX 2060，2026-12-27。

| 測試 | 開發版的結果 | v1.0.1 的結果 |
|---|---|---|
| `tests/run.py` 回歸測試 | 167 項全過 | 1 項不過，是測試把會隨機變動的數字寫死，已改對 |
| `tests/compare.py` 新舊規則比對 | 48 趟、666 場戰鬥、129,160 個事件，不同 0 | （比對對象） |
| `tools/autoplay.py` 自動試玩 | 四種尺寸各約 80 秒、六成用新鍵盤操作：0 個問題。時間內沒有任何一趟玩到結局 | 0 個問題 |
| `tests/lost.py` 繪圖資源遺失 | 只跑了 10 個情境中的 3 個（title、delve、hub），全過 | 全部通過 |
| `tests/flow.py` 第一次遊玩流程 | 只跑了電腦尺寸，17 項全過 | 三種裝置全部通過 |
| `tests/capture/perf.py` 招式效能 | 114 招播放無錯誤，粒子最多 365 顆，1920×1080 平均每格約 1 毫秒 | － |
| 新音效的響度 | 都在標準內 | 都在標準內 |

### 還沒測的（從這裡接手）

1. **說明頁最後一輪微調**：`tests/ui/help-desktop.json`、`help-phone.json`、`help-landscape.json`。看分頁列是不是維持一行、「傷害」分頁的示範算式有沒有完整顯示。
2. **戰鬥畫面三處樣式收尾**：`tests/ui/battle-*.json`。看目標身上的標籤、手機上的間距，以及敵人行動時介面變淡的效果。
3. **手機橫拿（844×390）的戰鬥與首領戰**：已經看到一個問題，見下面「還沒修的問題」第 1 項。`python tests/capture/screens.py --size 844x390 --only c1,c2`。
4. **迷宮、聖堂等其他畫面**：它們共用新的特效圖集。`python tests/capture/screens.py --size 1366x768`，再換 `390x844` 和 `844x390`。
5. **特殊設定**：claude.ai 檢視器版面（自動試玩加 `hosted:1`）、最大文字、低畫質、系統的「減少動態」、觸控裝置的說明文字（`flow.py` 的兩種手機會模擬觸控）。
6. **完整跑一次** `python tests/lost.py` 與 `python tests/flow.py`。
7. **自動試玩跑到結局**：不要加 `god:1`，時間給長一點，例如 `python tools/autoplay.py --n 4 --sec 170 --opt "{kb:.6}" --size 1366x768,390x844,844x390,1920x1080`。

## 還沒修的問題

1. **手機橫拿時，花費標籤會蓋住技能名稱。** 844×390 的戰鬥畫面，不花行動力又要花資源的技能（例如赫崗的「動作如潮」），「免行動」和資源花費兩個標籤疊在名稱上，幾乎看不到字。v1.0.1 只蓋到一點點，這次把標籤放大後才變嚴重。標籤是 `src/ui/battle.js` 技能按鈕裡的 `span.sc`，橫拿的樣式在 `css/style.css` 的 `@media (max-height:560px) and (min-aspect-ratio:13/10)`。重現：`python tests/capture/screens.py --size 844x390 --only c1`。
2. **每日試煉在不同瀏覽器的地圖不一樣。** 只影響和別人比成績，自己玩沒有差別。專案主人說**先不用修**，除非他們提起，或剛好要改地圖生成。原因有兩個：
   - `src/rules/dungeon.js` 的 `spread` 在 `sort` 的比較函式裡抽亂數，抽幾次取決於瀏覽器。改成先替每一格算好分數再挑最高的，就會一致（在副本上試過 60 天）。
   - 讀完六封信的玩家，「黑色的信」會退出事件池（`src/content/events/general.js` 的 `need`），所以事件和別人不同。
3. **`docs/MODDING.md` 的特效清單還是舊的。** 要補：
   - 新特效名稱：`acid axe backstab blood brand dive engulf envenom execute guide hammer lust mace palm rapier revive smash souls trip whirl whisper wrath`。
   - 文件列了、但其實不能當招式特效的：`burn charm chill hex stun`（它們是狀態的持續特效，要從清單拿掉）。完整清單在主控台輸入 `Object.keys(G.FXT)`。
   - 新的寫法：招式可寫 `way`（怎麼接近）、`re`（命中反應）、`brk`（怎麼碎），可用的名稱在 `src/gfx/strikes.js`；叫做 `fx_特效名稱` 的音效會自動對應。
   - `tools/strikes.html` 連環圖的用法。
4. **沒有用真的手機測過**，都是用桌機瀏覽器模擬。
5. **音效沒有用耳朵聽過**，只量過響度與頻譜，需要真人聽聽看各種打擊聲像不像。
6. **測試工具還沒在 Linux 上實際跑過。** 尋找瀏覽器、沒有顯示卡時的參數已經寫進 `tools/cdp.py`，但都是在 Windows 上驗證的。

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
- 沒有顯示卡時會改用處理器畫圖，**慢很多**。先跑不用畫圖的 `compare.py`、`balance.py`、`run.py content`；需要畫面的加上 `--jobs 1`，並放寬等待：`run.py --timeout 400`、`lost.py --slow 5`、`flow.py --slow 5`。逾時不一定是遊戲壞掉，先放寬再判斷。
- 連不到外網時，`flow.py` 的「字型載入」會失敗，這是正常的。如果頁面一直等字型，設定 `CDP_ARGS='--host-resolver-rules="MAP * ~NOTFOUND"'`。
- 測試跑完或被中止時，背景的瀏覽器都會自動關掉；被中止時留下的暫存檔，下次執行會自動清掉。同時跑好幾支時，每支要用不同的 `CDP_PORT`（例如 9341、9342）。

## 測試指令

都在專案根目錄執行。時間是上面那台電腦的大約值，輸出放在 `out/`（不進版控）。

| 指令 | 檢查什麼 | 時間 |
|---|---|---|
| `python tests/run.py` | 內容有沒有錯字與缺圖、規則細節、雲端存檔、教學、鍵盤與解骰 | 約 1 分鐘 |
| `python tests/run.py rules keys --jobs 1` | 只跑名字開頭符合的項目，一次一項 | 約 30 秒 |
| `python tests/compare.py` | 規則和 v1.0.1 是否完全相同 | 約 30 秒 |
| `python tests/lost.py` | 手機收回繪圖資源後，能不能接回原處 | 約 1 分鐘 |
| `python tests/flow.py` | 第一次打開到走進迷宮、重新整理後接續 | 約 1 分鐘 |
| `python tools/autoplay.py --n 4 --sec 80 --opt "{god:1,kb:.6}" --size 1366x768,390x844,844x390,1920x1080` | 機器人真的操作介面玩，找錯誤、卡住、版面超出 | 約 80 秒 |
| `python tools/balance.py` | 通關率、職業、首領與每組編隊的強弱 | 約 50 秒 |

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

1. 修好「還沒修的問題」第 1 項，再跑完「還沒測的」七項，有問題就修。
2. 更新 `docs/MODDING.md` 的特效清單（見「還沒修的問題」第 3 項）與 `docs/DESIGN.md`。
3. `src/core/ns.js` 的版本改成 `1.1.0`，執行 `python tools/build.py` 重新打包，再對打包好的檔案跑一次：`python tests/flow.py --url index.html`。
4. **問過專案主人之後**，才更新正式網站。

## 更新正式網站

網站在另一個**公開** repo `koi42357/vitrail`，推上去就等於公開更新，**每次都要先得到專案主人同意**。這裡沒有收進 `site/`，因為它是產生出來的：

```bash
git clone https://github.com/koi42357/vitrail.git site
python tools/site.py https://koi42357.github.io/vitrail/
git -C site add -A && git -C site commit -m "這次改了什麼" && git -C site push
```

claude.ai 上另有一份私人版本，由專案主人的 Claude 工作階段更新，內容和打包好的 `index.html` 相同。

## 改程式前要知道的事

- **規則和畫面完全分開**：`src/rules` 不碰畫面，只送出事件；`src/gfx/battle3d.js` 依序演出。只改介面或演出時，改完一定要跑 `compare.py`，不同要是 0。
- 不要改變 `rng` 的呼叫順序，否則同一個種子會變成不同的冒險。
- 全部是傳統 `<script>`，掛在全域的 `G`，沒有套件也沒有編譯步驟。新增檔案要列進 `src/manifest.js`。
- `css/style.css` 是全域的。加新的類別名稱前先搜尋有沒有重複，曾經因為 `.me` 重名，讓圖示放大到蓋住整個畫面。
- 版面有三種：電腦、手機直拿、手機橫拿（高度 560px 以下）。改介面三種都要看。
- 所有插圖、特效、音樂、音效都由程式產生，不放外部素材，也不使用受版權保護的 D&D 專有怪物與名稱。
- 遊戲文字用繁體中文、台灣用語。專案主人最重視美術與代入感。
- 加內容看 `docs/MODDING.md`，設計理由看 `docs/DESIGN.md`，畫圖看 `docs/ART.md`。

## 之後的想法（專案主人說先不做）

- 多人合作模式，每人帶一隻自己養的角色、自己選職業。
- 單人模式維持固定職業角色；之後可以考慮帶自己養的角色下去探索。

已經確認過技術上可行：同一串操作在 Edge 與 Firefox 重播 72 場戰鬥，結果完全相同。
