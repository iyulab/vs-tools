# Cycle 09: 실패 사유 전달 · 알림 메시지 분리
Date: 2026-09-07
Root: `claudedocs/`
Budget: 10
Start: 1
Status: complete

## Re-plan
트리거 ⚪ NONE — cycle-08 의 Next-Cycle Scope 를 이어받았다.
Blocked 원장 3건 변동 없음. Decisions Ledger provisional 19건, 사람의 정정 지시 없음.

## Scope & Implementation
**문제**: "침묵" 부류의 마지막 남은 두 자리.
1. 문서 추출이 실패하면 **경로만** 알린다. 암호가 걸린 PDF 인지, 손상된 파일인지, 지원하지
   않는 변종인지 사용자가 알 수 없어 다음 행동을 정할 수 없다. 사유는 `console.error` 로만 남는다.
2. 텍스트 파일 읽기 실패(권한·잠긴 파일·사라진 경로)는 **아무 흔적 없이** 버려진다.

**설계 — 스코프를 한 칸 넓힌 이유**: 알림 문구는 "왜 이 파일이 빠졌는지"를 사용자가 아는 유일한
통로인데, `showWarningMessage` 호출 안에 문자열이 묻혀 있어 **cycle-03·cycle-07 이 추가한
메시지들도 전부 검증되지 않은 채**였다. 사유를 하나 더 얹는 김에 메시지 구성 자체를 vscode 에
의존하지 않는 순수 모듈로 빼면, 이번 것뿐 아니라 **기존 알림 전부가 검사 가능해진다.**

**구현**:
- `src/notices.ts` 신설 — `RunNotices` · `createNotices()` · `describeFailure(error)` ·
  `summarize(paths)` · `buildNoticeMessages(notices, limit)`. 표시(`showWarningMessage`)만
  `extension.ts` 에 남는다.
- `describeFailure`: 첫 줄만, 120자 초과 시 절단, 빈 값이면 `unknown error`.
  스택 전체를 팝업에 쏟지 않으면서 사유는 남긴다.
- 문서 실패는 `경로 (사유)` 로, 텍스트 읽기 실패는 새 `unreadable` 항목으로 집계.
  `collectTargets` 의 `stat` 실패(경로 없음/권한)도 같은 곳에 모은다.
- 테스트 5건 — 사유 축약(다중 행·긴 문자열·비 Error·빈 값) · 목록 요약(3개 초과 시 "and N more") ·
  알릴 것이 없으면 빈 배열 · 여섯 종류가 각각 자기 문장을 낸다 · 한도 표기가 MB 로 환산된다

## Verification & Defect Resolution
```
npm run compile-tests / lint → 통과
npm test (매트릭스)
  floor  1.74.0  (node 16.14.2): 28 passing · Exit 0
  stable 1.136.1 (node 24.18.1): 28 passing · Exit 0
```
결함 없음. 테스트 수는 cycle-08 의 23 → 28.

## Reflection
- **Scope fit**: 충족. 감사 F-01 에서 시작해 cycle-07·cycle-08 로 이어진 "조용히 사라짐" 계열이
  이 사이클로 닫혔다 — 이제 파일이 산출물에 없으면 그 이유가 반드시 어딘가에 나온다.
- **부수 성과**: 이전 두 사이클이 만든 알림까지 소급해 검증 가능해졌다. 새 기능을 넣으면서
  기존의 검증되지 않은 표면을 함께 끌어올린 형태다.
- **외부 시선**: 팝업에 스택을 쏟지 않도록 첫 줄·120자로 자른 것은 "사유를 준다"와 "읽을 수
  있게 준다" 사이의 균형이다.
- **Philosophy drift**: 없음. 새 의존성 0. 모듈 하나가 늘었지만 vscode 비의존 순수 코드라
  테스트 경계가 명확해졌다.
- **Roadmap impact**: 없음.

## Carry-Forward
- Actionable: 없음
- Decisions Ledger (L1 self-decisions):
  - cycle-01~08 항목 전부 **provisional 유지**
  - `D-09-01` **알림 구성을 순수 모듈로 분리** · 대안: `extension.ts` 안에 두고 검증 포기
    · 근거: 사용자에게 닿는 유일한 설명 통로를 검증 밖에 두지 않는다 · 트레이드오프: 파일 하나
    증가 ↔ 기존 알림까지 소급 검증 · 되돌리기: 인라인으로 되돌림 · status: provisional
  - `D-09-02` **실패 사유는 첫 줄·120자로 절단** · 대안: 전문 노출 / 사유 생략
    · 트레이드오프: 드물게 정보가 잘림 ↔ 팝업이 스택으로 뒤덮이지 않음
    · 되돌리기: 상수 조정 · status: provisional
- Blocked-on-Human (ledger): 3건 이월, 변동 없음
  - `BLOCKED-ITEM: Marketplace 게시(v1.5.0)` · `BLOCKED-ITEM: Open VSX 네임스페이스` ·
    `BLOCKED-ITEM: CI 첫 실행 확인`(확장·레거시 두 워크플로)
- Structural Improvement Proposals: (이월) 제외 규칙 하드코딩 · README 배지 · VSSDK pin 최신화
- Pending Human Decisions: (이월) 제외 규칙의 방향 · 바이너리 `.hwp` 픽스처 · undoc 레거시 Office 요청
- Emergent Next Capability: `FRONTIER-OPEN: 문서 동기화 점검(ladder ②) — 이번 런에서 코드·검증·워크플로가 크게 바뀌었고 릴리스 준비 상태 확인이 아직 없다 [autonomous]`.
  기능 축(track ①)의 자율 가능 후보는 이 사이클로 **비었다** — 남은 것은 전부 CI 첫 실행이
  선행조건이거나(pin 최신화·배지) 사람 판단이 필요하다(제외 규칙·`.hwp` 픽스처·업스트림 요청).
- Roadmap Revisions: 없음
- Next-Cycle Scope: **문서 동기화 점검과 릴리스 준비 상태 확인**(ladder ② 문서 층 + Commit 절의
  release-readiness). 런 전체가 만든 변경에 대해 README·CHANGELOG·연속성 문서가 서로 어긋나지
  않는지 훑고, 패키징 산출물을 실제로 확인한다.
