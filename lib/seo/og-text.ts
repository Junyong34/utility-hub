/**
 * OG 문구의 공백을 정리하고, OG용 Noto Sans KR 서브셋에 없는 `㎡`를
 * 글꼴이 지원하는 `m²`로 바꾼다.
 */
export function normalizeInlineText(value: string): string {
  return value.replaceAll('㎡', 'm²').replace(/\s+/g, ' ').trim();
}
