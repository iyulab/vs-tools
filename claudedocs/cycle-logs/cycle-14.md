# Cycle 14: 워크스페이스 폴더 기준 경로 해석 검증
Date: 2026-09-07
Root: `claudedocs/`
Budget: 10
Start: 11
Status: complete

## Re-plan
트리거 ⚪ NONE. cycle-13 의 Next-Cycle Scope 를 그대로 받았다. 이것은 ladder ③(방어선)이
아니라 track ① 이다 — cycle-11 이 도입한 기능의 **주 실행 경로가 미검증**이라는 발견에서 나왔다.

## Scope & Implementation
**가설이 사실이었다**: `.vscode-test.mjs` 에 `workspaceFolder` 설정이 없어 확장 호스트가
폴더를 열지 않은 채 떴다. 그러면 `vscode.workspace.getWorkspaceFolder(uri)` 가 항상
`undefined` 를 돌려주므로:

- `resolveBasePath` 의 **워크스페이스 분기가 한 번도 실행되지 않았다**. 모든 통합 테스트가
  임시 디렉터리(`os.tmpdir()`)를 써서 늘 "선택한 폴더 자신"이 기준 루트였다.
- 그 위에 얹힌 cycle-11 의 제외 판정도 같은 이유로 워크스페이스 기준으로는 검증된 적이 없다.
- 즉 **실사용의 기본 형태**(워크스페이스를 연 편집기에서 폴더 우클릭)가 스위트 밖에 있었다.

조치:
- `.vscode-test.mjs`: 두 레그 모두 `workspaceFolder: './test-workspace'` 로 띄운다.
- `test-workspace/.gitkeep` 신설(폴더는 실행 전에 존재해야 한다) + `.gitignore` 에 내용물 제외.
- 통합 테스트 1건 신설. 워크스페이스 **안**에 `proj/{src/a.ts, node_modules/dep/i.js}` 를 만들고
  `proj` 를 복사시킨다. 두 분기를 가르는 단언은 산출물 경로다 —
  기준 루트가 선택한 폴더면 `src/a.ts`, 워크스페이스 루트면 `proj/src/a.ts` 가 나온다.
  제외도 같은 기준으로 맞춰지는지(`proj/node_modules` 가 `**/node_modules` 에 걸리는지) 함께 본다.
  스위트가 워크스페이스 없이 돌면 `assert.ok(root)` 가 먼저 깨지므로, 이 테스트는 설정이
  되돌려질 때 **조용히 통과하지 않는다**.

## Verification & Defect Resolution
```
npm run lint  → 오류 0
npm test (매트릭스)
  floor  1.74.0  (node 16.14.2): 39 → 40 passing · Exit 0
  stable 1.136.1 (node 24.18.1): 39 → 40 passing · Exit 0
```
워크스페이스를 여는 변경이 기존 39건에 영향을 주지 않았다(전부 그대로 통과) — 기존 테스트의
대상 파일이 워크스페이스 밖이라 기준 루트가 바뀌지 않기 때문이고, 실제로 그렇게 나왔다.
새 테스트는 통과했고, 통과 자체가 워크스페이스 분기가 실행됐다는 증거다(가드가 먼저 걸린다).
결함 없음 — 워크스페이스 기준 해석은 **처음 실행됐지만 올바르게 동작했다**.

## Reflection
- **Scope fit**: 충족.
- **외부 시선**: 스위트가 40건 통과한다는 사실이 "실사용 형태가 검증됐다"를 뜻하지 않을 수
  있다는 점이 이번 사이클의 실질이다. 테스트 픽스처를 늘 임시 디렉터리에 두는 관성이
  주 경로를 통째로 비껴가게 만들고 있었다.
- **Philosophy drift**: 없음.
- **Roadmap impact**: 없음.
- **사용자 가시 변경 없음** → CHANGELOG 항목 없음(테스트·설정만).

## Carry-Forward
- Actionable: 없음.
- Decisions Ledger (L1 self-decisions):
  - `D-26 · 전용 test-workspace 폴더를 여는 방식` — 대안: 기존 `test-files/` 를 워크스페이스로
    열기. 트레이드오프: 폴더가 하나 늘어남 ↔ git 추적 중인 픽스처 디렉터리 안에서 테스트가
    파일을 만들고 지우지 않게 됨(실패 시 작업 트리 오염). *되돌리려면*: `workspaceFolder` 를
    `./test-files` 로 바꾸고 `test-workspace/` 삭제. 상태: **provisional**
  - cycle-01~13 의 25건 여전히 **provisional**.
- Blocked-on-Human (ledger): 변동 없음(3건).
- Structural Improvement Proposals: 없음 신규.
- Pending Human Decisions: 변동 없음.
- Emergent Next Capability: `FRONTIER-OPEN: 루트 README 가 확장의 제외 동작 변경(cycle-11·12)을 반영하지 않았다 — 리포를 처음 여는 사람이 보는 첫 문서다 [autonomous]` · `FRONTIER-OPEN: 단축키 경로(getSelectedFiles — 인자 없이 호출될 때 활성/보이는 편집기로 대상을 정하는 분기)가 미검증이다. package.json 이 keybindings 를 기여하므로 실제 사용자 경로다 [autonomous]`
- Roadmap Revisions: 없음.
- Next-Cycle Scope: 문서 층 정합 — 루트 README 와 확장 README 가 cycle-11·12 의 동작 변경과
  cycle-14 의 검증 구성을 정확히 반영하는지 대조하고, 어긋난 곳을 고친다.
