# HANDOFF
> History: [HISTORY.md](HISTORY.md) · 이번 런 요약: [cycle-logs/RUN-SUMMARY-2026-09-07.md](cycle-logs/RUN-SUMMARY-2026-09-07.md)

**Updated**: 2026-09-07 (run-cycle 10사이클 종료) · **Root**: `claudedocs/`

## In flight

**아무것도 진행 중이 아니다 — 남은 모든 항목이 사람의 손을 기다린다.**
10사이클을 소진했고, 세 렌즈(user/developer/operator) 모두에서 자율로 지금 실행 가능한
후보가 없다(근거: `cycle-logs/cycle-10.md` 의 `FRONTIER-EXHAUSTED`).

게시 가능한 산출물이 **둘** 있다 (둘 다 gitignore 대상, 없어지면 `npm run package` 로 재생성):

| 산출물 | 담고 있는 것 |
|---|---|
| `copy-text-selected-files-1.5.0.vsix` | 직전 세션이 승인받은 것 — LICENSE 정정 + 감사 수정 8건 |
| `copy-text-selected-files-1.6.0.vsix` | 위 + **이번 런의 사용자 가시 변경 7건** (아래 HD-01) |

## Next

**사람이 한 번 push 하면 세 가지가 동시에 풀린다.** 지금 막혀 있는 항목 중 셋이 같은 게이트
뒤에 있다:

1. CI 두 워크플로(`verify.yml` · `verify-legacy.yml`)의 **첫 실제 실행** — 이것이 초록이어야
   (a) VSSDK/SDK pin 최신화와 (b) README 검증 배지가 열린다. 둘 다 자율 실행 가능하지만
   베이스라인 없이 먼저 하면 실패 원인을 가릴 수 없다.
2. 레거시 VS 확장 2종의 **빌드 재현 확인** — 개발 머신에는 수단이 없음이 실측됐고(cycle-02),
   CI 의 windows 러너가 그 수단이다. 이것이 초록이어야 ROADMAP Phase 4(디렉터리명·네임스페이스
   정리)와 HD-04(서명 제거)가 착수 가능해진다.
3. Marketplace 게시 (HD-01).

push 자체는 §10 사람 게이트다.

## Waiting on you

### HD-01 v1.5.0 승인 뒤 상황이 바뀌었다 — 무엇을 게시할지 재확인

직전 세션에 **v1.5.0 을 지금 게시**하기로 결정했고 그 판단은 유효하다. 다만 이번 런이
사용자에게 보이는 변경을 7건 더 얹었고, 그중 둘은 **잘못된 산출물**을 고친 것이다:

- 산출물 순서가 트리와 어긋나고 기계마다 달랐다 → 항상 같은 순서
- 지원하지 않는 문서 형식(.doc/.xls/.ppt/.odt/.ods/.odp)이 조용히 사라졌다 → 이유를 알림
- 문서 추출 실패의 **사유**가 사용자에게 닿지 않았다 → 함께 표시
- 읽을 수 없는 파일이 흔적 없이 버려졌다 → 보고
- 한 번의 복사에 총량 상한(20 MiB) — 큰 저장소 선택 시 확장 호스트를 밀어냈다
- 지원 하한을 1.96 → **1.74** 로 낮춤(포크·구버전 설치 범위 확대)
- 테스트가 선언한 범위의 양 끝에서 돈다

**선택지**: (a) 1.6.0 을 게시한다 — 승인 시점보다 명백히 나은 산출물이고 게시 횟수도 그대로.
(b) 원래 승인대로 1.5.0 을 먼저 내고 1.6.0 을 뒤따르게 한다 — 승인 범위를 정확히 지킨다.
**추천은 (a)**: 1.5.0 에 있는 것은 1.6.0 에 전부 들어 있고, (b) 는 이미 고쳐진 결함을 한 번 더
사용자에게 내보낸 뒤 곧바로 교체하는 셈이다. **(a) 를 택하면 잠기는 것**: 1.6.0 이 첫 공개
버전이 되므로 하한 1.74 와 새 알림 문구가 그대로 사용자 계약이 된다.

```
cd copy-text-selected-files
VSCE_PAT=<token> npx vsce publish --packagePath copy-text-selected-files-1.6.0.vsix
```

### HD-02 Open VSX 네임스페이스 `iyulab` (변동 없음)

Eclipse 관리자 응답 대기 — [open-vsx.org#13066](https://github.com/EclipseFdn/open-vsx.org/issues/13066).
승인되면 Marketplace 에 올린 것과 **같은 .vsix** 를 `ovsx publish` 한다.
이어서 퍼블리셔 소유 확인을 요구할 수 있다(DNS TXT / 도메인 메일 / 임시 Reader 중 택1).

### HD-04 `Key.snk` — 결정은 끝났고 선행조건만 남았다

서명 자체를 제거하기로 확정(직전 세션). 선행조건이던 "빌드 검증 수단"은 이제 CI 에 있으므로,
위 Next 2번이 초록이 되는 순간 착수 가능하다.

### HD-05 제외 규칙의 방향 (신규)

복사에서 제외하는 디렉터리가 하드코딩돼 있다(`node_modules`/`out`/`dist`/`build`/숨김).
**이 리포 자신이 반례다** — .NET 의 `bin`/`obj`, Rust 의 `target` 은 그대로 복사된다.
선택지: (i) 목록을 넓힌다 — 가장 싸지만 언어가 늘 때마다 반복된다.
(ii) `contributes.configuration` 으로 설정을 연다 — 새 설정 표면을 여는 결정이다.
(iii) `files.exclude`/`search.exclude` 또는 `.gitignore` 를 존중한다 — 가장 정석이지만
`fs` 직접 순회를 `workspace.findFiles` 기반으로 바꾸는 큰 변경이다.
**추천은 (iii)**: 사용자가 이미 편집기에 알려준 제외 규칙을 확장이 다시 묻지 않는 것이
이 생태계의 정석이다. **잠기는 것**: 파일 수집 경로가 VS Code API 에 묶여 순수 `fs` 테스트가
줄고, 워크스페이스 밖 파일 처리(감사 F-01 에서 고친 것)를 다시 설계해야 한다.

### HD-06 바이너리 `.hwp` 픽스처 (신규)

`sample.hwp` 는 본문이 10자뿐이라 바이너리 HWP 경로는 사실상 스모크 테스트만 된다.
HWPX 는 이번 런에서 직접 만들어 메웠지만(`rich.hwpx`), 바이너리 형식은 손으로 만들 수 없다.
선택지: (i) 같은 조직의 `@iyulab/unhwp` 픽스처를 가져온다, (ii) 한컴 제품으로 직접 저장한
표본을 넣는다, (iii) 현 상태 유지. **추천은 (i)** — 출처가 조직 내부라 라이선스 문제가 없다.

### HD-07 `@iyulab/undoc` 에 레거시 Office 지원을 요청할지 (신규)

`.doc/.xls/.ppt` 는 undoc 이 지원하지 않는다(레지스트리 키워드로 확인). 중앙지침 §3 안쪽/바깥쪽
판별상 **안쪽에 가깝다** — 라이브러리의 선언된 역할이 "Office 문서 → markdown"이고, 제3의
소비자도 사용자 제공 Office 파일을 다루면 같은 자리에서 같은 재구현(바이너리 파서)을 하게 된다.
§4 경로 B 4기준도 통과할 여지가 있다(정석·철학 정렬·일반성·pollution 없음). 반대 근거는
패키지가 스스로를 OOXML 로 좁혀 선언했다는 점이다. **제3자 리포 타깃이라 매체는 docket item**
이며, 등재 여부는 사람 판단으로 남긴다.
