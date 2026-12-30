# 예금·적금 계산기 구조

공개 주소는 `/tools/savings-calculator`다. `app/(site)/tools/savings-calculator/page.tsx`에서 카탈로그와 `SavingsCalculatorPageClient`, `SavingsCalculatorFAQ`를 연결한다. 설명·키워드·구조화 데이터의 원본은 `modules/tools/savings-calculator/domain/manifest.ts`다.

## 입력부터 결과까지

`modules/tools/savings-calculator` 안에서 다음 경로를 확인한다.

| 구분        | 예금                                  | 적금                                      |
| ----------- | ------------------------------------- | ----------------------------------------- |
| 화면        | `client/DepositCalculatorSection.tsx` | `client/InstallmentCalculatorSection.tsx` |
| 입력 상태   | `client/useDepositCalculator.ts`      | `client/useInstallmentCalculator.ts`      |
| 입력 폼     | `ui/DepositInputForm.tsx`             | `ui/InstallmentInputForm.tsx`             |
| 결과        | `ui/DepositResultCard.tsx`            | `ui/InstallmentResultCard.tsx`            |
| 명시적 공유 | `buildDepositShareUrl`                | `buildInstallmentShareUrl`                |

- 예금 원금과 적금 월 납입액은 의미가 다르다. 예금과 적금의 금액·기간·이자·세금 계산은 `domain/savings-calculation.ts`, 숫자 편집은 `domain/numeric-input.ts`를 먼저 본다.
- `domain/query-parsers.ts`는 예금·적금별 파라미터와 공유 링크를 정의한다. 두 탭의 초안과 링크 미리보기는 [입력값 연결표](../specs/tools/calculator-input-sharing/field-mapping.md)에 따라 구분한다.
- 목록·검색·사이트맵에 관한 변경은 [도구 등록 가이드](./create-tools-page.md)를 따른다.

## 검증

`node --experimental-strip-types --test modules/tools/savings-calculator/domain/*.test.mjs`로 계산과 공유 링크를 검사한다. 화면은 `tests/e2e/tools/savings-calculator.spec.ts`, 다른 계산기와의 입력 연결은 `tests/e2e/tools/calculator-session.spec.ts`에서 확인한다.
