# Cycle 16: 단축키 경로 검증 — 같은 상황을 두 심각도로 알리던 것
Date: 2026-09-07
Root: `claudedocs/`
Budget: 10
Start: 11
Status: complete

## Re-plan
트리거 ⚪ NONE. cycle-15 의 Next-Cycle Scope 를 그대로 받았다.

## Scope & Implementation
### 1. 미검증 분기 확인
`package.json` 이 `ctrl+alt+c` 를 기여한다(`when: explorerViewletVisible || editorTextFocus`).
단축키로 부르면 명령에 `uri` 인자가 오지 않아 `getSelectedFiles()` 가 대상을 스스로 정하는
분기를 탄다 — 활성 편집기 우선, 없으면 보이는 편집기 전체. 통합 테스트는 전부 `uri` 를 넘겨
호출하므로 이 분기는 **한 번도 실행되지 않았다.** 인자 없이 호출하는 테스트를 신설했고 통과했다.

### 2. 그 과정에서 드러난 사용자 가시 결함 (STEP 4 → 같은 사이클에서 해소)
`getSelectedFiles()` 는 아무 편집기도 없을 때 **예외를 던졌다.** 그 예외는 명령 바깥의
`catch` 에 잡혀 `showErrorMessage(\`Error: ${message}\`)` 로 간다. 결과:

| 사용자가 한 일 | 종전 반응 |
|---|---|
| 탐색기에서 아무것도 고르지 않고 실행 | 정보 알림 "No files selected or open in editor" |
| 아무것도 열지 않고 단축키 | **붉은 오류 대화상자** "Error: No files selected or open in editor" |

같은 상태(고른 것이 없음)인데 심각도가 다르고, 한쪽에는 `Error:` 접두가 중복으로 붙는다.
"고른 것이 없음"은 실패가 아니다 — 사용자가 잘못한 것이 아니고 복구할 것도 없다.

조치: `getSelectedFiles()` 가 예외 대신 빈 배열을 돌려주게 해, 이미 존재하던 빈 선택 분기가
그대로 처리한다(제어 흐름에 예외를 쓰지 않는다). 함수가 더 이상 비동기일 이유도 없어져
`async` 를 걷었다. 회귀 테스트로 고정했다.

## Verification & Defect Resolution
```
npm run lint  → 오류 0
npm test (매트릭스)
  floor  1.74.0  (node 16.14.2): 40 → 42 passing · Exit 0
  stable 1.136.1 (node 24.18.1): 40 → 42 passing · Exit 0
```
신설 2건: 활성 편집기가 대상이 되는지(단축키 경로) · 아무것도 열려 있지 않을 때 조용히
빈 선택으로 처리되는지. 발견 결함 1건은 이번 사이클에서 해소했고 CHANGELOG `[1.7.0]`
`### Fixed` 에 기재했다.

## Reflection
- **Scope fit**: 충족. 스코프는 "미검증 분기 고정"이었고, 그 분기를 실제로 실행해 보는 것이
  결함을 드러냈다 — 코드를 읽는 것만으로는 두 알림의 심각도 차이가 눈에 띄지 않는다.
- **User-facing quality**: 오류 대화상자는 "무언가 잘못됐고 사용자가 조치해야 한다"는 신호다.
  아무것도 고르지 않은 상태에 그것을 쓰면 신호가 값싸지고(과잉 보고), `Error: Error…` 같은
  접두 중복은 다듬어지지 않은 인상을 준다.
- **Philosophy drift**: 없음. 오히려 제어 흐름용 예외 하나가 사라졌다.
- **Roadmap impact**: 없음.

## Carry-Forward
- Actionable: 없음.
- Decisions Ledger (L1 self-decisions):
  - `D-27 · 빈 선택을 예외가 아니라 빈 배열로` — 대안: 예외는 두고 바깥 catch 에서 이 메시지만
    골라 정보 알림으로 낮추기. 트레이드오프: 호출부 시그니처 변경(async 제거) ↔ 메시지 문자열로
    분기하는 취약한 코드를 만들지 않음. *되돌리려면*: `throw new Error(...)` 복원 후 호출부에
    `await` 재도입. 상태: **provisional**
  - cycle-01~15 의 26건 여전히 provisional.
- Blocked-on-Human (ledger): 변동 없음(3건).
- Structural Improvement Proposals: 없음 신규.
- Pending Human Decisions: 변동 없음.
- Emergent Next Capability: `FRONTIER-EXHAUSTED: user 렌즈 — 침묵·과잉보고 계열이 cycle-07·09·16 으로 모두 닫혔고, 남은 사용자 요구(제외된 파일 수 알림)는 알림 소음과의 교환이라 discussion-class 다. developer 렌즈 — 이번 런에서 미검증 분기 셋(워크스페이스 기준 해석·단축키 경로·빈 선택)을 전부 덮었고, 소스 4개 모듈의 공개 경로 중 테스트가 닿지 않는 곳이 남아 있지 않다. 다음 항목(VSSDK pin 최신화·README 배지)은 CI 베이스라인이 선행조건이다. operator 렌즈 — 총량 상한·취소·실패 보고가 갖춰졌고 남은 것(CI 첫 실행)은 push 라는 사람 게이트 뒤에 있다. 세 렌즈 모두에서 지금 자율로 실행 가능한 후보가 없다.`
- Roadmap Revisions: 없음.
- Next-Cycle Scope: 없음 — 위 `FRONTIER-EXHAUSTED`. 남은 예산은 ladder 신호가 있으면
  그쪽으로, 없으면 조기 종료.
