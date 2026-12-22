---
name: next
description: 從 ROADMAP.md 找出下一個未完成的項目並開始做，完成並驗證後自動 commit + push。使用者輸入 /next、「下一個」、「下」(單獨一個詞當作指令時)就觸發。
allowed-tools: Edit, Write, Bash(git status:*), Bash(git add:*), Bash(git commit:*), Bash(git push:*), Bash(git diff:*), Bash(git log:*), Bash(git branch:*)
---

# /next — 做 Roadmap 的下一項

觸發詞：`/next`、`下一個`、`下`。

## 步驟

1. 讀 `ROADMAP.md`，找出**第一個**未勾選的 `- [ ]` 項目（依階段 P0 → P15 的順序），確定它屬於哪個階段。
2. 讀 `docs/GAME_DESIGN.md` 中該階段相關章節，並遵守 `CLAUDE.md` 的準則（先說明假設、保持簡約、只動必要之處）。
3. 開工前用一兩句話告訴使用者：「下一項是 P? 的 ○○」，以及本次要做的範圍。
4. 執行該階段在 ROADMAP 裡附的**提示詞**（含「通用前綴」的要求）。階段已部分完成時，只做剩下未勾選的項目。遇到需要美術圖的項目，依下方「美術素材」處理。
5. 完成後：型別檢查（`npm run typecheck`）、`npm run lint`、`npm test`、用瀏覽器實際跑一遍確認「完成條件」。
6. 驗證過的項目把 `[ ]` 改成 `[x]`；設計有變動就同步更新 `GAME_DESIGN.md`。沒驗證的不要勾。
7. **自動 commit + push**（僅在第 5 步全部通過時）：
   - `git status` 確認變動範圍，只加入本次相關的檔案（不要加入 `node_modules`、`dist`、`.env` 等被忽略或含機密的檔案）。
   - `git add` → `git commit`，訊息格式：`P?: <做了什麼>`（簡短一行，必要時附幾行說明），結尾加上 `Co-Authored-By: Claude Sonnet 5.6 <noreply@anthropic.com>`。
   - `git push` 到目前分支的 `origin`；若分支尚無上游，用 `git push -u origin <branch>`。
   - 不要 `--force`、不要 `--no-verify`；hook 失敗就修好再重新 commit。
   - 型別檢查／lint／測試任一失敗、或項目沒驗證完 → **不要 commit、不要 push**，回報失敗內容。
   - push 失敗（例如遠端有新提交、認證問題）就如實回報，不要自行 pull/rebase 或強推。
8. 簡短回報：做了什麼、驗證結果、commit hash、push 結果、下一個項目是什麼。

## 美術素材（一律由 Claude Sonnet 5.6 產生，不走 Gemini）

所有新增美術圖（角色、敵人、能力帽、地形／背景、道具、UI 圖示、標題圖等）都由 Claude Sonnet 5.6 自己畫，不要停下來請使用者去別處生圖。Sonnet 不能直接輸出點陣圖，做法是**寫 SVG 原稿再轉成 PNG**。目前對話不是 Sonnet 5.6 時，用 Agent 工具（`model: "sonnet"`）畫圖。

1. 在 `docs/ART_PROMPTS.md` 新增（沒有就建立）該項目的條目：用途、存放路徑與檔名、遊戲內尺寸、造型描述、檢查重點。
2. SVG 原稿放 `art_src/svg/<enemies|bg|…>/<檔名>.svg`，根元素要有整數的 `width`／`height`。
3. 風格照 `ART_PROMPTS.md`「共用風格前綴」：深棕粗描邊、兩階明暗、左上光源、無漸層。全部原創。
4. 轉檔：`python scripts/render_svg.py <原稿.svg> art_src/<類別>/<檔名>.png`（不需去背的遠景加 `--opaque`），再跑 `python scripts/process_art.py <名稱>`。
5. 實際打開圖檢查（輪廓、朝向、縮到遊戲尺寸還看不看得出來），再到瀏覽器載入驗證，通過才勾 `[x]`。
6. 已經放好的 Gemini 圖照舊使用，不回頭重畫。
7. SVG 原稿、PNG、`docs/ART_PROMPTS.md` 一起 commit + push。

## 注意

- 一次只做一個階段（或階段內剩餘項目），不要連著做下一個階段。
- 全部勾完就告訴使用者 Roadmap 已完成，並列出「待決定事項」。
- 階段提示詞要求使用者確認的地方（例如 P13 的 BGM 挑選、P14 的上線／部署設定、P15 的設計細節）要停下來問，不要自行決定。
- **檔案自動儲存**：所有程式碼、`ROADMAP.md`、`GAME_DESIGN.md` 的修改都直接用 Edit/Write 寫入磁碟，改完就是已存檔，不要只在回覆裡貼程式碼、也不要留下需要使用者手動儲存或確認的草稿。
- 每次 `/next` 結束時，工作目錄應該是乾淨的（改動都已 commit 並 push）；若因驗證失敗而未提交，要明講有哪些檔案還沒提交。
