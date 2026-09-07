# HANDOFF
> History: [HISTORY.md](HISTORY.md)

**Updated**: 2026-09-07 (2차 — 코드 감사) · **Root**: `claudedocs/`

## In flight

**Open VSX 첫 게시 — 네임스페이스 승인 대기로 정지(변동 없음).**

- 막힌 지점: `ovsx create-namespace iyulab`이 `JyuLab`과 유사하다는 이유로 거부됨.
  이의제기 이슈 [EclipseFdn/open-vsx.org#13066](https://github.com/EclipseFdn/open-vsx.org/issues/13066)
  등록 완료(2026-09-07) → **Eclipse 관리자 응답 대기 중.**
- ⚠ **소스가 산출물보다 앞섰다.** 이번 감사로 런타임 결함 8건을 고쳤으므로
  `copy-text-selected-files-1.4.0.vsix`는 더 이상 **현재 소스**와 같지 않다.
  다만 그 파일은 여전히 커밋 `13f49b1`(v1.4.0) 소스와 일치하는 **유효한 산출물**이라
  그대로 게시할 수 있다 — 폐기 대상이 아니다. 무엇을 게시할지는 HD-01 이 정한다.
  단, 1.4.0 **번호로 재패키징하지는 말 것**(같은 번호에 다른 내용이 된다).
- 경위·근거·후속 절차 전문: [issues/TRIAGE-copy-text-selected-files-20260907-open-vsx-publish.md](issues/TRIAGE-copy-text-selected-files-20260907-open-vsx-publish.md) §4-A·§4-B

## Next

**감사 잔여분 처리** (ROADMAP Phase 3·4). 감사 보고서:
[plans/REVIEW-vs-tools-20260907-code-audit.md](plans/REVIEW-vs-tools-20260907-code-audit.md)

Phase 2(검증 강화)는 이번 세션에 **완료**됐다 — `npm test`가 스텁 1개에서 실제 명령을 실행하는
8개로 바뀌었고, 선언한 하한 VS Code 1.96.0에서 돈다. 이제 다음 둘이 열려 있다.

1. **`engines.vscode` 하한 조정** (Phase 3). 측정이 끝났다 — 1.96.0 = Node 20.18.1이고
   그 위에서 WASM 추출 테스트(unpdf·undoc·unhwp 3종)가 통과한다. 다음 단계는 `.vscode-test.mjs`에 더 낮은 버전
   (예: 1.82 = Node 18)을 넣어 같은 스위트를 돌리는 것. 통과하면 그 값으로 `engines.vscode`와
   `@types/vscode`를 함께 낮춘다. autonomous-eligible.
2. **검증 워크플로 신설** (Phase 4에서 분리). lint/build/test/verify-extract를 CI로 올린다.
   Phase 4의 "첫 수동 게시 성공 후" 조건은 **릴리스** 워크플로에 걸린 것이지 검증에는 무관하다.

## Waiting on you

### HD-01 무엇을 언제 게시할지 (선택지 3개)

이전 쟁점("1.4.0을 지금 게시할지, Phase 3 뒤로 묶을지")은 그대로 살아 있고, 감사가 선택지를
하나 더했다. 소스에는 이제 **사용자에게 보이는 결함 수정 8건**이 있다(워크스페이스 밖 파일
무시, 멀티루트 트리 오류, 심링크 무한 재귀, 인코딩 깨짐, 중복 복사, WASM 누수, Dockerfile
미인식, Windows 경로 구분자) — 라이선스 메타데이터 정정과는 급이 다르다.

- **(a) 지금 1.4.0 게시** — 기존 `.vsix`(커밋 `13f49b1` 소스와 일치)를 그대로 올린다.
  공개 노출 중인 LICENSE 결함 정정이 즉시 전달된다. 결함 수정 8건은 1.5.0으로 뒤따른다.
- **(b) 지금 1.5.0 게시** — 버전을 올리고 `npm run package`로 재패키징해 한 번에 전달한다.
  게시 횟수가 1회로 줄고, 라이선스 정정도 함께 나간다.
- **(c) Phase 3 뒤 1.5.0** — `engines` 하향까지 묶는다. 그동안 위 8건이 사용자에게 가지 않는다.

### HD-02 Open VSX 네임스페이스 `iyulab` (변동 없음)

- **Blocker**: 네임스페이스 부재로 `ovsx publish` 불가. 유사성 검사(`JyuLab`)로 거부됨.
- **Unblocks it**: Eclipse 관리자의 네임스페이스 생성. 이어서 Marketplace 퍼블리셔 소유 확인을
  요구할 수 있다 — `iyulab.com` DNS TXT / `@iyulab.com` 도메인 메일 /
  Marketplace 퍼블리셔에 Open VSX 관리자 ID 임시 Reader 초대 중 택1로 준비해 둘 것.

### HD-03 인코딩 감지의 계약 범위 (신규, 감사 D-01)

비-UTF-8 파일을 편집기에 위임해 디코딩하도록 고쳤다. `files.autoGuessEncoding`이 꺼져 있으면
(VS Code 기본값) CP949 파일은 여전히 깨진다 — 편집기 표시와는 일치한다.
선행 C# 확장은 설정과 무관하게 항상 감지했다(`UTF.Unknown`). 완전 동등을 원하면
`jschardet`+`iconv-lite`류를 번들해야 한다(번들 증가 + 편집기 표시와 불일치 가능).
**어느 쪽을 계약으로 삼을지가 결정 사항이다.**

### HD-04 `Key.snk` 공개 노출 (신규, 감사 D-02)

`CopyTextInSolutionExplorer`의 강한 이름 서명 키가 공개 리포에 커밋돼 있다
(`SignAssembly=true` / `AssemblyOriginatorKeyFile=Key.snk`). Microsoft 지침상 강한 이름은
보안 경계가 아니라 identity 이므로 즉시 위험은 아니지만, 누구나 같은 identity 의 어셈블리를
만들 수 있다. 회수(키 교체·이력 정리)는 되돌릴 수 없어 임의로 진행하지 않았다.

## Decided this session

- **F-24를 오판정으로 정정.** `CopyFolderTree`의 `InstallationTarget [17.0, 18.0)`이 VS 2026을
  배제한다고 판정했다가, Microsoft Learn *Extension compatibility model*이 "VS 2026은 하한만
  평가하고 상한은 무시한다"고 명시한 것을 확인해 **수정 불필요**로 되돌렸다. 기억이 아니라
  문서를 조회해서 갈렸다.
- **`@types/vscode`를 `1.96.0`으로 정확히 고정.** 캐럿이라 1.108.1이 설치돼 있었다 —
  선언한 하한에 없는 API 로도 컴파일·패키징이 통과하는 상태였다. 최신화가 아니라 결함 수정.
  *되돌리려면*: 하한을 올릴 때 `engines.vscode`와 **같은 값**으로 함께 바꾼다.
- **`@types/node`를 `^22` → `^20.18.1`로 내림.** 확장 호스트의 실제 런타임이 Node 20.18.1
  (VS Code 1.96.0 / Electron 32.2.6)임을 테스트 출력으로 측정했다. 트레이드오프: 최신 Node
  타입을 못 쓴다 ↔ 실제로 없는 API 를 타입만으로 통과시키지 않는다.
- **TypeScript 7 보류.** typescript-eslint 8.69의 peer 가 `>=4.8.4 <6.1.0`이라 올리면 lint 가
  깨진다. ESLint 10·`@vscode/test-electron` 3·`test-cli` 0.0.15는 호환 확인 후 올렸다.
  *재개 조건*: typescript-eslint 가 TS 7 지원 릴리스를 내는 시점.
- **ROADMAP Phase 5(HWP 품질 조사)를 폐기.** 픽스처가 비어 있는 것이 원인임을 실측했다 —
  `sample.hwp`의 본문은 10자, `sample.hwpx`는 34자뿐이다. 추출기는 정상이고 업스트림 이슈가
  아니다. 대신 "내용 있는 HWP 픽스처 확보"가 ROADMAP에 남는다.

## State of play

- **브랜치**: `main` · 커밋 11건, 전부 미push
- **lint**: 통과 (ESLint 10 flat config, 오류 0)
- **build**: 통과 — webpack 5.110.3, WASM 3종 번들 확인
- **verify-extract**: **6/6 PASS** — 판정이 `length>0`에서 케이스별 `expect`+`minLength`로 강화됨
- **`npm test`**: **8 passing** — VS Code **1.96.0**(선언한 하한)에서 실행. 스텁이 아니라
  실제 명령(`copyFilesContent`)을 호출해 클립보드 산출물을 검증하고, WASM 3종을 모두 태운다.
  실측 출력: `vscode 1.96.0 · node 20.18.1 · electron 32.2.6`
- **패키징**: `npx vsce package` 드라이런 성공(16 files, 2.47MB, WASM 3종 포함).
  리포의 `copy-text-selected-files-1.4.0.vsix`는 v1.4.0 소스와 일치하는 유효한 산출물이다
  (현재 소스보다 뒤졌을 뿐이다 — HD-01).
- **npm audit**: 잔여 4건 전부 devDependency(`test-cli`→`mocha`). 해소 경로가 다운그레이드뿐이라
  적용하지 않음. 배포 번들에는 포함되지 않는다.
