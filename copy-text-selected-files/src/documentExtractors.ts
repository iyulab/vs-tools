// src/documentExtractors.ts
// 바이너리 문서(PDF/Office/HWP)를 markdown 으로 추출한다.
// unpdf/undoc/unhwp WASM 모듈을 형식별로 lazy-load 하여 첫 사용 시 1회만 초기화한다.
import * as fs from "fs";
import * as path from "path";

// wasm-bindgen(bundler target)이 노출하는 공통 형태.
// 세 라이브러리는 동형 API 를 가진다: parse(bytes) -> { toMarkdown(): string }.
// free() 는 wasm-bindgen 핸들의 소유권을 WASM 선형 메모리로 되돌린다 — JS GC 가
// 회수하지 못하므로 호출하지 않으면 문서를 추출할 때마다 힙이 자란다.
interface ParsedDocument {
  toMarkdown(): string;
  free(): void;
  // unpdf 만 노출한다. 손상된 PDF 는 짧은 페이지 집합으로 "성공" 파싱되므로,
  // 이 진단을 보지 않으면 잘린 문서와 원래 짧은 문서를 구분할 수 없다.
  extractionQuality?(): string;
}
interface DocumentModule {
  parse(data: Uint8Array): ParsedDocument;
}

// 확장자 -> 동적 import 로더. 로더는 모듈을 1회 캐시한다.
type ModuleLoader = () => Promise<DocumentModule>;

function cached(loader: () => Promise<DocumentModule>): ModuleLoader {
  let promise: Promise<DocumentModule> | null = null;
  return () => (promise ??= loader());
}

// 캐스트 없이 구조적 호환으로 검사한다 — 업스트림 API 가 드리프트하면 컴파일이 깨진다.
const loadPdf = cached(() => import("@iyulab/unpdf"));
const loadOffice = cached(() => import("@iyulab/undoc"));
const loadHwp = cached(() => import("@iyulab/unhwp"));

const EXTENSION_LOADERS: Record<string, ModuleLoader> = {
  ".pdf": loadPdf,
  ".docx": loadOffice,
  ".xlsx": loadOffice,
  ".pptx": loadOffice,
  // 97-2003 바이너리 Office. @iyulab/undoc 0.16 부터 같은 모델로 읽는다.
  // 목록이 업스트림과 어긋나지 않는지는 `npm run verify-extract` 가 supportedFormats() 로 대조한다.
  ".doc": loadOffice,
  ".xls": loadOffice,
  ".ppt": loadOffice,
  ".hwp": loadHwp,
  ".hwpx": loadHwp,
};

// 문서로 보이지만 추출기가 지원하지 않는 형식. 이들은 바이너리로 분류돼 조용히 빠지므로,
// 사용자는 "왜 이 파일만 안 왔지"를 알 수 없다 — 침묵 대신 이유를 알려주기 위한 목록이다.
// (OpenDocument. Word 6.0/95·Excel 5.0/95 는 확장자가 .doc/.xls 라 여기 두지 못한다 — 파싱 시
// UnsupportedFormat 으로 실패하고 그 사유가 실패 알림에 실린다.)
const UNSUPPORTED_DOCUMENT_EXTENSIONS = new Set([
  ".odt", ".ods", ".odp",
]);

/** 추출 결과. `warning` 은 추출은 됐으나 온전하지 않을 때만 채워진다. */
export interface ExtractionResult {
  markdown: string;
  warning?: string;
}

/**
 * 지원하는 문서 확장자인지 확인한다.
 */
export function isDocumentFile(filePath: string): boolean {
  return path.extname(filePath).toLowerCase() in EXTENSION_LOADERS;
}

/** 지원하는 문서 확장자 목록 (README·테스트가 참조한다). */
export function supportedDocumentExtensions(): string[] {
  return Object.keys(EXTENSION_LOADERS);
}

/**
 * 문서 파일이지만 추출을 지원하지 않는 형식인지 확인한다.
 * 지원 형식(`isDocumentFile`)과는 서로 겹치지 않는다.
 */
export function isUnsupportedDocumentFile(filePath: string): boolean {
  return UNSUPPORTED_DOCUMENT_EXTENSIONS.has(path.extname(filePath).toLowerCase());
}

/**
 * 문서 파일을 markdown 문자열로 추출한다.
 * 지원하지 않는 확장자거나 추출에 실패하면 예외를 던진다.
 */
export async function extractDocument(filePath: string): Promise<ExtractionResult> {
  const ext = path.extname(filePath).toLowerCase();
  const loader = EXTENSION_LOADERS[ext];
  if (!loader) {
    throw new Error(`Unsupported document type: ${ext}`);
  }

  const mod = await loader();
  const bytes = new Uint8Array(fs.readFileSync(filePath));
  const doc = mod.parse(bytes);
  try {
    return { markdown: doc.toMarkdown(), warning: incompleteWarning(doc) };
  } finally {
    doc.free();
  }
}

/**
 * 파서가 온전하지 않은 추출을 보고했는지 확인한다.
 * 진단 자체가 실패해도 추출 결과는 살린다 — 경고 없음으로 처리한다.
 */
function incompleteWarning(doc: ParsedDocument): string | undefined {
  if (typeof doc.extractionQuality !== "function") {
    return undefined;
  }
  try {
    const quality = JSON.parse(doc.extractionQuality()) as { pagesIncomplete?: boolean };
    return quality.pagesIncomplete ? "some pages could not be read" : undefined;
  } catch {
    return undefined;
  }
}
