import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as vscode from 'vscode';

// 이 스위트는 확장 호스트 안에서 실제 명령을 실행한다 — 즉 webpack 으로 번들된 dist/extension.js
// (WASM 3종 포함)를 그대로 탄다. out/ 의 tsc 산출물을 직접 import 하면 배포되지 않는 경로를
// 검증하게 되므로 그렇게 하지 않는다.
const FIXTURE_DIR = path.resolve(__dirname, '../../test-files');
const COMMAND = 'copy-text-selected-files.copyFilesContent';

// 명령이 클립보드에 쓰기 전에 읽어버리지 않도록, 명령 실행 전에 표식을 넣고 그것이 바뀔 때까지
// 기다린다. writeText 의 프로미스가 풀린 뒤에도 큰 페이로드는 OS 클립보드에 늦게 도착할 수
// 있어서다 — 이걸 무시하면 이 스위트가 간헐적으로 깨지고, 실패가 다음 테스트까지 번진다.
const SENTINEL = '<<nothing was copied>>';

function delay(ms: number): Promise<void> {
	return new Promise(resolve => setTimeout(resolve, ms));
}

async function runCopy(uris: vscode.Uri[], attempts: number): Promise<string> {
	await vscode.env.clipboard.writeText(SENTINEL);
	if (uris.length === 1) {
		await vscode.commands.executeCommand(COMMAND, uris[0]);
	} else {
		await vscode.commands.executeCommand(COMMAND, uris[0], uris);
	}

	for (let attempt = 0; attempt < attempts; attempt++) {
		const text = await vscode.env.clipboard.readText();
		if (text !== SENTINEL) {
			return text;
		}
		await delay(50);
	}
	// 표식이 그대로면 명령이 아무것도 복사하지 않은 것이다.
	return '';
}

// 내용이 올 것으로 기대하는 경우. 20MB 급 페이로드는 하한 런타임(Electron 19)에서 OS
// 클립보드에 닿기까지 수 초가 걸린다 — 넉넉히 기다린다.
function copyAndRead(...uris: vscode.Uri[]): Promise<string> {
	return runCopy(uris, 400); // 최대 20초
}

// 아무것도 복사되지 않을 것으로 기대하는 경우. 여기서 길게 기다리면 스위트만 느려진다.
function copyExpectingNothing(...uris: vscode.Uri[]): Promise<string> {
	return runCopy(uris, 20); // 최대 1초
}

suite('Extension Test Suite', () => {
	let tempDir: string;

	suiteSetup(() => {
		tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'copy-text-test-'));
	});

	suiteTeardown(() => {
		fs.rmSync(tempDir, { recursive: true, force: true });
	});

	test('runtime environment', () => {
		// engines.vscode 하한을 근거 있게 정하려면 확장 호스트의 Node 메이저를 알아야 한다.
		console.log(`vscode ${vscode.version} · node ${process.versions.node} · electron ${process.versions.electron}`);
		assert.ok(process.versions.node);
	});

	test('copies a text file as a fenced code block', async () => {
		const file = path.join(tempDir, 'hello.ts');
		fs.writeFileSync(file, 'export const hello = 1;\n', 'utf8');

		const text = await copyAndRead(vscode.Uri.file(file));

		assert.ok(text.includes('### `hello.ts`'), text.slice(0, 200));
		assert.ok(text.includes('```typescript'), text.slice(0, 200));
		assert.ok(text.includes('export const hello = 1;'), text.slice(0, 200));
	});

	test('extracts a document to markdown without a code fence', async () => {
		const text = await copyAndRead(vscode.Uri.file(path.join(FIXTURE_DIR, 'sample.docx')));

		assert.ok(text.includes('### `sample.docx`'), text.slice(0, 200));
		assert.ok(text.includes('시 험 합 의 서'), text.slice(0, 200));
		assert.ok(!text.includes('```markdown'), 'extracted markdown must not be wrapped in a fence');
	});

	// WASM 3종을 모두 확장 호스트에서 태운다 — docx 하나만 통과해도 unpdf/unhwp 가
	// 이 런타임에서 동작한다는 근거는 되지 않는다(engines 하한 판단의 전제다).
	test('extracts a pdf in the extension host', async () => {
		const text = await copyAndRead(vscode.Uri.file(path.join(FIXTURE_DIR, 'sample.pdf')));

		assert.ok(text.includes('### `sample.pdf`'), text.slice(0, 200));
		assert.ok(text.includes('Lorem ipsum dolor sit amet'), text.slice(0, 300));
	});

	test('extracts a binary hwp with real body text in the extension host', async () => {
		const text = await copyAndRead(vscode.Uri.file(path.join(FIXTURE_DIR, 'rich.hwp')));

		assert.ok(text.includes('### `rich.hwp`'), text.slice(0, 200));
		assert.ok(text.includes('mixed script line 1234'), text.slice(0, 300));
		assert.ok(text.includes('legacy hwp tail marker'), 'the last paragraph must survive, not only the first');
	});

	test('extracts an hwpx in the extension host', async () => {
		const text = await copyAndRead(vscode.Uri.file(path.join(FIXTURE_DIR, 'sample.hwpx')));

		assert.ok(text.includes('### `sample.hwpx`'), text.slice(0, 200));
		assert.ok(text.includes('한글과컴퓨터'), text.slice(0, 300));
	});

	// 97-2003 바이너리 Office 는 확장 호스트에서도 실제로 읽혀야 한다 — 예전엔 알림과 함께 건너뛰었다.
	// 세 형식을 한 호출에 태워 알림이 없음(= 건너뛰지 않음)도 함께 확인한다.
	test('extracts legacy .doc / .xls / .ppt in the extension host', async () => {
		const text = await copyAndRead(
			vscode.Uri.file(path.join(FIXTURE_DIR, 'rich.doc')),
			vscode.Uri.file(path.join(FIXTURE_DIR, 'rich.xls')),
			vscode.Uri.file(path.join(FIXTURE_DIR, 'rich.ppt')),
		);

		for (const name of ['rich.doc', 'rich.xls', 'rich.ppt']) {
			assert.ok(text.includes('### `' + name + '`'), name + ': ' + text.slice(0, 300));
		}
		assert.ok(text.includes('legacy doc tail marker'), 'doc body');
		assert.ok(text.includes('legacy xls tail marker'), 'xls body');
		assert.ok(text.includes('legacy ppt tail marker'), 'ppt body');
	});

	test('emits one file structure tree for multiple files', async () => {
		const a = path.join(tempDir, 'a.json');
		const nested = path.join(tempDir, 'nested');
		fs.mkdirSync(nested, { recursive: true });
		const b = path.join(nested, 'b.md');
		fs.writeFileSync(a, '{"a":1}\n', 'utf8');
		fs.writeFileSync(b, '# b\n', 'utf8');

		const text = await copyAndRead(vscode.Uri.file(a), vscode.Uri.file(b));

		assert.ok(text.startsWith('## File Structure'), text.slice(0, 200));
		assert.ok(text.includes('nested/b.md') || text.includes('└── b.md'), text.slice(0, 400));
		// 헤더 경로는 플랫폼과 무관하게 '/' 를 쓴다.
		assert.ok(!/### `[^`]*\\/.test(text), 'paths in headers must use forward slashes');
	});

	// 단축키(ctrl+alt+c)로 부르면 명령에 인자가 오지 않는다 — 그때만 도는 분기가 따로 있고
	// (활성 편집기 → 보이는 편집기), 나머지 테스트는 전부 uri 를 넘겨 호출하므로 그 분기는
	// 여기서만 실행된다. package.json 이 keybindings 를 기여하는 이상 이건 실사용 경로다.
	test('invoked without arguments, the active editor is the target', async () => {
		const file = path.join(tempDir, 'shortcut.ts');
		fs.writeFileSync(file, 'export const viaShortcut = true;', 'utf8');
		const document = await vscode.workspace.openTextDocument(vscode.Uri.file(file));
		await vscode.window.showTextDocument(document);

		try {
			await vscode.env.clipboard.writeText(SENTINEL);
			await vscode.commands.executeCommand(COMMAND);

			let text = SENTINEL;
			for (let attempt = 0; attempt < 400 && text === SENTINEL; attempt++) {
				text = await vscode.env.clipboard.readText();
				if (text === SENTINEL) {
					await delay(50);
				}
			}

			assert.ok(text.includes('export const viaShortcut = true;'), `활성 편집기가 복사돼야 한다:
${text}`);
			assert.ok(text.includes('shortcut.ts'));
		} finally {
			await vscode.commands.executeCommand('workbench.action.closeAllEditors');
		}
	});

	// 회귀 고정: 아무것도 열려 있지 않은 채 단축키를 누르는 것은 오류가 아니라 "고른 것이 없음"
	// 이다. 종전에는 이 경로만 예외를 던져 바깥 catch 가 붉은 오류 대화상자("Error: Error: ...")
	// 를 띄웠고, 탐색기에서 아무것도 고르지 않았을 때(정보 알림)와 같은 상황이 다르게 보고됐다.
	test('invoked with nothing open, it reports an empty selection rather than failing', async () => {
		await vscode.commands.executeCommand('workbench.action.closeAllEditors');

		await vscode.env.clipboard.writeText(SENTINEL);
		await vscode.commands.executeCommand(COMMAND);
		await delay(200);

		assert.strictEqual(await vscode.env.clipboard.readText(), SENTINEL, '아무것도 복사되지 않는다');
	});

	// 여기까지의 테스트는 전부 워크스페이스 **밖** 임시 디렉터리를 쓴다 — 그 경로에서는
	// `getWorkspaceFolder` 가 undefined 라 기준 루트가 "선택한 폴더 자신"으로 정해진다.
	// 실사용의 기본 형태는 그 반대다. 이 테스트만 워크스페이스 안에서 돌아, 기준 루트가
	// **워크스페이스 폴더**로 잡히는 분기와 그 위의 제외 판정을 함께 고정한다.
	test('inside a workspace, paths resolve against the workspace root and excludes still apply', async () => {
		const root = vscode.workspace.workspaceFolders?.[0];
		assert.ok(root, '이 스위트는 워크스페이스 폴더를 연 상태로 돌아야 한다 (.vscode-test.mjs)');

		const project = path.join(root.uri.fsPath, 'proj');
		fs.rmSync(project, { recursive: true, force: true });
		fs.mkdirSync(path.join(project, 'src'), { recursive: true });
		fs.mkdirSync(path.join(project, 'node_modules', 'dep'), { recursive: true });
		fs.writeFileSync(path.join(project, 'src', 'a.ts'), 'export const a = 1;', 'utf8');
		fs.writeFileSync(path.join(project, 'node_modules', 'dep', 'i.js'), 'module.exports = 2;', 'utf8');

		try {
			const text = await copyAndRead(vscode.Uri.file(project));

			// 기준 루트가 선택한 폴더였다면 `src/a.ts` 로 나온다. 워크스페이스 루트 기준이라야
			// `proj/` 가 앞에 붙는다 — 이 한 줄이 두 분기를 가른다.
			assert.ok(text.includes('proj/src/a.ts'), `워크스페이스 루트 기준 경로여야 한다:
${text}`);
			// 제외 glob 도 같은 기준으로 맞춰진다 — `proj/node_modules` 가 `**/node_modules` 에 걸린다.
			assert.ok(!text.includes('module.exports = 2;'), 'node_modules 는 깊이와 무관하게 빠진다');
		} finally {
			fs.rmSync(project, { recursive: true, force: true });
		}
	});

	// 폴더를 펼칠 때 무엇이 빠지는지는 이제 편집기 설정이 정한다. 순수 테스트가 매처를
	// 고정하지만, 확장이 실제로 그 설정을 읽어 순회에 적용하는지는 호스트 안에서만 확인된다.
	test('folder expansion honors editor excludes and keeps explicitly named dotfiles', async () => {
		const folder = path.join(tempDir, 'excludes');
		fs.mkdirSync(path.join(folder, 'node_modules', 'pkg'), { recursive: true });
		fs.mkdirSync(path.join(folder, '.git'), { recursive: true });
		fs.writeFileSync(path.join(folder, 'node_modules', 'pkg', 'index.js'), 'module.exports = 1;', 'utf8');
		fs.writeFileSync(path.join(folder, '.git', 'HEAD'), 'ref: refs/heads/main', 'utf8');
		fs.writeFileSync(path.join(folder, '.env'), 'TOKEN=copied', 'utf8');
		fs.writeFileSync(path.join(folder, 'main.txt'), 'main body', 'utf8');

		const text = await copyAndRead(vscode.Uri.file(folder));

		// `search.exclude` 기본값이 잡는다 — `files.exclude` 만 읽었다면 여기서 깨진다.
		assert.ok(!text.includes('module.exports = 1;'), 'node_modules 는 펼치지 않는다');
		// `files.exclude` 기본값이 잡는다.
		assert.ok(!text.includes('ref: refs/heads/main'), '.git 은 펼치지 않는다');
		// 회귀 고정: 종전에는 이름이 '.' 으로 시작한다는 이유만으로 빠졌다.
		assert.ok(text.includes('TOKEN=copied'), '설정 파일은 더 이상 이유 없이 빠지지 않는다');
		assert.ok(text.includes('main body'));
	});

	test('does not copy the same file twice when a folder and its child are both selected', async () => {
		const folder = path.join(tempDir, 'dedupe');
		fs.mkdirSync(folder, { recursive: true });
		const child = path.join(folder, 'child.txt');
		fs.writeFileSync(child, 'once\n', 'utf8');

		const text = await copyAndRead(vscode.Uri.file(folder), vscode.Uri.file(child));

		const occurrences = text.split('child.txt').length - 1;
		// File Structure 트리에 1회, 본문 헤더에 1회 — 내용이 두 번 실리면 3회가 된다.
		assert.ok(occurrences <= 2, `child.txt appeared ${occurrences} times:\n${text}`);
	});

	test('stops at the total size limit and says how many files were left out', async () => {
		// 파일당 한도(3MB)는 통과하지만 합계가 총량 한도(20MB)를 넘는 구성.
		const folder = path.join(tempDir, 'bulk');
		fs.mkdirSync(folder, { recursive: true });
		const chunk = 'x'.repeat(2_500_000);
		// 상한은 20 MiB(20,971,520)이고, 검사는 각 파일을 읽기 *전에* 한다 —
		// 즉 마지막 한 파일만큼은 넘어설 수 있다. 9개(22.5MB)로는 8개를 읽은 시점의 누적이
		// 20,000,000 이라 아직 상한 미만이어서 전부 복사된다. 확실히 넘기려면 더 필요하다.
		const count = 12; // 12 × 2.5MB = 30MB — 9개째에서 상한을 넘어 나머지가 빠진다
		for (let i = 0; i < count; i++) {
			fs.writeFileSync(path.join(folder, `big-${i}.txt`), chunk, 'utf8');
		}

		const text = await copyAndRead(vscode.Uri.file(folder));

		const headers = (text.match(/^### `/gm) ?? []).length;
		assert.ok(headers > 0, 'the copy must still contain what fit');
		assert.ok(headers < count, `expected fewer than ${count} files, got ${headers}`);
		// 상한 + 마지막 한 파일 이상으로는 커지지 않아야 한다.
		assert.ok(text.length < 26_000_000, `output should be bounded, got ${text.length}`);
	});

	// 트리는 "디렉터리 먼저 + 이름순"으로 정렬해 출력하는데 본문은 readdir 순서를 그대로 쓴다.
	// 같은 산출물 안에서 두 순서가 어긋나면 읽는 쪽(사람이든 LLM 이든)이 혼란스럽고,
	// readdir 순서는 파일시스템에 따라 달라 같은 입력에 같은 산출물이 보장되지 않는다.
	test('body order matches the order the tree declares', async () => {
		const root = path.join(tempDir, 'ordering');
		fs.mkdirSync(path.join(root, 'b-folder'), { recursive: true });
		fs.writeFileSync(path.join(root, 'a.txt'), 'a', 'utf8');
		fs.writeFileSync(path.join(root, 'b-folder', 'inner.txt'), 'inner', 'utf8');
		fs.writeFileSync(path.join(root, 'c.txt'), 'c', 'utf8');

		const text = await copyAndRead(vscode.Uri.file(root));

		const treeBlock = text.slice(0, text.indexOf('###'));
		const treeOrder = (treeBlock.match(/[a-z-]+\.txt|b-folder/g) ?? []);
		const bodyOrder = (text.match(/^### `(.+)`$/gm) ?? []).map(h => h.replace(/^### `|`$/g, ''));

		// 트리는 디렉터리를 먼저 낸다 → b-folder/inner.txt, a.txt, c.txt
		assert.deepStrictEqual(
			bodyOrder,
			['b-folder/inner.txt', 'a.txt', 'c.txt'],
			`tree said: ${treeOrder.join(', ')} · body said: ${bodyOrder.join(', ')}`
		);
	});

	test('skips a binary file', async () => {
		const file = path.join(tempDir, 'blob.bin');
		fs.writeFileSync(file, Buffer.from([0, 1, 2, 0, 0, 3, 0, 0, 0, 4]));

		const text = await copyExpectingNothing(vscode.Uri.file(file));

		assert.strictEqual(text, '');
	});
});
