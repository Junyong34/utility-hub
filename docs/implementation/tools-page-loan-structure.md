# 대출 계산기 구조

`/tools/loan-calculator`의 진입점은 `app/(site)/tools/loan-calculator/page.tsx`다. 페이지가 카탈로그의 메타데이터·구조화 데이터·전환 메뉴를 조합하고 `LoanCalculatorPageClient`와 `LoanCalculatorFAQ`를 렌더링한다.

## 수정 위치

아래 경로는 `modules/tools/loan-calculator` 기준이다.

| 변경할 동작                   | 구현 위치                                                                                     |
| ----------------------------- | --------------------------------------------------------------------------------------------- |
| 대출과 중도상환수수료 탭      | `client/LoanCalculatorPageClient.tsx`                                                         |
| 원금·금리·기간·상환 방식 입력 | `client/useLoanCalculator.ts`, `ui/LoanInputForm.tsx`                                         |
| 원리금·총이자와 회차별 그래프 | `domain/loan-calculation.ts`, `domain/repayment-series.ts`, `client/LoanRepaymentCharts.tsx`  |
| 대출 조건 비교                | `domain/loan-scenario.ts`, `client/LoanScenarioSection.tsx`                                   |
| 중도상환수수료와 기준일       | `domain/prepayment-fee.ts`, `client/usePrepaymentCalculator.ts`, `ui/PrepaymentInputForm.tsx` |
| 공유 링크 해석·생성           | `domain/query-parsers.ts`의 `buildLoanShareUrl`, `buildPrepaymentShareUrl` 및 각 탭의 훅      |
| 공개 설명과 도움말            | `domain/manifest.ts`, `ui/LoanCalculatorFAQ.tsx`                                              |

## 변경 시 확인

- 다른 계산기가 쓰는 계산식은 `public.ts`를 통해 제공한다. [대출 계산기 스펙](../specs/tools/loan-calculator.md)과 [그래프·조건 비교 계획](../plans/2026-12-27-loan-calculator-charts-plan.md)에서 변경 의도를 확인한다.
- 금액을 입력한 탭의 초안과 공유 링크 미리보기를 구분한다. [계산기 입력값 공유](../specs/tools/calculator-input-sharing/README.md)에 따라 적용 전까지 수동 입력을 유지한다.
- 계산식은 `node --experimental-strip-types --test modules/tools/loan-calculator/domain/*.test.mjs`, 탭 전환과 공유는 `tests/e2e/tools/loan-calculator.spec.ts`와 `tests/e2e/tools/calculator-session.spec.ts`에서 검증한다.
