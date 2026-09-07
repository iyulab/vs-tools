# Cycle 13: 업스트림 핸드오프를 docket 으로 정리
Date: 2026-09-07
Root: `claudedocs/`
Budget: 10
Start: 11
Status: complete

## Re-plan
트리거 ⚪ NONE. cycle-12 의 Next-Cycle Scope 를 그대로 받았다. 이 사이클은 비코드 작업이다 —
업스트림으로 넘길 것을 넘기고, 로컬 이슈 폴더의 매체 규약을 실제 상태와 일치시킨다.

## Scope & Implementation
### 1. `@iyulab/undoc` 레거시 Office 지원 요청 (HD-07, 재개 세션에서 방향 결정)
docket item **`#202`** (`iyulab/undoc`, requester `iyulab/vs-tools`).
§3 안쪽 판정의 근거를 본문에 명시했다 — 패키지가 `description` 에서 자기 범위를
"**Office** document extraction" 으로 선언하고 있어 OOXML 한정이 아니며, 제3의 소비자도 같은
자리에서 같은 경계를 자기 코드에 다시 표현하게 된다. 따라서 §4 의 cross-consumer 게이트를
적용하지 않는다. 요청은 불평이 아니라 형태로 냈다 — (1) 세 형식의 본문 텍스트 추출,
(2) 지원 형식 목록의 런타임 질의 표면(소비자마다 확장자 목록을 하드코딩해 두고 조용히
뒤처지는 문제라 1번과 독립적으로도 가치가 있다).

### 2. 매체 이관 중 **현재 버전 재확인** — 두 건이 실제로 재현됐다
`ISSUE-unpdf-20260707` 은 매체 전환 이전 작성분이라 이관 대상이었다. 옮기면서 잔여가 지금도
참인지 확인했고(0.7.1/0.5.3 이 아니라 **0.17.0/0.9.0** 기준), 참이었다.

- **`#203`** (`iyulab/unpdf`): README 의 **첫 번째** 사용 예제가 동작 불가. 실측 —
  `default export: undefined · has init: undefined · exports: ParseOptions, PdfDocument, parse,
  parseWithOptions`. README 는 `import init, {...}` + `await init()` 를 시킨다. 처음 쓰는
  소비자가 예외 없이 첫 줄에서 막힌다.
- **`#204`** (`iyulab/undoc`): npm 게시본에 **README 자체가 없다**
  (`npm view @iyulab/undoc readme` → `No README data found!`). 형제 패키지 `unpdf`·`unhwp` 는
  둘 다 있다 — 셋을 함께 쓰는 소비자가 바로 체감하는 비일관이다.
- `#203`↔`#204` 는 `related:` 로 상호 참조시켰다(같은 계열: 게시본의 자기 기술).
- 이관하지 **않은** 것: `bundler` target 정책 자체는 2026-07-08 업스트림이 의도된 정책으로
  확정해 종결됐고 이 확장은 webpack 으로 완결된다. 무번들러 dual-exports 는 수요 대기 그대로다.
  새 아이템을 내지 않았다 — 종결된 것을 매체만 바꿔 되살리지 않는다.

### 3. 폴더 규약 정리
`claudedocs/issues/` 는 이제 **자기·엄브렐러 소유 타깃 전용**이다. 파일에 Resolution(이관 경위 +
아이템 대조표)을 적은 뒤 `git mv` 로 `closed/` 로 보냈고, INDEX 에서 행을 빼고 규약을 명문화했다
— 다음 세션이 "왜 여기 제3자 이슈가 없지"를 다시 묻지 않도록.

## Verification & Defect Resolution
코드 변경이 없어 테스트 대상이 아니다. 대신 이 사이클의 주장들을 실측으로 확인했다:
```
npm view @iyulab/undoc readme     → ERROR: No README data found!
node --input-type=module          → default export: undefined / has init: undefined
list_items(topic="iyulab/unpdf")  → 기존 3건 전부 closed·무관 (중복 없음 확인 후 생성)
list_items(topic="iyulab/undoc")  → 0건 (topic 신규)
search_items("legacy office...")  → 0건
```
`git mv` 후 폴더 상태 확인: `issues/` 루트에 TRIAGE 1건(미결)만 남았다 — 불변식대로
"루트에 있다 = 열려 있다"가 성립한다. 결함 없음.

## Reflection
- **Scope fit**: 충족. 더해서, 이관을 "파일 옮기기"로 처리하지 않고 재확인을 거친 것이
  두 건의 실재하는 결함을 드러냈다. 낡은 초안을 그대로 옮겼다면 0.7.1 기준 서술이 그대로
  업스트림에 갔을 것이다.
- **외부 시선**: `#203`·`#204` 는 업스트림 입장에서 "소비자가 불평한다"가 아니라 "게시본이
  자기를 설명하지 못한다"는 사실 보고다 — 재현 절차와 실측 출력이 본문에 있다.
- **Philosophy drift**: 없음. GitHub 직접 등록 없음, PR 없음, 전부 docket item.
- **Roadmap impact**: 「알려진 미해결」의 `ISSUE-unpdf-…` 항목 종결.

## Carry-Forward
- Actionable: 없음.
- Decisions Ledger (L1 self-decisions):
  - `D-25 · 이관 중 발견한 두 건을 별도 아이템으로 분리` — 대안: 한 아이템에 묶기.
    트레이드오프: 아이템 수 증가 ↔ topic 이 다르면(`unpdf` vs `undoc`) 묶을 수 없고, 묶으면
    한쪽 해소가 다른 쪽을 가린다. *되돌리려면*: 한쪽을 `duplicate` 로 종결하고 본문 병합.
    상태: **provisional**
  - cycle-01~11 의 24건 여전히 **provisional**.
- Blocked-on-Human (ledger): 변동 없음(3건).
- Structural Improvement Proposals: 없음 신규.
- Pending Human Decisions: 변동 없음.
- Emergent Next Capability: `FRONTIER-OPEN: 워크스페이스 폴더 기준 경로 해석이 검증되지 않았다 — cycle-11 이 도입한 제외 glob 은 basePath 기준 상대경로에 맞춰지는데, 통합 테스트는 전부 워크스페이스 밖 임시 디렉터리를 쓴다. 즉 resolveBasePath 의 워크스페이스 분기와 그 위의 제외 판정이 한 번도 실행되지 않았다 [autonomous]` · `FRONTIER-OPEN: 루트 README 가 확장의 제외 동작 변경을 반영하지 않았다 [autonomous]`
- Roadmap Revisions: 「알려진 미해결」에서 `ISSUE-unpdf-20260707-…` 항목 제거(종결·이관 완료).
  `issues/INDEX.md` 비고에 제3자 타깃 규약 명문화.
- Next-Cycle Scope: 확장 호스트 테스트가 **실제 워크스페이스 폴더를 연 상태**를 덮도록 만들고,
  그 위에서 제외 glob 이 워크스페이스 루트 기준으로 해석되는지 고정한다. 멀티루트 그룹핑
  (`generateFileStructure` 의 basePath 분리)도 같은 자리에서 확인 가능한지 함께 본다.
