import { Minimatch } from "minimatch";

/**
 * VS Code 의 `files.exclude`·`search.exclude` 설정이 갖는 형태.
 *
 * 값이 `true` 면 무조건 제외, 객체면 `when` 조건이 붙은 제외, `false` 면 그 glob 을 끈 것이다
 * (기본값을 사용자가 해제한 경우가 여기 해당한다).
 */
export type ExcludeSetting = Record<string, boolean | { when?: string } | null | undefined>;

export interface ExcludeMatcher {
  /**
   * 이 경로를 산출물에서 빼야 하는가.
   *
   * @param relativePath 기준 루트에서의 상대경로. 구분자는 항상 '/' 다 —
   *   VS Code 의 glob 은 역슬래시를 경로 구분자로 인정하지 않는다.
   * @param siblingNames 같은 디렉터리에 있는 항목 이름들. `when` 조건 판정에만 쓴다.
   */
  shouldExclude(relativePath: string, siblingNames: readonly string[]): boolean;
  /** 활성 규칙이 하나도 없다 — 호출부가 판정 자체를 건너뛸 수 있다. */
  readonly isEmpty: boolean;
}

interface CompiledRule {
  matcher: Minimatch;
  /** `$(basename)` 을 포함할 수 있는 형제 파일명 조건. 없으면 무조건 제외다. */
  when?: string;
}

// VS Code 의 glob 문법에 맞춘다:
// - dot: 숨김 파일도 `*` 에 걸린다. `**/.git` 같은 기본값이 동작하려면 필요하다.
// - nonegate: 선행 `!` 는 부정이 아니라 그냥 문자다. VS Code 에 부정 패턴 개념이 없다.
// - nocomment: 선행 `#` 도 마찬가지로 주석이 아니다.
const MATCH_OPTIONS = { dot: true, nonegate: true, nocomment: true } as const;

/**
 * 편집기 설정 여러 벌을 하나의 판정기로 합친다.
 *
 * 이 확장은 "무엇을 복사에서 뺄지"를 스스로 정의하지 않는다. 편집기가 이미 그 개념을
 * 소유하고 있고(`files.exclude` 는 탐색기에서 숨기고, `search.exclude` 는 검색에서 뺀다),
 * 사용자는 그것을 이미 자기 취향대로 맞춰 두었다. 같은 개념을 확장 전용 설정으로 다시
 * 만들면 사용자는 같은 규칙을 두 곳에 적어야 한다.
 */
export function createExcludeMatcher(settings: readonly (ExcludeSetting | null | undefined)[]): ExcludeMatcher {
  const rules: CompiledRule[] = [];

  for (const setting of settings) {
    if (!setting) {
      continue;
    }
    for (const [pattern, value] of Object.entries(setting)) {
      if (!value) {
        continue;
      }
      const when = typeof value === "object" ? value.when : undefined;
      // 잘못된 glob 하나가 복사 전체를 실패시키지 않게 한다 — 그 규칙만 버린다.
      try {
        rules.push({ matcher: new Minimatch(pattern, MATCH_OPTIONS), when });
      } catch {
        continue;
      }
    }
  }

  return {
    isEmpty: rules.length === 0,
    shouldExclude(relativePath: string, siblingNames: readonly string[]): boolean {
      for (const rule of rules) {
        if (!rule.matcher.match(relativePath)) {
          continue;
        }
        if (rule.when === undefined) {
          return true;
        }
        if (hasRequiredSibling(relativePath, rule.when, siblingNames)) {
          return true;
        }
      }
      return false;
    }
  };
}

/**
 * `when` 조건을 판정한다.
 *
 * VS Code 의 `{ "when": "$(basename).ts" }` 는 "확장자를 뺀 같은 이름의 형제가 있을 때에만
 * 숨긴다"는 뜻이다 — 예를 들어 `foo.ts` 가 있을 때에만 `foo.js` 를 숨긴다.
 */
function hasRequiredSibling(relativePath: string, when: string, siblingNames: readonly string[]): boolean {
  const fileName = relativePath.slice(relativePath.lastIndexOf("/") + 1);
  const dotIndex = fileName.lastIndexOf(".");
  const stem = dotIndex > 0 ? fileName.slice(0, dotIndex) : fileName;
  const required = when.split("$(basename)").join(stem);
  return siblingNames.includes(required);
}
