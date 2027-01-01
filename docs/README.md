# Zento 문서 지도

문서는 기술 종류가 아니라 사용 목적에 따라 찾고 저장합니다. 새 문서를 만들기 전에 아래 표에서 canonical 위치를 먼저 선택하고, 기존 문서를 인용할 때는 이 인덱스의 현재 경로를 사용합니다.

## 문서 분류 기준

| 위치                  | 목적                                     | 대표 진입점                                                                                  |
| --------------------- | ---------------------------------------- | -------------------------------------------------------------------------------------------- |
| `docs/architecture`   | 프로젝트 지도, 모듈 경계, 공개 계약, ADR | [프로젝트 맵](./architecture/project-map.md)                                                 |
| `docs/specs`          | 제품 요구사항과 설계 기준                | [계산기 입력값 공유 스펙](./specs/tools/calculator-input-sharing/README.md)                  |
| `docs/plans`          | 날짜 기반 실행 계획                      | [Zento 주거비·생활 도구 전환 계획](./plans/2026-12-10-zento-housing-cost-transition-plan.md) |
| `docs/implementation` | 페이지·모듈 구현 방법                    | [신규 도구 페이지 가이드](./implementation/create-tools-page.md)                             |
| `docs/reference`      | 자주 바뀌지 않는 장기 참조 자료          | [은행·금융기관 기호 참고](./reference/bank-symbols.md)                                       |

## Architecture

- [프로젝트 맵](./architecture/project-map.md): URL과 현재·목표 코드 소유 위치
- [모듈 경계](./architecture/module-boundaries.md): 허용 import와 공개 entry 규칙
- [공공데이터 API 통신과 아파트 조회 구조](./architecture/public-data-api.md) — API 등록부, 제공처별 어댑터, 수집·조회 분리 및 변경 절차
- [공개 계약 매트릭스](./architecture/public-contract-matrix.md): URL, API, SEO, 상태 계약
- [마이그레이션 원장](./architecture/migration-ledger.md): legacy 경로와 facade 제거 증거

## Specs

### 제품·SEO

- [아파트 지도 검색과 매수 자금 리포트 스펙](./specs/2026-12-15-apartment-search-and-report-spec.md)
- [Zento SEO 감사 및 최적화 스펙](./specs/2026-12-13-zento-seo-audit-and-optimization-spec.md)

### 도구

- [3D 이삿짐 톤수 계산기 상세 스펙](./specs/tools/moving-truck-calculator.md)
  - [차량·품목 규격과 출처](./specs/tools/moving-truck-data-sources.md)
  - [이삿짐 3D 에셋 목록](./specs/tools/moving-truck-asset-catalog.md): 품목·박스의 3D 모양과 색상을 추가하거나 바꿀 때
  - [3D 이삿짐 톤수 계산기 화면 스펙](./specs/tools/moving-truck-calculator-screen.md): 화면을 고칠 때 볼 구조, 상태, 변경 위치
- [계산기 간 입력값 공유와 전체 초기화](./specs/tools/calculator-input-sharing/README.md)
  - [계산기별 입력 필드 연결표](./specs/tools/calculator-input-sharing/field-mapping.md)
  - [구현 순서와 검증 기준](./specs/tools/calculator-input-sharing/implementation-and-verification.md)
- [대출 계산기 PRD](./specs/tools/loan-calculator.md)

## Plans

상태는 2027-01-01에 코드와 대조했다.

### 진행 중이거나 남은 일이 있는 계획

**서비스 전체**

- [Zento 주거비·생활 도구 전환 계획](./plans/2026-12-10-zento-housing-cost-transition-plan.md): 시장 지표, 금리 화면과 플래너 정식 공개가 남음
- [2027년 기준 갱신 계획](./plans/2026-12-27-policy-2027-update-plan.md): 도구별 반영 상태, 시행령 대기 항목, 정책 재확인 일정
- [주택담보대출 금리 데이터 파이프라인](./plans/2026-12-10-mortgage-rate-data-pipeline.md): ECOS 키 등록과 금융채 공급이 남음
- [첫 로딩·첫 클릭 속도 개선 계획](./plans/2026-12-11-first-click-performance-plan.md): 함수 리전 확인과 차트 두 개 분리가 남음

**홈·매수 과정**

- [아파트 매수 순서와 비용 관계도 설계](./plans/2026-12-31-apartment-buying-journey-plan.md): 시범 공개 중인 `/home-buying/guide`의 구조와 정식 공개 조건
- [젠토 메뉴와 홈 히어로 재설계 리포트](./plans/2026-12-31-zento-navigation-review.md): 매매 비용 화면 역할, 모바일 홈 탭, GA4 비교가 남음
- [첫 아파트 매매를 위한 대출 한도 안내와 정책 관리 계획](./plans/2026-12-25-home-buying-loan-guidance-plan.md): 정책 갱신 방법, 초보자 검증이 남음

**아파트 탐색·리포트**

- [아파트 지도 검색과 매수 자금 리포트 구현 계획·API 신청표](./plans/2026-12-15-apartment-search-and-report-plan.md): A10 공개 검증이 남음
- [아파트 탐색 경기도 확대 계획](./plans/2026-12-17-apartment-gyeonggi-expansion-plan.md): G3 15곳이 남음
- [아파트 탐색 지도 중심 화면 개편 계획](./plans/2026-12-16-apartment-map-first-redesign-plan.md): 마커 묶음, 필터 저장, 상세 Drawer가 남음

**검색 노출·블로그**

- [Zento 검색 색인·검색 결과 점검과 구현 계획](./plans/2026-12-22-zento-seo-audit-and-implementation-plan.md): 배포 후 측정이 남음
- [Zento Google 파비콘과 아파트 매매 계산기 검색 개선 계획](./plans/2026-12-23-zento-google-favicon-and-purchase-calculator-plan.md): 제목·H1 변경과 관찰이 남음
- [이삿짐 톤수 계산기 검색 노출 개선 계획](./plans/2026-12-25-moving-truck-calculator-seo-plan.md): 배포 후 측정이 남음
- [블로그 목록 썸네일 제작 기준과 클릭률 검증 계획](./plans/2026-12-27-blog-list-thumbnails-plan.md): 클릭률 비교가 남음

**도구·게임**

- [이삿짐 톤수 계산기 유지보수·사용성 개선 계획](./plans/2026-12-25-moving-truck-maintainability-and-desktop-ux-plan.md): 4~6단계와 다른 이삿짐 계획에서 옮긴 남은 일
- [로또 번호 추천 재미·재방문 개선 계획](./plans/2026-12-27-lotto-recommend-engagement-plan.md): 1~3단계가 남음
- [3D 인형뽑기 게임 구현 계획](./plans/2026-12-29-claw-machine-game-plan.md)
  - [젠토뽑기 가게 계획](./plans/2026-12-30-zento-claw-shop-plan.md)
  - [인형뽑기 퀘스트와 저장 계획](./plans/2027-01-01-claw-machine-quest-plan.md)
  - [3D 인형뽑기 검색 유입 계획](./plans/2026-12-29-claw-machine-game-seo-plan.md)

### 구현을 마쳤지만 근거로 보존하는 계획

- [전세와 매매 비용 비교 도구 계획](./plans/2026-12-27-jeonse-vs-purchase-calculator-plan.md): 계산 테스트의 검산 예시와 가정의 근거
- [주담대 갈아타기 계산기 계획](./plans/2026-12-27-mortgage-refinance-calculator-plan.md): 계산 테스트의 검산 예시와 수수료 기준의 근거
- [아파트 데이터·매수 적합성 타당성 조사](./plans/2026-12-15-apartment-purchase-feasibility.md): 리포트 검증 사례와 매물 제휴 조사

## Implementation

- [블로그 페이지 구조](./implementation/blog-page-structure.md)
- [신규 도구 페이지 생성](./implementation/create-tools-page.md)
- [대출 계산기 구조](./implementation/tools-page-loan-structure.md)
- [로또 도구 구조](./implementation/tools-page-lotto-structure.md)
- [예금·적금 계산기 구조](./implementation/tools-page-saving-structure.md)

## Testing

테스트 코드 위치는 성격에 따라 나눕니다.

- 순수 unit/regression: 소스 옆 `*.test.mjs` 또는 `*.test.ts`
- 파일시스템·외부 경계: `tests/integration/<domain>`
- 핵심 사용자 여정: `tests/e2e/<domain>`
- 실제 네트워크·비용 의존: `tests/live/<domain>`
- 저장소 구조·공개 계약: `tests/architecture`, `tests/contracts`

## Reference & Tools

- [은행·금융기관 기호 참고](./reference/bank-symbols.md)
- [Breadcrumb·콘텐츠 유지보수 가이드](./breadcrumb-and-content-maintenance-guide.md)
- [로또 데이터 분석 스펙](./tools/lotto/algorithms/data-analysis-spec.md)
- [로또 AI 통계 알고리즘](./tools/lotto/algorithms/ai-statistical-algorithm.md)
- [로또 확률 전략](./tools/lotto/algorithms/probability-strategies.md)

## 작성 규칙

1. 제품이 무엇을 해야 하는지는 `specs`, 언제·어떻게 실행할지는 `plans`에 둡니다.
2. 재사용 가능한 구현 방법은 `implementation`에 둡니다. 검증 결과는 계획이나 변경 이력에 적고 화면 캡처는 저장소에 남기지 않습니다.
3. 완료·폐기된 일회성 계획서나 초안은 지웁니다. 남은 일은 진행 중인 계획으로 옮기고, 코드나 테스트가 근거로 가리키는 문서만 보존합니다.
4. 라우트 디렉터리에는 PRD나 테스트 계획을 두지 않습니다.
5. 문서를 이동·정리하면 같은 변경에서 incoming/outgoing 상대 링크, `README.md`, `AGENTS.md`를 갱신합니다.

## 결론

새 문서는 목적별 canonical 위치에 추가하고, 현재 경로를 확인할 때는 이 인덱스를 기준으로 사용합니다.
