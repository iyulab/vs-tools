# ROADMAP
> History: [HISTORY.md](HISTORY.md)

남은 작업만 싣는다. 완료분은 `HISTORY.md`로 간다.

**릴리스 케이던스**: 프로젝트에 선언 없음 — **추론**함. Marketplace 게시 이력이
2024-03(최초) → 2026-07(1.3.0) → 현재(게시 대기)로, 태그도 쓰지 않는다.
"쓸 만한 것이 생기면 게시" 리듬으로 읽힌다. 사람이 정정할 수 있게 명시해 둔다.

---

## Phase 1 — Open VSX 배포 (`copy-text-selected-files`)

외부 대기 중. 근거·절차 전문은
[issues/TRIAGE-copy-text-selected-files-20260907-open-vsx-publish.md](issues/TRIAGE-copy-text-selected-files-20260907-open-vsx-publish.md).

- [ ] 네임스페이스 `iyulab` 승인 — [open-vsx.org#13066](https://github.com/EclipseFdn/open-vsx.org/issues/13066) 응답 대기 (HD-02)
- [ ] 승인 시 요구될 수 있는 Marketplace 퍼블리셔 소유 확인 (DNS TXT / 도메인 메일 / 임시 Reader 중 택1)
- [ ] **Marketplace 게시** — 대상 버전은 HD-01 이 정한다. 산출물이 셋이 됐다
      (1.5.0 · 1.6.0 · 1.7.0, 전부 패키징·검증 완료). 세션이 사용자 가시 변경을 더할 때마다
      후보가 하나 늘어나므로, 결정을 "어느 산출물이냐"가 아니라 **"현재 소스를 낸다"**로
      다시 쓰는 편이 낫다 — 그러면 다음 런이 같은 결정을 재개시키지 않는다.
      네임스페이스 대기와 무관하게 지금 가능하며, 사람이 실행한다
- [ ] 네임스페이스 승인 후 **동일 .vsix**로 `ovsx publish`
- [ ] 기여자 회신 게시 — 초안은 TRIAGE 문서 §9
- [ ] (선택) verified 배지용 소유권 청구

## Phase 2 — 검증 픽스처 보강

검증 체계 자체는 섰다(완료분은 [HISTORY.md](HISTORY.md)). 남은 구멍은 픽스처다.

- [ ] **바이너리 `.hwp`**: 여전히 본문 10자라 스모크 테스트 수준이다. 이 형식은 손으로 만들 수
      없어 사람 판단이 필요하다 — `@iyulab/unhwp` 의 픽스처 활용 / 한컴 제품으로 직접 저장 /
      현 상태 유지 중 택1 (감사 F-11 잔여)

## Phase 3 — CI

검증과 릴리스를 분리한다. 검증은 지금 만들 수 있고, 릴리스만 "첫 수동 게시 성공 후"를 기다린다.

- [ ] **첫 실제 실행 확인** — 두 워크플로 모두 아직 한 번도 돌지 않았다. push 시점에
      ubuntu·macos 에서 VS Code 1.74(Electron 19)가 뜨는지가 판명된다 (HD-08)
- [ ] README 검증 배지 — 위 첫 실행이 성공한 뒤에 (깨진 배지를 먼저 심지 않는다)
- [ ] 태그 트리거 **릴리스** 워크플로 — `vsce package` 1회 → 같은 .vsix를 두 레지스트리에 게시
- [ ] 시크릿 `VSCE_PAT` / `OVSX_PAT`
- [ ] artifact 업로드 시 `retention-days` 명시 (중앙지침 §12)

## Phase 4 — 레거시 VS 확장 정리

- [ ] **첫 실행으로 베이스라인 확인** — push 시점. 러너 이미지에 VS 2022 17.14 · VSSDK 컴포넌트 ·
      4.7.2/4.8 타게팅 팩이 있고 NuGet pin 도 전부 실재함을 확인했으나 실행은 미검증
- [ ] **VSSDK/SDK pin 최신화** — `Microsoft.VisualStudio.SDK` 17.9·17.12 → 17.14.40265,
      `Microsoft.VSSDK.BuildTools` → 18.9.820(VS 2026 세대). **베이스라인 초록 확인이 선행조건** —
      먼저 올리면 첫 실패의 원인이 pin 인지 워크플로인지 가릴 수 없다 (cycle-04)
- [ ] **서명 제거** — `SignAssembly=false` + `Key.snk` 삭제 (HD-04 결정 완료).
      위 빌드 재현 확인이 선행조건 — identity 변경의 영향을 확인할 수단이 먼저 있어야 한다.
      이력 재작성은 채택하지 않는다(이미 공개된 키는 회수 불가, 비용 대비 효과 없음)
- [ ] 디렉터리명 오타 `CopyTextInSolutionExeplorer` → `CopyTextInSolutionExplorer`,
      네임스페이스 혼재(`…Exeplorer` / `…Explorer`) 정리 — **베이스라인 확인 이후**.
      MSBuild 없이 옮기면 깨진 것을 알 수 없다 (감사 F-26)

## 알려진 미해결

- **minimatch 9 고정** — 복사 제외 판정이 쓰는 매처. 최신 10 의 `engines.node` 가
  `18 || 20 || >=22` 인데 이 확장의 하한 런타임은 Node 16.14.2(`engines.vscode ^1.74.0`)다.
  재개 조건은 하한이 Node 18+ 런타임으로 올라가는 것 (cycle-11)
- **TypeScript 7 보류** — typescript-eslint 8.69 peer 가 `>=4.8.4 <6.1.0`. 재개 조건은
  typescript-eslint 의 TS 7 지원 릴리스 (감사 F-16)
- **npm audit 잔여 4건** — 전부 `@vscode/test-cli`→`mocha` 경유 devDependency.
  해소 경로가 `test-cli` 다운그레이드뿐이라 미적용. 배포 번들 미포함
- ~~`activationEvents: onCommand:`~~ · ~~`vsc-extension-quickstart.md`~~ — 감사에서 정리 완료
