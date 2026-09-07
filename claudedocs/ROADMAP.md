# ROADMAP
> History: [HISTORY.md](HISTORY.md)

남은 작업만 싣는다. 완료분은 `HISTORY.md`로 간다.

**릴리스 케이던스**: 프로젝트에 선언 없음 — **추론**함. Marketplace 게시 이력이
2024-03(최초) → 2026-07(1.3.0) → 현재(1.4.0 대기)로, 태그도 쓰지 않는다.
"쓸 만한 것이 생기면 게시" 리듬으로 읽힌다. 사람이 정정할 수 있게 명시해 둔다.

---

## Phase 1 — Open VSX 배포 (`copy-text-selected-files`)

외부 대기 중. 근거·절차 전문은
[issues/TRIAGE-copy-text-selected-files-20260907-open-vsx-publish.md](issues/TRIAGE-copy-text-selected-files-20260907-open-vsx-publish.md).

- [ ] 네임스페이스 `iyulab` 승인 — [open-vsx.org#13066](https://github.com/EclipseFdn/open-vsx.org/issues/13066) 응답 대기 (HD-02)
- [ ] 승인 시 요구될 수 있는 Marketplace 퍼블리셔 소유 확인 (DNS TXT / 도메인 메일 / 임시 Reader 중 택1)
- [ ] `ovsx publish copy-text-selected-files-1.4.0.vsix`
- [ ] **동일 .vsix**로 Marketplace 게시 — `vsce publish --packagePath` (HD-01: 시점은 사람 결정)
- [ ] 기여자 회신 게시 — 초안은 TRIAGE 문서 §9
- [ ] (선택) verified 배지용 소유권 청구

## Phase 2 — 검증 강화

Phase 3의 선행조건. Phase 1의 외부 대기와 독립적으로 진행 가능하다.

- [ ] `verify-extract` 판정 기준 강화 — 현재 `length > 0`뿐이라 결함을 통과시킨다.
      미사용 `expect` 필드 활용 + 케이스별 최소 길이
- [ ] 추출 경로를 실제로 타는 테스트 추가 — 현행 `extension.test.ts`는 스텁
- [ ] `.vscode-test.mjs`에 하위 VS Code 버전(예: 1.82 = Node 18) 지정해 WASM 동작 확인

## Phase 3 — `engines.vscode` 하한 조정

— Phase 2 이후. 하한을 정하는 것은 API가 아니라 WASM 의존성의 Node 요구이고, Phase 2가
그것을 측정할 수단을 만든다. 측정 없이 낮추면 포크 첫 설치에서 깨진다.

- [ ] 검증된 최소값으로 `engines.vscode` 하향, `@types/vscode`도 동일 값으로
- [ ] 하향 후 재게시 — 이 Phase가 포크 설치 가능 범위를 실제로 넓히는 지점이다

## Phase 4 — 릴리스 파이프라인

— Phase 1 이후. 레지스트리가 둘이 되고 **첫 수동 게시가 성공한 뒤**에 자동화한다.
아직 한 번도 성공하지 않은 절차를 워크플로로 굳히면 무엇이 틀렸는지 CI 로그로만 보게 된다.

- [ ] 태그 트리거 릴리스 워크플로 — `vsce package` 1회 → 같은 .vsix를 두 레지스트리에 게시
- [ ] 시크릿 `VSCE_PAT` / `OVSX_PAT`
- [ ] artifact 업로드 시 `retention-days` 명시 (중앙지침 §12)

## Phase 5 — 업스트림 이관 (`@iyulab/unhwp`)

- [ ] HWP 추출 품질 조사 — `sample.hwp` 5.6KB → 8자, `sample.hwpx` 14KB → 34자.
      구 pin에서도 동일해 회귀는 아니나 정상으로 보기 어렵다. 샘플 자체가 비어 있는 것인지
      추출이 부실한 것인지부터 가른 뒤, 후자면 제3자 리포 타깃이므로 **docket item**으로 낸다(§5)

## 알려진 미해결

- `ISSUE-unpdf-20260707-…` — 타깃이 제3자 리포라 docket item이 정본 매체. 매체 전환 이전
  작성분이라 이관 대상. 잔여는 README `init` 예시 불일치(경미)
- `activationEvents: onCommand:` — VS Code 1.74부터 자동 생성되어 불필요 (§8 고아 정리)
- `vsc-extension-quickstart.md` — 스캐폴딩 잔재
