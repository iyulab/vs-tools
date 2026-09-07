# HANDOFF
> History: [HISTORY.md](HISTORY.md)

**Updated**: 2026-09-08 · **Root**: `claudedocs/`

## In flight

**없음** — 작업 트리 clean. 사이클 11~18 이 끝났고 예산 2를 남기고 조기 종료했다
(`FRONTIER-EXHAUSTED` + ladder 신호 없음, [cycle-18](cycle-logs/cycle-18.md)).

게시 가능한 산출물이 **셋**이고 어느 것을 낼지만 정해지지 않았다(HD-01).
전부 gitignore 대상이라 없어졌으면 해당 커밋에서 `npm run package` 로 재생성한다.

| 산출물 | `engines.vscode` | 담고 있는 것 |
|---|---|---|
| `…-1.5.0.vsix` | `^1.96.0` | LICENSE 정정 + 감사 수정 8건. **현재 검증 체계 이전** 산출물 |
| `…-1.6.0.vsix` | `^1.74.0` | 위 + 사용자 가시 변경 7건 |
| `…-1.7.0.vsix` | `^1.74.0` | 위 + 제외 규칙 위임 · 결함 3건 수정. 45 passing 으로 검증됨 |

셋은 포함 관계이고 뒤가 앞의 상위집합이다. **결정을 "어느 산출물이냐"가 아니라 "현재 소스를
낸다"로 다시 쓰는 편이 낫다** — 그러지 않으면 사용자 가시 변경이 생길 때마다 같은 결정이
재개된다(이번 런에서 실제로 그랬다).

## Next

**`git push`** — 이것 하나가 남은 백로그의 대부분을 푼다. 미push 커밋 **20건 이상**이 쌓여 있고
(이번 런 이전 것 포함), 두 CI 워크플로는 경로 필터가 있지만 **미push 범위가 둘 다 건드리므로
둘 다 발화한다**(실측 확인). 첫 실행이 초록이면 지금 막혀 있는 것 넷이 한꺼번에 열린다:

1. README 검증 배지 (Phase 3) — 깨진 배지를 먼저 심지 않으려면 초록 확인이 선행
2. VSSDK/SDK pin 최신화 (Phase 4) — 먼저 올리면 첫 실패 원인이 pin 인지 워크플로인지 갈리지 않는다
3. 레거시 확장 빌드 베이스라인 (Phase 4) — 개발 머신에 MSBuild 가 없음이 실측됐다
4. 서명 제거(HD-04, 결정 완료·선행조건만 남음) 및 디렉터리명 정리

첫 실행이 빨간 경우의 유력 후보는 여전히 **ubuntu/macos 러너에서 VS Code 1.74(Electron 19)가
뜨는지** 하나다. `fail-fast: false` 라 한 OS 가 실패해도 나머지 결과는 보인다.
push 이후에는 사람 개입 없이 진행 가능하다.

## Waiting on you

> 이번 런에서 해소돼 이 목록에서 빠진 것: **HD-05**(제외 규칙 방향 → 편집기 위임, cycle-11·12)
> · **HD-07**(`@iyulab/undoc` 레거시 Office 요청 → 업스트림 백로그 등록, cycle-13).

### HD-01 게시할 대상 — 산출물 셋 중 하나가 아니라 "현재 소스(1.7.0)"로 정하는 것을 권한다
1.5.0 은 `engines ^1.96.0` 이고 현재 테스트 매트릭스가 검증한 적이 없는 산출물이다.
1.6.0·1.7.0 은 포함 관계이며 1.7.0 이 45 passing 으로 검증된 최신이다.

### HD-09 폴더 복사에서 제외된 파일 수를 알릴지
지금은 알리지 않는다(편집기도 숨긴 파일을 알리지 않는다는 일관성). 알리면 투명해지지만 폴더
복사마다 알림이 떠 소음이 된다. 알림 소음과 투명성의 교환이라 사람 판단 영역이다.

### HD-02 Open VSX 게시가 네임스페이스 부재로 막혀 있다
- **Blocker**: 네임스페이스 `iyulab` 이 존재하지 않는다. `ovsx create-namespace` 는 유사성
  검사(`JyuLab`)로 거부된다.
- **Tried**: 이의제기 이슈 [open-vsx.org#13066](https://github.com/EclipseFdn/open-vsx.org/issues/13066)
  등록. **2026-09-07 재확인 — 여전히 OPEN, 코멘트 0건.**
- **Unblocks it**: Eclipse 관리자가 네임스페이스를 생성해 주는 것. 선례상 이어서 Marketplace
  퍼블리셔 소유 확인을 요구할 수 있다 — `iyulab.com` DNS TXT / `@iyulab.com` 도메인 메일 /
  Marketplace 퍼블리셔에 Open VSX 관리자 ID 임시 Reader 초대 중 택1로 준비해 둘 것.

### HD-06 바이너리 `.hwp` 픽스처가 사실상 비어 있어 그 경로가 스모크 테스트만 된다
- **Blocker**: 본문이 있는 `.hwp` 문서. `sample.hwp` 는 본문이 10자뿐임을 실측했다.
- **Tried**: HWPX 는 ZIP 이라 직접 만들었다(`test-files/rich.hwpx`, 453자·10문단). 바이너리
  `.hwp` 는 압축 레코드 스트림을 쓰는 복합 파일이라 같은 방법이 통하지 않는다. 제3자 문서
  반입은 공개 리포의 출처·라이선스 문제로 배제.
- **Unblocks it**: `@iyulab/unhwp` 리포의 테스트 픽스처, 또는 한컴 제품으로 직접 저장한 표본 하나.

### HD-08 CI 두 워크플로가 한 번도 실행되지 않았다
- **Blocker**: push 가 사람 게이트다(중앙지침 §10).
- **Tried**: CI 가 부르는 모든 명령을 clean `npm ci` 이후 로컬 재현. 이번 런에서 두 워크플로의
  **경로 필터가 미push 범위와 실제로 겹치는지** 대조했다 — `copy-text-selected-files/**` 와
  워크플로 파일 자신이 모두 diff 에 있어 **둘 다 발화한다**.
- **Unblocks it**: `git push`.

## Decided this session

### 세션 재개 시점(2026-09-07, resume)의 자율 결정

- **HD-05 = 편집기 위임** — 복사 제외 규칙을 확장 전용 설정으로 노출하지 않고 편집기의
  `files.exclude`(+`search.exclude`)에 위임하고, 무조건 dotfile 스킵을 폐지한다.
  *되돌리려면*: `getAllFilesRecursively` 에 하드코딩 스킵 목록을 복원하고 위임 코드를 제거한다.
  **→ cycle-11 에서 구현 완료.** 설계 중 실측으로 두 전제가 정정됐다:
  `findFiles(pattern, undefined)` 는 `search.exclude` 를 적용하지 않고(1.74 타이핑 명시)
  워크스페이스 밖을 보지 못하며, picomatch 는 `[!...]` 부정을 VS Code 와 반대로 읽는다.
- **HD-07 = docket item 으로 낸다** — `@iyulab/undoc` 레거시 Office 지원 요청.
  *되돌리려면*: 해당 item 을 `archive_item` 한다. **→ cycle-13 에서 `#202` 등록 완료.**

### 사이클 11~18 의 자율 결정

이번 런의 신규 L1 결정은 **7건**(D-22~D-28)이고, 각각의 대안·트레이드오프·되돌리는 방법은
[cycle-logs/RUN-SUMMARY-2026-09-08.md](cycle-logs/RUN-SUMMARY-2026-09-08.md) §3 에 표로 있다.
직전 런의 21건(D-01~D-21)과 함께 **전부 provisional** 상태다.

다음 선택에 직접 영향을 주는 것만 옮긴다:

- **`minimatch@^9.0.9` 를 런타임 의존성으로 추가하고 최신 10 을 쓰지 않는다** — 10 의
  `engines.node` 가 `18 || 20 || >=22` 인데 이 확장의 하한 런타임은 Node 16.14.2 다.
  *재개 조건*: `engines.vscode` 하한이 Node 18+ 런타임으로 올라가는 것.
- **`out`·`dist`·`build` 가 이제 폴더 복사에 기본 포함된다** — 어느 편집기 기본값도 이들을
  숨기지 않기 때문이다. 근거는 "탐색기에 보이는 것을 말없이 빼지 않는다" 하나다 —
  검색과 같은 동작은 **아니다**(`search.useIgnoreFiles` 기본값 때문에 Find in Files 는
  `.gitignore` 대상을 건너뛰지만, 이 구현은 `.gitignore` 를 보지 않는다).
  *되돌리려면*(사용자 쪽): `"search.exclude": { "**/dist": true }`.
- **소스 버전을 1.7.0 으로 상승** — 게시 대기 중인 산출물이 재패키징으로 덮어써지지 않게 한다.

사람이 내린 결정(이전 세션): 게시 시점 = 지금 · 인코딩 계약 = 편집기 위임 ·
`Key.snk` = 서명 자체를 제거(실행은 빌드 검증 이후).

## State of play

- **브랜치**: `main` · **git status**: clean · **미push 커밋 20건 이상**
- **lint**: 통과 — `eslint src`(ESLint 10 flat config), 오류 0
- **build**: 통과 — `webpack --mode production`, WASM 3종 번들 포함
- **verify-extract**: **7/7 passed**
- **`npm test`**: **45 passing · Exit 0 (양쪽)** — 이번 런에서 28 → 45
  - floor: `vscode 1.74.0 · node 16.14.2 · electron 19.1.8`
  - stable: `vscode 1.136.1 · node 24.18.1 · electron 42.10.0`
  - 스위트는 이제 **워크스페이스 폴더를 연 상태**로 돈다(cycle-14) — 그 전에는 실사용의
    기본 형태인 워크스페이스 기준 경로 해석이 통째로 미검증이었다
- **커버리지**: `npm run coverage` — `src` 94.09% (statements) / 91.76% (branches).
  두 그룹을 따로 읽는다: `src` 는 tsc 산출물을 import 하는 테스트, `dist` 는 확장 호스트가
  실제로 로드한 번들. 한쪽의 공백이 다른 쪽에서 덮여 있을 수 있다
- **패키징**: `copy-text-selected-files-1.7.0.vsix` (15 files, 2.43 MB).
  내부 실측: `version 1.7.0` · `engines ^1.74.0` · `license MIT` · 테스트 디렉터리 미포함
- **CI**: **미검증** — 두 워크플로 모두 실행된 적 없다(HD-08). 확인하려면 push.
- **업스트림 아이템**: `#202`·`#204`(`iyulab/undoc`) · `#203`(`iyulab/unpdf`) — 전부 open.
  현황은 `list_items(requester="iyulab/vs-tools")` 가 실시간으로 답한다
- **npm audit**: 잔여 4건(2 low·1 moderate·1 high) 전부 `@vscode/test-cli`→`mocha` 경유
  devDependency. 해소 경로가 다운그레이드뿐이라 미적용, 배포 번들에는 포함되지 않는다
