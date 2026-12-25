import type { ItemSize, WeightSummary } from '../../domain/types.ts';

const MM3_PER_M3 = 1_000_000_000;

function formatNumber(value: number, digits: number): string {
  return value.toLocaleString('ko-KR', { maximumFractionDigits: digits });
}

export function formatVolume(mm3: number): string {
  const m3 = mm3 / MM3_PER_M3;
  return m3 > 0 && m3 < 0.005 ? '0.01㎥ 미만' : `${formatNumber(m3, 2)}㎥`;
}

export function formatVolumeDifference(from: number, to: number): string {
  if (from === to) return '차이 없음';
  return `${formatVolume(Math.abs(from - to))} ${to < from ? '줄어요' : '늘어요'}`;
}

export function formatPercent(used: number, total: number): string {
  const percent = total > 0 ? (used / total) * 100 : 0;
  if (percent > 0 && percent < 0.05) return '0.1% 미만';
  if (percent < 100 && percent >= 99.95) return '100% 미만';
  return `${formatNumber(percent, 1)}%`;
}

export function formatKg(grams: number): string {
  return `${formatNumber(grams / 1000, 3)}kg`;
}

export function formatWeight(weight: WeightSummary): string {
  const parts = [
    weight.knownGrams > 0 ? `확인 ${formatKg(weight.knownGrams)}` : '',
    weight.estimatedGrams > 0 ? `추정 ${formatKg(weight.estimatedGrams)}` : '',
    weight.unknownCount > 0 ? `${weight.unknownCount}개 무게 미확인` : '',
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(' · ') : '0kg';
}

export function formatMm(mm: number): string {
  return `${formatNumber(mm, 0)}mm`;
}

/** 10mm 미만은 mm, 정cm는 정수 cm, 소수 cm는 mm를 병기한다. */
export function formatDimension(mm: number): string {
  if (mm < 10) return formatMm(mm);
  if (mm % 10 === 0) return `${formatNumber(mm / 10, 0)}cm`;
  return `${formatNumber(mm / 10, 1)}cm (${formatMm(mm)})`;
}

/** 초과 길이는 10mm 미만은 mm, 이상은 cm로 간결하게 표시한다. */
export function formatExcess(mm: number): string {
  if (mm < 10) return formatMm(mm);
  return `${formatNumber(mm / 10, 1)}cm`;
}

export function formatDimensions(...mm: number[]): string {
  return `${mm.map(value => formatNumber(value / 10, 1)).join(' × ')}cm`;
}

export function formatSize(size: ItemSize): string {
  return formatDimensions(size.widthMm, size.depthMm, size.heightMm);
}

/** 받침에 맞는 조사를 붙인다. 한글로 끝나지 않으면 둘 다 쓴다. */
export function withParticle(
  text: string,
  afterFinal: string,
  afterVowel: string
): string {
  return `${text}${getParticle(text, afterFinal, afterVowel)}`;
}

/** 이름과 조사 사이에 괄호를 넣을 때 조사만 고른다. */
export function getParticle(
  text: string,
  afterFinal: string,
  afterVowel: string
): string {
  const code = text.charCodeAt(text.length - 1) - 0xac00;
  if (!(code >= 0 && code <= 11_171)) return `${afterFinal}(${afterVowel})`;
  return code % 28 === 0 ? afterVowel : afterFinal;
}
