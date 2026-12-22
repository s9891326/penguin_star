# 介面圖提示詞（給 Gemini）

## 用法

1. **每次生成都附上風格參考圖**：`art_src/ui/title_gemini.webp`（目前的首頁原圖）。少了它，各畫面的畫風會跑掉。
2. 整段提示詞複製貼上（每段都是完整的，不用另外加東西）。
3. 下載**最大解析度的原檔**，不要截圖。
4. 依標題寫的檔名存到 `art_src/ui/`，然後跟 Claude 說「圖放好了」。可以分批，缺的畫面維持現狀。

建議順序：先做 1、4（最常看到），滿意再做其他。

## 收圖時檢查

- 背景圖（0–6）：除了首頁的標準字，圖上**不能有任何文字、按鈕、框**。有的話請 Gemini「remove all text and UI」。
- 背景圖：中間夠乾淨，面板放上去看得清楚。
- 素材表（7–10）：底是純洋紅、元件之間有空隙、邊緣沒有光暈。

## 0. 首頁乾淨版（選做，建議）

存成 `art_src/ui/title_clean.png`。現在的首頁是我把按鈕和游標抹掉的，而且只有 1344×756。上傳原本那張首頁圖，請 Gemini 直接改，畫質會比較好。

```
Edit the attached image. Remove the four buttons at the bottom and the mouse cursor and arrow, and paint
the snowy ground naturally where they were. Keep everything else exactly the same: the logo and its text,
the penguin, the lasso, the sky, the mountains, the composition and the colors. Do not add anything.
Output 16:9 at the highest resolution available.
```

## 1. 選擇存檔

存成 `art_src/ui/slots.png`。中間會放三張存檔卡，上方放「選擇存檔」標題，下方放返回鍵。

```
Use the attached image as the STYLE REFERENCE: same polished mobile-game key art, soft painterly
shading, crisp friendly shapes, starry night sky with teal aurora, snowy mountains, floating rock islands,
warm golden rim light, palette of deep navy, sky blue, snow white, gold and orange.
Scene: inside a cozy wooden sheriff's cabin at night. A big window shows the aurora and snowy mountains,
a lantern and a crackling fireplace give warm light at the far left and far right edges. Details stay near
the edges. The whole central area (from 5% to 95% of the width, 20% to 95% of the height) is calm,
darker and low-contrast so that three cards can be placed on top and stay readable. No characters.
Wide 16:9 landscape, highest resolution available. This is a BACKGROUND for a game menu:
absolutely no text, no letters, no numbers, no buttons, no panels, no UI, no cursor, no logo, no watermark.
```

## 2. 選擇警長

存成 `art_src/ui/character.png`。中間放角色卡（藍企鵝、黑企鵝）。圖上不要畫角色。

```
Use the attached image as the STYLE REFERENCE: same polished mobile-game key art, soft painterly
shading, crisp friendly shapes, starry night sky with teal aurora, snowy mountains, floating rock islands,
warm golden rim light, palette of deep navy, sky blue, snow white, gold and orange.
Scene: the sheriff's hall of honor. A wooden stage with two empty round spotlights side by side on the floor,
deep blue curtains, hanging golden star badges and warm lamps along the sides. No characters, no animals.
The central area (25% to 75% of the width, 15% to 85% of the height) is calm and low-contrast.
Wide 16:9 landscape, highest resolution available. This is a BACKGROUND for a game menu:
absolutely no text, no letters, no numbers, no buttons, no panels, no UI, no cursor, no logo, no watermark.
```

## 3. 設定

存成 `art_src/ui/settings.png`。中間放設定面板（音量、按鍵）。

```
Use the attached image as the STYLE REFERENCE: same polished mobile-game key art, soft painterly
shading, crisp friendly shapes, starry night sky with teal aurora, snowy mountains, floating rock islands,
warm golden rim light, palette of deep navy, sky blue, snow white, gold and orange.
Scene: a snowy inventor's workshop at night with brass gears, tools on wooden shelves, a small furnace and a
round window showing stars. All objects stay in the left and right quarters. The central half of the picture
is a plain, dim, low-contrast wall so a large settings panel stays readable. No characters.
Wide 16:9 landscape, highest resolution available. This is a BACKGROUND for a game menu:
absolutely no text, no letters, no numbers, no buttons, no panels, no UI, no cursor, no logo, no watermark.
```

## 4. 世界地圖（選擇關卡）

存成 `art_src/ui/map.png`。關卡圓點、虛線路徑、世界名稱都由程式畫在上面，圖上只要六個地區。位置是 3 欄 × 2 列，走法是上排由左到右、下排由右到左。

```
Use the attached image as the STYLE REFERENCE: same polished mobile-game key art, soft painterly
shading, crisp friendly shapes, starry night sky with teal aurora, snowy mountains, floating rock islands,
warm golden rim light, palette of deep navy, sky blue, snow white, gold and orange.
Scene: a top-down illustrated adventure world map with SIX clearly different regions in a strict grid of
3 columns by 2 rows, blending softly into each other.
Top row, left to right: (1) a snowy pine village with small cabins, (2) a desert canyon with cacti and red rocks,
(3) a glowing aurora forest with giant trees and mushrooms.
Bottom row, RIGHT to LEFT: (4) on the right, an ice palace over a coral reef in turquoise water,
(5) in the middle, a clock tower above the clouds, (6) on the left, a dark stormy sea fortress.
Decorations are small and sit mostly near the edges of each region; the middle of each region is open, smooth
ground, because round level markers will be placed there. No roads, no paths, no circles, no markers, no flags.
The top 10% and the bottom 17% of the picture are plain and quiet (sea or clouds). No characters.
Wide 16:9 landscape, highest resolution available. This is a BACKGROUND for a game menu:
absolutely no text, no letters, no numbers, no buttons, no panels, no UI, no cursor, no logo, no watermark.
```

## 5. 世界地圖・暗面星（隱藏世界）

存成 `art_src/ui/map_dark.png`。只有一個地區，四個關卡點在中間排成鋸齒。

```
Use the attached image as the STYLE REFERENCE: same polished mobile-game key art, soft painterly
shading, crisp friendly shapes, starry night sky with teal aurora, snowy mountains, floating rock islands,
warm golden rim light, palette of deep navy, sky blue, snow white, gold and orange.
Scene: a top-down illustrated map of the mysterious far side of a star-shaped planet: one large floating
dark-violet crystal land in the middle of deep space, with purple nebula, broken mirror-like moon shards and
glowing cyan crystals around its rim. The middle of the land is smooth and open for level markers.
No roads, no circles, no markers, no characters. The top 10% and bottom 17% are plain dark space.
Wide 16:9 landscape, highest resolution available. This is a BACKGROUND for a game menu:
absolutely no text, no letters, no numbers, no buttons, no panels, no UI, no cursor, no logo, no watermark.
```

## 6. 載入畫面

存成 `art_src/ui/loading.png`。中央放走路的企鵝和進度條。

```
Use the attached image as the STYLE REFERENCE: same polished mobile-game key art, soft painterly
shading, crisp friendly shapes, starry night sky with teal aurora, snowy mountains, floating rock islands,
warm golden rim light, palette of deep navy, sky blue, snow white, gold and orange.
Scene: a quiet snowy night trail seen from the side, a few pine trees at the far left and right, a long aurora
across the sky, small footprints in the snow. The center of the picture is very calm and dark enough for white
text and a progress bar. No characters.
Wide 16:9 landscape, highest resolution available. This is a BACKGROUND for a game menu:
absolutely no text, no letters, no numbers, no buttons, no panels, no UI, no cursor, no logo, no watermark.
```

## 7. 面板框（設定、暫停、存檔卡、成就共用）

存成 `art_src/ui/panels.png`。程式會把框拉伸成各種大小，所以框線要均勻、中間要是純色。

```
Use the attached image as the STYLE REFERENCE: same polished mobile-game key art, soft painterly
shading, crisp friendly shapes, starry night sky with teal aurora, snowy mountains, floating rock islands,
warm golden rim light, palette of deep navy, sky blue, snow white, gold and orange.
A sprite sheet of game UI panel frames, 3 items in one row:
(1) a large rounded rectangle window: deep navy solid flat center, thick gold border with a thin blue inner line,
small identical decorations only at the four corners, the four straight edges completely uniform;
(2) a smaller card of the same design with a warm cream solid center;
(3) the same card, dimmed and grey-blue, for an empty slot.
Flat front view, evenly lit. Background is solid pure magenta #FF00FF everywhere, with no gradient.
No glow, no drop shadow and no soft edges spilling onto the magenta. Wide empty magenta space between
items, none touching or overlapping. Absolutely no text, no letters, no numbers.
```

## 8. 按鈕

存成 `art_src/ui/buttons.png`。樣式照首頁那排斜按鈕。文字由程式寫上去。

```
Use the attached image as the STYLE REFERENCE: same polished mobile-game key art, soft painterly
shading, crisp friendly shapes, starry night sky with teal aurora, snowy mountains, floating rock islands,
warm golden rim light, palette of deep navy, sky blue, snow white, gold and orange.
A sprite sheet of blank game buttons, 4 items stacked in one column, all the exact same size and shape:
slanted parallelogram like the menu buttons in the reference image, about 4 times wider than tall.
(1) dark navy with a silver-blue border, (2) bright orange with a pale gold border (selected),
(3) flat grey (disabled), (4) deep red with a pale border (delete).
Flat front view, evenly lit. Background is solid pure magenta #FF00FF everywhere, with no gradient.
No glow, no drop shadow and no soft edges spilling onto the magenta. Wide empty magenta space between
items, none touching or overlapping. Absolutely no text, no letters, no numbers.
```

## 9. 關卡標記

存成 `art_src/ui/nodes.png`。地圖上的圓點、BOSS 框、碎片星星。編號由程式寫上去。

```
Use the attached image as the STYLE REFERENCE: same polished mobile-game key art, soft painterly
shading, crisp friendly shapes, starry night sky with teal aurora, snowy mountains, floating rock islands,
warm golden rim light, palette of deep navy, sky blue, snow white, gold and orange.
A sprite sheet of level-map markers, 7 items in one row, front view, blank centers:
(1) round white-and-gold medallion (open level), (2) round shining gold medallion (cleared),
(3) round dull grey medallion with no symbol (locked), (4) square-ish red boss emblem with small horns,
(5) a filled golden star, (6) an empty dark star outline, (7) a glowing round selection ring with an empty
magenta middle, drawn as a solid ring without blur.
Flat front view, evenly lit. Background is solid pure magenta #FF00FF everywhere, with no gradient.
No glow, no drop shadow and no soft edges spilling onto the magenta. Wide empty magenta space between
items, none touching or overlapping. Absolutely no text, no letters, no numbers.
```

## 10. 過關裝飾

存成 `art_src/ui/result.png`。結算面板上方的緞帶與星星。

```
Use the attached image as the STYLE REFERENCE: same polished mobile-game key art, soft painterly
shading, crisp friendly shapes, starry night sky with teal aurora, snowy mountains, floating rock islands,
warm golden rim light, palette of deep navy, sky blue, snow white, gold and orange.
A sprite sheet, 2 items side by side: (1) a wide red-and-gold victory ribbon banner with a blank center,
(2) a cluster of three big golden stars, the middle one larger.
Flat front view, evenly lit. Background is solid pure magenta #FF00FF everywhere, with no gradient.
No glow, no drop shadow and no soft edges spilling onto the magenta. Wide empty magenta space between
items, none touching or overlapping. Absolutely no text, no letters, no numbers.
```

## 11. 片尾名單背景

存成 `art_src/ui/credits.png`。破關後片尾名單會在畫面**中間**由下往上捲，所以角色放左右兩側、中間留空。

**這張要附三張圖**：`art_src/ui/title_gemini.webp`（畫風）、`art_src/penguin/ref_blue_full.png`（藍企鵝）、`art_src/portraits_1024/black_normal.png`（黑企鵝）。

```
Image 1 is the STYLE REFERENCE: same polished mobile-game key art, soft painterly shading, crisp friendly
shapes, warm golden rim light, palette of deep navy, sky blue, snow white, gold and orange.
Image 2 is the BLUE PENGUIN and image 3 is the BLACK PENGUIN. Draw exactly these two characters: same
faces, same body proportions, same hats, same badges, same red scarf on the black penguin. Do NOT make them
chibi: no oversized head, no tiny body, no flat vector or clip-art look. Ignore the magenta backgrounds.
Scene: the night after the adventure is won. The two penguin sheriffs, reunited, sit side by side on a snowy
hilltop in the LOWER LEFT, seen from a three-quarter view, smiling and looking up at the sky; the blue one
raises a wing toward the aurora. In the LOWER RIGHT, far below in the valley, a small snowy town glows with
warm windows and festival lights. A huge brilliant green, teal and violet aurora fills the upper sky with
many stars and one golden shooting star at the upper left.
Composition: characters stay inside the left 28% of the width, the town inside the right 28%. The whole
central column (from 30% to 70% of the width, from top to bottom) is calm, dark navy and low-contrast, because
light-colored credits text scrolls over it. Keep the top right corner empty.
Wide 16:9 landscape, highest resolution available. Absolutely no text, no letters, no numbers, no buttons,
no panels, no UI, no logo, no watermark.
```

**檢查**：兩隻企鵝和頭像是同一種畫風、不是大頭 Q 版；黑企鵝有紅領巾和銀徽章；中間那一條夠暗、沒有東西。

## 12. 結局過場背景

存成 `art_src/ui/ending.png`。打倒最終 BOSS 後的對話背景，直接複製成 `public/art/story/ending.png`。兩隻企鵝由程式站在左右兩側，**圖上不要畫角色**，下方 40% 會被對話框蓋住。

附上 `art_src/story_1344/prologue_festival.png`（同一個小鎮）。

```
Use the attached image as the reference for the SAME snowy village, same art style, same line work and
same soft painterly shading. Draw that village at the moment the light returns after the adventure is won.
Scene: the village square at dawn seen from the front, with a round stone fountain in the center, frozen but
sparkling, cozy snow-roofed wooden houses on both sides with warm windows, colorful bunting and string
lights. The sky is turning from deep navy to soft pink and gold at the horizon, with a huge bright green and
violet aurora and countless glittering star fragments gently falling like confetti.
Keep all important details in the upper 60% of the image. The lower 40% is plain calm snow, because a dialog
box covers it. Leave open snowy space at the left and right of the fountain for two characters to stand.
No characters, no animals, no snowmen, no text, no letters, no UI, no watermark.
Wide 16:9 landscape, highest resolution available.
```
