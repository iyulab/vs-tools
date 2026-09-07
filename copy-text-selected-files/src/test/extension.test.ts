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

	test('extracts an hwpx in the extension host', async () => {
		const text = await copyAndRead(vscode.Uri.file(path.join(FIXTURE_DIR, 'sample.hwpx')));

		assert.ok(text.includes('### `sample.hwpx`'), text.slice(0, 200));
		assert.ok(text.includes('한글과컴퓨터'), text.slice(0, 300));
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
