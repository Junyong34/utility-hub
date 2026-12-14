# 문서 이동 맵

이 문서는 2026-07-13 문서 taxonomy 정리 및 2026-12-14 문서 정리 이력을 기록합니다. 문서의 내용과 제품 계약은 유지하고, 스펙·계획·구현·테스트 목적을 경로에 드러내는 것이 원칙입니다.

## 분류 원칙

- 제품 요구사항과 설계 기준은 `docs/specs`가 소유합니다.
- 날짜 기반 실행 단위는 `docs/plans`가 소유합니다.
- 구현 방법과 페이지 구조는 `docs/implementation`이 소유합니다.
- 테스트 전략과 수동 시나리오는 `docs/testing`이 소유합니다.
- 장기 참조 자료는 `docs/reference`가 소유합니다.

## 2026-12-14 계산기 입력값 공유 스펙 이관 및 구 문서 정리

- 기획 페이지 세 개를 저장소의 [계산기 입력값 공유 스펙](../specs/tools/calculator-input-sharing/README.md)으로 옮겼다. [입력 필드 연결표](../specs/tools/calculator-input-sharing/field-mapping.md)와 [구현 순서와 검증 기준](../specs/tools/calculator-input-sharing/implementation-and-verification.md)은 같은 스펙의 부속 문서로 관리한다.
- 완료된 실행 계획, 과거 육아 리브랜딩 설계 초안·장소 리서치(`docs/research`), 초기 MVP 아카이브(`docs/archive`) 및 임시 와이어프레임(`.kombai`)은 정리해 제거했다.

## 유지 중인 이관 결과 (Old → New)

### Specs

| 이전 경로                               | Canonical 경로                                                           |
| --------------------------------------- | ------------------------------------------------------------------------ |
| `app/tools/loan-calculator/loan-prd.md` | [docs/specs/tools/loan-calculator.md](../specs/tools/loan-calculator.md) |
| `app/tools/pomodoro/pomodoro-prd.md`    | [docs/specs/tools/pomodoro.md](../specs/tools/pomodoro.md)               |

### Implementation

| 이전 경로                                      | Canonical 경로                                                                                         |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `docs/app-page/blog-page-structure.md`         | [docs/implementation/blog-page-structure.md](../implementation/blog-page-structure.md)                 |
| `docs/app-page/create-tools-page.md`           | [docs/implementation/create-tools-page.md](../implementation/create-tools-page.md)                     |
| `docs/app-page/tools-page-loan-structure.md`   | [docs/implementation/tools-page-loan-structure.md](../implementation/tools-page-loan-structure.md)     |
| `docs/app-page/tools-page-lotto-structure.md`  | [docs/implementation/tools-page-lotto-structure.md](../implementation/tools-page-lotto-structure.md)   |
| `docs/app-page/tools-page-saving-structure.md` | [docs/implementation/tools-page-saving-structure.md](../implementation/tools-page-saving-structure.md) |

### Testing

| 이전 경로                                  | Canonical 경로                                                 |
| ------------------------------------------ | -------------------------------------------------------------- |
| `app/tools/pomodoro/pomodoro-test-plan.md` | [docs/testing/tools/pomodoro.md](../testing/tools/pomodoro.md) |

## 결론

문서의 최신 위치는 [문서 인덱스](../README.md)와 이 문서를 기준으로 확인합니다.
