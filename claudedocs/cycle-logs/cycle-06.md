# Cycle 06: 형식 판별 로직 직접 테스트 · 클립보드 관측 경합 제거
Date: 2026-09-07
Root: `claudedocs/`
Budget: 10
Start: 1
Status: complete

## Re-plan
트리거 ⚪ NONE — cycle-05 의 Next-Cycle Scope 를 이어받았다.
Blocked 원장 3건 변동 없음. Decisions Ledger provisional 14건, 사람의 정정 지시 없음.

## Scope & Implementation
**문제(developer 렌즈)**: `getFileFormat` 은 분기가 다섯이다(제외 패턴 · 확장자 없는 파일명 ·
알려진 확장자 · MIME · 바이너리 판정). 통합 테스트는 그중 둘만 지나간다. 근거는 관념이 아니라
실적이다 — **cycle-01 에서 `.editorconfig` 매칭 결함이 테스트가 아니라 리뷰로만 잡혔다.**

**설계(STEP 1 skip — 기존 테스트 패턴 추종)**: 이 로직은 vscode 에 의존하지 않는 순수 코드라
`out/` 의 tsc 산출물에서 직접 import 하면 된다. 번들 경로가 아니라는 한계는 있으나,
순수 로직에 대해서는 표준적인 방식이다.

**구현** — `src/test/formatDetection.test.ts` 9건:
- 확장자 매핑(대소문자 무관 포함) · 확장자 없는 파일명(`Dockerfile`/`Makefile`) ·
  **dotfile(`.editorconfig`)** · 제외 패턴 · 미지 확장자의 폴백 · 바이너리 거부
- `BinaryDetector`: 평문 · **CP949 대역(0xF8~0xFE)을 포함한 한국어 텍스트** ·
  **파일이 바뀌면 캐시가 무효화되는지**
- 뒤의 셋은 감사·cycle-01 에서 고친 결함을 그대로 고정하는 회귀 테스트다.

## Verification & Defect Resolution
```
npm run compile-tests / lint → 통과
매트릭스 3회 반복 (× 2 버전 = 6 실행)
  floor  1.74.0 (node 16.14.2): 18 passing · Exit 0  × 3
  stable 1.136.1 (node 24.18.1): 18 passing · Exit 0  × 3
```

**이 사이클에서 드러나 고친 결함 — 테스트 스위트의 경합**:
검출 테스트 9건을 추가하자 **총량 상한 테스트가 floor 에서만 간헐적으로 실패**하기 시작했다.
같은 환경에서 통과하기도 해 flaky 였다. 추측으로 넘기지 않고 갈랐다:
1. 클립보드 용량을 의심 → floor(Electron 19)에서 1·5·10·15·20·25MB 왕복을 측정, **전부 정상**.
   용량 문제가 아니다.
2. 실패 패턴을 다시 봤더니 **직후 테스트(`skips a binary file`)까지 함께 오염**됐다 —
   앞 테스트가 기대한 내용이 뒤 테스트에서 읽힌 것이다. 즉 `writeText` 의 프로미스가 풀린
   뒤에도 큰 페이로드가 OS 클립보드에 **늦게 도착**하고 있었다.
3. 수정: 테스트 헬퍼가 명령 실행 **전에 표식을 넣고**, 표식이 바뀔 때까지(최대 2초) 기다린다.
   표식이 그대로면 "아무것도 복사되지 않음"으로 판정한다.
4. 검증: 3회 반복 실행 전부 초록. 한 번의 통과로 flaky 수정을 증명하지 않는다는 원칙을 지켰다.

이것은 **제품 결함이 아니라 관측 방식의 결함**이다 — `writeText` 가 Thenable 을 돌려주는 것은
API 계약이고, 사용자에게는 "복사됨" 알림 뒤 아주 짧은 지연이 있을 뿐이다.
다만 cycle-02 가 만든 CI 는 개발 머신보다 느리고 부하가 큰 러너에서 돌아가므로, 이 경합은
**첫 CI 실행에서 거의 확실히 터졌을 것**이다. 여기서 잡은 값이 크다.

## Reflection
- **Scope fit**: 충족 + 예정에 없던 flaky 제거.
- **외부 시선**: 테스트 이름이 "무엇을 보증하는가"로 읽히도록 지었다
  (`dotfiles are matched by name`, `the cache does not outlive the file it describes`).
- **의도적으로 하지 않은 것**: `MAX_TOTAL_SIZE` 를 낮춰 테스트를 가볍게 만들지 않았다.
  상한값은 cycle-03 에서 **제품 근거**로 정한 것이고, 테스트가 불편하다는 이유로 제품 계약을
  바꾸는 것은 인과가 뒤집힌 것이다. 측정 결과 클립보드 용량도 원인이 아니었다.
- **Philosophy drift**: 없음.
- **Roadmap impact**: 없음(신규 항목 없이 마감).

## Carry-Forward
- Actionable: 없음
- Decisions Ledger (L1 self-decisions):
  - cycle-01~05 항목 전부 **provisional 유지**
  - `D-06-01` **순수 로직은 `out/` 산출물에서 직접 import 해 테스트** · 대안: 명령을 통한 간접
    검증만 유지 / 별도 단위 테스트 러너 도입 · 근거: vscode 비의존 코드이고 러너를 늘리지
    않는다 · 트레이드오프: 번들(webpack) 경로가 아니라 tsc 경로를 탄다 ↔ 분기별 검증이 가능
    · 되돌리기: 파일 삭제 · status: provisional
  - `D-06-02` **클립보드 관측을 표식+폴링으로** · 대안: 고정 지연 삽입 / 상한값 인하
    · 근거: 실제 비동기 경계를 인정하는 방식이고, 아무것도 복사되지 않은 경우와 구분된다
    · 트레이드오프: 아무것도 복사 안 되는 케이스에서 최대 2초 대기 ↔ flaky 제거
    · 되돌리기: 헬퍼 원복 · status: provisional
- Blocked-on-Human (ledger): 3건 이월, 변동 없음
  - `BLOCKED-ITEM: Marketplace 게시(v1.5.0)` / `Open VSX 네임스페이스` / `CI 첫 실행 확인`
- Structural Improvement Proposals: (이월) 제외 규칙 하드코딩 · README 검증 배지 · VSSDK pin 최신화
- Pending Human Decisions: (이월) 제외 규칙의 방향 · 바이너리 `.hwp` 픽스처 확보 방법
- Emergent Next Capability: `FRONTIER-OPEN: 지원하지 않는 문서 형식이 조용히 건너뛰어진다 — .doc/.xls/.ppt 는 undoc 이 지원하지 않음을 레지스트리 키워드로 확인했다(docx/xlsx/pptx 만). 지금은 바이너리로 분류돼 아무 설명 없이 빠진다 [autonomous]` ·
  `FRONTIER-OPEN: 진단용 출력 채널 — 추출 실패의 상세가 console.error 로만 남아 사용자가 볼 수 없다 [autonomous]` ·
  `FRONTIER-OPEN: VSSDK pin 최신화 / README 배지 [autonomous, 둘 다 CI 첫 실행이 선행]`
- Roadmap Revisions: 없음
- Next-Cycle Scope: **지원하지 않는 문서 형식에 대한 안내**. `.doc`/`.xls`/`.ppt` 등 문서로
  보이지만 지원되지 않는 확장자를 선택하면 지금은 바이너리로 분류돼 조용히 사라진다.
  사용자는 "왜 이 파일만 안 왔지"를 알 수 없다 — 감사 F-01 과 같은 부류의 침묵이다.
