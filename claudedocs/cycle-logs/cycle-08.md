# Cycle 08: 산출물 순서의 결정성
Date: 2026-09-07
Root: `claudedocs/`
Budget: 10
Start: 1
Status: complete

## Re-plan
트리거 ⚪ NONE — cycle-07 의 Next-Cycle Scope 를 이어받았다.
Blocked 원장 3건 변동 없음. Decisions Ledger provisional 17건, 사람의 정정 지시 없음.

## Scope & Implementation
**문제**: 본문은 `readdir` 이 돌려준 순서를 그대로 쓰고, 그 위에 붙는 File Structure 트리는
"디렉터리 먼저 + 이름순"으로 정렬해 출력한다. 두 순서가 다르고, `readdir` 순서는 파일시스템이
정하므로 **같은 입력에 같은 산출물이 보장되지 않는다**.

**먼저 증명했다**(추측으로 고치지 않는다). 실패하는 테스트를 써서 실제 출력을 받아냈다:
```
tree said: b-folder, inner.txt, a.txt, c.txt
body said: a.txt, b-folder/inner.txt, c.txt
```

**구현**: 비교자(`compareEntries`)를 하나로 만들어 **파일 수집과 트리 출력이 같은 것을 쓰게** 했다.
`readdir` 결과를 그 비교자로 정렬한 뒤 순회하므로 본문 순서가 트리와 일치하고 파일시스템에
의존하지 않는다. 로케일도 고정했다(`localeCompare(name, "en")`) — 그러지 않으면 기계의 로케일에
따라 순서가 갈린다.

## Verification & Defect Resolution
```
매트릭스 3회 반복 (× 2 버전 = 6 실행)
  floor  1.74.0  (node 16.14.2): 23 passing · Exit 0  × 3
  stable 1.136.1 (node 24.18.1): 23 passing · Exit 0  × 3
```

**이 사이클에서 드러나 고친 것 2건**:
1. **`npx vscode-test` 는 `pretest` 를 돌리지 않는다.** 수정 후 테스트가 계속 같은 실패를
   보이길래 코드를 의심했는데, 확장 호스트가 로드하는 것은 `dist/`(webpack 번들)이고
   `npx` 직접 호출은 번들을 다시 만들지 않는다 — **낡은 번들을 검사하고 있었다.**
   `.vscode-test.mjs` 상단에 경고 주석을 남겼다. 이 함정은 CI 에는 없다(`npm test` 를 쓴다).
2. **클립보드 폴링 창이 하한 런타임에 부족했다.** cycle-06 에서 넣은 표식+폴링(2초)이
   floor 에서 20MB 급 페이로드에는 모자랐다 — 실측상 floor 의 이 테스트는 실행에 따라
   8초에서 35초까지 걸린다. "내용이 올 것으로 기대"와 "아무것도 안 올 것으로 기대"를 서로 다른
   함수로 갈라, 앞은 최대 20초 기다리고 뒤는 1초에 끊는다. 한쪽 창을 늘리느라 다른 쪽이
   느려지지 않는다.

## Reflection
- **Scope fit**: 충족. 사용자에게는 "산출물이 항상 같은 순서"라는 계약이 생겼다.
- **외부 시선**: 순서 불일치는 붙여넣은 사람이 아니라 **읽는 쪽**(사람이든 LLM 이든)이 겪는
  문제라 외부 시선에서만 보인다. 트리가 약속한 순서와 본문이 다른 문서는 신뢰를 깎는다.
- **놓칠 뻔한 것**: 로컬이 NTFS 라 `readdir` 이 대체로 정렬돼 돌아오는데, 디렉터리와 파일이
  섞이는 순간 차이가 드러난다. 만약 "정렬돼 오니 괜찮겠지"로 넘겼으면 Linux CI 에서만
  터졌을 것이다.
- **Philosophy drift**: 없음.
- **Roadmap impact**: 없음.

## Carry-Forward
- Actionable: 없음
- Decisions Ledger (L1 self-decisions):
  - cycle-01~07 항목 전부 **provisional 유지**
  - `D-08-01` **정렬 로케일을 `en` 으로 고정** · 대안: 기본 로케일(`localeCompare(name)`) 유지
    · 근거: 기본 로케일이면 같은 입력이 기계마다 다른 순서로 나올 수 있다 · 트레이드오프:
    비ASCII 이름의 순서가 사용자 로케일 감각과 다를 수 있음 ↔ 재현 가능한 산출물
    · 되돌리기: 두 번째 인자 제거 · status: provisional
  - `D-08-02` **테스트의 클립보드 대기 창을 기대별로 분리(20초 / 1초)** · 대안: 단일 창
    · 근거: 하한 런타임의 대용량 클립보드 반영이 실측 수 초~수십 초 · 트레이드오프:
    헬퍼가 둘로 늘어남 ↔ 느려지지도 flaky 하지도 않음 · 되돌리기: 하나로 합침
    · status: provisional
- Blocked-on-Human (ledger): 3건 이월, 변동 없음
- Structural Improvement Proposals: (이월) 제외 규칙 하드코딩 · README 배지 · VSSDK pin 최신화
- Pending Human Decisions: (이월) 제외 규칙의 방향 · 바이너리 `.hwp` 픽스처 · undoc 레거시 Office 요청
- Emergent Next Capability: `FRONTIER-OPEN: 실패 사유가 사용자에게 닿지 않는다 — 문서 추출 실패는 파일 경로만 알리고 이유(암호 걸림/손상 등)는 console.error 로만 남으며, 텍스트 파일 읽기 실패는 아예 조용히 사라진다 [autonomous]` ·
  `FRONTIER-OPEN: VSSDK pin 최신화 / README 배지 [autonomous, CI 첫 실행이 선행]`
- Roadmap Revisions: 없음
- Next-Cycle Scope: **실패 사유를 사용자에게 전달**. 문서 추출 실패 시 원인 메시지를 함께
  보이고, 텍스트 파일 읽기 실패(권한 등)도 조용히 버리지 않고 집계에 넣는다 —
  감사 F-01·cycle-07 과 같은 "침묵" 부류의 마지막 남은 자리다.
