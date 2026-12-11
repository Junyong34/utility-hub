/** 금액 입력은 11자리(999억 원대)까지 받는다. */
export const MAX_AMOUNT = 99_999_999_999;
const AMOUNT_TEXT = /^\d{0,11}$/;
const RATE_TEXT = /^(?:\d{1,3}(?:\.\d{0,2})?)?$/;

/** 금액 입력칸에서 숫자만 남긴다. */
export function sanitizeAmountText(raw: string): string {
  return raw
    .replace(/\D/g, '')
    .replace(/^0+(?=\d)/, '')
    .slice(0, 11);
}

/** 전환율 입력칸에서 소수 둘째 자리까지의 숫자만 남긴다. */
export function sanitizeRateText(raw: string): string {
  const cleaned = raw.replace(/[^\d.]/g, '');
  return cleaned.match(/^\d{1,3}(?:\.\d{0,2})?/)?.[0] ?? '';
}

export function isAmountText(value: string): boolean {
  return AMOUNT_TEXT.test(value);
}

export function isRateText(value: string): boolean {
  return RATE_TEXT.test(value);
}

export function parseAmountText(value: string): number | null {
  return value === '' ? null : Number(value);
}

export function parseRateText(value: string): number | null {
  return value === '' ? null : Number(value);
}
