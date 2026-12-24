/** 화면의 cm·mm·kg 글자와 저장하는 정수 mm·g를 여기서만 바꾼다. */
export type LengthUnit = 'cm' | 'mm';

export type ParseFailure = 'required' | 'invalid-number' | 'out-of-range';
export type Parsed<T> =
  | { ok: true; value: T }
  | { ok: false; reason: ParseFailure };

export const MAX_LENGTH_MM = 10_000;
export const MAX_WEIGHT_GRAMS = 10_000_000;

const FRACTION_DIGITS: Record<LengthUnit, number> = { cm: 1, mm: 0 };

function fail(reason: ParseFailure): { ok: false; reason: ParseFailure } {
  return { ok: false, reason };
}

/** 부동소수 오차 없이 `text × 10^digits`를 정수로 읽는다. */
function parseScaled(text: string, digits: number): number | null {
  const plain = text.replace(/^\d{1,3}(,\d{3})+(?=\.|$)/, match =>
    match.replaceAll(',', '')
  );
  const match = /^(\d+)(?:\.(\d+))?$/.exec(plain);
  if (!match) return null;
  const fraction = match[2] ?? '';
  if (fraction.length > digits) return null;
  return Number(match[1] + fraction.padEnd(digits, '0'));
}

function formatScaled(value: number, digits: number): string {
  if (digits === 0) return String(value);
  const text = String(value).padStart(digits + 1, '0');
  const fraction = text.slice(-digits).replace(/0+$/, '');
  return text.slice(0, -digits) + (fraction ? `.${fraction}` : '');
}

function parseInRange(
  text: string,
  digits: number,
  min: number,
  max: number
): Parsed<number> {
  const trimmed = text.trim();
  if (trimmed === '') return fail('required');
  const value = parseScaled(trimmed, digits);
  if (value === null) return fail('invalid-number');
  if (value < min || value > max) return fail('out-of-range');
  return { ok: true, value };
}

export function parseLength(
  text: string,
  unit: LengthUnit,
  min = 1
): Parsed<number> {
  return parseInRange(text, FRACTION_DIGITS[unit], min, MAX_LENGTH_MM);
}

export function formatLengthInput(mm: number, unit: LengthUnit): string {
  return formatScaled(mm, FRACTION_DIGITS[unit]);
}

/** 고치는 중인 잘못된 글자는 그대로 둔다. */
export function convertLengthText(
  text: string,
  from: LengthUnit,
  to: LengthUnit
): string {
  if (from === to) return text;
  const value = parseScaled(text.trim(), FRACTION_DIGITS[from]);
  return value === null ? text : formatLengthInput(value, to);
}

/** kg 글자를 g로 읽는다. 빈칸은 미상이다. */
export function parseWeight(text: string): Parsed<number | null> {
  if (text.trim() === '') return { ok: true, value: null };
  return parseInRange(text, 3, 1, MAX_WEIGHT_GRAMS);
}

export function formatWeightInput(grams: number | null): string {
  return grams === null ? '' : formatScaled(grams, 3);
}

export function parseQuantity(
  text: string,
  { min, max }: { min: number; max: number }
): Parsed<number> {
  return parseInRange(text, 0, min, max);
}
