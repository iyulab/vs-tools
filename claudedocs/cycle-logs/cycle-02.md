# Cycle 02: CI 검증 워크플로 신설
Date: 2026-09-07
Root: `claudedocs/`
Budget: 10
Start: 1
Status: complete

## Re-plan
트리거 ⚪ NONE — cycle-01 의 Next-Cycle Scope 를 그대로 이어받았다.
Blocked 원장 재확인: `Marketplace 게시(v1.5.0)`·`Open VSX 네임스페이스` 둘 다 여전히 막혀 있다
(전자는 사람 게이트, 후자는 Eclipse 응답 대기) → 이번 사이클 스코프에서 제외, 원장에 유지.
Decisions Ledger 의 provisional 5건에 대한 사람의 정정 지시 없음 → 그대로 유지.

## Scope & Implementation
**문제**: 직전 두 세션이 만든 검증(lint / 프로덕션 번들 / verify-extract / 확장 호스트
버전 매트릭스)이 **개발자 머신에만 존재**한다. 기여자의 PR 은 아무 게이트도 통과하지 않는다.

**설계(STEP 1, 수행함 — 이 리포에 `.github/` 가 아예 없어 따를 패턴이 없다)**:
- 공식 문서의 표준 패턴을 확인
  (https://code.visualstudio.com/api/working-with-extensions/continuous-integration):
  OS 매트릭스 + Linux 러너에서만 `xvfb-run -a npm test`.
- **문서 예시와 갈린 지점 — Node 버전**: 예시는 `18.x`지만 채택하지 않았다. `verify-extract`는
  시스템 Node 에서 WASM 모듈을 `import` 하는데, 이는 Node 24 에서 동작을 실측했을 뿐이고
  하위 버전에서는 플래그가 필요할 수 있다. **측정하지 않은 것을 CI 전제로 삼지 않는다** → `24`.
- 액션 버전은 기억이 아니라 릴리스 API 로 확인: `checkout@v7.0.1` · `setup-node@v7.0.0`
  (문서 예시의 `@v4` 는 낡았다). 릴리스 노트에서 우리가 쓰는 입력(`node-version`/`cache`/
  `cache-dependency-path`)에 대한 breaking change 없음을 확인.

**구현** — `.github/workflows/verify.yml`:
- 트리거: `push`(main) / `pull_request` / 수동. `paths` 로 `copy-text-selected-files/**` 와
  워크플로 자신에 한정 — 문서만 고친 커밋이 러너를 돌리지 않게.
- `permissions: contents: read`(최소 권한), `concurrency` + `cancel-in-progress`,
  `timeout-minutes: 20`(헤드리스에서 멈춘 Electron 이 기본 6시간을 붙잡는 것을 막는다).
- `defaults.run.working-directory: copy-text-selected-files` — 확장이 서브디렉터리에 있다.
- 스텝: `npm ci` → `lint` → `vscode:prepublish`(프로덕션 번들) → `verify-extract` →
  `npm test`(내부적으로 1.74 + stable 두 번). Linux 만 `xvfb-run -a`.
- **중앙지침 §12 준수**: artifact 업로드 없음(CI 는 검증만), 캐시는 `setup-node` 의
  lock 파일 해시 기반. 릴리스 워크플로는 만들지 않았다 — 첫 수동 게시 성공 뒤로 유보.

## Verification & Defect Resolution
CI 실행 자체는 push 가 필요하고 push 는 사람 게이트(§10)라 **여기서 증명할 수 없다.**
대신 CI 가 실제로 실패하는 지점들을 로컬에서 전부 재현했다:

```
YAML 파싱          → OK (jobs.verify, os 매트릭스 3종, 스텝 8개)
액션 최신 버전     → checkout v7.0.1 · setup-node v7.0.0 (API 로 확인, breaking 없음)
npm ci             → 성공 (lock 파일 동기 — CI 최대 실패 원인)
npm run lint       → 오류 0
npm run vscode:prepublish → webpack 5.110.3 성공
npm run verify-extract    → 6/6 passed
npm test           → floor 1.74.0(node 16.14.2) 8 passing · stable 1.136.1(node 24.18.1) 8 passing
```
위는 전부 **clean `npm ci` 이후** 실행이라 CI 의 환경 순서를 그대로 따른다.

**정직한 한계 표기**: 워크플로의 첫 실제 실행은 push 시점이다. 남은 미검증 위험 2가지 —
(1) VS Code 1.74(Electron 19)가 ubuntu-latest 의 최신 이미지에서 뜨는지,
(2) macos-latest(arm64)에서 1.74 darwin-arm64 빌드가 받아지는지.
둘 다 `fail-fast: false` 라 한 OS 가 실패해도 나머지 결과를 볼 수 있게 해 두었다.

**부수 실측(결함 아님, 다음 스코프의 근거)**: 이 머신에는 **VSIX 를 빌드할 수단이 없다** —
`vswhere` 가 찾는 것은 SSMS 21 뿐이고 `dotnet` 10 은 있으나 레거시 csproj
(`ProjectTypeGuids` + `TargetFrameworkVersion v4.7.2/v4.8`)는 전체 MSBuild 를 요구한다.
직전 감사에서 "MSBuild 미확인"으로 적었던 것이 이제 **측정된 사실**이 됐다.

## Reflection
- **Scope fit**: 충족하되 한계가 명확하다 — 산출물은 완성됐고 실행은 사람의 push 에 달렸다.
- **외부 시선**: 기여자가 PR 을 열면 이제 무엇이 검사되는지 워크플로 이름으로 보인다.
  다만 README 에 배지가 없어 리포 방문자는 검증 존재를 모른다 → 첫 실행 성공 후 배지 추가.
- **Latent defect (고침)**: `timeout-minutes` 부재 — 헤드리스에서 멈춘 Electron 이 러너를
  6시간 붙잡을 수 있었다. 20분으로 제한.
- **Philosophy drift**: 없음. 새 의존성 0.
- **Roadmap impact**: 이번 사이클이 **막혀 있던 것을 하나 풀었다** — Phase 4(레거시 정리)와
  HD-04(서명 제거)의 선행조건이 "빌드 검증 수단 확보"인데, 로컬에 없다는 것이 확정됐고
  CI(windows 러너)가 그 수단이 될 수 있다. 이것이 다음 사이클의 후보가 된다.

## Carry-Forward
- Actionable: 없음
- Decisions Ledger (L1 self-decisions):
  - cycle-01 의 `D-01-01` ~ `D-01-05` 전부 **provisional 유지**(사람 정정 없음)
  - `D-02-01` **CI Node 를 24 로 고정**(공식 문서 예시의 18.x 를 따르지 않음) · 대안: 18/20/22
    · 근거: `verify-extract` 의 WASM ESM import 는 24 에서만 실측됨 · 트레이드오프: 낮은 Node 에서의
    호환을 CI 가 검증하지 못함 ↔ 측정하지 않은 전제를 CI 에 심지 않음 · 되돌리기: `node-version`
    변경 후 verify-extract 재확인 · status: provisional
  - `D-02-02` **OS 3종 매트릭스 + `fail-fast: false`** · 대안: ubuntu 단독(가장 저렴)
    · 근거: 이번 감사가 넣은 수정 중 **경로 구분자 정규화와 대소문자 구분 중복 제거는
    OS 의존적**이라 단일 OS 로는 검증되지 않는다. 공개 리포는 분(minutes) 무료(§12)
    · 되돌리기: 매트릭스 축소 · status: provisional
  - `D-02-03` **`paths` 필터로 문서 커밋 제외** · 트레이드오프: 필수 체크로 승격 시 함정이 될 수
    있음(현재 필수 체크 없음) · 되돌리기: 필터 제거 · status: provisional
- Blocked-on-Human (ledger):
  - `BLOCKED-ITEM: Marketplace 게시(v1.5.0)` — (cycle-01 에서 이월, 변동 없음) 블로커: `VSCE_PAT`
    + §10 사람 게이트. 시도: 패키징·검증 완료, 명령 한 줄만 남음. 해소: 사람이 publish 실행.
  - `BLOCKED-ITEM: Open VSX 네임스페이스 `iyulab`` — (이월, 변동 없음) 블로커: Eclipse 관리자 응답.
  - `BLOCKED-ITEM: CI 첫 실행 확인` — 블로커: push 가 사람 게이트(§10). 시도: CI 가 부르는
    모든 명령을 clean `npm ci` 이후 로컬에서 재현(위 증거), YAML·액션 버전 검증.
    해소: 사람이 push 하면 첫 실행 결과로 ubuntu/macos 의 1.74 기동 여부가 판명된다.
- Structural Improvement Proposals:
  - (cycle-01 이월) 제외 규칙 하드코딩 — 방향 결정 필요
  - README 검증 배지 — CI 첫 실행이 성공한 뒤에 추가해야 의미가 있다(깨진 배지를 먼저 심지 않는다)
- Pending Human Decisions:
  - (cycle-01 이월) 제외 규칙의 방향 (하드코딩 확장 / 설정 노출 / `files.exclude`·`.gitignore` 존중)
- Emergent Next Capability: `FRONTIER-OPEN: 레거시 VSIX 2종의 MSBuild 빌드 잡 추가 — 로컬에 빌드 수단이 없음이 실측됐고 CI windows 러너가 그 수단이 된다. Phase 4·HD-04 의 선행조건을 푼다 [autonomous]` ·
  `FRONTIER-OPEN: 전체 출력 크기 상한 — 파일당 3MB 는 있으나 총량 상한이 없어 거대 폴더가 문자열 하나로 확장 호스트를 밀어낸다 [autonomous]` ·
  `FRONTIER-OPEN: README 검증 배지 [autonomous, 단 CI 첫 실행 성공이 선행]`
- Roadmap Revisions: Phase 3 의 "검증 워크플로" 항목을 완료 표시(첫 실행은 push 대기).
  Phase 4 의 "빌드 재현 확인"에 로컬 수단 부재 실측을 근거로 CI 경로를 명시.
- Next-Cycle Scope: **전체 출력 크기 상한**. 이유: 다음 후보 중 유일하게 **로컬에서 완전히
  검증 가능**하다(MSBuild 잡은 이 머신에서 실행 자체가 불가능해 또 하나의 미검증 산출물이 되고,
  배지는 CI 첫 실행이 선행되어야 한다). 파일당 한도만 있고 총량 한도가 없어 거대 폴더 선택 시
  단일 문자열이 확장 호스트 메모리를 밀어내는 것을 막는다. 테스트로 증명한다.
