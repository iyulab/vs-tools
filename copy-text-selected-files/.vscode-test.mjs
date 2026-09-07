import { defineConfig } from '@vscode/test-cli';

// ⚠ `npx vscode-test` 를 직접 부르면 package.json 의 pretest 가 돌지 않는다 —
// 확장 호스트는 dist/(webpack 번들)를 로드하므로 낡은 번들로 테스트하게 된다.
// 소스를 고친 뒤에는 `npm test`(pretest 포함)를 쓰거나, 최소한 `npm run compile` 을 먼저 돌린다.

// 선언한 호환 범위(engines.vscode: ^1.74.0)의 양 끝을 모두 돌린다.
// 하한만 돌리면 최신에서 깨진 것을 못 잡고, 최신만 돌리면 선언한 하한이 검증되지 않는다.
const files = 'out/test/**/*.test.js';

// mocha 기본 타임아웃은 2초다. 이 스위트는 실제 파일 I/O 와 WASM 추출을 돌리므로
// 부하가 걸린 러너에서 2초는 반드시 flaky 해진다 — 실제로 1841ms 로 아슬아슬하게 통과한 적이 있다.
const mocha = { timeout: 60_000 };

// 워크스페이스 폴더를 연 상태로 띄운다. 열지 않으면 `vscode.workspace.getWorkspaceFolder`
// 가 항상 undefined 라, 경로를 워크스페이스 루트 기준으로 푸는 분기와 그 위에서 도는
// 제외 판정이 한 번도 실행되지 않는다 — 스위트가 통과해도 실사용의 기본 형태는 미검증이다.
const workspaceFolder = './test-workspace';

export default defineConfig([
	{ label: 'floor', files, mocha, workspaceFolder, version: '1.74.0' },
	{ label: 'stable', files, mocha, workspaceFolder, version: 'stable' },
]);
