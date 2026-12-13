import type { ElementType } from 'react';
import Link from 'next/link';
import {
  ArrowRightIcon,
  BuildingIcon,
  ExternalLinkIcon,
  GiftIcon,
  MapPinIcon,
  PiggyBankIcon,
  ShieldCheckIcon,
} from 'lucide-react';
import {
  BENEFIT_CATEGORIES,
  OFFICIAL_BENEFIT_SOURCES,
} from '@/lib/benefits/config';
import { ALL_BENEFITS } from '@/content/benefits';
import { getFeaturedBenefitsFrom } from '@/lib/benefits/benefit-queries';
import { BenefitCard } from '@/components/benefits/BenefitCard';
import { cn } from '@/shared/ui/class-names';

const CATEGORY_ICONS: Record<string, ElementType> = {
  building: BuildingIcon,
  'map-pin': MapPinIcon,
  'piggy-bank': PiggyBankIcon,
};

const HOUSING_BENEFIT_TOOLS = [
  {
    href: '/tools/purchase-policy-loan-eligibility',
    badge: '정책대출',
    title: '주택구입 정책대출 조건 확인',
    description:
      '디딤돌대출·신생아 특례 디딤돌·보금자리론의 소득·자산·주택가격 요건을 항목별로 진단합니다.',
  },
  {
    href: '/tools/jeonse-policy-loan-eligibility',
    badge: '전세대출',
    title: '전세자금대출 조건 확인',
    description:
      '버팀목·청년전용·신혼부부전용·신생아 특례 전세자금대출 신청 자격과 기한을 확인합니다.',
  },
  {
    href: '/tools/acquisition-tax-calculator',
    badge: '취득세 감면',
    title: '생애최초 취득세 감면 계산기',
    description:
      '무주택 생애최초 최대 200만 원 감면과 주택 수·전용면적별 취득세·농특세를 계산합니다.',
  },
  {
    href: '/tools/rent-tax-credit-calculator',
    badge: '연말정산',
    title: '월세 세액공제 계산기',
    description:
      '총급여 8,000만 원 이하 근로자의 월세 15%·17% 세액공제 예상 환급액을 계산합니다.',
  },
  {
    href: '/tools/gift-tax-calculator',
    badge: '혼인·출산 공제',
    title: '증여세 계산기 (혼인·출산 공제)',
    description:
      '기본 5,000만 원 공제 외 혼인·출산 1억 원 추가 증여재산공제 적용 세액을 확인합니다.',
  },
  {
    href: '/blog/investment/first-time-buyer-acquisition-tax-guide',
    badge: '실전 가이드',
    title: '생애최초 취득세 감면 조건 총정리',
    description:
      '감면 대상 요건, 200만 원·300만 원 한도, 3년 내 추징 주의사항을 법령 기준으로 정리했습니다.',
  },
] as const;

const GOVERNMENT_BENEFITS_POST_PATH =
  '/blog/benefits/2026-parenting-benefits-guide';
const BENEFITS_CATEGORY_PATH = '/blog/benefits';

function getBenefitCategoryHref(categoryId: string): string {
  if (categoryId === 'government') {
    return GOVERNMENT_BENEFITS_POST_PATH;
  }

  return BENEFITS_CATEGORY_PATH;
}

const CATEGORY_STYLES: Record<
  string,
  {
    frame: string;
    accent: string;
    iconWrap: string;
    icon: string;
    badge: string;
    eyebrow: string;
  }
> = {
  government: {
    frame:
      'border-[#d3dbe6] bg-[linear-gradient(180deg,rgba(248,250,252,0.98),rgba(241,245,249,0.96))] hover:border-[#9fb7d6]',
    accent: 'from-[#e3ebf5] to-[#ccdbeb]',
    iconWrap: 'bg-[#e7eef7]',
    icon: 'text-[#49627d]',
    badge: 'bg-[#e7eef7] text-[#49627d]',
    eyebrow: 'text-[#506884]',
  },
  regional: {
    frame:
      'border-[#d8dece] bg-[linear-gradient(180deg,rgba(250,251,246,0.96),rgba(244,246,238,0.96))] hover:border-[#9faf8d]',
    accent: 'from-[#edf2e5] to-[#d9e4cf]',
    iconWrap: 'bg-[#eff4e9]',
    icon: 'text-[#4f6247]',
    badge: 'bg-[#eef3e7] text-[#526049]',
    eyebrow: 'text-[#5d6c54]',
  },
  savings: {
    frame:
      'border-[#e7d2ca] bg-[linear-gradient(180deg,rgba(252,247,244,0.98),rgba(247,238,233,0.96))] hover:border-[#d09d8b]',
    accent: 'from-[#f4ddd4] to-[#efc9bc]',
    iconWrap: 'bg-[#f7e2dc]',
    icon: 'text-[#8a5446]',
    badge: 'bg-[#f7e2dc] text-[#8a5446]',
    eyebrow: 'text-[#8e5a4c]',
  },
};

export function BenefitsHub() {
  const featuredBenefits = getFeaturedBenefitsFrom(ALL_BENEFITS, 6);

  return (
    <div className="space-y-12 sm:space-y-16">
      <section className="relative overflow-hidden rounded-[34px] border border-[#e8dcc8] bg-[linear-gradient(180deg,rgba(252,249,243,0.98),rgba(248,241,230,0.96))] p-6 shadow-[0_20px_60px_rgba(60,47,31,0.08)] sm:p-8">
        <div
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              'linear-gradient(90deg, rgba(121, 101, 76, 0.05) 1px, transparent 1px), linear-gradient(rgba(121, 101, 76, 0.05) 1px, transparent 1px)',
            backgroundSize: '30px 30px',
          }}
        />

        <div className="relative grid gap-6 xl:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)]">
          <div className="space-y-5">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#ddd2c2] bg-white/80 px-4 py-2 text-xs font-semibold tracking-[0.04em] text-[#6b5b48]">
              <ShieldCheckIcon className="h-3.5 w-3.5 text-[#55715d]" />
              <span>공식 출처 중심 · 지원 정책 정리</span>
            </div>

            <div className="space-y-3">
              <h1
                className="text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[1.08] tracking-[-0.05em] text-[#27231d]"
                style={{
                  fontFamily:
                    '"Iowan Old Style", "Apple SD Gothic Neo", "Noto Serif KR", serif',
                }}
              >
                생활·육아·주거 혜택,
                <br />
                출처와 기준일을 함께 보세요
              </h1>
              <p className="max-w-2xl text-sm leading-7 text-[#645849] sm:text-[15px]">
                주거 마련부터 육아·생활비 절약까지 실제 지원 조건과 세제 혜택을
                한 화면에 모았습니다. 자극적인 카피 대신 공식 출처와 업데이트
                기준일이 먼저 보이게 정리합니다.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <span className="rounded-full border border-[#e1d4c0] bg-white/75 px-3.5 py-1.5 text-xs font-medium text-[#665848]">
                정부 지원
              </span>
              <span className="rounded-full border border-[#e1d4c0] bg-white/75 px-3.5 py-1.5 text-xs font-medium text-[#665848]">
                지역 혜택
              </span>
              <span className="rounded-full border border-[#e1d4c0] bg-white/75 px-3.5 py-1.5 text-xs font-medium text-[#665848]">
                주거·세제 혜택
              </span>
              <span className="rounded-full border border-[#e1d4c0] bg-white/75 px-3.5 py-1.5 text-xs font-medium text-[#665848]">
                정부24
              </span>
              <span className="rounded-full border border-[#e1d4c0] bg-white/75 px-3.5 py-1.5 text-xs font-medium text-[#665848]">
                주택도시기금
              </span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
            <div className="rounded-[24px] bg-[#e7eef7] px-5 py-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#506884]">
                판단 방식
              </p>
              <p className="mt-2 text-lg font-semibold tracking-tight text-[#2d271f]">
                지원 내용보다 출처가 먼저
              </p>
              <p className="mt-1 text-sm leading-6 text-[#6a5c49]">
                제도와 세법은 자주 바뀌니 내용만 보고 끝내지 않고 기준일과 공식
                링크를 같이 봅니다.
              </p>
            </div>
            <div className="rounded-[24px] bg-[#eef4e8] px-5 py-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5d6c54]">
                생활권·전국 기준
              </p>
              <p className="mt-2 text-lg font-semibold tracking-tight text-[#2d271f]">
                주거·가족 지원금 한눈에 비교
              </p>
              <p className="mt-1 text-sm leading-6 text-[#6a5c49]">
                서울·경기·인천 지역 돌봄 혜택부터 전국 정책대출·세액공제
                조건까지 한곳에서 확인합니다.
              </p>
            </div>
            <div className="rounded-[24px] bg-[#f4e7df] px-5 py-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8a5b4a]">
                연결 축
              </p>
              <p className="mt-2 text-lg font-semibold tracking-tight text-[#2d271f]">
                계산기와 공식 출처 연결
              </p>
              <p className="mt-1 text-sm leading-6 text-[#6a5c49]">
                지원 조건을 읽은 뒤 바로 자격 진단·세액 감면 계산기로 이어서
                예상 금액을 맞춰 볼 수 있습니다.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-5">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-foreground/45">
            주제별 탐색
          </p>
          <h2
            className="text-2xl font-semibold tracking-tight text-foreground sm:text-[2rem]"
            style={{
              fontFamily:
                '"Iowan Old Style", "Apple SD Gothic Neo", "Noto Serif KR", serif',
            }}
          >
            어떤 혜택을 찾는지부터 먼저 고르기
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {BENEFIT_CATEGORIES.map(category => {
            const Icon = CATEGORY_ICONS[category.icon] ?? BuildingIcon;
            const tone = CATEGORY_STYLES[category.id];
            const href = getBenefitCategoryHref(category.id);

            return (
              <Link
                key={category.id}
                href={href}
                className={cn(
                  'group relative overflow-hidden rounded-[28px] border p-5 shadow-[0_18px_45px_rgba(56,46,33,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_24px_55px_rgba(56,46,33,0.1)]',
                  tone.frame
                )}
              >
                <div
                  className={cn(
                    'rounded-[22px] bg-gradient-to-b p-4',
                    tone.accent
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={cn(
                        'inline-flex h-11 w-11 items-center justify-center rounded-2xl',
                        tone.iconWrap
                      )}
                    >
                      <Icon className={cn('h-5 w-5', tone.icon)} />
                    </div>
                    <span
                      className={cn(
                        'inline-flex rounded-full px-3 py-1 text-[11px] font-semibold',
                        tone.badge
                      )}
                    >
                      바로가기
                    </span>
                  </div>

                  <div className="mt-4 space-y-2">
                    <p
                      className={cn(
                        'text-[11px] font-semibold uppercase tracking-[0.2em]',
                        tone.eyebrow
                      )}
                    >
                      혜택·지원금
                    </p>
                    <h3 className="text-lg font-semibold tracking-tight text-foreground">
                      {category.name}
                    </h3>
                  </div>
                </div>

                <div className="mt-4 flex h-full flex-col gap-4">
                  <p className="text-sm leading-6 text-muted-foreground">
                    {category.description}
                  </p>
                  <div className="mt-auto inline-flex items-center gap-1 text-sm font-semibold text-foreground/72 transition-colors group-hover:text-foreground">
                    <span>관련 글 보기</span>
                    <ArrowRightIcon className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="space-y-5">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-foreground/45">
            먼저 볼 혜택
          </p>
          <h2
            className="text-2xl font-semibold tracking-tight text-foreground sm:text-[2rem]"
            style={{
              fontFamily:
                '"Iowan Old Style", "Apple SD Gothic Neo", "Noto Serif KR", serif',
            }}
          >
            아이 나이와 지역에 맞춰 바로 확인하기
          </h2>
          <p className="text-sm leading-6 text-muted-foreground">
            공식 출처가 확인된 혜택부터 카드로 모았습니다. 신청 전에는 각 공식
            페이지의 최신 기준을 다시 확인하세요.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {featuredBenefits.map(benefit => (
            <BenefitCard key={benefit.id} benefit={benefit} />
          ))}
        </div>
      </section>

      <section className="space-y-5">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-foreground/45">
            주거·세제 혜택 진단
          </p>
          <h2
            className="text-2xl font-semibold tracking-tight text-foreground sm:text-[2rem]"
            style={{
              fontFamily:
                '"Iowan Old Style", "Apple SD Gothic Neo", "Noto Serif KR", serif',
            }}
          >
            정책대출·감면 혜택, 내 조건으로 바로 계산하기
          </h2>
          <p className="text-sm leading-6 text-muted-foreground">
            신생아 특례·디딤돌·버팀목 정책대출과 생애최초 취득세 감면, 월세
            세액공제, 혼인·출산 증여공제 조건을 직접 확인해 보세요.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {HOUSING_BENEFIT_TOOLS.map(item => (
            <Link
              key={item.href}
              href={item.href}
              className="group flex flex-col justify-between rounded-[24px] border border-[#e3d7c6] bg-card p-5 shadow-[0_12px_32px_rgba(56,46,33,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/45"
            >
              <div className="space-y-2">
                <span className="inline-flex rounded-full bg-cream-soft px-3 py-1 text-[11px] font-semibold text-primary-deep dark:text-primary">
                  {item.badge}
                </span>
                <h3 className="text-base font-semibold text-foreground group-hover:text-primary">
                  {item.title}
                </h3>
                <p className="text-sm leading-6 text-muted-foreground">
                  {item.description}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary-deep dark:text-primary">
                <span>바로 확인하기</span>
                <ArrowRightIcon className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="rounded-[32px] border border-[#e8ddcf] bg-[linear-gradient(180deg,rgba(252,249,244,0.98),rgba(248,242,232,0.96))] p-6 shadow-[0_18px_45px_rgba(59,46,31,0.05)]">
        <div className="mb-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#745e3e]">
            정보 출처 안내
          </p>
          <h2
            className="mt-2 text-2xl font-semibold tracking-tight text-[#2d271f]"
            style={{
              fontFamily:
                '"Iowan Old Style", "Apple SD Gothic Neo", "Noto Serif KR", serif',
            }}
          >
            혜택 정보는 공식 링크와 함께 봅니다
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[#6a5d4d]">
            정부 지원과 지역 정책은 조건과 시행 시점이 자주 바뀝니다. 이
            페이지는 아래 공식 출처를 기준으로 작성하고, 변경 가능성을 항상
            전제로 둡니다.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {OFFICIAL_BENEFIT_SOURCES.map(source => (
            <Link
              key={source.name}
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#ddd3c5] bg-white/80 px-3.5 py-1.5 text-sm font-medium text-[#6a5d4d] transition-colors hover:border-[#bda78a] hover:text-[#2f2922]"
            >
              <span>{source.name}</span>
              <ExternalLinkIcon className="h-3.5 w-3.5" />
            </Link>
          ))}
        </div>
      </section>

      <section className="rounded-[32px] border border-[#e8ddcf] bg-[linear-gradient(180deg,rgba(252,249,244,0.98),rgba(248,242,232,0.96))] p-6 text-center shadow-[0_18px_45px_rgba(59,46,31,0.05)]">
        <div className="mx-auto max-w-2xl space-y-3">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f7e2dc] text-[#8a5446]">
            <GiftIcon className="h-6 w-6" />
          </div>
          <h2
            className="text-2xl font-semibold tracking-tight text-[#2d271f]"
            style={{
              fontFamily:
                '"Iowan Old Style", "Apple SD Gothic Neo", "Noto Serif KR", serif',
            }}
          >
            아직 정리 중인 혜택도 많습니다
          </h2>
          <p className="text-sm leading-6 text-[#6a5d4d]">
            카테고리별 안내는 먼저 열어두고, 세부 글과 검증 기준은 순차적으로
            보강하고 있습니다. 최신 가이드는 블로그에서 바로 확인할 수 있습니다.
          </p>
          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#4c6651] px-5 py-2.5 text-sm font-semibold text-[#f7f4ee] transition-colors hover:bg-[#405845]"
          >
            <span>블로그에서 먼저 확인하기</span>
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
