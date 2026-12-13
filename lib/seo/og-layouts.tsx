/**
 * OG Image 레이아웃 변형 (Warm Editorial Utility v2)
 *
 * Takumi(@takumi-rs/image-response) 렌더러에서 사용하는 JSX 컴포넌트.
 * DESIGN.md Warm Editorial 팔레트와 better-ui / better-typography 원칙을 적용한다.
 */
import type { OgThemePreset } from './og-theme';

/* ── 공통 props ── */
export interface OgLayoutProps {
  title: string;
  description?: string;
  label: string;
  footerText: string;
  theme: OgThemePreset;
  imageUrl?: string;
  category?: string;
  tags?: string[];
}

/* ── Warm Editorial 내부 토큰 ── */
const SURFACE = {
  canvas: '#FFFDF8',
  muted: '#FAF7EF',
  creamSoft: '#FFF8E7',
  cream: '#FFF2CD',
  creamDeeper: '#F3D997',
  ink: '#211712',
  inkTint: '#33231A',
  slate: '#695C4C',
  onPrimary: '#FFFAF0',
  hairline: '#EEE3CF',
  beigeDeep: '#DFC99E',
  primary: '#FF6A00',
  primaryDeep: '#C94B00',
  sun500: '#FFB238',
  darkCard: '#211712',
  darkPanel: '#33231A',
  darkHairline: '#33231A',
} as const;

const TOOL_CATEGORY_LABEL: Record<string, string> = {
  calculator: 'CALCULATOR',
  generator: 'GENERATOR',
  converter: 'CONVERTER',
  utility: 'UTILITY',
  other: 'INTERACTIVE',
};

/* ── 타이포그래피 유틸 (better-typography) ── */
function normalizeInlineText(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

/**
 * 어절(공백) 단위로 자연스럽게 문장을 절단해 한글 단어 깨짐을 방지한다.
 */
export function smartClampText(value: string, maxLength: number): string {
  const normalized = normalizeInlineText(value);
  if (normalized.length <= maxLength) {
    return normalized;
  }

  const sliced = normalized.slice(0, maxLength);
  const lastSpaceIndex = sliced.lastIndexOf(' ');
  const cutoff =
    lastSpaceIndex >= Math.floor(maxLength * 0.55) ? lastSpaceIndex : maxLength;
  const trimmed = sliced.slice(0, cutoff).replace(/[\s,·.:;/-]+$/g, '');

  return `${trimmed}…`;
}

/**
 * 설명 문장은 첫 완결 문장이 적정 길이(26~maxLength)라면 완결 문장으로 깔끔하게 끝내고,
 * 그렇지 않으면 어절 단위로 자연스럽게 절단한다.
 */
export function smartClampDescription(
  value: string,
  maxLength: number
): string {
  const normalized = normalizeInlineText(value);
  if (normalized.length <= maxLength) {
    return normalized;
  }

  const sentenceBoundary = normalized.match(/^(.+?[.!?])(?:\s|$)/);
  if (
    sentenceBoundary &&
    sentenceBoundary[1].length >= 26 &&
    sentenceBoundary[1].length <= maxLength
  ) {
    return sentenceBoundary[1];
  }

  return smartClampText(normalized, maxLength);
}

function resolveTitleTypography(title: string, compact: boolean) {
  const length = normalizeInlineText(title).length;

  if (compact) {
    if (length <= 14) {
      return { fontSize: '50px', lineHeight: 1.16, letterSpacing: '-0.03em' };
    }
    if (length <= 26) {
      return { fontSize: '44px', lineHeight: 1.2, letterSpacing: '-0.025em' };
    }
    return { fontSize: '38px', lineHeight: 1.24, letterSpacing: '-0.02em' };
  }

  if (length <= 18) {
    return { fontSize: '56px', lineHeight: 1.15, letterSpacing: '-0.03em' };
  }
  if (length <= 34) {
    return { fontSize: '48px', lineHeight: 1.2, letterSpacing: '-0.025em' };
  }
  return { fontSize: '42px', lineHeight: 1.25, letterSpacing: '-0.02em' };
}

function normalizeTags(tags?: string[], title?: string): string[] {
  if (!tags || tags.length === 0) return [];

  const normalizedTitle = title
    ? normalizeInlineText(title).replace(/\s+/g, '').toLowerCase()
    : '';
  const seen = new Set<string>();
  const picked: string[] = [];

  for (const raw of tags) {
    const clean = normalizeInlineText(raw).replace(/^#/, '');
    if (!clean || clean.length > 12 || seen.has(clean)) continue;
    const compactTag = clean.replace(/\s+/g, '').toLowerCase();
    if (
      normalizedTitle &&
      (compactTag === normalizedTitle || normalizedTitle.includes(compactTag))
    ) {
      continue;
    }
    seen.add(clean);
    picked.push(clean);
    if (picked.length === 3) break;
  }

  if (picked.length > 0) return picked;

  // 모든 후보가 제목과 겹친 경우 짧은 원본 태그 2개까지 fallback
  for (const raw of tags) {
    const clean = normalizeInlineText(raw).replace(/^#/, '');
    if (!clean || clean.length > 12 || seen.has(clean)) continue;
    seen.add(clean);
    picked.push(clean);
    if (picked.length === 2) break;
  }

  return picked;
}

function isDarkTheme(theme: OgThemePreset): boolean {
  return theme.bg.toUpperCase() === '#17120F';
}

/* ── 공통 UI 요소 (better-ui) ── */
function BrandMark({ isDark }: { isDark: boolean }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '28px',
          height: '28px',
          borderRadius: '8px',
          backgroundColor: SURFACE.primary,
          color: SURFACE.onPrimary,
          fontSize: '16px',
          fontWeight: 700,
          letterSpacing: '-0.02em',
        }}
      >
        Z
      </div>
      <div
        style={{
          display: 'flex',
          fontSize: '18px',
          fontWeight: 700,
          letterSpacing: '0.08em',
          color: isDark ? SURFACE.onPrimary : SURFACE.ink,
          whiteSpace: 'nowrap',
        }}
      >
        ZENTO
      </div>
    </div>
  );
}

/**
 * Optical alignment: 좌측 도트 쪽 패딩을 우측 텍스트 패딩보다 4px 좁게 설정
 */
function CategoryPill({
  label,
  bg,
  text,
  dotColor,
}: {
  label: string;
  bg: string;
  text: string;
  dotColor: string;
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '7px 18px 7px 14px',
        borderRadius: '999px',
        backgroundColor: bg,
        color: text,
        fontSize: '16px',
        fontWeight: 700,
        letterSpacing: '0.05em',
        whiteSpace: 'nowrap',
      }}
    >
      <div
        style={{
          display: 'flex',
          width: '7px',
          height: '7px',
          borderRadius: '999px',
          backgroundColor: dotColor,
        }}
      />
      <div style={{ display: 'flex' }}>{label}</div>
    </div>
  );
}

function TagChips({ tags, isDark }: { tags: string[]; isDark: boolean }) {
  if (tags.length === 0) return null;

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: '8px',
      }}
    >
      {tags.map(tag => (
        <div
          key={tag}
          style={{
            display: 'flex',
            alignItems: 'center',
            padding: '6px 13px',
            borderRadius: '999px',
            backgroundColor: isDark ? SURFACE.darkPanel : SURFACE.muted,
            border: isDark
              ? `1px solid ${SURFACE.slate}`
              : `1px solid ${SURFACE.hairline}`,
            color: isDark ? SURFACE.hairline : SURFACE.slate,
            fontSize: '15px',
            fontWeight: 700,
            letterSpacing: '-0.01em',
            whiteSpace: 'nowrap',
          }}
        >
          #{tag}
        </div>
      ))}
    </div>
  );
}

/* ── 도구 카테고리별 Warm Editorial 미니 그래픽 패널 ── */
function ToolVisualCard({
  category,
  accent,
  isDark,
}: {
  category?: string;
  accent: string;
  isDark: boolean;
}) {
  const cardBg = isDark ? SURFACE.darkCard : SURFACE.canvas;
  const subSurface = isDark ? SURFACE.darkPanel : SURFACE.creamSoft;
  const chipSurface = isDark ? SURFACE.darkPanel : SURFACE.cream;
  const borderCol = isDark ? SURFACE.slate : SURFACE.beigeDeep;
  const lineCol = isDark ? SURFACE.slate : SURFACE.hairline;
  const inkCol = isDark ? SURFACE.onPrimary : SURFACE.ink;

  // Concentric radius: outer 20px, padding 20px -> inner blocks 10px
  const outerCardStyle = {
    display: 'flex',
    flexDirection: 'column' as const,
    width: '286px',
    borderRadius: '20px',
    backgroundColor: cardBg,
    border: `1.5px solid ${borderCol}`,
    boxShadow: isDark
      ? '0 0 0 1px rgba(255,250,240,0.08)'
      : '0 2px 6px rgba(33,23,18,0.05), 0 14px 28px -8px rgba(33,23,18,0.10)',
    padding: '20px',
    gap: '16px',
  };

  if (category === 'generator') {
    const balls = [
      { n: '07', bg: SURFACE.sun500, fg: SURFACE.ink },
      { n: '14', bg: accent, fg: SURFACE.onPrimary },
      { n: '23', bg: SURFACE.primaryDeep, fg: SURFACE.onPrimary },
      { n: '38', bg: SURFACE.ink, fg: SURFACE.onPrimary },
    ];
    return (
      <div style={outerCardStyle}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div
            style={{
              display: 'flex',
              fontSize: '13px',
              fontWeight: 700,
              letterSpacing: '0.06em',
              color: SURFACE.slate,
            }}
          >
            SMART PICK
          </div>
          <div
            style={{
              display: 'flex',
              width: '8px',
              height: '8px',
              borderRadius: '999px',
              backgroundColor: accent,
            }}
          />
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            padding: '18px 12px',
            borderRadius: '12px',
            backgroundColor: subSurface,
            border: `1px solid ${lineCol}`,
          }}
        >
          {balls.map(ball => (
            <div
              key={ball.n}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '48px',
                height: '48px',
                borderRadius: '999px',
                backgroundColor: ball.bg,
                color: ball.fg,
                fontSize: '19px',
                fontWeight: 700,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {ball.n}
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {[82, 64, 48].map((pct, idx) => (
            <div
              key={pct}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flex: 1,
                  height: '10px',
                  borderRadius: '999px',
                  backgroundColor: subSurface,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    width: `${pct}%`,
                    height: '100%',
                    borderRadius: '999px',
                    backgroundColor:
                      idx === 0
                        ? accent
                        : idx === 1
                          ? SURFACE.sun500
                          : SURFACE.beigeDeep,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (category === 'converter') {
    return (
      <div style={outerCardStyle}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            padding: '16px 18px',
            borderRadius: '12px',
            backgroundColor: subSurface,
            border: `1px solid ${lineCol}`,
          }}
        >
          <div
            style={{
              display: 'flex',
              fontSize: '13px',
              fontWeight: 700,
              color: SURFACE.slate,
              letterSpacing: '0.04em',
            }}
          >
            INPUT
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: '30px',
              fontWeight: 700,
              color: inkCol,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            84.9 m2
          </div>
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '6px 14px',
              borderRadius: '999px',
              backgroundColor: accent,
              color: SURFACE.onPrimary,
              fontSize: '13px',
              fontWeight: 700,
              letterSpacing: '0.04em',
            }}
          >
            CONVERT
          </div>
        </div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            padding: '16px 18px',
            borderRadius: '12px',
            backgroundColor: chipSurface,
            border: `1.5px solid ${accent}`,
          }}
        >
          <div
            style={{
              display: 'flex',
              fontSize: '13px',
              fontWeight: 700,
              color: SURFACE.primaryDeep,
              letterSpacing: '0.04em',
            }}
          >
            CONVERTED
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: '30px',
              fontWeight: 700,
              color: inkCol,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            25.7 평
          </div>
        </div>
      </div>
    );
  }

  if (category === 'utility') {
    return (
      <div
        style={{
          ...outerCardStyle,
          alignItems: 'center',
          padding: '24px 20px',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            width: '168px',
            height: '168px',
            borderRadius: '999px',
            border: `10px solid ${accent}`,
            backgroundColor: subSurface,
            gap: '4px',
          }}
        >
          <div
            style={{
              display: 'flex',
              fontSize: '38px',
              fontWeight: 700,
              color: inkCol,
              fontVariantNumeric: 'tabular-nums',
              letterSpacing: '-0.02em',
            }}
          >
            25:00
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: '13px',
              fontWeight: 700,
              letterSpacing: '0.08em',
              color: SURFACE.primaryDeep,
            }}
          >
            FOCUS
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <div
            style={{
              display: 'flex',
              padding: '6px 14px',
              borderRadius: '999px',
              backgroundColor: SURFACE.primaryDeep,
              color: SURFACE.onPrimary,
              fontSize: '13px',
              fontWeight: 700,
            }}
          >
            집중 모드
          </div>
          <div
            style={{
              display: 'flex',
              padding: '6px 14px',
              borderRadius: '999px',
              backgroundColor: chipSurface,
              border: `1px solid ${borderCol}`,
              color: inkCol,
              fontSize: '13px',
              fontWeight: 700,
            }}
          >
            휴식 타이머
          </div>
        </div>
      </div>
    );
  }

  if (category === 'other') {
    return (
      <div style={outerCardStyle}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div
            style={{
              display: 'flex',
              fontSize: '13px',
              fontWeight: 700,
              letterSpacing: '0.06em',
              color: SURFACE.slate,
            }}
          >
            LIVE SCORE
          </div>
          <div
            style={{
              display: 'flex',
              padding: '3px 10px',
              borderRadius: '999px',
              backgroundColor: chipSurface,
              color: SURFACE.primaryDeep,
              fontSize: '12px',
              fontWeight: 700,
            }}
          >
            READY
          </div>
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '22px 14px',
            borderRadius: '12px',
            backgroundColor: subSurface,
            border: `1px solid ${lineCol}`,
            fontSize: '36px',
            fontWeight: 700,
            color: inkCol,
            fontVariantNumeric: 'tabular-nums',
            letterSpacing: '-0.02em',
          }}
        >
          00:07.89
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <div
            style={{
              display: 'flex',
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              height: '40px',
              borderRadius: '10px',
              backgroundColor: accent,
              color: SURFACE.onPrimary,
              fontSize: '15px',
              fontWeight: 700,
            }}
          >
            START
          </div>
          <div
            style={{
              display: 'flex',
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              height: '40px',
              borderRadius: '10px',
              backgroundColor: chipSurface,
              border: `1px solid ${borderCol}`,
              color: inkCol,
              fontSize: '15px',
              fontWeight: 700,
            }}
          >
            RANK
          </div>
        </div>
      </div>
    );
  }

  // Default: calculator (Warm Editorial 미니 계산기 & 결과 요약 카드)
  const keys = [
    ['7', '8', '9', '÷'],
    ['4', '5', '6', '×'],
    ['1', '2', '3', '+'],
    ['0', '.', '%', '='],
  ];

  return (
    <div style={outerCardStyle}>
      {/* 상단 결과 디스플레이 */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          padding: '14px 16px',
          borderRadius: '12px',
          backgroundColor: chipSurface,
          border: `1px solid ${borderCol}`,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div
            style={{
              display: 'flex',
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '0.06em',
              color: SURFACE.slate,
            }}
          >
            CALCULATION
          </div>
          <div
            style={{
              display: 'flex',
              width: '8px',
              height: '8px',
              borderRadius: '999px',
              backgroundColor: accent,
            }}
          />
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'baseline',
            gap: '5px',
          }}
        >
          <div
            style={{
              display: 'flex',
              fontSize: '28px',
              fontWeight: 700,
              color: inkCol,
              fontVariantNumeric: 'tabular-nums',
              letterSpacing: '-0.02em',
            }}
          >
            12,450,000
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: '18px',
              fontWeight: 700,
              color: SURFACE.primaryDeep,
            }}
          >
            원
          </div>
        </div>
      </div>

      {/* 4x4 키패드 그리드 */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {keys.map((row, rowIdx) => (
          <div key={rowIdx} style={{ display: 'flex', gap: '8px' }}>
            {row.map(key => {
              const isEquals = key === '=';
              const isOperator =
                key === '÷' || key === '×' || key === '+' || key === '%';
              return (
                <div
                  key={key}
                  style={{
                    display: 'flex',
                    flex: 1,
                    height: '38px',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '10px',
                    backgroundColor: isEquals
                      ? SURFACE.primaryDeep
                      : isOperator
                        ? chipSurface
                        : subSurface,
                    border: isEquals
                      ? `1px solid ${SURFACE.primaryDeep}`
                      : `1px solid ${lineCol}`,
                    color: isEquals ? SURFACE.onPrimary : inkCol,
                    fontSize: '16px',
                    fontWeight: 700,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {key}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ────────────────────────────────────
   Template A: play-card
   블로그 포스트 / 카테고리 / 커스텀 가이드
   ──────────────────────────────────── */
export function PlayCardLayout({
  title,
  description,
  label,
  footerText,
  theme,
  imageUrl,
  tags,
}: OgLayoutProps) {
  const isDark = isDarkTheme(theme);
  const hasSideVisual = Boolean(imageUrl);
  const clampedTitle = smartClampText(title, hasSideVisual ? 48 : 66);
  const clampedDesc = description?.trim()
    ? smartClampDescription(description, hasSideVisual ? 72 : 96)
    : undefined;
  const titleStyle = resolveTitleTypography(clampedTitle, hasSideVisual);
  const displayTags = normalizeTags(tags, title);

  const cardBg = isDark ? SURFACE.darkCard : SURFACE.canvas;
  const cardBorder = isDark ? SURFACE.slate : SURFACE.hairline;
  const dividerColor = isDark ? SURFACE.darkHairline : SURFACE.hairline;
  const titleColor = isDark ? SURFACE.onPrimary : SURFACE.ink;
  const descColor = isDark ? SURFACE.hairline : SURFACE.slate;
  const footerColor = isDark ? SURFACE.beigeDeep : SURFACE.slate;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        backgroundColor: theme.bg,
        fontFamily: 'Noto Sans KR',
        padding: '28px',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* 메인 에디토리얼 페이퍼 카드 */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          borderRadius: '24px',
          backgroundColor: cardBg,
          border: `1.5px solid ${cardBorder}`,
          boxShadow: isDark
            ? '0 0 0 1px rgba(255,250,240,0.08)'
            : '0 1px 2px rgba(33,23,18,0.04), 0 14px 34px -8px rgba(33,23,18,0.08)',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        {/* 상단 에디토리얼 북마크 바 */}
        <div
          style={{
            display: 'flex',
            width: '100%',
            height: '6px',
            backgroundColor: dividerColor,
          }}
        >
          <div
            style={{
              display: 'flex',
              width: '220px',
              height: '100%',
              backgroundColor: theme.accent,
            }}
          />
        </div>

        {/* 내부 콘텐츠 */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            flex: 1,
            padding: '40px 52px 34px 52px',
          }}
        >
          {/* 상단 헤더 바: 카테고리 필 + 브랜드 워드마크 */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '20px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
              }}
            >
              <CategoryPill
                label={label}
                bg={theme.labelBg}
                text={theme.labelText}
                dotColor={
                  theme.labelText === SURFACE.onPrimary
                    ? SURFACE.sun500
                    : theme.accent
                }
              />
              <div
                style={{
                  display: 'flex',
                  fontSize: '15px',
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  color: footerColor,
                  whiteSpace: 'nowrap',
                }}
              >
                EDITORIAL GUIDE
              </div>
            </div>

            <BrandMark isDark={isDark} />
          </div>

          {/* 중앙 본문 영역 */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '36px',
              flex: 1,
              paddingTop: '12px',
              paddingBottom: '12px',
            }}
          >
            {/* 좌측 타이포그래피 블록 */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: '20px',
                width: hasSideVisual ? '60%' : '100%',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  fontSize: titleStyle.fontSize,
                  fontWeight: 700,
                  lineHeight: titleStyle.lineHeight,
                  letterSpacing: titleStyle.letterSpacing,
                  color: titleColor,
                  wordBreak: 'keep-all',
                  maxWidth: hasSideVisual ? '100%' : '960px',
                }}
              >
                {clampedTitle}
              </div>

              {/* 제목-설명 구분 짧은 악센트 바 */}
              <div
                style={{
                  display: 'flex',
                  width: '48px',
                  height: '3.5px',
                  borderRadius: '999px',
                  backgroundColor: theme.accent,
                }}
              />

              {clampedDesc ? (
                <div
                  style={{
                    display: 'flex',
                    fontSize: '23px',
                    fontWeight: 400,
                    lineHeight: 1.54,
                    letterSpacing: '-0.01em',
                    color: descColor,
                    wordBreak: 'keep-all',
                    maxWidth: hasSideVisual ? '100%' : '860px',
                  }}
                >
                  {clampedDesc}
                </div>
              ) : null}
            </div>

            {/* 우측 이미지 (Concentric radius 20px = 12px + 8px + Image outline) */}
            {imageUrl ? (
              <div
                style={{
                  width: '38%',
                  height: '286px',
                  display: 'flex',
                  padding: '8px',
                  borderRadius: '20px',
                  backgroundColor: isDark ? SURFACE.darkPanel : SURFACE.muted,
                  border: `1px solid ${dividerColor}`,
                }}
              >
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    border: isDark
                      ? '1px solid rgba(255,255,255,0.1)'
                      : '1px solid rgba(0,0,0,0.1)',
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageUrl}
                    alt={title}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                    }}
                  />
                </div>
              </div>
            ) : null}
          </div>

          {/* 하단 구조적 푸터 바 */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '20px',
              paddingTop: '20px',
              borderTop: `1.5px solid ${dividerColor}`,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                fontSize: '19px',
                fontWeight: 700,
                color: footerColor,
                letterSpacing: '-0.01em',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  width: '10px',
                  height: '10px',
                  borderRadius: '999px',
                  backgroundColor: theme.footerDotColor,
                }}
              />
              <div style={{ display: 'flex' }}>{footerText}</div>
            </div>

            {displayTags.length > 0 ? (
              <TagChips tags={displayTags} isDark={isDark} />
            ) : (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '6px 14px',
                  borderRadius: '999px',
                  backgroundColor: isDark
                    ? SURFACE.darkPanel
                    : SURFACE.creamSoft,
                  border: `1px solid ${dividerColor}`,
                  fontSize: '15px',
                  fontWeight: 700,
                  color: footerColor,
                }}
              >
                비교 · 체크리스트 가이드
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ────────────────────────────────────
   Template B: tool-card
   도구 전용 (2-Column Warm Editorial Split Card)
   ──────────────────────────────────── */
export function ToolCardLayout({
  title,
  description,
  label,
  footerText,
  theme,
  category,
  tags,
}: OgLayoutProps) {
  const isDark = isDarkTheme(theme);
  const clampedTitle = smartClampText(title, 36);
  const clampedDesc = description?.trim()
    ? smartClampDescription(description, 84)
    : undefined;
  const titleStyle = resolveTitleTypography(clampedTitle, true);
  const displayTags = normalizeTags(tags, title);
  const categorySubtitle =
    TOOL_CATEGORY_LABEL[category ?? 'calculator'] ?? 'TOOL';

  const cardBg = isDark ? SURFACE.darkCard : SURFACE.canvas;
  const rightPanelBg = isDark ? SURFACE.darkPanel : SURFACE.creamSoft;
  const cardBorder = isDark ? SURFACE.slate : SURFACE.hairline;
  const dividerColor = isDark ? SURFACE.darkHairline : SURFACE.hairline;
  const titleColor = isDark ? SURFACE.onPrimary : SURFACE.ink;
  const descColor = isDark ? SURFACE.hairline : SURFACE.slate;
  const footerColor = isDark ? SURFACE.beigeDeep : SURFACE.slate;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        backgroundColor: theme.bg,
        fontFamily: 'Noto Sans KR',
        padding: '28px',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* 메인 2컬럼 에디토리얼 카드 */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'row',
          flex: 1,
          borderRadius: '24px',
          backgroundColor: cardBg,
          border: `1.5px solid ${cardBorder}`,
          boxShadow: isDark
            ? '0 0 0 1px rgba(255,250,240,0.08)'
            : '0 1px 2px rgba(33,23,18,0.04), 0 14px 34px -8px rgba(33,23,18,0.08)',
          overflow: 'hidden',
        }}
      >
        {/* 좌측 콘텐츠 영역 (64%) */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            width: '64%',
            padding: '42px 42px 34px 48px',
          }}
        >
          {/* 상단 카테고리 배지 + 영문 롤 태그 */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
            }}
          >
            <CategoryPill
              label={label}
              bg={theme.labelBg}
              text={theme.labelText}
              dotColor={
                theme.labelText === SURFACE.onPrimary
                  ? SURFACE.sun500
                  : theme.accent
              }
            />
            <div
              style={{
                display: 'flex',
                fontSize: '14px',
                fontWeight: 700,
                letterSpacing: '0.07em',
                color: footerColor,
                whiteSpace: 'nowrap',
              }}
            >
              ZENTO · {categorySubtitle}
            </div>
          </div>

          {/* 중앙 제목 + 악센트 바 + 2줄 정제 설명 + 키워드 칩 */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '18px',
            }}
          >
            <div
              style={{
                display: 'flex',
                fontSize: titleStyle.fontSize,
                fontWeight: 700,
                lineHeight: titleStyle.lineHeight,
                letterSpacing: titleStyle.letterSpacing,
                color: titleColor,
                wordBreak: 'keep-all',
              }}
            >
              {clampedTitle}
            </div>

            <div
              style={{
                display: 'flex',
                width: '44px',
                height: '3.5px',
                borderRadius: '999px',
                backgroundColor: theme.accent,
              }}
            />

            {clampedDesc ? (
              <div
                style={{
                  display: 'flex',
                  fontSize: '22px',
                  fontWeight: 400,
                  lineHeight: 1.52,
                  letterSpacing: '-0.01em',
                  color: descColor,
                  wordBreak: 'keep-all',
                }}
              >
                {clampedDesc}
              </div>
            ) : null}

            {displayTags.length > 0 ? (
              <div style={{ display: 'flex', paddingTop: '4px' }}>
                <TagChips tags={displayTags} isDark={isDark} />
              </div>
            ) : null}
          </div>

          {/* 하단 URL 푸터 바 */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
              paddingTop: '20px',
              borderTop: `1.5px solid ${dividerColor}`,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                fontSize: '18px',
                fontWeight: 700,
                color: footerColor,
                letterSpacing: '-0.01em',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  width: '10px',
                  height: '10px',
                  borderRadius: '999px',
                  backgroundColor: theme.footerDotColor,
                }}
              />
              <div style={{ display: 'flex' }}>{footerText}</div>
            </div>
          </div>
        </div>

        {/* 우측 Warm Editorial 그래픽 패널 (36%) */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            alignItems: 'center',
            width: '36%',
            backgroundColor: rightPanelBg,
            borderLeft: `1.5px solid ${dividerColor}`,
            padding: '32px 28px 36px 28px',
          }}
        >
          <div
            style={{
              display: 'flex',
              width: '100%',
              justifyContent: 'flex-end',
            }}
          >
            <BrandMark isDark={isDark} />
          </div>

          <div
            style={{
              display: 'flex',
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ToolVisualCard
              category={category}
              accent={theme.accent}
              isDark={isDark}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
