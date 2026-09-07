// src/verify/extract-check.ts
// documentExtractors 를 실제 샘플 파일(PDF/Office/HWP)에 대해 실행하여 markdown 추출을 검증한다.
// vscode 에 의존하지 않으므로 시스템 Node 에서 직접 실행한다 (npm run verify-extract).
// vscode-test(Electron) 글롭(out/test/**/*.test.js)에 걸리지 않도록 out/verify/ 아래에 둔다.
import * as path from "path";
import { extractDocument, isDocumentFile } from "../documentExtractors";

const FIXTURE_DIR = path.resolve(__dirname, "../../test-files");

// minLength·expect 는 2026-09-07 실측값이다. "비어있지 않음"만 보면 8자짜리 회귀도 통과하므로
// 케이스마다 기대 문자열과 최소 길이를 함께 고정한다.
//
// ⚠ sample.hwp / sample.hwpx 는 픽스처 자체가 사실상 비어 있다 — 원본의 본문이 각각
// 10자("Google")·34자(2개 텍스트런)뿐이라 실측했다. 추출기 결함이 아니라 샘플 결함이며,
// 이 두 케이스는 회귀 감지용 하한일 뿐 추출 품질을 보증하지 않는다.
// HWPX 쪽은 rich.hwpx 가 그 구멍을 메운다(아래). **바이너리 .hwp 는 아직 비어 있다** —
// 그 형식은 손으로 만들 수 없어서다. 파일 유래와 재생성 방법은 test-files/README.md.
interface ExtractCase {
  file: string;
  // 기대 문자열은 여러 개 걸 수 있다 — 문서의 처음만 확인하면 중간이 잘려도 통과한다.
  expect: string[];
  minLength: number;
}

const CASES: ExtractCase[] = [
  { file: "sample.pdf", expect: ["Lorem ipsum dolor sit amet"], minLength: 500 },
  { file: "sample.docx", expect: ["시 험 합 의 서"], minLength: 9000 },
  { file: "sample.xlsx", expect: ["INVOICE"], minLength: 3000 },
  { file: "sample.pptx", expect: ["인천교통공사"], minLength: 2000 },
  { file: "sample.hwp", expect: ["Google"], minLength: 6 },
  { file: "sample.hwpx", expect: ["한글과컴퓨터"], minLength: 30 },
  // 내용이 있는 표본. 위 sample.* 이 "파이프라인이 돈다"만 보증한다면 이 케이스가
  // "본문이 온전히 옮겨진다"를 보증한다 — 처음·중간·끝과 특수문자·라틴·숫자를 함께 건다.
  {
    file: "rich.hwpx",
    expect: [
      "문서 추출 검증용 표본",
      "mixed script line 1234",
      "3.14159, 1,000,000, 2026-09-07",
      "() [] {} <> & \" ' 와 같은 기호가 사라지지 않아야 한다",
      "English sentence to confirm that Latin text survives the round trip",
      "마지막 문단.",
    ],
    minLength: 440,
  },
];

async function main(): Promise<void> {
  let failures = 0;

  for (const { file, expect, minLength } of CASES) {
    const full = path.join(FIXTURE_DIR, file);
    try {
      if (!isDocumentFile(full)) {
        throw new Error("isDocumentFile returned false");
      }
      const { markdown, warning } = await extractDocument(full);
      if (typeof markdown !== "string") {
        throw new Error("extractDocument did not return a string");
      }
      if (markdown.trim().length < minLength) {
        throw new Error(`too short: ${markdown.trim().length} chars < ${minLength} expected`);
      }
      const missing = expect.filter((fragment) => !markdown.includes(fragment));
      if (missing.length > 0) {
        throw new Error(`expected text not found: ${missing.map((m) => JSON.stringify(m)).join(", ")}`);
      }
      if (warning) {
        throw new Error(`parser reported incomplete extraction: ${warning}`);
      }
      const preview = markdown.trim().slice(0, 60).replace(/\s+/g, " ");
      console.log(`PASS  ${file.padEnd(14)} ${markdown.length} chars  | ${preview}...`);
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
