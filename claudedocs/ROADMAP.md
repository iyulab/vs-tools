# ROADMAP
> History: [HISTORY.md](HISTORY.md)

남은 작업만 싣는다. 완료분은 `HISTORY.md`로 간다.

**릴리스 케이던스**: 프로젝트에 선언 없음 — **추론**함. Marketplace 게시 이력이
2024-03(최초) → 2026-07(1.3.0) → 현재(1.5.0 게시 대기)로, 태그도 쓰지 않는다.
"쓸 만한 것이 생기면 게시" 리듬으로 읽힌다. 사람이 정정할 수 있게 명시해 둔다.

---

## Phase 1 — Open VSX 배포 (`copy-text-selected-files`)

외부 대기 중. 근거·절차 전문은
[issues/TRIAGE-copy-text-selected-files-20260907-open-vsx-publish.md](issues/TRIAGE-copy-text-selected-files-20260907-open-vsx-publish.md).

- [ ] 네임스페이스 `iyulab` 승인 — [open-vsx.org#13066](https://github.com/EclipseFdn/open-vsx.org/issues/13066) 응답 대기 (HD-02)
- [ ] 승인 시 요구될 수 있는 Marketplace 퍼블리셔 소유 확인 (DNS TXT / 도메인 메일 / 임시 Reader 중 택1)
- [x] 무엇을 게시할지 확정 — **v1.5.0 지금 게시**(HD-01). 패키징·검증 완료
- [ ] **Marketplace 게시** — `vsce publish --packagePath copy-text-selected-files-1.5.0.vsix`
      (사람이 실행. 네임스페이스 대기와 무관하게 지금 가능)
- [ ] 네임스페이스 승인 후 **동일 .vsix**로 `ovsx publish`
- [ ] 기여자 회신 게시 — 초안은 TRIAGE 문서 §9
- [ ] (선택) verified 배지용 소유권 청구

## Phase 2 — 검증 픽스처 보강

검증 체계 자체는 섰다(완료분은 [HISTORY.md](HISTORY.md)). 남은 구멍은 픽스처다.

- [x] **HWPX**: `test-files/rich.hwpx`(453자·10문단) 신설 + 기대값을 조각 배열로 확장.
      유래·재생성 절차는 `test-files/README.md` (cycle-05)
- [ ] **바이너리 `.hwp`**: 여전히 본문 10자라 스모크 테스트 수준이다. 이 형식은 손으로 만들 수
      없어 사람 판단이 필요하다 — `@iyulab/unhwp` 의 픽스처 활용 / 한컴 제품으로 직접 저장 /
      현 상태 유지 중 택1 (감사 F-11 잔여)

## Phase 3 — CI

검증과 릴리스를 분리한다. 검증은 지금 만들 수 있고, 릴리스만 "첫 수동 게시 성공 후"를 기다린다.

- [x] **검증 워크플로** — `.github/workflows/verify.yml` (lint / 프로덕션 번들 / verify-extract /
      테스트 매트릭스 × OS 3종). ⚠ **첫 실제 실행은 push 시점** — 그때 ubuntu·macos 에서
      VS Code 1.74 가 뜨는지 판명된다 (cycle-02)
- [ ] README 검증 배지 — CI 첫 실행이 성공한 뒤에 (깨진 배지를 먼저 심지 않는다)
- [ ] 태그 트리거 **릴리스** 워크플로 — `vsce package` 1회 → 같은 .vsix를 두 레지스트리에 게시
- [ ] 시크릿 `VSCE_PAT` / `OVSX_PAT`
- [ ] artifact 업로드 시 `retention-days` 명시 (중앙지침 §12)

## Phase 4 — 레거시 VS 확장 정리

- [ ] 디렉터리명 오타 `CopyTextInSolutionExeplorer` → `CopyTextInSolutionExplorer`,
      네임스페이스 혼재(`…Exeplorer` / `…Explorer`) 정리. **빌드 검증 수단 확보가 선행조건** —
      MSBuild 없이 옮기면 깨진 것을 알 수 없다 (감사 F-26)
- [x] 빌드 검증 **수단** 확보 — `.github/workflows/verify-legacy.yml`(windows 러너, 솔루션 2종
      매트릭스). 개발 머신에는 수단이 없음이 실측됐다(cycle-02) (cycle-04)
- [ ] **첫 실행으로 베이스라인 확인** — push 시점. 러너 이미지에 VS 2022 17.14 · VSSDK 컴포넌트 ·
      4.7.2/4.8 타게팅 팩이 있고 NuGet pin 도 전부 실재함을 확인했으나 실행은 미검증
- [ ] **VSSDK/SDK pin 최신화** — `Microsoft.VisualStudio.SDK` 17.9·17.12 → 17.14.40265,
      `Microsoft.VSSDK.BuildTools` → 18.9.820(VS 2026 세대). **베이스라인 초록 확인이 선행조건** —
      먼저 올리면 첫 실패의 원인이 pin 인지 워크플로인지 가릴 수 없다 (cycle-04)
- [ ] **서명 제거** — `SignAssembly=false` + `Key.snk` 삭제 (HD-04 결정 완료).
      위 빌드 재현 확인이 선행조건 — identity 변경의 영향을 확인할 수단이 먼저 있어야 한다.
      이력 재작성은 채택하지 않는다(이미 공개된 키는 회수 불가, 비용 대비 효과 없음)

## 알려진 미해결

- `ISSUE-unpdf-20260707-…` — 타깃이 제3자 리포라 docket item이 정본 매체. 매체 전환 이전
  작성분이라 이관 대상. 잔여는 README `init` 예시 불일치(경미)
- **TypeScript 7 보류** — typescript-eslint 8.69 peer 가 `>=4.8.4 <6.1.0`. 재개 조건은
  typescript-eslint 의 TS 7 지원 릴리스 (감사 F-16)
- **npm audit 잔여 4건** — 전부 `@vscode/test-cli`→`mocha` 경유 devDependency.
  해소 경로가 `test-cli` 다운그레이드뿐이라 미적용. 배포 번들 미포함
- ~~`activationEvents: onCommand:`~~ · ~~`vsc-extension-quickstart.md`~~ — 감사에서 정리 완료
