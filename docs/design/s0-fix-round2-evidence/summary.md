# Báo cáo S0 bổ sung — Viền AI preview Landing, đo DOM AI/RAG & rà soát chỉ đọc 2 SVG

- **Phạm vi ghi:** đúng 1 dòng tại `src/app/pages/landing/landing.css:518` (`.lp-preview-ai`: `border: 1px solid var(--noteb);` → `border: 1px solid var(--accent-ink);`) + thư mục bằng chứng riêng `docs/design/s0-fix-round2-evidence/`.
- **Không chạm:** `tokens.css`, `Users`, `public/*.svg`, `src/features/**`, `docs/design/s0-fix-evidence/`, `docs/design/p0-p4-final-evidence*`, Git ghi, full build, Vitest, hay dịch vụ (`5173`/`5000`/`8000`/`4173`).
- **Node:** `v22.24.0`. Đo trên Vite dev server riêng `127.0.0.1:4189` (đã tắt sau khi đo).

## 1. Viền AI preview trên Landing (`.lp-preview-ai`, `src/app/pages/landing/landing.css:518`)

| Viewport / Theme | Trước (`borderVsFill` / `borderVsOuter`) | Sau (`borderVsFill` / `borderVsOuter`) | Chữ nhãn vs fill | Tràn ngang |
| --- | --- | --- | ---: | --- |
| `1440×900` light | 1.51 / 1.68 *(dùng `--noteb`)* | **7.28 / 8.08** *(dùng `--accent-ink`)* | 7.28:1 | Không |
| `1440×900` dark | 2.48 / 3.01 *(dùng `--noteb`)* | **9.18 / 11.16** *(dùng `--accent-ink`)* | 9.18:1 | Không |
| `390×844` light | 1.51 / 1.68 *(dùng `--noteb`)* | **7.28 / 8.08** *(dùng `--accent-ink`)* | 7.28:1 | Không |
| `390×844` dark | 2.48 / 3.01 *(dùng `--noteb`)* | **9.18 / 11.16** *(dùng `--accent-ink`)* | 9.18:1 | Không |

- **Ghi chú pill con `.lp-preview-ai-state` (`landing.css:544`, không sửa vì ngoài đúng 1 rule `.lp-preview-ai`):** vẫn dùng `border: 1px solid var(--noteb)`: light **`1.68`** (vs pill fill) / **`1.51`** (vs box fill); dark **`3.01`** / **`2.48`**; chữ pill đạt `8.08:1` light / `11.16:1` dark.
- `git diff --check src/app/pages/landing/landing.css`: **PASS (`EXIT=0`)**.

## 2. Đo DOM bổ sung các component AI/RAG

| Component | Route & fixture | Light | Dark | Trạng thái |
| --- | --- | --- | --- | --- |
| `AgentReviewPanel` + `AnalysisDecisionCard` | `/agent-workspace/tickets/:id` (`outcome: 0`, `decisionStatus: 'Pending'`) | Outer border **3.84** (page) / **3.88** (fill); Inner border **3.88** (outer) / **3.56** (inner); Title **13.92:1** | Outer border **5.07** / **4.56**; Inner border **4.56** / **3.91**; Title **12.18:1** | **PASS** (viền ≥ 3:1, chữ ≥ 4.5:1) |
| `RequesterAIPanel` | `/tickets/new` (`POST /api/ai/classify-draft` → `outcome: 0`, `suggestedCategory: 1`, `categoryConfidence: 2`) | Border **3.84** (outer) / **3.88** (fill); nút Áp dụng chữ/viền **6.87:1** | Border **5.07** / **4.56**; nút Áp dụng chữ/viền **9.36:1** | **PASS** (viền ≥ 3:1, chữ ≥ 4.5:1) |
| `RagCitationList` | Không render được qua route thật | — | — | **Thiếu tích hợp:** `WorkspaceRagPanel.tsx:15` truyền cứng `result={null}`, chưa nối API `GET /api/tickets/{id}/rag-suggestions` nên không thể đo DOM qua route app mà không sửa logic component/API. |

## 3. Rà soát chỉ đọc 2 SVG (`SCOPE-01`)

| Tệp | Kích thước | SHA-256 | Consumer thực tế | An toàn tĩnh |
| --- | ---: | --- | --- | --- |
| `public/supportflow-favicon.svg` | 282 B | `0E6241B6BB0BDC48EDD46CC4...` | `index.html:9` | Sạch (chỉ SVG namespace, 0 `<script>`/`foreignObject`/`on*`/URL ngoài) |
| `public/supportflow-mascot.svg` | 3305 B | `D63DA022DA21CD412EBAD6E2...` | `src/shared/brand/SupportFlowMascot.tsx:10` | Sạch (chỉ SVG namespace, có `<title>`/`role="img"`, 0 `<script>`/`foreignObject`/`on*`/URL ngoài) |

- **Kết luận phạm vi:** Cả hai SVG đều là tài sản tĩnh hợp lệ có consumer trực tiếp trong app nhưng không được liệt kê rõ trong allowlist đường dẫn F1 ban đầu; chưa sửa file nào, chờ chủ dự án xác nhận bổ sung `public/supportflow-*.svg` vào allowlist.

## 4. Phần còn mở
- `.lp-preview-ai-state` (`landing.css:544`) vẫn dùng `var(--noteb)` (`1.51–2.48:1`).
- `RagCitationList` chưa đo DOM qua route thật do `WorkspaceRagPanel.tsx:15` truyền cứng `result={null}`.
- `SCOPE-01` chờ xác nhận allowlist 2 SVG.
- `TEST-01` (S0.1) và kiểm chứng tổng thể (Full Vitest, build, E2E/route-budget, live stack) chuyển Codex kiểm chứng.
- Bằng chứng lưu riêng tại `docs/design/s0-fix-round2-evidence/` (`measurements-before.json`, `measurements-after.json`, `summary.md`, `screenshots/*.png`).
