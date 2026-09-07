# Cycle 03: 전체 출력 크기 상한
Date: 2026-09-07
Root: `claudedocs/`
Budget: 10
Start: 1
Status: complete

## Re-plan
트리거 ⚪ NONE — cycle-02 의 Next-Cycle Scope 를 이어받았다.
Blocked 원장 재확인: `Marketplace 게시`·`Open VSX 네임스페이스`·`CI 첫 실행 확인` 3건 모두 변동 없음
(앞의 둘은 사람/외부, 세 번째는 push 대기) → 원장에 유지, 스코프에서 제외.
Decisions Ledger provisional 8건에 대한 사람의 정정 지시 없음.

## Scope & Implementation
**문제(operator 렌즈)**: 파일당 한도(텍스트 3MB / 문서 20MB)는 있으나 **파일 수에는 제한이 없다.**
큰 저장소를 통째로 선택하면 문자열 하나가 확장 호스트 메모리를 밀어낸다. 이 확장의 용도
(LLM 에 붙여넣기)에서 그만한 양은 애초에 쓸 수 없다.

**설계(STEP 1 skip — 기존 패턴 추종)**: `MAX_FILE_SIZE`/`MAX_DOCUMENT_SIZE` 상수와
`RunNotices` 집계 보고가 이미 있다. 같은 자리에 총량 상한을 더한다. 설정 노출은 하지 않았다 —
새 설정 표면을 여는 것은 discussion-class 로 이미 분류돼 있다(cycle-01).

**의미 결정**: 상한 도달 시 (a) 모은 것까지 복사하고 몇 개가 빠졌는지 알린다, (b) 전부 중단,
(c) 확인 모달. → **(a)**. 이미 "건너뛴 파일을 끝에 한 번 보고"하는 규약이 있어 일관되고,
아무것도 복사하지 않는 것보다 낫다. 단, **조용히 잘리면 안 된다** — 잘린 사본을 온전한 것으로
붙여넣는 것이 최악이라 경고를 반드시 띄운다.

- `MAX_TOTAL_SIZE = 20 MiB`, 누적은 각 파일을 읽기 **전에** 검사 → 마지막 한 파일만큼은 초과할 수 있다
- `RunNotices.omittedForTotalSize` 추가 + 경고 메시지
- 테스트 1건 추가(12 × 2.5MB), CHANGELOG·README 반영

## Verification & Defect Resolution
```
npm run lint          → 오류 0
npm run compile-tests → 통과
npm test (매트릭스)
  floor : vscode 1.74.0  · node 16.14.2 · electron 19.1.8  → 9 passing · Exit 0
  stable: vscode 1.136.1 · node 24.18.1 · electron 42.10.0 → 9 passing · Exit 0
```

**첫 실행은 실패했고, 원인을 추측하지 않고 계측으로 갈랐다** — 세 개가 나왔다:

1. **테스트 픽스처의 산술 오류(제품 결함 아님)**. 클립보드가 비어 왔길래 먼저 클립보드 용량을
   의심해 1/5/10/20MB 왕복을 측정했더니 **전부 정상**(20,971,520자 그대로 왕복). 이어서 명령의
   실제 반환을 찍어보니 9개 파일 22.5MB 가 **온전히** 복사돼 있었다 — 상한이 아예 안 걸린 것이다.
   상한은 20 MiB(20,971,520)이고 검사는 파일을 읽기 전에 하므로, 8개를 읽은 시점의 누적
   20,000,000 은 아직 미만이라 9번째까지 통과한다. 픽스처를 12개로 고쳤다.
2. **`tsc` 가 지워진 소스의 산출물을 치우지 않는다**. 진단용으로 만들었다 지운 `diag.test.ts` 의
   컴파일 결과가 `out/` 에 남아 계속 스위트에 끼어들었다. → `clean` 스크립트를 만들고
   `compile-tests` 앞에 붙였다. 이 부류(유령 테스트)가 구조적으로 재발하지 않는다.
3. **mocha 기본 타임아웃 2초**. 실패의 진짜 원인이었다 — 상한 테스트가 2.4~3.1초 걸린다.
   직전 로그에 `1841ms` 로 아슬아슬하게 통과한 흔적이 있었다. 실제 파일 I/O 와 WASM 추출을
   도는 스위트에 2초 기본값은 **부하 걸린 CI 러너에서 반드시 flaky 해진다** →
   `.vscode-test.mjs` 에 `mocha: { timeout: 60_000 }`.

2·3 은 이 사이클의 스코프가 아니라 **cycle-02 가 만든 CI 를 첫 실행부터 망가뜨렸을 결함**이다.
CI 를 먼저 만들어 둔 덕에 "로컬에서만 가끔 깨지는 것"이 아니라 "고쳐야 할 것"으로 보였다.

## Reflection
- **Scope fit**: 충족. 상한 + 사용자 통지 + 회귀 테스트.
- **외부 시선**: 잘린 복사본을 조용히 넘기지 않는다는 점이 이 기능의 핵심이라, 경고 문구에
  남은 파일 수를 넣었다. 사용자가 "왜 일부만 왔지"를 묻지 않아도 된다.
- **의도적으로 하지 않은 것**: 상한을 설정으로 노출하지 않았다(새 설정 표면 = discussion-class).
  또 검사 시점을 "읽기 전"으로 두어 마지막 한 파일만큼 초과할 수 있게 남겼다 — 파일 중간을
  자르는 것보다 파일 경계를 지키는 편이 산출물로서 옳다.
- **Philosophy drift**: 없음. 새 의존성 0, 새 표면 0.
- **Roadmap impact**: 없음(신규 항목 없이 마감). 다만 CI 의 신뢰성 관련 부채 2건을 선제 제거했다.

## Carry-Forward
- Actionable: 없음
- Decisions Ledger (L1 self-decisions):
  - cycle-01 `D-01-01`~`D-01-05`, cycle-02 `D-02-01`~`D-02-03` — 전부 **provisional 유지**
  - `D-03-01` **총량 상한 20 MiB, 초과분은 파일 경계에서 절단** · 대안: 상한 없음 / 더 낮은 값 /
    설정 노출 · 트레이드오프: 거대 복사를 막음 ↔ 임의의 상수 · 근거: 파일당 상한과 같은 자릿수라
    일관되고, 용도(LLM 붙여넣기)에서 20MB 는 이미 쓸 수 없는 양 · 되돌리기: 상수 변경
    · status: provisional
  - `D-03-02` **mocha 타임아웃 60초** · 대안: 기본 2초 유지 / 개별 테스트에만 지정
    · 근거: 스위트 전체가 실제 I/O·WASM 을 돈다 · 트레이드오프: 진짜로 멈춘 테스트를 늦게 발견
    ↔ CI flakiness 제거(워크플로에 `timeout-minutes: 20` 이 상위 안전망) · 되돌리기: 값 변경
    · status: provisional
- Blocked-on-Human (ledger): 3건 모두 이월, 변동 없음
  - `BLOCKED-ITEM: Marketplace 게시(v1.5.0)` — 사람이 publish 실행하면 해소
  - `BLOCKED-ITEM: Open VSX 네임스페이스 `iyulab`` — Eclipse 관리자 응답 대기
  - `BLOCKED-ITEM: CI 첫 실행 확인` — push 가 사람 게이트. 이번 사이클이 그 첫 실행을 깨뜨렸을
    결함 2건(유령 테스트·타임아웃)을 미리 제거했다.
- Structural Improvement Proposals: (이월) 제외 규칙 하드코딩 · README 검증 배지(CI 첫 실행 후)
- Pending Human Decisions: (이월) 제외 규칙의 방향
- Emergent Next Capability: `FRONTIER-OPEN: 레거시 VSIX 2종의 MSBuild 빌드 잡 — 이 리포의 C# 812줄은 현재 아무도 빌드를 확인하지 못한다(로컬 수단 부재가 cycle-02 에서 실측됨). Phase 4 와 HD-04 의 선행조건을 푼다 [autonomous]` ·
  `FRONTIER-OPEN: 내용 있는 HWP/HWPX 픽스처 [autonomous]` ·
  `FRONTIER-OPEN: README 검증 배지 [autonomous, CI 첫 실행 성공이 선행]`
- Roadmap Revisions: 없음
- Next-Cycle Scope: **레거시 VSIX 2종의 빌드 잡을 CI 에 추가**. `verify` 와 **분리된 잡**으로 둔다 —
  한쪽이 빨개져도 다른 쪽 결과를 가리지 않게. 로컬에 MSBuild 가 없어 이 잡 역시 첫 실행까지
  미검증이며, 그 한계를 로그와 워크플로 주석에 명시한다.
