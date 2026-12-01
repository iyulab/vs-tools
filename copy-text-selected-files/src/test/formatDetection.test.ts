import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { getFileFormat } from '../languageExtensions';
import { BinaryDetector } from '../binaryDetector';
import {
	isDocumentFile,
	isUnsupportedDocumentFile,
	supportedDocumentExtensions,
} from '../documentExtractors';

// 형식 판별은 순수 로직(vscode 비의존)이라 확장 호스트를 거치지 않고 직접 검사한다.
// 통합 테스트는 이 분기들 중 두어 개만 지나가므로, 여기서 각 분기를 하나씩 고정한다.
suite('format detection', () => {
	let tempDir: string;

	suiteSetup(() => {
		tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'copy-text-detect-'));
	});

	suiteTeardown(() => {
		fs.rmSync(tempDir, { recursive: true, force: true });
	});

	test('known extensions map to their language', () => {
		assert.strictEqual(getFileFormat('/x/foo.ts'), 'typescript');
		assert.strictEqual(getFileFormat('/x/foo.PY'), 'python', 'extension match is case-insensitive');
		assert.strictEqual(getFileFormat('/x/foo.ps1'), 'powershell');
		assert.strictEqual(getFileFormat('/x/foo.toml'), 'toml');
		assert.strictEqual(getFileFormat('/x/Project.csproj'), 'xml');
	});

	// 회귀 고정: path.extname('Dockerfile') 은 빈 문자열이라 확장자 경로로는 절대 매치되지 않는다.
	test('extension-less files are matched by name', () => {
		assert.strictEqual(getFileFormat('/x/Dockerfile'), 'dockerfile');
		assert.strictEqual(getFileFormat('/x/dockerfile'), 'dockerfile');
		assert.strictEqual(getFileFormat('/x/Makefile'), 'makefile');
	});

	// 회귀 고정: dotfile 도 extname 이 비어 있다 — 확장자 목록에 넣으면 절대 매치되지 않는다.
	test('dotfiles are matched by name', () => {
		assert.strictEqual(getFileFormat('/x/.editorconfig'), 'ini');
	});

	// 이 이름들은 더 이상 별도 목록으로 걸러지지 않는다 — 편집기 기본값(`files.exclude`)이
	// 폴더 순회에서 잡고, 직접 고른 경우에도 텍스트로 판정되지 않아 그대로 빠진다.
	test('OS metadata files are not recognised as text', () => {
		const dsStore = path.join(tempDir, '.DS_Store');
		fs.writeFileSync(dsStore, Buffer.from([0x00, 0x00, 0x00, 0x01, 0x42, 0x75, 0x64, 0x31]));
		assert.strictEqual(getFileFormat(dsStore), null);
	});

	// 회귀 고정: 종전 제외 목록은 앵커 없는 정규식(`/Thumbs\.db/`, `/\.DS_Store/`)을 **경로
	// 전체**에 대고 검사했다. 그래서 이름의 일부로만 포함해도, 심지어 상위 디렉터리 이름에만
	// 들어 있어도 무관한 소스 파일이 이유 없이 사라졌다.
	test('a path merely containing a metadata name is not rejected', () => {
		assert.strictEqual(getFileFormat('/x/Thumbs.db_backup/real.ts'), 'typescript');
		assert.strictEqual(getFileFormat('/x/.DS_Store_notes/app.py'), 'python');
		assert.strictEqual(getFileFormat('/x/my.DS_Store.md'), 'markdown');
	});

	// 확장자도 파일명도 모르는 경우의 마지막 판단 근거가 MIME 타입이다. 커버리지 실측 결과
	// 이 분기와 `isTextMimeType` 이 한 번도 실행된 적이 없었다 — 기존 테스트가 쓰던
	// `.unknownext` 는 MIME 조회 자체가 실패해 바로 바이너리 검사로 내려갔기 때문이다.
	test('a text MIME type classifies a file the extension table does not know', () => {
		const csv = path.join(tempDir, 'rows.csv');
		fs.writeFileSync(csv, 'a,b', 'utf8');
		// text/csv → `text/` 접두 분기
		assert.strictEqual(getFileFormat(csv), 'csv');

		// 언어 테이블이 선언한 mimeTypes 로 매치되는 경로. `application/xhtml+xml` 은
		// 하드코딩된 텍스트-기반 application 목록에는 없고 html 항목의 mimeTypes 에만 있어서,
		// 목록 검사가 아니라 테이블 자신을 훑는 분기로만 텍스트로 판정된다.
		// (첫 시도로 쓴 `schema.graphql` 은 MIME 조회 자체가 false 라 이 분기를 지나지
		//  않았다 — 단언은 통과했지만 아무것도 검사하지 않았다. 커버리지가 잡았다.)
		const xhtml = path.join(tempDir, 'page.xht');
		fs.writeFileSync(xhtml, '<html/>', 'utf8');
		assert.strictEqual(getFileFormat(xhtml), 'xht');

		const sourceMap = path.join(tempDir, 'bundle.js.map');
		fs.writeFileSync(sourceMap, '{"version":3}', 'utf8');
		// application/json → `isTextMimeType` 분기(텍스트 기반 application 타입 목록)
		assert.strictEqual(getFileFormat(sourceMap), 'map');
	});

	test('unknown but text-ish extensions fall back to the extension itself', () => {
		const file = path.join(tempDir, 'notes.unknownext');
		fs.writeFileSync(file, 'plain text, nothing binary here', 'utf8');
		assert.strictEqual(getFileFormat(file), 'unknownext');
	});

	test('binary content is rejected', () => {
		const file = path.join(tempDir, 'blob.unknownext');
		fs.writeFileSync(file, Buffer.from([0, 1, 2, 0, 0, 3, 0, 0, 0, 4, 0, 0]));
		assert.strictEqual(getFileFormat(file), null);
	});
});

suite('binary detection', () => {
	let tempDir: string;

	suiteSetup(() => {
		tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'copy-text-binary-'));
	});

	suiteTeardown(() => {
		fs.rmSync(tempDir, { recursive: true, force: true });
	});

	test('plain text is not binary', () => {
		const file = path.join(tempDir, 'a.txt');
		fs.writeFileSync(file, 'hello' + String.fromCharCode(10) + 'world', 'utf8');
		assert.strictEqual(BinaryDetector.isFileBinary(file), false);
	});

	// 회귀 고정: 상위 비트만으로 바이너리를 단정하던 규칙(byte & 0xF8) === 0xF8 은
	// CP949/EUC-KR 한국어 텍스트의 선 바이트 범위와 겹쳐 정상 텍스트를 걸러냈다.
	test('legacy-encoded Korean text is not binary', () => {
		const file = path.join(tempDir, 'cp949.txt');
		// CP949 로 인코딩된 한국어 바이트열 — 0xF8~0xFE 대역을 포함한다.
		const bytes = Buffer.from([
			0xC7, 0xD1, 0xB1, 0xDB, 0x20, // 한글
			0xF9, 0xA1, 0xFA, 0xA1, 0xFE, 0xA1, 0x20, // 상위 대역 문자들
			0x74, 0x65, 0x78, 0x74, 0x0A, // ASCII "text" + LF
		]);
		fs.writeFileSync(file, bytes);
		assert.strictEqual(BinaryDetector.isFileBinary(file), false);
	});

	// 회귀 고정: 캐시 키가 경로뿐이면 파일이 바뀌어도 낡은 판정이 그대로 돌아온다.
	test('the cache does not outlive the file it describes', () => {
		const file = path.join(tempDir, 'mutating.dat');
		fs.writeFileSync(file, 'text for now', 'utf8');
		assert.strictEqual(BinaryDetector.isFileBinary(file), false);

		const nulls = Buffer.alloc(64); // 전부 0x00
		fs.writeFileSync(file, nulls);
		assert.strictEqual(BinaryDetector.isFileBinary(file), true, 'stale cache entry returned');
	});
});

suite('document classification', () => {
	test('supported document formats are recognised', () => {
		for (const ext of supportedDocumentExtensions()) {
			assert.strictEqual(isDocumentFile('/x/file' + ext), true, ext);
		}
		assert.strictEqual(isDocumentFile('/x/file.DOCX'), true, 'matching is case-insensitive');
	});

	// 이 형식들은 추출기가 지원하지 않는다. 목록에 없으면 바이너리로 분류돼 아무 설명 없이
	// 사라지므로, 사용자에게 이유를 알려주려면 지원 여부와 별개로 "문서임"을 알아야 한다.
	test('unsupported document formats are recognised as documents we cannot read', () => {
		for (const ext of ['.odt', '.ods', '.odp']) {
			assert.strictEqual(isUnsupportedDocumentFile('/x/file' + ext), true, ext);
		}
		assert.strictEqual(isUnsupportedDocumentFile('/x/file.ODT'), true, 'matching is case-insensitive');
	});

	// 97-2003 형식은 undoc 0.16 부터 추출된다 — 예전엔 "읽을 수 없음" 목록에 있었다.
	test('legacy binary Office formats are extracted, not reported as unsupported', () => {
		for (const ext of ['.doc', '.xls', '.ppt']) {
			assert.strictEqual(isDocumentFile('/x/file' + ext), true, ext);
			assert.strictEqual(isUnsupportedDocumentFile('/x/file' + ext), false, ext);
		}
	});

	test('the supported and unsupported sets never overlap', () => {
		for (const ext of supportedDocumentExtensions()) {
			assert.strictEqual(isUnsupportedDocumentFile('/x/file' + ext), false, ext);
		}
	});

	test('ordinary files are neither', () => {
		assert.strictEqual(isDocumentFile('/x/file.txt'), false);
		assert.strictEqual(isUnsupportedDocumentFile('/x/file.txt'), false);
	});
});
