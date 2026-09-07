# TRIAGE: Open VSX Registry 배포 요청

| | |
|---|---|
| **원본 이슈** | [iyulab/vs-tools#2](https://github.com/iyulab/vs-tools/issues/2) — "Publish to Open VSX Registry" |
| **대상 리포** | `iyulab/vs-tools` (자기 소유, 공개) |
| **대상 패키지** | `copy-text-selected-files` (VS Code 확장, `iyulab.copy-text-selected-files`) |
| **발견자** | 외부 기여자 `@lonix1` (2026-09-01) |
| **트라이지 일자** | 2026-09-07 |
| **판정** | **ACCEPT** |

---

## 1. 요청 요약

`Copy Text of Selected Files` 확장을 [Open VSX Registry](https://open-vsx.org)에도 배포해 달라는 요청.
Cursor · Antigravity · VSCodium · Windsurf 등 VS Code 포크는 MS Marketplace를 쓸 수 없고 Open VSX를
기본 레지스트리로 쓰기 때문에, 현재 이 확장은 그 사용자층에서 설치가 불가능하다.

## 2. 사실 확인 (2026-09-07 실측)

| 항목 | 실측 결과 |
|---|---|
| MS Marketplace | `iyulab.copy-text-selected-files` **게시됨** — v1.3.0, 최초 2024-03-16, 최종 2026-07-07 |
| Open VSX 확장 | `GET /api/iyulab/copy-text-selected-files` → `Extension not found` |
| Open VSX 네임스페이스 | `GET /api/-/namespace/iyulab` → **404** (미확보) |
| 라이선스 | MIT. 단, `copy-text-selected-files/LICENSE.txt`가 **플레이스홀더**(`Copyright (c) [year] [Full name]`) |
| `package.json` `license` 필드 | **없음** |
| CI/CD | `.github/` **없음** — 배포는 `npm run publish`(`vsce publish`) 수동 |
| 사용 VS Code API | `commands.registerCommand`, `env.clipboard`, `window.*`, `workspace.getWorkspaceFolder` — 전부 구버전 API |
| `engines.vscode` | `^1.96.0` |

Open VSX 위키(기여자가 링크한 문서) 확인 결과 요구사항은 **Eclipse 계정(GitHub username 일치) +
Publisher Agreement 서명 + 액세스 토큰**이며, 라이선스 부재를 배포 실패 사유로 명시하지는 않는다.
네임스페이스 생성(`ovsx create-namespace`)은 **verified 소유자를 자동으로 부여하지 않는다** — 인증은
별도 절차.

**범위 밖**: 같은 리포의 `CopyFolderTree` · `CopyTextInSolutionExeplorer`는 Visual Studio VSIX라
Open VSX와 무관하다. 이 요청은 `copy-text-selected-files` 하나에만 해당한다.

## 3. Philosophy Alignment

| 차원 | 점수 | 근거 |
|---|---|---|
| Core Mission Fit | 5 | 도구를 쓸 수 있게 하는 것이 이 리포의 목적 자체. 배포 채널 확대는 정면 부합 |
| Scope Alignment | 5 | 순수하게 유지보수자 책임 영역(패키징·배포). 소비자가 대신 할 수 없는 일 |
| Pattern Consistency | 5 | 이미 한 레지스트리에 게시 중 — 두 번째 레지스트리 추가는 기존 패턴의 확장 |
| User Base Impact | 4 | 포크 사용자층은 크지만 이 확장 자체는 니치 유틸리티. 그럼에도 "설치 불가 → 가능"은 이분법적 개선 |

**Overall: High (4.75)**

## 4. Feasibility

**HIGH.** 코드 변경 0. MIT 라이선스라 재배포 제약 없음. Open VSX는 무료.
비용은 일회성 계정·토큰 셋업 + 릴리스마다 `ovsx publish` 한 줄.

→ Philosophy HIGH × Feasibility HIGH = **ACCEPT**

## 4-A. 실행 로그 (2026-09-07)

소유자가 Open VSX 액세스 토큰을 전달해 게시를 착수했다. **선행 항목은 완료, 게시는 차단됨.**

### 🔴 차단: 네임스페이스 `iyulab` 생성 거부

```
$ ovsx create-namespace iyulab
Namespace name 'iyulab' is too similar to existing namespace(s): JyuLab.
Please choose a more distinct name to avoid confusion.
```

- **토큰은 정상 작동한다** — 인증(401)이 아니라 typosquatting 방지 정책에 의한 거부다.
  즉 Eclipse 계정·Publisher Agreement·토큰 발급은 이미 유효하다.
- 충돌 상대 `JyuLab`(`GET /api/JyuLab`)은 **확장이 0개이고 unverified인 빈 네임스페이스**다.
  대문자 J와 소문자 i의 시각적 유사성 때문에 걸린 것으로, 실체 있는 퍼블리셔와의 충돌이 아니다.
- `JyuLab`의 생성 시점·소유자는 공개 API로 확인되지 않는다. **"typosquat이다"라고 단정할 근거는
  없으므로 이의제기에 그 주장을 넣지 않는다** — 뒷받침할 수 없는 비난은 청구의 신뢰만 깎는다.
  확인된 사실("확장 0개, unverified")만으로 충분하다.

**해소 경로 (둘 다 사람 결정 필요)**

| 안 | 내용 | 평가 |
|---|---|---|
| **A. 이의제기** | `EclipseFdn/open-vsx.org`에 이슈를 열어 `iyulab` 네임스페이스를 요청. 근거: MS Marketplace에서 2024-03부터 `iyulab` 퍼블리셔로 게시 중(도메인 iyulab.com), 충돌 상대는 빈 unverified 네임스페이스 | **권장**. 확장 identity가 두 레지스트리에서 동일하게 유지된다 |
| B. 다른 이름 사용 | 예: `iyulab-dev`. **`ovsx publish --help` 확인 결과 네임스페이스/퍼블리셔 override 플래그가 없다** — 네임스페이스는 `package.json`의 `publisher`로만 결정되므로 매니페스트를 고쳐야 하고, 그러면 포크 사용자에게는 확장 ID가 달라진다 | 비권장. 레지스트리별 identity 분열은 그 자체로 기술부채 |

**A안 구체 절차 (선례 확인됨)**

`EclipseFdn/open-vsx.org`에 같은 유형의 이슈가 다수 있고 **전부 네임스페이스 부여로 종결**됐다:
[#12681](https://github.com/EclipseFdn/open-vsx.org/issues/12681) `epidev` vs `apidev`,
[#12570](https://github.com/EclipseFdn/open-vsx.org/issues/12570) `aiolabs` vs `Aipolabs`.
유사성 검사는 "필요 여부"가 아니라 "활성화 여부"만 보고 걸리는 것이라, 관리자가 admin
인터페이스에서 직접 생성해 주는 것이 확립된 처리 방식이다.

1. 이슈 템플릿 **`Claim namespace ownership`**(`.github/ISSUE_TEMPLATE/claim-namespace-ownership.yml`)으로
   이슈를 연다. 제목 관례: `Namespace request: iyulab (similarity check blocks against JyuLab)`.
2. 본문에 담을 근거:
   - 거부 메시지 원문
   - `iyulab`은 GitHub 조직명이자 MS Marketplace 퍼블리셔명 — 2024-03-16부터 게시 중
   - 충돌 상대 `JyuLab`은 확장 0개·unverified
3. 관리자가 네임스페이스를 생성한 뒤 **Marketplace 퍼블리셔 소유 확인**을 요구한다. 선례상 세 가지 중 택1:
   - `iyulab.com`에 DNS TXT 레코드
   - 회사 도메인 이메일로 `openvsx@eclipse-foundation.org` 발송
   - Marketplace 퍼블리셔에 Open VSX 관리자 계정을 **임시 Reader**로 초대(확인 후 제거)

이슈 생성은 제3자 리포 대상이라 중앙지침 §5상 **사람 게이트**다 — Claude가 열지 않는다.

### 완료된 선행 항목 (커밋 `13f49b1`)

| 항목 | 결과 |
|---|---|
| LICENSE 플레이스홀더 | `Copyright (c) 2024-2026 iyulab`으로 교정. 루트 `LICENSE`도 git 추적 편입 |
| `license` 필드 | `"license": "MIT"` 추가 |
| 의존성 최신화 | unpdf `0.7.1→0.17.0` · undoc `0.5.3→0.9.0` · unhwp `0.5.3→0.9.1` |
| 회귀 검증 | **구/신 pin 양쪽 실행 대조.** 소비 API(`parse().toMarkdown()`)는 동일 — 코드 변경 0. PDF 출력 동일(591자), docx 9744→9781, xlsx 2967→3450, pptx 2314→2325 — 표 렌더링 개선. 회귀 없음 |
| lint / build | 통과. WASM 3종 모두 번들에 포함 확인 |
| 버전 | **1.4.0** (추출 결과가 달라지므로 minor, §9) + CHANGELOG |
| 패키징 | `copy-text-selected-files-1.4.0.vsix` (2.47MB). 내용 검증: LICENSE 교정본·`license` 필드·WASM 3종 포함 확인. 구 `1.3.0.vsix`는 오게시 방지를 위해 삭제 |

### `engines.vscode` — 이번 릴리스에서는 낮추지 않음

§6.3의 근거는 유효하나, **검증 없이 낮추지 않는다는 원칙을 지킨다.** 실제 하한을 정하는 것은
WASM 의존성의 Node 런타임 요구인데, 이를 확인하려면 대상 VS Code 버전(예: 1.82 = Node 18)에서
추출을 실행해야 한다. 현재 테스트 스위트(`src/test/extension.test.ts`)는 `assert.strictEqual`
스텁이라 추출 경로를 전혀 타지 않고, `verify-extract`는 시스템 Node 24에서 도는 것이라
Node 18 동작을 증명하지 못한다.

⇒ `^1.96.0` 유지(현재 배포 중인 검증된 값). 낮추기는 **후속 작업**으로 분리한다 —
선행 조건은 `.vscode-test.mjs`에 `version: '1.82.0'`을 지정하고 추출을 실제로 타는 테스트를
추가하는 것. 검증되지 않은 1.82 빌드가 포크에서 첫 설치부터 깨지는 것보다, 검증된 1.96 빌드가
낫다.

### 신규 발견: HWP 추출 출력이 비정상적으로 짧다

`sample.hwp`(5.6KB) → **8자**("Google"), `sample.hwpx`(14KB) → **34자**.
**구 pin에서도 동일**하므로 이번 업그레이드의 회귀는 아니지만, 정상으로 보기 어렵다.
`verify-extract`가 "비어있지 않음"만 검사하기 때문에 6/6 PASS로 통과해 왔다 —
**검증 스크립트가 이 결함을 가리고 있다.** 별도 이슈로 분리 필요(→ §6.6).

## 4-B. A안 이의제기 — 실행 절차 (2026-09-07 조사)

### 적용 옵션 판정: **Option 1 (VS Code Publisher with Repo)** — 가장 강한 경로

템플릿은 Option 1~4를 제시하고 "1번부터 검토하라"고 지시한다. 우리는 1번에 그대로 해당한다.

| 템플릿 요구 | 실측 확인 |
|---|---|
| 네임스페이스가 Open VSX에서 아직 소유되지 않음 | `GET /api/-/namespace/iyulab` → 404 ✓ |
| 요청 GitHub ID가 12개월 이상 공개 이력 | `birdnamoo`, 2019-07-01 생성 ✓ |
| 네임스페이스가 Marketplace 퍼블리셔 계정이기도 함 | `marketplace.visualstudio.com/publishers/iyulab` → 200 ✓ |
| 거기 게시된 확장의 `package.json`에 repo가 명시됨 | `iyulab.copy-text-selected-files` → `github.com/iyulab/vs-tools` ✓ |
| **하위 선택**: 확장 repo가 요청 GitHub ID와 같은 org 소유 | `iyulab/vs-tools` owner=`iyulab`(Organization), `birdnamoo`는 해당 org 멤버 ✓ |

⇒ **Option 1 + 첫 번째 하위 선택**에 체크. 커밋 URL 제출은 필수가 아니지만, 근거를 두껍게
하려면 함께 넣는다 — 푸시된 커밋이 GitHub에서 `birdnamoo`로 귀속됨을 확인했다
(`769da4f`, `author.login = birdnamoo`).

### 제출 위치·형식

- 리포: `EclipseFdn/open-vsx.org` → New issue → 템플릿 **`Claim namespace ownership`**
- 템플릿 기본 제목은 `Claiming namespace [name]`이나, **유사성 차단 건은 선례가 일관되게
  상황을 제목에 드러낸다** — 관리자가 admin 생성이 필요한 건임을 즉시 알아본다:
  `Namespace request: iyulab (similarity check blocks against JyuLab)`
- 자동 라벨: `namespace`, `operations`

### 본문 초안 (미게시 — 사람 게이트)

> 조직 소유 확인 반영. Marketplace 퍼블리셔 `iyulab` 실측: 확장 **6개**, 최초 2024-03-14,
> 그중 소스 repo가 명시된 3개가 **모두 `github.com/iyulab/*`** — Option 1 근거로 충분하다.

```markdown
**Request:** Please create (or allow creation of) the namespace `iyulab`.

**What happens:** `ovsx create-namespace iyulab` is rejected by the namespace similarity check:

> Namespace name 'iyulab' is too similar to existing namespace(s): JyuLab.
> Please choose a more distinct name to avoid confusion.

**Why the exact name matters:** `iyulab` is our organization's established publisher identity
on the Visual Studio Marketplace: https://marketplace.visualstudio.com/publishers/iyulab

We have published there since March 2024 and currently maintain six extensions under that
publisher. Their source repositories all live in the `iyulab` GitHub organization, for example:

- [`iyulab.copy-text-selected-files`](https://marketplace.visualstudio.com/items?itemName=iyulab.copy-text-selected-files) — https://github.com/iyulab/vs-tools
- [`iyulab.http-test`](https://marketplace.visualstudio.com/items?itemName=iyulab.http-test) — https://github.com/iyulab/http-test
- [`iyulab.vscode-translate-panel`](https://marketplace.visualstudio.com/items?itemName=iyulab.vscode-translate-panel) — https://github.com/iyulab/vscode-translate-panel

We are adding an Open VSX listing because a user asked for the extension in VS Code forks.
Keeping the identical publisher and extension ID across both registries is what makes the two
listings the same extension for users, editor configuration, upgrade tracking, and release
automation. Publishing under a different namespace would fork the extension's identity between
registries, which is exactly the confusion the namespace policy exists to prevent.

**No relation to JyuLab:** the existing `JyuLab` namespace currently has no published
extensions and is unverified. We have no affiliation with it and no intent to trade on or
imitate that name. The collision appears to come from the visual similarity between uppercase
`J` and lowercase `i`.

**Account details:** GitHub ID `birdnamoo`, a member of the `iyulab` GitHub organization that
owns the repositories above. Open VSX Publisher Agreement signed and an access token generated.

Happy to provide any further ownership evidence in whichever form you prefer.
```

**Claim evidence 칸에 넣을 내용**

```markdown
The extension repository is owned by the same GitHub organization as the requested namespace:

- Namespace requested: `iyulab`
- GitHub organization: https://github.com/iyulab
- Extension repository: https://github.com/iyulab/vs-tools
- Marketplace publisher: https://marketplace.visualstudio.com/publishers/iyulab
- Requesting GitHub ID: `birdnamoo` (organization member, account created 2019)
- Commit in that repository authored by the requesting ID:
  https://github.com/iyulab/vs-tools/commit/769da4f972e4c29b748118ea058f0f7fed1574e5
```

**템플릿 필드 입력값**

| 필드 | 값 |
|---|---|
| Namespace | `iyulab` |
| Ownership | ☑ not currently owned |
| Account Age | ☑ 12개월 이상 |
| Option 1 — VS Code Publisher with Repo | ☑ |
| └ 하위 선택 | ☑ 확장 repo가 같은 org 소유 (커밋 URL 옵션은 선택 안 함) |
| Claim evidence | 위 블록 |

### 이후 흐름 (선례 기준)

1. 관리자가 admin 인터페이스에서 네임스페이스를 **생성**해 준다 — 유사성 검사는 "필요 여부"가
   아니라 "활성화 여부"만 보고 걸리는 것이라 관리자 우회가 정상 처리 경로다(#12681 코멘트).
2. 이어서 **Marketplace 퍼블리셔 소유 확인**을 요구할 수 있다. Option 1로 신청했으므로 org 소유
   증거로 끝날 가능성이 높지만, 추가 확인을 요청받으면 선례에서 쓰인 방법은:
   - `iyulab.com` DNS TXT 레코드에 이 이슈 URL 기재
   - `openvsx@eclipse-foundation.org`로 `@iyulab.com` 주소에서 메일 발송
   - Marketplace 퍼블리셔에 Open VSX 관리자 ID
     `46461f8e-a0a8-6de8-9186-8ac72e28656d`를 **임시 Reader**로 초대 → 확인 후 **반드시 제거**
3. 네임스페이스가 생기면 곧바로 게시 가능:
   `OVSX_PAT=<token> npx ovsx publish copy-text-selected-files-1.4.0.vsix`
4. 같은 .vsix를 Marketplace에도:
   `npx @vscode/vsce publish --packagePath copy-text-selected-files-1.4.0.vsix`
5. verified 배지가 필요하면 별건으로 소유권 청구.

**주의**: 선례 #12681 코멘트에 등장하는 관리자 ID(`9f9ebf84-…`)와 현재 템플릿의 ID
(`46461f8e-…`)가 다르다. **템플릿에 적힌 값을 쓴다** — 코멘트는 그 시점의 담당자 값이다.

## 5. 실행 계획

**선행 (배포 전 반드시)**

1. 🟠 `copy-text-selected-files/LICENSE.txt` 플레이스홀더 교정 → `Copyright (c) 2024-2026 iyulab`.
   루트 `LICENSE`(2025 iyulab)는 내용이 올바르나 **git 미추적** 상태 — 함께 커밋한다.
2. `package.json`에 `"license": "MIT"` 추가. Open VSX·Marketplace 양쪽 리스팅에 노출된다.

**사람 게이트 (Claude가 대신 수행하지 않음)**

3. Eclipse Foundation 계정 생성 — **GitHub username과 일치해야 함** — 및 Publisher Agreement 서명.
4. open-vsx.org에서 액세스 토큰 발급 → `ovsx create-namespace iyulab -p <token>`.
5. **선행 항목 반영 후 새 버전으로 패키징해서** 게시한다. 리포에 있는 기존
   `copy-text-selected-files-1.3.0.vsix`는 §6.1의 플레이스홀더 라이선스를 그대로 담고 있으므로
   **그 파일을 올리면 안 된다.**
   버전 상승 → `vsce package` → 같은 .vsix를 `ovsx publish <vsix> -p <token>` +
   `vsce publish --packagePath <vsix>`. 버전 폭은 라이선스·메타데이터만 고치면 patch,
   의존성 최신화로 추출 결과가 달라지면 minor(중앙지침 §9).
6. (선택) 네임스페이스 verified 소유권 청구 — 별도 절차, verified 배지용.
7. 기여자 회신 게시 (§9 초안).

**배포 방식 원칙**: `vsce package`로 **.vsix를 한 번만 만들고** 그 동일 파일을 양쪽에 올린다
(`vsce publish --packagePath <vsix>` + `ovsx publish <vsix>`). 각 레지스트리에서 따로 빌드하면
같은 버전 번호로 서로 다른 바이트가 올라갈 수 있다.

## 6. Think 10 from 1 — 이 요청이 드러낸 잠재 작업

이슈 자체는 "한 줄 명령"이지만, 그 한 줄이 실행되지 않고 있던 이유가 구조에 있다.

### 6.1 🟠 라이선스 플레이스홀더가 이미 공개 배포됐다

`vsce`는 확장 디렉터리의 `LICENSE*`를 .vsix에 포함한다. **실측 확인**: Marketplace CDN의 1.3.0
라이선스 에셋(`Microsoft.VisualStudio.Services.Content.License`)을 직접 받아보면 첫 두 줄이
`MIT License` / `Copyright (c) [year] [Full name]`이다 — 추정이 아니라 **현재 공개 리스팅에
노출 중인 실제 내용**이다. Open VSX 배포를 계기로 발견됐을 뿐, 이 요청과 무관하게 존재하던
결함이다. Bug risk 🟠 High(이미 공개).

### 6.2 CI 부재 — 두 레지스트리 수동 배포는 드리프트가 기본값

`.github/` 자체가 없다. 지금은 레지스트리가 하나라 수동 배포가 버텨왔지만, 둘이 되는 순간
"한쪽만 올라간 버전"이 정상 상태가 된다. 사람이 두 명령을 매번 같이 기억해야 하는 구조는
기억에 의존하는 기술부채다.

**제안**: 태그 push 트리거 릴리스 워크플로 — `vsce package` 1회 → 두 레지스트리에 같은 .vsix 게시.
토큰은 `VSCE_PAT` / `OVSX_PAT` 시크릿. 워크플로에서 artifact를 업로드한다면 `retention-days`를
반드시 명시한다(중앙지침 §12).

### 6.3 `engines.vscode: ^1.96.0`이 이 요청의 목적을 스스로 깎는다

실제로 쓰는 VS Code API는 8개뿐이고 그중 가장 최근인 `env.clipboard`도 1.30대다. 1.96을 요구할
코드상 근거가 없다. 포크는 upstream VS Code보다 뒤처지므로, **엔진 하한이 높으면 Open VSX에
올려도 정작 그 포크에서 설치가 거부된다** — 이 이슈가 해결하려는 문제가 절반만 해결되는 셈.

단, 진짜 하한은 API가 아니라 **WASM 의존성이 요구하는 Node 런타임**이 정한다(VS Code 1.82→Node 18,
1.96→Node 20). `@iyulab/unpdf` · `@iyulab/undoc` · `@iyulab/unhwp`는 셋 다 `engines` 필드가 없어
npm 메타데이터만으로는 판정 불가. **빌드 타깃을 직접 확인한 뒤 검증된 최소값으로 낮춘다** —
근거 없이 낮추지 않는다. `@types/vscode`도 같은 값으로 맞춘다.

### 6.4 iyulab 의존성 pin 드리프트 (중앙지침 §2 최신 버전 추종 위반)

| 패키지 | 현재 pin | npm latest | gap |
|---|---|---|---|
| `@iyulab/unpdf` | `^0.7.1` | **0.17.0** | 10 minor |
| `@iyulab/undoc` | `^0.5.3` | **0.9.0** | 4 minor |
| `@iyulab/unhwp` | `^0.5.3` | **0.9.1** | 4 minor |

문서 추출 기능(v1.3.0의 핵심 신기능) 전체가 두 달 묵은 스냅샷 위에서 돌고 있다. 이건 dogfooding
소비앱이 형제 라이브러리를 최신으로 재소비하지 않아 발생한 조용한 드리프트이며, restore/build/test
어느 것도 잡지 못한다(패키지가 존재하기만 하면 통과). **Open VSX 데뷔 전에 최신화하고 회귀
검증하는 것이 순서상 맞다** — 포크 사용자에게 처음 노출되는 버전이 구버전 추출 엔진일 이유가 없다.

### 6.6 🟠 `verify-extract`가 결함을 통과시킨다 (신규)

검증 스크립트의 판정 기준이 `md.trim().length > 0`이다. 따라서 HWP 추출이 5.6KB 문서에서
8자만 뽑아내도 PASS다. 회귀 검증 도구가 회귀를 못 잡으면 그린은 아무 의미가 없다.

**제안**: 케이스별 최소 길이 하한 또는 기대 문자열(`expect` 필드가 이미 인터페이스에 있으나
아무 케이스도 쓰지 않는다)을 지정한다. HWP 추출 자체의 품질 문제는 `@iyulab/unhwp` 대상
별건으로 분리한다(제3자 리포 → docket item).

### 6.5 사소한 정리 (§8 고아 정리 — 이번 범위 밖, 언급만)

- `activationEvents: ["onCommand:..."]` — VS Code 1.74부터 `contributes.commands`에서 자동 생성되어 불필요.
- `vsc-extension-quickstart.md` — 스캐폴딩 잔재. `.vscodeignore`로 패키징에서는 빠지지만 리포에는 남아 있다.

## 7. 우선순위 정리

| 순서 | 항목 | 근거 |
|---|---|---|
| 1 | LICENSE 교정 + `license` 필드 (§5-1,2 / §6.1) | 이미 공개된 결함. 배포 선행 조건 |
| 2 | 의존성 최신화 + 회귀 검증 (§6.4) | 새 사용자층 첫 노출 버전을 구버전으로 내보내지 않는다 |
| 3 | `engines` 하한 검증·조정 (§6.3) | 낮추지 않으면 이 이슈의 목적이 절반만 달성됨 |
| 4 | Open VSX 네임스페이스·게시 (§5-3~6) | 사람 게이트 |
| 5 | 릴리스 워크플로 (§6.2) | 이후 드리프트 방지. 1회 배포 성공 후 자동화 |

## 8. 결정 로그

- **ACCEPT** — Philosophy High(4.75) × Feasibility High.
- 요청 자체에 축소·조정 없음. 요청대로 전부 수행한다.
- 단 **배포 순서에 조건을 붙인다**: §7의 1~3을 선행한다. 라이선스 플레이스홀더·구버전 추출 엔진·
  과도한 엔진 하한을 그대로 둔 채 새 레지스트리에 데뷔시키면, 새 사용자층이 처음 보는 것이
  그 세 가지가 된다.

## 9. 회신 초안 (미게시 — 사람 게이트)

> 공개 텍스트이므로 중앙지침 §7 적용: 내부 경로·내부 맥락·발견 정황 서술 없음. 영문.

```markdown
Thanks for the pointer — agreed, this should be on Open VSX. The extension has no
platform-specific code, so there's nothing blocking it technically.

Before publishing I want to clear a few things that would otherwise ship as the first
impression on a new registry:

- The bundled LICENSE file still has the template placeholder instead of the actual
  copyright line, and `package.json` has no `license` field. Fixing both first.
- The document-extraction dependencies are a few minor versions behind; updating and
  re-verifying before the first Open VSX release.
- `engines.vscode` is set higher than the APIs actually used require. Since forks
  typically track a slightly older VS Code base, I'll lower it to the real minimum —
  that matters directly for the compatibility you're asking about. The floor is set by
  the WASM dependencies' runtime requirement, so I need to verify it rather than guess.

After that: claiming the `iyulab` namespace and publishing the same .vsix to both
registries. I'll also add a release workflow so the two stay in sync from then on.

I'll comment here once it's live.
```

---

**상태**: OPEN — **네임스페이스 차단**.
선행 항목(§7 우선순위 1~2)은 완료(`13f49b1`, v1.4.0 패키징까지). 우선순위 3(engines)은 테스트
선행 조건 때문에 후속으로 분리. 남은 것: 네임스페이스 이의제기(사람) → Open VSX 게시 →
동일 .vsix로 Marketplace 게시 → verified 청구(사람) → 기여자 회신(사람).
