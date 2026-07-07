# ISSUE(unhwp): `@iyulab/unhwp` npm 패키지 미배포 (registry 404)

- 대상 패키지: **unhwp** (`@iyulab/unhwp`)
- 발견자 리포: vs-tools (`copy-text-selected-files` 확장에 문서 추출 통합 검토 중)
- 발견일: 2026-07-07
- 심각도: **중** (HWP 통합을 완전 블로킹, 그러나 우회 불가)
- 상태: **CLOSED (2026-07-08, 업스트림 반영 완료)**

## 회신 / 해결 (2026-07-08)

업스트림에서 수정·게시 완료. **`@iyulab/unhwp@0.5.3` 정식 게시됨** (실측: `npm view @iyulab/unhwp version` → `0.5.3`, Node import 시 `HwpDocument`/`ParseOptions`/`parse`/`parseWithOptions` 정상 export).

- **근본 원인**: publish-npm job 은 매 릴리즈 실행·성공하고 있었으나, wasm-pack 이 패키지명을 크레이트명 `unhwp-wasm`(unscoped)으로 생성 → scoped `@iyulab/unhwp` 로는 한 번도 게시되지 않았다. (본 초안의 "job 이 성공한 적 없다" 가설은 부정확했고, 실제는 **"잘못된 이름으로 성공하고 있었다"**.)
- **target 확정**: `bundler` (unpdf/undoc 와 동일 정책). 세 패키지가 완전히 동일한 소비 모델 → VS Code 확장은 esbuild/webpack 번들러로 그대로 `import`. 순수 Node `require()` (무번들러) 케이스는 dual exports 확장 검토 여지 있음(요청 시).
- **알려진 제약**: `ParseOptions().textOnly()` 등 일부 옵션은 파서 내부 미반영(로드맵 대상). `parse`/`toMarkdown`/`toText`/`toJson` 핵심 경로는 정상.
- **정리 예정**: 구 unscoped `unhwp-wasm` 는 deprecate 예정 → 신규 코드는 scoped `@iyulab/unhwp` 사용.

→ HWP 통합 블로커 해소. vs-tools `copy-text-selected-files` 의 HWP 지원이 PDF/Office 와 동일 경로로 착수 가능.

---
## (이하 원본 초안)

## 요약
`@iyulab/unpdf`, `@iyulab/undoc` 는 npm 에 정상 배포되어 있으나 **`@iyulab/unhwp` 는 npm registry 에서 404** 이다. JS/Node 소비자(예: VS Code 확장)가 HWP 추출을 사용할 수 없다.

## 재현
```
$ npm view @iyulab/unhwp version
npm error code E404
npm error 404 Not Found - GET https://registry.npmjs.org/@iyulab%2funhwp - Not found
```
대조:
```
$ npm view @iyulab/unpdf version   → 0.7.1
$ npm view @iyulab/undoc version   → 0.5.3
```

## 정황 (단순 미지원이 아니라 "산출물이 안 나온 상태")
- `unhwp/.github/workflows/release.yml` 에 **`publish-npm` job (`Publish npm (@iyulab/unhwp)`, line 180~)** 이 이미 존재한다. 즉 배포 의도/설정은 되어 있으나 registry 에 결과가 없다 → job 이 실행 안 됐거나 실패 중일 가능성.
- 로컬 `unhwp-wasm/pkg` 는 존재하며(version 0.3.2) target 은 **`nodejs`** (순수 CJS, `require('fs').readFileSync(__dirname/unhwp_wasm_bg.wasm)`, 동기 init). 이 target 은 Node 소비에 오히려 이상적이다.
- 단, `pages.yml` 은 playground 용으로 `wasm-pack build unhwp-wasm --target web` 을 쓴다. **배포 파이프라인이 어느 target 으로 npm 산출물을 만드는지 확정 필요** — web target 을 npm 에 올리면 Node 소비자는 `init()` 명시 호출/fetch 방식이 되어 nodejs target 과 사용법이 달라진다.

## 처방 (권장)
1. `publish-npm` job 이 최신 release 에서 성공 실행되도록 복구 (실패 로그 확인 → 토큰/version gating/트리거 조건 점검).
2. **Node 소비자 대칭성**: unpdf/undoc 는 `bundler` target 으로 npm 배포 중. unhwp 도 어떤 target 으로 낼지 결정하되, Node 친화적 `nodejs` target(또는 dual)을 권장. (별건 이슈: unpdf/undoc 의 bundler-only 소비성 → `ISSUE-unpdf-*` 참조.)
3. 배포 후 README 배지에 npm 추가 (현재 crates/pypi/nuget 만 있고 npm 배지 없음 — 미배포 사실과 일치).

## consumer-side 우회
- 현재 우회 불가. HWP 통합은 npm 배포 전까지 착수 보류.
- 임시로 로컬 `unhwp-wasm/pkg`(nodejs target)를 vendoring 할 수는 있으나 기술부채 → 권장 안 함.

## 영향
- vs-tools `copy-text-selected-files` 의 HWP 지원 2차 과제가 이 배포에 의존.
