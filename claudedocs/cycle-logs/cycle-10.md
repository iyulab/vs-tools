# Cycle 10: 문서 동기화 · 릴리스 준비 상태
Date: 2026-09-07
Root: `claudedocs/`
Budget: 10
Start: 1
Status: complete

## Re-plan
트리거 ⚪ NONE. cycle-09 에서 **기능 축(track ①)의 자율 가능 후보가 비었다** —
남은 것은 전부 CI 첫 실행이 선행조건이거나(VSSDK pin 최신화 · README 배지) 사람 판단이
필요하다(제외 규칙 방향 · 바이너리 `.hwp` 픽스처 · 업스트림 요청). 예산이 1 남았으므로
**ladder ② 문서 층**(항상 적용 가능한 바닥)과 Commit 절의 릴리스 준비 상태 확인으로 간다.
Blocked 원장 3건 변동 없음.

## Scope & Implementation
**문서 동기화 점검 — 실제로 어긋난 곳을 고쳤다**:
- 루트 `README.md` 의 빌드 절이 "`npm test` 는 최소 지원 버전에서 돈다"라고 적고 있었다.
  이번 런에서 **매트릭스(1.74 + stable)로 바뀌었으므로 틀린 서술**이다. 검증 명령을 각각
  무엇을 하는지와 함께 다시 적고, **`npx vscode-test` 를 직접 부르면 낡은 번들을 검사한다**는
  함정(cycle-08 에서 실제로 걸렸다)을 명시했다. CI 존재도 적었다 — 다만 "아무것도 게시하지
  않는다"를 함께 밝혀 오해를 막았다.
- 확장 `README.md` 「Smart Features」에 **산출물 순서가 항상 같다**는 계약을 추가(cycle-08 결과).
- 확장 `CHANGELOG.md` `[1.6.0]` 이 이번 런의 사용자 가시 변경을 모두 담는지 대조 — 하한 하향 ·
  버전 매트릭스 · 총량 상한 · 미지원 형식 안내 · 실패 사유 · 읽기 실패 보고 · 결정적 순서.

## Verification & Defect Resolution
```
npm run lint            → 오류 0
npm run verify-extract  → 7/7 passed
npm test (매트릭스)
  floor  1.74.0  (node 16.14.2): 28 passing · Exit 0
  stable 1.136.1 (node 24.18.1): 28 passing · Exit 0
npm run package         → copy-text-selected-files-1.6.0.vsix (15 files, 2.42 MB)
```
패키지 내부 실측: `version 1.6.0` · `engines.vscode ^1.74.0` · `license MIT` ·
`activationEvents` 없음 · `screenshot.png` 제외됨(16→15 파일, 2.47→2.42 MB).

## Release Readiness
- Version: `package.json` 1.6.0 · CHANGELOG `[1.6.0]` · 패키지 매니페스트 1.6.0 — **일치**.
  `@types/vscode` 는 `engines.vscode` 하한과 같은 `1.74.0` 로 정확히 고정(감사 F-14 규칙).
- Changelog: 이번 런의 사용자 가시 변경 7건이 `[1.6.0]` 에 기재됨.
- Docs: 문서 동기화 이번 사이클에서 수행, 어긋난 2곳 정정. 연속성 문서는 완료분을
  `HISTORY.md` 로 이관해 `ROADMAP.md`/`HANDOFF.md` 에 완료 항목이 남아 있지 않다.
- Evidence: 위 「Verification」 블록 그대로. 매트릭스는 이번 런에서 최소 3회 반복 실행으로
  안정성까지 확인했다(cycle-06·cycle-08).
- Tag/publish: **수행하지 않음**. `1.5.0.vsix` 와 `1.6.0.vsix` 두 산출물이 나란히 있고,
  무엇을 게시할지는 사람 결정이다(아래 Carry-Forward 및 RUN-SUMMARY 참조).

## Reflection
- **Scope fit**: 충족. 문서가 코드보다 뒤처진 두 곳을 실제로 잡았다 — 문서 층을 "할 일이 없을 때
  하는 일"로 취급했다면 루트 README 는 틀린 채로 남았을 것이다.
- **외부 시선**: 리포를 처음 여는 사람이 보는 첫 문서가 루트 README 인데, 거기 적힌 검증 절차가
  틀리면 그가 처음 겪는 일이 "문서대로 했는데 안 된다"가 된다.
- **Philosophy drift**: 없음.
- **Roadmap impact**: 없음.

## Carry-Forward
- Actionable: 없음
- Decisions Ledger (L1 self-decisions): cycle-01~09 의 21건 전부 **provisional** —
  전량이 RUN-SUMMARY 에 확인/되돌리기와 함께 실린다.
- Blocked-on-Human (ledger):
  - `BLOCKED-ITEM: Marketplace 게시` — **내용이 바뀌었다.** 사람이 승인한 대상은 v1.5.0 이었으나
    이번 런이 사용자 가시 변경 7건을 더 얹어 소스가 1.6.0 이 됐고, 두 산출물이 모두 존재한다.
    시도한 것: 양쪽 다 패키징·검증 완료. 해소 조건: 무엇을 게시할지 사람이 정하고 실행.
  - `BLOCKED-ITEM: Open VSX 네임스페이스 `iyulab`` — Eclipse 관리자 응답 대기(변동 없음).
  - `BLOCKED-ITEM: CI 첫 실행 확인` — 두 워크플로 모두 push 대기. 이번 런에서 CI 를 깨뜨렸을
    결함 3건(유령 테스트·2초 타임아웃·클립보드 경합)을 미리 제거했다.
- Structural Improvement Proposals: 제외 규칙 하드코딩 · README 검증 배지 · VSSDK pin 최신화
- Pending Human Decisions: 제외 규칙의 방향 · 바이너리 `.hwp` 픽스처 확보 · undoc 레거시 Office 요청
- Emergent Next Capability: `FRONTIER-EXHAUSTED: user 렌즈 — 침묵 계열(빠진 파일의 이유)이 cycle-07·09 로 닫혔고 순서·상한·인코딩까지 처리됐다. 남은 사용자 요구(제외 규칙 설정화)는 새 설정 표면을 여는 discussion-class 다. developer 렌즈 — 검증은 판별 로직·알림 구성·확장 호스트·양 끝 버전·레거시 빌드까지 덮었고, 다음 항목(VSSDK pin 최신화)은 CI 베이스라인이 선행조건이라 지금 실행하면 실패 원인을 가릴 수 없다. operator 렌즈 — 진행/취소·총량 상한·실패 보고가 갖춰졌고, 남은 것(CI 첫 실행 확인·배지)은 전부 push 라는 사람 게이트 뒤에 있다. 즉 자율로 지금 실행 가능한 후보가 세 렌즈 모두에서 없다.`
- Roadmap Revisions: 없음(이번 사이클은 문서 정정만).
- Next-Cycle Scope: 없음 — 위 `FRONTIER-EXHAUSTED` 및 예산 소진(10/10).
