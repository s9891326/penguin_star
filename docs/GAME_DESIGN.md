# 企鵝之星 Penguin Star — 遊戲設計文件 (GDD)

> 版本 v0.1｜2026-12-17｜狀態：規劃中
> 本文件是所有開發工作的「單一事實來源」。實作前請先讀這份，改設計時同步更新這份。

---

## 1. 一句話概念

一款 2D 橫向卷軸動作平台遊戲：牛仔警長**藍企鵝**用套索把敵人收進帽子、複製牠們的能力，
一路闖過六個世界，打倒最終 BOSS、救出被囚禁的搭檔**黑企鵝**；通關後可以切換成黑企鵝，用不同手感重新遊玩整個企鵝之星。

- **類型**：可愛風 2D 平台動作，「吸入 → 複製能力」類玩法（同類型玩法，美術、角色、命名、關卡全部原創）
- **平台**：瀏覽器（桌機鍵盤/手把為主，手機觸控為輔）
- **單局長度**：一關 3–6 分鐘，主線約 2–3 小時
- **原則**：不使用任何現有商業遊戲的名稱、角色、美術、音樂或關卡

---

## 2. 角色

### 2.1 藍企鵝（主角）

參考圖：
- https://chp851125.github.io/penguin-puzzle-house/art/hero/0-idea.webp （舉手有靈感，旁邊燈泡）
- https://chp851125.github.io/penguin-puzzle-house/art/hero/0-cheer.webp （雙手張開歡呼、單腳抬起）

外型規格（P1 以向量部件重繪以做骨架動畫；之後新增的美術圖由 Claude Sonnet 5.6 產生，這張表同時是提示詞的設定依據，見 §7.6）：

| 部位 | 描述 | 參考色 |
|---|---|---|
| 身體 | 圓胖水滴形，頭身一體，約 1.1 : 1（高:寬） | 藍 `#3F7FD6` / 暗部 `#2E62B0` |
| 肚子 | 大面積白色橢圓，從眼睛下方延伸到腳 | `#FFFFFF` / 陰影 `#E3ECF7` |
| 眼睛 | 大黑眼，帶 1 大 1 小白色高光；歡呼時變成「^ ^」 | `#1E1E2A` |
| 腮紅 | 兩頰淡粉紅橢圓 | `#F6A9B5` |
| 嘴 | 小三角橘色喙，張嘴時看得到紅色舌頭 | `#F5A524` / 舌 `#E2574C` |
| 翅膀 | 兩側小鰭狀翅膀，可揮舞 | 同身體藍 |
| 腳 | 橘色三趾小腳 | `#F5A524` |
| 帽子 | 棕色牛仔帽，帽沿上翹，有深色帽帶（**能力帽會替換這頂帽子**） | `#A86B3C` / 帽帶 `#6B4226` |
| 徽章 | 胸前左側金色五角警長星 | `#E9B44C` |
| 描邊 | 深棕色粗描邊（約 3px @ 64px 角色高） | `#3A2A20` |

個性：熱心、點子多（燈泡動作）、樂天。是企鵝鎮的小警長。

### 2.2 黑企鵝（被救出後解鎖）

- 同一套骨架與部件，**換調色盤**：背部 `#2B2D3A`、暗部 `#1C1D27`、徽章改**銀色** `#C9CED6`
- 配件差異：深灰牛仔帽 + **紅色領巾**（一眼就能和藍企鵝區分）
- 個性：冷靜、話少、速度快。藍企鵝的搭檔副警長。
- 手感差異見 §4.6

### 2.3 反派

| 角色 | 定位 |
|---|---|
| **海象男爵 Baron Tusk** | 冰霧海盜團老大，偷走「極光星核」並綁走黑企鵝。W6 第一戰。 |
| **暗霧星靈** | 寄宿在極光星核裡的黑霧意識，其實是它在操控男爵。真・最終 BOSS。 |
| **冰霧海盜團** | 一般敵人的總稱（各種海洋/極地小動物被黑霧附身） |

---

## 3. 故事

### 3.1 世界觀
「企鵝之星」是漂浮在宇宙中的冰雪小星球，靠中央的**極光星核**維持極光與溫暖。企鵝們在這裡和平生活。

### 3.2 主線
1. **序章**：極光祭當晚，天空被黑霧籠罩。海象男爵的飛船搶走極光星核，副警長黑企鵝追上去，被一起抓走。藍企鵝戴上帽子、別好警徽出發。
2. **W1–W5**：每個世界的 BOSS 都被黑霧附身；打倒後黑霧散去，取回一塊「極光碎片」，並得到黑企鵝留下的線索（掉落的紅領巾碎布、銀徽章、紙條…），推進劇情。
3. **W6 暴風要塞**：打倒海象男爵 → 男爵清醒，說出真相 → 暗霧星靈現身，將黑企鵝封在黑霧水晶中。
4. **最終戰**：五塊極光碎片 + 男爵的幫忙，藍企鵝騎上「流星」進入飛行射擊型最終戰。
5. **結局**：黑企鵝被救出，極光恢復。片尾播放後出現「黑企鵝加入了！」→ 解鎖選角。

### 3.3 通關後
- 標題畫面出現「選擇警長」：藍企鵝 / 黑企鵝
- 所有已通過的關卡都能用任一角色重玩，紀錄分角色保存
- 收集全部「警徽碎片」可開啟隱藏世界 **W7 暗面星**（加碼內容）

### 3.4 演出方式
- 對話框（頭像 + 打字機效果 + 可跳過）
- 簡易過場：靜態插圖 + 鏡頭推移 + 角色動畫，不做影片
- 劇情腳本以 JSON 管理（見 `src/story/`）

---

## 4. 核心玩法

### 4.1 操作

| 動作 | 鍵盤 | 手把 | 觸控 |
|---|---|---|---|
| 移動 | ← → | 左搖桿 / 十字鍵 | 虛擬搖桿 |
| 跳躍 / 空中拍翅浮空 | Z / Space | A | 跳躍鈕 |
| 套索收服 / 使用能力 | X | B / X | 動作鈕 |
| 丟棄能力 | C | Y | 長按動作鈕 |
| 蹲下；跑動中按 = 腹部滑行 | ↓ | 下 | 搖桿下 |
| 進門 | ↑ | 上 | 搖桿上 |
| 暫停 | Esc / P | Start | 暫停鈕 |

### 4.2 移動
- 走、跑（持續移動 0.4 秒後加速）、跳（按住跳更高）
- **拍翅浮空**：空中再按跳 → 拍翅向上一小段，最多連續 5 次（藍企鵝），落地恢復。這是本作的「浮空」機制。
- **腹部滑行**：跑動中按 ↓，貼地高速滑行，可撞飛小敵人；在冰面上更遠
- **游泳**：水中可自由上下游（企鵝在水裡反而更快）
- 手感細節：coyote time 0.1 秒、跳躍緩衝 0.1 秒、可變跳高

### 4.3 套索收服（招牌動作）
1. 按 X 甩出**套索**（前方約 6 格），抓住敵人或小道具
2. 被抓的東西會被拉回來**收進牛仔帽**，角色變成「帽子鼓鼓」狀態
3. 此時：
   - 按 X → 把它當**星星子彈**射出去
   - 按 ↓ → **吸收**：若敵人帶有能力，獲得該能力（帽子變形）；沒有能力就只是吃掉
- 大型敵人、帶刺敵人不能套
- 套索可勾住特定「勾環」盪過去（關卡機制）

### 4.4 能力帽系統
獲得能力時，牛仔帽會換成對應的**能力帽**。被打中時能力帽會彈飛出去，數秒內撿回可恢復。

| # | 能力帽 | 來源敵人 | 效果 |
|---|---|---|---|
| 1 | 火焰帽 | 火苗雞 | 前方持續噴火；空中可火焰衝刺 |
| 2 | 冰晶帽 | 雪球精靈 | 吹出冰息，把敵人凍成冰塊（可踢、可當踏板） |
| 3 | 雷電帽 | 電電鰻 | 身體周圍放電，範圍攻擊；可啟動機關 |
| 4 | 神槍手帽 | 仙人掌槍手 | 發射軟木塞子彈，可蓄力 |
| 5 | 旋風帽 | 旋風蝙蝠 | 旋轉攻擊並緩慢上升 |
| 6 | 工地帽 | 海狸工頭 | 大鐵鎚重擊，可打破硬地板/木樁 |
| 7 | 炸彈帽 | 炸彈螃蟹 | 投擲拋物線炸彈，可炸開裂牆 |
| 8 | 雨傘帽 | 傘傘水母 | 舉傘防禦上方攻擊、緩降 |

能力系統以**資料驅動**：每個能力是一個物件（名稱、帽子外觀、動作、傷害、冷卻），新增能力不需要改主角程式。

### 4.5 生命與收集
- 血量：6 格（魚的圖示），碰到敵人 -1，掉落深淵直接失去一條命
- 殘機制：初始 3 條；死亡從檢查點重來
- 收集品：
  - **星星**：滿 100 顆 +1 命
  - **魚乾**：補血
  - **警徽碎片**：每關 3 個藏起來的收集品，用來解鎖隱藏世界
  - **極光碎片**：每個世界 BOSS 掉落，主線必要

### 4.6 角色差異

| 項目 | 藍企鵝 | 黑企鵝 |
|---|---|---|
| 移動速度 | 1.0x | 1.2x |
| 拍翅次數 | 5 次 | 3 次 |
| 滑行 | 腹部滑行 | **影子衝刺**（短距衝刺，衝刺中無敵） |
| 套索 | 標準 | 射程較短、收回較快 |
| 血量 | 6 | 5 |
| 能力帽 | 全部共用（外觀換成黑企鵝配色） | 同左 |

> 設計理念：共用關卡與能力內容，靠數值與一個專屬動作做出手感差異，控制開發成本。

---

### 4.7 選角與黑企鵝實作（P12）

- `entities/characters.ts`：角色資料（調色盤、速度倍率 1 / 1.2、拍翅 5 / 3、血量 6 / 5、套索射程 1 / 0.75、收回速度 1 / 1.35、專屬動作）；`Player` 只讀資料。盪勾環的射程兩人相同，W2 路線才不受影響。
- **影子衝刺**：觸發方式同滑行（跑動中按 ↓），360 px/s、0.22 秒、冷卻 0.8 秒（`playerTuning.ts`），衝刺中打不中、留下殘影；跳躍可以取消。掉進深淵照樣扣命。
- **存檔**（version 2）：每個欄位記 `character`；標題畫面改的是「繼續」會讀的欄位，世界地圖可隨時換。關卡進度、碎片、星星兩人共用，最佳時間與通關標記分角色。
- **劇情**：黑企鵝第一次進 W1-1、W4-1、W6 BOSS 前播專屬台詞；W6 關卡中途的劇情（藍企鵝視角）用黑企鵝重玩時略過。
- **通過性**：`characters.test.ts` 保證兩個角色的跳躍 + 拍翅高度不低於 `routes.test.ts` 假設的 7 格。
- **美術**：黑企鵝能力帽是藍企鵝帽圖的深色版（`scripts/black_hats.py`）；開心頭像 `black_happy` 由 `art_src/svg/portraits/black_happy.svg` 產生。

---

## 5. 世界與關卡

每個世界：3 個一般關卡 + 1 個 BOSS 關。

**一般關卡是多房間的迷宮，不是一條直線**：每關由 4–6 個房間用門接起來，開頭就有岔路，門後可能是關卡的後續、寶物房、小頭目，或繞回前面的彎路。不同路線都能過關，但碎片分散在不同路線上，要重玩或回頭才收得齊。W1–W5 都是這個結構，W6 起新關卡直接照這個結構做。

| 世界 | 名稱 | 主題 / 新機制 | 新敵人 | BOSS |
|---|---|---|---|---|
| W1 | 雪松小鎮 | 教學：移動、拍翅、套索、第一個能力 | 海豹寶寶、跳跳魚、火苗雞、雪球精靈 | 滾雪球大熊 |
| W2 | 仙人掌峽谷 | 西部風、礦車、套索盪勾環 | 仙人掌槍手、炸彈螃蟹、禿鷹 | 響尾蛇鏢客 |
| W3 | 極光森林 | 強風、藤蔓、明暗燈光 | 旋風蝙蝠、海狸工頭、刺刺毛蟲 | 貓頭鷹魔術師 |
| W4 | 珊瑚冰宮 | 游泳、水流、潮汐升降 | 電電鰻、傘傘水母、刺刺海膽 | 鮟鱇燈籠王 |
| W5 | 雲端鐘塔 | 垂直關卡、齒輪移動平台、時間開關 | 發條海鷗、齒輪兵 | 機械布穀鳥 |
| W6 | 暴風要塞 | 綜合所有機制、能力謎題 | 精英版敵人 | 海象男爵 → 暗霧星靈 |
| W7 | 暗面星（隱藏） | 高難度、左右反轉、限時 | 暗影版敵人 | 暗影藍企鵝（鏡像戰） |

### BOSS 設計原則
- 每個 BOSS 3 個攻擊模式 + 血量過半變快/加招
- BOSS 戰中會掉出「可以套的東西」，讓沒能力的玩家也打得過
- 最終戰（暗霧星靈）：第一階段平台戰；第二階段騎流星的橫向飛行射擊

---

## 6. 畫面與 UI

- 解析度基準：世界視野 640×360，畫布 1920×1080（鏡頭放大 3 倍，見 `src/game/view.ts`），角色高約 48–64px
- 畫面：React 負責 UI（標題、HUD、對話、暫停、選單、世界地圖），Phaser 負責遊戲畫面
- HUD：左上血量（魚）+ 能力帽圖示與名稱；右上殘機、星星數；BOSS 戰下方 BOSS 血條
- 世界地圖：節點式路線圖，已通過/未通過/收集進度一目了然
- 設定：音量、按鍵重設、畫面晃動開關、減少閃爍

---

## 7. 技術架構

| 項目 | 選擇 | 理由 |
|---|---|---|
| 建置 | Vite + React + TypeScript | 快、型別安全 |
| 遊戲引擎 | Phaser 3（Arcade Physics） | 成熟的 2D 平台遊戲方案：物理、Tilemap、攝影機、動畫 |
| React ↔ Phaser | EventBus（事件匯流排） | 參考 Phaser 官方 React 模板做法 |
| 狀態管理 | Zustand（含 persist 存到 localStorage） | 輕量，React 和 Phaser 兩邊都能讀 |
| 關卡編輯 | Tiled（輸出 .tmj JSON） | 免費、Phaser 原生支援 |
| 角色美術 | P1–P4：**程式向量部件骨架（SVG parts rig）**；之後新增美術：**Claude Sonnet 5.6 畫 SVG 再轉 PNG**（見 §7.6） | rig 一套部件可做所有動作、換調色盤即得黑企鵝；新增的帽子、敵人、BOSS、圖塊、背景、頭像、插圖都由 Sonnet 5.6 產生（先前的 Gemini 圖照舊使用） |
| 音效 | jsfxr 生成音效 + 免授權 BGM | 先求有，再求好 |
| 測試 | Vitest（邏輯）、Playwright（冒煙測試） | |
| 部署 | GitHub Pages + GitHub Actions | 免費 |

### 7.1 資料夾結構（預定）

```
src/
  main.tsx / App.tsx
  bridge/EventBus.ts          # React <-> Phaser 事件
  store/                      # zustand：progress、settings、session
  ui/                         # React 元件：Title、HUD、Dialog、Pause、WorldMap、CharacterSelect、Cutscene
  game/
    PhaserGame.tsx            # 掛載 Phaser 的 React 元件
    config.ts
    scenes/                   # Boot、Preload、Level、Boss、FinalShooter
    art/                      # penguinRig、palettes、hats、tiles（P1–P4 程式繪製素材）+ 圖片載入邏輯
    entities/                 # Player、enemies/、bosses/、items/
    abilities/                # 每個能力一個檔案 + registry
    systems/                  # input、camera、damage、checkpoint
    levels/                   # Tiled .tmj + 關卡 metadata
  story/                      # 劇情腳本 JSON
  dev/                        # 角色動作預覽頁、關卡快速跳轉
public/art/                   # 美術圖（角色、敵人、圖塊、背景、頭像、插圖）
docs/ART_PROMPTS.md           # 美術規格（共用風格前綴 + 每張圖一個條目）
```

### 7.2 角色動畫做法
1. 把企鵝拆成部件：身體、肚子、左右翅膀、左右腳、眼睛（多種表情）、喙（開/合）、腮紅、帽子、徽章、（黑企鵝）領巾
2. 每個部件是一段參數化 SVG，讀取調色盤上色 → 轉成 Phaser 貼圖
3. 用 Container 組合部件，以「關鍵影格資料」驅動各部件位移/旋轉/縮放
4. 動作清單：`idle` `walk` `run` `jump` `fall` `flap` `slide` `crouch` `lasso` `hatFull` `swallow` `spit` `hurt` `swim` `cheer` `idea` `victory` `dead`，再加各能力的攻擊動作
5. 維持執行時組裝，不烘焙成 spritesheet（rig 每幀 CPU 約 0.005ms，烘焙反而多吃貼圖記憶體）

實作位置（P1）：部件在 `src/game/art/penguinParts.ts`、調色盤 `palettes.ts`、關鍵影格 `animations.ts`、組裝與播放 `PenguinRig.ts`。
新帽子用 `registerHat(key, art)` 註冊（需在 `loadPenguinTextures` 之前）。開發預覽頁：`?dev=character`。

### 7.3 玩家移動（P2）

- `entities/Player.ts`：Zone 碰撞盒（18×30，蹲下/滑行 18×18，腳底固定）+ `PenguinRig` 外觀；重力由 Player 自己施加。狀態：idle / walk / run / jump / fall / flap / crouch / slide / swim / hurt。
- `entities/playerTuning.ts`：所有手感數值；`?dev=tuning` 進入測試關卡並可用右側面板即時調整（`R` 重生、`H` 測試受傷）。
- `systems/input.ts`：鍵盤 + 手把 → 抽象指令（`commandState.ts` 為不依賴 Phaser 的純邏輯）。
- 斜坡：Arcade 沒有斜面，用 4px 寬的階梯碰撞 + 下坡貼地（`snapDown`）模擬；單向平台為 8px 厚的靜態體（只擋上方），按住 ↓ + 跳可穿過。
- 測試關卡改用 Tiled 製作（`public/levels/test.tmj`，見 §7.7）；`art/tiles.ts` 的圖塊是程式繪製的 stand-in，已輸出成 `public/art/tilesets/snow.png`（現在只在 Tiled 裡編輯用；遊戲中的地形由 `art/terrain.ts` 依圖塊種類畫成高解析）。
- `systems/camera.ts`：鏡頭只在玩家走出中央視窗（`cameraHalfW/H`）時才移動，原地轉身不會動；重生時直接切換。
### 7.4 套索與能力（P3）

- **帽子狀態機** `abilities/hatState.ts`（純邏輯）：`none → full（套索收進帽子）→ ability（↓ 吸收）`；`full` 按 X 吐星星回 `none`；`ability` 受傷 → 帽子彈飛（`hatLost` 事件）、按 C 丟棄（不產生可撿的帽子）。帽子鼓鼓時受傷不會失去收著的東西，也不能蹲 / 滑行（↓ 是吸收）。
- **套索** `systems/lasso.ts`（純邏輯）：甩出 → 命中 `Grabbable`（`grabbable === true`）→ 拉回 → 收進帽子；射程 96px（約 6 格）、撞牆會收回。甩出期間鎖定面向。數值在 `playerTuning.ts`「套索與帽子」。
- **能力** `abilities/`：`types.ts` 定義 `Ability`（id、名稱、hatKey、冷卻、傷害、onActivate/onHold/onRelease/update）；能力是無狀態資料物件，執行期狀態放在玩家持有的 `AbilityRuntime`。新增能力＝寫一個檔案 + `registry.ts` 註冊一行 + `art/abilityHats.ts` 註冊帽子造型。能力檔只可 `import type` Phaser（讓 Vitest 能在 node 載入）。
  - 火焰帽：按住前方噴火；空中按 = 火焰衝刺 0.28 秒。
  - 冰晶帽：按一下吹冰息，範圍內敵人被凍成 `IceBlock`（可站、側面走 / 跑 / 滑撞到會被踢出去滑行並撞傷敵人、7 秒後融化）。
- **目標介面** `entities/targets.ts`：`HitTarget`（可被打）、`Grabbable`（可被套）、`PlayerLink`（關卡把敵人清單交給玩家）。`entities/enemies/Enemy.ts`（P4）實作了 `Grabbable`。
- 彈飛的能力帽 `HatPickup`：`hatLostTime`（8 秒）內可撿回，最後 2 秒閃爍，剛彈出 0.6 秒不能撿。
- 測試關卡（`?dev=tuning`）按鍵：X 套索 / 使用能力、↓ 吸收、C 丟棄、H 受傷（掉能力帽）、R 重新開始這一輪（回到第一張地圖、全部重置）。

### 7.5 敵人、戰鬥與 HUD（P4）

- **敵人** `entities/enemies/`：`Enemy.ts` 基底類別（Arcade Sprite + 巡邏轉向 + 受擊 / 死亡掉落 + 套索介面）；`def.grabbable = false` 即「不可套」（刺類敵人用）。W1 四種在 `w1.ts`，用 `createEnemy(kind, ctx, x, feetY)` 生成：海豹寶寶（慢走、掉星星）、跳跳魚（定時從水中躍出、水裡打不到也套不到、掉星星）、火苗雞（瞄準後噴直線火球、`fire`、掉魚乾）、雪球精靈（拋物線雪球、`ice`、掉星星）。火球 / 雪球是 `EnemyProjectile`（自己積分，不用物理）。巡邏判斷的純邏輯在 `enemyLogic.ts`。圖片是 `art/enemyArt.ts` 用 canvas 畫的。
- **傷害** `systems/damage.ts`：`DamageSystem.tryHit(dir)` → 擊退、通知扣血、無敵 1.2 秒（閃爍）；無敵中再被打不會受傷。敵人碰到玩家 / 彈碰到玩家都走 `tryHit`。
- **生命與死亡**：血量 6 格、殘機 3；血量歸零 → `Player.die()`（dead 動畫、關閉碰撞、世界凍結 1.3 秒）→ 殘機 -1 回起點；掉進深淵直接 -1 命。殘機用完 = GAME OVER：數值重置、收集品重新出現，但留在最後一個檢查點（P5）。
- **收集品** `entities/Collectible.ts`：星星（滿 100 顆 +1 命）、魚乾（回 2 格血）；敵人死亡（被打倒，不含冰凍 / 被吸收）會掉一個。
- **狀態** `store/sessionStore.ts`（zustand）：hp、lives、stars、能力名稱、鼓帽，Phaser 寫入、React 讀取；`store/settingsStore.ts`：音量、畫面晃動、減少閃爍、按鍵（P6 已持久化；音量到 P13 才有作用）。
- **UI** `ui/HUD.tsx`（左上血量魚 + 能力帽、右上殘機與星星）、`ui/PauseMenu.tsx`（繼續 / 重新開始 / 回地圖〔只有從世界地圖進入的關卡可用〕/ 設定）。兩者放進 `.game-frame`（貼齊 16:9 畫布的疊層）。Phaser 偵測 Esc / P / 手把 Start 後暫停場景並送 `PauseChanged`；暫停中再按 Esc / P 由 React 監聽，送 `ResumeRequest`；`RestartRequest` 重來。
- 目前掛在 `?dev=tuning`（`LevelScene`，預設關卡 `test`，可用 `&level=` 換）；標題 → 地圖 → 關卡的正式流程見 §7.8（P6）。

### 7.7 關卡系統（P5）

- **地圖**：Tiled `.tmj` 放 `public/levels/`，規範（圖層、物件類型與屬性、圖塊編號）在 [LEVEL_GUIDE.md](LEVEL_GUIDE.md)。`levels/tiled.ts`（純邏輯）把圖層轉成碰撞幾何（`ground` 實心 / 斜坡階梯、`ice`、`oneway`、`water`），把 `entities` 物件圖層轉成敵人、收集品、門、檢查點、終點、出生點清單；寫錯的物件會丟出指名的錯誤。
- **場景** `scenes/LevelScene.ts`：`init({level, spawn, carry})` → 載入 `.tmj`（只在該地圖第一次進入時載）→ 建背景、圖塊圖層、門 / 旗標記 → 載入企鵝貼圖後建玩家與敵人。場景重啟時 class 欄位不會重置，所以 `init()` 要全部歸零。
- **一輪進度** `systems/levelRun.ts`（模組層級單例）：已收走的收集品鍵、檢查點、星星數、時間；過門（`scene.restart({carry:true})`）時保留，重新開始才清掉。血量、殘機、星星、能力帽在 `sessionStore`（能力帽過門時由新的 `Player` 重新戴上）。
- **門**：站在 `door` 矩形內按 ↑ → 鏡頭淡出 → 重啟場景載入 `target` 地圖、出生在 `spawn` 指的 `player_start`。**檢查點**只在同一張地圖有效（其他地圖死亡回到進入點）。**終點**：碰到 `goal` → `Player.celebrate()`（停住、播 victory）→ 1.6 秒後送 `LevelComplete`（`LevelResultData`）→ `ui/LevelResult.tsx` 結算畫面（星星、警徽碎片 1–3、時間；「再玩一次」、「回地圖」）。
- **警徽碎片**：`badge_shard` 物件，`Collectible` 的 `shard` 類型，`sessionStore.shards` 記錄；每關三個、可分散在不同地圖。
- **背景**：漸層打底，`art/bg/<組名>_far|mid|near.png` 有放才疊上去做視差（0.1 / 0.3 / 0.55）。**美術圖的約定路徑**在 `art/levelArt.ts`，提示詞在 `docs/ART_PROMPTS.md`；缺圖時 console 會有「Failed to process file」，畫面改用色塊佔位。
- 尚未做：`hazard` 圖層（刺類地形）。W2 新增 `grapple_ring`、`minecart`，見 §7.11。P8 新增 `hint`、`ice_wall`、`boss` 物件，見 §7.10。

### 7.8 標題、世界地圖與存檔（P6）

- **畫面流程**：`App.tsx` 依 `store/appStore.ts` 的 `screen`（title / slots / map / level）切換 React 畫面：標題（`ui/TitleScreen.tsx`）→ 選存檔（`SaveSlots.tsx`，3 格，空的開新遊戲、有資料繼續或刪除〔按兩下確認〕）→ 世界地圖（`WorldMap.tsx`）→ 關卡（`LevelScreen.tsx`，內含 HUD / 暫停 / 結算）→ 回世界地圖。標題的「繼續」直接進最近玩過的存檔。開發頁 `?dev=character|tuning|boot` 不受影響（`?dev=boot` 是 P0 的 EventBus 範例）。
- **世界與節點** `game/levels/worlds.ts`（純資料 / 邏輯）：W1–W6 各 3 關 + BOSS = 24 個節點（`w1-1`…`w1-boss`），線性解鎖（前一個節點通關才開）。節點的 `file` 是 `public/levels/<名稱>.tmj`，`null` = 還沒做（地圖上顯示「這一關還在製作中」、不能進入）。**目前只有 W1-1 暫時指到 P5 的 `test` 關卡**，P8 做出正式地圖後換掉（程式內有 TODO）。節點座標用 3 欄 × 2 列蛇形排版自動算出。
- **世界地圖操作**：←→（或 ↑↓）選已解鎖的節點、Enter / Z / 空白 進入、Esc 回標題，也可用滑鼠點。企鵝（`PenguinCanvas`：一個小 Phaser 畫布，背景透明）沿路線走到選取的節點，走路時播 `walk`、到站播 `idle`。通關後回地圖，企鵝會從剛玩的節點走向下一個節點。節點顯示通關（金色）與 3 個警徽碎片（藍色 = 已收集）。
- **存檔** `store/progressStore.ts`（zustand persist → localStorage `penguin-star-progress`，version 2）：`slots` 共 3 格，每格 `SaveSlot`（`store/progressLogic.ts`，純邏輯）：`levels[節點id] = { shards[], bestStars, bestTime{blue,black} }`、`auroraShards[]`、`unlockedCharacters[]`、`flags{}`（劇情旗標，P7 用）。通關時 `LevelResult` 呼叫 `recordClear`：碎片累積、星星取最高、時間取最快（依角色分開，目前依選角分開記）。`activeSlot`（目前遊玩的欄位）不存檔。**改結構時**：調高 `PROGRESS_VERSION` 並在 `migrateProgress` 補舊版轉換；讀檔一律經 `sanitizeSlots`，壞掉的存檔會退回空欄位，不會讓遊戲開不起來。開發頁（沒選存檔）通關不會寫檔。
- **設定** `store/settingsStore.ts`（persist `penguin-star-settings`）：音量、畫面晃動、減少閃爍（受傷無敵期間不閃爍、改固定半透明）、按鍵。按鍵綁定的純邏輯在 `systems/keyBindings.ts`（預設鍵、`KeyboardEvent.code` → Phaser 鍵名、衝突檢查）；`GameInput` 建立時讀取，所以在標題設定改的按鍵於下次進關卡生效。暫停（Esc / P）固定不可改，R / H（開發用重來 / 受傷）為保留鍵；關卡內的暫停選單只有音量 / 畫面晃動 / 減少閃爍，完整設定（含按鍵）在標題畫面。
- 標題畫面的「選擇警長」留到 P12。

### 7.9 劇情系統（P7）

- **腳本** `src/story/scripts/*.json`（`prologue`、`w1_clear`…`w5_clear`、`w6_baron`、`w6_ride`、`ending`），格式與驗證在 `story/schema.ts`：`say{speaker,expression,text}`、`show{character,side,anim}` / `hide` / `playAnim`（舞台上只有 `blue`、`black` 兩隻會動的企鵝）、`camera{x,y,zoom,ms}`（焦點 0–1、倍率、推移時間）、`wait{ms}`、`image{src}`（背景插圖，省略 = 預設夜空）、`setFlag`、`sfx`、`bgm`（`sfx` / `bgm` 先被執行器吐出但不播放，P13 音訊系統才接）。說話者另有 `baron`（海象男爵）、`spirit`（暗霧星靈）與 `narrator`（旁白，沒有頭像與名字）；表情清單在 `EXPRESSIONS`。`story/index.ts` 載入時就驗證全部腳本，寫錯會指名丟錯。
- **執行器** `story/runner.ts`（純邏輯）：`advance(script, cursor)` 從游標執行到下一個 `say` / `wait` / 結尾，途中更新舞台（插圖、演員、鏡頭）。劇本的 `setFlag` 與「看過」旗標在**播完或跳過時一次寫入**目前存檔（`story:<id>`、劇本裡的 flag）；沒選存檔（開發頁）不會寫。
- **UI**：`ui/DialogBox.tsx`（頭像、名字、打字機 30 字/秒；Enter / 空白 / Z / → 或點一下：打字中 = 整句顯示，打完 = 下一句）、`ui/CutscenePlayer.tsx`（插圖背景 + `PenguinCanvas` 演員 + CSS 鏡頭推移；右上「跳過」或 Esc 跳過整段）。放在 `.game-frame` 內蓋滿畫面。
- **觸發**（`story/index.ts` 的 `pendingStory`）：進世界地圖時檢查——存檔沒看過序章就播序章；已通關 `wN-boss`（N = 1–5）且沒看過 `wN_clear` 就播該世界的通關劇情；一次一段。W6 的 `w6_baron`、`w6_ride` 在關卡中途播、`ending` 打倒最終 BOSS 回地圖才播（§7.15）。**世界地圖左上「劇情回顧」**（`ui/StoryReplay.tsx`）列出這個存檔看過的劇情，點一下重看（設定在標題畫面沒有存檔欄位，所以重看放在地圖）。
- **開發頁** `?dev=story`：挑任一段直接播。
- **美術**：頭像 `public/art/portraits/<角色>_<表情>.png`（10 張）、過場插圖 `public/art/story/<名稱>.png`，提示詞在 `docs/ART_PROMPTS.md` §5、§6、§21.1；缺圖時頭像顯示名字第一個字、背景用預設夜空。
- 尚未做：W1 BOSS 本身（P8）所以目前只能用開發頁或改存檔驗證 `w1_clear` 觸發。

### 7.10 W1 完整內容與 BOSS 戰（P8）

- **W1 地圖**：`scripts/gen_w1_levels.mjs` 產生（規則見 LEVEL_GUIDE「多房間關卡」），世界地圖節點指到每關的第一張地圖。每關 3 個警徽碎片分散在不同路線。
  ```
  W1-1  起點 ─┬─ 洞穴（碎片 3）──────────┬→ 終點
              └─ 雲上平台（碎片 2）──────┘   掉下去 → 走門繞回岔路
  W1-2  起點 ─┬─ 寶物房（碎片 2）─┬→ 大廳 ─┬─ 火苗雞的窩 → 燒冰牆（碎片 3）→ 終點
              └───────────────────┘        └─ 小頭目 ─────────────────────→ 終點（高台）
  W1-3  起點 ─┬─ 冰窟 ─┬→ 小頭目 → 終點（冰牆小屋：碎片 3）
              │   ↑    └→ 繞回起點附近
              │  密室（碎片 2）
              │   ↑
              └─ 高塔 ─→ 塔頂 → 終點（高台）
  ```
- **小頭目** `SpriteCaptain.ts`（W1 雪球精靈、W2 仙人掌、W3 海狸、W4 海膽四種外型，招式相同，見 `SKINS`）：血量 6（星星子彈 3 發），丟小雪球（可套）→ 朝玩家連跳兩下；半血後休息變短、連跳三下。沿用一般敵人的圖放大約 2 倍。
- **教學提示**：`hint` 物件（見 LEVEL_GUIDE）。`systems/hints.ts`：`formatHint` 把 `{jump}` 等換成目前按鍵、`shouldShowHint` 查「設定開了 + 這個存檔沒看過」；看過的旗標存在存檔的 `flags['hint:<id>']`（開發頁沒有存檔，只記在記憶體）。`LevelScene.updateHints` 在玩家站進 / 離開提示區時更新 `sessionStore.hint`，React `HUD` 顯示成下方氣泡。設定面板有「教學提示」開關（`settingsStore.tutorialHints`）。
- **冰牆** `entities/IceWall.ts`：實心牆，`HitTarget.burn()`（火焰帽每次噴火 / 衝刺都會呼叫，3 下融化）；一般傷害無效。融化後從碰撞幾何與物理群組移除，鍵記進 `run.collected`（同一輪不再出現）。
- **BOSS 框架** `entities/bosses/`：`BossBase`（繼承 `Enemy`）負責入場演出（從畫面上方掉下來、大名字）、血條（`sessionStore.boss`，React `HUD` 畫在右上）、階段切換（血量過半）、受擊（無擊退、0.5 秒無敵）、擊敗演出（閃爍 + 粒子 + 晃動）→ `onDefeated` → 關卡在地面掉出極光碎片，撿到才過關（`LevelResultData.aurora` → 結算顯示「極光碎片」並 `addAuroraShard`）。BOSS 不能套、不被冰凍。純邏輯（階段、招式順序、冰柱位置）在 `bossLogic.ts`（有測試）。BOSS 關死亡會從頭重打（縮短入場）。
- **滾雪球大熊** `SnowBear.ts`：血量 10（星星子彈 2 傷害 = 5 發）。三招輪流：①丟小雪球（`SmallSnowball`，**可套**，落地後朝玩家滾；套住後吐星星打 BOSS 是主要輸出方式）②滾大雪球橫越場地（貼地滾，要跳過或站平台）③跳起震地，天花板先閃紅色預告再掉冰柱。血量過半：休息時間 1.3→0.8 秒、雪球 120→175 速度且一次滾兩顆、多丟一顆小雪球、冰柱 3→5 根。場地 `w1_boss.tmj`（一個畫面大，左右牆，兩塊單向平台可躲大雪球）。
- **打磨** `systems/fx.ts` + `LevelScene`：命中停頓（打中敵人 50ms、打中 BOSS 90ms、玩家受傷 70ms；停頓時世界凍結且不取樣輸入，按鍵不會漏）、受傷畫面晃動（沿用「畫面晃動」設定）、粒子（受擊星星、死亡星星 + 煙、冰牆融化、落地雪花、極光碎片光點、畫面飄雪）。
- **美術**：大熊、小雪球、極光碎片的 Gemini 提示詞在 `docs/ART_PROMPTS.md` §9；缺圖時用簡單形狀補位（`art/bossArt.ts`）。**BOSS 相關項目要等圖放好並實際載入驗證才打勾。**

### 7.11 其餘 6 種能力（P9）

- **能力**（`abilities/`，各一個檔 + `registry.ts` 註冊）：雷電帽（按一下身邊放電）、神槍手帽（點 = 軟木塞，按住 0.6 秒再放 = 蓄力彈傷害 ×2）、旋風帽（按住旋轉打身邊、空中緩升最多 1.5 秒、落地恢復）、工地帽（0.2 秒後鎚下，傷害 3）、炸彈帽（拋物線炸彈，爆炸半徑 36）、雨傘帽（按住舉傘擋頭頂來的石頭與彈、空中緩降）。`Ability` 新增 `description` / `controls`（圖鑑用）、`anim` / `holdAnim`（攻擊動作，`animations.ts` 新增 `zap aim spin smash throw guard`）；`onRelease` 多一個 `cancelled` 參數（受傷 / 入水 / 換帽時不該再發動，例如神槍手不會亂射）。
- **玩家掛勾**（`AbilityHost`）：`limitVy`（限制垂直速度：負 = 上升、正 = 緩降）、`raiseShield`、`launch`（射彈，`entities/PlayerProjectile.ts`：軟木塞 / 炸彈，命中、撞牆或時間到結束，`blast` 有設就爆炸）。`HitTarget.interact(kind)`（`zap | cork | smash | blast | gust`）讓機關對能力作出反應，火焰仍走 `burn()`。
- **來源敵人** `entities/enemies/foes.ts`（`createEnemy` 在 `enemies/index.ts` 合併 W1 與這 6 種）：電電鰻（兩側電弧）→ 雷電、仙人掌槍手（站著射軟木塞）→ 神槍手、旋風蝙蝠（飄浮）→ 旋風、海狸工頭（3 血、近距離衝刺）→ 工地、炸彈螃蟹（拋炸彈）→ 炸彈、傘傘水母（飄浮）→ 雨傘。敵人世界（W2–W4）在 P10 做。從頭頂落下的敵彈（`EnemyProjectile`）會被舉著的雨傘擋掉。
- **關卡機關** `entities/mechanisms.ts`，物件規範見 LEVEL_GUIDE：`switch`（電力 / 標靶）+ `gate`（同 `id` 打開，過門回來仍是開的）、`stake`（工地帽）、`cracked_wall`（炸彈）、`fan`（旋風吹動 7 秒，氣流柱把玩家往上推）、`rock_fall`（定時落石，雨傘可擋）。外觀是補位形狀（§12 提示詞待補）。工地帽只做「木樁」，沒做會讓人掉下去的硬地板。
- **能力圖鑑**：暫停選單「能力圖鑑」（`ui/AbilityCodex.tsx`）。取得過的能力記在存檔旗標 `ability:<id>`（`systems/codex.ts`），沒取得過顯示「？？？」。
- **開發頁** `?dev=abilities`：能力測試場 `public/levels/ability_test.tmj`（`scripts/gen_w1_levels.mjs` 產生），由左到右六站各有來源敵人 + 該能力的機關，面板可一鍵換上任何能力。
- **美術**：6 頂帽子（§10）與 6 隻敵人（§11）的 Gemini 提示詞已寫好、`process_art.py` 已收；缺圖用補位形狀。**帽子造型要等圖放好並載入驗證才打勾。**

### 7.6 美術資源流程（Claude Sonnet 5.6）

- **範圍**：P4 之後新增的所有美術圖（角色、敵人、BOSS、能力帽、圖塊、背景視差、頭像、過場插圖、UI 圖示、標題圖）一律由 Claude Sonnet 5.6 寫 SVG 原稿（`art_src/svg/`），用 `scripts/render_svg.py` 轉 PNG；先前的 Gemini 圖照舊使用。P1–P4 已完成的程式繪製素材（`PenguinRig` 部件、`art/tiles.ts`、`art/enemyArt.ts`）維持現狀，是否替換為 Gemini 圖列在 ROADMAP「待決定事項」。企鵝與 W1 敵人已決定換：企鵝**逐部件**換圖（`art/geminiParts.ts` 的 `PART_LAYOUT` 指定每張圖的寬度與軸心，缺圖用 SVG 版；肚子併入身體圖），敵人與掉落物每個一張（`enemyArt.ts` 的 `ENEMY_ART`，缺圖用 canvas 版）；原圖放 `art_src/`，`scripts/process_art.py` 去背裁邊。
- **分工**：Claude 在 `docs/ART_PROMPTS.md` 寫條目、畫 SVG、轉檔並寫好載入邏輯，使用者不需要另外生圖。
- **提示詞檔結構**：最上方是「共用風格前綴」（畫風、線條、配色、光源、視角，沿用 §2 的外型規格與 `#3A2A20` 深棕描邊風格），每張圖的提示詞都完整帶入以維持一致；之後每張圖一個條目（名稱與用途、路徑與檔名、尺寸、是否透明、提示詞、生成後檢查重點）。
- **技術限制**：Sonnet 不能直接輸出點陣圖，所以走 SVG；轉出的 PNG 鋪純洋紅底（`#FF00FF`），由 `scripts/process_art.py` 去背裁邊。
- **原創性**：提示詞不得提到現有商業遊戲或角色的名稱，也不模仿其特定造型。
- **驗收**：圖沒放進去並實際載入驗證前，對應的 ROADMAP 項目不打勾；圖到之前程式端可用單色幾何形狀佔位並標 `TODO`。

### 7.11 W2 仙人掌峽谷（P10）
- **地圖屬性 `tileset`**：圖塊集名稱（`art/levelArt.ts` 的 `tilesetKey/tilesetPath`），W2 用 `desert`（順序與 `snow` 相同）；`LevelScene.preload` 在讀完地圖後才排入對應圖塊集與背景。
- **套索盪勾環** `systems/swing.ts`（純邏輯、有單元測試）＋ `Player.grabRing/updateSwing`：沒戴能力帽時按 X，範圍內有 `grapple_ring` 就掛上，鐘擺（重力＝玩家重力、← → 推擺、阻尼、最大擺角）；跳／X／↓ 或撞牆撞頭鬆手，沿切線飛出並補滿拍翅。`PlayerLink.rings()` 提供位置。
- **礦車** `entities/MineCart.ts`：Arcade 的 immovable 單向平台（只擋上方）自己用速度前進，玩家站上去就出發、到終點停、2.5 秒沒人再退回；`LevelScene.updateWorld` 等玩家整個人站上去才發車，之後由 Arcade 碰撞的摩擦力帶著玩家走；玩家重生時全部歸位。
- **禿鷹** `enemies/w2.ts`：空中左右巡邏，玩家在下方 110px 內就俯衝到玩家當時的位置，再飛回原高度（冷卻 1.6 秒）；可套、無能力。
- **響尾蛇鏢客** `bosses/Rattlesnake.ts`（10 血，三招輪流：飛鏢扇形＋丟滾草球 → 低身衝撞穿過場地 → 地面尖刺；過半血第二階段：休息變短、飛鏢 3→5、衝撞 210→290、尖刺 3→5、滾草球 1→2）。和大熊一樣靠套住滾草球吐成星星打 BOSS；滾草球沿用 `SmallSnowball` 類別。
- **關卡**：`scripts/gen_w2_levels.mjs` 產生，每關 3 個碎片分散在不同路線，碎片 3 要能力（炸彈炸裂牆 / 神槍手射標靶）。
  ```
  W2-1 礦車、套索盪勾環
    w2_1 ─┬─（地面的門）→ w2_1_mine  三層礦坑（裂牆後：碎片 3）─┬→ w2_1_end 終點
          └─（高台的門）→ w2_1_ridge 勾環峽谷（碎片 2）─────────┘
                            └ 掉到谷底 → 走門繞回 w2_1

  W2-2 往上爬的勾環、標靶開關、小頭目
    w2_2 ─┬─（高台的門）→ w2_2_cliff  勾環崖壁（碎片 2）─┐
          └─（地面的門）→ w2_2_tunnel 地下軌道 ──────────┴→ w2_2_camp 營地
    營地 ─┬→ 射標靶開閘門（碎片 3）──→ w2_2_end 地面
          └→ w2_2_boss 仙人掌隊長 ──→ w2_2_end 高台

  W2-3 礦坑迷宮與石柱塔
    w2_3 ─┬─（地面的門）→ w2_3_mine 大礦坑 ─┬→ w2_3_boss 小頭目 → w2_3_end 地面（裂牆：碎片 3）
          │                               └→ 左邊的門：繞回 w2_3 中段（單向）
          └─（高台的門）→ w2_3_spire 石柱塔 ─┬→ 塔頂 → w2_3_end 高台
                                           └→ 塔中間 → w2_3_nest 禿鷹巢（碎片 2）→ 大礦坑深處
  ```
- **美術**：禿鷹、響尾蛇、滾草球、沙漠背景、礦車／勾環目前是補位圖形（desert 圖塊集是 `scripts/gen_desert_tileset.py` 調色出的 stand-in），Gemini 提示詞見 `ART_PROMPTS.md` §13–14。

### 7.12 W3 極光森林（P10）
- **地圖屬性** `tileset`／`background` 用 `forest`；新增地圖屬性 **`dark`**（整數百分比 0–100，預設 0）：黑暗程度。
- **風區** `wind`（`entities/forestObjects.ts` 的 `WindZone` ＋ `systems/forest.ts` 的 `gustState`）：矩形、`dir` = 1 往右吹 / -1 往左吹。陣風「吹 2.4 秒、停 1.6 秒」循環，停風最後 0.5 秒先飄落葉預告；風吹時區內玩家每秒被推 62px（`LevelScene.updateWorld` 用 `Player.nudge`，只改 body 位置，不可同時改 zone，否則推力會變兩倍）。每個風區的相位錯開 0.7 秒。
- **藤蔓** `vine`（`Player.updateClimb`）：16px 寬的矩形，`PlayerLink.vines()` 提供。中心在藤蔓內、按住 ↑ 就抓住（沒在甩套索 / 衝刺時），↑ ↓ 上下爬（`climbSpeed` 75）、身體自動吸到藤蔓正中央；只按 ← → 走開、跳 = 往旁／往上跳開（補滿拍翅）；爬到頂端（中心超過藤蔓頂 6px）自動翻上去（`climbHop` × 起跳速度）；腳碰到地面按 ↓ 放手。放手後 0.25 秒內不會再抓。**設計準則**：藤蔓底端接地面、頂端放一格單向平台（翻上去落在平台上再走上實心台），見 `scripts/gen_w3_levels.mjs` 的 `vineWall`；藤蔓不要嵌進地形裡。
- **黑暗與燈籠**：`dark > 0` 的地圖蓋一層黑色遮罩（`Darkness`，RenderTexture，每幀重畫），只在光源周圍挖出柔邊的洞：玩家 52px（戴火焰帽 112px）、亮著的 `lantern` 104px。燈籠碰到就點亮、同一輪一直亮著（鍵記進 `run.collected`）。BOSS 場地不黑。
- **刺刺毛蟲** `spikyCaterpillar`（`enemies/w3.ts`）：慢慢爬、3 滴血、**不能套**（帶刺），用星星子彈或能力打倒。旋風蝙蝠、海狸工頭是 P9 的能力來源敵人，W3 直接拿來放。
- **貓頭鷹魔術師** `owlMagician`（`bosses/OwlMagician.ts`，10 血，三招輪流：魔術牌扇形＋變出可套的魔法球 → 消失、地上預告圈後從頭頂俯衝砸下（消失期間打不到也不傷人）→ 羽毛雨從天花板落下；過半血第二階段：休息 1.2→0.75 秒、魔術牌 3→5、俯衝 330→440、羽毛 5→8、魔法球 1→2）。和前兩隻 BOSS 一樣靠套住魔法球、吐成星星打牠；`SmallSnowball` 類別沿用。
- **關卡**：`scripts/gen_w3_levels.mjs` 產生，每關 3 個碎片分散在不同路線，碎片 3 要能力（工地帽打木樁 / 火焰燒冰牆）。
  ```
  W3-1 藤蔓與強風
    w3_1 ─┬─（地面的門）→ w3_1_hollow 大樹洞，沿藤蔓往上爬（木樁後：碎片 3）─┬→ w3_1_end 終點
          └─（藤蔓上的門）→ w3_1_canopy 起風的樹冠（碎片 2）─────────────────┘
                               └ 掉下去 → 走門繞回 w3_1

  W3-2 黑暗迷宮，帶火回來燒冰牆
    w3_2 ─┬─（地面的門）→ w3_2_maze 黑暗迷宮 ─┬→ 右下：w3_2_boss 海狸大隊長 → w3_2_end 高台
          │        ↑                         └→ 左下：w3_2_den 火苗雞窩（碎片 2）
          │        └──────── 帶著火焰帽繞回來（單向）────┘
          └─（冰牆後面的門）→ w3_2_shrine 螢光祠堂（碎片 3）→ w3_2_end 地面

  W3-3 兩條路在森林之心會合，再分開
    w3_3 ─┬─（藤蔓上的門）→ w3_3_canopy 風暴樹冠（碎片 2）─┐            ┌→ 往上爬 ─────→ w3_3_end 高台
          └─（地面的門）→ w3_3_cavern 樹根地道 ────────────┴→ w3_3_heart ┴→ w3_3_boss 頭目 → w3_3_end 地面
               ↑            └→ 左邊的門：繞回 w3_3（單向）     森林之心（木樁後：碎片 3）
               └ 從樹冠掉下去也會繞回來
  ```
- **美術**：毛蟲、貓頭鷹、魔法球、藤蔓、燈籠、森林背景目前是補位圖形（forest 圖塊集是 `scripts/gen_forest_tileset.py` 調色出的 stand-in），Gemini 提示詞見 `ART_PROMPTS.md` §15–16。

### 7.13 W4 珊瑚冰宮（P10）
- **地圖屬性** `tileset` = `coral`、`background` = `reef`。游泳沿用 P2 的 `water` 圖層（水中 ← → 游、↑/跳 上浮、↓ 下潛，游出水面自動躍起）。
- **水流** `current`（`entities/oceanObjects.ts` 的 `CurrentZone`）：矩形、`dir` = `left/right/up/down`。**只推水中的玩家**（中心點在水裡），每秒 70px（`systems/ocean.ts` 的 `CURRENT_SPEED`），用 `Player.nudge(dx, dy)` 套用；畫面上是往流向漂的小氣泡。順流省力、逆流要多游；向上的水流可當電梯。
- **潮汐** `tide`（`TideZone` ＋ `systems/ocean.ts` 的 `tideLevel` / `tideSurface`）：矩形 = 高潮時的水體（頂 = 高潮水面、底 = 水底），`drop` = 低潮時水面降低幾格（可等於水深 = 完全退乾），`phase` = 錯開秒數。週期 10 秒：高潮停 3 → 退潮 2 → 低潮停 3 → 漲潮 2。水體矩形放進 `geo.water`（玩家與 `Water` 都讀同一份），每幀改它的 y/h；水退下去後在高潮線留一道淡水痕。**設計準則**：盆地挖空、水面和兩側地面齊平；豎井（潮汐電梯）井底低潮是乾的，漲潮時游上去，要在退潮前（約 5 秒內）爬到頂，頂端放和高潮水面齊平的高台。
- **刺刺海膽** `spikyUrchin`（`enemies/w4.ts`）：貼著地面慢慢滾、3 滴血、**不能套**。電電鰻、傘傘水母是 P9 的能力來源敵人，W4 直接拿來放（鰻在海底、水母飄在水中）。
- **鮟鱇燈籠王** `anglerKing`（`bosses/AnglerKing.ts`，10 血，懸浮在場地裡，三招輪流：頭上燈籠射光球扇形＋變出可套的河豚球 → 鎖定玩家高度、先畫一條預告線再橫衝過場地 → 地面先有預告圈再噴氣泡柱；過半血第二階段：休息 1.2→0.75 秒、光球 3→5、衝撞 220→300、氣泡柱 3→5、河豚球 1→2）。和前面的 BOSS 一樣靠套住河豚球、吐成星星打牠。
- **關卡**：`scripts/gen_w4_levels.mjs` 產生，每關 3 個碎片分散在不同路線，碎片 3 要能力（雷電開閘門 / 火焰燒冰牆）。
  ```
  W4-1 游泳與水流，門藏在海底
    w4_1 ─┬─（礁山頂的門）→ w4_1_reef   逆流礁湖（碎片 2）─┬→ w4_1_end 終點（電力閘門：碎片 3）
          └─（海底隧道裡的門）→ w4_1_grotto 水下洞窟 ──────┘

  W4-2 潮汐升降與潮汐電梯
    w4_2 ─┬─（高台的門）→ w4_2_tidal  三片潮汐盆地（碎片 2）────┐
          └─（地面的門）→ w4_2_cellar 漲潮地窖（冰牆後：碎片 3）┴→ w4_2_well 潮汐井
    潮汐井 ─┬→ 搭漲潮上到井口 ─────→ w4_2_end 高台
            └→ w4_2_boss 海膽隊長 ─→ w4_2_end 地面

  W4-3 水流迷宮與冰宮塔
    w4_3 ─┬─（地面的門）→ w4_3_rapids 水流迷宮 ─┬→ w4_3_boss 小頭目 → w4_3_end 地面（冰牆：碎片 3）
          │                                   └→ 左邊的門：繞回 w4_3 中段（單向）
          └─（高台的門）→ w4_3_spire 冰宮塔 ─┬→ 塔頂 → w4_3_end 高台
                                           └→ 塔中間 → w4_3_room 珍珠房（碎片 2）→ 水流迷宮深處
  ```
- **美術**：海膽、鮟鱇王、河豚球、礁岩背景為 Gemini 圖（`ART_PROMPTS.md` §17–18）；coral 圖塊集仍是 `scripts/gen_coral_tileset.py` 調色出的 stand-in，實際地形由 `art/terrain.ts` 繪製。

### 7.14 W5 雲端鐘塔（P10）
- **地圖屬性** `tileset` = `clock`、`background` = `tower`。關卡是垂直的塔：每段升降齒輪 + 平台把人往上送，沒有新的移動手感，靠機關帶動。
- **齒輪平台** `gear_platform`（`entities/clockObjects.ts` 的 `GearPlatform` ＋ `systems/clock.ts`）：矩形 = 起點的平台（8px 厚的單向板，只擋上方，和礦車同一個物理群組）；`dx` / `dy` = 走到另一端的格數（可為負）；`phase` = 錯開秒數。每秒 48px，兩端各停 1.2 秒，走完去 + 回為一圈；每幀用「目標位置 − 現在位置」換算速度，站在上面的人由 Arcade 帶著走。水平的拿來過深淵，垂直的當電梯。**設計準則**：起點和終點的平台都要貼著地面或平台邊（沒有縫），平台走過的路徑與上方 2 格（站人的空間）不能有地形（`tiled.test.ts` 逐點檢查）。
- **時間開關／時間閘門** `time_switch` / `time_gate`（`TimeSwitch`、`TimeGate`）：開關是 1×1 格的紅色按鈕，玩家踩到就讓同 id 的閘門開 `secs` 秒（預設 8）並重新倒數，上方有倒數圓環；閘門平常是實心地形（黃銅欄杆 + 小鐘面），開著時半透明、最後 2 秒閃爍。**門裡有人不會關**（等人離開再關，`gateOpen`），重生時所有開關歸零。**不需要任何能力**，所以路線檢查把時間閘門當成可通過。**設計準則**：閘門一定要把通道塞滿——上面有天花板、下面有地面，否則玩家拍翅膀就飛過去了（`tiled.test.ts` 檢查閘門上下都是地形）；兩邊都放同 id 的開關，從另一邊回來也開得了；開關到閘門的路要在 `secs` 內走得完（含等升降齒輪的時間）。
- **發條海鷗** `clockGull`（`enemies/w5.ts`）：空中左右來回飛、上下起伏，套得住（沒有能力），2 滴血。**齒輪兵** `gearSoldier`：平常慢慢巡邏，玩家出現在前方 110px、同一層就蓄力 0.35 秒（變橘色）再猛衝最多 0.8 秒，撞牆或前面是懸崖就停；3 滴血、**不能套**。
- **機械布穀鳥** `mechanicalCuckoo`（`bosses/MechanicalCuckoo.ts`，10 血，懸浮在場地裡，三招輪流：嘴巴射出音符扇形＋變出可套的齒輪球 → 鎖定玩家高度、先畫一條預告線再橫衝過場地 → 左右牆縫各滾出齒輪貼地滾過來，要跳過去；過半血第二階段：休息 1.2→0.75 秒、音符 3→5、俯衝 230→310、每邊滾 1→2 顆齒輪、齒輪球 1→2）。和前面的 BOSS 一樣靠套住齒輪球、吐成星星打牠。小頭目 `clockCaptain`（齒輪隊長）沿用 `SpriteCaptain`，外型是放大的齒輪兵、丟齒輪球。
- **關卡**：`scripts/gen_w5_levels.mjs` 產生，每關 3 個碎片分散在不同路線，碎片 3 要能力（炸彈帽炸裂牆 / 火焰帽燒冰牆 / 雷電開電力閘門）。
  ```
  W5-1 齒輪平台入門
    w5_1 ─┬─（地面的門）→ w5_1_gears 齒輪機房（兩片接力的水平齒輪、升降齒輪上壁龕：碎片 2）─┐
          └─（高台的門，要搭升降齒輪）→ w5_1_climb 升降塔 ─────────────────────────────────┴→ w5_1_end（裂牆：碎片 3）

  W5-2 時間開關與時間閘門
    w5_2 ─┬─（地面的門）→ w5_2_vault 時間金庫（兩道閘門：碎片 2）────┐
          └─（高台的門）→ w5_2_wheel 大齒輪塔（頂端時間閘門）──────────┴→ w5_2_foundry 鑄造廠 ─┬→ w5_2_boss 齒輪隊長 → w5_2_end 地面
                                                                                              └→ 搭升降齒輪、過時間閘門 → w5_2_end 高台（冰牆：碎片 3）

  W5-3 鐘塔頂的綜合挑戰
    w5_3 ─┬─（地面的門，要先過時間閘門）→ w5_3_cogs 齒輪迷宮 ─┬→ w5_3_boss 齒輪隊長 → w5_3_end 地面（電力閘門：碎片 3）
          │                                                  └→ w5_3_nook 壁龕（時間閘門：碎片 2）
          └─（高台的門）→ w5_3_belfry 鐘樓（四段升降齒輪 + 時間閘門）→ w5_3_end 高台
  ```
- **美術**：發條海鷗（SVG 版）、齒輪兵、機械布穀鳥、齒輪球、鐘塔背景已載入驗證（`ART_PROMPTS.md` §19–20）。`clock.png` 是 `scripts/gen_clock_tileset.py` 調色出的 stand-in，實際地形由 `art/terrain.ts` 的 `clock` 主題繪製。

### 7.15 W6 暴風要塞與最終章（P11）

- **關卡** `scripts/gen_w6_levels.mjs`：`w6_1`、`w6_2`、`w6_3` 多房間關卡（主線上有能力謎題，需要的能力在同一關拿得到）、`w6_boss`、`w6_final`。`tileset`／`background` 都是 `fortress`。
- **精英敵人**：敵人加 `elite: 1` 屬性 → 血量 2 倍、速度 1.4 倍、紫色調。
- **海象男爵** `bosses/BaronTusk.ts`（12 血）：召喚海盜小兵（可套）、衝撞（有預警線，撞牆暈眩）、拋冰錨；半血強化。
- **暗霧星靈** `bosses/MistSpirit.ts`（14 血，最終戰第一階段）：黑霧彈幕＋可套霧球、分身、觸手（偷走能力帽，打中星靈後歸還）。
- **中途劇情**：打倒這兩隻後場景暫停，`ui/Interlude.tsx` 播劇情（男爵 → `w6_final`；星靈 → `FinalShooterScene`），接著同一輪繼續。
- **流星射擊戰** `scenes/FinalShooterScene.ts`（邏輯 `systems/shooter.ts`）：方向鍵飛行、按住動作鍵或跳躍鍵連射；黑霧水晶（30 血）外殼合上時打不到、打開時才扣血，半血後合上時間變短、彈幕變密；招式：瞄準散射、隕石（可打掉）、環狀彈。血量／殘機沿用關卡內的系統，輸了從射擊戰重打。
- **結局**：打碎水晶 → 結算卡「看結局」→ 存檔設 `blackPenguinUnlocked`、解鎖角色 `black`、記通關時間（記在 `w6-boss`）→ 地圖播 `ending` → `ui/Ending.tsx`（片尾名單可略過 → 「黑企鵝加入了！」）。選角見 §4.7。

### 7.16 音訊（P13）

- `systems/audio.ts`：`AudioManager`（Web Audio）。第一次按鍵 / 點擊後才建立 AudioContext；主音量跟著設定的「音量」，底下分 SFX、BGM 兩條匯流排
- 同一音效最多同時 3 個，且有最短間隔（持續型技能每幀呼叫，靠間隔排節奏）
- `systems/sounds.ts`：所有音效的 jsfxr 參數。能力音效名稱 = ability id（`loopSfx` 持續播、`releaseSfx` 放開時播）
- `playBgm(url)`：1 秒交叉淡入淡出、循環
- `systems/music.ts`：曲目對照。標題 / 選存檔、世界地圖、各世界（W4 沿用 W1、W5 沿用 W2）、大 BOSS 房、最終射擊戰、結局過場與片尾各自選曲；劇本裡的 `bgm` 指令目前不使用

---

### 7.17 手機與效能（P14）

- **觸控**：主要輸入是手指的裝置才顯示（`pointer: coarse`）。左下虛擬搖桿（下 = 滑行 / 吸收、上 = 進門，上下要推得比左右深），右下跳 / 動作 / 丟帽，右上暫停。狀態寫在 `systems/touch.ts`，`GameInput` 和鍵盤、手把合併讀取。設定可調不透明度、大小、離邊緣距離。觸控時血條移到左上，教學提示改用按鈕名稱。
- **直式**：蓋「請把手機轉成橫的」，關卡中同時暫停。
- **物件池**：特效粒子、星星子彈、射擊戰的子彈與隕石共用 `systems/pool.ts`（每個場景一份）。
- **低特效模式**：粒子減半，不畫雪花、煙塵、星星拖尾、影子衝刺殘影。
- **載入**：開遊戲時預載敵人、道具、企鵝、頭像、圖塊（清單由 `vite.config.ts` 產生）；背景與劇情圖進場時才載，關卡載入中顯示走路企鵝與進度條。

## 8. 里程碑

詳見 [ROADMAP.md](../ROADMAP.md)。
