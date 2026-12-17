import * as React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import type {
  ApartmentAreaFilter,
  ApartmentSortKey,
} from '../domain/contract.ts';
import {
  formatPriceRangeChipLabel,
  formatTenMillionAmountKorean,
  parseTenMillionSingleValue,
} from '../domain/explore-filters.ts';

export interface ApartmentFilterBarProps {
  resetControl: React.ReactNode;
  dongs: readonly string[];
  dong: string;
  areaFilter: ApartmentAreaFilter;
  minPriceWon: number | null;
  maxPriceWon: number | null;
  minHouseholds: number | null;
  maxAgeYears: number | null;
  sortBy: ApartmentSortKey;
  totalFilteredCount: number | null;
  excludedMissingCount: number;
  railRef: React.RefObject<HTMLDivElement | null>;
  canScrollPrev: boolean;
  canScrollNext: boolean;
  onRailScroll: () => void;
  onScrollRailStep: (direction: 'prev' | 'next') => void;
  onRailFocusCapture: (event: React.FocusEvent<HTMLDivElement>) => void;
  onRailMouseDown: (event: React.MouseEvent<HTMLDivElement>) => void;
  pricePopoverOpen: boolean;
  minPriceDraft: string;
  maxPriceDraft: string;
  priceValidationError: string | null;
  onPricePopoverOpenChange: (open: boolean) => void;
  onChangeMinPriceDraft: (value: string) => void;
  onChangeMaxPriceDraft: (value: string) => void;
  onFillPricePreset: (minText: string, maxText: string) => void;
  onApplyPriceDraft: () => void;
  onCancelPriceDraft: () => void;
  onChangeDong: (dong: string) => void;
  onChangeAreaFilter: (areaFilter: ApartmentAreaFilter) => void;
  onChangeMinHouseholds: (minHouseholds: number | null) => void;
  onChangeMaxAgeYears: (maxAgeYears: number | null) => void;
  onChangeSortBy: (sortBy: ApartmentSortKey) => void;
}

const PRICE_PRESETS = [
  { label: '전체', min: '', max: '' },
  { label: '9억 이하', min: '', max: '90' },
  { label: '12억 이하', min: '', max: '120' },
  { label: '15억 이하', min: '', max: '150' },
] as const;

function renderDraftHelperText(draft: string): string {
  const trimmed = draft.trim();
  if (!trimmed) return '제한 없음';
  const parsed = parseTenMillionSingleValue(trimmed);
  if (!parsed.valid || parsed.units === null) {
    return '1,000만 원 단위 정수 입력';
  }
  return formatTenMillionAmountKorean(parsed.units);
}

export function ApartmentFilterBar({
  resetControl,
  dongs,
  dong,
  areaFilter,
  minPriceWon,
  maxPriceWon,
  minHouseholds,
  maxAgeYears,
  sortBy,
  totalFilteredCount,
  excludedMissingCount,
  railRef,
  canScrollPrev,
  canScrollNext,
  onRailScroll,
  onScrollRailStep,
  onRailFocusCapture,
  onRailMouseDown,
  pricePopoverOpen,
  minPriceDraft,
  maxPriceDraft,
  priceValidationError,
  onPricePopoverOpenChange,
  onChangeMinPriceDraft,
  onChangeMaxPriceDraft,
  onFillPricePreset,
  onApplyPriceDraft,
  onCancelPriceDraft,
  onChangeDong,
  onChangeAreaFilter,
  onChangeMinHouseholds,
  onChangeMaxAgeYears,
  onChangeSortBy,
}: ApartmentFilterBarProps) {
  const priceActive = minPriceWon !== null || maxPriceWon !== null;
  const minHelperText = renderDraftHelperText(minPriceDraft);
  const maxHelperText = renderDraftHelperText(maxPriceDraft);

  return (
    <div className="space-y-2">
      {/* 1줄 고정 높이 필터 레일 */}
      <div className="flex items-center gap-1">
        {canScrollPrev ? (
          <Button
            type="button"
            size="icon-xs"
            variant="outline"
            aria-label="이전 필터 보기"
            onClick={() => onScrollRailStep('prev')}
            className="hidden h-7 w-7 shrink-0 rounded-full lg:inline-flex"
          >
            <ChevronLeft aria-hidden="true" className="size-3.5" />
          </Button>
        ) : null}

        <div className="relative min-w-0 flex-1">
          <div
            ref={railRef}
            role="group"
            aria-label="단지 조건 필터"
            onScroll={onRailScroll}
            onFocusCapture={onRailFocusCapture}
            onMouseDown={onRailMouseDown}
            className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <select
              aria-label="법정동 필터"
              value={dong}
              onChange={event => onChangeDong(event.target.value)}
              className={cn(
                'h-8 shrink-0 rounded-full border px-2.5 text-xs font-medium transition-colors',
                dong !== 'all'
                  ? 'border-primary bg-cream-soft text-foreground'
                  : 'border-hairline-strong bg-canvas text-foreground'
              )}
            >
              <option value="all">
                {dongs.some(name => /[읍면]$/.test(name))
                  ? '읍·면·동 전체'
                  : '동 전체'}
              </option>
              {dongs.map(item => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <Button
              type="button"
              size="xs"
              variant={areaFilter === 'band-59' ? 'secondary' : 'outline'}
              aria-pressed={areaFilter === 'band-59'}
              onClick={() =>
                onChangeAreaFilter(areaFilter === 'band-59' ? 'all' : 'band-59')
              }
              className={cn(
                'h-8 shrink-0 rounded-full px-2.5 text-xs',
                areaFilter === 'band-59' ? 'border-primary' : ''
              )}
            >
              59㎡대
            </Button>

            <Button
              type="button"
              size="xs"
              variant={areaFilter === 'band-84' ? 'secondary' : 'outline'}
              aria-pressed={areaFilter === 'band-84'}
              onClick={() =>
                onChangeAreaFilter(areaFilter === 'band-84' ? 'all' : 'band-84')
              }
              className={cn(
                'h-8 shrink-0 rounded-full px-2.5 text-xs',
                areaFilter === 'band-84' ? 'border-primary' : ''
              )}
            >
              84㎡대
            </Button>

            <select
              aria-label="전용면적 구간 필터"
              value={areaFilter}
              onChange={event =>
                onChangeAreaFilter(event.target.value as ApartmentAreaFilter)
              }
              className={cn(
                'h-8 shrink-0 rounded-full border px-2.5 text-xs font-medium transition-colors',
                areaFilter !== 'all'
                  ? 'border-primary bg-cream-soft text-foreground'
                  : 'border-hairline-strong bg-canvas text-foreground'
              )}
            >
              <option value="all">면적 전체</option>
              <option value="band-59">59㎡대 (59~60㎡ 미만)</option>
              <option value="band-84">84㎡대 (84~85㎡ 미만)</option>
              <option value="le60">60㎡ 이하</option>
              <option value="gt60-le85">60 초과~85㎡ 이하</option>
              <option value="gt85">85㎡ 초과</option>
            </select>

            <Popover
              open={pricePopoverOpen}
              onOpenChange={onPricePopoverOpenChange}
            >
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  size="xs"
                  variant={
                    priceActive || pricePopoverOpen ? 'secondary' : 'outline'
                  }
                  aria-expanded={pricePopoverOpen}
                  className={cn(
                    'h-8 shrink-0 rounded-full px-2.5 text-xs',
                    priceActive ? 'border-primary' : ''
                  )}
                >
                  {formatPriceRangeChipLabel(minPriceWon, maxPriceWon)}
                </Button>
              </PopoverTrigger>
              <PopoverContent
                aria-label="거래가 범위 (천만 원 단위)"
                align="start"
                sideOffset={8}
                className="max-h-[var(--radix-popover-content-available-height)] w-[min(21rem,calc(100vw-24px))] space-y-3 overflow-y-auto p-3.5 text-xs"
              >
                <div className="space-y-1">
                  <p className="font-semibold text-foreground">
                    거래가 범위 (천만 원 단위)
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    1단위가 1,000만 원입니다. 예: 95 입력 시 9억 5천만 원
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {PRICE_PRESETS.map(preset => {
                    const isDraftMatch =
                      minPriceDraft.trim() === preset.min &&
                      maxPriceDraft.trim() === preset.max;
                    return (
                      <Button
                        key={preset.label}
                        type="button"
                        size="xs"
                        variant={isDraftMatch ? 'secondary' : 'outline'}
                        onClick={() =>
                          onFillPricePreset(preset.min, preset.max)
                        }
                        className="h-7 rounded-full px-2.5 text-[11px]"
                      >
                        {preset.label}
                      </Button>
                    );
                  })}
                </div>

                <form
                  onSubmit={event => {
                    event.preventDefault();
                    onApplyPriceDraft();
                  }}
                  className="space-y-2.5"
                >
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="block text-[11px] font-medium text-foreground">
                        최소 거래가(천만 원)
                      </span>
                      <input
                        id="filter-price-min-ten-million"
                        aria-label="최소 거래가(천만 원)"
                        type="text"
                        inputMode="numeric"
                        placeholder="예: 95"
                        value={minPriceDraft}
                        onChange={event =>
                          onChangeMinPriceDraft(event.target.value)
                        }
                        className="h-9 w-full rounded-md border border-input bg-canvas px-2.5 text-xs text-foreground tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                      <span className="block text-[11px] text-muted-foreground tabular-nums">
                        {minHelperText}
                      </span>
                    </label>

                    <label className="space-y-1">
                      <span className="block text-[11px] font-medium text-foreground">
                        최대 거래가(천만 원)
                      </span>
                      <input
                        id="filter-price-max-ten-million"
                        aria-label="최대 거래가(천만 원)"
                        type="text"
                        inputMode="numeric"
                        placeholder="예: 120"
                        value={maxPriceDraft}
                        onChange={event =>
                          onChangeMaxPriceDraft(event.target.value)
                        }
                        className="h-9 w-full rounded-md border border-input bg-canvas px-2.5 text-xs text-foreground tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                      <span className="block text-[11px] text-muted-foreground tabular-nums">
                        {maxHelperText}
                      </span>
                    </label>
                  </div>

                  {priceValidationError ? (
                    <p
                      role="alert"
                      data-testid="filter-price-error"
                      className="rounded-md border border-destructive/30 bg-destructive/10 px-2.5 py-1.5 text-[11px] font-medium text-destructive"
                    >
                      {priceValidationError}
                    </p>
                  ) : null}

                  <div className="flex items-center justify-end gap-1.5 pt-1">
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={onCancelPriceDraft}
                    >
                      취소
                    </Button>
                    <Button type="submit" size="xs">
                      적용
                    </Button>
                  </div>
                </form>
              </PopoverContent>
            </Popover>

            <select
              aria-label="세대수 필터"
              value={minHouseholds === null ? 'all' : String(minHouseholds)}
              onChange={event => {
                const val = event.target.value;
                onChangeMinHouseholds(val === 'all' ? null : Number(val));
              }}
              className={cn(
                'h-8 shrink-0 rounded-full border px-2.5 text-xs font-medium transition-colors',
                minHouseholds !== null
                  ? 'border-primary bg-cream-soft text-foreground'
                  : 'border-hairline-strong bg-canvas text-foreground'
              )}
            >
              <option value="all">세대수 전체</option>
              <option value="300">300세대 이상</option>
              <option value="500">500세대 이상</option>
              <option value="1000">1,000세대 이상</option>
            </select>

            <select
              aria-label="준공연도 필터"
              value={maxAgeYears === null ? 'all' : String(maxAgeYears)}
              onChange={event => {
                const val = event.target.value;
                onChangeMaxAgeYears(val === 'all' ? null : Number(val));
              }}
              className={cn(
                'h-8 shrink-0 rounded-full border px-2.5 text-xs font-medium transition-colors',
                maxAgeYears !== null
                  ? 'border-primary bg-cream-soft text-foreground'
                  : 'border-hairline-strong bg-canvas text-foreground'
              )}
            >
              <option value="all">준공 전체</option>
              <option value="10">10년 이내</option>
              <option value="20">20년 이내</option>
            </select>
          </div>

          {canScrollPrev ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-canvas to-transparent"
            />
          ) : null}
          {canScrollNext ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-canvas to-transparent"
            />
          ) : null}
        </div>

        {canScrollNext ? (
          <Button
            type="button"
            size="icon-xs"
            variant="outline"
            aria-label="다음 필터 보기"
            onClick={() => onScrollRailStep('next')}
            className="hidden h-7 w-7 shrink-0 rounded-full lg:inline-flex"
          >
            <ChevronRight aria-hidden="true" className="size-3.5" />
          </Button>
        ) : null}
        {resetControl}
      </div>

      {/* 결과 요약 & 정렬 */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline-soft pt-2 text-caption text-muted-foreground">
        <span role="status">
          {totalFilteredCount === null ? (
            '실거래 확인 필요'
          ) : (
            <>
              검색 결과{' '}
              <strong className="font-semibold text-foreground tabular-nums">
                {totalFilteredCount}곳
              </strong>
            </>
          )}
          {excludedMissingCount > 0
            ? ` · 정보 없음 ${excludedMissingCount}곳 제외`
            : ''}
        </span>
        <select
          aria-label="정렬 기준"
          value={sortBy}
          onChange={event =>
            onChangeSortBy(event.target.value as ApartmentSortKey)
          }
          className="h-7 rounded-md border border-hairline bg-canvas px-2 text-xs font-medium text-foreground"
        >
          <option value="recent">최근 거래순</option>
          <option value="price-asc">낮은 가격순</option>
          <option value="households-desc">세대수순</option>
        </select>
      </div>
    </div>
  );
}
