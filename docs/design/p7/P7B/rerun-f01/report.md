# P7B · Rerun F01 (bổ sung mock `GET /api/tickets/:id/rag-suggestions`)

**Kết luận: PASS** — đã khắc phục `P7B-F01` trong harness P5C (`fixtures.mjs`), chạy lại hai suite `routes` và `escape` trên `dist/` hiện tại. Không chạm `src/`, `e2e/` hay `ActionModal.tsx`; không thực hiện thao tác Git.

## Môi trường

- Node: `v22.24.0` (`C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64\node.exe`).
- Model/effort phiên: `Gemini Helium` (`gemini-helium`, effort `high`).
- Server loopback: `http://127.0.0.1:4191`, fixture-only, `dbWrites: 0`.
- Lệnh chạy: `node docs/design/p5/P5C/preflight/run-p5c-harness.mjs --port 4191 --theme light,dark --suites routes,escape --strict-node --out-dir docs/design/p7/P7B/rerun-f01`
- `exit code`: **`0`**.

## Thay đổi (`docs/design/p5/P5C/preflight/fixtures.mjs`)

`docs/design/` đang ở trạng thái untracked nên `git diff` không xuất bản vá; diff thực tế tại dòng 506–521 như sau:

```diff
     const triageTicket = state.tickets.find((t) => key === `GET /api/tickets/${t.id}/triage`);
     if (triageTicket) {
       ...
     }
+    // Backend origin/dev (28a4e4b) enforces RequireAgent and returns NoEvidence when pgvector RAG is disabled or lacks evidence.
+    const ragTicket = state.tickets.find((t) => key === `GET /api/tickets/${t.id}/rag-suggestions`);
+    if (ragTicket) {
+      if (!state.roles.includes('Agent') && !state.roles.includes('Admin')) {
+        return fulfillJson({ error: 'Forbidden' }, 403);
+      }
+      return fulfillJson({
+        outcome: 'NoEvidence',
+        answer: null,
+        citations: [],
+        model: null,
+        confidence: null,
+        score: null,
+        generatedAt: '2026-12-24T01:00:00Z',
+      });
+    }
     const timelineTicket = state.tickets.find((t) => key === `GET /api/tickets/${t.id}/timeline`);
```

Kiểm chứng gate `RequireAgent` và fail-closed trực tiếp trên `installLoopbackFixtures` (`node --input-type=module`):
- `Agent` → `200` `NoEvidence` (`unexpectedRequests: []`, `writes: 0`, `dbWrites: 0`).
- `Admin` → `200` `NoEvidence` (`unexpectedRequests: []`, `writes: 0`, `dbWrites: 0`).
- `Requester` → `403` `{"error":"Forbidden"}`.
- Chưa đăng nhập (không có header `authorization`) → `401` `{"error":"Unauthorized"}`.
- Ticket ID lạ → `501` fail-closed và ghi vào `unexpectedRequests`.

## Kết quả thực chạy

| Hạng mục | Kết quả | Chi tiết |
| --- | --- | --- |
| `node -v` | `v22.24.0` | Khớp `.nvmrc` / `--strict-node` |
| `node --check fixtures.mjs` | PASS | Exit `0` |
| `routes` (core) | **34/34 PASS** | `consoleErrors: 0`, `console501: 0`, `httpErrors: 0`, `pageErrors: 0`, `unexpectedRequests: 0`, `contrastFailures: 0` |
| `routes` (extra) | **10/10 PASS** | Không phát sinh lỗi |
| `escape` (`sixModals`) | **6/6 PASS** | `transfer-team` PASS (`focusEntered: true`, `closed: true`, `focusRestored: true`, `console501: 0`, `httpErrors: 0`, `unexpectedRequests: 0`) |
| `escape` (`supportTeams`) | **8/8 PASS** (sau focus) | `preFocusEscapeFindings: 4` giữ nguyên theo caveat `P7B-F02` |
| `dbWrites` | **`0`** | Không có request ghi dữ liệu |
| `overallPass` | **`true`** | `exit code: 0` |

## Ảnh `AgentTicketWorkspace` mới

- Light (`1440x900`, `contrastMinRatio: 6.16`, `pageOverflow: false`): `docs/design/p7/P7B/rerun-f01/screenshots/routes-core__agent__agentticketworkspace__1440x900__light.png`
- Dark (`1440x900`, `contrastMinRatio: 7.5`, `pageOverflow: false`): `docs/design/p7/P7B/rerun-f01/screenshots/routes-core__agent__agentticketworkspace__1440x900__dark.png`

Cả hai ảnh hiển thị thẻ **Gợi ý từ Kho tri thức** ở trạng thái an toàn: *"Chưa có bằng chứng từ Kho tri thức để đưa ra gợi ý."*

## Caveat giữ nguyên

- **`P7B-F02`**: Escape sớm trước khi focus vào `.ant-modal-wrap` ở `/support-teams` khi animation mở bình thường (`preFocusEscapeFindings: 4`) không sửa trong tác vụ này; chờ quyết định riêng đối với `src/shared/ui/ActionModal.tsx`.
- **`P7B-F03`**: Không thuộc phạm vi rerun này.

## Bằng chứng

- [`summary.json`](summary.json)
- [`routes.json`](routes.json)
- [`escape.json`](escape.json)
- [`screenshots/`](screenshots/)
