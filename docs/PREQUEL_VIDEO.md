# 前傳影片《搭檔》：大綱與定格圖提示詞（給 Gemini）

約 64 秒、8 個鏡頭，新遊戲時在序章前播放。每個鏡頭先做一張定格圖，再拿去生成影片或加運鏡。

| # | 畫面 | 旁白／對白 |
|---|---|---|
| 1 | 企鵝之星漂浮在宇宙中，星核發光 | 旁白：「宇宙裡，有一顆靠極光取暖的小星球。」 |
| 2 | 黑企鵝獨自看極光，藍企鵝滑下山坡栽進雪堆 | 藍：「這裡的極光最漂亮！你也這麼覺得吧？」黑：「……嗯。」 |
| 3 | 藍企鵝被自己的套索捆住，黑企鵝幫忙解開 | 旁白：「一個話很多，一個話很少。」 |
| 4 | 暴風雪夜，黑企鵝在冰崖救小海豹；黑色碎屑從天上掉落 | 黑：「別管我，先救牠！」 |
| 5 | 藍企鵝第一次套中，把他們拉上來 | 藍：「別管你？我偏偏辦不到！」 |
| 6 | 藍企鵝把紅領巾圍到黑企鵝脖子上 | 藍：「以後我們就是搭檔了！」（黑企鵝沒回答） |
| 7 | 噴水池前，黑企鵝把金徽章推給藍企鵝 | 旁白：「從那天起，企鵝鎮有了兩位警長。」 |
| 8 | 兩隻企鵝看極光；冰海上，男爵撿到黑色碎屑 | 旁白：「他們以為，極光會一直亮著。」 |

**狀態（2026-12-23）**：第 0–8 張已由 agy（Gemini）生成，放在 `art_src/prequel/`；遊戲內以定格圖加鏡頭推移播放（`src/story/scripts/prequel.json`），沒有另外生成影片檔。
換圖後跑 `python scripts/prequel_art.py` 重新轉檔（少年版頭像也是從定格圖裁的）。

## 用法

1. **先做第 0 張**（少年版設定圖），滿意了再做 1–8。鏡頭 2–6 沒有它，長相會每張不同。
2. 每段提示詞上方寫了要附哪些圖，**順序要一樣**（提示詞裡的 Image 1、Image 2 就是附圖順序）。
3. 整段複製貼上，下載**最大解析度的原檔**，不要截圖。
4. 依檔名存到 `art_src/prequel/`，然後跟 Claude 說「圖放好了」。可以分批。

**每張都要檢查**：不是大頭 Q 版、線條和 `credits.png` 同一種畫風、圖上沒有文字、下方 15% 沒有臉（要放字幕）。

## 0. 少年版角色設定圖（先做這張）

存成 `art_src/prequel/p0_young.png`。鏡頭 2–6 都靠這張維持長相，**滿意了再往下做**。

**附圖**：(1) `art_src/ui/credits.png`

```
The attached image shows two adult penguin sheriffs, one blue and one black, in the exact art style I want.
Draw a CHARACTER SHEET of the same two penguins a few years younger.
Keep the same faces, same eyes, same beaks, same feet, same outlines and shading. The blue one keeps his pink
cheeks. They are slightly shorter and slimmer than the adults, but the head-to-body ratio stays the SAME as in
the attached image. Do NOT make them chibi: no oversized head, no tiny body, no flat vector or clip-art look.
Remove both cowboy hats and both star badges, and paint smooth round feathered heads where the hats were.
The young BLUE penguin wears the red scarf around his neck. The young BLACK penguin wears nothing, no scarf.
Layout: two rows on a plain light grey background. Top row: the blue penguin, full body, front view, side view
and back view. Bottom row: the black penguin, full body, front view, side view and back view.
Everything evenly lit, nothing overlapping, no scenery.
Wide 16:9 landscape, highest resolution available. No text, no letters, no labels, no watermark.
```

**檢查**：頭沒有變大；藍企鵝有紅領巾、黑企鵝沒有；兩隻都沒有帽子和徽章。

## 1. 小星球

存成 `art_src/prequel/p1_star.png`。只參考畫風，不畫角色。

**附圖**：(1) `art_src/ui/credits.png`

```
Image 1 is the STYLE REFERENCE: same polished storybook game art, clean dark-brown outlines, soft painterly
shading, warm golden light against deep navy, sky blue, snow white, gold and green-violet aurora.
Do not copy its characters or its scenery.
Scene: outer space. One small round snowy planet floats in the center, seen whole. It has tiny pine forests,
snowy mountains, a frozen sea and one little village with warm lit windows. In the heart of the planet a
round golden star core glows through cracks in the ice, and ribbons of green and violet aurora flow out of it
and wrap around the planet like a warm blanket. Deep navy space with many small stars all around.
Mood: peaceful, precious, a little lonely. No characters, no animals, no ships.
Composition: wide cinematic shot. Keep faces and important action out of the bottom 15% of the picture, because
subtitles go there. One single picture, not a comic page, no split panels.
Wide 16:9 landscape, highest resolution available. Absolutely no text, no letters, no numbers, no speech
bubbles, no UI, no logo, no watermark.
```

**檢查**：星球完整入鏡、四周有留白（之後要慢慢推近）；看得到發光的星核。

## 2. 相遇

存成 `art_src/prequel/p2_meet.png`。這個山坡就是片尾那個山坡，所以要和圖 1 同一個地方。

**附圖**：(1) `art_src/ui/credits.png`、(2) `art_src/prequel/p0_young.png`

```
Image 1 is the STYLE REFERENCE: same polished storybook game art, clean dark-brown outlines, soft painterly
shading, warm golden light against deep navy, sky blue, snow white, gold and green-violet aurora.
Use the same snowy hilltop, valley and little town as image 1, but NOT its two adult penguins.
Image 2 is the CHARACTER SHEET. Draw exactly these two young penguins: same faces, same body proportions, same
colors. The young BLUE penguin wears a red scarf. The young BLACK penguin wears nothing at all, no scarf.
Neither of them has a hat or a badge. Do NOT make them chibi: no oversized head, no tiny body, no flat vector or clip-art look.
Scene: a clear night on the hilltop above the town. On the left, the young BLACK penguin sits alone in the snow,
turned toward the aurora, and looks sideways in calm surprise. Right next to him, the young BLUE penguin has just
slid down the slope and crashed into a snowdrift: he is buried up to his belly, snow flying around him, his red
scarf fluttering, grinning happily. A long belly-slide track in the snow leads down the slope to him.
A big bright green and violet aurora fills the sky.
Mood: funny, warm, the very first meeting of two best friends.
Composition: wide cinematic shot. Keep faces and important action out of the bottom 15% of the picture, because
subtitles go there. One single picture, not a comic page, no split panels.
Wide 16:9 landscape, highest resolution available. Absolutely no text, no letters, no numbers, no speech
bubbles, no UI, no logo, no watermark.
```

**檢查**：黑企鵝是安靜、有點驚訝的表情；雪地看得到滑下來的痕跡。

## 3. 一動一靜

存成 `art_src/prequel/p3_lasso.png`。

**附圖**：(1) `art_src/ui/credits.png`、(2) `art_src/prequel/p0_young.png`

```
Image 1 is the STYLE REFERENCE: same polished storybook game art, clean dark-brown outlines, soft painterly
shading, warm golden light against deep navy, sky blue, snow white, gold and green-violet aurora.
Use the same art style and the same little town as image 1, but NOT its two adult penguins.
Image 2 is the CHARACTER SHEET. Draw exactly these two young penguins: same faces, same body proportions, same
colors. The young BLUE penguin wears a red scarf. The young BLACK penguin wears nothing at all, no scarf.
Neither of them has a hat or a badge. Do NOT make them chibi: no oversized head, no tiny body, no flat vector or clip-art look.
Scene: a sunny winter morning at the edge of the snowy town, beside a wooden fence. The young BLUE penguin has been
practicing with a lasso and has tied himself up: loops of tan rope are wrapped around his body and wings, he
sits in the snow and laughs with embarrassment. The young BLACK penguin stands beside him and quietly unties the
knot with his wings, serious and patient, with the tiniest hint of a smile. A wooden practice post with no rope on
it stands behind them, with many missed-throw marks in the snow around it.
Mood: light, funny, everyday friendship.
Composition: wide cinematic shot. Keep faces and important action out of the bottom 15% of the picture, because
subtitles go there. One single picture, not a comic page, no split panels.
Wide 16:9 landscape, highest resolution available. Absolutely no text, no letters, no numbers, no speech
bubbles, no UI, no logo, no watermark.
```

**檢查**：繩子捆在藍企鵝身上（不是黑企鵝）；黑企鵝在幫忙解。

## 4. 暴風雪夜

存成 `art_src/prequel/p4_storm.png`。

**附圖**：(1) `art_src/ui/credits.png`、(2) `art_src/prequel/p0_young.png`、(3) `art_src/enemies/seal.png`

```
Image 1 is the STYLE REFERENCE: same polished storybook game art, clean dark-brown outlines, soft painterly
shading, warm golden light against deep navy, sky blue, snow white, gold and green-violet aurora.
Image 2 is the CHARACTER SHEET. Draw exactly these two young penguins: same faces, same body proportions, same
colors. The young BLUE penguin wears a red scarf. The young BLACK penguin wears nothing at all, no scarf.
Neither of them has a hat or a badge. Do NOT make them chibi: no oversized head, no tiny body, no flat vector or clip-art look.
Image 3 is the SEAL. Draw it as a small frightened baby seal in the same style, without angry eyebrows.
Scene: a violent blizzard at night on a high ice cliff above a dark frozen sea. The ice ledge has just cracked. The
young BLACK penguin clings to the broken edge with one wing and pushes the baby seal up toward safety with the
other; he looks up with a brave, serious face. Farther back on the solid ice, the young BLUE penguin runs toward
them, his red scarf blowing in the wind, shocked.
In the sky the aurora is dim and broken, almost going out, and one small black crystal splinter with a thin
trail of dark purple smoke falls from it, far away over the sea.
Mood: dangerous and heroic but suitable for children, no blood, no injuries.
Composition: wide cinematic shot. Keep faces and important action out of the bottom 15% of the picture, because
subtitles go there. One single picture, not a comic page, no split panels.
Wide 16:9 landscape, highest resolution available. Absolutely no text, no letters, no numbers, no speech
bubbles, no UI, no logo, no watermark.
```

**檢查**：天上有那片黑色碎屑（男爵的伏筆）；小海豹不要生氣的眉毛；黑企鵝沒有領巾。

## 5. 偏偏辦不到

存成 `art_src/prequel/p5_rescue.png`。圖 3 用剛做好的鏡頭 4，讓冰崖和小海豹一致。

**附圖**：(1) `art_src/ui/credits.png`、(2) `art_src/prequel/p0_young.png`、(3) `art_src/prequel/p4_storm.png`

```
Image 1 is the STYLE REFERENCE: same polished storybook game art, clean dark-brown outlines, soft painterly
shading, warm golden light against deep navy, sky blue, snow white, gold and green-violet aurora.
Image 2 is the CHARACTER SHEET. Draw exactly these two young penguins: same faces, same body proportions, same
colors. The young BLUE penguin wears a red scarf. The young BLACK penguin wears nothing at all, no scarf.
Neither of them has a hat or a badge. Do NOT make them chibi: no oversized head, no tiny body, no flat vector or clip-art look.
Image 3 is the PREVIOUS SHOT. Keep the same ice cliff, the same blizzard and the same baby seal.
Scene: the next moment. The young BLUE penguin stands on the solid ice at the top right, leaning back with his feet
dug into the snow, pulling a tight tan lasso rope with both wings, determined, teeth not visible, red scarf
streaming in the wind. The rope runs diagonally across the picture. Its loop is firmly around the waist of the young
BLACK penguin, who hangs below the broken ledge at the lower left, hugging the baby seal, and looks up
at his friend with wide, amazed eyes. Broken ice falls away below them.
A warm golden light breaks through the storm behind the blue penguin.
Mood: the most exciting moment of the story, hopeful. Suitable for children, no blood, no injuries.
Composition: wide cinematic shot. Keep faces and important action out of the bottom 15% of the picture, because
subtitles go there. One single picture, not a comic page, no split panels.
Wide 16:9 landscape, highest resolution available. Absolutely no text, no letters, no numbers, no speech
bubbles, no UI, no logo, no watermark.
```

**檢查**：繩圈套在黑企鵝**腰上**，不能在脖子上；繩子從藍企鵝手中連續接到黑企鵝身上，沒有斷。

## 6. 紅領巾

存成 `art_src/prequel/p6_scarf.png`。

**附圖**：(1) `art_src/ui/credits.png`、(2) `art_src/prequel/p0_young.png`

```
Image 1 is the STYLE REFERENCE: same polished storybook game art, clean dark-brown outlines, soft painterly
shading, warm golden light against deep navy, sky blue, snow white, gold and green-violet aurora.
Image 2 is the CHARACTER SHEET. Draw exactly these two young penguins: same faces, same body proportions, same
colors. Neither of them has a hat or a badge.
In this picture the red scarf has moved: ONLY the young BLACK penguin wears it. The BLUE penguin has no scarf. Do NOT make them chibi: no oversized head, no tiny body, no flat vector or clip-art look.
There is only one red scarf in the whole picture.
Scene: the storm is over, quiet early dawn on the snowy cliff top, soft pink and gold light on the horizon, a few
last snowflakes. Medium close shot of the two friends standing face to face, seen from the side. The BLUE
penguin has just wrapped his own red scarf around the BLACK penguin's neck and still holds one end of it, smiling
warmly. The BLACK penguin looks down at the scarf and gently holds it tight with one wing, deeply touched but
too shy to say anything. In the background the baby seal sleeps safely in the snow.
Mood: tender and quiet, the emotional heart of the story.
Composition: wide cinematic shot. Keep faces and important action out of the bottom 15% of the picture, because
subtitles go there. One single picture, not a comic page, no split panels.
Wide 16:9 landscape, highest resolution available. Absolutely no text, no letters, no numbers, no speech
bubbles, no UI, no logo, no watermark.
```

**檢查**：整張圖**只有一條**紅領巾，在黑企鵝脖子上。

## 7. 警徽

存成 `art_src/prequel/p7_badge.png`。這張開始是成年版，不用附少年設定圖。

**附圖**：(1) `art_src/ui/credits.png`、(2) `art_src/ui/ending.png`

```
Image 1 is the STYLE REFERENCE: same polished storybook game art, clean dark-brown outlines, soft painterly
shading, warm golden light against deep navy, sky blue, snow white, gold and green-violet aurora.
It also shows the two CHARACTERS as adults. Draw exactly these two penguins: same faces, same body proportions,
the blue one with the brown cowboy hat, the black one with the dark grey cowboy hat and the red scarf.
Do NOT make them chibi: no oversized head, no tiny body, no flat vector or clip-art look.
Image 2 is the PLACE: the same village square with the round stone fountain and the same houses.
Scene: a bright, sunny winter day, festive bunting between the houses. In front of the fountain the two penguins stand
beside a small wooden table with an open box lined with blue velvet. The BLACK penguin gently pushes a shiny GOLD
five-pointed star badge toward the BLUE penguin with one wing, and holds a SILVER star badge in his
other wing. The BLUE penguin points at himself, surprised and overjoyed. Neither of them wears a badge on the chest yet.
There are exactly two badges in the picture, one gold and one silver.
Mood: proud, bright, celebratory.
Composition: wide cinematic shot. Keep faces and important action out of the bottom 15% of the picture, because
subtitles go there. One single picture, not a comic page, no split panels.
Wide 16:9 landscape, highest resolution available. Absolutely no text, no letters, no numbers, no speech
bubbles, no UI, no logo, no watermark.
```

**檢查**：金徽章推向藍企鵝、銀徽章在黑企鵝手上；兩隻胸前都還沒有徽章。

## 8. 伏筆

存成 `art_src/prequel/p8_baron.png`。兩件事放在同一張：遠處山坡上的兩隻企鵝、近處撿到碎屑的男爵。影片可以從遠處拉到近處。

**附圖**：(1) `art_src/ui/credits.png`、(2) `art_src/portraits_1024/baron_normal.png`

```
Image 1 is the STYLE REFERENCE: same polished storybook game art, clean dark-brown outlines, soft painterly
shading, warm golden light against deep navy, sky blue, snow white, gold and green-violet aurora.
Image 2 is the WALRUS BARON. Draw exactly this character: same face, same tusks, same navy tricorn hat and navy coat
with gold trim, same red neckerchief. Ignore the magenta background, and do NOT draw the purple smoke on his shoulder.
Scene: night on a lonely frozen sea. In the RIGHT foreground, large, the walrus baron kneels on the ice
and holds up a small black crystal splinter in his flipper, looking at it with innocent curiosity, not evil. Inside
the splinter one glowing pale-yellow eye has just opened, and thin dark purple smoke begins to curl
around his flipper and lights his face from below.
Far away in the LEFT background, very small, on a snowy hilltop above a warm little town, two tiny penguins
with cowboy hats sit side by side under a huge beautiful green and violet aurora. They notice nothing.
Behind the baron, his old wooden pirate ship with a walrus figurehead is frozen in the ice.
Mood: beautiful and peaceful on the left, quietly ominous on the right. Mysterious but not scary for children.
Composition: wide cinematic shot. Keep faces and important action out of the bottom 15% of the picture, because
subtitles go there. One single picture, not a comic page, no split panels.
Wide 16:9 landscape, highest resolution available. Absolutely no text, no letters, no numbers, no speech
bubbles, no UI, no logo, no watermark.
```

**檢查**：男爵是**好奇**，不是奸笑（他還沒被操控）；碎屑裡只有一隻眼睛；左邊遠處看得到兩隻小小的企鵝。

# 序章定格圖

序章原本是背景圖加遊戲裡的企鵝，和前傳的繪本風接不起來，所以比照前傳改成把企鵝畫進圖裡。
海象男爵說話的那一幕沿用原本的 `prologue_capture`（圖上只有船）。存在 `art_src/prologue/`，換圖後一樣跑 `python scripts/prequel_art.py`。

## 9. 極光祭

存成 `art_src/prologue/s1_festival.png`。

**附圖**：(1) `art_src/ui/credits.png`、(2) `art_src/story_1344/prologue_festival.png`

```
Image 1 is the STYLE REFERENCE: same polished storybook game art, clean dark-brown outlines, soft painterly
shading, warm golden light against deep navy, sky blue, snow white, gold and green-violet aurora.
It also shows the two CHARACTERS. Draw exactly these penguins: same faces, same body proportions. The BLUE one has
the brown cowboy hat and a GOLD star badge on his chest, and NO scarf. The BLACK one has the dark grey cowboy hat, the red
scarf and a SILVER star badge. Do NOT make them chibi: no oversized head, no tiny body, no flat vector or clip-art look.
Image 2 is the PLACE: the same village square at night, same houses, stalls, snowmen and lights.
Scene: the aurora festival. The two penguins stand side by side in the middle of the square, seen from the knees up,
large, bodies turned slightly toward each other. The BLUE penguin on the LEFT is overjoyed, beak open in a big smile, one wing
pointing up at the sky. The BLACK penguin on the RIGHT is calm and quiet, looking up with a tiny smile.
Above them a huge bright green and violet aurora fills the sky.
Mood: warm, festive, happy.
Composition: wide cinematic shot. Keep faces and important action out of the bottom THIRD of the picture (only
snow or ground there), because a dialogue box covers it. One single picture, not a comic page, no split panels.
Wide 16:9 landscape, highest resolution available. Absolutely no text, no letters, no numbers, no speech
bubbles, no UI, no logo, no watermark.
```

**檢查**：藍企鵝在左、黑企鵝在右；領巾只有黑企鵝有；極光很亮。

## 10. 極光熄滅

存成 `art_src/prologue/s2_fog.png`。

**附圖**：(1) `art_src/ui/credits.png`、(2) `art_src/story_1344/prologue_fog.png`

```
Image 1 is the STYLE REFERENCE: same polished storybook game art, clean dark-brown outlines, soft painterly
shading, warm golden light against deep navy, sky blue, snow white, gold and green-violet aurora.
It also shows the two CHARACTERS. Draw exactly these penguins: same faces, same body proportions. The BLUE one has
the brown cowboy hat and a GOLD star badge on his chest, and NO scarf. The BLACK one has the dark grey cowboy hat, the red
scarf and a SILVER star badge. Do NOT make them chibi: no oversized head, no tiny body, no flat vector or clip-art look.
Image 2 is the PLACE: the same village square with the pirate ship in the sky.
Scene: the aurora is dying. Only a few broken, fading green wisps are left, and heavy black-purple fog pours down from the
top of the sky. High above the houses the dark wooden pirate ship with torn sails and a walrus figurehead comes out of the fog.
The two penguins stand in the middle of the square, seen from the knees up, looking up at the ship. The BLUE penguin on the
LEFT is shocked, eyes wide, beak open. The BLACK penguin on the RIGHT is serious and alert, one wing held out in front of
the blue one to protect him. The lights on the houses are dim.
Mood: sudden, ominous, but not scary for children.
Composition: wide cinematic shot. Keep faces and important action out of the bottom THIRD of the picture (only
snow or ground there), because a dialogue box covers it. One single picture, not a comic page, no split panels.
Wide 16:9 landscape, highest resolution available. Absolutely no text, no letters, no numbers, no speech
bubbles, no UI, no logo, no watermark.
```

**檢查**：船在天上、兩隻在下方抬頭看；黑企鵝伸翅膀護著藍企鵝。

## 11. 黑企鵝被捲走

存成 `art_src/prologue/s3_taken.png`。

**附圖**：(1) `art_src/ui/credits.png`、(2) `public/art/story/prologue_capture.png`

```
Image 1 is the STYLE REFERENCE: same polished storybook game art, clean dark-brown outlines, soft painterly
shading, warm golden light against deep navy, sky blue, snow white, gold and green-violet aurora.
It also shows the two CHARACTERS. Draw exactly these penguins: same faces, same body proportions. The BLUE one has
the brown cowboy hat and a GOLD star badge on his chest, and NO scarf. The BLACK one has the dark grey cowboy hat, the red
scarf and a SILVER star badge. Do NOT make them chibi: no oversized head, no tiny body, no flat vector or clip-art look.
Image 2 is the PLACE and the SHIP: the same dark night, same pirate ship with the glowing star core held by black fog.
Scene: the pirate ship flies away in the upper RIGHT of the sky with the glowing star core on board. A long arm of black-purple
fog reaches down from the ship and has wrapped around the waist of the BLACK penguin, lifting him high into the air in the
middle of the picture. He stretches one wing back down toward his friend. On the snowy ground on the LEFT, the BLUE penguin
leaps forward and reaches up with one wing as far as he can, shouting, but their wings do not touch.
The fog is around the waist only, never around the neck. The village is dark. Cold blue light from the star core.
Mood: dramatic, heartbreaking, but not scary for children.
Composition: wide cinematic shot. Keep faces and important action out of the bottom THIRD of the picture (only
snow or ground there), because a dialogue box covers it. One single picture, not a comic page, no split panels.
Wide 16:9 landscape, highest resolution available. Absolutely no text, no letters, no numbers, no speech
bubbles, no UI, no logo, no watermark.
```

**檢查**：黑霧纏在腰上、不在脖子；兩隻的翅膀沒碰到；星核在船上。

## 12. 出發

存成 `art_src/prologue/s4_depart.png`。

**附圖**：(1) `art_src/ui/credits.png`、(2) `public/art/story/prologue_depart.png`

```
Image 1 is the STYLE REFERENCE: same polished storybook game art, clean dark-brown outlines, soft painterly
shading, warm golden light against deep navy, sky blue, snow white, gold and green-violet aurora.
It also shows the two CHARACTERS. Draw exactly these penguins: same faces, same body proportions. The BLUE one has
the brown cowboy hat and a GOLD star badge on his chest, and NO scarf. The BLACK one has the dark grey cowboy hat, the red
scarf and a SILVER star badge. Do NOT make them chibi: no oversized head, no tiny body, no flat vector or clip-art look.
Image 2 is the PLACE: the same snowy town gate and road to the mountains.
Scene: first light of dawn. Only the BLUE penguin is in the picture, no black penguin. He stands large, left of center, in
front of the wooden gate, seen from the knees up in three-quarter view, looking far away to the RIGHT where the road leads
to the snowy mountains. One wing holds the brim of his hat, a coiled brown lasso hangs at his side, the gold star badge shines.
His face is brave and determined, a little sad. A soft golden glow rises behind the mountains.
Mood: lonely but hopeful, the start of an adventure.
Composition: wide cinematic shot. Keep faces and important action out of the bottom THIRD of the picture (only
snow or ground there), because a dialogue box covers it. One single picture, not a comic page, no split panels.
Wide 16:9 landscape, highest resolution available. Absolutely no text, no letters, no numbers, no speech
bubbles, no UI, no logo, no watermark.
```

**檢查**：只有藍企鵝；有帽子、金徽章、套索；看向右邊的遠山。
