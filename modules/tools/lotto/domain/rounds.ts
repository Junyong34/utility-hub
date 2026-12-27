const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;
const FIRST_DRAW_DAY = Date.UTC(2002, 11, 7);
/** 추첨 방송은 한국 시각 토요일 저녁이다. */
const FIRST_DRAW_AT = Date.parse('2002-12-07T20:35:00+09:00');

/** 회차의 추첨일(YYYY-MM-DD). 1회부터 매주 토요일에 빠짐없이 추첨했다. */
export function getLottoDrawDate(round: number): string {
  return new Date(FIRST_DRAW_DAY + (round - 1) * WEEK_MS)
    .toISOString()
    .slice(0, 10);
}

/** 해당 시각까지 추첨한 마지막 회차 */
export function getLatestDrawnRound(now: Date): number {
  return Math.floor((now.getTime() - FIRST_DRAW_AT) / WEEK_MS) + 1;
}
