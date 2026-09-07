# HANDOFF
> History: [HISTORY.md](HISTORY.md)

**Updated**: 2026-09-07 (3차 — 감사 결정 반영) · **Root**: `claudedocs/`

## In flight

**Open VSX 첫 게시 — 네임스페이스 승인 대기로 정지(변동 없음).**

- 막힌 지점: `ovsx create-namespace iyulab`이 `JyuLab`과 유사하다는 이유로 거부됨.
  이의제기 이슈 [EclipseFdn/open-vsx.org#13066](https://github.com/EclipseFdn/open-vsx.org/issues/13066)
  등록 완료(2026-09-07) → **Eclipse 관리자 응답 대기 중.**
- **게시할 산출물은 `copy-text-selected-files-1.5.0.vsix`로 확정됐다**(HD-01 결정 (b)).
  현재 소스로 패키징·검증 완료(16 files, 2.47MB / 버전·license 필드·교정된 LICENSE·
  WASM 3종·수정분 번들 포함 확인). 낡은 1.4.0.vsix 는 오게시 방지를 위해 삭제했다
  (필요하면 커밋 `13f49b1` 체크아웃 후 재패키징으로 복원 가능).
- gitignore 대상이라 커밋되지 않는다 — 없어졌으면 `npm run package` 로 재생성.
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

### HD-01 Marketplace 게시 실행 (결정 완료 — 실행만 남음)

**v1.5.0을 지금 게시**하기로 결정됐다. 패키징·검증은 끝났고, 남은 것은 사람이 실행할
명령 하나다(§10 사람 게이트):

```
cd copy-text-selected-files
VSCE_PAT=<token> npx vsce publish --packagePath copy-text-selected-files-1.5.0.vsix
```

Open VSX 는 네임스페이스 승인 후 **같은 .vsix** 를 올린다(HD-02) — 드리프트 없음.

### HD-02 Open VSX 네임스페이스 `iyulab` (변동 없음)

- **Blocker**: 네임스페이스 부재로 `ovsx publish` 불가. 유사성 검사(`JyuLab`)로 거부됨.
- **Unblocks it**: Eclipse 관리자의 네임스페이스 생성. 이어서 Marketplace 퍼블리셔 소유 확인을
  요구할 수 있다 — `iyulab.com` DNS TXT / `@iyulab.com` 도메인 메일 /
  Marketplace 퍼블리셔에 Open VSX 관리자 ID 임시 Reader 초대 중 택1로 준비해 둘 것.

## Decided this session

- **v1.5.0을 지금 게시**(HD-01). (a) 기존 1.4.0 그대로 게시는 (b)에 지배된다 — (b)가 주는
  것을 전부 주면서 결함 수정 8건을 더 준다. (c) Phase 3 대기는 **확정된 가치(결함 수정)를
  미확정 가치(하한 측정)를 위해 보류**하는 순서 역전이고, `engines` 하향은 그 자체로 1.6.0
  릴리스 사유가 되므로 묶을 이유가 없다. 트레이드오프: 게시 횟수 ↔ 전달 지연 없음.
  *되돌리려면*: 아직 게시 전이므로 `package.json`·`CHANGELOG.md`를 1.4.0으로 되돌린다.
- **인코딩은 "편집기 위임"을 계약으로 확정**(HD-03). VS Code 생태계에서 인코딩의 정본은
  `files.encoding`/`files.autoGuessEncoding`이고, 확장이 독자 감지기를 들면 복사 결과가
  편집기 표시와 달라져 설명 불가능한 상태가 된다. 감지기 번들(`jschardet`+`iconv-lite`)은
  같은 문제의 두 번째 구현이라 §3 「얇은 래퍼」에 반한다. 트레이드오프: 기본 설정에서
  CP949 가 여전히 깨진다(단, **VS Code 로 그 파일을 열어도 동일**하다) ↔ 편집기와 일치.
  *장기 정본*: VS Code 1.98+ 의 `workspace.decode(content, {encoding})`. Phase 3(하한 낮추기)과
  방향이 반대라 지금은 못 쓴다 — 상한을 올릴 이유가 생기면 그때 재검토.
- **`Key.snk`는 서명 자체를 제거하기로 결정, 실행은 Phase 5**(HD-04). 강한 이름은 보안 경계가
  아니라 identity 이고 MPF 기반 VSPackage 에 필요하지 않다 — 형제 프로젝트 `CopyFolderTree`는
  애초에 서명하지 않는다(같은 리포 안에서 정책이 갈려 있었다). 서명을 없애면 키가 자산이
  아니게 되어 유출 자체가 무의미해지므로 이력 재작성은 채택하지 않는다(공개 리포 전체 해시가
  바뀌는 비용 대비, 이미 공개된 키는 회수 불가라 효과가 부분적). **선행조건**: 이 두 프로젝트는
  현재 빌드 검증 수단이 없어(MSBuild 미확인) identity 변경의 영향을 확인할 수 없다.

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

- **브랜치**: `main` · 커밋 13건, 전부 미push
- **lint**: 통과 (ESLint 10 flat config, 오류 0)
- **build**: 통과 — webpack 5.110.3, WASM 3종 번들 확인
- **verify-extract**: **6/6 PASS** — 판정이 `length>0`에서 케이스별 `expect`+`minLength`로 강화됨
- **`npm test`**: **8 passing** — VS Code **1.96.0**(선언한 하한)에서 실행. 스텁이 아니라
  실제 명령(`copyFilesContent`)을 호출해 클립보드 산출물을 검증하고, WASM 3종을 모두 태운다.
  실측 출력: `vscode 1.96.0 · node 20.18.1 · electron 32.2.6`
- **패키징**: `copy-text-selected-files-1.5.0.vsix` 생성·검증 완료(16 files, 2.47MB).
  내부 확인: `version` 1.5.0 · `license` MIT · `activationEvents` 없음 ·
  LICENSE 에 실제 저작권 줄(플레이스홀더 아님) · WASM 3종 · 수정분 번들 포함.
- **npm audit**: 잔여 4건 전부 devDependency(`test-cli`→`mocha`). 해소 경로가 다운그레이드뿐이라
  적용하지 않음. 배포 번들에는 포함되지 않는다.
