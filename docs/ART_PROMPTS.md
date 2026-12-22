# 美術提示詞與素材清單

> 介面畫面（首頁、選存檔、設定、世界地圖等）改用 Gemini 生成，提示詞在 [UI_ART_PROMPTS.md](UI_ART_PROMPTS.md)。

新增美術圖由使用者用 Gemini 生成，Claude 寫提示詞、轉檔並接進遊戲（見 `.claude/skills/next/SKILL.md`「美術素材」）；標題寫「Claude Sonnet 5.6：SVG」的段落是先前做法的紀錄。**角色不要 Q 版**，每次都附上 `art_src/portraits_1024/` 的立繪當參考。流程與規範見 [GAME_DESIGN.md §7.6](GAME_DESIGN.md)。程式端已照下面的**路徑與檔名**寫好載入邏輯，圖還沒放時會用單色佔位（console 會出現「Failed to process file」，屬預期）。

## 共用風格前綴（每張圖的提示詞都要完整貼上）

```
Cute chunky 2D game art, soft rounded shapes, thick dark-brown outline (#3A2A20),
simple two-tone shading (one light tone + one shadow tone), flat colors, no gradients,
no texture noise, clean vector-like look with a slight pixel-art feel, side-view platformer
perspective, light coming from the upper left, cheerful snowy-town palette
(snow white #FFFFFF / #DCEBF7, pale ice blue #9FD8F5, sky blue #8FC7EE, warm wood brown #A86B3C,
warm accents orange #F5A524 and red #E2574C). Completely original design.
Not chibi: no oversized head on a tiny body, no crude geometric clip-art shapes.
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

- **用途**：每關 3 個收集品（會進結算畫面）。
- **目前的圖**：用現成的完整警徽（`art_src/enemies/badge_shard.png`，同 `penguin/blue_badge.png`），`process_art.py` 轉檔；下面的提示詞是舊版碎片造型。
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
| 門 | `public/art/items/door.png` | **52×56**（原圖 `art_src/enemies/door.png`，`process_art.py` 輸出 4 倍） | 小木門，圓拱門框，雪覆蓋在門框頂，門把是銅色，門上有小小的星形窗 |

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

  - 藍企鵝：`a chubby round blue penguin sheriff (body #3F7FD6, white belly oval, big black eyes with one large and one small white highlight, pink cheek blush, small orange beak), wearing a brown cowboy hat (#A86B3C) with a darker hat band and a golden five-pointed sheriff star badge on the left chest`
  - 黑企鵝：`the same chubby round penguin design but with a near-black body (#2B2D3A, darker shade #1C1D27), white belly oval, a dark-grey cowboy hat, a red neckerchief and a silver five-pointed sheriff star badge; calm, quiet personality`
  - 海象男爵：`a big chubby walrus pirate captain, warm grey-brown skin, two thick cream-white tusks, small round eyes, bushy whisker dots, wearing a dark-navy captain's tricorn hat and a navy coat with gold buttons, a wisp of dark purple fog curling around him; villain but cute, never scary`
- **角色一致性**：藍企鵝與黑企鵝務必「同一個設計換配色」；每個角色第一張生成後，之後的表情用「以前一張為參考圖，保持角色設定完全一致，只改表情」。
- **檢查重點**：同一角色五官位置、比例、帽子形狀一致；表情一眼看得出差異；沒有多餘文字或邊框。

## 6. 劇情過場插圖（P7）

- **用途**：過場背景（`ui/CutscenePlayer.tsx` 依劇本的 `image` 指令載入，缺圖時露出預設夜空）。企鵝是程式疊上去的，**插圖裡不要畫藍企鵝與黑企鵝**。
- **路徑**：`public/art/story/<名稱>.png`，共 9 張。
- **最終尺寸**：**1920×1080**（16:9，不透明；至少 1344×756）。過場是滿版顯示，**不要縮小**，直接把 Gemini 原圖存進去。`prologue_capture`、`prologue_depart`、`clue_w1`–`clue_w5` 目前是 640×360 舊圖放大的（`scripts/upscale_art.py`），需要重新生成。
- **構圖要求**：畫面下方約 40% 是對話框與企鵝站的位置，**重要主體放在上半部**；下方留平靜的雪地或地面。
- **提示詞骨架**：

```
<共用風格前綴>
Wide 16:9 background illustration for a story cutscene, 1920x1080. Scene: <場景描述>.
No characters, no text, no UI. Keep the lower 40% of the image calm (snow ground or dark sky)
because a dialog box will cover it. Important details sit in the upper half.
```

| 檔名 | 場景描述 | 備註 |
|---|---|---|
| `prologue_festival.png` | 極光祭之夜：深藍夜空中有綠色與粉紫色的極光帶，雪鎮屋頂掛著小燈串，遠處有小攤位與雪人，溫暖熱鬧 | 序章第一段 |
| `prologue_fog.png` | 同一個夜空，極光正在熄滅，一團黑紫色霧氣從天頂壓下來，遠處出現一艘冰霧海盜船的剪影（木船、破舊風帆、船首像是海象） | 劇本會把鏡頭推向畫面上方，船放上方正中 |
| `prologue_capture.png` | 全黑的夜空，海盜船停在半空，船下垂著黑霧觸手，船上亮著一顆被黑霧纏繞的發光星核（圓形水晶球），雪鎮在下方暗成一片 | 海象男爵台詞用 |
| `prologue_depart.png` | 清晨的雪松小鎮入口：木牌、積雪的松樹、小路向右延伸到遠方的雪山，天空剛透出一點微光 | 序章結尾，藍企鵝出發 |
| `clue_w1.png` | 雪地裡躺著一小塊撕下來的紅色布條（領巾碎片），旁邊散落幾顆雪球，背景是雪松林；布條放在畫面中間偏右、約離上緣 45% 處 | 黑企鵝的紅領巾 |
| `clue_w2.png` | 仙人掌峽谷的黃昏沙地，一枚銀色五角警長星徽章半埋在沙裡，閃著反光，背景是橘紅色岩壁與仙人掌；徽章放在中間偏右 | 黑企鵝的銀徽章 |
| `clue_w3.png` | 極光森林的夜晚，發光的藤蔓與樹木，樹下一張摺起來的紙條，旁邊落著一根貓頭鷹羽毛；紙條放在中間偏右 | 黑企鵝的紙條 |
| `clue_w4.png` | 珊瑚冰宮的水面，一頂深灰色牛仔帽漂在發光的水面上，水下是粉色與藍色的珊瑚；帽子放在中間偏右 | 黑企鵝的帽子 |
| `clue_w5.png` | 雲端鐘塔的窗邊，窗外是雲海與遠處被暴風雲包圍的黑色要塞剪影，窗台上放著一枚發光的極光碎片（五角星形的碎片，綠藍色光）| 暴風要塞預告 |

- **檢查重點**：九張風格與前面的圖塊／背景一致；沒有畫到企鵝；上半部重點明確、下方不雜；`clue_*` 的線索物件夠大、一眼看得出是什麼。

---

## 7. 企鵝部件（角色換成 Gemini 圖）

> **2026-12-22 起操作角色照對話立繪的畫法（Claude Sonnet 5.6）**：藍企鵝的牛仔帽、警徽、張眼、笑眼、喙直接從 `art_src/portraits_1024/` 裁（`process_art.py` 的 `PORTRAIT_PARTS`、`HAPPY_EYES`）；立繪沒畫到或沒有的身體、翅膀、腳、腮紅與其他眼睛照著畫在 `art_src/svg/penguin/`（座標＝立繪像素，`render_svg.py` 輸出成 `art_src/penguin/drawn_<名稱>.png` → `DRAWN_PARTS`）。黑企鵝的身體與翅膀由藍色版換色。立繪改了要重跑 `process_art.py`，裁切框與 SVG 座標一起看。黑企鵝的警徽、領巾、牛仔帽與 8 頂能力帽仍是下面的 Gemini 圖。下文關於上述部件的規格是歷史紀錄。

- **做法**：保留 `PenguinRig` 的 18 個動作、表情切換、能力帽，只把每個**部件**的圖換成 Gemini 版。載入程式（`art/geminiParts.ts`、`art/textureFactory.ts`）依 `geminiParts.ts` 的 `PART_LAYOUT`（每張圖的寬度與軸心）擺放，**不做自動對齊**；換圖時要一起重新量版位，並用 `?dev=character` 檢查。圖一張都不能少（程式畫的 Q 版備援已於 2026-12-23 刪除）。
- **原圖放哪**：`art_src/penguin/<檔名>.png`（洋紅底、1024 以上的正方形大圖即可，不用縮）。放好後跟我說一聲，或自己跑 `python scripts/process_art.py`（去背、裁邊、拆表格、輸出到 `public/art/penguin/`，並列出還缺哪些）。
- **目前採用的圖**：身體、翅膀、腳、警徽、領巾、眼睛、牛仔帽、火焰帽、冰晶帽都從 `art_src/penguin/` 的合輯圖裁出，來源與裁切框在 `scripts/process_art.py` 的 `PENGUIN_CROPS`、`EYES`（身體、翅膀、腳、腮紅、眼睛、喙例外，見上面的說明）。下面的單張檔名只剩身體、喙、腮紅與 6 頂能力帽還在用；其他部件要換圖，請改裁切表。
- **共用參考圖**：每次生成都**附上 `art_src/portraits_1024/blue_normal.png`**（黑企鵝用 `black_normal.png`）當角色與畫風參考，提示詞加一句 `Match the character design, colors and rendering style of the attached reference image exactly.`**身體例外**：不要附頭像，見 7.2.1。
- **每張都要**：完整貼上上面的〈共用風格前綴〉，結尾固定加：`Solid magenta (#FF00FF) background, no shadow, no gradient, no text. Only this one part, centered, filling about 80% of the image, front view, perfectly upright.`（身體例外，見 7.2.1）
- **關鍵**：這是「拆開的零件」，**不要**畫成完整的企鵝。每張只有該部件，其他部位（臉、翅膀、腳、帽子…）都不能出現。

### 7.1 檔名與規格總表（13 張單圖 + 2 張表格 = 15 次生成，腳本輸出 20 個檔）

| 原圖檔名（`art_src/penguin/`） | 內容 | 形狀比例（寬:高） | 張數 |
|---|---|---|---|
| `blue_body.png` | 藍企鵝的頭＋身體（**含白色臉與肚子**，沒有五官、翅膀、腳），微側面 | 約 2 : 3 | 1 |
| `blue_wing.png` | 藍企鵝單邊翅膀 | 16 : 28 | 1 |
| `blue_badge.png` | 金色警長星 | 1 : 1 | 1 |
| `blue_hat_cowboy.png` | 棕色牛仔帽 | 58 : 34 | 1 |
| `black_body.png` / `black_wing.png` / `black_badge.png` / `black_hat_cowboy.png` | 黑企鵝版（同形換色） | 同上 | 4 |
| `black_scarf.png` | 黑企鵝紅領巾 | 34 : 23 | 1 |
| `shared_foot.png` | 橘色單腳（右腳程式會左右翻轉） | 18 : 10 | 1 |
| `shared_blush.png` | 左右兩片腮紅 | 44 : 10 | 1 |
| `shared_hat_fire.png` | 火焰帽（兩隻企鵝共用） | 58 : 46 | 1 |
| `shared_hat_ice.png` | 冰晶帽（兩隻企鵝共用） | 58 : 46 | 1 |
| `shared_eyes.png` | **表格**：5 列眼睛，由上到下＝睜眼、閉眼、開心、受傷、堅定 | 每列約 2 : 1 | 1 |
| `shared_beak.png` | **表格**：2 列喙，由上到下＝閉嘴、張嘴 | 約 8 : 8 與 9 : 12 | 1 |

`shared_*` 兩隻企鵝共用（眼、喙、腮紅、腳、能力帽配色相同）；`blue_*`／`black_*` 各自一套。

### 7.2 單張部件的提示詞（`<描述>` 換成下表）

```
<共用風格前綴>
Match the character design, colors and rendering style of the attached reference image exactly.
A single separate sprite part for a 2D game character rig: <描述>.
Solid magenta (#FF00FF) background, no shadow, no gradient, no text. Only this one part,
centered, filling about 80% of the image, front view, perfectly upright.
```

| 檔名 | `<描述>` |
|---|---|
| `blue_body`／`black_body` | **不要用上面的骨架**，改用下方 7.2.1 的獨立提示詞 |
| `blue_wing` | `one single penguin flipper hanging straight down, a rounded paddle shape, narrower at the top (the shoulder) and widest near the lower third, rounded tip at the bottom, 1:2 tall (16:28). Blue (#3F7FD6, shadow #2E62B0). No arm, no body` |
| `blue_badge` | `a golden five-pointed sheriff star badge, slightly rounded points, small round dimple in the center, warm gold (#E9B44C, shade #B8862B) with a tiny white highlight, 1:1` |
| `blue_hat_cowboy` | **不要用上面的骨架**，改用下方 7.2.2 的獨立提示詞（以雷電帽為底圖換色） |
| `black_*`（身體除外） | 同上，但先附上已生成好的 `blue_*` 那張當第二張參考圖，加一句 `Same shape, same pose, same proportions; only recolor it.`，配色見下方。**`black_hat_cowboy` 特別注意**：必須是深灰色帽子（`#555868`、暗部 `#40424F`、帽帶 `#23242E`），**不可以是棕色**；請再加一句 `The hat must be dark grey, NOT brown. Keep the exact same hat shape as the attached brown hat.`（曾經生成成和藍色版一模一樣的棕色，要重生成） |
| `shared_foot` | `one single orange penguin foot seen from above and slightly front: three rounded chubby toes joined by a small web, orange #F5A524, wider than tall (18:10)` |
| `shared_blush` | `two soft pink cheek blush ovals (#F6A9B5) side by side in the same image, far apart: the empty gap between them is about twice the width of one oval. No outline, very wide and short (44:10)` |
| `shared_hat_fire` | `a red-orange cowboy hat (#E8552F, shade #C13F1E, golden-yellow band #FFD25A), same shape and size as a normal cowboy hat, with a cartoon flame (#FFB02E outer, #FFE45C inner) licking up from the top of the crown. Slightly taller than wide (58:46)` |
| `shared_hat_ice` | `a pale-blue cowboy hat (#8CCDEE, shade #5FA9D6, white-blue band #E8F8FF), same shape and size as a normal cowboy hat, WITH A WIDE CURVED BRIM (brim curved up at both sides, NOT a fur hat, NOT ear flaps, NOT a crown or tiara), with three tall pointed ice crystals (#D8F4FF with white highlights) sticking up from the top of the crown only. Slightly taller than wide (58:46)`。重生成時附上 `shared_hat_fire.png` 當第二張參考圖，加一句 `Same hat shape and brim as the attached fire hat; only change the colors and the decoration on top.` |

**黑企鵝配色**（`black_*`）：身體與翅膀 `#2B2D3A`（暗部 `#1C1D27`），白色臉罩不變；警徽改銀色 `#C9CED6`（暗部 `#8E95A3`）；牛仔帽深灰 `#555868`（暗部 `#40424F`、帽帶 `#23242E`）。
**`black_scarf`** 描述：`a red neckerchief seen from the front: a curved band across the top, with a triangular piece hanging down in the middle like a bandana, red #D9383A, shadow #A92427, wider than tall (34:23)`。

#### 7.2.1 身體專用提示詞（藍企鵝、黑企鵝）

**目標造型**：`art_src/penguin/ref_blue_full.png`（圓頭＋胖身體、脖子微微內縮、微側面朝右、臉中間有藍色鼻樑）。

**使用方式**：

1. 開**新對話**，只附 `art_src/penguin/ref_blue_full.png`。不要附 `blue_normal.png`（半身像，下半身會被切掉）。
2. 下面整段直接貼上，**不要加共用風格前綴**。做法是「編輯這張圖、把零件拿掉」，不是重新畫一隻。
3. 畫布選直式 2:3。結果不對就開新對話重來。

**藍企鵝 `blue_body.png`**：

```
Edit the attached image. Keep this exact penguin, but remove the removable parts so that only its
bare head and body remain. Do not redesign it and do not simplify it into an egg or a gumdrop.

KEEP EXACTLY AS IN THE ATTACHED IMAGE
- The same slight 3/4 view, with the face turned toward the right side of the image.
- The same silhouette: a big round head sitting on a wider chubby body, with a soft pinch at the neck
  where the head meets the body.
- The same white face: two rounded white lobes separated by a blue wedge that comes down from the forehead
  between the eyes. The right lobe is narrower because of the 3/4 view.
- The same separate white oval belly below the face, with the small pale-blue chin shadow between them.
- The same blue colors, flat two-tone shading, line thickness and dark outline.

REMOVE, AND FILL IN WHAT WAS BEHIND
- Hat and snow: draw the complete smooth round blue top of the head, like a ball. No flat top, no dent,
  no ear-like corners.
- Both eyes and both pink cheeks: plain white.
- Beak: remove it completely. The blue wedge ends in a short soft rounded point just above where the beak
  was, and everything below it is plain white. No blue oval and no beak outline left behind.
- Gold star badge: plain white belly.
- Both wings: remove them completely, including their outlines. Draw the smooth blue side of the body
  that was behind them, from the neck down to the base.
- Both orange feet: close the bottom of the body with a smooth, wide, gently curved base and outline.

FRAMING
- Show the whole head and the whole body down to the base, centered, with empty margin on all four sides.
  Nothing is cropped.
- Background: one flat solid magenta #FF00FF, no ground, no shadow, no glow, no text.
- The result is one single object: a blank penguin head and body with no face features, no wings,
  no feet, no hat and no accessories.
```

**黑企鵝 `black_body.png`**：先完成藍企鵝，再開新對話，只附**完成的藍企鵝身體圖**，貼上：

```
Edit the attached image. Change ONLY the blue areas to near-black; this is a pure recolor.
- Main blue becomes #2B2D3A. Darker blue shadow becomes #1C1D27.
- Keep the white areas, their pale-blue shadows, the dark outline and the solid magenta #FF00FF
  background exactly as they are.
- Keep the silhouette, proportions, size, position and the shape of the white areas identical, so the two
  images line up exactly when overlaid.
- Do not redraw, rotate, crop, resize or restyle anything. Do not add eyes, a beak, wings, feet, a hat,
  a scarf, a badge, text or any other object.
```

**檢查重點**：頭頂是完整圓形；頭和身體分得出來；藍色鼻樑還在、但沒有喙的殘影；沒有翅膀、腳、五官；底部完整、四邊都有洋紅空白。

> （歷史紀錄：舊的身體原圖已刪除，現在讀 `drawn_blue_body.png`）`black_body` 由它自動換色，**黑企鵝不必另外生成**。換新的身體圖後跑 `python scripts/process_art.py body`；若尺寸或構圖不同，要同步改 `PENGUIN_CROPS` 的裁切框、`PART_LAYOUT` 與 `PenguinRig.ts` 的 `REST`（五官、翅膀、帽子、腳的位置）。

#### 7.2.2 棕色牛仔帽專用提示詞（`blue_hat_cowboy`）

**目標**：和能力帽（雷電、旋風、雨傘、炸彈…）是同一頂帽子，只差顏色和沒有頂飾。舊圖的問題：右側帽沿下面多一片垂下來的尖角、帽沿底部中間挖得太高、描邊比其他帽子細。

**參考圖**：只附 `art_src/penguin/shared_hat_thunder.png`，**不要附舊的 `blue_hat_cowboy.png`**（會把錯的帽型帶回來）。用「編輯這張圖」的方式生成。

```
<共用風格前綴>
Edit the attached yellow cowboy hat image. Make only two changes:
1. Remove the lightning bolt completely. Where it stood, complete the top of the crown with the same soft pinched outline, so it is a plain cowboy hat with nothing on top.
2. Recolor the hat: hat brown #A86B3C, shade #8A5530, hat band #6B4226.
Keep everything else identical to the attached image: same crown, same band position, same brim, same viewing angle, same thick dark outline, same highlights and shading style.
BRIM (must match the attached hat): one continuous S-shaped brim. On the LEFT it sweeps down and ends in a single drooping tip. On the RIGHT it curls upward into one clean rounded edge, with NOTHING hanging below it: no second tip, no flap, no folded corner on the right side. The lower edge of the brim is a smooth shallow curve, not a deep arch cut out for a head.
The hat is wider than tall (about 58:27). Both ends of the brim are fully visible, no part cut off.
No head, no snow, no decoration, no badge, no text.
Solid magenta (#FF00FF) background, no shadow, no gradient. Only this one hat, centered, filling about 80% of the image width.
```

- **檢查重點**：和 `shared_hat_thunder.png` 疊在一起，帽冠與帽沿輪廓要幾乎重合；右下角沒有多出來的尖角。
- 放好後跑 `python scripts/process_art.py blue_hat_cowboy`，再重新量 `PART_LAYOUT.blue_hat_cowboy.py`（預估約 0.76，現為 0.75）。

### 7.3 表格（一次生成多列，腳本自動拆開）

**眼睛**（`shared_eyes.png`）— 在**一張圖**裡由上到下排 5 列，每列是「一對」眼睛（左右眼之間的空隙約等於一顆眼睛的寬度）：

```
<共用風格前綴>
Match the character design and rendering style of the attached reference image exactly.
A sprite sheet of penguin eyes for a 2D character rig: exactly 5 rows stacked vertically in a single
column, each row is ONE PAIR of eyes (left eye and right eye, the gap between them about the width of one
eye), all pairs the same size and exactly the same horizontal center. Between rows leave a very wide band
of empty magenta (at least one full row height) so the rows are clearly separated. Rows from top to bottom:
1) open eyes: big glossy black ovals (#1E1E2A) with one large and one small white highlight;
2) closed eyes: two calm downward-curved lines, like sleeping;
3) happy eyes: two upward arcs like ^ ^;
4) hurt eyes: two identical bold dark-brown X marks, left and right exactly the same size and style (no spirals, no swirls, no < > shapes, no sweat drops, no stars);
5) determined eyes: black ovals with one large highlight, each with a thick dark-brown eyebrow slanting
   down toward the center.
Solid magenta (#FF00FF) background, no shadow, no gradient, no text, no numbers, no row labels.
```

**喙**（`shared_beak.png`）— 同樣由上到下 2 列，**兩列同一個縮放比例**：

```
<共用風格前綴>
Match the character design and rendering style of the attached reference image exactly.
A sprite sheet of a penguin beak: exactly 2 rows stacked vertically in a single column, same scale and
same horizontal center, separated by a very wide band of empty magenta. Row 1: a small closed beak, a
rounded orange (#F5A524) triangle pointing down. Row 2: the same beak open, the upper orange part on top and
a hanging lower jaw with dark-red mouth (#8C2F2F) and a coral tongue (#E2574C).
Solid magenta (#FF00FF) background, no shadow, no gradient, no text.
```

> Gemini 常把表格排成橫向或列數不對。腳本會在列數不是 5／2 時直接報錯並說明；失敗就重生成，並再強調 `single column, rows stacked vertically, very wide magenta gaps between rows`。實在不行就改成一張一張生成，檔名用 `shared_eyes.png` 的單列版也可以，跟我說我調整腳本。

### 7.4 檢查重點

- 所有部件和 `portraits/blue_normal.png` 同一種畫風（描邊粗細、陰影方式、配色）。
- `body` 的臉罩**完全空白**；翅膀是單邊、垂直向下；帽子沒有頭、沒有積雪；腳是單隻。
- 眼睛表格每列大小一致、5 種表情一眼看得出差別；喙兩列同比例。
- 放好後開 `?dev=character` 看：切換 18 個動作、藍企鵝／黑企鵝、帽子下拉（cowboy／fire／ice）。哪個部件位置怪，告訴我，我在程式裡微調（不用重生成）。

---

## 8. 怪物與道具（W1 四種敵人＋掉落物）

- **做法**：每個一張圖，程式圖片**一律朝右**（往左走時程式翻轉）。原圖放 `art_src/enemies/<檔名>.png`（洋紅底、1024 以上），跑 `python scripts/process_art.py` 後會去背、裁邊並**縮成下表的最終像素尺寸**（怪物底部貼齊、水平置中，所以腳會貼地）輸出到 `public/art/enemies/` 與 `public/art/items/`。缺圖時用程式繪製版。
- **注意**：最終圖只有 16～32 px，請要求**形狀大而簡單、粗描邊、細節少**，縮小後才看得清楚。
- **怪物世界觀**：冰霧海盜團＝被黑霧附身的可愛小動物。為了一眼看出是敵人，眼神帶一點**壞壞的表情（眉毛微斜）**，但仍然可愛、不嚇人；**不要 Q 版大頭或扁平簡筆畫**，畫風比照 `art_src/portraits_1024/`。

### 8.1 提示詞骨架

```
<共用風格前綴>
A single enemy character sprite for a 2D platformer, side view, facing right, standing on the ground:
<描述>. Very simple bold shapes, thick dark-brown outline, few details so it stays readable when shrunk
to about 32 pixels. Cute but slightly mischievous (eyebrows tilted a little), never scary.
Centered, filling about 80% of the image. Solid magenta (#FF00FF) background, no shadow, no gradient, no text.
```

| 原圖檔名 | 最終尺寸 | `<描述>` |
|---|---|---|
| `seal.png` | 32×24 | `a chubby baby seal, round grey-blue body (#AAB7C9, shadow #8C9BB0) with a lighter cream-white belly (#E8EEF6), small front flipper, a small tail flipper at the back, tiny black nose, round black eyes, pink cheek blush; low and wide (4:3), waddling pose` |
| `jumpfish.png` | 16×26 | `a small orange fish leaping straight up, head pointing UP and tail fin at the bottom, body orange (#FF7A3D) with a light cream belly (#FFD7A8), small side fin, two round black eyes, mouth slightly open; tall and thin (about 3:5). Shown upright, not horizontal` |
| `firechick.png` | 28×28 | `a round fluffy chick bird, red-orange feathers (#F2704A) with a cream belly (#FFD36B), a small tuft of flame (#FFB02E with yellow center) burning on top of its head, short yellow beak (#FFE45C), round black eye, tiny tail feathers; nearly square (1:1)` |
| `snowsprite.png` | 28×28 | `a round snowball spirit, white snow ball (#F4FBFF) with pale-blue shading (#BFE3F7) on its lower right, two round black eyes, a tiny light-blue mouth, pink cheek blush, a couple of small snowflake sparkles around it; 1:1. Front-facing is fine` |
| `star.png` | 16×16 | `a collectible yellow five-pointed star coin, plump rounded points, warm yellow (#FFD96B) with a lighter highlight, brown outline; 1:1. Front view, flat` |
| `fish.png` | 22×14 | `a dried fish snack for healing: a plump golden-tan fish (#E8B87A, shadow #D9A066) side view with the HEAD on the LEFT and the tail on the right, two or three darker stripe lines (#A8703C), one small black eye; wide (about 3:2)` |

- **檢查重點**：縮到 32 px 還認得出是什麼；四隻怪物配色彼此好區分（灰藍／橘／紅橘／白）；`jumpfish` 是**頭朝上**；`seal`、`firechick` **朝右**。
- 放好後開任一關卡（例如 `?dev=tuning`）看敵人與星星、魚乾是否貼地、大小是否正常；尺寸或對齊怪怪的告訴我，不用重生成。

### 8.2 暫不替換（程式圖形，之後要換再說）

火球、雪球（`EnemyProjectile` 是彩色圓形）、玩家的星星彈（`StarBullet`）、冰塊（`IceBlock`）目前是程式畫的簡單圖形。這批換完、確認風格後，如果還想換，我再補提示詞與載入邏輯。

---

## 9. W1 BOSS 與極光碎片（P8）

- **做法**：同 §8（每個一張、洋紅底、**朝右**，原圖放 `art_src/enemies/` 或 `art_src/items/`…），`scripts/process_art.py` 已加入下表三項：把原圖放 `art_src/enemies/<檔名>.png`（極光碎片也放在 `art_src/enemies/`，腳本會輸出到 `public/art/items/`），執行 `python scripts/process_art.py` 後去背、裁邊並縮成最終尺寸。**缺圖時程式用簡單形狀補位**（目前畫面上的白色大熊就是補位）。
- **BOSS 世界觀**：冰霧海盜團的猛獸，被黑霧附身的大熊。體型是玩家的 2–3 倍，要有壓迫感，但仍圓滾滾、不嚇人；**不要 Q 版大頭或扁平簡筆畫**，畫風比照 `art_src/portraits_1024/`。

| 原圖檔名 | 最終尺寸 | 輸出 | `<描述>` |
|---|---|---|---|
| `snow_bear.png` | 96×80 | `public/art/enemies/snow_bear.png` | `a huge round polar bear boss, very chubby, body made of a big snowball-like white mass (#F4FBFF, shadow #DCEBF7) with a small round head, tiny round ears, small black angry-but-cute eyes with tilted eyebrows, a pale-blue scarf made of ice, thick short arms and legs, a few snow clumps stuck on its fur; wide stance, slightly leaning forward as if about to roll; wider than tall (about 6:5)` |
| `snowball.png` | 16×16 | `public/art/enemies/snowball.png` | `a small round snowball with a cute mischievous face (two tiny black dot eyes and a small mouth), white (#F4FBFF) with pale-blue shading (#BFE3F7) on the lower right; 1:1. The player can catch it with a lasso, so it should look friendly-ish and easy to recognize` |
| `aurora_shard.png` | 24×24 | `public/art/items/aurora_shard.png` | `a glowing aurora crystal shard, a tall diamond-shaped gem with soft green-to-teal-to-violet color bands (#9FF0D0, #6FD6E8, #B79CF2), a bright white highlight, tiny sparkles around it; 1:1. Very simple bold shape` |

- **提示詞骨架**：同 §8.1（單一角色／物件、共用風格前綴、洋紅底、無陰影、無漸層、無文字），`<描述>` 換成上表。大熊請要求「形狀大而簡單、粗描邊」，縮成 96×80 後才看得清楚。
- **檢查重點**：大熊朝右、腳貼底（程式以腳底對齊地面，碰撞盒約 60×68，居中偏下）；小雪球縮小後還認得出是個可以套的小東西；極光碎片在雪地背景上顯眼。
- **冰牆（選用）**：目前冰牆是用圖塊集的冰面圖塊加淡藍色調 + 白框。若想換成專用圖，再跟我說，我補提示詞與載入邏輯（16×16 的格子可重複拼接，要有裂痕感）。

---

## 10. 6 頂能力帽（P9）

- **做法**：和 §7 的 `shared_hat_fire`／`shared_hat_ice` 完全一樣——兩隻企鵝共用、一頂一張，原圖放 `art_src/penguin/<檔名>.png`（洋紅底、1024 以上），跑 `python scripts/process_art.py` 去背輸出到 `public/art/penguin/`。載入程式已就緒（`art/geminiParts.ts` 對 `shared_hat_<能力>` 依 `PART_LAYOUT` 擺放），**缺圖時用簡單形狀的補位帽**（`art/abilityHats.ts`），可以分批放。
- **共用參考圖**：附上 `art_src/portraits_1024/blue_normal.png` 與已完成的 `shared_hat_fire.png`（讓帽型一致），加一句 `Match the rendering style of the attached images exactly; same hat shape and size as the attached fire hat, only change the colors and the decoration on top.`
- **每張都要**：完整貼上〈共用風格前綴〉，結尾固定加：`Solid magenta (#FF00FF) background, no shadow, no gradient, no text. Only this one part, centered, filling about 80% of the image, front view, perfectly upright.`
- **尺寸比例**：和火焰帽相同，**58 : 46**（略高於寬）。頂飾要立在帽頂，不要蓋住帽沿。
- **對齊用的幾何規格（每張必加，貼在 `<描述>` 之後）**：帽子靠程式擺在固定位置，帽沿位置不一致就會「禿出來」（帽沿太窄／太高，露出頭頂）或歪掉。只有雷電帽剛好對，所以統一用它當規格：
  ```
  HAT GEOMETRY (must follow exactly, same as the attached cowboy hat): the hat base is the attached brown cowboy hat redrawn in the new colors, NOT a new shape. The wide brim is the widest part and touches the LEFT and RIGHT edges of the image; the brim is horizontal and symmetric, its lowest edge is a smooth shallow curve sitting at about 86% of the image height, with the bottom 14% left empty. The crown is wide and short, about 60% of the brim width, standing on the brim, with its base at least as wide as a penguin head. The decoration stands on the crown top and uses only the top 35% of the image height and at most 45% of the width, centered; it never widens the hat and never hangs over the brim. Perfectly front view and level, no tilt, no perspective. The brim must be fully visible with no part cut off.
  ```
- **參考圖改為**：`art_src/penguin/blue_hat_cowboy.png`（帽型；要先依 §7.2.2 重生成，舊圖帽型不對，還沒換之前只附雷電帽）＋ `shared_hat_thunder.png`（比例），不再附火焰帽或冰晶帽（它們的帽沿比例不一致）。加一句 `Reuse the exact brim and crown of the attached brown cowboy hat; only recolor it and add the decoration.`
- **工地帽不再例外**：和其他能力帽用同一個牛仔帽型（以雷電帽為底圖），直接編輯雷電帽原圖，**不必貼上面的幾何規格**（那段指的是棕帽），不要再畫圓頂安全帽或平的圓環帽沿。「工地」感靠橘色塑膠質感、白色帽帶和頂上的鐵鎚表現。
- **重新生成優先順序**：先重做和雷電帽比例差最多的 `ice`（太扁）、`sharpshooter`（羽毛撐高、帽沿偏窄）、`fire`、`hardhat`、`whirlwind`、`umbrella`、`bomb`。

| 檔名（`art_src/penguin/`） | 能力 | `<描述>`（接在共用前綴後面） |
|---|---|---|
| `shared_hat_thunder.png` | 雷電帽 | `a yellow cowboy hat (#F5C842, shade #D9A621, dark slate band #3A3D4D), same shape and size as a normal cowboy hat, with a bold bright-yellow lightning bolt (#FFF06A with white highlight) standing up from the top of the crown` |
| `shared_hat_sharpshooter.png` | 神槍手帽 | `a sandy-tan cowboy hat (#C9A16A, shade #A98050, dark brown band #6B4226), same shape and size as a normal cowboy hat, with a single red feather (#E2574C) tucked into the band and curving up past the crown, plus a tiny round bullseye badge on the band` |
| `shared_hat_whirlwind.png` | 旋風帽 | `a mint-teal cowboy hat (#7FD6C2, shade #55B5A0, white-mint band #E8FFF8), same shape and size as a normal cowboy hat, with a small white propeller (like a bamboo-copter) spinning on a short stick on top of the crown, two wing-blades visible` |
| `shared_hat_hardhat.png` | 工地帽 | `Edit the attached yellow cowboy hat image. Keep the hat itself identical: same crown, same band position, same S-shaped brim, same viewing angle, same thick dark outline. Make only these changes: 1. Recolor the hat to safety orange (#F08A2E, shade #C4651A) with a plain white band (#F7F7F7) and a small round silver rivet in the middle of the band, with slightly glossy highlights like a plastic construction helmet. 2. Replace the lightning bolt with a small chunky cartoon hammer standing upright on top of the crown, centered: a short wooden handle (#B9783F) with a big blocky steel-grey head (#AEB8C4, white highlight) at the top. NOT a round dome helmet, NOT a flat ring brim`。**只附 `shared_hat_thunder.png` 一張參考圖**（不附現在的圓頂工地帽）。橘色是為了和同帽型的雷電帽黃色區分。**新圖放好後，`PART_LAYOUT.shared_hat_hardhat` 的 `w` 要從 42 改回 54，並重新量 `py`** |
| `shared_hat_bomb.png` | 炸彈帽 | `a dark slate-grey cowboy hat (#4A4D5E, shade #33364A, red band #E2574C), same shape and size as a normal cowboy hat, with a small round black cartoon bomb (#2A2C38, white highlight) sitting on top of the crown, its short fuse with an orange spark (#FFB02E) on top` |
| `shared_hat_umbrella.png` | 雨傘帽 | `a blue cowboy hat (#4F8FD6, shade #3A6FB0, white band #FFFFFF), same shape and size as a normal cowboy hat, with a small open red umbrella (#E2574C, scalloped edge, thin handle) mounted on the top of the crown like a canopy` |

- **檢查重點**：六頂帽子和火焰帽、冰晶帽放在一起要像同一套（描邊粗細、陰影方式、帽沿大小一致）；頂飾輪廓大而簡單，縮到約 40 px 寬還認得出（閃電、羽毛、竹蜻蜓、鐵鎚、炸彈、小傘）；帽子上**沒有頭、沒有積雪、沒有文字**。
- 放好後開 `?dev=character`：帽子下拉選單選每一頂，看藍企鵝與黑企鵝戴起來的位置；或 `?dev=abilities` 一鍵換上能力實際戴著跑。哪頂位置怪告訴我，我在程式裡微調。

---

## 11. 6 種能力來源敵人（P9）

- **做法**：同 §8（每個一張、洋紅底、**朝右**），原圖放 `art_src/enemies/<檔名>.png`，跑 `python scripts/process_art.py` 後去背、裁邊並縮成下表的最終像素尺寸（底部貼齊）輸出到 `public/art/enemies/`。**圖不能缺**（沒有程式補位圖，`art.test.ts` 會檢查）。
- **注意**：最終圖只有 20～32 px，請要求**形狀大而簡單、粗描邊、細節少**。
- **提示詞骨架**：同 §8.1（共用風格前綴 + `A single enemy character sprite for a 2D platformer, side view, facing right...` + 結尾的洋紅底說明），`<描述>` 換成下表。這批敵人分屬不同世界（W2 仙人掌峽谷、W3 極光森林、W4 珊瑚冰宮），但都是「被黑霧附身的可愛小動物」：眼神帶一點壞壞的表情（眉毛微斜），不嚇人。**配色要和 W1 四隻（灰藍／橘／紅橘／白）以及彼此區分。**

| 原圖檔名 | 最終尺寸 | 能力 | `<描述>` |
|---|---|---|---|
| `electriceel.png` | 32×20 | 雷電 | `a chubby little electric eel, a short plump S-curved body, blue (#4F8FD6, shadow #3A6FB0) with a pale cream belly (#BFE3F7), small yellow lightning-bolt markings (#FFE45C) along its back, tiny sparks crackling around it, round black eye; wide and low (about 8:5), head on the right` |
| `cactusgunner.png` | 28×32 | 神槍手 | `a cute round cactus gunslinger standing upright, green body (#6FC57A, shadow #5FB36B) with two small arm stubs, wearing a tiny sandy cowboy hat (#C9A16A), holding a little cork pop-gun in one arm pointing right, a few small white spines, round black eyes with tilted eyebrows; slightly taller than wide (about 7:8)` |
| `whirlbat.png` | 28×24 | 旋風 | `a round fluffy bat with small wings spread wide and little swirl-shaped wind marks beside the wings, body purple-grey (#A99BD6, shadow #8B7FB8), big pointy ears, two round black eyes, tiny fangs; wider than tall (about 7:6), flying pose` |
| `beaverforeman.png` | 32×30 | 工地 | `a chubby beaver construction foreman standing on two legs, brown fur (#A86B3C, shadow #7A5230) with a cream belly (#E8C9A0), wearing a yellow hard hat (#F2B632), two big white front teeth, a flat paddle tail behind, holding a small mallet; about as wide as tall (16:15)` |
| `bombcrab.png` | 32×22 | 炸彈 | `a round red crab (#F2705F, shadow #E2574C) with two raised pincers, eyes on short stalks, carrying a small round black bomb with a lit fuse on its back; wide and low (about 3:2), side view facing right` |
| `umbrellajelly.png` | 26×30 | 雨傘 | `a cute jellyfish whose dome looks like an open umbrella: a light-blue dome (#7FC4EE, shadow #5FA9D6) with a scalloped lower edge and a small umbrella-handle tip on top, three short wavy tentacles hanging below, two round black eyes and a tiny mouth; slightly taller than wide (about 6:7)` |

- **檢查重點**：縮到 32 px 還認得出是什麼；六隻彼此和 W1 四隻好區分；`beaverforeman`、`cactusgunner`、`bombcrab` 朝右；`whirlbat`、`umbrellajelly` 是飄浮的（腳底對齊只是為了放置方便）。
- 放好後開 `?dev=abilities`：能力測試場每一站都有一隻，看大小、貼地與辨識度。

---

## 12. 關卡機關（P9，目前是程式補位，**還沒有提示詞**；W2 的礦車與勾環見 §14）

閘門、電力開關、標靶開關、木樁、裂牆、風扇、落石的外觀是 `entities/mechanisms.ts` 裡的簡單形狀（和 W1 的冰牆一樣）。等 6 頂帽子與 6 隻敵人確認風格後，若想換成專用圖，再跟我說，我補提示詞與載入邏輯（都是 16px 格子的可重複拼接圖塊或小物件）。


---

## 13. W2 仙人掌峽谷：新敵人與 BOSS（P10）

- **做法**：同 §11（每個一張、洋紅底、**朝右**），原圖放 `art_src/enemies/<檔名>.png`，跑 `python scripts/process_art.py` 縮成最終尺寸並輸出到 `public/art/enemies/`。**圖不能缺**（沒有程式補位圖，`art.test.ts` 會檢查）。
- **配色**：西部沙漠，暖色為主（沙黃、赭紅、仙人掌綠），要和 W1 的冷色敵人、W2 已有的仙人掌槍手（綠）、炸彈螃蟹（紅）區分。都是「被黑霧附身的可愛動物」，眼神壞壞但不嚇人。

| 原圖檔名 | 最終尺寸 | 用途 | `<描述>` |
|---|---|---|---|
| `vulture.png` | 30×24 | 禿鷹（空中俯衝） | `a chubby little vulture flying with wings half spread, dark brown feathers (#8B5E3C, shadow #7A5230), a bald pinkish-cream head (#E8C9A0) with a hooked yellow beak (#F2B84B), a fluffy cream neck ruff, round black eye with a tilted eyebrow; wider than tall (about 5:4), facing right` |
| `rattlesnake.png` | 80×64 | BOSS 響尾蛇鏢客 | `a big cute rattlesnake outlaw boss, coiled in a round pile, sandy-gold scales (#D9B45C, shadow #C9A34A) with diamond patterns, wearing a brown cowboy hat (#8A5A3A) and a red bandana (#E2574C) around the neck, a rattle of pale-cream rings (#F2E2B0) at the tail end, small black mischievous eyes with tilted eyebrows, a tiny forked tongue; head raised on the right side facing right, wider than tall (about 5:4)` |
| `tumbleweed.png` | 16×16 | 滾草球（BOSS 丟出、可套） | `a small round tumbleweed ball of tangled dry twigs (#C9A16A, shadow #7A5230) with a cute mischievous face (two tiny black dot eyes and a small mouth); 1:1. Friendly-ish and easy to recognize, because the player lassos it` |

- **提示詞骨架**：同 §8.1 / §9（共用風格前綴 + `A single enemy character sprite for a 2D platformer, side view, facing right...` + 洋紅底、無陰影、無漸層、無文字）。
- **檢查重點**：禿鷹縮到 30 px 還認得出是鳥且在俯衝時不像仙人掌槍手；響尾蛇朝右、盤起的底部貼底（碰撞盒約 56×40，貼底置中）、帽子和領巾辨識度高；乾草球和 W1 的小雪球一樣是「小而可套」。
- **對應 ROADMAP**：P10 W2 的「新敵人」「BOSS」在這三張放好並載入驗證前不打勾。

## 14. W2 關卡機關：礦車、勾環、沙漠圖塊與背景（P10）

### 14.1 沙漠圖塊集
- **路徑**：`public/art/tilesets/desert.png`（目前是 `scripts/gen_desert_tileset.py` 由 `snow.png` 調色得到的 stand-in）
- **規格**：和 §1 完全一樣——**144×16**、9 格橫排、順序不可變：0 沙地上緣、1 沙地內部、2 岩石上緣（紅褐）、3 岩石內部、4 木平台（上半 16×8）、5 水、6 水面、7 上坡、8 下坡。W2 關卡只用到沙地（0、1）、木平台（4）、斜坡（7、8）。
- **提示詞**：同 §1，把雪地描述換成 `sandy desert ground: top edge with a thick warm sand-yellow cap (#E8C480) over a slightly darker orange-tan body (#C49654) with a few tiny pebble speckles`；岩石格 `red-brown canyon rock (#C47050, shadow #964C38)`。風格前綴的配色改成沙漠調：`cheerful desert-canyon palette (sand yellow #E8C480, terracotta #C47050, sky blue #8FC7EE, cactus green #6FC57A, warm wood brown #A86B3C)`（其他世界依此類推；**W1 的前綴不用重生**）。

### 14.2 沙漠視差背景
- **路徑／尺寸／透明**：同 §2，檔名 `public/art/bg/desert_far.png`、`desert_mid.png`、`desert_near.png`，1280×360，高度剛好 360、左右無縫。
- **描述**：遠景 `pale warm sky with a few round clouds and distant flat-topped mesas in low-contrast peach-orange silhouettes`；中景 `canyon walls, rock arches and tall saguaro cacti in terracotta tones, empty sky area at the top on solid magenta`；近景 `sparse small details only — dry bushes, small rocks, a wooden fence piece and a cow skull — along the bottom third, everything else solid magenta`。
- 缺圖時背景用漸層後備（console 會有 `bg-desert-*` 的 Failed to process file，屬預期）。

### 14.3 礦車與勾環（圖已放入並接上載入，缺圖時自動用程式補位）
| 素材 | 建議路徑 | 最終尺寸 | `<描述>` |
|---|---|---|---|
| 礦車 | `public/art/items/minecart.png` | 36×22（含輪子，車面頂端到輪底） | `a small wooden mine cart with two iron wheels, brown planks (#A86B3C, shadow #7A5230) bound by dark iron straps, an open top; side view, wider than tall` |
| 軌道 | `public/art/items/rail.png` | 16×8，可左右無縫重複 | `a short piece of mine-cart railroad track: two thin grey iron rails on top of one wooden sleeper (#6B4226), seamlessly tileable left-to-right` |
| 套索勾環 | `public/art/items/grapple_ring.png` | 20×28 | `an iron hook post with a big round golden-yellow ring (#FFD96B) hanging from a short grey metal bracket on top, the ring is thick and easy to see; 5:7` |

- **檢查重點**：礦車輪子底部貼軌道面、車面頂端對齊地面高度；勾環縮小後環心仍看得出空洞（玩家要把套索甩進去）。

## 15. W3 極光森林：新敵人與 BOSS（P10）

- **做法**：同 §11、§13（每個一張、洋紅底、**朝右**），原圖放 `art_src/enemies/<檔名>.png`，跑 `python scripts/process_art.py` 縮成最終尺寸並輸出到 `public/art/enemies/`。**圖不能缺**（沒有程式補位圖，`art.test.ts` 會檢查）。
- **配色**：夜晚的極光森林，冷色為主（深紫、青綠、極光綠 `#9FF0D0`、螢光黃 `#FFE58A`），要和 W1 的雪白冷藍、W2 的沙黃暖色區分。W3 的其他敵人旋風蝙蝠（紫灰）、海狸工頭（棕）已有圖（§11）。都是「被黑霧附身的可愛動物」，眼神壞壞但不嚇人。風格前綴的配色改成 `cheerful night-forest palette (deep purple #6F55A8, lavender #E8DCF5, teal green #6FC9A4, aurora green #9FF0D0, glow yellow #FFE58A, warm wood brown #A86B3C)`（**W1 的前綴不用重生**）。

| 原圖檔名 | 最終尺寸 | 用途 | `<描述>` |
|---|---|---|---|
| `spikycaterpillar.png` | 30×18 | 刺刺毛蟲（慢爬、不能套） | `a chubby little caterpillar made of four round fresh-green segments (#8FD67A, shadow #7CC56A), a row of sharp red spikes (#E2574C) along its back, a small round head on the right with one black round eye and a tiny grumpy mouth; wider than tall (about 5:3), facing right, clearly spiky so players know not to touch it` |
| `owl_magician.png` | 64×72 | BOSS 貓頭鷹魔術師 | `a big round cute owl stage magician boss, deep purple feathers (#8B6FC0, shadow #6F55A8), a cream-lavender belly (#E8DCF5), wearing a tall dark-indigo top hat (#2F2350) with a pale-yellow band, big round glowing pale-yellow eyes with tilted mischievous eyebrows, a small orange beak (#F2B84B), wings held out like a magician's cape, tiny orange feet; the body faces right, slightly taller than wide (about 8:9), the hat is the tallest part` |
| `magic_orb.png` | 16×16 | 魔法球（BOSS 變出來、可套） | `a small glowing round magic orb, pale lavender (#C9A9F5) with a white highlight and a cute mischievous face (two tiny black dot eyes and a small mouth), a few tiny sparkles around it; 1:1. Small and easy to recognize, because the player lassos it` |

- **提示詞骨架**：同 §8.1 / §9（共用風格前綴 + `A single enemy character sprite for a 2D platformer, side view, facing right...` + 洋紅底、無陰影、無漸層、無文字）。
- **檢查重點**：毛蟲縮到 30 px 仍看得出背上的紅刺；貓頭鷹朝右、禮帽輪廓清楚、底部貼底（碰撞盒約 40×56，貼底置中）；魔法球和 W1 小雪球、W2 滾草球一樣是「小而可套」。
- **對應 ROADMAP**：P10 W3 的「新敵人」「BOSS」在這三張放好並載入驗證前不打勾。

## 16. W3 關卡機關：藤蔓、燈籠、森林圖塊與背景（P10）

### 16.1 森林圖塊集
- **路徑**：`public/art/tilesets/forest.png`（目前是 `scripts/gen_forest_tileset.py` 由 `snow.png` 調色得到的 stand-in；實際地形外觀由 `art/terrain.ts` 的 `forest` 主題程式繪製，這張主要是 Tiled 編輯用）
- **規格**：和 §1 完全一樣——**144×16**、9 格橫排、順序不可變：0 苔蘚地上緣、1 泥土內部、2 樹根上緣、3 樹根內部、4 木平台（上半 16×8）、5 水、6 水面、7 上坡、8 下坡。W3 關卡只用到苔地（0、1）、木平台（4）、斜坡（7、8）。
- **提示詞**：同 §1，把雪地描述換成 `mossy forest ground: top edge with a thick fresh-green moss cap (#A8E88C) over a dark brown soil body (#8C6846) with a few tiny root and pebble speckles`；樹根格 `twisted tree-root bark (#AA7850, shadow #744E32)`。風格前綴用 §15 的夜晚森林配色。

### 16.2 森林視差背景
- **路徑／尺寸／透明**：同 §2，檔名 `public/art/bg/forest_far.png`、`forest_mid.png`、`forest_near.png`，1280×360，高度剛好 360、左右無縫；原圖放 `art_src/bg/forest_<far|mid|near>.png`，`python scripts/process_art.py forest` 轉檔（高度縮成 720）。
- **描述**：遠景 `deep teal night sky with soft green aurora ribbons, a few round stars and distant low-contrast dark-teal forest hills`；中景 `tall dark-purple tree trunks with round leafy canopies and glowing yellow fireflies, empty sky area at the top on solid magenta`；近景 `sparse small details only — ferns, glowing mushrooms, fallen leaves and a mossy log — along the bottom third, everything else solid magenta`。
- 缺圖時背景用漸層後備（console 會有 `bg-forest-*` 的 Failed to process file，屬預期）。

### 16.3 藤蔓與燈籠（缺圖時自動用程式補位）
| 素材 | 原圖（`art_src/enemies/`）→ 輸出 | 最終尺寸 | `<描述>` |
|---|---|---|---|
| 藤蔓 | `vine.png` → `public/art/items/vine.png` | 16×16，**上下無縫重複**（程式用 tileSprite 沿著藤蔓鋪） | `a short piece of hanging jungle vine: a thin fresh-green vine (#5FAE52, shadow #3F7F3A) running straight down the exact center from the top edge to the bottom edge, with two small round leaves (#8FD67A) sticking out on alternating sides; seamlessly tileable top-to-bottom; 1:1` |
| 燈籠 | `lantern.png` → `public/art/items/lantern.png` | 16×24 | `a cute small hanging camping lantern with a curved metal handle on top, dark-brown wooden top and bottom caps (#7A5230), a warm glowing pale-yellow glass body (#FFE58A) with a bright core; 2:3, the lantern is shown lit (the game dims it when unlit)` |

- **檢查重點**：藤蔓上下邊緣的藤要在正中央、對得齊，重複鋪才不會斷；葉子不要超出 16px 寬太多（碰撞是 16px 寬）。燈籠要亮得起來——遊戲內沒亮時會被染成灰色、亮了才還原並疊光暈。
- **對應 ROADMAP**：P10 W3 的「圖塊配色／背景」「機關美術」在 §16 放好並載入驗證前不打勾。

## 17. W4 珊瑚冰宮：新敵人與 BOSS（P10）

- **做法**：同 §15（每個一張、洋紅底、**朝右**），原圖放 `art_src/enemies/<檔名>.png`，跑 `python scripts/process_art.py` 縮成最終尺寸並輸出到 `public/art/enemies/`。**圖不能缺**（沒有程式補位圖，`art.test.ts` 會檢查）。
- **配色**：海底冰宮，冷暖對比（珊瑚粉 `#FF9FB5`、礁岩藍紫 `#5D6FA8`、冰晶淡青 `#C8ECFA`、燈籠暖黃 `#FFE58A`），要和 W1 雪白、W2 沙黃、W3 夜晚紫綠區分。W4 的電電鰻、傘傘水母已有圖（§11）。都是「被黑霧附身的可愛海洋動物」，眼神壞壞但不嚇人。風格前綴的配色改成 `cheerful coral-reef palette (coral pink #FF9FB5, reef blue-violet #5D6FA8, ice cyan #C8ECFA, deep navy #1B2448, lantern yellow #FFE58A)`（**W1 的前綴不用重生**）。

| 原圖檔名 | 最終尺寸 | 用途 | `<描述>` |
|---|---|---|---|
| `spikyurchin.png` | 22×20 | 刺刺海膽（貼著海底慢滾、不能套） | `a chubby round sea urchin with a deep-violet body (#8B6FC0, shadow #6F55A8) covered in a ring of sharp red spikes (#E2574C) pointing outward on the top half, a small black round eye and a tiny grumpy mouth on the right side of the face; roughly 11:10, facing right, clearly spiky so players know not to touch it` |
| `angler_king.png` | 72×64 | BOSS 鮟鱇燈籠王 | `a big round cute anglerfish king boss, deep navy-blue body (#3F5A9A, shadow #2F4580), a pale-blue belly (#8FB4E8), a wide grinning mouth full of white pointy teeth, big round pale-yellow eyes with tilted mischievous eyebrows, a thin curved fishing-rod antenna growing from the forehead with a glowing lantern bulb (#FFE58A) at its tip, a small tail fin on the left, wearing a tiny golden crown; the body faces right, about 9:8` |
| `puffer_orb.png` | 16×16 | 河豚球（BOSS 變出來、可套） | `a small round puffer fish ball, warm yellow (#FFD27A) with a white highlight, tiny spikes around it, two tiny black dot eyes and a small mouth; 1:1. Small and easy to recognize, because the player lassos it` |

- **提示詞骨架**：同 §8.1 / §15（共用風格前綴 + `A single enemy character sprite for a 2D platformer, side view, facing right...` + 洋紅底、無陰影、無漸層、無文字）。
- **檢查重點**：海膽縮到 22 px 仍看得出紅刺；鮟鱇魚朝右、燈籠在頭頂前方（遊戲會在燈籠位置疊一圈光暈，所以圖裡的燈籠要明顯）、貼底置中（碰撞盒約 56×44）；河豚球和 W1 小雪球、W2 滾草球、W3 魔法球一樣是「小而可套」。
- **對應 ROADMAP**：P10 W4 的「新敵人」「BOSS」在這三張放好並載入驗證前不打勾。

## 18. W4 珊瑚礁圖塊與背景（P10）

### 18.1 珊瑚圖塊集
- **路徑**：`public/art/tilesets/coral.png`（目前是 `scripts/gen_coral_tileset.py` 由 `snow.png` 調色得到的 stand-in；實際地形外觀由 `art/terrain.ts` 的 `coral` 主題程式繪製，這張主要是 Tiled 編輯用）
- **規格**：同 §1，**144×16**、9 格橫排、順序不可變：0 珊瑚地上緣、1 礁岩內部、2 冰晶上緣、3 冰晶內部、4 木平台（上半 16×8）、5 水、6 水面、7 上坡、8 下坡。W4 關卡只用到珊瑚地（0、1）、木平台（4）、水（5、6）。
- **提示詞**：同 §1，把雪地描述換成 `coral reef ground: top edge with a bumpy coral-pink cap (#FF9FB5) over a blue-violet rock body (#7D8EC6) with a few tiny pebble and shell speckles`；冰晶格 `pale cyan ice crystal (#C8ECFA, shadow #78B4D6)`。風格前綴用 §17 的珊瑚礁配色。

### 18.2 礁岩視差背景
- **路徑／尺寸／透明**：同 §2，檔名 `public/art/bg/reef_far.png`、`reef_mid.png`、`reef_near.png`，1280×360、左右無縫；原圖放 `art_src/bg/reef_<far|mid|near>.png`，`python scripts/process_art.py reef` 轉檔。
- **描述**：遠景 `deep-blue underwater scene with soft light rays from the surface, faint distant ice-palace silhouettes and drifting bubbles`（不透明）；中景 `tall coral towers and swaying kelp in pink, teal and violet with small fish silhouettes, empty water area at the top on solid magenta`；近景 `sparse small details only — sea anemones, shells and little coral tufts — along the bottom third, everything else solid magenta`。
- 缺圖時背景用漸層後備（console 會有 `bg-reef-*` 的 Failed to process file，屬預期）。
- **對應 ROADMAP**：P10 W4 的「圖塊配色／背景」在這幾張放好並載入驗證前不打勾。

## 19. W5 雲端鐘塔：新敵人與 BOSS（P10）

- **做法**：同 §15 / §17（每個一張、洋紅底、**朝右**），原圖放 `art_src/enemies/<檔名>.png`，跑 `python scripts/process_art.py` 縮成最終尺寸並輸出到 `public/art/enemies/`。**圖不能缺**（沒有程式補位圖，`art.test.ts` 會檢查）。
- **配色**：雲端鐘塔，暖金屬對藍紫雲（黃銅 `#D9A05B`、金黃 `#FFD98A`、鐵灰藍 `#7D8BA8`、石磚藍紫 `#8A7FB8`、鐘面米白 `#FFF6DC`、布穀鳥紅 `#E2574C`），要和前面四個世界區分。風格前綴的配色改成 `cheerful clockwork-tower palette (brass #D9A05B, gold #FFD98A, iron blue-grey #7D8BA8, dusk violet #8A7FB8, clock-face cream #FFF6DC, cuckoo red #E2574C)`（**W1 的前綴不用重生**）。都是「被黑霧附身的發條玩具」：眼神壞壞但不嚇人，身上要看得到發條鑰匙或齒輪。

| 原圖檔名 | 最終尺寸 | 用途 | `<描述>` |
|---|---|---|---|
| `clockgull.png` | 26×18 | 發條海鷗（空中來回飛、套得住） | `a cute windup-toy seagull with a round brass-colored body (#D9A05B), white spread wings (#F4F7FB), a small orange beak, a tiny black eye with mischievous eyebrows, and a little golden windup key sticking out of its back; roughly 13:9, facing right, wings slightly raised as if flapping` |
| `gearsoldier.png` | 22×26 | 齒輪兵（慢走、會衝鋒、不能套） | `a chubby little clockwork soldier robot with an iron blue-grey round body (#7D8BA8, shadow #5D6A86), a large spinning brass gear (#D9A05B) as its head with sharp teeth around the rim, one big white round eye with a small black pupil, two stubby feet; roughly 11:13, facing right, clearly toothed and spiky so players know not to touch it` |
| `mechanical_cuckoo.png` | 72×64 | BOSS 機械布穀鳥 | `a big round cute mechanical cuckoo-clock bird boss, a bright red body (#E2574C, shadow #B8402F) with a cream belly (#FFD9A0), a sharp golden beak, big white round eyes with tilted mischievous eyebrows, two large brass gear wings (#D9A05B) on its back, a small gear on top of its head, tiny golden feet; the body faces right, about 9:8, hovering pose` |
| `cog_orb.png` | 16×16 | 齒輪球（BOSS 變出來、可套） | `a small round brass cog ball (#D9A05B) with eight little gear teeth around it, a small iron-grey hub (#7D8BA8) in the middle and a white highlight; 1:1. Small and easy to recognize, because the player lassos it` |

- **提示詞骨架**：同 §8.1 / §15 / §17（共用風格前綴 + `A single enemy character sprite for a 2D platformer, side view, facing right...` + 洋紅底、無陰影、無漸層、無文字）。
- **發條海鷗例外**：採用 SVG 版（`art_src/compare/clockgull_claude_v2.svg` 輸出成洋紅底的 `art_src/enemies/clockgull.png`），Gemini 原圖留在 `art_src/compare/clockgull_gemini_raw.png`。改圖要改 SVG 再重新輸出，不要用 Gemini 圖蓋掉。
- **檢查重點**：海鷗縮到 26 px 仍看得出發條鑰匙；齒輪兵的齒輪頭要有明顯鋸齒；布穀鳥朝右、貼底置中（碰撞盒約 56×44）；齒輪球和 W1 小雪球、W2 滾草球、W3 魔法球、W4 河豚球一樣是「小而可套」。
- **對應 ROADMAP**：P10 W5 的「新敵人」「BOSS」在這四張放好並載入驗證前不打勾。

## 20. W5 鐘塔圖塊與背景（P10）

### 20.1 鐘塔圖塊集
- **路徑**：`public/art/tilesets/clock.png`（目前是 `scripts/gen_clock_tileset.py` 由 `snow.png` 調色得到的 stand-in；實際地形外觀由 `art/terrain.ts` 的 `clock` 主題程式繪製，這張主要是 Tiled 編輯用）
- **規格**：同 §1，**144×16**、9 格橫排、順序不可變：0 銅頂上緣、1 石磚內部、2 冰晶上緣、3 冰晶內部、4 木平台（上半 16×8）、5 水、6 水面、7 上坡、8 下坡。W5 關卡只用到 0、1、4。
- **提示詞**：同 §1，把雪地描述換成 `clock tower ground: top edge with a golden-brass cap (#FFD98A) over a dusk-violet stone brick body (#A79BD2) with a few small rivets and tiny gear engravings`。風格前綴用 §19 的鐘塔配色。

### 20.2 鐘塔視差背景
- **路徑／尺寸／透明**：同 §2，檔名 `public/art/bg/tower_far.png`、`tower_mid.png`、`tower_near.png`，1280×360、左右無縫；原圖放 `art_src/bg/tower_<far|mid|near>.png`，`python scripts/process_art.py tower` 轉檔。
- **描述**：遠景 `dusk-violet sky above a sea of pink-tinted clouds with a huge faint clock face and a few distant floating towers`（不透明）；中景 `giant slowly turning brass gears and tall clock-tower silhouettes poking out of the clouds, empty sky area at the top on solid magenta`；近景 `sparse small details only — hanging chains, small cogs and tiny bells — along the bottom third, everything else solid magenta`。
- 缺圖時背景用漸層後備（console 會有 `bg-tower-*` 的 Failed to process file，屬預期）。

## 21. W5 關卡機關：齒輪平台、時間開關、時間閘門（P10，目前是程式補位，**還沒有提示詞**）

- 外觀在 `entities/clockObjects.ts`（黃銅板 + 轉動的小齒輪、紅／綠按鈕 + 倒數圓環、黃銅欄杆 + 小鐘面）。要換成 Gemini 圖時再補提示詞（比照 §12 的做法：程式端先寫好載入路徑與缺圖後備）。
- **對應 ROADMAP**：P10 W5 的「圖塊配色／背景」在 §20 的圖放好並載入驗證前不打勾。

---

## §21 W6 暴風要塞與海象男爵（P11，Claude Sonnet 5.6：SVG → PNG）

原稿在 `art_src/svg/`，用 `scripts/render_svg.py` 轉檔、`scripts/process_art.py` 去背縮圖。風格照「共用風格前綴」。

| 名稱 | 存放路徑 | 遊戲內尺寸 | 造型 | 檢查重點 |
|---|---|---|---|---|
| fortress_far／mid／near | `public/art/bg/` | 高 360、左右無縫 | 暴風雲與閃電／城牆與亮窗塔樓、紅旗／礁石與鐵鏈 | 兩張接起來看不出接縫；不搶前景 |
| baron_tusk | `public/art/enemies/` | 72×68 | Gemini 全身圖，照對話立繪畫（提示詞見下）；不能用半身立繪，會像半截埋在地裡 | 和對話頭像是同一隻 |
| anchor | `public/art/enemies/` | 20×20 | 冰藍色船錨、深棕描邊 | 飛行中認得出是錨 |
| pirate | `public/art/enemies/` | 18×18 | 灰藍色小企鵝海盜：現用的企鵝部件換色＋男爵的船長帽 | 比男爵小很多、像可以套的東西 |

#### 海象男爵全身圖提示詞（`baron_tusk`）

存成 `art_src/enemies/baron_tusk.png`（覆蓋舊的），只附 `art_src/portraits_1024/baron_normal.png`。

```
The attached image is a half-body portrait of a walrus pirate captain. Draw the SAME character as a complete
FULL-BODY game sprite, from the top of his hat down to his feet. Keep his face, tusks, whiskers, navy captain's
hat with gold trim and snow, red headband, red neckerchief, navy coat with gold trim and gold buttons exactly
the same: same colors, same thick dark-brown outline, same soft two-tone shading.
Body: a big, heavy, barrel-shaped walrus standing upright on his own. Big round brown belly showing between the
open coat fronts, a wide dark leather belt with a square gold buckle, coat tails reaching almost to the ground,
two thick arms with brown flipper hands coming out of the coat sleeves with gold cuffs, and two short, wide,
brown flipper feet planted flat on the ground, clearly visible below the coat.
Pose: confident boss stance facing RIGHT in a three-quarter view, chest pushed out, feet apart, arms held
slightly away from the body with the flipper hands in loose fists, ready to charge.
Proportions: stocky and powerful, the head with the hat is about 40% of the total height. The whole figure is
about as wide as it is tall. NOT chibi, no giant head on a tiny body, no flat clip-art look.
The entire character is inside the picture with empty space on all four sides: nothing is cropped, both feet
and the whole hat are visible. Both feet stand on the same horizontal line.
Do not draw the purple smoke. No weapon, no anchor, no ground, no snow on the floor, no shadow, no other
characters, no text, no watermark.
Solid flat pure magenta background (#FF00FF), no gradient. Do not use magenta or purple on the character.
Square 1:1 image, highest resolution available.
```

**檢查**：看得到兩隻腳而且踩在同一條線上、臉朝右、四邊都有洋紅空白、臉和對話頭像是同一隻。

### §21.1 最終章劇情與暗霧星靈

| 名稱 | 存放路徑 | 遊戲內尺寸 | 造型 | 檢查重點 |
|---|---|---|---|---|
| mist_spirit | `public/art/enemies/` | 72×68 | 紫色黑霧團、兩支角、黃眼、鋸齒嘴、額頭一顆極光星 | 和霧球、背景分得開 |
| fog_orb | `public/art/enemies/` | 16×16 | 小紫球、兩隻黃眼 | 小而可套 |
| tentacle | `public/art/enemies/` | 22×72 | 由下往上的紫色觸手、淡紫吸盤 | 貼底、直立 |
| spirit_normal | `public/art/portraits/` | 256×256 | 星靈臉部特寫 | 透明底 |
| w6_fortress | `public/art/story/` | 1920×1080 不透明 | `fortress4` 三層背景疊成的暴風要塞，沒有角色 | `w6_baron`、`w6_ride` 共用；企鵝由劇本的 `show` 放上舞台。`ending` 用 Gemini 圖，見 `UI_ART_PROMPTS.md` §12 |

### §21.2 最終戰第二階段：流星射擊

SVG 原稿在 `art_src/svg/enemies/`。

| 名稱 | 存放路徑 | 遊戲內尺寸 | 造型 | 檢查重點 |
|---|---|---|---|---|
| meteor | `public/art/items/` | 64×32 | 黃色流星、後方極光色尾巴，朝右 | 企鵝騎在上面看得出是坐騎 |
| crystal_closed | `public/art/enemies/` | 72×110 | 紫黑色菱形水晶，外殼合上 | 和打開狀態輪廓一致、顏色明顯較暗 |
| crystal_open | `public/art/enemies/` | 72×110 | 外殼張開，露出黃粉色發光核心 | 一眼看得出現在打得到 |
| fog_rock | `public/art/enemies/` | 32×32 | 灰紫色隕石、有坑洞 | 和圓形彈幕分得開 |

## §22 黑企鵝能力帽與開心頭像（P12）

| 檔名 | 路徑 | 遊戲內尺寸 | 做法 | 檢查重點 |
|---|---|---|---|---|
| black_hat_<能力> ×8 | `public/art/penguin/` | 同 shared_hat_<能力> | `python scripts/black_hats.py`：帽身壓深，帽頂裝飾維持原色 | 能一眼分出是哪個能力；沒有色帶接縫 |
| black_happy | `public/art/portraits/` | 256×256 | `art_src/svg/portraits/black_happy.svg`（在 black_normal 上改眼睛成「^ ^」、加腮紅）→ `render_svg.py` → 套回原圖透明度 | 輪廓、配色與其他黑企鵝頭像一致 |

`black_happy.svg` 內嵌了 `black_normal.png`；套回透明度：不透明像素取渲染結果，其餘取原圖。

## W7 暗面星（隱藏世界，Claude Sonnet 5.6：SVG → PNG）

企鵝之星背面：永夜、深紫靛藍、破碎的水晶與倒懸的山、遠方一圈日蝕般的亮邊。背景要比角色和地形暗、低對比。原稿在 `art_src/svg/`，用 `scripts/render_svg.py` 轉檔、`scripts/process_art.py` 去背縮圖。風格照「共用風格前綴」。洋紅去背的圖，顏色的 min(R,B)−G 要 ≤ 40，否則紫色會被吃掉。

| 名稱 | 存放路徑 | 遊戲內尺寸 | 造型 | 檢查重點 |
|---|---|---|---|---|
| shadow_far／mid／near | `public/art/bg/` | 高 360、左右無縫（圖 1440×720） | 日蝕亮邊、星點、遠山剪影／倒懸浮山、碎水晶、水晶山丘／最暗的碎水晶前景 | 兩張接起來看不出接縫；比角色和地形暗 |
| dark_badge（暗星徽章） | `public/art/items/` | 24×24（圖 96×96） | 深紫五角星警徽、銀紫亮邊與角上圓珠、中央一點金光 | 在深色背景上縮小後仍看得出星形與金點 |
| shadow_normal（暗影藍企鵝） | `public/art/portraits/` | 256×256 | `portraits_1024/blue_normal.png` 換成深紫色階、眼睛發光淡青 | 構圖和 blue_normal 相同；不裁邊（`process_art.py` 的 `"canvas"`） |
| w7_aurora | `public/art/story/` | 1920×1080 不透明 | `shadow3` 三層背景疊成的暗面星極光，沒有角色 | `w7_clear` 用 |
| shadow.png（圖塊集） | `public/art/tilesets/` | 144×16 | `python scripts/gen_shadow_tileset.py`：snow.png 改色，頂面 #b9a6f0／#7f6cc4、岩石 #433a6b／#2a2348、水晶 #c8f4ff／#5aa6c8 | 圖塊順序與 snow.png 相同 |

## 每關不同的背景與標題畫面（Claude Sonnet 5.6：SVG）

同一個世界的 4 關共用主題、各用一組圖：x-1 用 `<主題>`（原有的圖），x-2、x-3、BOSS 用 `<主題>2`／`3`／`4`（對照在 `art/levelArt.ts` 的 `bgSet`）。每組 far（不透明）／mid／near（洋紅去背），原稿 `art_src/svg/bg/` 1440×720、左右無縫 → `public/art/bg/`。mid／near 的顏色 min(R,B)−G 要 ≤ 40，且不可半透明。檢查重點：兩張接起來沒有接縫、和同世界其他關一眼分得出來、對比低於角色與地形。

| 主題 | 2（x-2） | 3（x-3） | 4（BOSS） |
|---|---|---|---|
| snow | 夕陽下的小屋村落、結冰池塘 | 星夜的冰晶山、冰屋 | 暴風雪的大山與熊形洞口 |
| desert | 早晨綠洲、西部小鎮 | 黃昏峽谷吊橋、熱氣球 | 星夜的蛇形岩拱 |
| forest | 清晨的發光蘑菇與樹屋 | 藍紫色的巨大古樹與燈籠藤 | 立石圈與漩渦極光 |
| reef | 陽光淺海與小沉船 | 水中冰晶宮殿 | 深海溝與發光水母 |
| tower | 清晨雲海與浮空鐘樓 | 夕陽工坊、大鐘擺與沙漏 | 星夜的巨大咕咕鐘 |
| fortress | 暴風海港與燈塔 | 雨中的暗紅屋頂與砲台 | 颱風眼與海象獠牙王座 |
| shadow | 紫色星雲與環狀行星 | 青藍極光水晶谷 | 碎裂的鏡月 |

介面畫面（首頁、選存檔、選角、設定、載入、世界地圖與暗面星、面板、按鈕、地圖圓點、過關裝飾）：提示詞在 `UI_ART_PROMPTS.md`，原稿 `art_src/ui/` → `python scripts/ui_art.py` → `public/art/ui/*.webp`。首頁的按鈕位置（`index.css` 的 `.title-nav`）對齊首頁圖下方留的空地。
