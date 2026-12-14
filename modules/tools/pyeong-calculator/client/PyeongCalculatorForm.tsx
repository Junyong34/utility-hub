'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import {
  CalculatorResetMenu,
  SharePreviewBanner,
  SharedSuggestionBanner,
} from '@/modules/calculator-session/client';
import { Button } from '@/shared/ui/button';
import { Card, CardContent } from '@/shared/ui/card';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { ToggleGroup, ToggleGroupItem } from '@/shared/ui/toggle-group';
import { COMMON_EXCLUSIVE_AREAS, type AreaUnit } from '../public.ts';
import { PyeongResultHero, SupplyAreaComparisonView } from '../ui.ts';
import { ShareButton } from './ShareButton.tsx';
import { UnitPriceSection } from './UnitPriceSection.tsx';
import { usePyeongCalculator } from './usePyeongCalculator.ts';

const UNIT_LABELS: Record<AreaUnit, { toggle: string; input: string }> = {
  sqm: { toggle: '㎡ → 평', input: '전용면적 (㎡)' },
  pyeong: { toggle: '평 → ㎡', input: '면적 (평)' },
};

const NEXT_STEPS = [
  { href: '/tools/home-buying-funds-calculator', label: '필요한 현금 계산' },
  { href: '/tools/loan-calculator', label: '월 상환액 계산' },
];

export function PyeongCalculatorForm() {
  const {
    unit,
    areas,
    area,
    supply,
    conversion,
    supplyResult,
    price,
    priceSectionOpen,
    setPriceSectionOpen,
    setUnit,
    setArea,
    setSupply,
    selectPreset,
    reset,
    resetAll,
    buildShareUrl,
    isSharePreview,
    returnToMyConditions,
    applySharedConditions,
    suggestionItems,
  } = usePyeongCalculator();

  return (
    <div className="space-y-8">
      <Card>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-muted-foreground">
              조건 입력
            </p>
            <CalculatorResetMenu
              scopeLabel="평수·평당가 계산기"
              onResetCurrent={reset}
              onResetAll={resetAll}
            />
          </div>

          {isSharePreview ? (
            <SharePreviewBanner
              onReturnToMine={returnToMyConditions}
              onApplyShared={applySharedConditions}
            />
          ) : null}

          <SharedSuggestionBanner items={suggestionItems} />

          <PyeongResultHero conversion={conversion} />

          <ToggleGroup
            type="single"
            value={unit}
            onValueChange={value => {
              if (value === 'sqm' || value === 'pyeong') {
                setUnit(value);
              }
            }}
            aria-label="환산 방향"
            className="justify-start"
          >
            {(Object.keys(UNIT_LABELS) as AreaUnit[]).map(key => (
              <ToggleGroupItem
                key={key}
                value={key}
                variant="outline"
                className="px-4"
              >
                {UNIT_LABELS[key].toggle}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>

          <div className="space-y-2">
            <Label htmlFor="pyeong-area" className="text-base font-bold">
              {UNIT_LABELS[unit].input}
            </Label>
            <div className="flex items-center gap-2">
              <Input
                id="pyeong-area"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={area}
                onChange={event => setArea(event.target.value)}
                placeholder={unit === 'sqm' ? '예: 84' : '예: 25'}
                aria-invalid={area !== '' && conversion === null}
                className="max-w-48 text-right text-lg tabular-nums"
              />
              <span className="text-muted-foreground">
                {unit === 'sqm' ? '㎡' : '평'}
              </span>
            </div>
            {area !== '' && conversion === null ? (
              <p role="alert" className="text-sm text-destructive">
                0보다 큰 숫자로 입력해 주세요.
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">
              자주 찾는 면적
            </p>
            <div className="flex flex-wrap gap-2">
              {COMMON_EXCLUSIVE_AREAS.map(preset => {
                const selected =
                  unit === 'sqm' && conversion?.input === preset.squareMeters;
                return (
                  <Button
                    key={preset.squareMeters}
                    type="button"
                    size="sm"
                    variant={selected ? 'default' : 'outline'}
                    aria-pressed={selected}
                    onClick={() => selectPreset(preset.squareMeters)}
                  >
                    {preset.label}
                  </Button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 rounded-lg border border-hairline-soft px-4 py-4">
            <div>
              <h2 className="font-semibold">공급면적도 같이 보기 (선택)</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                분양 공고의 공급면적을 넣으면 흔히 말하는 &lsquo;○○평형&rsquo;과
                실제 전용 평수를 나란히 보여줍니다.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="pyeong-supply">공급면적 (㎡)</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="pyeong-supply"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={supply}
                  onChange={event => setSupply(event.target.value)}
                  placeholder="예: 112.4"
                  className="max-w-48 text-right tabular-nums"
                />
                <span className="text-muted-foreground">㎡</span>
              </div>
            </div>
            <SupplyAreaComparisonView result={supplyResult} />
          </div>

          <UnitPriceSection
            unit={unit}
            areas={areas}
            price={price}
            open={priceSectionOpen}
            onOpenChange={setPriceSectionOpen}
          />

          <div className="flex flex-wrap gap-2">
            <ShareButton buildShareUrl={buildShareUrl} />
          </div>
        </CardContent>
      </Card>

      <section aria-labelledby="pyeong-next-title" className="space-y-3">
        <h2 id="pyeong-next-title" className="text-lg font-bold">
          다음 계산
        </h2>
        <div className="flex flex-wrap gap-2">
          {NEXT_STEPS.map(step => (
            <Button key={step.href} asChild variant="secondary">
              <Link href={step.href}>
                {step.label}
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </Button>
          ))}
        </div>
      </section>
    </div>
  );
}
