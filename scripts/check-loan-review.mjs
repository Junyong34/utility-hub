import {
  LATEST_DSR_POLICY,
  getKstIsoDate,
} from '../modules/tools/dsr-calculator/public.ts';
import { MORTGAGE_LIMIT_POLICY } from '../modules/tools/mortgage-limit-calculator/public.ts';

const today = getKstIsoDate();
const reviewDates = [
  ['스트레스 DSR 기준 종료일', LATEST_DSR_POLICY.effectiveTo],
  ['담보 비율과 총액 상한 재검토일', MORTGAGE_LIMIT_POLICY.reviewBy],
];
for (const [label, date] of reviewDates) {
  const days = (Date.parse(date) - Date.parse(today)) / 86400000;
  if (days <= 14)
    console.warn(
      `::warning::${label} ${date} · ${today} 기준 공식 원문과 다음 적용 기간을 확인해 주세요.`
    );
}
