# Independent review: AgentQueueTable keyboard scroll

**Verdict: PASS WITH CAVEATS**

## Runtime and implementation

Dispatch configuration: `agent=codex`, `model=gpt-6-luna`, `effort=high` (worker preamble); no runtime admission rejection surfaced. The reviewed component makes the actual `.ant-table-content` element keyboard focusable and names it as an accessible region, preserving native overflow scrolling. No custom Home/End handler, resize observer, listener, API, or business-flow change was found. The page test verifies Tab focus/name; the probe uses ArrowRight and waits for actual scroll/final-column visibility without fixed sleeps or changing the success condition.

## Independent P5C run

`run-luna-review-20261223/summary.json` records Node `v22.24.0`, `nodeMatchesExpected: true`, preview `http://127.0.0.1:4192`, 12 table checks, 12 keyboard accessible, 0 inaccessible, and overall pass. Fixture-only mode reported zero database writes. The four light/dark agent-queue and reports screenshots are under `run-luna-review-20261223/screenshots/`.

```powershell
& 'C:\Users\ducan\AppData\Local\Temp\codex-node-v22.24.0\node-v22.24.0-win-x64\node.exe' docs/design/p5/P5C/preflight/run-p5c-harness.mjs --port 4192 --theme light,dark --viewports 1366x768 --suites sla-scroll --out-dir docs/design/p5/P5C/runs/run-luna-review-20261223 --expect-node v22.24.0 --strict-node
```

The harness used the previously free port 4192 and ran its loopback production preview. It did not overwrite prior evidence.

## Commands and results

- `Test-Path -LiteralPath $node22` → `True`; portable `node --version` → `v22.24.0`.
- P5C harness command above → **PASS**, `tableChecks: 12`, `keyboardAccessible: 12`, `keyboardInaccessible: 0`, `overallPass: true`.
- `npm exec vitest -- run src/features/tickets/pages/AgentQueuePage.test.tsx` with Node 22.24.0 prepended to PATH → **PASS**, 1 file, 18 tests.
- `npm run arch:check` → **PASS**, architecture boundaries and dependency graph.
- `npm run typecheck` → **PASS**, exit code 0.
- `npx eslint src/features/tickets/components/queue/AgentQueueTable.tsx src/features/tickets/pages/AgentQueuePage.test.tsx --max-warnings=0` → **PASS**, exit code 0.

## Caveat

The fix and fresh SLA run pass. I did not independently confirm from original failure evidence that the earlier full run failed only the two AgentQueueTable light/dark cases, with no document horizontal overflow and no reports overflow; that provenance claim remains the only caveat.
