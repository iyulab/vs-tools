import * as assert from 'assert';
import { createExcludeMatcher, ExcludeSetting } from '../exclusions';

// VS Code 1.74 기준 기본값. 확장이 편집기와 같은 결과를 내는지 고정하려면 실제 기본값으로
// 검사해야 한다 — 임의의 패턴으로 검사하면 "우리 매처가 동작한다"만 알 뿐이다.
const DEFAULT_FILES_EXCLUDE: ExcludeSetting = {
	'**/.git': true,
	'**/.svn': true,
	'**/.hg': true,
	'**/CVS': true,
	'**/.DS_Store': true,
	'**/Thumbs.db': true
};

const DEFAULT_SEARCH_EXCLUDE: ExcludeSetting = {
	'**/node_modules': true,
	'**/bower_components': true
};

const defaults = () => createExcludeMatcher([DEFAULT_FILES_EXCLUDE, DEFAULT_SEARCH_EXCLUDE]);

suite('exclusion delegation', () => {
	test('editor defaults exclude VCS metadata and dependency directories', () => {
		const matcher = defaults();
		assert.strictEqual(matcher.shouldExclude('.git', []), true);
		assert.strictEqual(matcher.shouldExclude('src/.DS_Store', []), true);
		assert.strictEqual(matcher.shouldExclude('Thumbs.db', []), true);
		// `search.exclude` 를 함께 읽지 않으면 이 줄이 깨진다 —
		// `node_modules` 는 `files.exclude` 기본값에 없다.
		assert.strictEqual(matcher.shouldExclude('node_modules', []), true);
		assert.strictEqual(matcher.shouldExclude('packages/app/node_modules', []), true);
	});

	// 회귀 고정: 종전 규칙은 이름이 '.' 으로 시작하면 무조건 건너뛰었다. 사용자가 복사하려는
	// 설정 파일 대부분이 여기 걸려 이유 없이 사라졌다.
	test('dotfiles are no longer skipped wholesale', () => {
		const matcher = defaults();
		for (const name of ['.env', '.eslintrc.json', '.gitignore', '.editorconfig']) {
			assert.strictEqual(matcher.shouldExclude(name, []), false, `${name} 은 제외 대상이 아니다`);
		}
	});

	// 회귀 고정: `**/node_modules` 는 그 **안의** 파일 경로에는 걸리지 않는다.
	// 호출부가 디렉터리에서 가지치기하지 않으면 제외가 아무 효과도 내지 못한다.
	test('directory patterns match the directory, not its contents', () => {
		const matcher = defaults();
		assert.strictEqual(matcher.shouldExclude('node_modules', []), true);
		assert.strictEqual(matcher.shouldExclude('node_modules/pkg/index.js', []), false);
	});

	test('a glob disabled by the user stops excluding', () => {
		const matcher = createExcludeMatcher([{ '**/.git': false }]);
		assert.strictEqual(matcher.isEmpty, true);
		assert.strictEqual(matcher.shouldExclude('.git', []), false);
	});

	test('when-clauses exclude only if the named sibling exists', () => {
		const matcher = createExcludeMatcher([{ '**/*.js': { when: '$(basename).ts' } }]);
		assert.strictEqual(matcher.shouldExclude('src/app.js', ['app.js', 'app.ts']), true);
		assert.strictEqual(matcher.shouldExclude('src/app.js', ['app.js']), false, '형제가 없으면 남는다');
	});

	// `$(basename)` 은 "확장자를 뺀 이름"이다. 이름 전체가 점으로 시작하는 파일(`.env`)에는
	// 뗄 확장자가 없으므로 이름 그대로가 들어가야 한다 — 앞의 점을 확장자 구분자로 오인해
	// 빈 문자열이 되면 조건이 엉뚱한 형제를 찾는다.
	test('a dotfile keeps its whole name as $(basename)', () => {
		const matcher = createExcludeMatcher([{ '**/.env': { when: '$(basename).example' } }]);
		assert.strictEqual(matcher.shouldExclude('.env', ['.env', '.env.example']), true);
		assert.strictEqual(matcher.shouldExclude('.env', ['.env']), false);
	});

	// VS Code 의 glob 문법 표. picomatch 는 `[!...]` 를 부정이 아니라 문자로 읽어
	// 여기서 반대 결과를 낸다 — 매처 교체 시 이 테스트가 잡아낸다.
	test('VS Code glob syntax is honored, including negated character ranges', () => {
		const matcher = createExcludeMatcher([{
			'**/*.{log,tmp}': true,
			'example.[0-9]': true,
			'report.[!0-9]': true
		}]);
		assert.strictEqual(matcher.shouldExclude('a/b/trace.log', []), true);
		assert.strictEqual(matcher.shouldExclude('a/b/trace.tmp', []), true);
		assert.strictEqual(matcher.shouldExclude('example.7', []), true);
		assert.strictEqual(matcher.shouldExclude('example.x', []), false);
		assert.strictEqual(matcher.shouldExclude('report.x', []), true);
		assert.strictEqual(matcher.shouldExclude('report.7', []), false);
	});

	// VS Code 는 선행 `!` 를 부정으로 읽지 않는다. minimatch 기본값은 읽으므로 끄지 않으면
	// 사용자가 `!` 로 시작하는 파일명을 제외하려 할 때 반대로 동작한다.
	test('a leading bang is a literal character, not negation', () => {
		const matcher = createExcludeMatcher([{ '!keep': true }]);
		assert.strictEqual(matcher.shouldExclude('!keep', []), true);
		assert.strictEqual(matcher.shouldExclude('other', []), false);
	});

	// 매처가 실제로 거부하는 패턴으로 검사한다. 처음에는 `**/[`(닫히지 않은 대괄호)를 썼는데
	// minimatch 는 그것을 던지지 않고 "아무것에도 매치되지 않는 규칙"으로 받아들인다 —
	// 그래서 그 테스트는 통과하되 방어 코드를 한 줄도 지나가지 않았다(커버리지로 실측).
	// minimatch 9 가 실제로 던지는 것은 길이 상한(65536자) 초과다.
	test('a pattern the matcher rejects is dropped without failing the whole copy', () => {
		const tooLong = 'x'.repeat(65537);
		const matcher = createExcludeMatcher([{ [tooLong]: true, '**/*.log': true }]);
		assert.strictEqual(matcher.shouldExclude('a.log', []), true, '나머지 규칙은 살아 있다');
		assert.strictEqual(matcher.shouldExclude('x'.repeat(65537), []), false, '버려진 규칙은 걸리지 않는다');
	});

	// 닫히지 않은 대괄호는 오류가 아니라 "매치되지 않는 규칙"이다 — 위와 다른 경로임을 고정한다.
	test('a syntactically odd but accepted pattern simply matches nothing', () => {
		const matcher = createExcludeMatcher([{ '**/[': true }]);
		assert.strictEqual(matcher.isEmpty, false, '규칙 자체는 살아 있다');
		assert.strictEqual(matcher.shouldExclude('a.log', []), false);
	});

	test('no settings means nothing is excluded', () => {
		const matcher = createExcludeMatcher([undefined, null, {}]);
		assert.strictEqual(matcher.isEmpty, true);
		assert.strictEqual(matcher.shouldExclude('anything', []), false);
	});
});
