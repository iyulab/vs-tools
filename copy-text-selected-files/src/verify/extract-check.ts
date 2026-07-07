// src/verify/extract-check.ts
// documentExtractors 를 실제 샘플 파일(PDF/Office/HWP)에 대해 실행하여 markdown 추출을 검증한다.
// vscode 에 의존하지 않으므로 시스템 Node 에서 직접 실행한다 (npm run verify-extract).
// vscode-test(Electron) 글롭(out/test/**/*.test.js)에 걸리지 않도록 out/verify/ 아래에 둔다.
import * as path from "path";
import { extractDocument, isDocumentFile } from "../documentExtractors";

const FIXTURE_DIR = path.resolve(__dirname, "../../test-files");

const CASES: { file: string; expect?: string }[] = [
  { file: "sample.pdf" },
  { file: "sample.docx" },
  { file: "sample.xlsx" },
  { file: "sample.pptx" },
  { file: "sample.hwp" },
  { file: "sample.hwpx" },
];

async function main(): Promise<void> {
  let failures = 0;

  for (const { file, expect } of CASES) {
    const full = path.join(FIXTURE_DIR, file);
    try {
      if (!isDocumentFile(full)) {
        throw new Error("isDocumentFile returned false");
      }
      const md = await extractDocument(full);
      const ok = typeof md === "string" && md.trim().length > 0 &&
        (expect ? md.includes(expect) : true);
      if (!ok) {
        throw new Error(`empty or unexpected output (len=${md?.length ?? 0})`);
      }
      const preview = md.trim().slice(0, 60).replace(/\s+/g, " ");
      console.log(`PASS  ${file.padEnd(14)} ${md.length} chars  | ${preview}...`);
    } catch (err) {
      failures++;
      console.error(`FAIL  ${file.padEnd(14)} ${err instanceof Error ? err.message : err}`);
    }
  }

  console.log(`\n${CASES.length - failures}/${CASES.length} passed`);
  if (failures > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
