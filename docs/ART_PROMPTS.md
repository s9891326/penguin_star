# Gemini 美術提示詞

所有新增美術圖由 Gemini 生成；流程與規範見 [GAME_DESIGN.md §7.6](GAME_DESIGN.md)。程式端已照下面的**路徑與檔名**寫好載入邏輯，圖還沒放時會用單色佔位（console 會出現「Failed to process file」，屬預期）。

## 共用風格前綴（每張圖的提示詞都要完整貼上）

```
Cute chunky 2D game art, soft rounded shapes, thick dark-brown outline (#3A2A20),
simple two-tone shading (one light tone + one shadow tone), flat colors, no gradients,
no texture noise, clean vector-like look with a slight pixel-art feel, side-view platformer
perspective, light coming from the upper left, cheerful snowy-town palette
(snow white #FFFFFF / #DCEBF7, pale ice blue #9FD8F5, sky blue #8FC7EE, warm wood brown #A86B3C,
warm accents orange #F5A524 and red #E2574C). Completely original design.
```

> 風格有變動就更新這段，並在下面註明哪些圖要重生。

**背景與去背**：圖塊／物件圖請要求「純洋紅背景 `#FF00FF`、無陰影、無漸層」，方便去背。背景視差圖要完整不透明或用洋紅去背（天空層可不去背）。Gemini 不保證精準像素尺寸，下面的尺寸是**最終要放進專案的尺寸**；生成後請用圖片軟體等比放大（生成大圖）後以**最近鄰縮放**到目標尺寸。

**後製紀錄（P5 首批圖）**：Gemini 原圖尺寸不一（圖塊集 2816×352 共 9 格、道具 363×725／444×592／1024×1024、背景已是 1280×360）且洋紅底沒去背。已用腳本做：柔邊去洋紅（由洋紅比例反推透明度並還原邊緣色，保留深色描邊）、圖塊逐格裁到內容範圍後以 BOX 縮成 16×16（木平台 16×8、水 alpha 60%）、道具裁邊後縮到約定尺寸（終點旗把旗桿移到正中央、門裁掉下方空白讓門檻貼地）。之後新圖放原始大圖即可，同樣流程轉檔。

---

## 1. 圖塊集（P5）

- **用途**：Tiled 關卡的圖塊集，目前由 `art/tiles.ts` 輸出的程式版 stand-in 暫用。
- **路徑**：`public/art/tilesets/snow.png`
- **最終尺寸**：**144×16**，9 格橫排，每格 16×16，**順序不可變**（程式與 `docs/LEVEL_GUIDE.md` 都依此編號）：
  0 雪地上緣、1 雪地內部、2 冰面上緣、3 冰面內部、4 木平台（只佔上半 16×8）、5 水（半透明）、6 水面（半透明＋亮邊）、7 上坡（右高左低的三角）、8 下坡（左高右低的三角）。
- **去背**：洋紅底；水用半透明（可後製調整 alpha 約 50%）。
- **建議做法**：一次生成一格最穩（共 9 次），或要求 9 格一排並逐格檢查，再合併成 144×16。每格都要能左右**無縫拼接**。
- **提示詞**（中文：16×16 的雪地圖塊，可左右無縫拼接）：

```
<共用風格前綴>
A single seamless 16x16 pixel tile for a 2D platformer: snowy ground, top edge with a thick
white snow cap and a slightly darker pale-blue body with a few tiny speckles. The left and right
edges must tile seamlessly. Flat orthographic side view, no perspective, no shadow outside the tile.
The tile fills the whole square, no background.
```

其他八格只需要把描述換掉：`interior snow block (no snow cap)`、`ice surface tile with a bright light-blue top edge and white glints`、`ice interior tile, deeper blue with tiny lighter speckles`、`wooden plank platform that fills only the top half of the tile, warm brown with darker plank lines and a light top edge, the bottom half is solid magenta`、`semi-transparent blue water tile`、`semi-transparent water surface tile with a light foam line along the top`、`slope tile: right-angled triangle, high side on the right, snow surface along the diagonal`、`slope tile: right-angled triangle, high side on the left`。

- **檢查重點**：9 格風格一致；左右邊緣無縫；斜坡斜邊的線要從左下角到右上角（或左上到右下）剛好貼齊格子角；順序正確。

## 2. 視差背景（P5）

三層，橫向可無縫延展（程式用 `tileSprite` 橫向重複，捲動速度遠 0.1／中 0.3／近 0.55）。`snow` 是目前唯一的圖組名稱；之後每個世界各一組，檔名 `<組名>_far|mid|near.png`。

| 檔名 | 內容 | 最終尺寸 | 透明 |
|---|---|---|---|
| `public/art/bg/snow_far.png` | 遠景：淡藍色天空漸層感的雪山剪影與雲（淡、低對比） | **1280×360** | 天空可不透明 |
| `public/art/bg/snow_mid.png` | 中景：松樹林與小山丘，顏色比遠景深一點 | **1280×360** | 要透明（洋紅去背），上半部留空讓遠景透出來 |
| `public/art/bg/snow_near.png` | 近景：貼近地面的小雪堆、矮樹叢、柵欄，點綴用、稀疏 | **1280×360** | 要透明，主要在下 1/3 |

- **高度必須剛好 360**（遊戲畫面高），寬度 1280 以上皆可，**左右邊緣要無縫**。
- **提示詞**（遠景為例，中景／近景換掉描述）：

```
<共用風格前綴>
Wide horizontal parallax background layer for a 2D platformer, 1280x360, seamlessly tileable
left-to-right. FAR layer: a soft pale-blue sky with a few round cartoon clouds and distant snowy
mountains in low-contrast light blue-grey silhouettes. No characters, no text, calm and uncluttered.
The leftmost and rightmost edges must match so the image repeats without a visible seam.
```

中景描述：`MID layer: rolling snowy hills and clusters of round-topped snowy pine trees in medium blue-green tones, empty sky area at the top on a solid magenta (#FF00FF) background, no ground line at the bottom edge fading to magenta`。
近景描述：`NEAR layer: sparse small details only — snow mounds, a few low bushes, a wooden picket fence piece — sitting along the bottom third of the image, everything else solid magenta (#FF00FF)`。

- **檢查重點**：左右接縫看不出來；三層疊起來層次分明、不搶玩家與敵人的焦點；顏色比前景圖塊淡。
- **對應 ROADMAP**：P5「背景視差（2–3 層）」在這三張放好並載入驗證前不打勾。

## 3. 警徽碎片（P5）

- **用途**：每關 3 個收集品（會進結算畫面）。目前用放大染色的星星佔位。
- **路徑**：`public/art/items/badge_shard.png`
- **最終尺寸**：**24×24**，透明。
- **提示詞**（中文：金色警長徽章碎裂出來的一片，帶閃光）：

```
<共用風格前綴>
A single collectible item: a golden sheriff-badge shard, one broken wedge-shaped piece of a
five-pointed star badge, warm gold (#E9B44C) with a lighter highlight edge and a tiny white
sparkle on one corner. Centered, fills about 80% of the square, 1:1 aspect ratio.
Solid magenta (#FF00FF) background, no shadow, no gradient.
```

- **檢查重點**：縮到 24×24 仍看得出是「金色碎片」；和星星（黃色五角星）有明顯區別。

## 4. 終點旗 / 檢查點旗 / 門（P5）

三張都是「底邊貼地」，程式把圖的**底部中央**對齊地圖物件的底邊中央，不縮放。

| 素材 | 路徑 | 最終尺寸 | 描述 |
|---|---|---|---|
| 終點旗 | `public/art/items/goal_flag.png` | **32×64** | 高高的木桿頂端飄著金色星形旗，旗面有五角警長星 |
| 檢查點旗 | `public/art/items/checkpoint_flag.png` | **24×48** | 較矮的木桿與紅色三角小旗（程式：未啟用時半透明，碰到後完全不透明） |
| 門 | `public/art/items/door.png` | **24×32** | 小木門，圓拱門框，雪覆蓋在門框頂，門把是銅色，門上有小小的星形窗 |

- **透明**：洋紅去背；**提示詞骨架**：

```
<共用風格前綴>
A single prop for a 2D platformer, front view, standing on the ground: <描述>.
Centered, the bottom of the object touches the bottom edge of the image.
Solid magenta (#FF00FF) background, no shadow, no gradient.
```

- **檢查重點**：底邊貼齊圖的下緣（不要留白，否則會浮空）；檢查點旗的半透明狀態仍看得清楚。

## 5. 對話頭像（P7）

- **用途**：對話框左邊的說話者頭像（`ui/DialogBox.tsx` 依 `說話者_表情` 取圖，缺圖時改顯示名字第一個字）。
- **路徑與檔名**：`public/art/portraits/<角色>_<表情>.png`，共 10 張。
- **最終尺寸**：**256×256**，不透明或洋紅去背皆可（對話框內是淺藍底框，建議去背後讓框色透出來）；胸像構圖（頭到胸口），角色置中、臉朝向畫面右前方 3/4 側。
- **角色與表情**（表情字串必須與程式一致，改名要同步改 `src/story/schema.ts` 的 `EXPRESSIONS`）：

| 檔名 | 表情說明 |
|---|---|
| `blue_normal.png` | 平常：嘴巴微笑、眼睛有神 |
| `blue_happy.png` | 開心：眼睛瞇成「^ ^」、張嘴笑 |
| `blue_surprised.png` | 驚訝：眼睛睜大、嘴巴張成圓形、頭頂冒出小驚嘆汗滴 |
| `blue_worried.png` | 擔心：眉毛（用深棕線條畫）下垂、嘴巴微抿、眼睛水汪汪 |
| `blue_idea.png` | 靈感：一邊翅膀舉起、頭頂亮起小燈泡、笑得自信 |
| `black_normal.png` | 平常：面無表情、眼神冷靜 |
| `black_serious.png` | 認真：眉頭微皺、眼神銳利 |
| `black_surprised.png` | 驚訝：眼睛睜大但嘴巴還是小小的（話少的人驚訝也很克制） |
| `baron_normal.png` | 海象男爵：得意、嘴角上揚、一邊眉毛挑起 |
| `baron_laugh.png` | 海象男爵：仰頭大笑、露出兩根大象牙 |

- **提示詞骨架**（中文：胸像頭像，一次一張）：

```
<共用風格前綴>
Character portrait (head and upper chest) for a visual-novel style dialog box, 256x256, 3/4 view
facing the lower right, centered. Character: <角色描述>. Expression: <表情描述>.
Solid magenta (#FF00FF) background, no shadow, no gradient, no text, no frame.
```

  - 小藍：`a chubby round blue penguin sheriff (body #3F7FD6, white belly oval, big black eyes with one large and one small white highlight, pink cheek blush, small orange beak), wearing a brown cowboy hat (#A86B3C) with a darker hat band and a golden five-pointed sheriff star badge on the left chest`
  - 小黑：`the same chubby round penguin design but with a near-black body (#2B2D3A, darker shade #1C1D27), white belly oval, a dark-grey cowboy hat, a red neckerchief and a silver five-pointed sheriff star badge; calm, quiet personality`
  - 海象男爵：`a big chubby walrus pirate captain, warm grey-brown skin, two thick cream-white tusks, small round eyes, bushy whisker dots, wearing a dark-navy captain's tricorn hat and a navy coat with gold buttons, a wisp of dark purple fog curling around him; villain but cute, never scary`
- **角色一致性**：小藍與小黑務必「同一個設計換配色」；每個角色第一張生成後，之後的表情用「以前一張為參考圖，保持角色設定完全一致，只改表情」。
- **檢查重點**：同一角色五官位置、比例、帽子形狀一致；表情一眼看得出差異；沒有多餘文字或邊框。

## 6. 劇情過場插圖（P7）

- **用途**：過場背景（`ui/CutscenePlayer.tsx` 依劇本的 `image` 指令載入，缺圖時露出預設夜空）。企鵝是程式疊上去的，**插圖裡不要畫小藍與小黑**。
- **路徑**：`public/art/story/<名稱>.png`，共 9 張。
- **最終尺寸**：**640×360**（16:9，不透明）。請生成 1280×720 或更大的 16:9 圖再用最近鄰／BOX 縮小。
- **構圖要求**：畫面下方約 40% 是對話框與企鵝站的位置，**重要主體放在上半部**；下方留平靜的雪地或地面。
- **提示詞骨架**：

```
<共用風格前綴>
Wide 16:9 background illustration for a story cutscene, 1280x720. Scene: <場景描述>.
No characters, no text, no UI. Keep the lower 40% of the image calm (snow ground or dark sky)
because a dialog box will cover it. Important details sit in the upper half.
```

| 檔名 | 場景描述 | 備註 |
|---|---|---|
| `prologue_festival.png` | 極光祭之夜：深藍夜空中有綠色與粉紫色的極光帶，雪鎮屋頂掛著小燈串，遠處有小攤位與雪人，溫暖熱鬧 | 序章第一段 |
| `prologue_fog.png` | 同一個夜空，極光正在熄滅，一團黑紫色霧氣從天頂壓下來，遠處出現一艘冰霧海盜船的剪影（木船、破舊風帆、船首像是海象） | 劇本會把鏡頭推向畫面上方，船放上方正中 |
| `prologue_capture.png` | 全黑的夜空，海盜船停在半空，船下垂著黑霧觸手，船上亮著一顆被黑霧纏繞的發光星核（圓形水晶球），雪鎮在下方暗成一片 | 海象男爵台詞用 |
| `prologue_depart.png` | 清晨的雪松小鎮入口：木牌、積雪的松樹、小路向右延伸到遠方的雪山，天空剛透出一點微光 | 序章結尾，小藍出發 |
| `clue_w1.png` | 雪地裡躺著一小塊撕下來的紅色布條（領巾碎片），旁邊散落幾顆雪球，背景是雪松林；布條放在畫面中間偏右、約離上緣 45% 處 | 小黑的紅領巾 |
| `clue_w2.png` | 仙人掌峽谷的黃昏沙地，一枚銀色五角警長星徽章半埋在沙裡，閃著反光，背景是橘紅色岩壁與仙人掌；徽章放在中間偏右 | 小黑的銀徽章 |
| `clue_w3.png` | 極光森林的夜晚，發光的藤蔓與樹木，樹下一張摺起來的紙條，旁邊落著一根貓頭鷹羽毛；紙條放在中間偏右 | 小黑的紙條 |
| `clue_w4.png` | 珊瑚冰宮的水面，一頂深灰色牛仔帽漂在發光的水面上，水下是粉色與藍色的珊瑚；帽子放在中間偏右 | 小黑的帽子 |
| `clue_w5.png` | 雲端鐘塔的窗邊，窗外是雲海與遠處被暴風雲包圍的黑色要塞剪影，窗台上放著一枚發光的極光碎片（五角星形的碎片，綠藍色光）| 暴風要塞預告 |

- **檢查重點**：九張風格與前面的圖塊／背景一致；沒有畫到企鵝；上半部重點明確、下方不雜；`clue_*` 的線索物件大到縮成 640×360 還看得清楚。

---

## 9. W1 BOSS 與極光碎片（P8）

- **做法**：同 §8（每個一張、洋紅底、**朝右**，原圖放 `art_src/enemies/` 或 `art_src/items/`…），`scripts/process_art.py` 已加入下表三項：把原圖放 `art_src/enemies/<檔名>.png`（極光碎片也放在 `art_src/enemies/`，腳本會輸出到 `public/art/items/`），執行 `python scripts/process_art.py` 後去背、裁邊並縮成最終尺寸。**缺圖時程式用簡單形狀補位**（目前畫面上的白色大熊就是補位）。
- **BOSS 世界觀**：冰霧海盜團的猛獸，被黑霧附身的大熊。體型是玩家的 2–3 倍，要有壓迫感，但仍是 Q 版、圓滾滾、不嚇人。

| 原圖檔名 | 最終尺寸 | 輸出 | `<描述>` |
|---|---|---|---|
| `snow_bear.png` | 96×80 | `public/art/enemies/snow_bear.png` | `a huge round polar bear boss, very chubby, body made of a big snowball-like white mass (#F4FBFF, shadow #DCEBF7) with a small round head, tiny round ears, small black angry-but-cute eyes with tilted eyebrows, a pale-blue scarf made of ice, thick short arms and legs, a few snow clumps stuck on its fur; wide stance, slightly leaning forward as if about to roll; wider than tall (about 6:5)` |
| `snowball.png` | 16×16 | `public/art/enemies/snowball.png` | `a small round snowball with a cute mischievous face (two tiny black dot eyes and a small mouth), white (#F4FBFF) with pale-blue shading (#BFE3F7) on the lower right; 1:1. The player can catch it with a lasso, so it should look friendly-ish and easy to recognize` |
| `aurora_shard.png` | 24×24 | `public/art/items/aurora_shard.png` | `a glowing aurora crystal shard, a tall diamond-shaped gem with soft green-to-teal-to-violet color bands (#9FF0D0, #6FD6E8, #B79CF2), a bright white highlight, tiny sparkles around it; 1:1. Very simple bold shape` |

- **提示詞骨架**：同 §8.1（單一角色／物件、共用風格前綴、洋紅底、無陰影、無漸層、無文字），`<描述>` 換成上表。大熊請要求「形狀大而簡單、粗描邊」，縮成 96×80 後才看得清楚。
- **檢查重點**：大熊朝右、腳貼底（程式以腳底對齊地面，碰撞盒約 60×68，居中偏下）；小雪球縮小後還認得出是個可以套的小東西；極光碎片在雪地背景上顯眼。
- **冰牆（選用）**：目前冰牆是用圖塊集的冰面圖塊加淡藍色調 + 白框。若想換成專用圖，再跟我說，我補提示詞與載入邏輯（16×16 的格子可重複拼接，要有裂痕感）。
