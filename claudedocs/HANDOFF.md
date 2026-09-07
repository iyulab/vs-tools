# HANDOFF
> History: [HISTORY.md](HISTORY.md)

**Updated**: 2026-09-07 · **Root**: `claudedocs/`

## In flight

**Open VSX 첫 게시 — 패키징 완료, 네임스페이스 승인 대기로 정지.**

- 게시할 산출물은 이미 있다: `copy-text-selected-files/copy-text-selected-files-1.4.0.vsix`
  (2.47MB, gitignore 대상이라 커밋되지 않음 — 없어졌으면 `npx @vscode/vsce package`로 재생성).
- 남은 명령은 하나뿐이다: `OVSX_PAT=<token> npx ovsx publish copy-text-selected-files-1.4.0.vsix`
- 막힌 지점: `ovsx create-namespace iyulab`이 `JyuLab`과 유사하다는 이유로 거부됨.
  이의제기 이슈 [EclipseFdn/open-vsx.org#13066](https://github.com/EclipseFdn/open-vsx.org/issues/13066)
  등록 완료(2026-09-07, Option 1, 코멘트 0건) → **Eclipse 관리자 응답 대기 중.**
- 승인되면 네임스페이스가 생기고, 위 명령이 바로 통한다.
  경위·근거·후속 절차 전문: [issues/TRIAGE-copy-text-selected-files-20260907-open-vsx-publish.md](issues/TRIAGE-copy-text-selected-files-20260907-open-vsx-publish.md) §4-A·§4-B

## Next

**검증 강화** (ROADMAP Phase 2). 네임스페이스 대기와 무관하게 지금 진행 가능하고,
Phase 3(`engines` 하한 조정)의 선행조건이기도 하다. autonomous-eligible.

1. `src/verify/extract-check.ts`의 판정 기준을 고친다. 현재 `md.trim().length > 0`뿐이라
   5.6KB HWP가 **8자**만 뽑혀도 PASS다 — 회귀 검증 도구가 회귀를 못 잡는다.
   `CASES`에 이미 쓰이지 않는 `expect` 필드가 있으니 케이스별 기대 문자열 + 최소 길이를 넣는다.
2. `src/test/extension.test.ts`가 `assert.strictEqual(-1, [1,2,3].indexOf(5))` 스텁이라
   추출 경로를 전혀 타지 않는다. `extractDocument`를 실제로 호출하는 테스트를 추가한다.
3. 그 위에서 `.vscode-test.mjs`에 `version: '1.82.0'`을 지정해 Node 18 동작을 확인한다 —
   이게 통과해야 Phase 3에서 `engines`를 근거 있게 낮출 수 있다.

## Waiting on you

### HD-01 v1.4.0을 Marketplace에 지금 게시할지, Phase 3(`engines` 하향) 뒤 1.5.0으로 합칠지

<sub>Open VSX 승인 대기는 이 결정과 무관하다 — 동일 .vsix를 나중에 올리면 되므로 드리프트가 생기지 않는다.
실제 쟁점은 "공개 노출 중인 LICENSE 결함 수정을 지금 전달할지"와 "Marketplace 릴리스를 한 번에 묶을지"다.</sub>

### HD-02 Open VSX 네임스페이스 `iyulab`

- **Blocker**: 네임스페이스가 존재하지 않아 `ovsx publish`가 불가능하다.
  `ovsx create-namespace iyulab`은 유사성 검사(`JyuLab`)로 거부된다.
- **Tried**: 토큰으로 `create-namespace` 실행 → 정책 거부(401 아님, 토큰·Publisher Agreement는 유효).
  선례 조사 후 `Claim namespace ownership` 템플릿으로 이슈 #13066 등록 완료.
- **Unblocks it**: Eclipse 관리자가 admin 인터페이스에서 네임스페이스를 생성해 주는 것.
  선례상 이어서 Marketplace 퍼블리셔 소유 확인을 요구할 수 있다 — 준비해 둘 것:
  `iyulab.com` DNS TXT 레코드 / `@iyulab.com` 주소에서 `openvsx@eclipse-foundation.org`로 메일 /
  Marketplace 퍼블리셔에 Open VSX 관리자 ID `46461f8e-a0a8-6de8-9186-8ac72e28656d`를
  임시 Reader 초대(확인 후 제거). 셋 중 택1.
- **참고**: #13066의 Claim evidence 칸 맨 위에 템플릿 안내문("Provide the requested
  information…")이 지워지지 않고 남아 있다. 처리에 지장은 없으나 정리하려면 이슈 본문 편집으로 가능.

## Decided this session

- **`engines.vscode`를 `^1.96.0`으로 유지** (낮추지 않음). 실사용 API는 전부 1.30 이하라 낮출
  근거는 있으나, 실제 하한은 WASM 의존성의 Node 요구가 정하고 이를 검증할 테스트가 없다.
  트레이드오프: 포크 호환 범위가 좁게 남는다 ↔ 검증 안 된 하한으로 포크 첫 설치가 깨질 위험.
  *되돌리려면*: Next 3번(1.82 테스트)을 통과시킨 뒤 `engines.vscode`와 `@types/vscode`를 그 값으로 낮춘다.
- **버전을 1.4.0(minor)으로 상승**. 라이선스 메타데이터만 고쳤으면 patch였겠으나 의존성 최신화로
  추출 출력이 달라진다(xlsx 2967→3450자). 트레이드오프: 버전 번호 소비 ↔ 변경 성격의 정직한 표시.
  *되돌리려면*: 아직 어느 레지스트리에도 게시되지 않았으므로 `package.json`·`CHANGELOG.md`에서
  1.3.1로 되돌리고 재패키징하면 된다.
- **게시 전에 의존성을 최신화**(unpdf 0.7.1→0.17.0, undoc·unhwp 0.5.3→0.9.x). 포크 사용자가
  처음 보는 버전이 두 달 묵은 추출 엔진일 이유가 없다고 판단. 소비 API가 동일해 코드 변경 0.
  트레이드오프: 첫 게시의 변경 범위가 커진다 ↔ 최신 엔진으로 데뷔.
  *되돌리려면*: pin을 되돌리고 재패키징. 구/신 출력 대조 결과는 TRIAGE 문서 §4-A에 있다.

## State of play

- **브랜치**: `main` · **git status**: clean (커밋 8건, 전부 미push)
- **lint**: 통과 — `eslint src --ext ts`, 오류 0
- **build**: 통과 — `webpack --mode production`, WASM 3종 번들 포함 확인
- **verify-extract**: 6/6 PASS. ⚠ **단 이 그린은 약하다** — 판정 기준이 "비어있지 않음"뿐이라
  HWP 추출이 8자만 나와도 통과한다(Next 1번이 이 문제다).
  구/신 pin 대조는 실제로 수행: PDF 591자 동일, docx 9744→9781, xlsx 2967→3450, pptx 2314→2325.
- **`npm test`(vscode-test)**: **미실행 — unverified.** 확인하려면 `npm test`.
  현재 스위트가 추출 경로를 안 타므로 통과해도 의미는 제한적이다.
- **패키지 검증**: `copy-text-selected-files-1.4.0.vsix` 내부에서 교정된 LICENSE·`license` 필드·
  WASM 3종 존재 확인. 구 `1.3.0.vsix`는 오게시 방지를 위해 삭제함.
