# Báo cáo S0 — Sửa tối thiểu `TRIAGE-01` & viền AI/RAG (`A11Y-02`)

- **Phạm vi ghi:** 6 tệp trong `src/features/tickets/**` và `src/features/ai-assistance/**` + thư mục bằng chứng riêng `docs/design/s0-fix-evidence/`.
- **Không chạm:** `tokens.css`, `Users`, `Landing`, `API` (`api/`, `model/`, `hooks/`, `validation/`, `lib/`, `index.ts`), `docs/design/p0-p4-final-evidence*`, Git ghi, Vitest, full `npm run build` (S0.1 đang chạy Vitest nền), hay dịch vụ trên cổng `5173`/`5000`/`8000`/`4173`.
- **Node:** `v22.24.0`. Đo Chromium trước/sau qua Vite dev server riêng `127.0.0.1:4189` (đã tắt sau khi đo).

## Diff tối thiểu đã thực hiện

1. **`src/features/tickets/components/assignment/TicketAssignmentView.tsx` (`TRIAGE-01`):**
   - Đổi `<Tag color="geekblue">` thành `<Tag>` xuống dòng sạch, không cắt chữ, không dùng `overflow: hidden`:
     - `display: 'inline-flex'`, `alignItems: 'flex-start'`, `gap: 4`, `maxWidth: '100%'`, `marginInlineEnd: 0`, `whiteSpace: 'normal'`, `overflowWrap: 'anywhere'`, `lineHeight: 1.4`, `height: 'auto'`.
     - Icon `ApartmentOutlined`: `flexShrink: 0, marginTop: 3`; label bọc `<span style={{ minWidth: 0 }}>`.
   - Khi kiểm tra ảnh phát hiện preset `geekblue` ở dark mode chỉ đạt **4.16:1** (< 4.5:1), đã chuyển sang token có sẵn `color: 'var(--status-info-text)'`, `background: 'var(--status-info-bg)'`, `borderColor: 'var(--status-info-text)'` (**6.68:1 sáng**, **7.58:1 tối**).

2. **`src/features/ai-assistance/` (`A11Y-02` — viền AI/RAG card):**
   - Đổi `borderColor: 'var(--border-default)'` → `'var(--border-strong)'` (tái dùng token hiện có, không sửa `tokens.css`):
     - `src/features/ai-assistance/components/rag/RagEvidencePanel.tsx:23`
     - `src/features/ai-assistance/components/rag/RagCitationList.tsx:55`
     - `src/features/ai-assistance/components/review/AgentReviewPanel.tsx:42`
     - `src/features/ai-assistance/components/review/AnalysisDecisionCard.tsx:57`
     - `src/features/ai-assistance/components/triage/RequesterAIPanel.tsx:22`

## Số đo Chromium DOM trước vs sau (`measurements-before.json` / `measurements-after.json`)

### 1. Nhãn đội hỗ trợ (`TRIAGE-01`)

| Viewport / Theme | Trước (`overflowPx`) | Trước (`docScrollWidth`) | Sau (`overflowPx`) | Sau (`docScrollWidth`) | Sau (`tagHeight`) | Tương phản tag |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| `1366×768` light — `Hàng đợi phân loại chung (Triage)` | **+56.67px** | 1366 | **-13.00px** | 1366 | 42.38px (2 dòng) | **6.68:1** |
| `1366×768` dark — `Hàng đợi phân loại chung (Triage)` | **+56.67px** | 1366 | **-13.00px** | 1366 | 42.38px (2 dòng) | **7.58:1** |
| `390×844` light — nhãn rất dài 86 ký tự | **+313.16px** | **699px** *(tràn)* | **-13.00px** | **390px** | 60.56px (3 dòng) | **6.68:1** |
| `390×844` dark — nhãn rất dài 86 ký tự | **+313.16px** | **699px** *(tràn)* | **-13.00px** | **390px** | 60.56px (3 dòng) | **7.58:1** |

- `cardWidth = 209.58px`, `cardRight = 461.58px`, `tagRight = 448.58px <= cardRight`, `cardScrollWidth = 208px === bodyClientWidth = 208px` ở `1366×768`.

### 2. Viền AI & RAG Card (`A11Y-02`)

| Card / Theme | Trước (`borderVsOuter` / `borderVsFill`) | Sau (`borderVsOuter` / `borderVsFill`) | Đạt ≥ 3:1 |
| --- | --- | --- | --- |
| RAG Card (`Gợi ý từ Kho tri thức`) — light | 1.31 / 1.32 | **3.84 / 3.88** | PASS |
| RAG Card (`Gợi ý từ Kho tri thức`) — dark | 1.79 / 1.61 | **5.07 / 4.56** | PASS |
| AI Card (`Gợi ý AI`) — light | 1.31 / 1.32 | **3.84 / 3.88** | PASS |
| AI Card (`Gợi ý AI`) — dark | 1.79 / 1.61 | **5.07 / 4.56** | PASS |

## Kiểm tra đã chạy & phần chưa đạt/còn mở

- `npx eslint <6 tệp .tsx đã sửa> --max-warnings=0`: **PASS** (`EXIT=0`).
- `git diff --check <6 tệp .tsx đã sửa>`: **PASS** (`EXIT=0`).
- **Chưa sửa (ngoài phạm vi S0):**
  - `A11Y-02` phần **Landing AI preview** (`src/app/pages/landing/landing.css:514-518`) — không chạm vì thuộc vùng cấm `Landing`.
  - `TEST-01` (`AdminUsersPage.test.tsx`, `DepartmentsPage.test.tsx`) — đang do S0.1 xử lý (thấy PID `27144`/`33992` đang chạy Vitest nền).
  - `SCOPE-01` (`public/supportflow-favicon.svg`, `public/supportflow-mascot.svg`) — chờ xác nhận allowlist.
- **Chưa chạy ở lượt này (theo quy định khi S0.1 đang test):** Vitest, `npm run build` / `tsc -b`, Playwright E2E đầy đủ. Chưa đo DOM riêng của `RagCitationList`, `AnalysisDecisionCard` (khi có dữ liệu citation/triage hợp lệ — mock triage trên dev trả schema fallback) và `RequesterAIPanel` (cả 3 đều dùng cùng token `var(--border-strong)` trên `--surface-raised`/`--surface-subtle`, đã tính đạt ≥ 3.66:1).
- Chưa làm S1–S3 hay mẫu.
- Bằng chứng lưu riêng tại `docs/design/s0-fix-evidence/` (`measurements-before.json`, `measurements-after.json`, `summary.md`, `screenshots/*.png`).
