# Cycle 04: 레거시 VSIX 빌드 잡
Date: 2026-09-07
Root: `claudedocs/`
Budget: 10
Start: 1
Status: complete

## Re-plan
트리거 ⚪ NONE — cycle-03 의 Next-Cycle Scope 를 이어받았다.
Blocked 원장 3건(Marketplace 게시 · Open VSX 네임스페이스 · CI 첫 실행) 변동 없음 → 유지.
Decisions Ledger provisional 10건, 사람의 정정 지시 없음.

## Scope & Implementation
**문제(maintainer 렌즈)**: 이 리포의 C# 812줄(VS 확장 2종)은 **아무도 빌드를 확인하지 못한다.**
cycle-02 에서 개발 머신에 수단이 없음을 실측했고(`vswhere` 는 SSMS 만, `dotnet` 은 레거시
csproj 를 빌드하지 못함), 그 결과 ROADMAP Phase 4(디렉터리명·네임스페이스 정리)와
HD-04(서명 제거) 둘 다 "빌드 검증 수단 확보"를 선행조건으로 걸고 멈춰 있다.

**설계(STEP 1 수행)**:
- 두 csproj 모두 `Microsoft.VSSDK.BuildTools` 를 **PackageReference 로 이미 갖고 있다**.
  이 패키지가 정확히 "VSSDK MSI 없이 VSIX 를 빌드"하기 위한 targets 를 제공한다
  (https://www.nuget.org/packages/Microsoft.VSSDK.BuildTools/) → 별도 설치 단계가 필요 없다.
- 액션 버전을 API 로 확인: `microsoft/setup-msbuild@v3`(2026-03).
- **트리거를 확장 워크플로와 분리**: GitHub 의 `paths` 필터는 워크플로 단위라 한 파일에 합치면
  확장만 고친 커밋도 매번 VS SDK 복원(수백 MB)을 돌게 된다 → `verify-legacy.yml` 로 분리.
  잡을 나누면 한쪽이 빨개져도 다른 쪽 결과를 가리지 않는다는 이점도 같이 얻는다.

**구현** — `.github/workflows/verify-legacy.yml`:
- windows-latest · 솔루션 2개 매트릭스 · `fail-fast: false` · `timeout-minutes: 30`
- `msbuild -t:Restore` → `msbuild -p:Configuration=Release`
- artifact 업로드 없음(§12)

## Verification & Defect Resolution
이 머신에 MSBuild 가 없어 **빌드 자체는 push 시점까지 미검증**이다. 대신 이 잡이 실패할 수 있는
지점을 하나씩 사실로 바꿨다 — 남은 미지수를 최소화하는 것이 지금 할 수 있는 최선이다.

```
YAML 파싱                → OK (build 잡, 매트릭스 2종)
액션 버전                → microsoft/setup-msbuild v3 (릴리스 API 로 확인)
sln → csproj 참조 경로   → 둘 다 실재 확인
NuGet pin 존재 여부      → Microsoft.VisualStudio.SDK 17.12.40392 / 17.9.37000 · 있음
                           Microsoft.VSSDK.BuildTools 17.12.2069 / 17.9.3174 · 있음
러너 이미지(windows-2025) → Visual Studio Enterprise 2022 17.14 ·
                           Microsoft.VisualStudio.Component.VSSDK ·
                           Workload.VisualStudioExtension ·
                           Net.Component 4.7.2 / 4.8 TargetingPack  ← 두 프로젝트의 대상 프레임워크
```
즉 **워크로드·타게팅 팩·패키지 pin·경로가 전부 갖춰져 있음이 확인됐고**, 남은 것은 실제 실행뿐이다.

## Reflection
- **Scope fit**: 충족하되 cycle-02 와 같은 성격의 한계(첫 실행은 push 시점)를 공유한다.
  다만 이번에는 미지수를 러너 이미지 매니페스트까지 내려가 확인해 "모른다"를 "안다"로 바꿨다.
- **외부 시선**: 워크플로 주석에 "왜 분리했는지"와 "왜 별도 설치 단계가 없는지"를 적었다 —
  기여자가 파일 두 개를 보고 중복이라 오해하지 않도록.
- **발견(고치지 않음, 근거 있음)**: VSSDK pin 이 낡았다 — `Microsoft.VisualStudio.SDK` 최신은
  17.14.40265(우리는 17.9/17.12), `Microsoft.VSSDK.BuildTools` 최신은 18.9.820(우리는 17.9/17.12).
  §2 「최신 버전 추종」의 대상이지만 **지금 올리지 않는다**: 빌드를 검증할 수단이 아직 없어,
  올린 뒤 첫 CI 가 빨개지면 원인이 pin 인지 워크플로인지 가릴 수 없다. **베이스라인이 초록인
  것을 먼저 확인하고 그 다음 사이클에서 올린다** — 이것이 순서다. ROADMAP 에 등재.
- **Philosophy drift**: 없음.
- **Roadmap impact**: Phase 4 의 "빌드 재현 확인"에 수단이 생겼다(실행은 push 대기).
  VSSDK pin 최신화 항목 신설.

## Carry-Forward
- Actionable: 없음
- Decisions Ledger (L1 self-decisions):
  - cycle-01~03 의 `D-01-*`·`D-02-*`·`D-03-*` 전부 **provisional 유지**
  - `D-04-01` **레거시 검증을 별도 워크플로 파일로 분리** · 대안: `verify.yml` 에 잡 추가
    · 근거: `paths` 필터가 워크플로 단위 · 트레이드오프: 파일 2개로 늘어남 ↔ 불필요한 무거운
    복원을 매 커밋 돌리지 않음 · 되돌리기: 한 파일로 병합하고 필터를 합집합으로
    · status: provisional
  - `D-04-02` **VSSDK pin 최신화를 이번 사이클에서 하지 않음** · 근거: 검증 수단이 서기 전에
    올리면 첫 CI 실패의 원인을 가릴 수 없다 · 트레이드오프: §2 최신화가 한 사이클 늦어짐
    ↔ 원인 규명 가능성 · 되돌리기: 다음 사이클에서 올린다(이미 ROADMAP 등재)
    · status: provisional
- Blocked-on-Human (ledger): 3건 이월, 변동 없음. 세 번째의 범위가 넓어졌다 —
  `BLOCKED-ITEM: CI 첫 실행 확인` 이 이제 확장 워크플로 + 레거시 워크플로 둘 다를 가리킨다.
  시도한 것: 러너 이미지 매니페스트·NuGet 인덱스·액션 릴리스 API 까지 대조해 미지수를 축소.
  해소 조건: 사람이 push.
- Structural Improvement Proposals:
  - (이월) 제외 규칙 하드코딩 · README 검증 배지(CI 첫 실행 후)
  - **VSSDK/SDK pin 최신화** — 베이스라인 초록 확인 후. BuildTools 18.x 는 VS 2026 세대라
    거동이 달라질 수 있어 단독 커밋으로 분리하는 편이 좋다
- Pending Human Decisions: (이월) 제외 규칙의 방향
- Emergent Next Capability: `FRONTIER-OPEN: 내용 있는 HWP/HWPX 픽스처 — 현재 샘플은 본문 10자·34자라 추출 품질을 보증하지 못한다. 로컬에서 완전히 검증 가능한 유일한 남은 후보 [autonomous]` ·
  `FRONTIER-OPEN: VSSDK pin 최신화 [autonomous, CI 베이스라인 초록이 선행]` ·
  `FRONTIER-OPEN: README 검증 배지 [autonomous, CI 첫 실행 성공이 선행]`
- Roadmap Revisions: Phase 4 의 "빌드 재현 확인"에 CI 경로가 생겼음을 반영.
  "VSSDK/SDK pin 최신화" 항목 신설(선행조건 명시).
- Next-Cycle Scope: **내용 있는 HWP/HWPX 픽스처 확보**(ROADMAP Phase 2 잔여, 감사 F-11).
  남은 후보 중 유일하게 로컬에서 완전히 검증 가능하다 — 나머지 둘은 CI 첫 실행이 선행조건이다.
