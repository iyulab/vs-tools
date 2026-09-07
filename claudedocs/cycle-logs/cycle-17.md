# Cycle 17: 커버리지 측정 — "미검증 경로 없음" 주장의 검산
Date: 2026-09-08
Root: `claudedocs/`
Budget: 10
Start: 11
Status: complete

## Re-plan
트리거 ⚪ NONE → ladder ③(방어선). cycle-16 이 `FRONTIER-EXHAUSTED` 를 쓰면서 그 근거로
**"소스 4개 모듈의 공개 경로 중 테스트가 닿지 않는 곳이 남아 있지 않다"**고 적었다. 그것은
측정이 아니라 인상이었다(규칙 7.5 위반에 가깝다). 도구가 이미 있으므로 측정한다 —
`@vscode/test-cli` 가 `--coverage` 를 지원하고 `c8` 이 트리에 있다.

## Scope & Implementation
**측정이 그 주장을 반박했다**: `src` 그룹 statements **90.41%** · functions **82.6%**.
그리고 그 안에서 실제 문제 셋이 나왔다.

### 1. 잘못된 이유로 통과하던 테스트 (cycle-12 와 같은 계열)
`exclusions.ts` 의 "잘못된 glob 은 버린다" 방어 코드가 **한 줄도 실행되지 않았다**.
테스트가 쓰던 `**/[`(닫히지 않은 대괄호)를 minimatch 는 **던지지 않는다** — 실측:

| 패턴 | minimatch 9.0.9 |
|---|---|
| `**/[` · `**/{a` · `''` | 예외 없음 (아무것에도 매치되지 않는 규칙이 됨) |
| 65537자 | `THROWS: pattern is too long` |

⇒ 테스트를 실제로 거부되는 패턴(길이 상한 초과)으로 고치고, 「닫히지 않은 대괄호는 오류가
아니라 매치되지 않는 규칙」임을 별도 테스트로 분리해 두 경로를 갈랐다.

### 2. 한 번도 실행되지 않은 분류 분기
`getFileFormat` 의 **MIME 판정 단계**와 `isTextMimeType` 전체가 미실행이었다. 기존 테스트가
쓰던 `.unknownext` 는 MIME 조회 자체가 실패해 곧장 바이너리 검사로 내려갔기 때문이다.
확장자 표에 없으면서 MIME 이 잡히는 실제 예로 고정했다 — `rows.csv`(`text/csv` → `text/`
접두 분기) · `bundle.js.map`(`application/json` → `isTextMimeType` 목록 분기).

### 3. 고아 제거
`BinaryDetector.clearCache()` 는 정의만 있고 **호출하는 곳이 어디에도 없었다**(전수 grep). 제거.

### 4. 측정을 일회성으로 두지 않기
`npm run coverage` 스크립트 신설 + 루트 README 에 **읽는 법**을 적었다. 이 리포는 커버리지 표를
그냥 읽으면 안 된다 — 순수 테스트는 `out/`(tsc 산출물)을 import 하고 확장 호스트 테스트는
`dist/`(webpack 번들)를 로드하므로 **그룹이 둘로 갈린다.** 한쪽의 공백이 다른 쪽에서 덮여 있을
수 있다(`documentExtractors.ts` 가 정확히 그 경우다 — `src` 76.99%, `dist` 100%).

### 5. 패키징 검증이 잡은 결함 (cycle-14 가 낸 것)
`npm run package` 결과가 **15 → 16 파일**로 늘었다. 확인해 보니 cycle-14 가 만든
`test-workspace/.gitkeep` 이 **VSIX 안에 실려 나가고 있었다**(`extension/test-workspace/.gitkeep`).
`.vscodeignore` 가 `test-files/**` 만 제외하고 있었다. `test-workspace/**` 추가 → 다시 15 파일.

## Verification & Defect Resolution
```
npm run lint            → 오류 0
npm run verify-extract  → 7/7 passed
npm test (매트릭스)
  floor  1.74.0  (node 16.14.2): 42 → 44 passing · Exit 0
  stable 1.136.1 (node 24.18.1): 42 → 44 passing · Exit 0
npm run package         → 15 files, 2.43 MB (test-workspace 미포함 재확인)
```
커버리지 (`src` 그룹, stable 레그):

| 파일 | 이전 | 이후 |
|---|---|---|
| `languageExtensions.ts` | 91.35% | **99.58%** |
| `exclusions.ts` | 97.91% | **100%** |
| `binaryDetector.ts` | 87.70% | 88.69% |
| `documentExtractors.ts` | 76.99% | 76.99% (전량 `dist` 그룹에서 100%) |
| **src 전체** | **90.41%** | **93.94%** |

발견 결함 3건(잘못 통과하던 테스트 · 고아 · VSIX 오염) 전부 이번 사이클에서 해소.

## Reflection
- **Scope fit**: 충족. 이 사이클의 값어치는 커버리지 숫자가 아니라 **직전 사이클이 근거 없이
  적은 주장을 잡아낸 것**이다. "닿지 않는 곳이 없다"는 측정 가능한 명제였고, 측정하니 틀렸다.
- **반복되는 패턴**: cycle-12 와 cycle-17 이 같은 종류의 결함을 냈다 — *테스트가 통과하지만
  의도한 이유로 통과하지 않는다*. 둘 다 커버리지/직접 호출로만 드러났다. 단언이 초록이라는
  사실 자체는 그 단언이 무엇을 지나갔는지 말해 주지 않는다.
- **외부 시선**: VSIX 에 테스트 디렉터리가 실려 나가는 것은 사용자에게 직접 해롭진 않지만,
  패키지를 열어 본 사람에게 "이 확장은 무엇을 배포하는지 보고 있지 않다"로 읽힌다.
- **Philosophy drift**: 없음.
- **Roadmap impact**: 없음.

## Carry-Forward
- Actionable: 없음.
- Decisions Ledger (L1 self-decisions):
  - `D-28 · 커버리지 스크립트를 stable 레그 한쪽만 돌게` — 대안: 양쪽 레그. 트레이드오프:
    하한 레그의 커버리지를 못 봄 ↔ 실행 시간 절반. 같은 소스를 같은 테스트로 도는 이상 레그별
    커버리지 차이는 런타임 분기가 있을 때만 생기는데 이 코드베이스엔 없다.
    *되돌리려면*: `--label stable` 제거. 상태: **provisional**
  - cycle-01~16 의 27건 여전히 provisional.
- Blocked-on-Human (ledger): 변동 없음(3건).
- Structural Improvement Proposals:
  - `BinaryDetector` 캐시 축출(1000개 초과 시 앞에서 200개 삭제)이 미검증으로 남았다. FIFO 를
    전제하는데 `Map` 삽입 순서에 기대는 구조라 검증 가치는 있으나, 테스트가 1001개 실파일을
    만들어야 해서 스위트를 눈에 띄게 느리게 만든다. `updateCache` 를 순수 함수로 분리하면
    싸게 검증 가능 — **제안만 하고 이번 런에서는 하지 않는다**(구조 변경이므로 사람 판단).
- Pending Human Decisions: 변동 없음.
- Emergent Next Capability: `FRONTIER-OPEN: 남은 분기 공백 둘이 싸게 닫힌다 — exclusions 의 when 조건이 dotfile(확장자 없는 이름)에서 $(basename) 을 어떻게 푸는지, languageExtensions 의 isTextMimeType 이 언어 테이블 mimeTypes 로 매치되는 경로. 둘 다 의미가 있는 계약이고 각각 단언 한둘이다 [autonomous]`
- Roadmap Revisions: 없음.
- Next-Cycle Scope: 위 분기 공백 둘을 테스트로 닫고, 이번 런의 마지막 정합(버전·CHANGELOG·
  문서·패키지)을 확인한다.
