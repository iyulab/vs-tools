# HISTORY
> History: [HISTORY.md](HISTORY.md)

완료된 작업의 색인. 최신순, 한 줄. 상세는 git 이력과 각 문서가 갖는다.

- **2026-09-07** 코드 감사 — 발견 28건(런타임 결함 8·검증 공백 3·최신화 6·문서 4·레거시 3·정리 4), 24건 수정. Phase 2(검증 강화) 완료, `engines` 하한의 미지수였던 확장 호스트 런타임을 Node 20.18.1로 실측, HWP 품질 조사 항목은 픽스처 결함으로 판명돼 폐기. [보고서](plans/REVIEW-vs-tools-20260907-code-audit.md) (session-2026-09-07)
- **2026-09-07** `engines.vscode`를 `^1.96.0`으로 유지하기로 결정 — 실사용 API는 1.30 이하이나 실제 하한을 정하는 WASM 의존성의 Node 요구를 검증할 수단이 없었다. **2차 세션에서 측정으로 대체됨**(위 항목) (session-2026-09-07)
- **2026-09-07** Open VSX 배포 요청 트라이지 — [vs-tools#2](https://github.com/iyulab/vs-tools/issues/2) ACCEPT 판정, 선행 결함 3건 도출, 네임스페이스 거부 후 이의제기 [#13066](https://github.com/EclipseFdn/open-vsx.org/issues/13066) 등록까지 (session-2026-09-07)
- **2026-09-07** `copy-text-selected-files` v1.4.0 — 추출 엔진 최신화(unpdf·undoc·unhwp), 공개 노출 중이던 LICENSE 플레이스홀더 교정, `license` 필드 추가. 미게시 (session-2026-09-07)
