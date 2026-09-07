# Cycle 11: 복사 제외 규칙을 편집기 설정에 위임
Date: 2026-09-07
Root: `claudedocs/`
Budget: 10
Start: 11
Status: complete

## Re-plan
트리거 🟡 SCOPE ADJUST. 직전 런은 `FRONTIER-EXHAUSTED` 로 끝났으나, 그 근거였던
"남은 사용자 요구(제외 규칙 설정화)는 discussion-class 다"가 **해소됐다** — 재개 세션에서
방향이 결정돼 HANDOFF `## Decided this session` 에 기록됐다(HD-05·HD-07). discussion-class 였던
후보 둘이 autonomous-eligible 로 바뀌었으므로 frontier 는 더 이상 비어 있지 않다.

조정한 것: 재개 시점 결정문은 이 작업을 "1.6.0 게시 **이후**"로 적었다. 그러나 게시는
사람 게이트 뒤에 무기한 있고, `1.6.0.vsix` 는 **이미 빌드돼 디스크에 있어** 소스 변경의
영향을 받지 않는다 — 순서를 지키는 목적(대기 중 산출물이 덮어써지지 않을 것)이 버전 상승으로
이미 구조적으로 달성돼 있다. 따라서 지금 착수해도 게시를 지연시키지 않는다.

Blocked 원장 3건 재확인: Marketplace 게시(HD-01 미응답, 변동 없음) · Open VSX 네임스페이스
(재개 세션에서 [#13066](https://github.com/EclipseFdn/open-vsx.org/issues/13066) 실측 — 여전히
OPEN·코멘트 0건) · CI 첫 실행(push 미응답). 전부 유지.

## Scope & Implementation
**복사 제외 규칙을 확장의 사적 규칙에서 편집기 설정으로 옮겼다.**

종전 규칙은 `getAllFilesRecursively` 안의 하드코딩 목록이었다 — 이름이 `.` 으로 시작하면
무조건, 그리고 `node_modules`/`out`/`dist`/`build`. 사용자가 볼 수도 바꿀 수도 없는 두 번째
규칙 집합이었고, **사용자가 탐색기에서 직접 고른** `.env`·`.eslintrc.json` 까지 이유 없이
떨어뜨렸다.

- `src/exclusions.ts` **신설**(순수 모듈, `vscode` 비의존 — `notices.ts` 가 세운 패턴을 따른다).
  `files.exclude`·`search.exclude` 설정 형태를 그대로 받아 판정기를 만든다. `when` 조건
  (`{ "when": "$(basename).ts" }` — 같은 이름의 형제가 있을 때에만 숨김)까지 지원한다.
- `src/extension.ts`: 하드코딩 목록 제거. `readExcludeMatcher(uri)` 가 두 설정을 리소스
  스코프로 읽고, 순회가 그것으로 가지친다. **직접 고른 파일에는 적용하지 않는다** —
  `collectTargets` 가 이미 `stats.isDirectory()` 로 갈라 놓아 구조가 이미 그 형태였다.
- `package.json`: `minimatch@^9.0.9` 를 런타임 의존성으로 추가. 버전 1.7.0 으로 상승.
- 테스트 10건 신설(순수 9 + 확장 호스트 통합 1). README·CHANGELOG 갱신.

### 설계 근거 — 실측으로 갈린 것 둘
1. **`workspace.findFiles(pattern, undefined)` 는 쓸 수 없다.** 1.74 타이핑이 명시한다:
   `undefined` 일 때 적용되는 것은 "`files.exclude`-setting **but not `search.exclude`**".
   즉 이 API 에 맡기면 `node_modules` 가 그대로 딸려 온다(어느 기본값에도 `files.exclude`
   쪽엔 없다). 게다가 `findFiles` 는 워크스페이스 폴더 안만 본다 — 이 확장은
   `resolveBasePath` 가 명시하듯 **워크스페이스 밖 파일도 복사 대상**이라 능력 축소가 된다.
2. **picomatch 가 아니라 minimatch.** VS Code 문서가 보장하는 `[!...]`(문자 범위 부정)를
   picomatch 는 4.0.7 에서도 **반대로** 읽는다 — 실측:
   `example.[!0-9]` 가 `example.0` 에 매치되고 `example.a` 에 매치되지 않았다. minimatch 9.0.9
   는 둘 다 문서대로다. minimatch **10** 은 `engines.node` 가 `18 || 20 || >=22` 라 이
   확장의 하한(확장 호스트 Node 16.14.2)을 벗어나므로 9 로 고정했다 — 근거 있는 고정이며
   재개 조건과 함께 ROADMAP 「알려진 미해결」에 등재했다.
   minimatch 옵션은 VS Code 문법에 맞춰 `dot`·`nonegate`·`nocomment` 를 켠다.

## Verification & Defect Resolution
```
npm run lint            → 오류 0
npm run compile         → webpack 성공 (WASM 3종 포함)
npm run verify-extract  → 7/7 passed
npm test (매트릭스, 2회 실행)
  floor  1.74.0  (node 16.14.2): 37 → 38 passing · Exit 0
  stable 1.136.1 (node 24.18.1): 37 → 38 passing · Exit 0
npm run package         → copy-text-selected-files-1.7.0.vsix (15 files, 2.43 MB)
```
`minimatch@9` 가 하한 런타임에서 실제로 도는지는 **선언된 engines 를 믿지 않고** floor 레그
(Node 16.14.2)에서 통과하는 것으로 확인했다. 번들은 2.42 → 2.43 MB(+약 10 KB).

**실제 표면 확인**: 확장 호스트 통합 테스트를 신설해 임시 폴더(`node_modules/pkg/index.js` ·
`.git/HEAD` · `.env` · `main.txt`)를 선택시켰다. `node_modules` 와 `.git` 은 산출물에 없고
`.env` 는 있다 — `search.exclude` 를 함께 읽지 않았다면 첫 단언이 깨진다. 결함 없음.

## Reflection
- **Scope fit**: 충족. 결정된 방향(위임·전용 설정 표면 없음·dotfile 일괄 스킵 폐지)을 그대로 냈다.
- **외부 시선**: 이 확장을 처음 쓰는 사람이 "왜 `.env` 가 안 따라왔지"를 겪지 않는다. 반대로
  뺄 것이 있으면 편집기에 이미 있는 자리에 적으면 되고, 그 설정은 탐색기·검색에도 함께 듣는다.
- **인정할 트레이드오프**: `out`·`dist`·`build` 는 어느 편집기 기본값에도 없어 이제 기본으로
  **포함된다**. `.venv`·`.idea` 처럼 기본값이 잡지 않는 숨김 디렉터리도 마찬가지다. 이것은
  결함이 아니라 위임의 귀결이다. 총량
  상한과 누락 보고가 완충하고, 되돌리는 자리는 `search.exclude` 한 곳이다. CHANGELOG·README 에
  명시했다.
  <sub>**정정**(cycle-18 마감 시점): 이 문단은 처음에 "편집기의 Find in Files 도 정확히 같게
  동작한다"고 적었으나 **사실이 아니다** — `search.useIgnoreFiles` 기본값이 `true` 라 검색은
  `.gitignore` 대상을 건너뛴다. 우리 구현은 `.gitignore` 를 보지 않으므로 두 동작은 다르다.
  이 결정을 지지하는 근거는 "탐색기에 보이는 것을 말없이 빼지 않는다" 하나이며, 그것으로 충분하다.</sub>
- **Philosophy drift**: 없음. 오히려 줄었다 — 편집기가 이미 소유한 개념의 재구현을 걷어냈다.
- **Roadmap impact**: (a) HD-05 항목 종결. (b) minimatch 9 고정이 새 「알려진 미해결」 1건.
- **발견한 중복**: `languageExtensions.ts` 의 `EXCLUDED_PATTERNS`(`.DS_Store`·`Thumbs.db`)가
  **두 번째 보이지 않는 제외 목록**으로 남아 있다 — 이번 사이클이 걷어낸 것과 같은 종류다.
  게다가 두 이름 모두 편집기 기본값이 이미 잡고, 확장자·MIME 어느 쪽으로도 텍스트로 판정되지
  않아 실질적으로 중복일 가능성이 높다. 확인 후 제거 대상 → 다음 사이클 스코프.

## Carry-Forward
- Actionable: 없음(이번 사이클 결함 0).
- Decisions Ledger (L1 self-decisions):
  - `D-22 · minimatch@^9.0.9 를 런타임 의존성으로 추가` — 대안: 직접 glob 구현(부분 지원이
    되어 「요구 축소」) · picomatch(부정 문자 범위를 반대로 읽음, 실측) · `findFiles` 위임
    (`search.exclude` 미적용 + 워크스페이스 밖 능력 상실, 타이핑 실측). 트레이드오프: 런타임
    의존성 +1(약 10 KB) ↔ VS Code 문법 전체를 문서대로 지원. 다섯 렌즈: 표준(Node 생태계의
    표준 매처) · 근본(부분 구현이 아님) · 철학(편집기 문법에 대한 충실성). *되돌리려면*:
    의존성 제거 후 `src/exclusions.ts` 삭제, `getAllFilesRecursively` 의 하드코딩 목록 복원.
    상태: **provisional**
  - `D-23 · minimatch 를 최신(10)이 아니라 9 로 고정` — 대안: 10 을 쓰고 하한을 올린다
    (호환 범위 축소, cycle-01 결정과 정면 충돌). 트레이드오프: 한 메이저 뒤처짐 ↔ 선언된
    `engines`(Node 18+)를 이 확장의 하한(Node 16.14.2)에서 어기지 않음. *되돌리려면*:
    `engines.vscode` 하한이 Node 18+ 런타임으로 올라가는 날 `minimatch@10` 으로 상승.
    상태: **provisional**
  - `D-24 · 제외된 파일은 알리지 않는다` — 대안: 「N개가 제외됐다」 알림. 트레이드오프:
    폴더 복사마다 알림이 떠 소음이 됨 ↔ 침묵. 편집기도 숨긴 파일을 알리지 않으므로 위임
    원칙과 일관된다. *되돌리려면*: `notices` 에 항목 추가. 상태: **provisional**
  - cycle-01~10 의 21건은 여전히 **provisional** — RUN-SUMMARY-2026-09-07 §3 참조.
- Blocked-on-Human (ledger):
  - `BLOCKED-ITEM: Marketplace 게시` — **후보가 셋이 됐다**(1.5.0 / 1.6.0 / 1.7.0). 시도한 것:
    셋 다 패키징·검증 완료, 재개 세션에서 1.6.0 추천 제시. 해소 조건: 사람이 대상을 정하고 실행.
  - `BLOCKED-ITEM: Open VSX 네임스페이스 iyulab` — Eclipse 관리자 응답 대기. 시도한 것:
    이의제기 이슈 등록, 이번 세션 재확인(OPEN·코멘트 0). 해소 조건: 관리자 응답.
  - `BLOCKED-ITEM: CI 첫 실행 확인` — 시도한 것: CI 가 부르는 명령 전량 로컬 재현, 두 워크플로의
    경로 필터가 미push 범위와 실제로 겹치는지 대조(겹친다 — 둘 다 발화한다). 해소 조건: `git push`.
- Structural Improvement Proposals: `languageExtensions.ts` 의 `EXCLUDED_PATTERNS` 중복 제거
  (다음 사이클 스코프로 승격) · README 검증 배지(CI 초록 선행) · VSSDK pin 최신화(CI 초록 선행).
- Pending Human Decisions: 바이너리 `.hwp` 픽스처 확보(HD-06) · 게시 대상 버전(HD-01) ·
  push 시점.
- Emergent Next Capability: `FRONTIER-OPEN: languageExtensions.ts 의 EXCLUDED_PATTERNS 를 확인 후 제거 — 이번 사이클이 걷어낸 것과 같은 종류의 두 번째 보이지 않는 제외 목록이고, 두 이름 모두 편집기 기본값과 형식 판별 양쪽에 이미 걸린다 [autonomous]` · `FRONTIER-OPEN: @iyulab/undoc 레거시 Office 지원 요청을 docket item 으로 등록 (HD-07, 방향 결정 완료) [autonomous]` · `FRONTIER-OPEN: 폴더 복사에서 제외된 파일 수를 알릴지 — 알림 소음과 투명성의 교환이라 사용자 판단이 필요 [discussion]`
- Roadmap Revisions: Phase 2 아래 있던 "제외 규칙 방향"(Pending Human Decision)이 결정·구현으로
  종결 → `HISTORY.md` 이관. 「알려진 미해결」에 minimatch 9 고정과 재개 조건 추가.
- Next-Cycle Scope: `languageExtensions.ts` 의 `EXCLUDED_PATTERNS` 가 실제로 중복인지 확인하고
  (확장자·MIME·바이너리 판별 각 경로에서 `.DS_Store`·`Thumbs.db` 가 어떻게 처리되는지 실측),
  중복이면 제거해 제외 개념의 단일 출처를 확정한다.
