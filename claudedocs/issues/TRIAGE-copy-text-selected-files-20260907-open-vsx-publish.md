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

**상태**: OPEN — 실행 대기. §7 우선순위 1~3은 즉시 착수 가능, 4~7은 사람 게이트.
