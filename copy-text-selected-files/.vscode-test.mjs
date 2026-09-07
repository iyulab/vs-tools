import { defineConfig } from '@vscode/test-cli';

export default defineConfig({
	files: 'out/test/**/*.test.js',
	// package.json 의 engines.vscode 하한과 같은 값. 최신 stable 로만 돌리면 선언한 하한에서
	// 실제로 동작하는지는 아무도 확인하지 않게 된다.
	version: '1.96.0',
});
