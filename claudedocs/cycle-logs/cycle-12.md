# Cycle 12: 제외 개념의 단일 출처 확정 — 두 번째 목록이 삼킨 파일들
Date: 2026-09-07
Root: `claudedocs/`
Budget: 10
Start: 11
Status: complete

## Re-plan
트리거 ⚪ NONE. cycle-11 의 Next-Cycle Scope 를 그대로 받았다 —
`languageExtensions.ts` 의 `EXCLUDED_PATTERNS` 가 실제로 중복인지 확인하고, 중복이면 제거.
Blocked 원장 3건 변동 없음(같은 세션 내이고 전부 사람 응답 대기).

## Scope & Implementation
확인 결과는 **"중복"보다 나빴다 — 결함이었다.**

```ts
const EXCLUDED_PATTERNS = [ /\.DS_Store/, /Thumbs\.db/ ];
// isExcludedFile: EXCLUDED_PATTERNS.some(p => p.test(filePath))
```

정규식에 앵커가 없고 검사 대상이 파일명이 아니라 **경로 전체**다. 컴파일된 산출물로 실측:

| 입력 | 종전 | 지금 |
|---|---|---|
| `/x/Thumbs.db_backup/real.ts` | `null` (사라짐) | `typescript` |
| `/x/.DS_Store_notes/app.py` | `null` (사라짐) | `python` |
| `/x/my.DS_Store.md` | `null` (사라짐) | `markdown` |

즉 이름의 일부로만 포함해도, 심지어 **상위 디렉터리 이름에만** 들어 있어도 그 아래 모든 파일이
이유 없이 빠졌다. cycle-07·09 가 닫아 온 "말없이 사라지는 파일" 계열의 마지막 사례다.
대소문자도 비일관적이었다 — `thumbs.db`(소문자)는 이 목록에 걸리지 않고 바이너리 판별로 갔다.

- `src/languageExtensions.ts`: `EXCLUDED_PATTERNS` · `isExcludedFile` 제거, `getFileFormat`
  의 단계 주석 재번호(1~4).
- 테스트: 종전 `excluded files are rejected outright` 는 이제 참이 아닌 전제를 검사하고 있어
  실제 픽스처 기반 테스트로 교체(`.DS_Store` 를 실제로 만들어 바이너리 판별을 태운다) +
  위 회귀 3건 고정.
- CHANGELOG `[1.7.0]` 에 `### Fixed` 로 기재.

이로써 "무엇을 복사에서 뺄지"의 출처가 **편집기 설정 하나**로 확정됐다 — cycle-11 이 폴더
순회에서 걷어낸 목록과, 이번에 형식 판별에서 걷어낸 목록이 같은 종류였다.

## Verification & Defect Resolution
```
npm run lint            → 오류 0
npm run verify-extract  → 7/7 passed
npm test (매트릭스)
  floor  1.74.0  (node 16.14.2): 38 → 39 passing · Exit 0
  stable 1.136.1 (node 24.18.1): 38 → 39 passing · Exit 0
npm run package         → copy-text-selected-files-1.7.0.vsix (15 files, 2.43 MB)
```
제거 전후를 **컴파일된 `out/languageExtensions.js` 로 직접 호출해** 비교했다 — 주장으로
대체하지 않았다. 위 표가 그 출력이다.

## Reflection
- **Scope fit**: 충족. 스코프는 "중복 확인 후 제거"였고, 확인 과정에서 결함이 드러나 함께 고쳤다
  (STEP 4 규칙대로 결함은 같은 사이클에서 해소).
- **외부 시선**: 사용자에게 이 결함은 "가끔 파일이 빠진다"로 보였을 것이고, 원인을 추측할
  단서가 하나도 없었다 — 알림도 없었고 규칙은 소스 안에만 있었다.
- **왜 지금까지 안 보였나**: 기존 테스트가 `getFileFormat('/x/.DS_Store') === null` 을 검사하고
  있었다. 그 단언은 통과했지만 **의도한 이유로 통과한 것이 아니었다**. 테스트가 구현의 형태를
  그대로 반복하면 그 구현의 결함까지 함께 고정한다.
- **Philosophy drift**: 없음.
- **Roadmap impact**: 없음(백로그 항목이 아니라 cycle-11 에서 파생된 후속).

## Carry-Forward
- Actionable: 없음(발견 결함 3건 전부 이번 사이클에서 해소).
- Decisions Ledger (L1 self-decisions): 이번 사이클 신규 없음.
  cycle-01~11 의 24건은 여전히 **provisional**.
- Blocked-on-Human (ledger): 변동 없음 — `Marketplace 게시`(후보 셋, HD-01 미응답) ·
  `Open VSX 네임스페이스 iyulab`(Eclipse 응답 대기) · `CI 첫 실행 확인`(push 대기).
- Structural Improvement Proposals: 없음 신규.
- Pending Human Decisions: 변동 없음.
- Emergent Next Capability: `FRONTIER-OPEN: @iyulab/undoc 레거시 Office(.doc/.xls/.ppt) 지원 요청을 docket item 으로 등록 — 방향은 재개 세션에서 결정됐고(HD-07) 중복 없음도 실측됐다. cycle-07 이 낸 "지원하지 않는 형식" 안내가 영구 상태로 굳지 않게 하는 유일한 경로다 [autonomous]` · `FRONTIER-OPEN: ISSUE-unpdf-20260707 파일을 docket item 으로 이관 — 타깃이 제3자 리포라 중앙지침 §5 상 파일이 아니라 docket 이 정본 매체다 [autonomous]`
- Roadmap Revisions: 없음.
- Next-Cycle Scope: 업스트림 핸드오프 정리 — `@iyulab/undoc` 레거시 Office 지원 요청을
  docket item 으로 등록하고(HD-07), 매체 전환 이전 작성분인 `ISSUE-unpdf-20260707` 을
  docket 으로 이관해 `claudedocs/issues/` 를 자기·엄브렐러 소유 타깃 전용으로 정리한다.
