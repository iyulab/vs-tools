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

## Phase 2 — 검증 강화 ✅ 완료 (2026-09-07)

`npm test`가 실제 명령을 실행하는 8개 테스트가 됐고 선언한 하한 VS Code 1.96.0에서 돈다.
`verify-extract`의 판정도 케이스별 `expect`+`minLength`로 강화됐다. 상세는
[plans/REVIEW-vs-tools-20260907-code-audit.md](plans/REVIEW-vs-tools-20260907-code-audit.md) §4.

잔여:

- [ ] **내용이 있는 HWP/HWPX 픽스처 확보** — 현재 샘플은 본문이 각각 10자·34자뿐이라
      회귀는 잡아도 추출 **품질**은 보증하지 못한다 (감사 F-11)

## Phase 3 — `engines.vscode` 하한 조정

측정 완료: VS Code 1.96.0 = **Node 20.18.1 / Electron 32.2.6**, 그 위에서 WASM 추출 3종
(unpdf·undoc·unhwp)이 확장 호스트 테스트로 통과한다. 남은 것은 더 낮은 버전에서 같은 스위트를 돌려보는 것뿐이다.

- [ ] `.vscode-test.mjs`에 하위 버전(예: 1.82 = Node 18) 지정해 스위트 재실행
- [ ] 통과한 최소값으로 `engines.vscode` 하향, `@types/vscode`도 **같은 값**으로 고정
      (캐럿 금지 — 감사 F-14가 그 결함이었다)
- [ ] 하향 후 재게시 — 이 Phase가 포크 설치 가능 범위를 실제로 넓히는 지점이다

## Phase 4 — CI

검증과 릴리스를 분리한다. 검증은 지금 만들 수 있고, 릴리스만 "첫 수동 게시 성공 후"를 기다린다.

- [ ] **검증 워크플로** — lint / compile / test(하한 버전) / verify-extract (감사 F-28)
- [ ] 태그 트리거 **릴리스** 워크플로 — `vsce package` 1회 → 같은 .vsix를 두 레지스트리에 게시
- [ ] 시크릿 `VSCE_PAT` / `OVSX_PAT`
- [ ] artifact 업로드 시 `retention-days` 명시 (중앙지침 §12)

## Phase 5 — 레거시 VS 확장 정리

- [ ] 디렉터리명 오타 `CopyTextInSolutionExeplorer` → `CopyTextInSolutionExplorer`,
      네임스페이스 혼재(`…Exeplorer` / `…Explorer`) 정리. **빌드 검증 수단 확보가 선행조건** —
      MSBuild 없이 옮기면 깨진 것을 알 수 없다 (감사 F-26)
- [ ] 두 확장의 빌드 재현 확인 (VSSDK 17.9 / 17.12 PackageReference)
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
