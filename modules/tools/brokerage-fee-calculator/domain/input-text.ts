/** 금액 입력은 11자리(999억 원대)까지 받는다. */
export const MAX_AMOUNT = 99_999_999_999;
const AMOUNT_TEXT = /^\d{0,11}$/;

/** 금액 입력칸에서 숫자만 남긴다. */
export function sanitizeAmountText(raw: string): string {
  return raw
    .replace(/\D/g, '')
    .replace(/^0+(?=\d)/, '')
    .slice(0, 11);
}

export function isAmountText(value: string): boolean {
  return AMOUNT_TEXT.test(value);
}

export function parseAmountText(value: string): number | null {
  return value === '' ? null : Number(value);
}
