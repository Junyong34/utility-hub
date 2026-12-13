/**
 * Zento Warm Editorial OG 테마 토큰 (DESIGN.md 기준)
 *
 * 색상, 프리셋, 카테고리-톤 매핑을 중앙에서 관리한다.
 */

/* ── Base Colors (DESIGN.md Warm Editorial) ── */
export const OG_COLORS = {
  'cream-50': '#FFFDF8',
  surface: '#FAF7EF',
  'cream-100': '#FFF8E7',
  'cream-200': '#FFF2CD',
  'cream-300': '#F3D997',
  'sun-bg': '#FFFBEC',
  'orange-500': '#FF6A00',
  'primary-deep': '#C94B00',
  'orange-700': '#F47B20',
  'orange-900': '#A83A08',
  'sun-300': '#FFD58A',
  'sun-500': '#FFB238',
  'yellow-500': '#FFD21F',
  'ink-900': '#211712',
  'ink-tint': '#33231A',
  'slate-600': '#695C4C',
  'on-primary': '#FFFAF0',
  'surface-code': '#17120F',
  'line-200': '#EEE3CF',
  'beige-deep': '#DFC99E',
} as const;

export type OgColorToken = keyof typeof OG_COLORS;

/* ── Theme Preset ── */
export interface OgThemePreset {
  name: string;
  bg: string;
  accent: string;
  labelBg: string;
  labelText: string;
  titleColor: string;
  descColor: string;
  footerColor: string;
  footerDotColor: string;
  barColor: string;
}

export const OG_THEME_PRESETS: Record<string, OgThemePreset> = {
  cream: {
    name: '크림',
    bg: OG_COLORS.surface,
    accent: OG_COLORS['orange-500'],
    labelBg: OG_COLORS['primary-deep'],
    labelText: OG_COLORS['on-primary'],
    titleColor: OG_COLORS['ink-900'],
    descColor: OG_COLORS['slate-600'],
    footerColor: OG_COLORS['slate-600'],
    footerDotColor: OG_COLORS['orange-500'],
    barColor: OG_COLORS['orange-500'],
  },
  mint: {
    name: '크림 소프트',
    bg: OG_COLORS['cream-100'],
    accent: OG_COLORS['orange-700'],
    labelBg: OG_COLORS['ink-900'],
    labelText: OG_COLORS['on-primary'],
    titleColor: OG_COLORS['ink-900'],
    descColor: OG_COLORS['slate-600'],
    footerColor: OG_COLORS['slate-600'],
    footerDotColor: OG_COLORS['orange-700'],
    barColor: OG_COLORS['orange-700'],
  },
  sky: {
    name: '선셋 라이트',
    bg: OG_COLORS['cream-200'],
    accent: OG_COLORS['orange-700'],
    labelBg: OG_COLORS['ink-900'],
    labelText: OG_COLORS['on-primary'],
    titleColor: OG_COLORS['ink-900'],
    descColor: OG_COLORS['slate-600'],
    footerColor: OG_COLORS['slate-600'],
    footerDotColor: OG_COLORS['orange-500'],
    barColor: OG_COLORS['orange-700'],
  },
  sun: {
    name: '선',
    bg: OG_COLORS['cream-100'],
    accent: OG_COLORS['orange-500'],
    labelBg: OG_COLORS['primary-deep'],
    labelText: OG_COLORS['on-primary'],
    titleColor: OG_COLORS['ink-900'],
    descColor: OG_COLORS['slate-600'],
    footerColor: OG_COLORS['slate-600'],
    footerDotColor: OG_COLORS['orange-500'],
    barColor: OG_COLORS['orange-500'],
  },
  peach: {
    name: '오렌지 크림',
    bg: OG_COLORS['cream-200'],
    accent: OG_COLORS['orange-900'],
    labelBg: OG_COLORS['orange-900'],
    labelText: OG_COLORS['on-primary'],
    titleColor: OG_COLORS['ink-900'],
    descColor: OG_COLORS['ink-tint'],
    footerColor: OG_COLORS['ink-tint'],
    footerDotColor: OG_COLORS['orange-900'],
    barColor: OG_COLORS['orange-900'],
  },
  /** 다크 테마 (Warm Espresso) */
  dark: {
    name: '다크',
    bg: OG_COLORS['surface-code'],
    accent: OG_COLORS['orange-500'],
    labelBg: OG_COLORS['primary-deep'],
    labelText: OG_COLORS['on-primary'],
    titleColor: OG_COLORS['on-primary'],
    descColor: OG_COLORS['line-200'],
    footerColor: OG_COLORS['beige-deep'],
    footerDotColor: OG_COLORS['orange-500'],
    barColor: OG_COLORS['orange-500'],
  },
} as const;

export const DEFAULT_THEME_PRESET = 'cream';

/* ── Layout Variant ── */
export type OgLayoutVariant = 'play-card' | 'tool-card' | 'custom-studio';

/* ── Category → Theme 매핑 ── */
export const BLOG_CATEGORY_THEME_MAP: Record<string, string> = {
  investment: 'sun',
  parking: 'cream',
  consumer: 'mint',
  benefits: 'mint',
  parenting: 'cream',
  places: 'sky',
  lotto: 'peach',
  'ai-image-creator': 'sky',
};

export const TOOL_CATEGORY_THEME_MAP: Record<string, string> = {
  calculator: 'sun',
  generator: 'peach',
  converter: 'sky',
  utility: 'cream',
  other: 'mint',
};

/* ── Helpers ── */
export function resolveThemePreset(presetName?: string): OgThemePreset {
  if (!presetName) return OG_THEME_PRESETS[DEFAULT_THEME_PRESET];
  return OG_THEME_PRESETS[presetName] ?? OG_THEME_PRESETS[DEFAULT_THEME_PRESET];
}

export function resolveBlogCategoryPresetName(categorySlug: string): string {
  return BLOG_CATEGORY_THEME_MAP[categorySlug] ?? DEFAULT_THEME_PRESET;
}

export function resolveBlogCategoryTheme(categorySlug: string): OgThemePreset {
  return resolveThemePreset(resolveBlogCategoryPresetName(categorySlug));
}
