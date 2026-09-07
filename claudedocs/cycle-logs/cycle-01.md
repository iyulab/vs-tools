# Cycle 01: engines.vscode 실제 하한 측정과 하향
Date: 2026-09-07
Root: `claudedocs/`
Budget: 10
Start: 1
Status: complete

## Re-plan
트리거 ⚪ NONE — HANDOFF "Next" 1번(Phase 3, autonomous-eligible)을 그대로 이어받았다.

한 가지 확인하고 넘어감: release-cadence §2("동일 소비자 표면을 건드리는 작업이 남았으면
릴리스를 그 뒤로")를 문자 그대로 적용하면 v1.5.0 게시를 이 Phase 뒤로 미뤄야 한다. 그러나
직전 세션에서 **사람이 HD-01을 "1.5.0 지금 게시, engines 하향은 별도 1.6.0"으로 명시 결정**했다.
사람 결정이 우선하므로 재론하지 않고, 대신 1.5.0.vsix 가 덮어써지지 않도록 소스 버전을
1.6.0 으로 올린다(아래 D-01-01).

## Scope & Implementation
**질문**: `engines.vscode`의 하한을 무엇이 정하는가 — API인가, WASM 의존성의 Node 요구인가,
아니면 매니페스트 자체인가.

**설계(STEP 1, 수행함 — 패턴 추종 변경이 아님)**:
- 사용 중인 vscode API를 열거해 도입 버전을 확인: `registerCommand`(1.0) · `withProgress`/
  `ProgressLocation.Window`(1.15) · `env.clipboard`(1.24) · `getWorkspaceFolder`(1.9) ·
  `openTextDocument`(1.0). 전부 오래된 API.
- **결정적 제약을 발견**: 직전 감사에서 `activationEvents`를 제거하면서 "contributes 로부터
  자동 생성"에 의존하게 됐는데, 그 기능은 **VS Code 1.74에 도입**됐다
  (https://code.visualstudio.com/updates/v1_74). 따라서 매니페스트상 절대 하한은 1.74.0.
- 1.74 = Electron 19.1.8 = **Node 16.14.2** (https://github.com/ewanharris/vscode-versions) —
  즉 1.74에서 돌리면 WASM 경로를 Node 16에서 검증하는 것이기도 하다.

**구현**:
- `engines.vscode`: `^1.96.0` → `^1.74.0`, `@types/vscode`: `1.96.0` → `1.74.0`(정확히 고정 유지)
- `.vscode-test.mjs`를 **버전 매트릭스**로 변경 — `floor`(1.74.0) + `stable`.
  선언한 범위의 양 끝을 모두 돌린다. 하한만 돌리면 최신 회귀를 못 잡고, 최신만 돌리면
  선언한 하한이 검증되지 않는다.
- `package.json` 1.5.0 → 1.6.0, CHANGELOG `[1.6.0]` 추가, README에 Requirements 절 추가

**STEP 4 에서 발견해 같은 사이클에 고친 것**:
- `@types/node`가 `^20`에 남아 있었다 — 하한이 1.96(Node 20)이었을 때의 값이다. 하한을
  1.74(Node 16.14.2)로 내렸으므로 같은 규칙(F-14)상 `^16`이어야 한다. 내렸더니 컴파일이
  깨졌는데, **원인이 우리 코드가 아니라 `@iyulab/*`의 `.d.ts`가 선언한 `[Symbol.dispose]()`**
  였다 — 지금까지 `@types/node` 20 이 그 심볼을 우연히 제공하고 있었다. `tsconfig`의 `lib`에
  `ESNext.Disposable`을 명시해 의존을 끊었다. 런타임 영향 없음: 우리는 `free()`를 직접 부르고,
  라이브러리도 `if (Symbol.dispose)`로 자기 할당을 가드한다(코드 확인).
- **고아**: `screenshot.png`(54.6KB)가 모든 .vsix에 실리는데 README는 다른 리포
  (`iyulab/public`)의 절대 URL을 본다 — 패키지 안의 사본은 아무도 읽지 않았다.
  두 파일이 **동일 바이트임을 sha256으로 확인**(`89d1d365…`)한 뒤, README를 이 리포 자신의
  raw URL로 돌리고 `.vscodeignore`에 `screenshot.png`를 추가했다. 리포는 자기완결이 되고
  설치본은 54.6KB 가벼워진다.

## Verification & Defect Resolution
```
npm run lint          → 오류 0
npm run compile-tests → 통과 (@types/vscode 1.74.0 · @types/node ^16.18.126)
npm run verify-extract→ 6/6 passed
npm test (매트릭스)
  floor : vscode 1.74.0   · node 16.14.2 · electron 19.1.8  → 8 passing
  stable: vscode 1.136.1  · node 24.18.1 · electron 42.10.0 → 8 passing
```
결함 2건(위 STEP 4)을 이 사이클 안에서 해소하고 재검증까지 마쳤다.

**측정으로 확정된 사실**: 하한을 정한 것은 API도 WASM의 Node 요구도 아니라 **매니페스트
기능**이다. 사용 API는 전부 1.74 이전이고, WASM 3종은 Node 16.14.2에서 동작한다.
1.74 미만으로 더 내리려면 방금 제거한 `activationEvents`를 되살려야 하므로 여기가 자연스러운 바닥이다.

**부수 관찰(결함 아님, 감시 대상)**: `mime-types@3`은 `engines.node >= 18`을 선언하는데
우리 하한은 Node 16이다. 실제로는 Node 16에서 동작함을 테스트로 확인했다(바이너리 스킵
테스트가 `mime.lookup`을 탄다). 선언과 실측이 갈리는 지점이므로, 매트릭스의 `floor` 항목이
앞으로 이 위험을 계속 감시한다 — 이것이 매트릭스를 둔 이유 중 하나다.

## Reflection
- **Scope fit**: 충족. "측정 없이 낮추면 포크 첫 설치에서 깨진다"던 ROADMAP의 전제를
  측정으로 대체하고 실제로 낮췄다.
- **외부 시선**: 처음 보는 기여자 기준으로, `engines`가 왜 1.74인지가 코드에서 읽히지 않았다 →
  CHANGELOG와 README Requirements 절에 근거를 적었다.
- **Philosophy drift**: 없음. 새 의존성 0, 새 표면 0.
- **Roadmap impact**: Phase 3 소멸(HISTORY 이관). Phase 4(CI) → Phase 3 으로 승격.
  검증 매트릭스가 생겼으므로 CI 워크플로의 내용이 구체화됐다(단일 버전이 아니라 양 끝).

## Carry-Forward
- Actionable: 없음 (이 사이클의 결함은 사이클 내 해소)
- Decisions Ledger (L1 self-decisions):
  - `D-01-01` **engines 하한 `^1.74.0`** · 대안: ^1.96 유지 / `activationEvents`를 되살려 더 아래로
    · 트레이드오프: 호환 범위 확대 ↔ 4년 된 베이스라인 지원 · 렌즈: 근본(하한을 정하는 실제
    제약을 찾아 그 값으로) · 표준(매니페스트가 요구하는 최소) · 세련(레거시 부활 없이)
    · 되돌리기: `engines`+`@types/vscode`+매트릭스 floor 를 함께 올린다 · status: provisional
  - `D-01-02` **소스 버전을 1.6.0 으로 상승** · 대안: 1.5.0 유지 + `[Unreleased]` 누적
    · 트레이드오프: 릴리스 결정 전에 번호를 소비 ↔ 게시 대기 중인 `1.5.0.vsix`가 재패키징으로
    덮어써지는 사고를 구조적으로 차단 · 되돌리기: `package.json`·CHANGELOG 를 1.5.0 으로
    · status: provisional
  - `D-01-03` **테스트를 버전 매트릭스(floor+stable)로** · 대안: 단일 버전 · 트레이드오프:
    실행 시간 2배(실측 2s+1s, 무시 가능) ↔ 선언한 범위의 양 끝이 실제로 검증됨
    · 되돌리기: 항목 하나로 축소 · status: provisional
  - `D-01-04` **README 이미지를 이 리포 자산으로** · 대안: `iyulab/public` 유지(공유 자산 리포
    관례일 수 있음) · 근거: 두 파일이 동일 바이트(sha256 일치)라 표시 결과가 바뀌지 않음
    · 트레이드오프: 리포 자기완결 ↔ 조직 공유 자산 관례 · 되돌리기: URL 원복 + `.vscodeignore`
    한 줄 제거 · status: provisional
  - `D-01-05` **`@types/node` `^16` + `lib`에 `ESNext.Disposable` 명시** · 대안: `^20` 유지
    · 트레이드오프: 타입이 하한 런타임에 묶임 ↔ 최신 Node 타입 편의 · 되돌리기: 되올린다
    · status: provisional
- Blocked-on-Human (ledger):
  - `BLOCKED-ITEM: Marketplace 게시(v1.5.0)` — 블로커: `VSCE_PAT` + §10 사람 게이트(게시는
    Claude 가 하지 않는다). 시도한 것: 패키징·검증까지 전부 완료, 명령 한 줄만 남김.
    해소 조건: 사람이 `vsce publish --packagePath copy-text-selected-files-1.5.0.vsix` 실행.
  - `BLOCKED-ITEM: Open VSX 네임스페이스 `iyulab`` — 블로커: Eclipse 관리자 응답.
    시도한 것: `ovsx create-namespace` 거부 확인 → 이의제기 이슈 #13066 등록. 해소 조건:
    관리자가 네임스페이스 생성(이어서 퍼블리셔 소유 확인을 요구할 수 있음).
- Structural Improvement Proposals:
  - **제외 규칙이 하드코딩**이다(`node_modules`/`out`/`dist`/`build`/숨김). 이 리포 자신이
    반례다 — .NET 프로젝트의 `bin`/`obj`, Rust 의 `target` 은 그대로 복사된다.
    선택지: (i) 하드코딩 목록 확장, (ii) `contributes.configuration` 으로 설정 노출,
    (iii) `files.exclude`/`search.exclude` 또는 `.gitignore` 존중. (iii)이 가장 정석이나
    `fs` 직접 순회를 `workspace.findFiles` 기반으로 바꾸는 큰 변경이다 → 사람 판단 필요.
- Pending Human Decisions:
  - 위 제외 규칙의 방향((i)/(ii)/(iii)) — 새 설정 표면을 열지 여부라 discussion-class.
- Emergent Next Capability: `FRONTIER-OPEN: CI 검증 워크플로(lint/compile/verify-extract/테스트 매트릭스) [autonomous]` ·
  `FRONTIER-OPEN: 전체 출력 크기 상한 — 거대 폴더 복사 시 문자열 하나로 확장 호스트 메모리를 밀어냄 [autonomous]` ·
  `FRONTIER-OPEN: 제외 규칙 설정화/gitignore 존중 [discussion]`
- Roadmap Revisions: Phase 3(engines 하한) 완료 → HISTORY 이관·제거. 기존 Phase 4(CI)를
  Phase 3 으로, Phase 5(레거시)를 Phase 4 로 승격. Phase 2 의 완료 서술을 HISTORY 로 넘기고
  잔여 1건(HWP 픽스처)만 남김. STRANDS 에 "검증 체계 구축" 스트랜드 추가.
- Next-Cycle Scope: **CI 검증 워크플로 신설**(ROADMAP Phase 3 첫 항목). `.github/workflows/`에
  lint/compile/verify-extract + 테스트 매트릭스(1.74 + stable)를 올린다. 릴리스 워크플로는
  포함하지 않는다(첫 수동 게시 성공 후로 유보). 중앙지침 §12: artifact 업로드 금지·
  `retention-days` 명시·캐시 키는 lock 파일 해시.
