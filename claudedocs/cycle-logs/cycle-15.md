# Cycle 15: 문서 층 정합
Date: 2026-09-07
Root: `claudedocs/`
Budget: 10
Start: 11
Status: complete

## Re-plan
트리거 🟡 SCOPE ADJUST. cycle-14 가 도출한 후보는 "**루트** README 가 제외 동작 변경을 반영하지
않았다"였는데, 실제로 읽어 보니 **루트 README 에는 그 층위의 서술이 애초에 없다** — 리포 개요와
빌드·검증 절차만 담고, 확장의 동작 세부는 확장 README 가 갖는다. 후보 자체가 틀렸다.
대신 같은 자리에서 진짜 어긋난 곳을 찾아 스코프를 그리로 옮겼다.

## Scope & Implementation
**cycle-11 이 확장 README 의 두 곳 중 한 곳만 고쳤다.**

- `## Smart Features` 의 「Directory Filtering」은 편집기 위임으로 다시 썼다(cycle-11).
- 그러나 문서 위쪽 `## Features` 의 「Copy Directory Contents」는 여전히
  *"Hidden files and common build directories (node_modules, out, dist, build) are automatically
  excluded"* 라고 적고 있었다 — **지금 동작과 반대**이고, 같은 문서 안에서 서로 모순됐다.
  두 문장 중 사용자가 먼저 읽는 쪽이 틀린 쪽이었다.

조치: 「Copy Directory Contents」를 실제 동작으로 고치고 상세는 아래 절을 가리키게 했다
(같은 사실을 두 곳에 중복 서술하면 다음에도 한쪽만 낡는다).

대조했으나 **고칠 것이 없던 곳**(기록해 둔다 — 다음 사이클이 다시 훑지 않도록):
- 루트 `README.md`: 빌드·검증 절차는 cycle-10 에서 매트릭스 전환을 반영했고 여전히 정확하다.
  cycle-14 가 워크스페이스를 여는 설정을 추가했지만 이는 독자에게 관련 없는 내부 구성이다.
- 확장 `README.md` `## Requirements`: 1.74 서술은 cycle-01 이후 정확하다.
- `CHANGELOG.md` `[1.7.0]`: cycle-11(Changed)·cycle-12(Fixed) 항목이 모두 실려 있다.
- 확장이 기여하는 설정은 없다(`contributes` 는 menus·commands·keybindings 셋뿐) — README 가
  존재하지 않는 설정을 안내하고 있지 않은지 확인했고, 없었다.

## Verification & Defect Resolution
문서만 바뀌어 코드 검증 대상이 아니다. 정합 확인은 문서 문장과 소스를 직접 대조하는 방식으로
했다 — `contributes` 키 목록은 `package.json` 에서, 제외 동작은 `extension.ts` 의
`readExcludeMatcher`/`getAllFilesRecursively` 에서 읽었다. 결함 1건 발견·해소.

## Reflection
- **Scope fit**: 충족하되, 스코프가 도출된 근거가 틀렸다는 것이 이번 사이클의 실질적 발견이다.
  STEP 5 의 후보는 **읽지 않은 문서에 대한 추정**이었다 — 다음부터 문서 층 후보를 낼 때는
  "무엇이 어디에 적혀 있어서 틀렸는지"를 근거에 넣어야 한다.
- **외부 시선**: 한 문서 안에서 두 문장이 서로 반대를 말하면, 독자는 어느 쪽이 최신인지 알 수
  없어 문서 전체를 믿지 않게 된다. 이건 한쪽이 틀린 것보다 나쁘다.
- **왜 놓쳤나**: cycle-11 이 「Smart Features」만 검색해 고쳤다. 같은 사실이 두 절에 중복
  서술돼 있었기 때문이며, 이번에 한쪽을 참조로 바꿔 중복 자체를 없앴다.
- **Philosophy drift**: 없음.
- **Roadmap impact**: 없음.

## Carry-Forward
- Actionable: 없음.
- Decisions Ledger (L1 self-decisions): 이번 사이클 신규 없음. cycle-01~14 의 26건 여전히 provisional.
- Blocked-on-Human (ledger): 변동 없음(3건).
- Structural Improvement Proposals: 없음 신규.
- Pending Human Decisions: 변동 없음.
- Emergent Next Capability: `FRONTIER-OPEN: 단축키 경로가 미검증이다 — package.json 이 keybindings 를 기여하고, 단축키로 부르면 인자가 없어 getSelectedFiles() 가 활성 편집기/보이는 편집기로 대상을 정하는 별도 분기를 탄다. 통합 테스트는 전부 uri 를 넘겨 호출하므로 이 분기는 한 번도 실행되지 않았다 [autonomous]`
- Roadmap Revisions: 없음.
- Next-Cycle Scope: 단축키 경로(`getSelectedFiles`) 검증 — 인자 없이 명령을 실행했을 때
  활성 편집기가 대상이 되는지, 활성 편집기가 없고 보이는 편집기만 있을 때 그쪽으로 넓히는지,
  아무 편집기도 없을 때 조용히 실패하지 않는지 고정한다.
