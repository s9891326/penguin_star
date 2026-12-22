# 企鵝之星 Penguin Star — 開發 Roadmap

> 設計細節看 [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md)。
> 每個階段都附一段**提示詞**，可以直接貼給 Claude Code 執行。做完一項就把 `[ ]` 改成 `[x]`。

## 怎麼使用這份 Roadmap

1. 按照順序一個階段一個階段做，**每個階段開一個新對話**比較乾淨
2. 每段提示詞前面都先貼上「通用前綴」，讓 Claude 先讀設計文件
3. 每個階段結束時：手動玩一遍 → 確認「完成條件」→ git commit
4. 設計有改動時，請 Claude 同步更新 `docs/GAME_DESIGN.md`

### 通用前綴（每段提示詞前都加上）

```
你在開發一款 React + Phaser 的 2D 平台遊戲「企鵝之星」。
開始前請先讀 docs/GAME_DESIGN.md 和 ROADMAP.md，遵守裡面的技術架構與資料夾結構。
所有角色、敵人、美術、命名都必須原創，不可使用任何現有商業遊戲的素材或名稱。
完成後：執行型別檢查與測試、用瀏覽器實際跑起來確認，並把 ROADMAP.md 中本階段完成的項目打勾。
美術圖一律由 Claude Sonnet 5.6 產生（寫 SVG 再轉 PNG，不走 Gemini，流程見 .claude/skills/next/SKILL.md「美術素材」）；圖載入驗證前不要打勾。
```

### 美術資源流程（Claude Sonnet 5.6）

- **新增的美術圖一律由 Claude Sonnet 5.6 產生**（不走 Gemini）：寫 SVG 原稿 → `scripts/render_svg.py` 轉 PNG → `scripts/process_art.py` 去背縮圖 → 瀏覽器載入驗證 → 才打勾。細節見 `.claude/skills/next/SKILL.md`「美術素材」。
- 已經放進專案的 Gemini 圖照舊使用；下面各階段提到 Gemini 的完成紀錄是歷史紀錄。
- **P0–P4 已完成的程式繪製素材**（`PenguinRig` 部件、`tiles.ts`、`enemyArt.ts` 等）維持現狀，當作可運作的暫用美術，不回頭改勾選狀態；是否逐項換成 Gemini 圖見「待決定事項」。

---

## 里程碑總覽

| 里程碑 | 包含階段 | 成果 |
|---|---|---|
| **M1 企鵝會動了** | P0–P2 | 可以操控藍企鵝在測試關卡跑跳、拍翅、滑行 |
| **M2 核心玩法成形** | P3–P4 | 套索收服、複製能力、敵人、受傷、HUD |
| **M3 可玩切片** | P5–P8 | 完整的 W1（3 關 + BOSS）、世界地圖、存檔、序章劇情 |
| **M4 主線完成** | P9–P11 | 8 種能力、W2–W6、最終 BOSS、結局、救出黑企鵝 |
| **M5 完整版** | P12–P14 | 黑企鵝可操作 + 選角、音效音樂、手機觸控、上線 |
| **M6 加碼** | P15 | 隱藏世界 W7、雙人合作、計時挑戰 |

---

## P0 專案建立

- [x] Vite + React + TypeScript 專案初始化
- [x] 安裝 Phaser 3、Zustand；設定 ESLint + Prettier、Vitest
- [x] 建立 `docs/GAME_DESIGN.md` 中的資料夾結構
- [x] `PhaserGame.tsx` 掛載 Phaser，`EventBus` 讓 React 與 Phaser 互通
- [x] 640×360 基準解析度、整數倍縮放、像素清晰
- [x] git init + `.gitignore`

**完成條件**：`npm run dev` 可開啟，畫面中央有 Phaser 畫布，React 疊在上面的按鈕可以送事件給 Phaser 並收到回應。

```
【P0 專案建立】
請在目前資料夾建立 Vite + React + TypeScript 專案，安裝 Phaser 3 與 Zustand，
設定 ESLint、Prettier、Vitest。依照 GAME_DESIGN.md §7.1 建立資料夾結構。

實作：
1. src/bridge/EventBus.ts：一個簡單的事件匯流排（Phaser.Events.EventEmitter 單例即可）
2. src/game/PhaserGame.tsx：用 useLayoutEffect 建立/銷毀 Phaser.Game，避免 React StrictMode 重複建立
3. src/game/config.ts：640x360、Arcade Physics、pixelArt: true、Scale.FIT + 置中
4. 一個 BootScene 顯示「Penguin Star」文字
5. App.tsx 疊一個 React 按鈕，按下送 EventBus 事件讓 BootScene 文字變色，
   BootScene 再回送事件讓 React 顯示「收到」
6. git init，加上適合 Node/Vite 的 .gitignore
最後跑 npm run dev 並用瀏覽器確認。
```

---

## P1 藍企鵝角色美術與動畫骨架 ⭐

- [x] 依參考圖把企鵝拆成向量部件（身體、肚子、翅膀、腳、眼睛表情、喙、腮紅、牛仔帽、警徽）
- [x] 調色盤系統：`blue`（藍企鵝）、`black`（黑企鵝，含紅領巾、銀徽章）
- [x] 部件 SVG → Phaser 貼圖的產生器
- [x] `PenguinRig`：Container 組合部件 + 關鍵影格動畫播放器
- [x] 動作：idle / walk / run / jump / fall / flap / crouch / slide / lasso / hatFull / swallow / spit / hurt / swim / cheer / idea / victory / dead
- [x] 帽子可替換（為能力帽預留介面）
- [x] 開發用預覽頁 `/dev/character`：切換角色、動作、帽子、播放速度

**完成條件**：預覽頁能看到藍企鵝和黑企鵝播放所有動作；藍企鵝的 `idea` 和 `cheer` 動作神似兩張參考圖。

```
【P1 藍企鵝角色美術與動畫骨架】
參考圖（請用瀏覽器打開仔細觀察外型）：
- https://chp851125.github.io/penguin-puzzle-house/art/hero/0-idea.webp
- https://chp851125.github.io/penguin-puzzle-house/art/hero/0-cheer.webp

角色規格見 GAME_DESIGN.md §2.1、§2.2、§7.2。
請不要直接使用原圖，而是用程式「重新繪製」一隻外型一致、可以做動作的向量企鵝：

1. src/game/art/palettes.ts：blue 與 black 兩套調色盤（black 帶紅色領巾、銀色徽章、深灰帽）
2. src/game/art/penguinParts.ts：每個部件是一個 (palette, variant) => SVG 字串的函式
   部件：body、belly、wingL、wingR、footL、footR、eyes(open/closed/happy^^/hurtX/determined)、
   beak(closed/open)、blush、hat(cowboy，預留其他帽子 key)、badge、scarf(只有黑企鵝)
   風格：圓胖、深棕色粗描邊、簡單兩階陰影，和參考圖一致
3. src/game/art/textureFactory.ts：把 SVG 轉成 Phaser 貼圖（用 data URI 載入），依調色盤快取
4. src/game/art/PenguinRig.ts：繼承 Phaser.GameObjects.Container，組合部件，
   提供 play(actionName)、setHat(hatKey)、setFacing(dir)、setPalette(name)
5. src/game/art/animations.ts：用「關鍵影格資料」（每個部件的 x/y/rotation/scale/表情切換）
   定義 GAME_DESIGN.md §7.2 列出的所有動作，支援循環與一次性播放、影格間補間
   - idea：一邊翅膀舉高、張嘴笑，頭上冒出燈泡特效
   - cheer：雙翅張開、眼睛 ^^、單腳抬起、身邊閃星星
6. 開發預覽頁（用 ?dev=character 進入）：React 控制面板可切換角色、動作、帽子、速度、放大倍率
完成後截圖給我看 idle、walk、jump、idea、cheer 和黑企鵝 idle。
```

---

## P2 移動手感與測試關卡

- [x] Player 實體：狀態機（idle/walk/run/jump/fall/flap/crouch/slide/swim/hurt）
- [x] 走、跑加速、可變跳高、coyote time、跳躍緩衝
- [x] 拍翅浮空（次數上限，落地恢復）
- [x] 腹部滑行（冰面加乘）
- [x] 鍵盤 + 手把輸入抽象層
- [x] 攝影機跟隨（前方預看、垂直死區）
- [x] 程式繪製的簡易圖塊 + 一個寫在程式裡的測試關卡（地面、平台、斜坡、冰面、深淵、水池）
- [x] 所有數值集中在 `playerTuning.ts` 方便調整

**完成條件**：操作順手、不卡牆、不會穿地板；開發模式下有面板可即時調整跳躍高度等數值。

```
【P2 移動手感與測試關卡】
根據 GAME_DESIGN.md §4.1、§4.2 實作玩家移動：

1. src/game/systems/input.ts：把鍵盤與手把整合成抽象指令（left/right/up/down/jump/action/drop/pause），
   提供 isDown / justPressed
2. src/game/entities/Player.ts：使用 P1 的 PenguinRig 當外觀，Arcade Physics 身體做碰撞
   用明確的狀態機管理 idle/walk/run/jump/fall/flap/crouch/slide/swim/hurt，每個狀態切換對應動畫
3. 手感：持續移動 0.4 秒進入跑步、可變跳高、coyote time 0.1s、jump buffer 0.1s、
   空中再按跳 = 拍翅向上（最多 5 次，落地重置）、跑動中按下 = 腹部滑行（冰面更遠）、水中可游泳
4. src/game/entities/playerTuning.ts：所有數值集中，?dev=tuning 時用 React 面板即時調整
5. src/game/art/tiles.ts：程式繪製的雪地、冰面、木平台、水的圖塊
6. TestLevelScene：用程式陣列描述的測試關卡，包含地面、單向平台、冰面、深淵、水池、高牆
7. 攝影機跟隨：前方預看、垂直死區、關卡邊界
完成後錄一段操作的說明，並告訴我建議微調的數值。
```

---

## P3 套索收服與能力系統框架 ⭐

- [x] 套索：甩出、命中判定、拉回、收進帽子（`hatFull` 狀態）
- [x] 帽子鼓鼓狀態下：射出星星子彈 / 吸收
- [x] 能力資料結構 + 註冊表（`abilities/registry.ts`）
- [x] 能力帽替換外觀、受傷時能力帽彈飛、數秒內可撿回
- [x] 先做 2 個能力：火焰帽、冰晶帽（冰塊可當踏板）
- [x] 丟棄能力（C 鍵）

**完成條件**：在測試關卡套住一個假敵人 → 吸收 → 帽子變火焰帽並能噴火；受傷時帽子飛出去能撿回來。

```
【P3 套索收服與能力系統框架】
根據 GAME_DESIGN.md §4.3、§4.4 實作招牌玩法：

1. 套索：按 action 往面向方向甩出（約 3 格，帶繩子線條與飛行時間），
   命中可抓取物（enemy.grabbable === true）就拉回來，玩家進入 hatFull 狀態（帽子鼓起、移動變慢、不能拍翅太多次）
2. hatFull 時：按 action → 射出星星子彈（可打倒敵人）；按 down → 吸收，
   若被抓的物件帶 abilityId 就獲得該能力
3. src/game/abilities/：
   - types.ts 定義 Ability 介面（id、名稱、hatKey、onActivate/onHold/onRelease/update、冷卻、傷害）
   - registry.ts 註冊表
   - fire.ts（前方持續噴火、空中火焰衝刺）、ice.ts（冰息把敵人凍成可踢、可站的冰塊）
4. 能力帽：在 P1 的部件中加入火焰帽、冰晶帽造型，獲得能力時切換帽子並播放 cheer 片段
5. 受傷時能力帽彈飛成為可撿物件，8 秒內撿回恢復，否則消失；按 drop 鍵主動丟棄
6. 在測試關卡放幾個會走來走去的假敵人（帶 / 不帶能力）來測試
寫 Vitest 測試能力狀態轉換（無能力 → hatFull → 吸收 → 有能力 → 受傷 → 帽子飛出）。
```

---

## P4 敵人、戰鬥與 HUD

- [x] 敵人基底類別（巡邏、轉向、受擊、死亡、掉落）
- [x] W1 敵人：海豹寶寶、跳跳魚、火苗雞、雪球精靈
- [x] 傷害系統：無敵時間、擊退、閃爍；刺類敵人不可套
- [x] 生命 6 格、殘機、死亡與重生
- [x] React HUD：血量魚、能力帽圖示+名稱、殘機、星星
- [x] 暫停選單（繼續 / 重新開始 / 回地圖 / 設定）
- [x] 收集品：星星、魚乾

**完成條件**：在測試關卡可以完整打一場：打敵人、被打、吃魚乾回血、死亡重來，HUD 即時正確。

```
【P4 敵人、戰鬥與 HUD】
根據 GAME_DESIGN.md §4.5、§5（W1 敵人）實作：

1. src/game/entities/enemies/Enemy.ts 基底類別：巡邏、碰牆/懸崖轉向、受擊、死亡特效、
   屬性 grabbable、abilityId、hp、contactDamage
2. W1 敵人，外型都用程式向量繪製、可愛圓潤風格，配色和企鵝世界協調：
   - 海豹寶寶：慢慢走，無能力
   - 跳跳魚：從水裡跳出來的拋物線
   - 火苗雞：會噴小火球，abilityId = fire
   - 雪球精靈：會丟雪球，abilityId = ice
3. src/game/systems/damage.ts：受傷 1.2 秒無敵 + 閃爍 + 擊退；掉進深淵直接失去一命
4. src/store/sessionStore.ts（zustand）：hp、lives、stars、currentAbility，Phaser 寫入、React 讀取
5. React HUD（src/ui/HUD.tsx）：左上血量（魚圖示）、能力帽圖示與名稱；右上殘機與星星。
   風格可愛、有描邊、字體清楚
6. 暫停選單（Esc/P）：繼續、重新開始、設定（音量、畫面晃動開關）
7. 收集品：星星（100 顆 +1 命）、魚乾（回 2 格血）
```

---

## P5 關卡系統（Tiled）

- [x] 設定 Tiled 工作流程：圖塊集、物件圖層規範（玩家起點、敵人、收集品、門、檢查點、終點）（`docs/LEVEL_GUIDE.md`；圖塊集暫用程式版輸出的 stand-in PNG，Gemini 提示詞見 `docs/ART_PROMPTS.md`）
- [x] 載入 `.tmj` 並依物件圖層生成實體
- [x] 門 / 小房間切換、檢查點、終點旗（播 victory 動畫 → 結算）
- [x] 警徽碎片（每關 3 個）
- [x] 關卡結算畫面（星星、警徽碎片、時間）
- [x] 背景視差（2–3 層）— Gemini 的 `public/art/bg/snow_far|mid|near.png` 已去洋紅並載入驗證（`docs/ART_PROMPTS.md` §2）；圖塊集與警徽碎片／旗／門也已換成 Gemini 圖（§1、§3、§4）
- [x] 把 P2 測試關卡改用 Tiled 重做（`public/levels/test.tmj`，碰撞幾何與原本逐一比對一致）

**完成條件**：用 Tiled 畫一張地圖丟進資料夾就能玩；改地圖不必改程式。

```
【P5 關卡系統】
建立以 Tiled 為基礎的關卡流程：

1. 寫一份 docs/LEVEL_GUIDE.md 說明 Tiled 的規範：
   圖塊大小 16px、圖層命名（ground/oneway/ice/water/hazard/decor）、
   物件圖層 entities 的物件類型與自訂屬性（player_start、enemy{kind}、star、fish、badge_shard{index}、
   door{target,spawn}、checkpoint、goal、grapple_ring）
2. tileset PNG 由 Gemini 生成（提示詞寫進 docs/ART_PROMPTS.md；16px 網格、可無縫拼接，尺寸由我縮放對齊）。
   圖還沒到之前，可先用 P2 的 `art/tiles.ts` 輸出 tileset PNG 讓 Tiled 流程跑通
3. LevelScene 讀取 levels/*.tmj，依規範生成碰撞與實體；工廠模式根據 kind 建立敵人
4. 門 → 淡出淡入切換到同關卡的另一張子地圖；檢查點；終點 → victory 動畫 → React 結算畫面
5. 背景視差 2–3 層（雪山、樹林、雲由 Gemini 生成，可橫向無縫延展；圖到之前用單色漸層佔位）
6. 把 P2 的測試關卡改用 Tiled 重做一次證明流程可行
```

---

## P6 世界地圖、主選單與存檔

- [x] 標題畫面（企鵝 idle 動畫、開始 / 繼續 / 設定）
- [x] 世界地圖（節點路線、企鵝在節點間走動、顯示收集進度）
- [x] 進度存檔（zustand persist → localStorage）：通關、收集品、紀錄、解鎖角色
- [x] 多存檔欄位（3 格）、刪除存檔
- [x] 設定持久化（音量、按鍵）

**完成條件**：關掉瀏覽器再開，進度還在；地圖上看得到每關收集了幾個警徽碎片。

```
【P6 世界地圖、主選單與存檔】
1. src/store/progressStore.ts（zustand + persist）：3 個存檔欄位，每格記錄
   已通關關卡、各關警徽碎片、最佳時間（依角色分開）、極光碎片、已解鎖角色、劇情旗標
   加上版本號與 migrate，未來改結構不會壞檔
2. src/store/settingsStore.ts：音量、按鍵設定、畫面晃動、減少閃爍
3. src/ui/TitleScreen.tsx：大標題、藍企鵝 idle 動畫（可用小型 Phaser 畫布或 CSS 版本）、
   開始 / 繼續 / 設定；之後會加入選角（先留位置）
4. src/ui/WorldMap.tsx：節點式地圖，W1~W6 依序解鎖，企鵝圖示沿路線走到選取的節點，
   節點顯示通關狀態與 3 個警徽碎片收集狀況
5. 遊戲流程串起來：標題 → 選存檔 → 世界地圖 → 關卡 → 結算 → 世界地圖
```

---

## P7 劇情系統

- [x] 劇情腳本 JSON 格式（對話、表情、鏡頭、等待、播動畫、設旗標）（`src/story/schema.ts`、`runner.ts`，有單元測試）
- [x] 對話框元件（頭像、名字、打字機效果、快轉/跳過）— Gemini 頭像 10 張已放進 `public/art/portraits/`（256×256 透明底，`docs/ART_PROMPTS.md` §5），瀏覽器實際載入驗證
- [x] 過場播放器（插圖 + 鏡頭推移 + 角色動作）— Gemini 插圖 9 張已放進 `public/art/story/`（640×360，§6；`prologue_festival`／`prologue_fog` 由 1344×756 JPEG 縮成 PNG），瀏覽器實際載入驗證
- [x] 序章劇情（極光祭 → 黑霧 → 黑企鵝被抓 → 藍企鵝出發）— 新遊戲完整播放驗證（4 張插圖、藍企鵝／黑企鵝／海象男爵頭像、Esc 可整段跳過）
- [x] 每個世界通關後的劇情（黑企鵝的線索）— W1–W5 劇本與 BOSS 通關觸發已完成，`?dev=story` 逐段播放驗證（W1 BOSS 在 P8 才有，實際從關卡觸發待 P8）

**完成條件**：新遊戲會播序章；W1 BOSS 打完會播線索劇情；可整段跳過。

```
【P7 劇情系統】
根據 GAME_DESIGN.md §3 實作劇情系統：

1. src/story/schema.ts：定義劇情腳本格式（TypeScript 型別 + 驗證），指令包含
   say{speaker,expression,text}、show/hide{character}、playAnim{character,anim}、
   camera{pan/zoom}、wait{ms}、image{src}、setFlag、sfx、bgm
2. src/ui/DialogBox.tsx：頭像（Gemini 生成的各表情頭像 PNG，提示詞寫進 docs/ART_PROMPTS.md）、名字、打字機效果、
   按鍵快轉當前句、長按或按鈕跳過整段
3. src/story/CutscenePlayer：可在 Phaser 場景中或獨立畫面播放
4. 撰寫劇本（繁體中文，語氣可愛活潑、適合全年齡）：
   - prologue.json：極光祭、黑霧來襲、海象男爵搶走極光星核、黑企鵝追上去被抓、藍企鵝出發
   - w1_clear.json ~ w5_clear.json：取得極光碎片 + 黑企鵝留下的線索（紅領巾碎布、銀徽章、紙條…）
5. 劇情觸發點與 progressStore 旗標整合，看過的劇情可在設定中重看
```

---

## P8 W1 完整內容 → 🎯 M3 可玩切片

- [x] W1-1、W1-2、W1-3 三張 Tiled 地圖（教學循序漸進）— `scripts/gen_w1_levels.mjs` 產生 `w1_1/2/3.tmj` + 兩個隱藏房間；用逐幀模擬驗證各障礙可通過、冰牆可用火焰燒、門可進出、碎片 1–3 可收，世界地圖節點已接上（見 `GAME_DESIGN.md` §7.10）
- [x] 教學提示（第一次遇到某機制時顯示）— `hint` 物件 + 每個存檔只顯示一次 + 設定可關閉，瀏覽器驗證
- [x] BOSS：滾雪球大熊（3 種攻擊模式 + 半血強化）— 招式與半血強化用模擬驗證（套小雪球吐星星打 BOSS、過半加速、擊敗）；Gemini 大熊（96×80）與小雪球（16×16）已由 `scripts/process_art.py` 去背縮圖，`?dev=tuning&level=w1_boss` 瀏覽器載入驗證（貼圖為 HTMLImageElement、尺寸正確、腳貼地）
- [x] BOSS 戰框架（BOSS 血條、入場演出、擊敗演出、掉落極光碎片）— `BossBase`、血條、入場大名字、擊敗演出、掉極光碎片 → 過關結算都已完成並驗證；Gemini 極光碎片（24×24）已載入，擊敗大熊後實際掉出
- [x] 打磨：粒子特效、畫面晃動、打擊停頓（hit stop）— `systems/fx.ts`（飄雪、受擊星星、死亡煙霧、冰牆融化）、命中停頓 50/70/90ms、沿用「畫面晃動」設定

**完成條件**：找一個沒玩過的人從序章玩到 W1 BOSS 結束，不需要口頭說明。

```
【P8 W1 完整內容】
1. 用 Tiled 製作 W1 雪松小鎮的三關（遵守 LEVEL_GUIDE.md）：
   - W1-1：只教走、跳、拍翅、星星；結尾第一次遇到海豹寶寶
   - W1-2：教套索與星星子彈，中段第一次遇到火苗雞並取得火焰帽，有需要火焰帽燒掉的冰牆
   - W1-3：綜合 + 冰面滑行 + 雪球精靈 / 冰晶帽，有隱藏房間
   每關放 3 個警徽碎片：1 個簡單、1 個要探索、1 個要特定能力
2. 教學提示系統：第一次遇到某機制時顯示鍵位提示氣泡，可在設定關閉
3. src/game/entities/bosses/BossBase.ts：入場演出、BOSS 血條（React）、階段切換、擊敗演出、掉落極光碎片
4. 滾雪球大熊：(a) 滾大雪球橫越場地 (b) 跳起震地讓冰柱掉落 (c) 丟出可套的小雪球；
   半血後滾動變快並連續兩顆
5. 手感打磨：命中停頓 50ms、受擊畫面輕晃、粒子（雪花、星星、煙）
完成後從新遊戲完整玩一次到 W1 通關，列出發現的問題。
```

---

## P9 其餘 6 種能力

- [x] 雷電帽、神槍手帽、旋風帽、工地帽、炸彈帽、雨傘帽 — 6 個能力 + 6 種來源敵人完成，`?dev=abilities` 逐一驗證（敵人圖為補位形狀，Gemini 圖見 `docs/ART_PROMPTS.md` §11）
- [x] 每個能力對應的帽子造型（藍企鵝 / 黑企鵝配色皆可）— 6 頂 Gemini 帽（`shared_hat_<能力>.png`）已去背載入，`?dev=character` 逐頂驗證；SVG 補位帽留作缺圖後備（`docs/ART_PROMPTS.md` §10）
- [x] 每個能力至少一個關卡互動（啟動機關、破地板、炸裂牆…）— 電力 / 標靶開關 + 閘門、木樁、裂牆、風扇、落石區；測試場內逐一模擬驗證（木樁只做木樁，沒做硬地板）
- [x] 能力說明圖鑑（暫停選單內）— 取得過才顯示，存檔旗標記錄

```
【P9 其餘能力】
依 GAME_DESIGN.md §4.4 表格，用 P3 的能力框架實作剩下 6 種能力：
雷電帽、神槍手帽、旋風帽、工地帽、炸彈帽、雨傘帽。
每個能力：
- 新的帽子圖（Sonnet 5.6 產生，條目寫進 docs/ART_PROMPTS.md；藍企鵝、黑企鵝配色都要有，透過既有的帽子註冊介面載入）
- 專屬攻擊動作（加到 animations.ts）
- 至少一個關卡互動物件（雷電→電力開關、工地帽→木樁/硬地板、炸彈→裂牆、雨傘→落石區、旋風→風扇、神槍手→遠處標靶開關）
- 對應來源敵人（見 §5 表格）
另外在暫停選單加入「能力圖鑑」：已取得過的能力顯示名稱、說明、操作方式。
最後做一個 ?dev=abilities 測試場，可以直接切換所有能力試玩。
```

---

## P10 W2–W5 關卡與 BOSS

每個世界一個子任務，建議**一個世界一個對話**：

- [x] W2 仙人掌峽谷：礦車、套索盪勾環｜BOSS 響尾蛇鏢客 — 4 張關卡、礦車、勾環、禿鷹、BOSS 三招 + 半血強化、`w2_clear` 劇情、世界地圖解鎖都完成；Gemini 禿鷹／響尾蛇／滾草球／沙漠背景 3 層／礦車／軌道／勾環已由 `scripts/process_art.py` 去背縮圖並在 `?dev=tuning&level=w2_1` 載入驗證（沙漠地形由 `terrain.ts` 程式繪製，`desert.png` 仍是 144×16 的 stand-in，Gemini 原圖留在 `art_src/tilesets/desert_gemini_raw.png` 未使用）
- [x] W3 極光森林：強風、藤蔓、明暗燈光｜BOSS 貓頭鷹魔術師 — 程式、4 張關卡與 Gemini 美術（刺刺毛蟲、貓頭鷹、魔法球、藤蔓、燈籠、森林背景）皆已載入驗證；`public/art/tilesets/forest.png` 是 Gemini 原圖尺寸（2816×352，未縮成 144×16），W3 關卡無 decor 圖層、執行時未使用，僅供參考
- [x] W4 珊瑚冰宮：游泳、水流、潮汐升降｜BOSS 鮟鱇燈籠王 — 程式、4 張關卡（水流／潮汐／潮汐電梯）、刺刺海膽、鮟鱇王三招＋半血強化都完成，Gemini 海膽／鮟鱇王／河豚球／礁岩背景 3 層已由 `scripts/process_art.py` 去背縮圖，瀏覽器載入驗證（BOSS 三招、半血、擊敗掉極光碎片、過關）；地形由 `terrain.ts` 程式繪製，`coral.png` 仍是 144×16 的 stand-in，Gemini 原圖留在 `art_src/tilesets/coral.png` 未使用
- [x] 多房間關卡（門、岔路、繞路、小頭目房）：W1-1／W1-2／W1-3 已重做，規則見 `docs/LEVEL_GUIDE.md`「多房間關卡」，`routes.test.ts` 檢查每條路線走得通
- [x] W2–W4 的一般關卡改成多房間結構：每關 4–6 個房間，每個世界各有自己造型的小頭目；路線圖見 `docs/GAME_DESIGN.md` §7.11–7.13
- [x] W5 雲端鐘塔：垂直、齒輪平台、時間開關｜BOSS 機械布穀鳥 — 程式、3 關共 16 張多房間地圖（齒輪平台、時間開關／閘門、發條海鷗、齒輪兵、齒輪隊長）、機械布穀鳥三招＋半血強化、世界地圖解鎖都完成，型別／lint／測試通過，瀏覽器驗證過齒輪載人、時間閘門與 BOSS；`w5_clear` 劇情早已有。海鷗（SVG 版）、齒輪兵、布穀鳥、齒輪球、鐘塔背景 3 層已載入瀏覽器驗證；地形由 `terrain.ts` 程式繪製，`clock.png` 仍是 stand-in；齒輪平台、時間開關／閘門仍是程式繪製
- [x] 每個世界的新敵人、背景、圖塊配色、通關劇情

```
【P10 世界 W{N}】（把 {N} 換成 2~5，一次做一個世界）
依 GAME_DESIGN.md §5 表格製作 W{N}：
1. 新的關卡機制（寫成可重用的物件，並更新 LEVEL_GUIDE.md）
2. 新敵人（Enemy 基底類別擴充，原創可愛造型；外型圖由 Sonnet 5.6 產生）
3. 這個世界的圖塊與背景視差圖層（Sonnet 5.6 產生，配色與前一個世界有區別）
4. 三個關卡：第一關介紹新機制、第二關延伸、第三關綜合挑戰；每關 3 個警徽碎片，
   每關用多張地圖加門做成有岔路的結構（見 LEVEL_GUIDE「多房間關卡」），並加進 routes.test.ts
5. BOSS（用 BossBase）：3 種攻擊模式 + 半血強化，並會掉出可套的東西
6. 接上 w{N}_clear 劇情與世界地圖解鎖
完成後從世界地圖進入完整玩一次，回報難度曲線是否合理。
```

---

## P11 最終章：暴風要塞、最終 BOSS、結局

- [x] W6 三關（綜合所有機制、能力謎題）— 14 張多房間地圖（`scripts/gen_w6_levels.mjs`）、精英版敵人、要塞地形與背景；路線與地圖測試通過，瀏覽器逐張載入無錯誤
- [x] BOSS 1：海象男爵 — 召喚海盜小兵（可套）、衝撞、拋冰錨＋半血強化；瀏覽器驗證過三招與兩個階段
- [x] 男爵清醒 → 暗霧星靈現身 → 黑企鵝被封印的劇情 — `w6_baron` 劇本＋插圖，打倒男爵後在關卡中播放、接到下一張地圖
- [x] 最終 BOSS 第一階段：平台戰 — 暗霧星靈：黑霧彈幕＋可套霧球、分身、會偷能力帽的觸手、半血強化
- [x] 最終 BOSS 第二階段：騎流星的橫向飛行射擊（`FinalShooterScene`）— 黑霧水晶外殼開合、三種攻擊、半血強化；瀏覽器驗證過暫停、死亡重打與擊破
- [x] 結局過場 → 救出黑企鵝 → 片尾名單 → 「黑企鵝加入了！」— 片尾可略過
- [x] 設定旗標 `blackPenguinUnlocked = true` — 同時解鎖角色 `black`、記通關時間

**完成條件**：從 W6 一路打到片尾，劇情連貫，通關後存檔中黑企鵝已解鎖。

```
【P11 最終章】
1. W6 暴風要塞三關：綜合所有機制與能力謎題（某些門需要特定能力，但關卡內一定能取得該能力）
2. 海象男爵 BOSS：衝撞、冰錨投擲、召喚海盜小兵；擊敗後播放「男爵清醒」劇情
3. 暗霧星靈現身，把黑企鵝封進黑霧水晶（劇情）
4. 最終 BOSS 第一階段（平台戰）：暗霧星靈分身、黑霧彈幕、會偷走玩家能力的觸手
5. 第二階段 FinalShooterScene：五塊極光碎片化為流星，藍企鵝騎上去進行橫向捲軸射擊，
   打碎黑霧水晶的核心
6. 結局：極光恢復、黑企鵝被救出、兩隻企鵝一起 cheer、男爵道歉、片尾名單（可跳過）、
   最後顯示「黑企鵝加入了！現在可以在標題畫面選擇警長」
7. progressStore 設定 blackPenguinUnlocked，並記錄通關時間
```

---

## P12 黑企鵝可操作 + 選角系統 ⭐

- [x] 角色定義資料化（`characters.ts`：數值、調色盤、專屬動作）
- [x] 黑企鵝專屬：影子衝刺（取代腹部滑行，衝刺中無敵）
- [x] 黑企鵝的能力帽配色、頭像、對話表情（圖由 Sonnet 5.6 產生）
- [x] 標題畫面 / 世界地圖可切換角色
- [x] 紀錄分角色保存；地圖上顯示「黑企鵝也通關了」標記
- [x] 可選：關卡中依角色顯示不同的小對話

**完成條件**：用黑企鵝重玩任一關，手感明顯不同但關卡都能通過。

```
【P12 黑企鵝可操作與選角】
依 GAME_DESIGN.md §2.2、§4.6：
1. src/game/entities/characters.ts：把角色資料化（id、名稱、調色盤、移動速度倍率、拍翅次數、
   血量、套索射程/速度、專屬動作 id），Player 依角色資料運作，不寫死 if 判斷
2. 黑企鵝專屬「影子衝刺」：取代腹部滑行，短距高速衝刺、衝刺中無敵、留下殘影特效、有冷卻
3. 檢查所有關卡：用黑企鵝（拍翅只有 3 次）是否都能通過必經路線，不行的地方調整或加上替代路線
4. 標題畫面加「選擇警長」、世界地圖可隨時換角色；未解鎖時顯示剪影與「???」
5. progressStore 的紀錄依角色分開；世界地圖節點顯示兩個角色各自的通關標記
6. 劇情：通關後用黑企鵝進入某些關卡時，有一兩句專屬台詞
```

---

## P13 音效與音樂

- [x] 音訊管理（BGM 淡入淡出、SFX 分類、音量設定）— `systems/audio.ts`；BGM 淡入淡出用測試音與實際曲目驗證過
- [x] 音效：跳、拍翅、套索、收帽、吐星、各能力、受傷、收集、BOSS — jsfxr 參數在 `systems/sounds.ts`；瀏覽器逐一確認觸發（音色好不好聽尚未由人試聽）
- [x] BGM：標題、地圖、每個世界、BOSS、最終戰、結局（使用免授權素材並記錄來源）— Juhani Junkala 的 CC0 晶片曲 9 首（W4 沿用 W1、W5 沿用 W2），曲目對照在 `systems/music.ts`
- [x] `CREDITS.md` 記錄所有外部素材授權

```
【P13 音效與音樂】
1. src/game/systems/audio.ts：BGM 交叉淡入淡出、SFX 播放（同音效限制同時數量）、
   跟 settingsStore 的音量連動、瀏覽器首次互動後才解鎖音訊
2. 用 jsfxr 參數產生所有音效（把參數存在程式碼裡，方便調整），清單：
   跳、拍翅、落地、滑行、套索甩出/命中/收回、收進帽子、吐星、吸收、8 種能力、受傷、
   死亡、星星、魚乾、警徽碎片、門、檢查點、BOSS 受擊、BOSS 爆炸、選單移動/確認
3. BGM：幫我找 CC0 或可商用免標註的遊戲音樂（可愛、冒險風），列出候選與授權連結讓我挑選，
   我確認之後再下載放入，並在 CREDITS.md 記錄來源與授權
```

---

## P14 手機支援、效能、上線

- [x] 觸控操作（虛擬搖桿 + 按鈕，可調透明度/位置）— `ui/TouchControls.tsx`；用 Chrome 模擬手機驗證多指操作，**尚未在實機試玩**
- [x] 直式畫面提示旋轉、全螢幕 — iPhone Safari 不支援網頁全螢幕，按鈕會自動隱藏
- [x] 效能：物件池、低階裝置模式 — `systems/pool.ts` 與低特效模式；**spritesheet 烘焙決定不做**（2026-12-22：電腦上實測 rig 每幀 CPU 約 0.005ms，不是瓶頸；烘焙估計每種角色＋帽子約 70MB 貼圖記憶體。手機實機未測）
- [x] 載入畫面與資源預載
- [x] Playwright 冒煙測試（開始遊戲 → 進入 W1-1 → 移動）— `npm run e2e`（用本機的 Chrome，不在 CI 裡跑）
- [x] GitHub Actions 部署到 GitHub Pages — push 到 `master` 自動部署到 https://s9891326.github.io/penguin_star/

```
【P14 手機支援與上線】
1. 觸控控制：React 疊加層的虛擬搖桿 + 跳躍/動作按鈕，偵測到觸控裝置才顯示，
   設定中可調整透明度與大小；直式畫面顯示「請旋轉手機」；支援全螢幕
2. 效能：子彈/粒子/星星用物件池；建置時把 PenguinRig 的各動作烘焙成 spritesheet（保留 rig 作為開發模式）；
   加入「低特效模式」
3. 載入畫面（企鵝 walk 動畫 + 進度條）
4. Playwright 冒煙測試：開啟首頁 → 新遊戲 → 跳過序章 → 進入 W1-1 → 往右走 3 秒確認位置改變
5. GitHub Actions：push 到 main 自動 build 並部署到 GitHub Pages（設定 vite base path）
部署前先列出要做的 git/GitHub 操作讓我確認。
```

---

## P15 加碼內容（可選）

- [x] 隱藏世界 W7 暗面星（收集全部警徽碎片解鎖）+ 暗影藍企鵝鏡像戰
- [x] 同機雙人合作（2P 操作另一隻企鵝，鏡頭同時框住兩人） — 規則見 GAME_DESIGN §4.8；鍵盤雙人在瀏覽器驗證過，**手把與兩個真人同玩尚未實測**
- [x] 計時挑戰模式 + 本機排行榜 — 規則見 GAME_DESIGN §4.9
- [x] BOSS 連戰模式 — 規則見 GAME_DESIGN §4.10；換場、補血、結算在瀏覽器驗證過，**難度（補血量、3 條命）尚未真人從頭打到尾**
- [x] 成就系統 — 14 個成就，規則見 GAME_DESIGN §4.11；判斷與存檔有自動測試，**實際難度（無傷類）尚未真人試玩**

```
【P15 加碼：{選一項}】
請依 GAME_DESIGN.md §3.3、§5 製作 {隱藏世界 W7 / 雙人合作 / 計時挑戰 / BOSS 連戰 / 成就系統}。
先提出設計細節與會影響的既有檔案，等我確認後再實作。
```

---

## 待決定事項

- [ ] 兩隻企鵝的正式名字（目前稱「藍企鵝」「黑企鵝」）
- [ ] 遊戲正式名稱（目前「企鵝之星 Penguin Star」）
- [ ] 參考圖的版權：若是自己的作品，之後可考慮請繪師依同樣風格畫正式 spritesheet 取代程式繪製版本
- [ ] 企鵝與 W1 敵人換成 Gemini 圖：已決定**企鵝用逐部件圖**（保留 rig 的 18 個動作與能力帽）、敵人每隻一張；提示詞在 `docs/ART_PROMPTS.md` §7、§8，載入與去背程式已寫好（缺圖用程式版補位），**圖放進 `art_src/` 並用 `python scripts/process_art.py` 轉檔、實際載入驗證後再打勾**（圖塊已換，見 P5）
- [ ] 是否需要英文/日文多語系（若要，建議 P7 劇情系統時就把文字抽成語系檔）
