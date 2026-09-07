// src/notices.ts
// 한 번의 복사 실행 동안 모인 알림과, 그것을 사람이 읽을 문장으로 만드는 규칙.
//
// vscode 에 의존하지 않는다 — 메시지 구성은 순수 함수라 직접 검사할 수 있고, 표시(showWarning)만
// 확장 쪽에 남는다. 알림 문구는 사용자가 "왜 이 파일이 빠졌는지"를 아는 유일한 통로라
// 검증되지 않은 채로 두지 않는다.

/** 한 번의 명령 실행 동안 모인 알림. 파일마다 팝업을 띄우지 않고 끝에 한 번만 보고한다. */
export interface RunNotices {
  /** 크기 한도를 넘어 건너뛴 파일 */
  skippedLarge: string[];
  /** 추출을 시도했으나 실패한 문서 — `경로 (사유)` 형태로 담는다 */
  failedDocuments: string[];
  /** 추출은 됐으나 온전하지 않은 문서 */
  incompleteDocuments: string[];
  /** 문서지만 추출을 지원하지 않는 형식 */
  unsupportedDocuments: string[];
  /** 읽기 자체가 실패한 파일(권한·경로 문제 등) */
  unreadable: string[];
  /** 총량 한도에 걸려 아예 읽지 않은 파일 수 */
  omittedForTotalSize: number;
}

export function createNotices(): RunNotices {
  return {
    skippedLarge: [],
    failedDocuments: [],
    incompleteDocuments: [],
    unsupportedDocuments: [],
    unreadable: [],
    omittedForTotalSize: 0,
  };
}

/**
 * 예외에서 사용자에게 보일 짧은 사유를 뽑는다.
 * 사유가 없으면 파일 경로만 알리게 되는데, 그것으로는 무엇을 해야 할지 알 수 없다.
 */
export function describeFailure(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  const firstLine = raw.split("\n")[0].trim();
  if (firstLine.length === 0) {
    return "unknown error";
  }
  return firstLine.length > 120 ? `${firstLine.slice(0, 117)}...` : firstLine;
}

/** 목록이 길어지면 앞의 몇 개만 보이고 나머지는 개수로 줄인다. */
export function summarize(paths: string[]): string {
  return paths.length <= 3
    ? paths.join(", ")
    : `${paths.slice(0, 3).join(", ")} and ${paths.length - 3} more`;
}

/**
 * 모인 알림을 사용자에게 보일 문장들로 바꾼다. 알릴 것이 없으면 빈 배열이다.
 */
export function buildNoticeMessages(notices: RunNotices, totalSizeLimitBytes: number): string[] {
  const messages: string[] = [];

  if (notices.skippedLarge.length > 0) {
    messages.push(
      `Skipped ${notices.skippedLarge.length} file(s) over the size limit: ${summarize(notices.skippedLarge)}`
    );
  }
  if (notices.unreadable.length > 0) {
    messages.push(
      `Could not read ${notices.unreadable.length} file(s): ${summarize(notices.unreadable)}`
    );
  }
  if (notices.failedDocuments.length > 0) {
    messages.push(
      `Failed to extract ${notices.failedDocuments.length} document(s): ${summarize(notices.failedDocuments)}`
    );
  }
  if (notices.incompleteDocuments.length > 0) {
    messages.push(`Extracted incompletely: ${summarize(notices.incompleteDocuments)}`);
  }
  if (notices.unsupportedDocuments.length > 0) {
    messages.push(
      `Skipped ${notices.unsupportedDocuments.length} document(s) in a format that cannot be ` +
      `extracted: ${summarize(notices.unsupportedDocuments)}. ` +
      `Save them as DOCX, XLSX, PPTX, PDF, or HWPX to include them.`
    );
  }
  if (notices.omittedForTotalSize > 0) {
    messages.push(
      `Copy reached the ${Math.round(totalSizeLimitBytes / (1024 * 1024))} MB limit — ` +
      `${notices.omittedForTotalSize} more file(s) were not included.`
    );
  }

  return messages;
}
