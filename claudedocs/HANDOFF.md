# HANDOFF
> History: [HISTORY.md](HISTORY.md)

**Updated**: 2026-09-08 · **Root**: `claudedocs/`

## In flight

**없음.** 작업 트리 clean, 커밋 4건(이 문서 포함). 사이클 11~18 이 끝났고 예산 2를 남기고
조기 종료했다 — `FRONTIER-EXHAUSTED` + ladder 신호 없음
([RUN-SUMMARY-2026-09-08](cycle-logs/RUN-SUMMARY-2026-09-08.md)).

게시 가능한 산출물이 셋 있고 전부 gitignore 대상이다(없어졌으면 해당 커밋에서 `npm run package`).
셋은 포함 관계이며 뒤가 앞의 상위집합이다.

| 산출물 | `engines.vscode` | 검증 상태 |
|---|---|---|
| `…-1.5.0.vsix` | `^1.96.0` | 현재 테스트 매트릭스 **이전**에 만들어진 것 |
| `…-1.6.0.vsix` | `^1.74.0` | 28 passing 시점 |
| `…-1.7.0.vsix` | `^1.74.0` | **45 passing · 커버리지 94.09%** |

## Next

**자율로 실행 가능한 것이 남아 있지 않다** — 남은 백로그가 전부 `git push` 또는 사람 결정 뒤에
있다. 다음 세션의 모습은 push 여부로 갈린다.

**push 가 이뤄진 경우** — 스코프는 ROADMAP Phase 3 첫 항목이다: **두 CI 워크플로의 첫 실행
결과를 확인하고 후속을 진행한다.** 두 워크플로 모두 경로 필터가 있지만 미push 범위가 둘 다
건드리므로 **둘 다 발화한다**(diff 대조로 확인). CI 는 `working-directory:
copy-text-selected-files` 로 돌아 이번 런이 추가한 `./test-workspace` 경로도 안전하다.
초록이면 지금 막혀 있는 넷이 한꺼번에 열린다 — README 검증 배지 · VSSDK/SDK pin 최신화 ·
레거시 확장 빌드 베이스라인 · 서명 제거(HD-04, 결정 완료·선행조건만 남음)와 디렉터리명 정리.
빨간 경우의 유력 후보는 **ubuntu/macos 러너에서 VS Code 1.74(Electron 19)가 뜨는지** 하나이고,
`fail-fast: false` 라 한 OS 가 실패해도 나머지 결과는 보인다.

**push 가 없는 경우** — 자율 백로그는 말라 있다. `/iyu:backlog-discover` 로 다시 채우는 것이
다음 수순이다.

## Waiting on you

### HD-01 게시 대상을 산출물 지목(1.5.0/1.6.0/1.7.0)이 아니라 "현재 소스를 낸다"로 다시 쓸지, 그리고 이번에 낼 것은 무엇인지

### HD-10 Marketplace 게시를 Phase 3 CI 첫 실행 초록 확인 **뒤로** 옮길지 — 배치 테스트는 "뒤"를 가리키지만 이전 세션의 사람 결정("게시 시점 = 지금")과 정면으로 충돌한다

### HD-09 폴더 복사에서 편집기 설정으로 제외된 파일 수를 사용자에게 알릴지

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
- **Tried**: CI 가 부르는 모든 명령을 clean `npm ci` 이후 로컬 재현. 이번 세션에 두 워크플로의
  **경로 필터가 미push 범위와 실제로 겹치는지** 대조했다(둘 다 발화한다). CI 의
  `working-directory` 도 확인해 이번 런이 추가한 테스트 워크스페이스 경로가 안전함을 확인.
- **Unblocks it**: `git push`.

## Decided this session

**재개 시점(`/iyu:resume`)의 결정 2건 — 둘 다 이번 세션에 구현까지 끝났다.**

- **HD-05 = 편집기 위임** — 제외 규칙을 확장 전용 설정으로 노출하지 않고 `files.exclude` +
  `search.exclude` 에 위임하고 무조건 dotfile 스킵을 폐지한다.
  *되돌리려면*: `getAllFilesRecursively` 에 하드코딩 스킵 목록을 복원하고 위임 코드를 제거한다.
- **HD-07 = 업스트림에 요청한다** — `@iyulab/undoc` 레거시 Office 지원.
  *되돌리려면*: 등록한 아이템을 `archive_item` 한다.

**사이클 11~18 의 자율 결정 7건(D-22~D-28)** — 전문은
[RUN-SUMMARY-2026-09-08](cycle-logs/RUN-SUMMARY-2026-09-08.md) §3 의 표에 있다. 다음 선택에
직접 영향을 주는 셋만 옮긴다:

- **`minimatch@^9` 를 런타임 의존성으로 추가하고 최신 10 은 쓰지 않는다** — picomatch 는
  `[!...]` 부정을 문서와 반대로 읽고(4.0.7 실측), minimatch 10 의 `engines.node` 는 `18 ||
  20 || >=22` 라 이 확장의 하한(Node 16.14.2)을 벗어난다. `workspace.findFiles` 위임도
  불가하다 — `search.exclude` 를 적용하지 않고(1.74 타이핑 명시) 워크스페이스 밖을 못 본다.
  *되돌리려면*: 하한이 Node 18+ 런타임으로 올라가는 날 10 으로 상승.
- **`out`·`dist`·`build` 가 이제 폴더 복사에 기본 포함된다** — 어느 편집기 기본값도 이들을
  숨기지 않기 때문이다. 근거는 "탐색기에 보이는 것을 말없이 빼지 않는다" 하나다(검색과 같은
  동작은 아니다 — `search.useIgnoreFiles` 기본값 때문에 Find in Files 는 `.gitignore` 대상을
  건너뛰지만 이 구현은 `.gitignore` 를 보지 않는다).
  *되돌리려면*(사용자 쪽): `"search.exclude": { "**/dist": true }`.
- **소스 버전을 1.7.0 으로 상승** — 게시 대기 중인 산출물이 재패키징으로 덮어써지지 않게 한다.
  *되돌리려면*: `package.json`·`CHANGELOG.md` 를 되돌린다.

직전 런의 D-01~D-21 은 [RUN-SUMMARY-2026-09-07](cycle-logs/RUN-SUMMARY-2026-09-07.md) §3 에
있고 여전히 전량 provisional 이다.

사람이 내린 결정(이전 세션): 게시 시점 = 지금(→ HD-10 에서 재검토 대상) · 인코딩 계약 =
편집기 위임 · `Key.snk` = 서명 자체를 제거(실행은 빌드 검증 이후).

## State of play

- **브랜치**: `main` · **git status**: **clean**(post-commit 실측) · **미push 24건**
- **lint**: 통과 — `eslint src`, 오류 0
- **build**: 통과 — `webpack --mode production`, WASM 3종 번들 포함
- **verify-extract**: **7/7 passed**
- **`npm test`**: **45 passing · Exit 0 (양쪽)** — 이번 세션에서 28 → 45
  - floor: `vscode 1.74.0 · node 16.14.2 · electron 19.1.8`
  - stable: `vscode 1.136.1 · node 24.18.1 · electron 42.10.0`
  - 스위트는 이제 워크스페이스 폴더를 연 상태로 돈다 — 그 전에는 실사용의 기본 형태인
    워크스페이스 기준 경로 해석이 통째로 미검증이었다
- **커버리지**: `npm run coverage` — `src` 94.09%(statements) / 91.76%(branches).
  **두 그룹을 따로 읽는다**: `src` 는 tsc 산출물을 import 하는 테스트, `dist` 는 확장 호스트가
  로드한 번들. 한쪽의 공백이 다른 쪽에서 덮여 있을 수 있다
- **패키징**: `copy-text-selected-files-1.7.0.vsix` (15 files, 2.43 MB).
  내부 실측: `version 1.7.0` · `engines ^1.74.0` · `license MIT` · 테스트 디렉터리 미포함
- **CI**: **미검증** — 두 워크플로 모두 실행된 적 없다(HD-08). 확인하려면 push
- **업스트림 아이템**: 3건 open(`iyulab/undoc` 2 · `iyulab/unpdf` 1).
  현황은 `list_items(requester="iyulab/vs-tools")` 가 실시간으로 답한다
- **npm audit**: 잔여 4건(2 low·1 moderate·1 high) 전부 `@vscode/test-cli`→`mocha` 경유
  devDependency. 해소 경로가 다운그레이드뿐이라 미적용, 배포 번들 미포함
- **판단 보류 없이 남긴 미커밋 변경**: 없음
