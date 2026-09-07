# Issues INDEX — vs-tools

미결 항목만 싣는다. 종결(`closed/`·`rejected/`·`declined/`·`duplicate/`)은 파일과 git 이력이 갖는다.

## 미결

| 문서 | 대상 | 상태 | 요약 |
|---|---|---|---|
| [TRIAGE-copy-text-selected-files-20260907-open-vsx-publish.md](TRIAGE-copy-text-selected-files-20260907-open-vsx-publish.md) | `copy-text-selected-files` (자기) | open — **외부 대기** | [#2](https://github.com/iyulab/vs-tools/issues/2) Open VSX 배포 요청. 판정 **ACCEPT**. 선행 완료(v1.4.0 패키징까지, `13f49b1`). 네임스페이스 `iyulab`이 `JyuLab`과 유사하다는 이유로 거부 → 이의제기 [open-vsx.org#13066](https://github.com/EclipseFdn/open-vsx.org/issues/13066) 등록 완료(2026-09-07), **Eclipse 관리자 응답 대기**. `engines` 하한 낮추기는 ROADMAP Phase 3으로 분리 |
| [ISSUE-unpdf-20260707-npm-bundler-target-node-consumability.md](ISSUE-unpdf-20260707-npm-bundler-target-node-consumability.md) | `@iyulab/unpdf` · `@iyulab/undoc` (제3자 리포) | open — 잔여 경미 | `bundler` target 단일 산출물. 업스트림 "의도된 정책"으로 확정, 이 확장 통합 블로커 아님. 잔여는 README `init` 예시 불일치 정정 + 무번들러 Node 수요 모일 시 dual-exports 재론 |

## 비고

- 연속성 문서는 `claudedocs/`의 [HANDOFF.md](../HANDOFF.md) · [ROADMAP.md](../ROADMAP.md)에 있다.

- `ISSUE-unpdf-...`는 타깃이 제3자 리포라 중앙지침 §5상 docket item이 정본 매체다. 이 파일은 매체
  전환(2026-08) 이전에 작성된 것으로, 정리 시 docket 이관 대상.
