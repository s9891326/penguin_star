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
