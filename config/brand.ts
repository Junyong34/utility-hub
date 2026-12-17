/**
 * Zento 로고 "지붕 Z"의 단일 원본.
 * 헤더 로고, 파비콘·앱 아이콘, OG 이미지가 모두 이 도형을 쓴다.
 * 값을 바꾸면 `pnpm generate-brand`로 정적 파일을 다시 만든다.
 */
export const BRAND_ASSET_VERSION = '20261217';

export const BRAND_MARK = {
  viewBox: '0 0 64 64',
  size: 64,
  cornerRadius: 15,
  path: 'M32 10L52 22V29L28 44H52V53H12V45L36 30H12V22Z',
  strokeWidth: 2,
  /** 16px 격자(4단위)에 가로 획을 맞춘 파비콘 전용 도형 */
  smallPath: 'M32 8L56 20V28L28 44H56V52H8V44L36 28H8V20Z',
  background: '#ff6a00',
  foreground: '#fffaf0',
} as const;

interface BrandMarkSvgOptions {
  /** 16px용 픽셀 정렬 도형 사용 */
  small?: boolean;
  /** iOS처럼 플랫폼이 모서리를 직접 깎는 아이콘은 여백 없이 채운다 */
  fullBleed?: boolean;
}

export function createBrandMarkSvg({
  small = false,
  fullBleed = false,
}: BrandMarkSvgOptions = {}): string {
  const { size, background, foreground } = BRAND_MARK;
  const radius = fullBleed ? 0 : BRAND_MARK.cornerRadius;
  const glyph = small
    ? `<path d="${BRAND_MARK.smallPath}" fill="${foreground}"/>`
    : `<path d="${BRAND_MARK.path}" fill="${foreground}" stroke="${foreground}" stroke-width="${BRAND_MARK.strokeWidth}" stroke-linejoin="round"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${BRAND_MARK.viewBox}" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${radius}" fill="${background}"/>${glyph}</svg>`;
}

export function createBrandMarkDataUri(options?: BrandMarkSvgOptions): string {
  return `data:image/svg+xml,${encodeURIComponent(createBrandMarkSvg(options))}`;
}
