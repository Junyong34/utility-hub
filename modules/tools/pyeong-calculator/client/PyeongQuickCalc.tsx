'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeftRight, ArrowRight } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import {
  COMMON_EXCLUSIVE_AREAS,
  DEFAULT_EXCLUSIVE_AREA,
  buildPyeongCalculatorHref,
  convertAreaInput,
  formatAreaResult,
  sanitizeAreaText,
  type AreaUnit,
} from '../public.ts';

const QUICK_PRESETS = COMMON_EXCLUSIVE_AREAS.filter(
  preset => preset.squareMeters === 59 || preset.squareMeters === 84
);

/** 허브 화면 안에서 쓰는 평수 빠른 계산. 자세한 계산은 평수 계산기로 넘긴다. */
export function PyeongQuickCalc() {
  const [unit, setUnit] = useState<AreaUnit>('sqm');
  const [area, setArea] = useState(DEFAULT_EXCLUSIVE_AREA);
  const conversion = convertAreaInput(area, unit);
  const inputUnitLabel = unit === 'sqm' ? '㎡' : '평';

  const result = conversion
    ? unit === 'sqm'
      ? `약 ${formatAreaResult(conversion.pyeong)}평`
      : `약 ${formatAreaResult(conversion.squareMeters)}㎡`
    : '—';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="quick-pyeong-area" className="sr-only">
          {unit === 'sqm' ? '전용면적 (㎡)' : '면적 (평)'}
        </label>
        <span aria-hidden="true" className="text-sm text-muted-foreground">
          {unit === 'sqm' ? '전용면적' : '면적'}
        </span>
        <Input
          id="quick-pyeong-area"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={area}
          onChange={event => setArea(sanitizeAreaText(event.target.value))}
          className="w-24 text-right tabular-nums"
        />
        <span className="text-muted-foreground">{inputUnitLabel} =</span>
        <output
          htmlFor="quick-pyeong-area"
          aria-live="polite"
          data-testid="quick-pyeong-result"
          className="text-2xl font-bold tabular-nums text-primary"
        >
          {result}
        </output>
      </div>

      <div className="flex flex-wrap gap-2">
        {QUICK_PRESETS.map(preset => (
          <Button
            key={preset.squareMeters}
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              setUnit('sqm');
              setArea(String(preset.squareMeters));
            }}
          >
            {preset.label}
          </Button>
        ))}
        <Button
          type="button"
          size="sm"
          variant="outline"
          aria-pressed={unit === 'pyeong'}
          onClick={() => setUnit(unit === 'sqm' ? 'pyeong' : 'sqm')}
        >
          <ArrowLeftRight aria-hidden="true" className="size-3.5" />
          {unit === 'sqm' ? '평 → ㎡' : '㎡ → 평'}
        </Button>
      </div>

      <Link
        href={buildPyeongCalculatorHref({ area, unit })}
        className="inline-flex items-center gap-1 text-sm font-semibold text-primary-deep hover:underline dark:text-primary"
      >
        전용·공급면적까지 자세히 계산
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </div>
  );
}
