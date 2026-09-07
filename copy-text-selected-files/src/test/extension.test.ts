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

async function copyAndRead(...uris: vscode.Uri[]): Promise<string> {
	await vscode.env.clipboard.writeText('');
	if (uris.length === 1) {
		await vscode.commands.executeCommand(COMMAND, uris[0]);
	} else {
		await vscode.commands.executeCommand(COMMAND, uris[0], uris);
	}
	return vscode.env.clipboard.readText();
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

	test('skips a binary file', async () => {
		const file = path.join(tempDir, 'blob.bin');
		fs.writeFileSync(file, Buffer.from([0, 1, 2, 0, 0, 3, 0, 0, 0, 4]));

		const text = await copyAndRead(vscode.Uri.file(file));

		assert.strictEqual(text, '');
	});
});
