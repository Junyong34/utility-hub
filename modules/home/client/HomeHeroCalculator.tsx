'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRightIcon, CalculatorIcon, RotateCcwIcon } from 'lucide-react';

import {
  listRegionOptions,
  resolveHousingRegion,
  type DefenseFundZone,
} from '@/modules/housing-region/public';
import { trackGaEvent } from '@/shared/client/analytics';
import { writeHandoff } from '@/shared/client/session-handoff';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardContent } from '@/shared/ui/card';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';

import {
  buildHomeHeroCostCalculatorHref,
  buildHomeHeroMortgageLimitHref,
  calculateHomeHeroExtraCosts,
} from '../domain/hero-estimate.ts';

const REGION_OPTIONS = listRegionOptions();

const QUICK_ADD_AMOUNTS = [
  { label: '+5천만', amount: 50_000_000 },
  { label: '+1억', amount: 100_000_000 },
  { label: '+5억', amount: 500_000_000 },
] as const;

const DEFENSE_FUND_ZONE_LABELS: Record<DefenseFundZone, string> = {
  seoul: '방공제 5,500만',
  overconcentration: '방공제 4,800만',
  metro: '방공제 2,800만',
  other: '방공제 2,500만',
};

export interface HomeHeroCalculatorProps {
  hasMortgageLimitCalculator: boolean;
}

export function HomeHeroCalculator({
  hasMortgageLimitCalculator,
}: HomeHeroCalculatorProps) {
  const [salePrice, setSalePrice] = useState<number>(0);
  const [selectedSidoCode, setSelectedSidoCode] = useState<string>('');
  const [regionCode, setRegionCode] = useState<string>('');
  const hasTrackedCalculateRef = useRef(false);

  const selectedSido = useMemo(
    () => REGION_OPTIONS.find(sido => sido.code === selectedSidoCode),
    [selectedSidoCode]
  );

  const selectedDistrict = useMemo(
    () =>
      selectedSido?.districts.find(district => district.code === regionCode),
    [selectedSido, regionCode]
  );

  const resolvedRegion = useMemo(
    () => (regionCode ? resolveHousingRegion(regionCode) : null),
    [regionCode]
  );

  const estimate = useMemo(
    () => calculateHomeHeroExtraCosts(salePrice, regionCode),
    [salePrice, regionCode]
  );

  const trackFirstCalculation = (nextSalePrice: number, nextRegion: string) => {
    if (nextSalePrice > 0 && !hasTrackedCalculateRef.current) {
      hasTrackedCalculateRef.current = true;
      trackGaEvent('home_hero_calculate', {
        has_region: Boolean(nextRegion && resolveHousingRegion(nextRegion)),
      });
    }
  };

  const handleSalePriceInputChange = (raw: string) => {
    const digits = raw.replace(/[^\d]/g, '');
    const nextPrice = digits === '' ? 0 : Number.parseInt(digits, 10);
    const safePrice = Number.isFinite(nextPrice) ? nextPrice : 0;
    setSalePrice(safePrice);
    trackFirstCalculation(safePrice, regionCode);
  };

  const handleQuickAdd = (amount: number) => {
    const nextPrice = salePrice + amount;
    setSalePrice(nextPrice);
    trackFirstCalculation(nextPrice, regionCode);
  };

  const handleClearPrice = () => {
    setSalePrice(0);
  };

  const handleSidoChange = (nextSidoCode: string) => {
    setSelectedSidoCode(nextSidoCode);
    const nextSido = REGION_OPTIONS.find(sido => sido.code === nextSidoCode);
    const firstDistrictCode = nextSido?.districts[0]?.code ?? '';
    setRegionCode(firstDistrictCode);
  };

  const trimmedRegionCode = regionCode.trim();
  const validRegionCode =
    trimmedRegionCode && resolveHousingRegion(trimmedRegionCode)
      ? trimmedRegionCode
      : null;

  const costCalculatorHref = buildHomeHeroCostCalculatorHref(validRegionCode);
  const mortgageLimitHref = buildHomeHeroMortgageLimitHref(validRegionCode);

  const persistHeroFundsHandoff = () => {
    writeHandoff('zento:funds-handoff:v1', {
      salePrice,
      ...(validRegionCode ? { regionCode: validRegionCode } : {}),
    });
  };

  return (
    <Card
      aria-label="매매가 부대비용 간편 계산"
      className="border-hairline bg-card shadow-subtle"
    >
      <CardContent className="space-y-5 p-5 sm:p-6">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label
              htmlFor="home-hero-sale-price"
              className="flex items-center gap-1.5 text-sm font-bold text-foreground"
            >
              <CalculatorIcon
                aria-hidden="true"
                className="size-4 text-primary-deep dark:text-primary"
              />
              매매가
            </Label>
            {salePrice > 0 ? (
              <span className="rounded-full border border-primary/20 bg-cream-soft px-2.5 py-0.5 text-xs font-semibold text-primary-deep tabular-nums dark:bg-cream/35 dark:text-primary">
                {formatCurrencyToKoreanUnits(salePrice)}
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <Input
              id="home-hero-sale-price"
              type="text"
              inputMode="numeric"
              value={salePrice > 0 ? salePrice.toLocaleString('ko-KR') : ''}
              onChange={event => handleSalePriceInputChange(event.target.value)}
              placeholder="매매가를 입력하세요 (예: 500,000,000)"
              className="h-11 bg-canvas text-base tabular-nums"
            />
            <span className="shrink-0 text-sm font-semibold text-foreground">
              원
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK_ADD_AMOUNTS.map(item => (
              <Button
                key={item.label}
                type="button"
                variant="outline"
                size="xs"
                onClick={() => handleQuickAdd(item.amount)}
                className="rounded-md px-2.5"
              >
                {item.label}
              </Button>
            ))}
            {salePrice > 0 ? (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={handleClearPrice}
                className="ml-auto gap-1 px-2 text-muted-foreground"
              >
                <RotateCcwIcon aria-hidden="true" className="size-3" />
                지우기
              </Button>
            ) : null}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-sm font-bold text-foreground">소재지</span>
            <span className="text-xs text-muted-foreground">
              선택 시 지역별 채권·방공제·규제 반영
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="space-y-1">
              <Label
                htmlFor="home-hero-region-sido"
                className="text-xs font-semibold text-muted-foreground"
              >
                시·도
              </Label>
              <Select value={selectedSidoCode} onValueChange={handleSidoChange}>
                <SelectTrigger id="home-hero-region-sido" className="w-full">
                  <SelectValue placeholder="시·도 선택" />
                </SelectTrigger>
                <SelectContent>
                  {REGION_OPTIONS.map(sido => (
                    <SelectItem key={sido.code} value={sido.code}>
                      {sido.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label
                htmlFor="home-hero-region-district"
                className="text-xs font-semibold text-muted-foreground"
              >
                시·군·구
              </Label>
              <Select
                value={regionCode}
                onValueChange={setRegionCode}
                disabled={!selectedSido}
              >
                <SelectTrigger
                  id="home-hero-region-district"
                  className="w-full"
                >
                  <SelectValue
                    placeholder={
                      selectedSido ? '시·군·구 선택' : '시·도를 먼저 선택'
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {(selectedSido?.districts ?? []).map(district => (
                    <SelectItem key={district.code} value={district.code}>
                      {district.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {resolvedRegion && estimate?.region ? (
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge
                  variant={
                    resolvedRegion.isTaxAdjusted ? 'default' : 'secondary'
                  }
                >
                  {resolvedRegion.isTaxAdjusted
                    ? '조정대상지역'
                    : '비조정대상지역'}
                </Badge>
                <Badge variant="outline">
                  채권:{' '}
                  {estimate.region.isMetro ? '특별시·광역시' : '그 외 지역'}
                </Badge>
                <Badge variant="outline">
                  {DEFENSE_FUND_ZONE_LABELS[resolvedRegion.defenseFundZone]}
                </Badge>
              </div>
              {selectedDistrict?.defenseFundZoneSplit ? (
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  일부 읍·면 지역({selectedDistrict.defenseFundZoneSplit.areas}
                  )은 방공제 기준이 다를 수 있습니다.
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        {estimate ? (
          <div
            data-testid="home-hero-result"
            className="space-y-4 rounded-xl border border-beige-deep/80 bg-cream-soft/75 p-4 dark:border-hairline dark:bg-cream/25"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-primary-deep dark:text-primary">
                예상 부대비용 계산 결과
              </span>
              <span className="rounded-full border border-hairline bg-card px-2.5 py-0.5 text-[11px] font-semibold text-foreground">
                {estimate.assumptionLabel}
              </span>
            </div>

            <dl className="space-y-2.5 text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="space-y-0.5">
                  <span className="block font-medium text-foreground">
                    취득세·지방교육세 등 세금
                  </span>
                  <span className="block text-[11px] text-muted-foreground">
                    취득세 {estimate.acquisitionTax.toLocaleString('ko-KR')}원 ·
                    지방교육세{' '}
                    {estimate.localEducationTax.toLocaleString('ko-KR')}원
                  </span>
                </dt>
                <dd className="shrink-0 font-semibold text-foreground tabular-nums">
                  {estimate.taxesTotal.toLocaleString('ko-KR')}원
                </dd>
              </div>

              <div className="flex items-baseline justify-between gap-3">
                <dt className="space-y-0.5">
                  <span className="block font-medium text-foreground">
                    중개보수·채권 등 기타 부대비용
                  </span>
                  <span className="block text-[11px] text-muted-foreground">
                    중개보수 {estimate.brokerageFee.toLocaleString('ko-KR')}원 ·
                    채권(추정){' '}
                    {estimate.nationalHousingBond.toLocaleString('ko-KR')}원 등
                  </span>
                </dt>
                <dd className="shrink-0 font-semibold text-foreground tabular-nums">
                  {estimate.otherCostsTotal.toLocaleString('ko-KR')}원
                </dd>
              </div>

              <div className="flex items-baseline justify-between gap-3 border-t border-hairline pt-2.5">
                <dt className="font-bold text-foreground">
                  예상 부대비용 합계
                </dt>
                <dd className="shrink-0 text-lg font-bold text-primary-deep tabular-nums dark:text-primary">
                  {estimate.totalExtraCosts.toLocaleString('ko-KR')}원
                </dd>
              </div>
            </dl>

            <p className="text-[11px] leading-relaxed text-muted-foreground">
              * 시가표준액은 매매가의 70% 가정, 법무사·관리비예치금·기본
              이사비·예비비(5%)를 포함한 추정치입니다.
            </p>

            <div className="space-y-2 pt-0.5">
              <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
                <Button asChild size="lg" className="w-full sm:flex-1">
                  <Link
                    href={costCalculatorHref}
                    onClick={() => {
                      persistHeroFundsHandoff();
                      trackGaEvent('home_hero_cta_click', {
                        target_tool: 'home-buying-funds-calculator',
                      });
                    }}
                  >
                    필요한 현금 전체 보기
                    <ArrowRightIcon aria-hidden="true" className="size-4" />
                  </Link>
                </Button>

                {hasMortgageLimitCalculator ? (
                  <Button
                    asChild
                    variant="onCream"
                    size="lg"
                    className="w-full sm:w-auto"
                  >
                    <Link
                      href={mortgageLimitHref}
                      onClick={() => {
                        persistHeroFundsHandoff();
                        trackGaEvent('home_hero_cta_click', {
                          target_tool: 'mortgage-limit-calculator',
                        });
                      }}
                    >
                      대출 한도 보기
                    </Link>
                  </Button>
                ) : null}
              </div>

              {!hasMortgageLimitCalculator ? (
                <p className="text-right text-xs">
                  <Link
                    href="/tools/dsr-calculator"
                    onClick={() =>
                      trackGaEvent('home_hero_cta_click', {
                        target_tool: 'dsr-calculator',
                      })
                    }
                    className="font-semibold text-primary-deep underline underline-offset-4 hover:text-primary dark:text-primary"
                  >
                    소득 기준 대출 한도는 DSR 계산기에서
                  </Link>
                </p>
              ) : null}
            </div>
          </div>
        ) : (
          <div
            data-testid="home-hero-empty"
            className="rounded-xl border border-dashed border-hairline-strong bg-surface/65 px-4 py-4 text-xs leading-relaxed text-muted-foreground"
          >
            매매가를 입력하면 취득세·중개보수·부대비용 합계를 바로 계산합니다.
            예시 금액으로 미리 계산하지 않고 입력한 금액만 반영합니다.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
