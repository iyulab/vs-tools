# 검토: copy-text-selected-files 에 unpdf/undoc/unhwp 문서 추출 통합

작성일: 2026-07-07
대상 확장: `copy-text-selected-files` (iyulab.copy-text-selected-files, v1.2.2)
대상 라이브러리: `@iyulab/unpdf`, `@iyulab/undoc`, `@iyulab/unhwp`

> **업데이트 (2026-07-08)**: `@iyulab/unhwp@0.5.3` npm 게시 완료 → HWP 블로커 해소. 세 패키지 모두 `bundler` target 으로 통일되어 **완전히 동일한 소비 모델**이 됨. 아래 본문의 "HWP 블로킹/2차" 서술은 이 시점부로 무효이며, 세 형식을 **동시 착수** 가능. (이슈: `issues/closed/ISSUE-unhwp-...` 참조)

## 1. 결론 (TL;DR)

- **동기 부합**: 확장의 목적("선택 파일 내용을 markdown 으로 복사 → GPT 에 붙여넣기")과 정확히 맞는다. 지금 확장은 텍스트 파일만 UTF-8 로 읽으므로 PDF/DOCX/HWP 같은 바이너리 문서는 통째로 스킵된다. 이 세 라이브러리는 바로 그 공백을 메운다.
- **PDF (unpdf), Office (undoc), HWP (unhwp): 모두 통합 가능.** 단 **빌드 파이프라인 변경(번들러 도입)** 이 전제. 세 패키지 모두 npm 배포·`bundler` target 통일 (unpdf 0.7.1, undoc 0.5.3, unhwp 0.5.3).
- **HWP 블로커 해소됨** (2026-07-08). ~~`@iyulab/unhwp` npm 미배포(404)~~ → 게시 완료.
- 권장: **PDF + Office + HWP 동시 착수**. 세 형식이 동일 API(`parse(bytes).toMarkdown()`)·동일 번들 방식이라 통합 코드를 하나로 통일 가능.

## 2. 대상 라이브러리 소비성(consumability) 실측

세 라이브러리 모두 Rust + wasm-bindgen 기반. WASM 은 VS Code 확장(Node 호스트)에서 원리적으로 소비 가능하지만 **wasm-bindgen target 차이가 통합 방식과 견고성을 가른다.**

| 라이브러리 | npm | 로컬 pkg version | wasm target | 형태 |
|---|---|---|---|---|
| unpdf  | `@iyulab/unpdf` **0.7.1** ✅ | 0.6.4 | **bundler** | `"type":"module"` ESM, `import * from "*.wasm"`, 자동 init |
| undoc  | `@iyulab/undoc` **0.5.3** ✅ | (pkg 미빌드) | **bundler** | 동일 |
| unhwp  | `@iyulab/unhwp` **0.5.3** ✅ (2026-07-08 게시) | 0.3.2(nodejs) | **bundler** | npm 산출물은 unpdf/undoc 와 동일 정책으로 통일 |

### 실측 (Node v24.13.0, `/tmp/npmcheck`)
```
require('@iyulab/unpdf')        → OK (parse: function)
import('@iyulab/unpdf')  (CJS)  → OK (모든 export)
ESM import                       → OK
```
단 세 경우 모두 `ExperimentalWarning: Importing WebAssembly module instances is an experimental feature` 를 동반한다. Node 24 는 WASM-ESM import 와 `require(esm)` 가 기본 활성이라 **개발 머신에서는 그냥 동작**한다.

### 핵심 함정 — VS Code 런타임 Node 버전
- VS Code `^1.96.0` 확장 호스트 = Electron ~32 = **Node 20.x**.
- Node 20 은 (a) `require(ESM)` 미지원(기본), (b) WASM-ESM import 가 플래그(`--experimental-wasm-modules`) 뒤에 있음.
- 따라서 **bundler-target 인 unpdf/undoc 를 tsc 산출물에서 그대로 `import()` 하면 실제 확장 호스트(Node 20)에서 깨질 공산이 크다.** 개발 머신(Node 24)에서 통과해도 배포판에서 실패하는 전형적 함정.

### 견고한 해법: 번들러 도입 (friction 아님, 표준)
- VS Code 팀 자체가 확장 번들링을 권장한다. bundler-target wasm-bindgen 은 **webpack `experiments.asyncWebAssembly: true`** 로 빌드 시점에 `.wasm` 을 해석 → 런타임 실험 플래그/Node 버전 의존 제거.
- esbuild 는 `.wasm` 번들에 별도 플러그인이 필요해 손이 더 간다 → **webpack 권장**.
- 현재 확장은 `tsc` 단독 컴파일(번들러 없음, `module: Node16`). 번들러 단계 신설이 통합의 실질 비용이다.

### target 통일 (2026-07-08 확정)
초기 검토 시 unhwp 로컬 pkg 는 `nodejs` target 이었으나, upstream 이 **npm 산출물을 `bundler` target 으로 확정**하여 unpdf/undoc 와 정책을 통일했다. → 세 패키지가 동일 소비 모델. 번들러 도입 시 셋 다 동일하게 `import` 로 처리되며, 통합 코드가 형식별로 갈리지 않는다.

## 3. 기각한 대안: CLI / 네이티브 FFI

세 라이브러리 모두 pre-built exe + C-ABI FFI 를 제공한다. "WASM 대신 CLI shell-out" 이 왜 아닌가:
- CLI: 플랫폼별 바이너리(win/mac/linux×arch)를 vsix 에 번들 → 용량 폭증, 또는 사용자 사전 설치 요구 → UX 저하.
- FFI(.node/native): 플랫폼별 프리빌트 + node-gyp/ABI 관리 부담.
- **WASM 은 단일 산출물로 크로스플랫폼·자기완결적** → 확장 배포에는 정석. (대가: WASM 파일 수 MB 로 vsix 비대.)

## 4. 제안 통합 설계 (라이브러리 확장 없이 consumer 측에서 해결)

라이브러리 코드 변경은 불필요. 확장 내부 adapter 로 흡수한다.

1. **확장자 → 추출기 매핑** 신설 (`languageExtensions.ts` 와 분리):
   - `.pdf` → unpdf, `.docx/.xlsx/.pptx` → undoc, `.hwp/.hwpx` → unhwp(2차).
2. **바이트 읽기 경로 분기**: 현재 `fs.readFileSync(path, "utf8")` 는 텍스트 전용. 문서형은 `new Uint8Array(fs.readFileSync(path))` → `parse(bytes).toMarkdown()`.
3. **WASM 모듈 lazy-load**: 첫 사용 시 `await import(...)` (webpack 번들 후). 확장 activation 은 지금처럼 onCommand 유지.
4. **출력 fence 처리**: 추출 결과는 이미 markdown 이다. 지금처럼 ```` ```pdf ... ``` ```` 로 감싸면 부자연스럽고, 추출물 내부의 ``` 와 fence 충돌한다. → 기존 markdown 처리(``````)처럼 **동적 fence 길이** 적용하거나, 코드블록 없이 `### \`file.pdf\`` 아래 본문 그대로 삽입.
5. **에러/사이즈**: `toText()` 는 대용량에서 큰 문자열. 현행 3MB 파일 크기 제한은 "원본 바이트" 기준이라 문서형에도 그대로 적용 가능하나, 추출 결과 길이 기준 별도 가드 고려.

### API 대응
| 형식 | 호출 | 산출 |
|---|---|---|
| PDF | `parse(bytes).toMarkdown()` / `.toText()` | markdown/text |
| Office | `parse(bytes).toMarkdown()` (`.format()` 로 docx/xlsx/pptx 판별) | markdown/text |
| HWP | `parse(bytes).toMarkdown()` (2차) | markdown/text |

## 5. 리스크 / 유의점

- **vsix 용량**: WASM 3종 번들 시 현재 ~110KB → 수 MB. unpdf 는 CJK CMap 리소스 포함. 허용 범위지만 명시.
- **Node 버전 함정(위 §2)**: 반드시 번들러로 봉인. 개발 머신 통과 ≠ 배포판 통과.
- ~~**target 비대칭**~~: 해소됨 — 세 패키지 모두 `bundler` target 통일(2026-07-08). 통합 래퍼 하나로 처리 가능.
- ~~**HWP 블로킹**~~: 해소됨 — `@iyulab/unhwp@0.5.3` 게시 완료.
- **unhwp 옵션 제약**: `ParseOptions().textOnly()` 등 일부 옵션 파서 미반영(upstream 로드맵). 핵심 경로(`parse`/`toMarkdown`/`toText`/`toJson`)는 정상. 확장에서 옵션 의존 시 유의.

## 6. 액션 아이템

- [x] (upstream) `@iyulab/unhwp` npm 배포 — **완료 2026-07-08 (0.5.3)**. → `issues/closed/ISSUE-unhwp-*.md`
- [ ] (upstream, 낮은 우선순위) unpdf/undoc/unhwp 의 Node 소비성 — bundler-target 정책 확정됨(의도적). 무번들러 Node 소비 시 dual exports 는 수요 발생 시 검토. README `init` 예시 불일치 정정 잔여. → `issues/ISSUE-unpdf-*.md`
- [ ] (확장) webpack 도입 + `experiments.asyncWebAssembly`
- [ ] (확장) PDF/Office/HWP 추출 경로 구현 — 세 형식 동일 API·동일 번들 방식이라 한 경로로 통합
