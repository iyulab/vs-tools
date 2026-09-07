// src/binaryDetector.ts
import * as fs from 'fs';

export class BinaryDetector {
  private static readonly BUFFER_SIZE = 8192;  // 8KB
  private static readonly NULL_PERCENTAGE_THRESHOLD = 0.1;  // 10%
  private static readonly CONTROL_CHAR_THRESHOLD = 0.1;    // 10%

  private static readonly ALLOWED_CONTROL_CHARS = new Set([
    9,    // 탭
    10,   // LF (새줄)
    13,   // CR (캐리지 리턴)
    12    // FF (폼 피드)
  ]);

  // key: `${경로}:${size}:${mtimeMs}` — 파일이 바뀌면 캐시가 자동으로 무효화된다.
  private static mimeCache = new Map<string, boolean>();

  /**
   * 파일이 바이너리인지 검사
   */
  static isFileBinary(filePath: string): boolean {
    const key = this.cacheKey(filePath);

    // 캐시된 결과 확인
    const cached = key !== null ? this.mimeCache.get(key) : undefined;
    if (cached !== undefined) {
      return cached;
    }

    try {
      // 파일의 처음 8KB를 읽어서 바이너리 여부 확인
      const fd = fs.openSync(filePath, 'r');
      let bytesRead: number;
      const buffer = Buffer.alloc(this.BUFFER_SIZE);
      try {
        bytesRead = fs.readSync(fd, buffer, 0, this.BUFFER_SIZE, 0);
      } finally {
        fs.closeSync(fd);
      }

      // 실제로 읽은 부분만 검사
      const result = this.containsBinaryContent(buffer.subarray(0, bytesRead));

      // 결과 캐시
      if (key !== null) {
        this.updateCache(key, result);
      }
      return result;
    } catch (error) {
      console.error(`Error checking binary content for ${filePath}:`, error);
      // 읽기 오류 발생 시 안전하게 바이너리로 처리 (캐시하지 않는다 — 일시적 오류일 수 있다)
      return true;
    }
  }

  /**
   * 버퍼의 내용이 바이너리인지 검사.
   *
   * NUL 바이트와 허용되지 않는 제어 문자의 밀도만 본다. 상위 비트가 선 바이트를
   * 바이너리로 단정하지 않는다 — CP949/EUC-KR 같은 레거시 인코딩의 한국어 텍스트가
   * 0xF8~0xFE 를 정상적으로 사용하므로, 그런 규칙은 텍스트 파일을 걸러낸다.
   */
  private static containsBinaryContent(buffer: Buffer): boolean {
    let nullCount = 0;
    let controlCount = 0;
    const totalBytes = buffer.length;

    for (let i = 0; i < totalBytes; i++) {
      const byte = buffer[i];

      // NULL 바이트 검사
      if (byte === 0) {
        nullCount++;
        if (nullCount / totalBytes > this.NULL_PERCENTAGE_THRESHOLD) {
          return true;
        }
      }

      // 허용되지 않는 제어 문자 검사
      if (byte < 32 && !this.ALLOWED_CONTROL_CHARS.has(byte)) {
        controlCount++;
        if (controlCount / totalBytes > this.CONTROL_CHAR_THRESHOLD) {
          return true;
        }
      }
    }

    return false;
  }

  private static cacheKey(filePath: string): string | null {
    try {
      const stats = fs.statSync(filePath);
      return `${filePath}:${stats.size}:${stats.mtimeMs}`;
    } catch {
      return null;
    }
  }

  /**
   * 캐시 업데이트 및 관리
   */
  private static updateCache(key: string, result: boolean): void {
    this.mimeCache.set(key, result);

    // 캐시 크기 제한 (1000개 초과시 200개 제거)
    if (this.mimeCache.size > 1000) {
      const keys = Array.from(this.mimeCache.keys());
      for (let i = 0; i < 200; i++) {
        this.mimeCache.delete(keys[i]);
      }
    }
  }

  /**
   * 캐시 초기화
   */
  static clearCache(): void {
    this.mimeCache.clear();
  }
}
