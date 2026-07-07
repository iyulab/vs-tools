# SPEC: copy-text-selected-files 문서 추출 통합 (PDF/Office/HWP)

작성일: 2026-07-08
대상 확장: `copy-text-selected-files` (v1.2.2 → **v1.3.0**)
연관 문서: `REVIEW-doc-extraction-unpdf-undoc-unhwp.md` (타당성·소비성 분석)

> **상태: 구현 완료 (2026-07-08, branch `feat/document-extraction`)**
> - 신규: `src/documentExtractors.ts`, `webpack.config.js`, `src/verify/extract-check.ts`, `test-files/`(6종 fixture)
> - 수정: `src/extension.ts`(async processFile + 문서 분기), `package.json`(webpack 빌드·deps·v1.3.0), `.vscodeignore`, `README.md`, `CHANGELOG.md`
> - 검증(모두 통과): tsc 컴파일 · 실추출 6/6(system Node) · webpack 번들(3 wasm 청크) · **번들 런타임 추출 6/6** · lint · vsix 2.12MB(clean) · **실제 VS Code 1.127 Electron 호스트 확장 로드·테스트 통과**

## 1. 목표

선택한 PDF/Office/HWP 문서의 내용을 **markdown 으로 추출**하여, 기존 텍스트 파일과 동일하게 클립보드에 복사한다. 현재는 이들 바이너리 문서가 통째로 스킵된다. 확장 목적("GPT 붙여넣기용 컨텍스트 수집")에 정확히 부합.

## 2. 확정 결정 사항

| 항목 | 결정 | 근거 |
|---|---|---|
| 대상 형식 | PDF, DOCX/XLSX/PPTX, HWP/HWPX **동시** | 세 패키지 동형 API·동일 bundler target → 통합 코드 하나로 통일 |
| 추출 출력 | `toMarkdown()` | 구조(제목/표/목록) 보존, GPT 친화 |
| 클립보드 표현 | **raw markdown 인라인** (fence 없음) | GPT 가 실제 구조로 인식. 코드 파일은 기존 fence 유지 |
| 라이브러리 | `@iyulab/unpdf` 0.7.1, `@iyulab/undoc` 0.5.3, `@iyulab/unhwp` 0.5.3 | 모두 npm·bundler target |
| 번들러 | **webpack** (`experiments.asyncWebAssembly`) | bundler-target WASM 을 빌드 시점 해석 → Node 20 확장 호스트 실험 플래그 의존 제거 |
| 문서 크기 한도 | `MAX_DOCUMENT_SIZE = 20MB` (raw bytes) | 실제 PDF 대응. 텍스트 3MB 와 분리 |
| 로드 방식 | 형식별 `await import()` lazy-load (첫 사용 1회) | activation 은 기존 onCommand 유지, 초기 로드 비용 회피 |

## 3. 아키텍처

기존 텍스트 경로에 "문서 추출 경로"를 **병렬로 추가**한다. 라이브러리 코드 변경 없음 — consumer 측 adapter 로 완결.

```
processFile(path)  [async 화]
 ├─ 문서 확장자(.pdf/.docx/.xlsx/.pptx/.hwp/.hwpx)?
 │    └─ YES → extractDocument(path): Promise<string>   ── documentExtractors.ts (신규)
 │              bytes → WASM parse(Uint8Array).toMarkdown()
 │              → formatDocument(): "### `path`\n\n<markdown>\n\n"  (fence 없음)
 └─ NO  → 기존 텍스트 경로 (UTF-8 read + formatContent fence)
```

## 4. 컴포넌트

### 4.1 `src/documentExtractors.ts` (신규)
- **책임**: 문서 확장자 판별 + 바이트 → markdown 추출. WASM 모듈 lazy-load 캡슐화.
- **인터페이스**:
  - `isDocumentFile(filePath: string): boolean` — 확장자 매핑 조회
  - `extractDocument(filePath: string): Promise<string>` — 추출 결과 markdown. 실패 시 throw.
- **내부**: 형식→로더 매핑. 각 로더는 `await import('@iyulab/unxxx')` 를 1회 캐시.
  ```
  .pdf              → unpdf
  .docx/.xlsx/.pptx → undoc
  .hwp/.hwpx        → unhwp
  ```
  세 라이브러리 API 동형: `parse(new Uint8Array(fs.readFileSync(path)))` → `.toMarkdown()`.
- **의존**: `@iyulab/unpdf`, `@iyulab/undoc`, `@iyulab/unhwp`, `fs`.

### 4.2 `src/extension.ts` (수정)
- `processFile` 를 `async` 로 변경, 반환 `Promise<FileProcessingResult | null>`.
  - `FileProcessingResult` 에 `kind: 'text' | 'document'` 추가.
- 문서 확장자면 `extractDocument` 호출, `kind: 'document'` 로 표시.
- 크기 체크: 문서는 `MAX_DOCUMENT_SIZE`, 텍스트는 기존 `MAX_FILE_SIZE`.
- 출력 포맷 분기:
  - `formatContent` (text): 기존 fence 로직 유지.
  - `formatDocument` (document): `### \`${relativePath}\`\n\n${markdown}\n\n` — fence 없음.
- `processFileOrDirectory` / `activate` 의 파일 순회 루프를 `await` 대응 (순차 처리, 파일 수 보통 소량).
- `getAllFilesRecursively` 는 변경 불필요 — 문서 파일도 자연 포함(현재 확장자 필터는 processFile 단계에서).

### 4.3 빌드 (webpack)
- `webpack.config.js` 신규: `target: 'node'`, `entry: ./src/extension.ts`, `output: dist/extension.js` (`libraryTarget: 'commonjs2'`), `externals: { vscode: 'commonjs vscode' }`, `experiments: { asyncWebAssembly: true }`, `ts-loader`.
- `package.json`:
  - `main`: `./dist/extension.js`
  - scripts: `compile` → webpack, `watch` → webpack --watch, `vscode:prepublish` → `webpack --mode production`
  - devDeps: `webpack`, `webpack-cli`, `ts-loader`
  - deps: `@iyulab/unpdf`, `@iyulab/undoc`, `@iyulab/unhwp`
- `.vscodeignore`: `src/`, `out/`, `node_modules/` (번들되므로) 제외, `dist/` 포함.

## 5. 에러 처리

- 추출 실패(손상 파일/미지원 변형): 해당 파일 skip + `showWarningMessage`, 나머지 계속. 기존 `processFile` try/catch 패턴 계승.
- 크기 초과: 기존처럼 skip + 경고.
- WASM 로드 실패: 첫 문서 처리 시 1회 에러 → 사용자 메시지, 텍스트 파일 처리에는 영향 없음.

## 6. 테스트

- `src/test/documentExtraction.test.ts` (신규): 세 라이브러리 `test-files/` 샘플을 각 1개씩 확장 워크스페이스에 두고 `extractDocument` → 비어있지 않은 markdown 반환·핵심 문자열 포함 검증.
- 기존 `extension.test.ts` 회귀 유지.
- 옵션 제약 유의: `unhwp` 의 `ParseOptions().textOnly()` 등 일부 미반영 — 본 구현은 옵션 미사용(기본 `parse`)이므로 무관.

## 7. 범위 밖 (YAGNI)

- 추출 옵션(페이지 범위/비밀번호) 노출 — 수요 시 추후.
- 이미지/asset 추출 — 클립보드 텍스트 목적과 무관.
- 설정(config)으로 형식 on/off — 기본 전부 활성, 수요 시 추후.

## 8. 버저닝

- 새 기능·하위 호환 → **마이너 상승** (1.2.2 → 1.3.0).
