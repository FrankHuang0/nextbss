# 本機「AI 團隊工作儀表板」建置說明書

> **給同仁**：把這份檔案整份交給你的 AI（例如 GitHub Copilot 桌面 App），再貼上這句話：
>
> 「請照這份說明書，在我的電腦建一套 AI 團隊工作儀表板。先提出你的規劃和需要我（或 IT）準備的東西，我核准後再動工。每做完一個階段，就照『驗收清單』測一次給我看。」
>
> 安裝軟體（Python、MongoDB）如果公司電腦有限制，請找 IT 協助。
>
> **給 AI**：以下是需求規格。技術細節（檔名、程式結構）可自行決定，但功能、資料欄位、狀態流程與驗收項目必須符合。使用者是沒有資訊背景的業務同仁：回覆要短、用繁體中文、一次只問一件事；能自己決定的小事不要問。

---

## 1. 要做出什麼

一個只在本機開啟的網頁看板（`http://localhost:8080`），顯示「AI 團隊」所有工作的狀態，並提供一支命令列工具（CLI）讓 AI 讀寫工作。

- **AI 團隊**：1 位「總管理者」（foreman）＋ 數個小組，每組 1 位「小組長」（例如 `A-lead`）與 0～多位組員（例如 `A-w01`）。
- **指揮鏈**：使用者只對總管下指令 → 總管派給小組長 → 小組長派給組員 → 完成後一路回報。
- **只有使用者能按「完成」**：AI 做完只能把工作設成「待審核」（review），使用者在網頁按「核准」才變「完成」（done），按「退回」則附原因回到待辦，由總管重新派工。
- **一週一個 Sprint**（Scrum）：每週一自動開新 Sprint，週五寫回顧。
- **資料一律存在本機 MongoDB**；資料一改，網頁 2 秒內自動更新，不用按重新整理。

## 2. 環境與技術

| 項目 | 建議 | 備註 |
|---|---|---|
| 作業系統 | Windows 10/11 | 也可用 macOS，啟動腳本改成 shell |
| 程式語言 | Python 3.11 以上 | 用 `.venv` 虛擬環境，不要裝到系統 |
| 後端 | FastAPI ＋ Uvicorn | 只綁 `127.0.0.1`，不對外開放 |
| 資料庫 | MongoDB Community（本機 `mongodb://127.0.0.1:27017`，資料庫名 `agent_dashboard`） | 無法安裝時，可改用 SQLite 或 JSON 檔，但 API 與 CLI 行為必須相同 |
| 前端 | 單一 HTML ＋ 原生 JavaScript ＋ CSS | 不需要 Node.js 建置流程 |
| 即時更新 | Server-Sent Events（SSE） | 見第 5 節 |

套件只需要：`fastapi`、`uvicorn[standard]`、`pymongo`、`pydantic`。

提供一支啟動腳本（例如 `start.ps1`）：第一次執行時自動建立 `.venv` 並安裝套件，之後直接啟動伺服器。

## 3. 資料結構（MongoDB collections）

### 3.1 `meta`（1 筆）
| 欄位 | 說明 |
|---|---|
| `revision` | 整數。**任何資料異動都 +1**，網頁靠它判斷要不要重抓 |
| `updatedAt` | 最後異動時間 |

### 3.2 `agents`
| 欄位 | 說明 |
|---|---|
| `id` | `foreman`、`A-lead`…、`A-w01`… |
| `name` | 顯示名稱，例如「A 組長」 |
| `group` | 組別代號 `A`～`E`；總管為空 |
| `role` | 負責什麼，一句話 |
| `status` | `idle` 閒置／`working` 工作中／`blocked` 卡關 |
| `statusText` | 正在做什麼，一句話（顯示在人偶對話框） |
| `sessionId` | 對應的 AI 對話 ID（可空） |

### 3.3 `tasks`
| 欄位 | 說明 |
|---|---|
| `id` | `T-001` 起流水號 |
| `title`、`description` | 標題、說明（退回時把原因附加在說明最前面，格式 `[退回修改 日期時間] 原因`） |
| `agentId` | 負責的 agent |
| `status` | `todo` 待辦／`in_progress` 進行中／`review` 待審核／`blocked` 卡關／`done` 完成 |
| `priority` | `P0`～`P3` |
| `size` | `S`／`M`／`L`（燃盡圖用：S=1、M=2、L=3 點） |
| `sprintId` | 所屬 Sprint，例如 `S-2026W49`；`null` 代表在 Product Backlog |
| `rank` | Backlog 排序 |
| `dispatch` | `manual` 只排隊不派工／`queued` 等總管派工／`dispatched` 已派工 |
| `approval` | `pending` 待審／`approved` 已核准／`rejected` 已退回／`executing` 退回後重做中 |
| `approvalNote` | 使用者退回時寫的原因 |
| `result` | 一句話成果 |
| `outputs` | 產出檔路徑或網址（陣列，可多個） |
| `report` | Markdown 報告全文（可空） |
| `createdAt`、`updatedAt` | 時間 |

### 3.4 `activity_logs`
`at`、`agentId`、`action`（例如 派工、送審、核准、退回、回顧轉達）、`taskId`、`message`。網頁顯示最新 50 筆。

### 3.5 `sprints`
| 欄位 | 說明 |
|---|---|
| `id` | `S-<年>W<ISO 週次>`，週一自動建立 |
| `start`、`end` | 週一、週五日期 |
| `goals` | PO 目標陣列：`{id:"G-01", title, po, status: planned/in_progress/achieved}` |
| `retro` | `{good:[], improve:[], try:[]}`，**只附加、不覆蓋** |
| `standups` | 每日站會：`{date, agentId, text}` |

### 3.6 `outcomes`（工作成果）
`id`（`O-<日期>-01`）、`title`、`summary`、`date`、`taskIds`、`outputs`、`goalId`（可空）、`sprintId`。把多件已完成工作彙整成一個成果；已彙整的工作不再出現在「已完成」欄。

## 4. 狀態流程

```
Backlog ──排進 Sprint──▶ 進行中 ──做完──▶ review（待審核）──核准──▶ done ──彙整──▶ 工作成果
                                              └──退回（附原因）──▶ 回到派工佇列重做
```

規則：
1. 網頁「＋新增工作」預設放進 Backlog（`sprintId=null`, `dispatch=manual`）；勾選「交給總管自動派工」時設 `dispatch=queued`。
2. **派工佇列**＝`dispatch=queued` 的工作 ＋ 被退回、等待重做的工作。總管用 `claim` **原子接單**（用 MongoDB 的 `find_one_and_update`，避免兩個 AI 搶到同一張），接單時自動排進本週 Sprint。
3. AI 不能把工作設成 `done`；只有網頁的「核准」按鈕可以。
4. 退回時：`approval=rejected`、`approvalNote=原因`、原因附加到 `description`、重新進入派工佇列。

## 5. 後端 API

全部回傳 JSON。寫入類 API 若設定環境變數 `AGENT_DASHBOARD_WRITE_TOKEN`，需帶 `X-Write-Token` 標頭（預設不設，因為只開本機）。

| 方法 | 路徑 | 用途 |
|---|---|---|
| GET | `/api/health` | 回傳 `ok`、資料庫狀態、`revision`、各 collection 筆數 |
| GET | `/api/state` | 一次回傳看板需要的全部資料（agents、tasks、本週 sprint、outcomes、最新 logs、revision） |
| GET | `/api/events` | **SSE**：伺服器每 1.5 秒檢查 `meta.revision`，有變就推一則事件，網頁收到後重抓 `/api/state` |
| GET | `/api/dispatch/queue` | 派工佇列 |
| POST | `/api/tasks` | 新增工作 |
| PATCH | `/api/tasks/{id}` | 修改工作（狀態、負責人、排進 Sprint 等） |
| POST | `/api/tasks/{id}/claim` | 原子接單 |
| POST | `/api/tasks/{id}/approve` | 核准 → done |
| POST | `/api/tasks/{id}/reject` | 退回，body：`{note}` |
| POST | `/api/tasks/{id}/move-up` | Backlog 往上移一格 |
| GET／PUT | `/api/tasks/{id}/report` | 讀／存 Markdown 報告 |
| DELETE | `/api/tasks/{id}` | 刪除工作 |
| PATCH | `/api/sprints/{id}` | 改 Sprint 目標、附加回顧 |
| POST／PATCH／DELETE | `/api/sprints/{id}/goals[/{goalId}]` | PO 目標增改刪 |
| POST／PATCH | `/api/outcomes[/{id}]` | 新增／修改工作成果 |
| POST／PATCH | `/api/agents[/{id}]` | 新增／更新 agent |
| POST | `/api/logs` | 新增日誌 |
| GET | `/` | 看板網頁 |

每個寫入動作都要：①寫資料 ②`meta.revision` +1 ③必要時寫一筆 `activity_logs`。

## 6. 網頁畫面（「Sprint 駕駛艙」）

由上而下：

1. **頁首**：看板名稱、Sprint 下拉選單（可切到過去週次）、本週日期、資料庫連線燈號（綠＝連線中、紅＝斷線）。
2. **PO 目標卡**：本 Sprint 的目標（G-01…），顯示狀態；點卡片＝只看該目標的成果，再點一次取消。
3. **4 個數字**：本週工作數、已完成、待審核、卡關。
4. **燃盡圖**：依本 Sprint 工作的 size 點數，畫「理想線」與「實際剩餘」。
5. **AI 團隊人偶列**：每個 agent 一個小人偶（可用簡單 SVG 或 emoji），進行中的工作顯示在人偶的**對話框**裡；閒置灰色、工作中亮色、卡關紅框。
6. **本週工作看板**：欄位「待辦／進行中／待審核／已完成」，卡片顯示編號、標題、負責人、大小。「待審核」卡片有 **核准** 與 **退回**（退回要填原因）按鈕；有產出檔的顯示 📄 可點開。
7. **Product Backlog**：未排進 Sprint 的工作，可 ↑ 調整順序、按「排進 Sprint」。
8. **工作成果（Increment）**：成果卡，點開看包含哪些工作與產出；「＋彙整成果」可勾選已完成工作。
9. **回顧（Retro）**：做得好／要改進／下週試試三欄，可直接 ＋ 一句。
10. **派工日誌**：最新 50 筆。

風格：簡潔、字大、對比清楚、手機也能看（不能左右捲動）。不要用紫藍漸層、毛玻璃。

## 7. 命令列工具（CLI）

一支 `dashboard_cli.py`，給 AI 讀寫看板用（AI 不用開網頁）。執行前設 `PYTHONUTF8=1` 以免中文亂碼。所有輸出為 JSON。

| 指令 | 用途 |
|---|---|
| `status` | 連線與各狀態統計 |
| `task-add --title --agent --priority --size --dispatch [--sprint current]` | 新增工作 |
| `queue` | 列出派工佇列 |
| `claim --id` | 原子接單（`claimed=false` 代表別人搶先了） |
| `task-status --id --status [--agent] [--result] [--output 可重複]` | 改狀態；**`--status done` 必須拒絕**，提示改用 review |
| `report-save --id --file` | 存 Markdown 報告 |
| `agent-add／agent-status／agent-remove` | 管理組員與人偶狀態 |
| `log --agent --action --message [--task-id]` | 寫日誌 |
| `sprint-show [--prev]` | 本週（或上週）目標、燃盡、站會、回顧 |
| `sprint-retro --good --improve --try` | 附加回顧 |
| `goal-add／goal-update／goal-delete` | PO 目標 |
| `outcome-pending`、`outcome-add`、`outcome-update`、`outcome-delete` | 工作成果 |

## 8. 總管的自動巡檢

在 AI App 設一個排程（週一至五 8–18 點，每 15 分鐘），喚醒總管執行：

1. 檢查 `/api/health`，看板沒開就自動啟動。
2. 每天 09:00 後第一次：把「前一天以前完成、還沒彙整」的工作依目標合併成工作成果。
3. 週一 09:00 後：讀上週回顧，把「要改進／下週試試」轉給小組長。
4. 週五 16:00 後：請各小組長寫回顧。
5. 跑 `queue`：沒有工作就安靜結束、**不打擾使用者**；有工作就 `claim` → 交給對應小組長 → 寫派工日誌 → 用 3 行以內告訴使用者。

## 9. 交付階段（請 AI 依序做，每階段做完都要驗收）

1. **環境**：安裝／確認 Python、MongoDB；建立專案資料夾與 `.venv`；`start.ps1` 可啟動。
2. **後端＋資料**：collections、API、revision、SSE；寫入範例資料（1 位總管、2 組各 1 位組長、5 件工作）。
3. **網頁**：第 6 節全部區塊。
4. **CLI**：第 7 節全部指令。
5. **巡檢**：設定第 8 節排程，跑一次給使用者看。
6. **說明**：寫一份 `README.md`（怎麼啟動、怎麼用、常見問題）。

## 10. 驗收清單（每項都要實際操作給使用者看）

- [ ] 開機後執行 `start.ps1`，瀏覽器打開 `http://localhost:8080` 看得到看板，連線燈號是綠的。
- [ ] 從別台電腦連這個網址連不到（只開本機）。
- [ ] 用 CLI `task-add` 新增工作，網頁 **2 秒內**自動出現，不用按 F5。
- [ ] 網頁新增工作後，CLI `status` 的數字跟著變。
- [ ] 兩個 CLI 同時 `claim` 同一件工作，只有一個成功。
- [ ] CLI `task-status --status done` 會被拒絕。
- [ ] 工作設成 review 後，網頁「待審核」出現，按「核准」→ 移到已完成；按「退回」並填原因 → 回到派工佇列，說明裡看得到原因。
- [ ] 人偶對話框顯示該 agent 正在做的工作。
- [ ] 燃盡圖數字與本週工作點數一致。
- [ ] 回顧連寫兩次，兩句都保留（不覆蓋）。
- [ ] 手機寬度（390px）打開網頁不會左右捲動。
- [ ] 關掉 MongoDB 時，網頁燈號變紅並顯示提示，不會整頁壞掉。

## 11. 資料安全

- 看板與資料只放本機，不上傳雲端、不分享網址。
- 客戶個資（姓名、電話、身分證號）不要寫進工作標題、說明或報告，用代號取代。
- 不確定能不能裝的軟體或能不能用的資料，先問主管或 IT。
