import {
  Baby,
  Calculator,
  CalendarDays,
  ExternalLink,
  ShoppingBasket,
} from 'lucide-react';
import {
  JANGBOL_PATHS,
  buildJangbolUrl,
  type JangbolCalloutVariant,
  type JangbolPath,
} from '../domain/jangbol.ts';
import { Badge } from './badge.tsx';
import { Button } from './button.tsx';
import { cn } from './class-names.ts';

interface JangbolCalloutAction {
  label: string;
  path: JangbolPath;
  contentSuffix?: string;
}

interface JangbolCalloutConfig {
  badge: string;
  title: string;
  description: string;
  campaign: string;
  primary: JangbolCalloutAction;
  secondary?: JangbolCalloutAction;
  icon: 'calendar' | 'baby' | 'calculator' | 'basket';
}

const CALLOUT_CONFIGS: Readonly<
  Record<JangbolCalloutVariant, JangbolCalloutConfig>
> = {
  'seasonal-calendar': {
    badge: '무료 A4 PDF · 로그인 없음',
    title: '2027년 제철 달력 무료로 내려받기',
    description:
      '장볼날에서 2026·2027년 제철 월간·연간 달력과 과일·채소·해산물 제철 포스터를 회원가입 없이 미리 보고 A4 PDF로 바로 인쇄할 수 있어요.',
    campaign: 'seasonal_calendar_2027',
    primary: {
      label: '2027년 제철 달력 PDF 받기',
      path: JANGBOL_PATHS.seasonalDownloads,
    },
    secondary: {
      label: '이달의 제철달력 보기',
      path: JANGBOL_PATHS.seasonal,
      contentSuffix: 'seasonal',
    },
    icon: 'calendar',
  },
  parenting: {
    badge: '장볼날 · 무료 이유식 자료',
    title: '이유식 재료 궁합표 & 월령별 아기 과일 도감',
    description:
      '집에 있는 이유식 재료를 고르면 잘 맞는 조합과 주의 재료를 O·X로 확인하고, 월령별 과일 시작 시기·질식 예방 손질법·무료 A4 PDF까지 회원가입 없이 볼 수 있어요.',
    campaign: 'baby_food_guide',
    primary: {
      label: '이유식 재료 궁합표',
      path: JANGBOL_PATHS.babyFoodPairings,
    },
    secondary: {
      label: '월령별 아기 과일 도감',
      path: JANGBOL_PATHS.babyFoodFruits,
      contentSuffix: 'fruits',
    },
    icon: 'baby',
  },
  benefits: {
    badge: '장볼날 · 육아·장보기 도우미',
    title: '이유식 재료 궁합표부터 오늘 식재료 시세까지',
    description:
      '장볼날에서 이유식 궁합표·월령별 아기 과일 도감·무료 A4 달력 PDF를 로그인 없이 받아보고, 마트 가기 전 식재료 시세가 평소보다 싼지도 함께 확인해 보세요.',
    campaign: 'baby_food_guide',
    primary: {
      label: '이유식 궁합표 보기',
      path: JANGBOL_PATHS.babyFoodPairings,
    },
    secondary: {
      label: '무료 PDF 자료 받기',
      path: JANGBOL_PATHS.seasonalDownloads,
      contentSuffix: 'pdf',
    },
    icon: 'baby',
  },
  consumer: {
    badge: '장볼날 · 참가격·공공 시세',
    title: '100g당 단위가격 계산기 & 평소 시세 비교',
    description:
      '가격·용량·묶음 수만 넣으면 100g·100ml당 단가를 계산해 두 상품을 바로 비교해요. 한국소비자원 참가격·KAMIS 공공 데이터 기반 시세 판정도 로그인 없이 확인할 수 있어요.',
    campaign: 'unit_price_calc',
    primary: {
      label: '단위가격 계산기 열기',
      path: JANGBOL_PATHS.unitPrice,
    },
    secondary: {
      label: '마트 포장 상품 비교',
      path: JANGBOL_PATHS.products,
      contentSuffix: 'products',
    },
    icon: 'calculator',
  },
  'sister-service': {
    badge: '함께 운영하는 생활 서비스',
    title: '장볼날 — 식재료 시세 · 단위가격 계산기 · 2027 제철 달력',
    description:
      '공공 데이터로 오늘 식재료 가격이 평소보다 싼지 확인하고, 100g당 단위가격 계산기·2027년 제철 달력 무료 PDF·이유식 궁합표까지 회원가입 없이 써 보세요.',
    campaign: 'sister_service',
    primary: {
      label: '장볼날 바로가기',
      path: JANGBOL_PATHS.home,
    },
    secondary: {
      label: '2027 제철 달력 PDF',
      path: JANGBOL_PATHS.seasonalDownloads,
      contentSuffix: 'pdf',
    },
    icon: 'basket',
  },
};

function renderCalloutIcon(icon: JangbolCalloutConfig['icon']) {
  const iconClass = 'size-5 shrink-0 text-primary-deep dark:text-primary';

  switch (icon) {
    case 'calendar':
      return <CalendarDays aria-hidden="true" className={iconClass} />;
    case 'baby':
      return <Baby aria-hidden="true" className={iconClass} />;
    case 'calculator':
      return <Calculator aria-hidden="true" className={iconClass} />;
    case 'basket':
      return <ShoppingBasket aria-hidden="true" className={iconClass} />;
  }
}

export interface JangbolCalloutProps {
  variant: JangbolCalloutVariant;
  utmContent: string;
  compact?: boolean;
  className?: string;
}

export function JangbolCallout({
  variant,
  utmContent,
  compact = false,
  className,
}: JangbolCalloutProps) {
  const config = CALLOUT_CONFIGS[variant];
  const headingId = `jangbol-callout-${variant}-${utmContent}`;

  const primaryHref = buildJangbolUrl({
    path: config.primary.path,
    campaign: config.campaign,
    content: utmContent,
  });

  const secondaryHref = config.secondary
    ? buildJangbolUrl({
        path: config.secondary.path,
        campaign: config.campaign,
        content: config.secondary.contentSuffix
          ? `${utmContent}_${config.secondary.contentSuffix}`
          : `${utmContent}_sub`,
      })
    : null;

  return (
    <aside
      aria-labelledby={headingId}
      className={cn(
        'rounded-2xl border border-primary/25 bg-cream-soft/90 dark:bg-card',
        compact ? 'p-4 sm:p-5' : 'p-5 sm:p-6',
        className
      )}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className="border-primary/30 bg-card text-xs font-semibold text-primary-deep dark:text-primary"
            >
              {config.badge}
            </Badge>
            <span className="text-xs font-medium text-muted-foreground">
              jangbol.kr
            </span>
          </div>

          <h2
            id={headingId}
            className={cn(
              'flex items-start gap-2 font-bold tracking-tight text-foreground break-keep',
              compact ? 'text-base sm:text-lg' : 'text-lg sm:text-xl'
            )}
          >
            <span className="mt-0.5">{renderCalloutIcon(config.icon)}</span>
            <span>{config.title}</span>
          </h2>

          <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground break-keep">
            {config.description}
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row lg:shrink-0 lg:flex-col xl:flex-row">
          <Button
            asChild
            size={compact ? 'sm' : 'default'}
            className="w-full sm:w-auto"
          >
            <a href={primaryHref} target="_blank" rel="noopener noreferrer">
              <span>{config.primary.label}</span>
              <ExternalLink aria-hidden="true" className="size-4" />
            </a>
          </Button>

          {config.secondary && secondaryHref ? (
            <Button
              asChild
              variant="outline"
              size={compact ? 'sm' : 'default'}
              className="w-full bg-card sm:w-auto"
            >
              <a href={secondaryHref} target="_blank" rel="noopener noreferrer">
                <span>{config.secondary.label}</span>
                <ExternalLink aria-hidden="true" className="size-3.5" />
              </a>
            </Button>
          ) : null}
        </div>
      </div>
    </aside>
  );
}
