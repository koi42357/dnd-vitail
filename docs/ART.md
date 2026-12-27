# 萬獸聖窗・插圖製作規範

遊戲裡所有活物都是「發光的彩繪玻璃」，世界是黑暗的石造地城。每張插圖都是一個 JS 檔案，用 `G.figure(id, {...})` 描述，
同一份資料會自動輸出成：圖鑑插圖、戰鬥頭像、WebGL 骨架動畫、死亡時碎裂的玻璃片。
標竿範例：`src/art/heroes/tiger.js`（請先完整讀過，再看 `src/art/glass.js` 的 `Pen` 類別）。

## 座標與輸出
- 畫布單位＝像素，300 單位＝遊戲中 1 公尺。y 向下。`gy` 是腳底地面線的 y。
- **所有角色一律面向右方**（怪物會由引擎自動翻面）。
- 建議尺寸：英雄 640×720（gy 692，身高約 560~600）；小型怪 300~420 高；中型 480~600；大型 650~760；首領 850~1000（畫布可到 1100×1040）。
- 欄位：
  ```js
  G.figure('id', {
    w, h, gy,            // 畫布寬高、地面線
    top: 90,             // 頭頂 y（血條與名稱會放在這上方）
    rig: 'biped',        // biped | beast | float | blob | static
    crop: [x,y,w,h],     // 頭像裁切（正方形，框住臉，臉約佔 75%）
    pal: { 名稱:'#hex' },
    idle: { 部件id:{ r:擺動角度, sp:速度, ph:相位, dx, dy, sx, sy }, root:{dy,sp,sq} }, // 選填：覆寫待機擺動
    acts: { attack:{hit:.44,dur:.8,keys:[[0,{}],[.3,{armF:[-48]}],…,[1,{}]]} },          // 選填：覆寫動作（格式見 src/gfx/anim.js）
    parts: [ { id, pv:[樞紐x,y], par:'父部件id 或 root', z:選填層級, tf:{s,ox,oy,dx,dy,r} 選填整體變形, draw(g){…} }, … ]  // 陣列順序＝由後往前
  });
  ```
- 部件命名（動畫會用到，盡量沿用）：
  - `biped`：cape, tail, hair, armB（遠側手臂＋副手）, legB（遠側腿）, legF（近側腿）, body, head, armF（近側手臂＋武器）。body 的 par 是 'root'，頭/手/披風/尾巴的 par 是 'body'，腿的 par 是 'root'。
  - `beast`（四足、蜘蛛、龍）：tail, wingB, legBB, legFB, body, legBF, legFF, head, jaw(par:'head'), wingF。
  - `float`（漂浮）：cape, tail, wingB, armB, body, core, head, jaw, armF, wingF。
  - `blob`（史萊姆、寶箱怪、菇類）：body, core, lid, jaw, 其他。
  - 樞紐 pv 放在關節處（肩膀、髖部、頸根），旋轉才自然；部件之間要重疊一點，轉動時才不會露縫。

## 畫筆 API（Pen）
- `g.s(色, 路徑, {cut, lead, inner, vol, t, jit, glow, grad, hexFn, shade, a})` 畫一塊玻璃，回傳形狀供 `g.on` 使用。
  - 路徑：`'x,y x,y! …'` 預設平滑，`!`＝尖角；以 `#` 開頭則預設直線尖角，`~`＝圓滑。會自動封閉。
  - `cut` 自動切成玻璃片：`v5` 直條、`h4` 橫條、`a30:5` 斜條、`r8@x,y` 從某點放射、`x40` 不規則碎片（數字＝片的大小）、`d26` 菱格、`s18` 鱗片；可串接 `'v5+x60'`。不切寫 `'0'` 或省略。
  - `t` 明暗 0~1（.5 原色），`glow` 0~1 自發光（眼睛、寶石、符文、火焰用），`lead` 外輪廓鉛條粗細（主體 4.6 左右，小件 2~3，0＝無框），`inner` 內部鉛條粗細，`vol` 立體感。
  - 色可給陣列隨機混色；`grad:'y'|'x'` 依位置漸變；`hexFn:(x,y,R)=>色` 完全自訂。
- `g.on(shape, g=>{…})` 只畫在該形狀內（斑紋、花紋、布料圖樣）。
- `g.ink(路徑, 粗細, {taper:'both'|'end'|'start'|'none', c, a})` 毛筆墨線：五官、毛流、衣褶、肌肉線。
- `g.tuft(色, 路徑, {len, sp, lean, cut})` 毛邊（鬃毛、尾巴、毛領）。
- `g.circle(色,x,y,r,{n,rx,ry,cut})`、`g.gem(色,x,y,r)`、`g.eye(x,y,寬,高,色,{r:傾斜, px:瞳孔偏移, blank})`。
- `g.at(dx,dy,{s,sx,sy,r,ox,oy}, g=>{…})` 變形群組；`g.mirror(cx, g=>{…})` 左右對稱畫兩次。
- `g.R` 是固定種子亂數（R.range/pick/chance/int）。不要用 Math.random。

## 美感要求（最重要）
1. **剪影先行**：縮到 150px 高也要一眼認出是什麼。武器、角、尾巴、翅膀要伸出輪廓外。姿勢要有張力，不要立正站好。
2. **形狀的層次**：大形 → 中形 → 細節。大面積用 x40~x90，臉和手用 x18~x28。全身約 250~700 片，不要整隻都碎成一樣大小。
3. **臉是靈魂**：頭像會放大 4 倍使用。眼睛用 `g.eye` 加粗黑眼線與眉骨墨線，神情要符合角色。
4. **配色**：每隻 1 個主色、1 個輔色、1 個發光強調色；避免全身同一色相。明暗要拉開（t 從 .35 到 .7）。
5. **墨線**：肌肉、衣褶、毛流都用 `g.ink` 補 1~2 筆，線條乾淨俐落，寧少勿亂。
6. **部件重疊**要合理（誰在前誰在後），關節不可斷開，手要真的握住武器。

## 檢視工具（每張都必須看過再修）
在專案根目錄（vitrail/）執行：
```bash
export CDP_PORT=93xx   # 用自己專屬的埠號，避免和別人搶瀏覽器
python tools/cdp.py shot "tools/gallery.html?fig=id1,id2" 輸出.png --w 1300 --h 900 --wait 700
python tools/cdp.py shot "tools/gallery.html?fig=id1&s=4&crop=x,y,w,h" 臉部.png --w 800 --h 800   # 頭像特寫
# 放進遊戲場景（h=英雄方 f=敵方，load 可用逗號載入多個檔案）：
python tools/cdp.py shot "tools/stage.html?load=heroes/tiger,monsters/xxx&h=fighter&f=id1,id2&biome=crypt" 場景.png --w 1280 --h 720 --js "await window.ready" --wait 500
# 檢查動作的打擊瞬間：
python tools/cdp.py shot "tools/stage.html?load=monsters/xxx&h=&f=id1&still=1" 動作.png --w 1280 --h 720 --js "await window.ready; const a=st.actors.at(-1); const r=G.Anim.play(a,'attack'); step(Math.round(r.hit/.016)); undefined" --wait 50
python tools/cdp.py stop   # 全部做完後關閉自己的瀏覽器
```
截圖放在暫存目錄，不要放進專案。輸出若有 EXCEPTION 代表程式有錯。
