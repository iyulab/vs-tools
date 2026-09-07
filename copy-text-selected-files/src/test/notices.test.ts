import * as assert from 'assert';
import {
	buildNoticeMessages,
	createNotices,
	describeFailure,
	summarize,
} from '../notices';

// 알림 문구는 사용자가 "왜 이 파일이 빠졌는지"를 아는 유일한 통로다.
// 지금까지 showWarningMessage 안에 묻혀 있어 아무도 검사하지 못했다.
suite('run notices', () => {
	test('a failure reason is reduced to one short line', () => {
		assert.strictEqual(describeFailure(new Error('boom')), 'boom');
		assert.strictEqual(describeFailure(new Error('first line' + String.fromCharCode(10) + 'stack...')), 'first line');
		assert.strictEqual(describeFailure('plain string'), 'plain string');
		assert.strictEqual(describeFailure(new Error('   ')), 'unknown error');

		const long = describeFailure(new Error('x'.repeat(300)));
		assert.ok(long.length <= 120, 'long messages are truncated, got ' + long.length);
		assert.ok(long.endsWith('...'));
	});

	test('long lists are summarised rather than dumped', () => {
		assert.strictEqual(summarize(['a', 'b']), 'a, b');
		assert.strictEqual(summarize(['a', 'b', 'c']), 'a, b, c');
		assert.strictEqual(summarize(['a', 'b', 'c', 'd', 'e']), 'a, b, c and 2 more');
	});

	test('nothing to report produces no messages', () => {
		assert.deepStrictEqual(buildNoticeMessages(createNotices(), 20 * 1024 * 1024), []);
	});

	test('each kind of omission is reported in its own message', () => {
		const notices = createNotices();
		notices.skippedLarge.push('huge.txt');
		notices.unreadable.push('locked.txt (EACCES)');
		notices.failedDocuments.push('broken.pdf (encrypted)');
		notices.incompleteDocuments.push('partial.pdf (some pages could not be read)');
		notices.unsupportedDocuments.push('old.doc');
		notices.omittedForTotalSize = 4;

		const messages = buildNoticeMessages(notices, 20 * 1024 * 1024);

		assert.strictEqual(messages.length, 6, messages.join(' | '));
		assert.ok(messages.some(m => m.includes('size limit') && m.includes('huge.txt')));
		assert.ok(messages.some(m => m.includes('Could not read') && m.includes('locked.txt (EACCES)')));
		// 실패한 문서는 경로만이 아니라 사유까지 실려야 한다.
		assert.ok(messages.some(m => m.includes('Failed to extract') && m.includes('(encrypted)')));
		assert.ok(messages.some(m => m.includes('Extracted incompletely')));
		assert.ok(messages.some(m => m.includes('old.doc') && m.includes('Save them as')));
		assert.ok(messages.some(m => m.includes('20 MB limit') && m.includes('4 more file(s)')));
	});

	test('the size limit is reported in the unit the user sees', () => {
		const notices = createNotices();
		notices.omittedForTotalSize = 1;
		const [message] = buildNoticeMessages(notices, 5 * 1024 * 1024);
		assert.ok(message.includes('5 MB limit'), message);
	});
});
