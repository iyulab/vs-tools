# Cycle 07: 지원하지 않는 문서 형식 안내
Date: 2026-09-07
Root: `claudedocs/`
Budget: 10
Start: 1
Status: complete

## Re-plan
트리거 ⚪ NONE — cycle-06 의 Next-Cycle Scope 를 이어받았다.
Blocked 원장 3건 변동 없음. Decisions Ledger provisional 16건, 사람의 정정 지시 없음.

## Scope & Implementation
**문제(user 렌즈)**: `.doc`/`.xls`/`.ppt` 를 선택하면 아무 일도 일어나지 않는다.
경로를 따라가 보면 — `isDocumentFile` 이 false → 텍스트 경로 → MIME 은 `application/msword`
라 텍스트가 아님 → 바이너리 판정 → `null` → **조용히 제외**. 사용자는 이유를 듣지 못한다.
감사 F-01(워크스페이스 밖 파일이 조용히 사라짐)과 같은 부류의 침묵이다.

**사실 확인**: `@iyulab/undoc` 은 OOXML 만 지원한다 — npm 레지스트리의 키워드가
`docx, xlsx, pptx` 뿐이고 README 도 없다. 추측이 아니라 확인된 제약이다.

**설계**: 지원 목록과 별개로 **"문서이지만 우리가 못 읽는 형식"** 목록을 둔다. 레거시 바이너리
Office(`.doc`/`.xls`/`.ppt`)와 OpenDocument(`.odt`/`.ods`/`.odp`). 이 목록은 지원 목록과
겹치지 않아야 하고, 그 불변식을 테스트로 고정한다.

**구현**:
- `documentExtractors.ts`: `UNSUPPORTED_DOCUMENT_EXTENSIONS` + `isUnsupportedDocumentFile()`
- `extension.ts`: 바이너리 판정에 닿기 **전에** 걸러 `RunNotices.unsupportedDocuments` 에 모으고,
  실행 끝에 한 번 알린다 — 무엇을 어떻게 하면 되는지까지("DOCX/XLSX/PPTX/PDF/HWPX 로 저장")
- 테스트 4건: 지원 형식 인식 · 미지원 형식 인식(대소문자 무관) · **두 집합이 겹치지 않음** ·
  일반 파일은 어느 쪽도 아님
- README 「Supported File Types」에 "추출 불가" 줄 추가, CHANGELOG 반영

## Verification & Defect Resolution
```
npm run compile-tests / lint → 통과
npm test (매트릭스)
  floor  1.74.0  (node 16.14.2): 22 passing · Exit 0
  stable 1.136.1 (node 24.18.1): 22 passing · Exit 0
```
결함 없음.

## Reflection
- **Scope fit**: 충족. 침묵을 설명으로 바꿨다.
- **외부 시선**: 경고 문구에 **해결 방법**을 넣었다. "지원하지 않습니다"만 말하는 메시지는
  사용자를 같은 자리에 세워둘 뿐이다.
- **경계 판단(하지 않은 것)**: `.rtf` 는 목록에 넣지 않았다 — ASCII 기반이라 바이너리 판정을
  통과해 **현재도 원문이 복사된다**. 마크업이 섞여 나오는 것이 이상적이진 않으나 "조용히
  사라진다"는 이 사이클의 문제와는 다른 종류라, 침묵을 고치는 변경에 끼워 넣지 않았다.
- **Philosophy drift**: 없음. 새 의존성 0.
- **Roadmap impact**: 없음. 다만 아래 업스트림 판단이 새로 열렸다.

## Carry-Forward
- Actionable: 없음
- Decisions Ledger (L1 self-decisions):
  - cycle-01~06 항목 전부 **provisional 유지**
  - `D-07-01` **미지원 목록을 명시적 집합으로 둔다** · 대안: "문서처럼 보이는 확장자"를
    휴리스틱으로 판정 · 근거: 명시 목록이 검증 가능하고 지원 목록과의 불변식을 테스트로 걸 수
    있다 · 트레이드오프: 새 형식이 나오면 손으로 추가해야 함 ↔ 거짓 양성 없음
    · 되돌리기: 집합 제거 · status: provisional
- Blocked-on-Human (ledger): 3건 이월, 변동 없음
- Structural Improvement Proposals: (이월) 제외 규칙 하드코딩 · README 배지 · VSSDK pin 최신화
- Pending Human Decisions:
  - (이월) 제외 규칙의 방향 · 바이너리 `.hwp` 픽스처 확보 방법
  - **`@iyulab/undoc` 에 레거시 Office 지원을 요청할지** — 중앙지침 §3/§4 판단이 필요하다.
    *안쪽/바깥쪽 판별*: 이 라이브러리의 역할은 "Office 문서 → markdown"이고 `.doc/.xls/.ppt`
    도 Office 문서다. 제3의 소비자가 사용자 제공 Office 파일을 다루면 같은 자리에서 같은
    재구현(바이너리 .doc 파서)을 하게 되므로 **안쪽에 가깝다**. 다만 패키지가 키워드로 스스로를
    OOXML 로 좁혀 선언한 점은 반대 근거다. *§4 경로 B 4기준 예비 평가*: 정석·표준 부합(Tika 류
    범용 추출기는 레거시 형식을 다룬다) · 철학 정렬(선언된 역할과 일치) · 일반성(도메인 개념
    주입 아님) · pollution 없음 — 네 기준 모두 통과할 여지가 있다. 다만 **제3자 리포 타깃이라
    매체는 docket item 이고, 실제 등재 여부는 사람이 판단할 사항**으로 남긴다.
- Emergent Next Capability: `FRONTIER-OPEN: 출력 순서가 파일 트리와 어긋나고 플랫폼마다 달라진다 — 본문은 readdir 순서, 트리는 정렬 순서다. 같은 입력에 같은 산출물이 나오지 않는다 [autonomous]` ·
  `FRONTIER-OPEN: 진단용 출력 채널 [autonomous, 다만 관측 수단이 없어 검증이 약하다]` ·
  `FRONTIER-OPEN: VSSDK pin 최신화 / README 배지 [autonomous, CI 첫 실행이 선행]`
- Roadmap Revisions: 없음
- Next-Cycle Scope: **산출물 순서를 결정적으로**. `getAllFilesRecursively` 는 `readdir` 순서를
  그대로 쓰고 하위 디렉터리를 만나는 자리에서 펼치는데, 트리는 "디렉터리 먼저 + 이름순"으로
  정렬해 출력한다. 즉 **트리가 말하는 순서와 본문 순서가 다르고**, `readdir` 순서는 파일시스템에
  따라 달라 같은 입력에 같은 산출물이 보장되지 않는다.
