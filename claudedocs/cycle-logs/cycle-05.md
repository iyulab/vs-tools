# Cycle 05: 내용 있는 HWPX 픽스처
Date: 2026-09-07
Root: `claudedocs/`
Budget: 10
Start: 1
Status: complete

## Re-plan
트리거 ⚪ NONE — cycle-04 의 Next-Cycle Scope 를 이어받았다.
Blocked 원장 3건 변동 없음. Decisions Ledger provisional 12건, 사람의 정정 지시 없음.

## Scope & Implementation
**문제(감사 F-11, ROADMAP Phase 2 잔여)**: `sample.hwp`(본문 10자)·`sample.hwpx`(34자)는
"파이프라인이 돈다"만 보증한다. **첫 문단만 남기고 나머지를 전부 버리는 추출기도 통과한다.**

**설계(STEP 1 수행)**:
- 제3자 문서를 받아 넣는 길은 택하지 않았다 — 공개 리포에 출처·라이선스가 불명한 문서를
  커밋하는 것이기 때문이다. **직접 만드는 편이 공개 리포에서는 오히려 옳다.**
- HWPX 는 ZIP 컨테이너다. 기존 한컴 산출물의 `Contents/section0.xml` 을 뜯어 보니 마지막
  `<hp:p>` 가 그대로 템플릿으로 쓸 수 있는 최소 구조였다(`id`·`<hp:t>` 만 바꾸면 된다).
- **원본은 남기고 새 파일을 추가**한다. 원본(진짜 한컴 산출물)은 최소 회귀 케이스로서 가치가
  있고, 새 파일은 품질 보증을 맡는다.

**구현**:
- `test-files/rich.hwpx` — `sample.hwpx` 의 모든 엔트리를 **압축 방식까지 그대로 유지**한 채
  `section0.xml` 에만 문단 8개를 덧붙였다. 내용은 문단 순서·한글/라틴 혼용·숫자 표기·
  XML 이스케이프가 필요한 특수문자를 함께 건드리도록 골랐다.
- `extract-check.ts` 의 `expect` 를 **문자열 배열**로 바꿨다 — 하나만 걸면 문서의 처음만 보고
  중간이 잘려도 통과한다. `rich.hwpx` 에는 처음·중간·끝 + 특수문자 + 라틴 문장까지 6개를 건다.
- `test-files/README.md` 신설 — 각 픽스처의 유래, `rich.hwpx` 를 **왜** 만들었고 **어떻게**
  재생성하는지, 그리고 남은 구멍(바이너리 `.hwp`)을 적었다. 공개 리포에서 "이 문서 어디서 났나"에
  답이 없는 픽스처를 남기지 않기 위해서다.

## Verification & Defect Resolution
```
rich.hwpx 직접 추출 → 453자 · 10문단 · 1섹션, 8개 문단이 순서대로 전부 복원됨
                     특수문자 () [] {} <> & " ' 도 이스케이프 왕복 후 그대로 나온다
npm run verify-extract → 7/7 passed  (rich.hwpx 는 6개 기대 조각을 모두 만족)
npm run lint           → 오류 0
npm test (매트릭스)
  floor : vscode 1.74.0  · node 16.14.2 → 9 passing · Exit 0
  stable: vscode 1.136.1 · node 24.18.1 → 9 passing · Exit 0
```
결함 없음.

## Reflection
- **Scope fit**: HWPX 쪽 구멍은 메웠다. **`.hwp` 는 못 메웠고, 그 사실을 숨기지 않았다** —
  바이너리 CFB + 압축 레코드 스트림은 손으로 만들 수 없다. `extract-check.ts` 주석과
  `test-files/README.md` 「Known gap」에 명시했다. 절반의 성공을 완결처럼 적지 않는 것이
  이 픽스처들이 존재하는 이유(약한 그린을 만들지 않는 것)와 같은 원칙이다.
- **외부 시선**: 기여자가 `rich.hwpx` 를 보고 "이게 어디서 온 문서지"를 묻지 않도록 유래와
  재생성 절차를 README 로 남겼다. 라이선스 질문이 생기지 않는 것도 이 방식의 이점이다.
- **부수 성과**: `expect` 배열화는 rich.hwpx 만이 아니라 **모든 케이스의 판정력을 올린다** —
  앞으로 어느 문서든 처음·중간·끝을 함께 걸 수 있다.
- **Philosophy drift**: 없음.
- **Roadmap impact**: Phase 2 의 잔여 항목이 "HWPX 완료 / `.hwp` 미해결"로 좁혀졌다.

## Carry-Forward
- Actionable: 없음
- Decisions Ledger (L1 self-decisions):
  - cycle-01~04 의 항목 전부 **provisional 유지**
  - `D-05-01` **픽스처를 직접 만들고 원본은 보존** · 대안: 제3자 문서 반입 / 기존 파일 수정
    · 근거: 공개 리포에 출처 불명 문서를 넣지 않는다 · 트레이드오프: 합성 표본이라 실제 한컴
    문서의 다양한 구조는 못 덮는다 ↔ 라이선스 질문이 없고 기대값을 우리가 통제한다
    · 되돌리기: 파일과 케이스를 제거 · status: provisional
  - `D-05-02` **`expect` 를 배열로 확장** · 대안: 단일 문자열 유지 · 근거: 하나만 걸면 중간
    유실을 못 잡는다 · 되돌리기: 스칼라로 환원 · status: provisional
- Blocked-on-Human (ledger): 3건 이월, 변동 없음
- Structural Improvement Proposals: (이월) 제외 규칙 하드코딩 · README 검증 배지 · VSSDK pin 최신화
- Pending Human Decisions:
  - (이월) 제외 규칙의 방향
  - **바이너리 `.hwp` 픽스처 확보 방법** — 손으로 만들 수 없다. 실무적 선택지는
    (i) 같은 조직의 `@iyulab/unhwp` 리포가 가진 테스트 픽스처를 가져오는 것,
    (ii) 한컴 제품으로 사람이 직접 저장한 표본을 넣는 것, (iii) 현 상태 유지(스모크 테스트만).
    (i)·(ii) 모두 사람의 판단·행동이 필요해 discussion-class 다.
- Emergent Next Capability: `FRONTIER-OPEN: 형식 판별 로직(languageExtensions/binaryDetector)의 직접 테스트 — 분기 대부분이 통합 테스트로 간접 커버될 뿐이고, 실제로 cycle-01 에서 .editorconfig 매칭 버그가 리뷰로만 잡혔다 [autonomous]` ·
  `FRONTIER-OPEN: 지원하지 않는 문서 형식(.doc/.xls/.ppt)이 조용히 건너뛰어진다 — undoc 은 docx/xlsx/pptx 만 지원함을 레지스트리에서 확인했다. 사용자는 이유를 듣지 못한다 [autonomous]` ·
  `FRONTIER-OPEN: 바이너리 .hwp 픽스처 [discussion]`
- Roadmap Revisions: Phase 2 를 "HWPX 완료 / 바이너리 `.hwp` 잔여"로 갱신.
- Next-Cycle Scope: **형식 판별 로직의 직접 테스트**. `getFileFormat` 의 분기(제외 패턴 ·
  확장자 없는 파일명 · 알려진 확장자 · MIME · 바이너리 판정)와 `BinaryDetector` 를 `out/` 의
  컴파일 산출물에서 직접 import 해 검사한다(vscode 의존 없는 순수 로직이다).
  cycle-01 에서 리뷰로만 잡힌 dotfile 매칭 결함을 테스트로 고정한다.
