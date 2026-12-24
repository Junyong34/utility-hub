# 이삿짐 톤수 계산기 병렬 작업 안내

2026-12-24 · [상세 스펙](../../specs/tools/moving-truck-calculator.md) · [전체 개발 계획](../2026-12-24-moving-truck-calculator-plan.md)

여러 AI가 동시에 일할 수 있도록 전체 계획을 나눈 문서다. 제품 동작은 스펙, 세부 체크리스트는 전체 계획이 기준이다. 이 폴더의 문서는 **누가 어떤 파일을 맡고, 무엇을 받아 무엇을 넘기는지**를 정한다.

## 진행 순서

```text
00 공통 기반 ─┬─ 01 기준 데이터 ──┐
              ├─ 02 입력 변환 ────┤
              ├─ 03 적재 계산 ────┼─ 07 통합·출시 검증
              ├─ 04 화면 ─────────┤
              ├─ 05 3D 장면 ──────┤
              └─ 06 안내·검색 문구 ┘
```

| 문서                                              | 전체 계획 | 시작 조건                | 단독으로 확인할 결과                    |
| ------------------------------------------------- | --------- | ------------------------ | --------------------------------------- |
| [00 공통 기반](./00-foundation.md)                | A 일부    | 없음. **혼자 먼저 진행** | 타입과 가상 자료가 컴파일된다.          |
| [01 기준 데이터](./01-reference-data.md)          | A         | 00                       | 차량·품목·추정값마다 근거가 있다.       |
| [02 입력 변환](./02-inventory.md)                 | B         | 00                       | T06·T10과 T11의 변환 부분 통과          |
| [03 적재 계산](./03-packing-engine.md)            | C         | 00                       | T01~T07·T12~T15의 계산 부분 통과        |
| [04 입력·결과 화면](./04-calculator-ui.md)        | D         | 00                       | 가짜 계산 결과로 선택·비교·복원이 된다. |
| [05 3D 장면](./05-truck-scene.md)                 | E 일부    | 00                       | 고정된 배치 결과를 그대로 그린다.       |
| [06 안내·검색 문구](./06-content-and-manifest.md) | F 일부    | 00                       | manifest와 안내 문구가 타입에 맞는다.   |
| [07 통합·출시 검증](./07-integration.md)          | E·F·G     | 01~06                    | 실제 페이지에서 전체 흐름이 동작한다.   |

- 01~06은 서로의 완료를 기다리지 않는다. 다른 작업의 결과가 필요하면 00의 가상 자료를 쓴다.
- AI가 적다면 **03 → 04 → 05** 순으로 우선 배정한다. 02와 06은 비교적 작아 한 AI가 이어서 맡아도 된다.
- Tripo 에셋 시험은 05의 장면이 필요하고 크레딧 승인이 있어야 하므로 병렬 작업에 넣지 않는다. 07 뒤에 전체 계획 E-2로 진행한다.

## 파일 소유권

`M`은 `modules/tools/moving-truck-calculator`다. 표에 적힌 담당만 해당 파일을 만들거나 고친다.

| 담당 | 파일                                                                                                                                                                                                                                      |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 00   | `M/domain/types.ts`, `M/domain/test-fixtures.ts`, `M/client/contracts.ts`, `modules/calculator-session/domain/schema.ts`                                                                                                                  |
| 01   | `M/domain/{vehicles,items,estimates,data}.ts`, `docs/specs/tools/moving-truck-data-sources.md`                                                                                                                                            |
| 02   | `M/domain/{inventory,inventory-draft}.ts`와 같은 이름의 `.test.mjs`                                                                                                                                                                       |
| 03   | `M/domain/{estimate,packing,validate-layout}.ts`와 같은 이름의 `.test.mjs`                                                                                                                                                                |
| 04   | `M/client/MovingTruckForm.tsx`, `M/client/form/**`, `M/ui/calculator/**`                                                                                                                                                                  |
| 05   | `M/client/scene/**`, `package.json`, `pnpm-lock.yaml`                                                                                                                                                                                     |
| 06   | `M/domain/manifest.ts`, `M/ui/MovingTruckGuide.tsx`                                                                                                                                                                                       |
| 07   | `M/{public,client,ui}.ts`, `M/client/packing.worker.ts`, `M/client/estimate-runner.ts`, `M/client/MovingTruckCalculator.tsx`, `app/**`, `modules/tools/catalog/**`, `tests/**`, `AGENTS.md`, 이 표에 없는 `docs/**`, `rules/changelog.md` |

07은 01~06을 합친 뒤에는 연결에 필요한 범위에서 앞 작업의 파일도 고칠 수 있다.

## 모든 작업의 규칙

1. **기준 커밋을 맞춘다.** 이 문서들과 00의 결과가 커밋된 뒤, 01~06은 모두 같은 커밋에서 각자의 worktree와 브랜치를 만든다. 커밋되지 않은 문서는 새 worktree에 나타나지 않는다.
2. **소유한 파일만 바꾼다.** 다른 파일의 수정이 필요하면 직접 고치지 말고 완료 보고에 남긴다.
3. **공통 타입을 혼자 바꾸지 않는다.** 부족한 점을 찾으면 멈추고 필요한 필드, 이유, 영향받는 작업을 사용자에게 알린다. 합의한 변경은 00의 담당이 기준 브랜치에 넣고 모두가 받는다. 다른 작업과 관계없는 타입은 자기 파일 안에 둔다.
4. **아직 없는 파일을 import하지 않는다.** 01~06은 `types.ts`, `contracts.ts`, `test-fixtures.ts`와 저장소의 기존 공개 진입점만 사용한다. `test-fixtures.ts`는 테스트와 임시 확인 화면에서만 import한다.
5. **공개하지 않는다.** 01~06은 `app/**`에 경로를 커밋하거나 카탈로그에 등록하지 않는다. 화면 확인용 임시 경로는 커밋 전에 지운다.
6. **저장소 규칙을 따른다.** 시작 전에 `AGENTS.md`와 [모듈 경계](../../architecture/module-boundaries.md)를 읽는다. 실패하는 테스트를 먼저 쓰고 내부 함수는 mock하지 않는다. push와 PR 생성은 사용자가 요청할 때만 한다.

| 작업       | 권장 브랜치                                                                     |
| ---------- | ------------------------------------------------------------------------------- |
| 기준·00·07 | `feat/moving-truck`                                                             |
| 01~06      | `feat/moving-truck-data`, `-inventory`, `-packing`, `-ui`, `-scene`, `-content` |

## 완료 보고 양식

```text
작업: 03 적재 계산
브랜치와 커밋:
완료한 항목:
실행한 명령과 결과:
확인하지 못한 항목:
다른 작업에 필요한 변경:
```

01~06은 공통으로 `pnpm type-check`, `pnpm lint:check`, `pnpm test:architecture`와 자기 테스트를 실행하고, 바꾼 파일의 서식을 Prettier로 확인한다. 시작할 때부터 있던 실패는 구분해 적는다.

## AI에게 전달할 문장

번호와 파일명만 바꿔 사용한다.

```text
docs/plans/2026-12-24-moving-truck-calculator/README.md와
docs/plans/2026-12-24-moving-truck-calculator/03-packing-engine.md를 읽고 03 작업만 진행해 줘.
소유한 파일만 수정하고 공통 타입은 바꾸지 마. 끝나면 네 브랜치에 커밋하고 README의 양식으로 보고해 줘.
push와 PR은 하지 마.
```

## 사용자가 할 일

- 00을 시작하기 전에 계획 문서를 커밋한다.
- 01과 별도로 이사업체 2~3곳에 배차 방식과 박스 적재 관행을 확인한다. AI가 대신 연락하지 않는다.
- 01~06의 보고를 확인한 뒤 07을 시작한다.
