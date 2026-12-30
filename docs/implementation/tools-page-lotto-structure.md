# 로또 도구 구조

## 페이지와 데이터

| URL                          | `app/(site)/tools/lotto` 아래 파일 | 역할                                                                                                       |
| ---------------------------- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `/tools/lotto`               | `page.tsx`                         | 최신 회차 정보와 추천 화면, 안내·FAQ를 조합한다.                                                           |
| `/tools/lotto/stats`         | `stats/page.tsx`                   | 회차 통계를 보여 준다. 사이트맵에는 별도로 등록한다.                                                       |
| `/tools/lotto/round/[round]` | `round/[round]/page.tsx`           | `generateStaticParams`로 회차 경로를 만들고 없는 회차는 404로 처리한다. 개별 회차는 사이트맵에서 제외한다. |

- 메타데이터와 FAQ의 원본은 `modules/tools/lotto/domain/manifest.ts`다. 페이지가 `modules/tools/catalog`의 진입점을 통해 메타데이터, JSON-LD, 경로와 전환 메뉴를 조합한다.
- `pnpm update-lotto`는 `scripts/lotto/collect.mjs`를 실행한다. 당첨번호는 `lib/lotto/lotto_draws.json`, 1등 당첨 정보는 `data/lotto/first-prizes.json`에 저장한다. 자동 수집 일정은 `.github/workflows/update-lotto-draws.yml`에서 관리한다.
- `lib/lotto/round-data.ts`의 `getLottoRoundResults()`는 회차 내림차순으로 반환하고 `getLatestLottoRoundResult()`는 최신 한 회차를 반환한다.

## 추천과 공유

`components/lotto/LottoGenerator.tsx`에서 추천 화면으로 들어간다. `components/lotto/LottoRecommend/LottoRecommendProvider.tsx`가 추천 방식과 입력, 공유 상태를 관리하고 `hooks/useLotto.ts`가 생성 중 상태와 결과를 표시한다.

- `lib/lotto/generator.ts`는 무작위·슬롯, 통계, 날짜·MBTI 기반 시드, 행운 번호 생성을 연결한다. 통계 전략은 `lib/lotto/algorithms`, 가중치 추첨과 게임 간 중복 방지는 `modules/tools/lotto/domain/draw.ts`에 있다.
- `lib/lotto/types/recommendation.ts`가 모드와 기본값을 정한다. `LottoRecommendProvider`가 `mode`, `count`, `numbers`를 읽고 `lib/lotto/recommendation-spec.ts`의 검증·직렬화 함수를 사용한다. 기본값은 `stats`와 5게임이다. 게임마다 1~45 사이의 서로 다른 숫자 6개를 쉼표로 연결하고 여러 게임은 `|`로 구분한다.
- 링크에는 모드·게임 수·결과 번호가 들어간다. 통계 전략, 입력 날짜, MBTI, 행운 번호는 복원하지 않는다. 주간 추천은 `localStorage`의 `lotto-weekly-pick`에 보관한다.
- `lotto_generate`와 `lotto_share` 이벤트에 뽑은 번호나 입력 날짜, MBTI, 행운 번호를 싣지 않는다. 공유 링크로 불러온 결과는 새 생성으로 집계하지 않는다.

## 검증과 후속 작업

[재방문 계획](../plans/2026-12-27-lotto-recommend-engagement-plan.md)에서 예정한 당첨 확인은 `calculateRank`를 사용한다. 변경 시 `modules/tools/lotto/domain/*.test.mjs`, `tests/integration/lotto`, `tests/e2e/tools/lotto.spec.ts`와 공개 계약을 확인한다.
