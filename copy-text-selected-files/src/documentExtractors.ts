// src/documentExtractors.ts
// 바이너리 문서(PDF/Office/HWP)를 markdown 으로 추출한다.
// unpdf/undoc/unhwp WASM 모듈을 형식별로 lazy-load 하여 첫 사용 시 1회만 초기화한다.
import * as fs from "fs";
import * as path from "path";

// wasm-bindgen(bundler target)이 노출하는 공통 형태.
// 세 라이브러리는 동형 API 를 가진다: parse(bytes) -> { toMarkdown(): string }.
interface ParsedDocument {
  toMarkdown(): string;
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

const loadPdf = cached(() => import("@iyulab/unpdf") as Promise<DocumentModule>);
const loadOffice = cached(() => import("@iyulab/undoc") as Promise<DocumentModule>);
const loadHwp = cached(() => import("@iyulab/unhwp") as Promise<DocumentModule>);

const EXTENSION_LOADERS: Record<string, ModuleLoader> = {
  ".pdf": loadPdf,
  ".docx": loadOffice,
  ".xlsx": loadOffice,
  ".pptx": loadOffice,
  ".hwp": loadHwp,
  ".hwpx": loadHwp,
};

/**
 * 지원하는 문서 확장자인지 확인한다.
 */
export function isDocumentFile(filePath: string): boolean {
  return path.extname(filePath).toLowerCase() in EXTENSION_LOADERS;
}

/**
 * 문서 파일을 markdown 문자열로 추출한다.
 * 지원하지 않는 확장자거나 추출에 실패하면 예외를 던진다.
 */
export async function extractDocument(filePath: string): Promise<string> {
  const ext = path.extname(filePath).toLowerCase();
  const loader = EXTENSION_LOADERS[ext];
  if (!loader) {
    throw new Error(`Unsupported document type: ${ext}`);
  }

  const mod = await loader();
  const bytes = new Uint8Array(fs.readFileSync(filePath));
  return mod.parse(bytes).toMarkdown();
}
