# ISSUE(unpdf/undoc): npm 산출물이 `bundler` target 뿐 → Node 소비자 취약

- 대상 패키지: **unpdf** (`@iyulab/unpdf` 0.7.1) — **undoc** (`@iyulab/undoc` 0.5.3) 동일 증상
- 발견자 리포: vs-tools (`copy-text-selected-files` 확장 통합 검토 중)
- 발견일: 2026-07-07
- 심각도: **하** (최신 Node/번들러에서는 동작, 무번들러 LTS Node 에서만 취약)
- 상태: draft (GitHub 미등록) — **업스트림 입장 반영됨 (2026-07-08)**

## 업스트림 입장 (2026-07-08, unhwp 게시 대응 중 확인)

- **`bundler` target 은 의도적 정책**으로 확정. unpdf/undoc/unhwp 세 패키지가 동일 소비 모델로 통일됨. VS Code 확장은 esbuild/webpack 번들러를 쓰므로 그대로 `import` 하면 됨 → **이 확장 통합 관점에선 문제 없음(consumer 번들러로 완결)**.
- **무번들러 순수 Node `require()` 케이스**: bundler target 은 맞지 않으므로, 수요 발생 시 **dual exports(`nodejs` 조건부) 확장 검토 가능**하다는 답변. → 현재 단일 consumer 수요이므로 demand-driven 원칙상 보류. 필요 시 별도 요청.
- **잔여**: 아래 README `init` 예시 불일치는 정정 대상으로 남음(경미).

→ 통합 블로커 아님. dual-exports 는 무번들러 Node 수요가 모일 때 재론.

## 요약
`@iyulab/unpdf`, `@iyulab/undoc` 의 npm 산출물은 wasm-bindgen **`bundler` target** 이다 (`"type":"module"`, `import * as wasm from "./*_bg.wasm"`, `init()` 없이 자동 시작). 이 형태는 **번들러(webpack 등) 또는 매우 최신 Node 의 실험적 WASM-ESM 기능**을 전제한다. 번들러 없이 LTS Node 로 임베드하는 소비자(VS Code 확장 호스트 = Node 20)는 그대로 `require`/`import` 시 깨질 수 있다.

## 근거 (실측, Node v24.13.0)
```
require('@iyulab/unpdf')   → OK (parse: function)
import('@iyulab/unpdf')    → OK (모든 export)
```
그러나 **세 경우 모두** 다음 경고 동반:
```
ExperimentalWarning: Importing WebAssembly module instances is an experimental feature and might change at any time
```
즉 성공의 근거가 **Node 24 의 기본-활성 실험 기능**(WASM-ESM import, `require(esm)`)이다. **Node 20(VS Code 1.96 확장 호스트, Electron 32)** 에서는 이 기능들이 기본 비활성 → 동일 코드가 배포판에서 실패할 위험.

## README 불일치 (경미)
`unpdf/README.md` 의 Node.js 예시:
```js
const { parse } = require('@iyulab/unpdf');   // ← Node 22.12+/24 에서만 무플래그 동작
```
`undoc/README.md` 의 예시:
```js
import init, { parse } from '@iyulab/undoc';
await init();                                 // ← 실제 pkg 에 default `init` export 없음(bundler 자동 init)
```
→ 예시가 실제 배포 산출물(bundler target)과 어긋나거나, 특정 최신 Node 에서만 성립. "번들러 필요 / 최소 Node 버전" 명시 권장.

## 처방 (demand-driven, 낮은 우선순위)
현재 단일 consumer(이 확장)의 수요이므로 upstream 선제 확장은 신중히. 다만 아래는 Node 생태계 전반에 유효한 generic 개선:
1. **README 에 조건 명시**: bundler target 임을 밝히고, Node 직접 소비 시 최소 Node 버전(22.12+) 또는 번들러 필요를 안내. `init` 예시를 실제 export 와 일치시키기.
2. (선택) **`nodejs` target 산출물 병행 제공** — `package.json` `exports` 조건부(`"node"` vs `"browser"/"default"`)로 dual publish. 참고로 **unhwp 로컬 pkg 는 이미 `nodejs` target** 이라 Node 소비가 자연스럽다 → 라이브러리 3종 간 target 정책 통일 검토 가치.

## consumer-side 우회 (확장 측에서 해결 — 이게 정석)
- 확장에 **webpack 도입 + `experiments.asyncWebAssembly: true`** → 빌드 시점에 `.wasm` 해석, 런타임 Node 버전/실험 플래그 의존 제거. 라이브러리 변경 없이 소비자 측에서 완결.
- 따라서 이 이슈는 **블로킹 아님** — upstream 개선은 "있으면 좋은 것", 통합 자체는 consumer 번들러로 진행 가능.

---

## Resolution — 매체 이관 (2026-09-07, cycle-13)

이 파일은 **정본이 아니다.** 타깃이 제3자 리포(`@iyulab/unpdf` · `@iyulab/undoc`)라 중앙지침
§5 상 docket item 이 정본 매체이며, 이 파일은 매체 전환(2026-08) 이전에 작성된 것이다.

이관하면서 **잔여 항목이 현재 버전에서도 재현되는지 재확인**했고(0.7.1/0.5.3 이 아니라
0.17.0/0.9.0 기준), 재현됐다. 그 과정에서 함께 발견된 것도 각각 아이템으로 냈다:

| docket item | topic | 내용 |
|---|---|---|
| `#203` (`6aa1e82a-ba71-4fdf-a70f-6c3fcf18c5e5`) | `iyulab/unpdf` | README 첫 예제가 0.17.0 에서 동작 불가 — `init`·default export 부재 실측 |
| `#204` (`1a63308d-54a9-464a-ae30-ef590b1b5da6`) | `iyulab/undoc` | npm 게시본에 README 자체가 없음(형제 패키지 둘은 있음) |

이관 대상이 아닌 부분(=이미 종결된 것): `bundler` target 정책 자체는 2026-07-08 에 업스트림이
**의도된 정책**으로 확정했고, 이 확장은 webpack 번들로 완결돼 블로커가 아니다. 무번들러 Node
dual-exports 는 수요가 모일 때 재론하기로 한 그대로다 — 새 아이템을 내지 않았다.

⇒ 이 파일은 기록물로만 남는다. 이후 진행은 위 docket item 에서 이어진다.
