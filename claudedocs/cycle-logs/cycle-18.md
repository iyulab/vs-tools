# Cycle 18: 남은 분기 공백 마감 — 그리고 같은 함정을 한 번 더
Date: 2026-09-08
Root: `claudedocs/`
Budget: 10
Start: 11
Status: complete

## Re-plan
트리거 ⚪ NONE. cycle-17 의 Next-Cycle Scope 를 그대로 받았다.

## Scope & Implementation
### 1. `exclusions` — dotfile 의 `$(basename)`
`when` 조건에서 확장자를 떼는 규칙이 이름 전체가 점으로 시작하는 파일(`.env`)에서 어떻게
동작하는지가 미검증이었다. 구현은 `dotIndex > 0` 이라 `.env` 의 선행 점을 확장자 구분자로
오인하지 않고 이름 전체를 `$(basename)` 으로 쓴다 — 그 계약을 테스트로 고정했다.
(`{ '**/.env': { when: '$(basename).example' } }` → 형제 `.env.example` 이 있을 때만 제외)

### 2. `languageExtensions` — 언어 테이블 mimeTypes 분기, **두 번 만에**
`isTextMimeType` 은 하드코딩된 텍스트-기반 application 목록을 먼저 보고, 거기 없으면 언어
테이블 자신의 `mimeTypes` 를 훑는다. 그 **두 번째** 경로가 미실행이었다.

첫 시도로 `schema.graphql` 을 썼다. 단언은 통과했다 — **그러나 아무것도 검사하지 않았다.**
`mime.lookup('schema.graphql')` 이 `false` 라 MIME 단계를 아예 지나지 않고 바이너리 검사로
내려갔기 때문이다. cycle-17 이 지적한 바로 그 함정을 같은 사이클 안에서 되풀이한 셈인데,
이번에는 **커버리지 재측정이 즉시 잡았다**(`languageExtensions` 분기 86.95% 로 변동 없음).

조건을 만족하는 조합을 테이블과 `mime-db` 를 교차해 실제로 찾아냈다 — 하드코딩 목록에는
없으면서 언어 테이블의 `mimeTypes` 에는 있고, 그 MIME 을 내는 확장자가 테이블의 `extensions`
에는 없는 것: **`application/xhtml+xml` ← `.xht`**. 그것으로 바꾸니 분기가 닫혔다.
왜 첫 시도가 틀렸는지를 테스트 주석에 남겼다.

## Verification & Defect Resolution
```
npm run lint            → 오류 0
npm run verify-extract  → 7/7 passed
npm test (매트릭스)
  floor  1.74.0  (node 16.14.2): 44 → 45 passing · Exit 0
  stable 1.136.1 (node 24.18.1): 44 → 45 passing · Exit 0
npm run package         → 15 files, 2.43 MB
```
커버리지(`src`, stable): 93.94% → **94.09%**, 분기 90.58% → **91.76%**.
- `exclusions.ts` **100 / 100 / 100 / 100**
- `languageExtensions.ts` statements **100%**(분기 91.3%, 남은 둘은 확장자 없는 파일이
  그 지점까지 오는 삼항의 반대편)
남은 `src` 공백은 둘뿐이며 성격이 분명하다: `documentExtractors.ts`(순수 테스트가 아니라
확장 호스트에서 도는 코드 — `dist` 그룹 100%) · `binaryDetector.ts` 캐시 축출(제안으로 남김).

## Release Readiness
- Version: `package.json` 1.7.0 · CHANGELOG `[1.7.0]` · 패키지 매니페스트 1.7.0 — **일치**.
  `engines.vscode ^1.74.0` · `license MIT` 도 패키지 안에서 실측 확인.
- Changelog: `[1.7.0]` 에 이번 런의 사용자 가시 변경이 `### Changed` 1건 · `### Fixed` 2건으로
  실려 있다(제외 규칙 위임 · 경로 일부 일치로 파일이 사라지던 결함 · 단축키 경로의 과잉 오류 보고).
- Docs: 확장 README 두 절의 모순 해소(cycle-15), 루트 README 에 커버리지 읽는 법 추가(cycle-17).
  연속성 문서는 완료분이 `HISTORY.md` 로 이관돼 `ROADMAP.md`/`HANDOFF.md` 에 완료 항목이 없다.
- Evidence: 위 「Verification」 블록 그대로. 매트릭스는 이번 런에서 8회 이상 반복 실행됐다.
- Tag/publish: **수행하지 않음**. 산출물이 셋(1.5.0·1.6.0·1.7.0)이고 무엇을 낼지는 사람 결정이다.

## Reflection
- **Scope fit**: 충족.
- **이번 런의 반복 주제**: 세 번(cycle-12·17·18) 같은 종류의 결함이 나왔다 — *테스트가
  통과하지만 의도한 경로를 지나지 않는다*. 셋 다 단언을 읽어서가 아니라 **실행을 측정해서**
  드러났다. 이 코드베이스에서 커버리지는 숫자를 올리는 도구가 아니라 테스트의 정직성을
  검사하는 도구로 쓰이고 있다.
- **Philosophy drift**: 없음.
- **Roadmap impact**: 없음.

## Carry-Forward
- Actionable: 없음.
- Decisions Ledger (L1 self-decisions): 이번 사이클 신규 없음. cycle-01~17 의 28건 여전히 provisional
  (전량 RUN-SUMMARY 에 확인/되돌리기와 함께 실린다).
- Blocked-on-Human (ledger):
  - `BLOCKED-ITEM: Marketplace 게시` — 산출물 셋(1.5.0·1.6.0·1.7.0) 전부 패키징·검증 완료.
    시도한 것: 세 후보의 매니페스트 대조와 추천 제시(1.6.0 → 이번 런으로 1.7.0 이 상위집합).
    해소 조건: 사람이 대상을 정하고 실행.
  - `BLOCKED-ITEM: Open VSX 네임스페이스 iyulab` — 시도한 것: 이의제기 이슈 등록 후 이번 세션
    재확인(OPEN·코멘트 0건). 해소 조건: Eclipse 관리자 응답.
  - `BLOCKED-ITEM: CI 첫 실행 확인` — 시도한 것: CI 명령 전량 로컬 재현, 두 워크플로의 경로
    필터가 미push 범위와 겹침을 확인(둘 다 발화한다). 해소 조건: `git push`.
- Structural Improvement Proposals: `BinaryDetector` 캐시 축출 검증을 위해 `updateCache` 를
  순수 함수로 분리(cycle-17 제안 유지).
- Pending Human Decisions: 게시 대상 버전(HD-01) · push 시점 · 바이너리 `.hwp` 픽스처(HD-06) ·
  폴더 복사에서 제외된 파일 수를 알릴지(알림 소음과의 교환).
- Emergent Next Capability: `FRONTIER-EXHAUSTED: user 렌즈 — 침묵·과잉보고 계열이 cycle-07·09·12·16 으로 모두 닫혔고, 남은 후보(제외 파일 수 알림)는 알림 소음과의 교환이라 discussion-class 다. developer 렌즈 — 미검증 분기를 측정으로 찾아 닫았고(cycle-14·16·17·18) 남은 src 공백 둘은 성격이 규명됐다(하나는 dist 그룹에서 100%, 하나는 구조 변경이 선행되는 제안). 다음 항목(VSSDK pin 최신화·README 배지·릴리스 워크플로)은 전부 CI 베이스라인 또는 첫 수동 게시가 선행조건이다. operator 렌즈 — 총량 상한·취소·실패 보고가 갖춰졌고 남은 것은 push 라는 사람 게이트 뒤에 있다. ladder 도 신호가 없다: ② 문서는 cycle-15·17 에서 정합 확인, ③ 방어선은 커버리지로 측정해 마감, ④ CI/DX 는 push 대기. 세 렌즈와 네 트랙 모두에서 지금 자율로 실행 가능한 후보가 없다.`
- Roadmap Revisions: 없음.
- Next-Cycle Scope: 없음 — 위 `FRONTIER-EXHAUSTED` + ladder 신호 없음. 예산 2 남기고 조기 종료한다.
