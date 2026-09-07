# HANDOFF
> History: [HISTORY.md](HISTORY.md)

**Updated**: 2026-09-07 · **Root**: `claudedocs/`

## In flight

**없음** — 세션은 깨끗하게 끝났다. 작업 트리 clean, 커밋 9건(전부 미push).

게시 가능한 산출물이 **둘** 있고 어느 쪽을 낼지만 정해지지 않았다(HD-01).
둘 다 gitignore 대상이라 없어졌으면 `npm run package` 로 재생성한다.

| 산출물 | 담고 있는 것 |
|---|---|
| `copy-text-selected-files-1.5.0.vsix` | LICENSE 정정 + 감사 수정 8건 (직전 세션에 승인받은 대상) |
| `copy-text-selected-files-1.6.0.vsix` | 위 + 이번 런의 사용자 가시 변경 7건 |

## Next

**CI 두 워크플로의 첫 실제 실행을 확인한다** (ROADMAP Phase 3 첫 항목).
`.github/workflows/verify.yml`·`verify-legacy.yml` 은 이번 세션에 만들어졌지만 **한 번도
돌지 않았다.** 사람이 push 하면 실행되고, 그 결과가 지금 막혀 있는 것 넷을 한꺼번에 푼다:

1. README 검증 배지 (Phase 3) — 깨진 배지를 먼저 심지 않으려면 초록 확인이 선행
2. VSSDK/SDK pin 최신화 (Phase 4) — 먼저 올리면 첫 실패 원인이 pin 인지 워크플로인지 갈리지 않는다
3. 레거시 확장 빌드 베이스라인 (Phase 4) — 개발 머신에 MSBuild 가 없음이 실측됐다
4. 서명 제거(HD-04, 결정은 끝났고 선행조건만 남음) 및 디렉터리명 정리

첫 실행이 빨간 경우의 유력 후보는 **ubuntu/macos 러너에서 VS Code 1.74(Electron 19)가 뜨는지**
하나다. `fail-fast: false` 라 한 OS 가 실패해도 나머지 결과는 보인다.
autonomous-eligible — push 이후에는 사람 개입 없이 진행 가능하다.

## Waiting on you

### HD-01 게시할 버전을 1.5.0(승인분)으로 할지 1.6.0(이번 런이 사용자 가시 변경 7건을 더 얹음)으로 할지

### HD-05 복사 제외 규칙을 하드코딩 유지 / 확장 설정으로 노출 / 편집기의 `files.exclude`·`.gitignore` 존중 중 무엇으로 갈지

### HD-07 `@iyulab/undoc` 에 레거시 Office(.doc/.xls/.ppt) 지원 요청을 docket item 으로 낼지

### HD-02 Open VSX 게시가 네임스페이스 부재로 막혀 있다
- **Blocker**: 네임스페이스 `iyulab` 이 존재하지 않는다. `ovsx create-namespace` 는 유사성
  검사(`JyuLab`)로 거부된다.
- **Tried**: 토큰으로 `create-namespace` 실행 → 정책 거부(401 아님, 토큰·Publisher Agreement 유효).
  선례 조사 후 `Claim namespace ownership` 템플릿으로 이의제기 이슈
  [open-vsx.org#13066](https://github.com/EclipseFdn/open-vsx.org/issues/13066) 등록(코멘트 0건).
- **Unblocks it**: Eclipse 관리자가 네임스페이스를 생성해 주는 것. 선례상 이어서 Marketplace
  퍼블리셔 소유 확인을 요구할 수 있다 — `iyulab.com` DNS TXT / `@iyulab.com` 도메인 메일 /
  Marketplace 퍼블리셔에 Open VSX 관리자 ID 임시 Reader 초대 중 택1로 준비해 둘 것.

### HD-06 바이너리 `.hwp` 픽스처가 사실상 비어 있어 그 경로가 스모크 테스트만 된다
- **Blocker**: 본문이 있는 `.hwp` 문서. `sample.hwp` 는 본문이 10자("Google")뿐임을 실측했다.
- **Tried**: HWPX 는 ZIP 이라 기존 한컴 산출물의 문단 구조를 복제해 직접 만들었다
  (`test-files/rich.hwpx`, 453자·10문단). 바이너리 `.hwp` 는 압축 레코드 스트림을 쓰는
  복합 파일이라 같은 방법이 통하지 않는다. 제3자 문서 반입은 공개 리포의 출처·라이선스 문제로 배제.
- **Unblocks it**: 같은 조직의 `@iyulab/unhwp` 리포가 가진 테스트 픽스처, 또는 한컴 제품으로
  직접 저장한 표본 하나.

### HD-08 CI 두 워크플로가 한 번도 실행되지 않았다
- **Blocker**: push 가 사람 게이트다(중앙지침 §10).
- **Tried**: CI 가 부르는 모든 명령을 clean `npm ci` 이후 로컬에서 재현(lint / 프로덕션 번들 /
  verify-extract / 확장 호스트 매트릭스). 액션 버전을 릴리스 API 로, NuGet pin 을 레지스트리
  인덱스로, 러너 이미지 구성(VS 2022 17.14 · VSSDK 컴포넌트 · 4.7.2/4.8 타게팅 팩)을 이미지
  매니페스트로 대조해 미지수를 축소.
- **Unblocks it**: `git push`.

## Decided this session

이번 세션의 자율 결정은 **21건**이고, 각각의 대안·트레이드오프·되돌리는 방법 한 줄까지
[cycle-logs/RUN-SUMMARY-2026-09-07.md](cycle-logs/RUN-SUMMARY-2026-09-07.md) §3 에 표로 있다.
다음 세션의 선택에 직접 영향을 주는 것만 여기 옮긴다.

- **`engines.vscode` 하한을 `^1.74.0` 으로** — 호환 범위 확대 ↔ 4년 된 베이스라인 지원.
  *되돌리려면*: `engines`·`@types/vscode`·`.vscode-test.mjs` 의 floor 를 **같은 값으로 함께** 올린다.
- **소스 버전을 1.6.0 으로 상승** — 번호 선소비 ↔ 게시 대기 중인 산출물이 재패키징으로
  덮어써지는 사고를 구조적으로 차단. *되돌리려면*: `package.json`·`CHANGELOG.md` 를 1.5.0 으로.
- **`@types/node` 를 `^16` 으로 내림** — 확장 호스트의 실제 하한 런타임이 Node 16.14.2 다.
  이 과정에서 컴파일이 `@types/node` 가 우연히 제공하던 `Symbol.dispose` 선언에 기대고 있었음이
  드러나 `tsconfig` 의 `lib` 에 명시했다. *되돌리려면*: 되올린다.
- **총량 상한 20 MiB, 파일 경계에서 절단** — 임의의 상수 ↔ 거대 복사 차단.
  *되돌리려면*: `MAX_TOTAL_SIZE` 변경.
- **정렬 로케일을 `en` 으로 고정** — 비ASCII 이름 순서가 사용자 로케일 감각과 다를 수 있음 ↔
  같은 입력이 기계마다 다른 산출물을 내지 않음. *되돌리려면*: `localeCompare` 의 두 번째 인자 제거.
- **TypeScript 7 보류** — typescript-eslint 8.69 의 peer 가 `>=4.8.4 <6.1.0` 이라 올리면 lint 가
  깨진다. *재개 조건*: typescript-eslint 의 TS 7 지원 릴리스.

사람이 내린 결정(직전 세션): 게시 시점 = 지금 · 인코딩 계약 = 편집기 위임 ·
`Key.snk` = 서명 자체를 제거(실행은 빌드 검증 이후). HD-01 은 산출물이 하나 더 생겨 재확인 대상이다.

## State of play

- **브랜치**: `main` · **git status**: **clean** · 커밋 9건, 전부 미push
- **lint**: 통과 — `eslint src`(ESLint 10 flat config), 오류 0
- **build**: 통과 — `webpack --mode production`, WASM 3종 번들 포함
- **verify-extract**: **7/7 passed** — 케이스별 기대 조각 배열 + 최소 길이
- **`npm test`**: **28 passing · Exit 0 (양쪽)**
  - floor: `vscode 1.74.0 · node 16.14.2 · electron 19.1.8`
  - stable: `vscode 1.136.1 · node 24.18.1 · electron 42.10.0`
  - 매트릭스는 이번 세션에 최소 3회 반복 실행해 flakiness 까지 확인했다
- **패키징**: `copy-text-selected-files-1.6.0.vsix` (15 files, 2.42 MB).
  내부 실측: `version 1.6.0` · `engines ^1.74.0` · `license MIT` · `activationEvents` 없음
- **CI**: **미검증** — 두 워크플로 모두 실행된 적 없다(HD-08). 확인하려면 push.
- **npm audit**: 잔여 4건(2 low·1 moderate·1 high) 전부 `@vscode/test-cli`→`mocha` 경유
  devDependency. 해소 경로가 다운그레이드뿐이라 미적용, 배포 번들에는 포함되지 않는다.
