# REVIEW — vs-tools 코드 감사 (2026-09-07)

**대상**: 리포 전체(`copy-text-selected-files`, `CopyFolderTree`, `CopyTextInSolutionExeplorer`)
**요청**: 미비·결함·개선사항 도출 + 최신화
**기준 커밋**: `98c1ca6` · **감사 전 기준선**: lint 통과 / verify-extract 6/6 PASS / build 통과 /
`npm test` 1 passing(스텁)

> 이 문서가 발견분의 정본이다. 각 항목의 처리 결과를 아래 표의 **처리** 칸에 남긴다.

---

## 0. 요약

총 **28건** — 런타임 결함 8, 검증 공백 3, 최신화/메타데이터 6, 문서 4, 레거시 VS 확장 3, 정리 4.
그중 **24건 수정**, **3건 보류(근거 기록)**, **1건 사람 결정 대기**.

이번 감사에서 기존 문서의 전제를 바꾼 발견이 셋 있다:

1. **ROADMAP Phase 5(“HWP 추출 품질 조사 → 업스트림 이슈”)는 전제가 틀렸다.**
   추출기가 아니라 **샘플이 비어 있다** — `sample.hwpx`의 본문은 `Contents/section0.xml`의
   텍스트런 2개 34자, `sample.hwp`는 `PARA_TEXT` 레코드 합계 10자(본문 "Google")로 실측됐다.
   추출 결과 34자·8자는 **정상 동작**이다. 업스트림 docket item 대상이 아니다 → F-11.
2. **VS Code 포팅에서 선행 C# 확장의 기능 2개가 소실됐다** — 인코딩 감지·중복 제거.
   신규 미비가 아니라 **회귀**다 → F-04, F-05.
3. **ROADMAP Phase 3의 미지수였던 “WASM 의존성의 Node 요구”가 측정됐다.**
   VS Code 1.96.0 = **Node 20.18.1 / Electron 32.2.6**이고, 그 위에서 WASM 추출 3종이
   모두 통과한다(아래 §4). 이제 `engines` 하한 조정은 추측이 아니라 측정으로 진행할 수 있다.

---

## 1. 발견 목록

범례 — **심각도**: 🔴 결함(잘못된 출력·데이터 손실) / 🟠 미비(기능 공백) / 🟡 개선 / ⚪ 정리

| ID | 심 | 영역 | 요약 | 처리 |
|---|---|---|---|---|
| F-01 | 🔴 | extension.ts | 워크스페이스 밖 파일을 조용히 건너뜀 | **Fixed** |
| F-02 | 🔴 | extension.ts | 멀티루트에서 File Structure 트리가 틀어짐(`basePath` last-wins) | **Fixed** |
| F-03 | 🔴 | extension.ts | 심링크 순환 시 무한 재귀 | **Fixed** |
| F-04 | 🔴 | extension.ts | UTF-8 고정 — CP949/EUC-KR 파일이 깨져 복사됨 (C# 판 대비 회귀) | **Fixed**(잔여 → D-01) |
| F-05 | 🟠 | extension.ts | 폴더+내부 파일 동시 선택 시 중복 복사 (C# 판 대비 회귀) | **Fixed** |
| F-06 | 🔴 | documentExtractors.ts | WASM 핸들 `free()` 미호출 — 문서마다 WASM 힙 누수 | **Fixed** |
| F-07 | 🟠 | documentExtractors.ts | `extractionQuality()` 무시 — 손상 PDF의 누락 페이지를 정상처럼 복사 | **Fixed** |
| F-08 | 🟠 | languageExtensions.ts | `dockerfile` 매핑이 절대 매치 안 됨(`extname('Dockerfile')===''`) | **Fixed** |
| F-09 | 🟡 | extension.ts | 헤더 경로가 Windows에서 `\` — markdown 산출물은 `/`가 맞다 | **Fixed** |
| F-10 | 🟡 | extension.ts | 대용량 스킵마다 경고 팝업 → 폴더 복사 시 스팸 · 진행/취소 없음 | **Fixed** |
| F-11 | 🔴 | test-files/ | 픽스처가 사실상 비어 있어 회귀 검증이 성립하지 않음 (§0-1) | **Fixed**(부분) + ROADMAP |
| F-12 | 🟠 | verify/ | 판정 기준이 `length > 0`뿐 — 미사용 `expect` 필드 | **Fixed** |
| F-13 | 🟠 | test/ | `extension.test.ts`가 스텁, 추출 경로 미검증 | **Fixed** |
| F-14 | 🔴 | package.json | `@types/vscode: ^1.96.0`이 1.108로 해석 — 선언보다 높은 API로 컴파일 통과 | **Fixed** |
| F-15 | 🟡 | package.json | 안전 범위 의존성 최신화 | **Fixed** |
| F-16 | 🟡 | package.json | 메이저 대기 3종(TS 7 / ESLint 10 / test-electron 3) 호환 판정 | **Fixed**(2/3) + **Deferred**(TS 7) |
| F-17 | ⚪ | package.json | `activationEvents` 레거시(1.74+ 자동 생성) | **Fixed** |
| F-18 | ⚪ | eslint | `.eslintrc.json` 공존 · `--ext ts`는 ESLint 10에서 제거됨 | **Fixed** |
| F-19 | ⚪ | extension.ts | `processFileOrDirectory` 사용처 없음(고아) | **Fixed** |
| F-20 | ⚪ | 루트 | `vsc-extension-quickstart.md` 스캐폴딩 잔재 | **Fixed** |
| F-21 | 🟡 | 문서 | CHANGELOG `[Unreleased]`가 맨 아래 + 내용은 "Initial release" | **Fixed** |
| F-22 | 🟡 | 문서 | README 설치 예시 퍼블리셔 누락 · 20MB 한도·인코딩 미기재 | **Fixed** |
| F-23 | 🟡 | 문서 | 루트 `README.md`가 10바이트 — 모노리포 3개 도구 안내 없음 | **Fixed** |
| F-24 | ⚪ | VSIX(CFT) | `InstallationTarget [17.0, 18.0)` — ~~VS 2026 설치 불가~~ → **오판정, §3 참조** | **정정** |
| F-25 | 🟡 | VSIX(CTSE) | Community 대상만 `[17.0)` — 콤마 누락, 형제 항목은 `[17.0,)` | **Fixed** |
| F-26 | 🟡 | 레거시 | 디렉터리명 `CopyTextInSolutionExeplorer` 오타 · 네임스페이스 2종 혼재 | **Deferred**(§5) |
| F-27 | ⚠ | 레거시 | `Key.snk`(강한 이름 서명 키)가 공개 리포에 커밋됨 | **사람 결정 → D-02** |
| F-28 | 🟠 | CI | `.github/` 부재 — lint/build/verify 게이트가 로컬에만 존재 | **Deferred**(ROADMAP Phase 4) |

---

## 2. 근거

### F-01 워크스페이스 밖 파일이 조용히 사라진다
`extension.ts:252`(수정 전) — `getWorkspaceFolder(file)`가 `undefined`면 `if` 블록 전체를 건너뛴다.
워크스페이스 밖 파일을 선택하면 결과는 “No text files found or selected!”이며 **왜 안 됐는지는
알려주지 않는다.** 워크스페이스는 `relativePath` 계산에만 필요하므로, 없으면 파일이 있는
디렉터리를 기준으로 삼으면 된다(`resolveBasePath`).

### F-02 멀티루트에서 트리가 틀어진다
`basePath`가 루프에서 마지막 파일 기준으로 덮어써지고, `generateFileStructure`는 그 하나로
`path.join(basePath, relativePath)` 역산을 했다. 서로 다른 루트의 파일이 섞이면 트리에 존재하지
않는 경로가 출력된다. → 결과에 `basePath`를 실어 루트별로 트리를 낸다.

### F-03 심링크 순환
`getAllFilesRecursively`는 `fs.statSync`(심링크 추종)로 디렉터리를 판정했다.
순환 심링크에서 무한 재귀 → 확장 호스트 스택 오버플로.
→ `readdirSync(dir, {withFileTypes:true})` + `isSymbolicLink()` 스킵.

### F-04 인코딩 (회귀)
`fs.readFileSync(filePath, "utf8")` 고정. CP949/EUC-KR로 저장된 한국어 소스는 치환 문자로 깨져
복사된다. **선행 C# 확장은 `UTF.Unknown`(`CharsetDetector.DetectFromFile`)으로 인코딩을 감지했다**
(`CopyTextSelectedFilesCommand.cs:104-120`) — 포팅에서 소실된 기능이다.
연쇄 영향: `binaryDetector.ts`의 `(byte & 0xF8) === 0xF8` 규칙이 CP949 lead byte 범위와 겹쳐
레거시 인코딩 텍스트를 **바이너리로 오판**했다 — 같은 뿌리의 증상이라 함께 걷어냈다.

### F-06 WASM 핸들 누수
세 패키지의 `.d.ts`가 모두 `free(): void`·`[Symbol.dispose]()`를 노출한다. JS GC 는 WASM 선형
메모리를 회수하지 않으므로, 핸들을 버리면 문서를 추출할 때마다 힙이 자란다(창 수명 내내).

### F-07 손상 PDF의 조용한 누락
`unpdf`의 `PdfDocument.extractionQuality()` 주석: *“a damaged PDF parses successfully over a short
page set, and a page that never arrived is otherwise indistinguishable from a page that never
existed.”* 소비 측이 이 진단을 보지 않으면 사용자는 잘린 문서를 온전한 것으로 붙여넣는다.

### F-11 픽스처가 비어 있다 (실측)
```
sample.hwpx → Contents/section0.xml 의 <hp:t> 런 2개 = 34자 · 추출 34자 → 정상
sample.hwp  → BodyText/Section0 PARA_TEXT 합계 10자(본문 "Google") · 추출 8자 → 정상
```
따라서 ROADMAP Phase 5는 업스트림 이슈 대상이 아니다. 남는 문제는 “6/6 PASS가 아무것도
보증하지 않는다”이며, 이는 임계치(F-12)로 **회귀 감지**까지는 회복되지만 **추출 품질 보증**은
내용이 있는 HWP 픽스처를 넣어야 성립한다 → ROADMAP 잔여 항목.

### F-14 `@types/vscode` 범위
`engines.vscode: ^1.96.0` 선언인데 devDependency 도 `^1.96.0`이라 실제 설치본이 1.108.1이었다.
1.96에 없는 API를 써도 컴파일·패키징이 통과하고 1.96 사용자에서만 런타임에 깨진다.
→ `engines`와 동일한 값으로 **정확히 고정**(`"1.96.0"`). 최신화가 아니라 결함 수정이다.

---

## 3. F-24 정정 — VS 2026은 상한을 무시한다

최초 판정은 “`[17.0, 18.0)`이라 VS 2026(18.x)에 설치 불가”였다. **틀렸다.**
Microsoft Learn *Extension compatibility model for Visual Studio*가 명시한다:

> Visual Studio 2026 … **Evaluates compatibility using only the lower bound** of the installation
> target version range. **Ignores the upper bound** of the range.

문서가 드는 예시가 정확히 `Version="[17.0,18.0)"`이며 “runs in both Visual Studio 2022 and
Visual Studio 2026”이라고 적혀 있다. 따라서 `CopyFolderTree`는 **수정 불필요**다.
새 VS 2026 템플릿이 `[17.0,)`을 쓰는 것은 관례일 뿐 호환 요건이 아니다.

F-25(`[17.0)`)는 별개다 — 버전 범위 표기법상 콤마가 빠진 형태라 형제 항목(`[17.0,)`)과
어긋나 있었고, 이는 정정했다.

---

## 4. 검증 (감사 후)

| 게이트 | 결과 |
|---|---|
| `npm run lint` (ESLint 10) | 통과, 오류 0 |
| `npm run compile-tests` (tsc, `@types/vscode` 1.96.0 고정) | 통과 |
| `npm run compile` (webpack 5.110.3, WASM 3종 번들) | 통과 |
| `npm run verify-extract` (강화된 판정) | **6/6 PASS** — 케이스별 `expect` + `minLength` 적용 |
| `npm test` (**VS Code 1.96.0** = 선언한 하한) | **8 passing** — 스텁 1개 → 실제 명령 실행 8개 (WASM 3종 포함) |

`npm test`가 출력한 실측값: **vscode 1.96.0 · node 20.18.1 · electron 32.2.6**.
→ `@types/node`를 `^22`에서 **`^20.18.1`**(확장 호스트 실제 런타임)로 정정했다.
→ 확장 호스트 테스트가 unpdf·undoc·unhwp **3종 모두**를 이 위에서 태우고 통과했으므로,
**Node 20에서 WASM 추출이 동작함이 측정됐다**(시스템 Node 24의 `verify-extract` 와 별개).

### 의존성 최신화 결과

| 패키지 | 전 | 후 | 근거 |
|---|---|---|---|
| `@types/vscode` | `^1.96.0`(실제 1.108.1) | `1.96.0` 고정 | F-14 |
| `@types/node` | `^22.0.0` | `^20.18.1` | 확장 호스트 실측 Node 20.18.1 |
| `eslint` | `^9.39.0` | `^10.10.0` | typescript-eslint 8.69 peer 가 `^10.0.0` 허용, lint 통과 확인 |
| `@typescript-eslint/*` | `^8.54.0` | `^8.69.0` | 상동 |
| `@vscode/test-electron` | `^2.5.2` | `^3.1.0` | engines `node>=22`, 개발 Node 24 |
| `@vscode/test-cli` | `^0.0.12` | `^0.0.15` | 상동 |
| `webpack` / `webpack-cli` | 5.108 / 7.2.1 | `^5.110.3` / `^7.2.3` | 빌드 통과 |
| `@vscode/vsce` | (미선언, 전역 의존) | devDependency 추가 | 게시 도구를 리포에 고정 |
| `@iyulab/{unpdf,undoc,unhwp}` | 최신 | 변경 없음 | 이미 latest |
| **`typescript`** | `^5.9.3` | **보류** | typescript-eslint 8.69 의 peer 가 `>=4.8.4 <6.1.0` — **TS 7은 미지원**. 올리면 lint 가 깨진다 |

`npm audit`: 잔여 4건(2 low·1 moderate·1 high)은 전부 `@vscode/test-cli` → `mocha` 경유
**devDependency**이고, 해소 경로가 `test-cli` 0.0.11 다운그레이드뿐이라 적용하지 않았다.
게시 산출물(dist 번들)에는 포함되지 않는다. `browserslist` 건은 `npm audit fix`로 해소했다.

---

## 5. 보류 항목과 사유

- **F-16 TypeScript 7** — typescript-eslint 8.x 가 `<6.1.0`만 지원한다. 린트를 버리지 않는 한
  올릴 수 없다. typescript-eslint 가 TS 7 지원 릴리스를 내면 재평가한다. → ROADMAP.
- **F-26 디렉터리명 오타(`CopyTextInSolutionExeplorer`)** — `git mv` 자체는 간단하나 `.sln`
  경로·네임스페이스(`CopyTextInSolutionExeplorer` vs `…Explorer`)까지 함께 정리해야 하고,
  이 두 프로젝트는 이번 감사에서 **빌드 검증 수단이 없다**(MSBuild 미확인). 검증 없이 옮기면
  깨진 것을 알 수 없다. → ROADMAP, 빌드 확인과 함께 처리.
- **F-28 CI 부재** — ROADMAP Phase 4(릴리스 파이프라인)와 같은 자리에서 처리하는 것이 맞다.
  다만 Phase 4가 “첫 수동 게시 성공 후”를 조건으로 걸어둔 것은 **릴리스 워크플로**에 대한
  것이고, lint/build/test **검증 워크플로**는 그 조건과 무관하게 지금 만들 수 있다 → ROADMAP 정정.

## 6. 사람 결정 — 확정됨 (2026-09-07)

- **D-01 인코딩 감지의 범위 → 「편집기 위임」으로 확정.** 감지기 번들 미채택. 근거는 HANDOFF
  「Decided this session」. 원래 쟁점: 현재 수정은 “유효한 UTF-8 이 아니면 편집기에 디코딩을 위임”이라
  `files.autoGuessEncoding`이 꺼져 있으면(기본값) CP949 파일은 여전히 깨진다. 편집기가 보여주는
  것과 클립보드가 일치한다는 점에서는 이쪽이 일관되지만, 선행 C# 확장은 설정과 무관하게 항상
  감지했다. 완전 동등을 원하면 `jschardet`+`iconv-lite`류를 번들해야 한다(번들 크기 증가,
  편집기 표시와 불일치 가능). → 어느 쪽을 계약으로 삼을지 결정 필요.
- **D-02 `Key.snk` → 서명 자체를 제거하기로 확정**(실행은 Phase 5, 빌드 검증 선행). 원래 쟁점: 강한 이름 서명 키가 공개 리포에 커밋돼 있다
  (`CopyTextInSolutionExplorer.csproj`의 `SignAssembly=true`/`AssemblyOriginatorKeyFile=Key.snk`).
  Microsoft 지침상 강한 이름은 보안 경계가 아니라 identity 이므로 즉시 위험은 아니나, 누구나
  같은 identity 의 어셈블리를 만들 수 있다. 회수(키 교체 + 이력 정리)는 되돌릴 수 없는 작업이라
  임의로 하지 않았다.

## 7. 처리 방침 (커밋 분할)

**런타임 코드 변경은 게시 대기 중인 `copy-text-selected-files-1.4.0.vsix`와 소스를 분기시킨다.**
HD-01(릴리스 묶음 여부)이 사람 결정이므로 다음을 지킨다:

- **결과: v1.5.0으로 확정**(HD-01). 수정분은 CHANGELOG `[1.5.0]`으로 확정했고 재패키징·검증까지
  마쳤다. 게시 명령 실행만 사람 게이트로 남아 있다.
- 제3자 리포 타깃 이슈는 이번 감사에서 새로 발생하지 않았다 — Phase 5 후보가 F-11로 소멸했다.
