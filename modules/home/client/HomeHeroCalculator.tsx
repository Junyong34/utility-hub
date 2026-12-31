'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRightIcon, CalculatorIcon, RotateCcwIcon } from 'lucide-react';

import {
  AutoFillProvenanceHint,
  CalculatorResetMenu,
  SharedSuggestionBanner,
  readCalculatorSession,
  subscribeCalculatorSession,
  updateCalculatorSession,
  type SuggestionGroupItem,
} from '@/modules/calculator-session/client';
import {
  CALCULATOR_TOOL_LABELS,
  applySuggestedField,
  clearToolField,
  commitToolField,
  dismissSuggestion,
  recordAutoFilledField,
  resetSingleTool,
  resolveFieldHydration,
  resolvePurchasePairHydration,
  type CalculatorSessionState,
  type CalculatorToolId,
  type FieldSuggestion,
} from '@/modules/calculator-session/public';
import {
  listRegionOptions,
  resolveHousingRegion,
  type DefenseFundZone,
} from '@/modules/housing-region/public';
import { trackGaEvent } from '@/shared/client/analytics';
import { clearHandoff, writeHandoff } from '@/shared/client/session-handoff';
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
  type HomeHeroCostItem,
} from '../domain/hero-estimate.ts';

const TOOL_ID: CalculatorToolId = 'home-hero';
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

function formatCostItems(items: readonly HomeHeroCostItem[]): string {
  return items
    .map(item => `${item.label} ${item.amount.toLocaleString('ko-KR')}원`)
    .join(' · ');
}

function findSidoCodeForRegion(regionCode: string): string {
  if (!regionCode) return '';
  return (
    REGION_OPTIONS.find(sido =>
      sido.districts.some(district => district.code === regionCode)
    )?.code ?? ''
  );
}

function formatRegionLabel(regionCode: string): string {
  for (const sido of REGION_OPTIONS) {
    const district = sido.districts.find(item => item.code === regionCode);
    if (district) {
      return `${sido.name} ${district.name}`;
    }
  }
  return regionCode;
}

export interface HomeApartmentSaleHandoff {
  complexId: string;
  complexName: string;
  districtCode: string;
  salePriceWon: number;
  exclusiveAreaM2: number;
  contractDate: string;
  floor: number;
  sourceLabel: string;
  asOfDate: string;
}

export interface HomeHeroCalculatorProps {
  hasMortgageLimitCalculator: boolean;
  variant?: 'default' | 'home-compact';
  pendingApartmentSale?: HomeApartmentSaleHandoff | null;
  onClearPendingSale?: () => void;
}

export function HomeHeroCalculator({
  hasMortgageLimitCalculator,
  variant = 'default',
  pendingApartmentSale = null,
  onClearPendingSale,
}: HomeHeroCalculatorProps) {
  const isCompact = variant === 'home-compact';
  const [salePrice, setSalePrice] = useState<number>(0);
  const [selectedSidoCode, setSelectedSidoCode] = useState<string>('');
  const [regionCode, setRegionCode] = useState<string>('');
  const [exclusiveAreaM2, setExclusiveAreaM2] = useState<number | null>(null);
  const [isOver85m2Choice, setIsOver85m2Choice] = useState<boolean | null>(
    null
  );
  const [appliedSaleMeta, setAppliedSaleMeta] = useState<{
    complexName: string;
    contractDate: string;
    exclusiveAreaM2: number;
    floor: number;
    modified: boolean;
  } | null>(null);
  const [pendingConflictSale, setPendingConflictSale] =
    useState<HomeApartmentSaleHandoff | null>(null);
  const [priceAutoSource, setPriceAutoSource] =
    useState<CalculatorToolId | null>(null);
  const [regionAutoSource, setRegionAutoSource] =
    useState<CalculatorToolId | null>(null);
  const [priceSuggestion, setPriceSuggestion] =
    useState<FieldSuggestion<'purchase.priceWon'> | null>(null);
  const [regionSuggestion, setRegionSuggestion] =
    useState<FieldSuggestion<'purchase.regionCode'> | null>(null);
  const [sessionGeneration, setSessionGeneration] = useState<number>(0);

  const hasTrackedCalculateRef = useRef(false);
  const didHydrateRef = useRef(false);
  const generationRef = useRef(0);
  const salePriceRef = useRef(0);
  const regionCodeRef = useRef('');
  const handledPendingRef = useRef<HomeApartmentSaleHandoff | null>(null);

  useEffect(() => {
    salePriceRef.current = salePrice;
    regionCodeRef.current = regionCode;
  }, [salePrice, regionCode]);

  useEffect(() => {
    const unsubscribe = subscribeCalculatorSession(nextState => {
      generationRef.current = nextState.generation;
      setSessionGeneration(nextState.generation);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active || didHydrateRef.current) return;
      didHydrateRef.current = true;

      const initialSession = readCalculatorSession();
      generationRef.current = initialSession.generation;
      setSessionGeneration(initialSession.generation);

      const { price: priceResolution, region: regionResolution } =
        resolvePurchasePairHydration(initialSession, {
          toolId: TOOL_ID,
          priceFieldName: 'salePrice',
          regionFieldName: 'regionCode',
        });

      let nextSession: CalculatorSessionState = initialSession;
      let sessionChanged = false;

      if (
        priceResolution.action === 'keep-draft' &&
        typeof priceResolution.draftValue === 'number'
      ) {
        setSalePrice(priceResolution.draftValue);
        setPriceAutoSource(
          priceResolution.draftProvenance === 'auto-filled'
            ? (priceResolution.draftSourceTool ?? null)
            : null
        );
      } else if (
        priceResolution.action === 'auto-fill' &&
        priceResolution.sharedEntry
      ) {
        setSalePrice(priceResolution.sharedEntry.value);
        setPriceAutoSource(priceResolution.sharedEntry.sourceTool);
        nextSession = recordAutoFilledField(nextSession, {
          toolId: TOOL_ID,
          fieldName: 'salePrice',
          value: priceResolution.sharedEntry.value,
          sourceTool: priceResolution.sharedEntry.sourceTool,
          appliedSeq: priceResolution.sharedEntry.seq,
        });
        sessionChanged = true;
      }

      if (
        regionResolution.action === 'keep-draft' &&
        typeof regionResolution.draftValue === 'string'
      ) {
        const nextRegion = regionResolution.draftValue;
        setRegionCode(nextRegion);
        setSelectedSidoCode(findSidoCodeForRegion(nextRegion));
        setRegionAutoSource(
          regionResolution.draftProvenance === 'auto-filled'
            ? (regionResolution.draftSourceTool ?? null)
            : null
        );
      } else if (
        regionResolution.action === 'auto-fill' &&
        regionResolution.sharedEntry
      ) {
        const nextRegion = regionResolution.sharedEntry.value;
        setRegionCode(nextRegion);
        setSelectedSidoCode(findSidoCodeForRegion(nextRegion));
        setRegionAutoSource(regionResolution.sharedEntry.sourceTool);
        nextSession = recordAutoFilledField(nextSession, {
          toolId: TOOL_ID,
          fieldName: 'regionCode',
          value: nextRegion,
          sourceTool: regionResolution.sharedEntry.sourceTool,
          appliedSeq: regionResolution.sharedEntry.seq,
        });
        sessionChanged = true;
      }

      setPriceSuggestion(priceResolution.suggestion);
      setRegionSuggestion(regionResolution.suggestion);

      if (sessionChanged) {
        updateCalculatorSession(() => nextSession, initialSession.generation);
      }
    });

    return () => {
      active = false;
    };
  }, []);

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

  const isAreaConfirmed = exclusiveAreaM2 !== null || isOver85m2Choice !== null;
  const resolvedIsOver85m2 =
    exclusiveAreaM2 !== null ? exclusiveAreaM2 > 85 : isOver85m2Choice === true;

  const estimate = useMemo(
    () =>
      calculateHomeHeroExtraCosts(salePrice, regionCode, {
        exclusiveAreaM2,
        isOver85m2: isOver85m2Choice,
      }),
    [salePrice, regionCode, exclusiveAreaM2, isOver85m2Choice]
  );

  const trackFirstCalculation = (nextSalePrice: number, nextRegion: string) => {
    if (nextSalePrice > 0 && !hasTrackedCalculateRef.current) {
      hasTrackedCalculateRef.current = true;
      trackGaEvent('home_hero_calculate', {
        has_region: Boolean(nextRegion && resolveHousingRegion(nextRegion)),
      });
    }
  };

  const commitSalePrice = useCallback((nextPrice: number) => {
    if (nextPrice > 0) {
      updateCalculatorSession(
        state =>
          commitToolField(state, {
            toolId: TOOL_ID,
            fieldName: 'salePrice',
            value: nextPrice,
            sharedKey: 'purchase.priceWon',
            sharedValue: nextPrice,
          }),
        generationRef.current
      );
    } else {
      updateCalculatorSession(
        state =>
          clearToolField(state, {
            toolId: TOOL_ID,
            fieldName: 'salePrice',
            emptyValue: 0,
            sharedKey: 'purchase.priceWon',
          }),
        generationRef.current
      );
    }
  }, []);

  const commitRegionCode = useCallback((nextRegionCode: string) => {
    const valid =
      nextRegionCode && resolveHousingRegion(nextRegionCode)
        ? nextRegionCode
        : '';
    if (valid) {
      updateCalculatorSession(
        state =>
          commitToolField(state, {
            toolId: TOOL_ID,
            fieldName: 'regionCode',
            value: valid,
            sharedKey: 'purchase.regionCode',
            sharedValue: valid,
          }),
        generationRef.current
      );
    } else {
      updateCalculatorSession(
        state =>
          clearToolField(state, {
            toolId: TOOL_ID,
            fieldName: 'regionCode',
            emptyValue: '',
            sharedKey: 'purchase.regionCode',
          }),
        generationRef.current
      );
    }
  }, []);

  const commitIsOver85m2 = useCallback((nextValue: boolean) => {
    updateCalculatorSession(
      state =>
        commitToolField(state, {
          toolId: TOOL_ID,
          fieldName: 'isOver85m2',
          value: nextValue,
          sharedKey: 'purchase.isOver85m2',
          sharedValue: nextValue,
        }),
      generationRef.current
    );
  }, []);

  const applyApartmentSale = useCallback(
    (sale: HomeApartmentSaleHandoff) => {
      const nextPrice = Math.floor(sale.salePriceWon);
      const nextRegion = resolveHousingRegion(sale.districtCode)
        ? sale.districtCode
        : '';
      const over85 = sale.exclusiveAreaM2 > 85;
      setSalePrice(nextPrice);
      setRegionCode(nextRegion);
      setSelectedSidoCode(findSidoCodeForRegion(nextRegion));
      setExclusiveAreaM2(sale.exclusiveAreaM2);
      setIsOver85m2Choice(over85);
      setPriceAutoSource(null);
      setRegionAutoSource(null);
      setPriceSuggestion(null);
      setRegionSuggestion(null);
      setAppliedSaleMeta({
        complexName: sale.complexName,
        contractDate: sale.contractDate,
        exclusiveAreaM2: sale.exclusiveAreaM2,
        floor: sale.floor,
        modified: false,
      });
      setPendingConflictSale(null);
      commitSalePrice(nextPrice);
      commitRegionCode(nextRegion);
      commitIsOver85m2(over85);
      onClearPendingSale?.();
    },
    [commitIsOver85m2, commitRegionCode, commitSalePrice, onClearPendingSale]
  );

  useEffect(() => {
    if (!pendingApartmentSale) {
      handledPendingRef.current = null;
      return;
    }
    if (handledPendingRef.current === pendingApartmentSale) return;
    handledPendingRef.current = pendingApartmentSale;

    const frame = requestAnimationFrame(() => {
      const hasExistingInput =
        salePriceRef.current > 0 || regionCodeRef.current !== '';
      if (hasExistingInput) {
        setPendingConflictSale(pendingApartmentSale);
      } else {
        applyApartmentSale(pendingApartmentSale);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [applyApartmentSale, pendingApartmentSale]);

  const handleSalePriceInputChange = (raw: string) => {
    const digits = raw.replace(/[^\d]/g, '');
    const nextPrice = digits === '' ? 0 : Number.parseInt(digits, 10);
    const safePrice = Number.isFinite(nextPrice) ? nextPrice : 0;
    setSalePrice(safePrice);
    setPriceAutoSource(null);
    setPriceSuggestion(null);
    setAppliedSaleMeta(prev => (prev ? { ...prev, modified: true } : null));
    commitSalePrice(safePrice);
    trackFirstCalculation(safePrice, regionCode);
  };

  const handleQuickAdd = (amount: number) => {
    const nextPrice = salePrice + amount;
    setSalePrice(nextPrice);
    setPriceAutoSource(null);
    setPriceSuggestion(null);
    setAppliedSaleMeta(prev => (prev ? { ...prev, modified: true } : null));
    commitSalePrice(nextPrice);
    trackFirstCalculation(nextPrice, regionCode);
  };

  const handleClearPrice = () => {
    setSalePrice(0);
    setPriceAutoSource(null);
    setPriceSuggestion(null);
    setAppliedSaleMeta(null);
    commitSalePrice(0);
  };

  const handleSidoChange = (nextSidoCode: string) => {
    setSelectedSidoCode(nextSidoCode);
    const nextSido = REGION_OPTIONS.find(sido => sido.code === nextSidoCode);
    const firstDistrictCode = nextSido?.districts[0]?.code ?? '';
    setRegionCode(firstDistrictCode);
    setRegionAutoSource(null);
    setRegionSuggestion(null);
    // 다른 지역으로 바꾸면 기존 단지·전용면적 연결을 해제한다.
    setExclusiveAreaM2(null);
    setIsOver85m2Choice(null);
    setAppliedSaleMeta(null);
    commitRegionCode(firstDistrictCode);
  };

  const handleDistrictChange = (nextDistrictCode: string) => {
    setRegionCode(nextDistrictCode);
    setRegionAutoSource(null);
    setRegionSuggestion(null);
    if (nextDistrictCode !== regionCode) {
      setExclusiveAreaM2(null);
      setIsOver85m2Choice(null);
      setAppliedSaleMeta(null);
    }
    commitRegionCode(nextDistrictCode);
  };

  const handleAreaChoiceChange = (nextIsOver85m2: boolean) => {
    setExclusiveAreaM2(null);
    setIsOver85m2Choice(nextIsOver85m2);
    setAppliedSaleMeta(prev => (prev ? { ...prev, modified: true } : null));
    commitIsOver85m2(nextIsOver85m2);
  };

  const handleResetCurrent = () => {
    setSalePrice(0);
    setSelectedSidoCode('');
    setRegionCode('');
    setExclusiveAreaM2(null);
    setIsOver85m2Choice(null);
    setAppliedSaleMeta(null);
    setPendingConflictSale(null);
    onClearPendingSale?.();
    setPriceAutoSource(null);
    setRegionAutoSource(null);
    clearHandoff('zento:funds-handoff:v1');

    const result = updateCalculatorSession(
      state => resetSingleTool(state, { toolId: TOOL_ID }),
      generationRef.current
    );
    const priceRes = resolveFieldHydration(result.state, {
      toolId: TOOL_ID,
      fieldName: 'salePrice',
      sharedKey: 'purchase.priceWon',
      policy: 'auto',
    });
    const regionRes = resolveFieldHydration(result.state, {
      toolId: TOOL_ID,
      fieldName: 'regionCode',
      sharedKey: 'purchase.regionCode',
      policy: 'auto',
    });
    setPriceSuggestion(priceRes.suggestion);
    setRegionSuggestion(regionRes.suggestion);
  };

  const handleResetAll = () => {
    generationRef.current = readCalculatorSession().generation;
    setSalePrice(0);
    setSelectedSidoCode('');
    setRegionCode('');
    setExclusiveAreaM2(null);
    setIsOver85m2Choice(null);
    setAppliedSaleMeta(null);
    setPendingConflictSale(null);
    onClearPendingSale?.();
    setPriceAutoSource(null);
    setRegionAutoSource(null);
    setPriceSuggestion(null);
    setRegionSuggestion(null);
  };

  const applyHeroSuggestionGroup = useCallback(
    (group: {
      price?: FieldSuggestion<'purchase.priceWon'>;
      region?: FieldSuggestion<'purchase.regionCode'>;
    }) => {
      updateCalculatorSession(state => {
        let next = state;
        if (group.price) {
          next = applySuggestedField(next, {
            toolId: TOOL_ID,
            fieldName: 'salePrice',
            value: group.price.value,
            sourceTool: group.price.sourceTool,
            appliedSeq: group.price.seq,
          });
        }
        if (group.region) {
          next = applySuggestedField(next, {
            toolId: TOOL_ID,
            fieldName: 'regionCode',
            value: group.region.value,
            sourceTool: group.region.sourceTool,
            appliedSeq: group.region.seq,
          });
        }
        return next;
      }, sessionGeneration);

      if (group.price) {
        setSalePrice(group.price.value);
        setPriceAutoSource(null);
        setPriceSuggestion(null);
      }
      if (group.region) {
        setRegionCode(group.region.value);
        setSelectedSidoCode(findSidoCodeForRegion(group.region.value));
        setRegionAutoSource(null);
        setRegionSuggestion(null);
      }
    },
    [sessionGeneration]
  );

  const dismissHeroSuggestionGroup = useCallback(
    (group: {
      price?: FieldSuggestion<'purchase.priceWon'>;
      region?: FieldSuggestion<'purchase.regionCode'>;
    }) => {
      updateCalculatorSession(state => {
        let next = state;
        if (group.price) {
          next = dismissSuggestion(next, {
            toolId: TOOL_ID,
            fieldName: 'salePrice',
            dismissedSeq: group.price.seq,
          });
        }
        if (group.region) {
          next = dismissSuggestion(next, {
            toolId: TOOL_ID,
            fieldName: 'regionCode',
            dismissedSeq: group.region.seq,
          });
        }
        return next;
      }, sessionGeneration);
      if (group.price) setPriceSuggestion(null);
      if (group.region) setRegionSuggestion(null);
    },
    [sessionGeneration]
  );

  const suggestionItems = useMemo<SuggestionGroupItem[]>(() => {
    const groups = new Map<
      CalculatorToolId,
      {
        price?: FieldSuggestion<'purchase.priceWon'>;
        region?: FieldSuggestion<'purchase.regionCode'>;
      }
    >();

    if (priceSuggestion) {
      groups.set(priceSuggestion.sourceTool, { price: priceSuggestion });
    }
    if (regionSuggestion) {
      const existing = groups.get(regionSuggestion.sourceTool) ?? {};
      groups.set(regionSuggestion.sourceTool, {
        ...existing,
        region: regionSuggestion,
      });
    }

    const result: SuggestionGroupItem[] = [];
    for (const [sourceTool, group] of groups.entries()) {
      const parts: string[] = [];
      let isAfterReset = false;
      if (group.price) {
        parts.push(`매매가 ${formatCurrencyToKoreanUnits(group.price.value)}`);
        if (group.price.reason === 'after-reset') isAfterReset = true;
      }
      if (group.region) {
        parts.push(`소재지 ${formatRegionLabel(group.region.value)}`);
        if (group.region.reason === 'after-reset') isAfterReset = true;
      }
      const actionLabel = isAfterReset ? '불러오기' : '적용';

      result.push({
        id: `${sourceTool}:${group.price?.seq ?? 0}:${group.region?.seq ?? 0}`,
        sourceTool,
        summaryText: parts.join(' · '),
        actionLabel,
        onApply: () => applyHeroSuggestionGroup(group),
        onDismiss: () => dismissHeroSuggestionGroup(group),
      });
    }

    return result;
  }, [
    applyHeroSuggestionGroup,
    dismissHeroSuggestionGroup,
    priceSuggestion,
    regionSuggestion,
  ]);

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
      ...(isAreaConfirmed ? { isOver85m2: resolvedIsOver85m2 } : {}),
    });
  };

  return (
    <Card
      aria-label="매매가 부대비용 간편 계산"
      className="border-hairline bg-card py-0 shadow-subtle"
    >
      <CardContent className="space-y-5 p-4 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="block text-xs font-bold text-foreground sm:text-sm">
              매매가로 부대비용 간편 계산
            </span>
            <span className="block text-caption text-muted-foreground">
              계약금·잔금을 뺀 세금, 중개보수, 이사비, 예비비를 더합니다
            </span>
          </div>
          <CalculatorResetMenu
            scopeLabel={CALCULATOR_TOOL_LABELS[TOOL_ID]}
            onResetCurrent={handleResetCurrent}
            onResetAll={handleResetAll}
          />
        </div>

        <SharedSuggestionBanner items={suggestionItems} />

        {pendingConflictSale ? (
          <div
            role="region"
            aria-label="선택한 실거래 적용 확인"
            data-testid="home-hero-sale-conflict"
            className="space-y-2.5 rounded-xl border border-beige-deep bg-cream-soft p-3.5 text-xs"
          >
            <div className="space-y-0.5">
              <p className="font-bold text-foreground">
                선택한 거래를 적용할까요?
              </p>
              <p className="text-muted-foreground tabular-nums">
                {pendingConflictSale.complexName} ·{' '}
                {formatCurrencyToKoreanUnits(pendingConflictSale.salePriceWon)}{' '}
                · 전용 {pendingConflictSale.exclusiveAreaM2}㎡ (
                {pendingConflictSale.contractDate})
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="xs"
                onClick={() => applyApartmentSale(pendingConflictSale)}
              >
                선택한 거래 적용
              </Button>
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() => {
                  setPendingConflictSale(null);
                  onClearPendingSale?.();
                }}
              >
                기존 입력 유지
              </Button>
            </div>
          </div>
        ) : null}

        {appliedSaleMeta ? (
          <div
            data-testid="home-hero-sale-source"
            className="flex flex-wrap items-center gap-1.5 rounded-lg bg-surface px-3 py-2 text-xs text-muted-foreground"
          >
            <Badge variant={appliedSaleMeta.modified ? 'outline' : 'cream'}>
              {appliedSaleMeta.modified ? '직접 수정한 가격' : '실거래 적용'}
            </Badge>
            <span className="truncate font-medium text-foreground">
              {appliedSaleMeta.complexName}
            </span>
            <span className="tabular-nums">
              · {appliedSaleMeta.contractDate} · 전용{' '}
              {appliedSaleMeta.exclusiveAreaM2}㎡
            </span>
          </div>
        ) : null}

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label
              htmlFor="home-hero-sale-price"
              className="flex items-center gap-1.5 text-sm font-bold text-foreground"
            >
              <CalculatorIcon
                aria-hidden="true"
                className="size-4 text-primary-text"
              />
              매매가
            </Label>
            {salePrice > 0 ? (
              <span className="rounded-full border border-primary/20 bg-cream-soft px-2.5 py-0.5 text-xs font-semibold text-primary-text tabular-nums dark:bg-cream/35">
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

          <AutoFillProvenanceHint
            sourceTool={priceAutoSource}
            fieldLabel="매매가"
          />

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

          {/* 자세한 결과가 화면 밖에 있는 모바일에서도 바뀐 합계를 바로 보여 준다. */}
          <p
            role="status"
            data-testid="home-hero-summary"
            className="flex flex-wrap items-baseline justify-between gap-x-3 rounded-lg bg-cream-soft px-3 py-2 text-sm text-foreground empty:hidden lg:sr-only dark:bg-cream/25"
          >
            {estimate ? (
              <>
                <span>예상 부대비용 합계</span>{' '}
                <strong className="text-base tabular-nums">
                  {estimate.totalExtraCosts.toLocaleString('ko-KR')}원
                </strong>
              </>
            ) : null}
          </p>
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
                onValueChange={handleDistrictChange}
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

          <AutoFillProvenanceHint
            sourceTool={regionAutoSource}
            fieldLabel="소재지"
          />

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
                <p className="text-caption leading-relaxed text-muted-foreground">
                  일부 읍·면 지역({selectedDistrict.defenseFundZoneSplit.areas}
                  )은 방공제 기준이 다를 수 있습니다.
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        {isCompact ? (
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-sm font-bold text-foreground">
                전용면적
              </span>
              <span className="text-xs text-muted-foreground">
                {exclusiveAreaM2 !== null
                  ? `실거래 전용 ${Number(exclusiveAreaM2.toFixed(2))}㎡ 기준`
                  : isOver85m2Choice !== null
                    ? '직접 선택한 면적 기준'
                    : '미확인 시 85㎡ 이하 가정'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                size="sm"
                variant={!resolvedIsOver85m2 ? 'secondary' : 'outline'}
                aria-pressed={!resolvedIsOver85m2}
                onClick={() => handleAreaChoiceChange(false)}
                className="w-full"
              >
                85㎡ 이하
              </Button>
              <Button
                type="button"
                size="sm"
                variant={resolvedIsOver85m2 ? 'secondary' : 'outline'}
                aria-pressed={resolvedIsOver85m2}
                onClick={() => handleAreaChoiceChange(true)}
                className="w-full"
              >
                85㎡ 초과
              </Button>
            </div>
          </div>
        ) : null}

        {estimate ? (
          <div
            data-testid="home-hero-result"
            className="space-y-4 rounded-xl border border-beige-deep/80 bg-cream-soft/75 p-4 dark:border-hairline dark:bg-cream/25"
          >
            {isCompact ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-primary-text">
                    예상 부대비용 합계
                  </span>
                  <span className="rounded-full border border-hairline bg-card px-2.5 py-0.5 text-[11px] font-semibold text-foreground">
                    {estimate.assumptionLabel}
                  </span>
                </div>

                <p className="text-2xl font-bold tracking-tight text-foreground tabular-nums sm:text-3xl">
                  {estimate.totalExtraCosts.toLocaleString('ko-KR')}원
                </p>

                {/* 3항목 비중 막대 (취득세 등 세금 / 중개보수 / 등기·이사비 등) */}
                {(() => {
                  const total = Math.max(1, estimate.totalExtraCosts);
                  const taxPct = (estimate.taxesTotal / total) * 100;
                  const brokerPct = (estimate.brokerageFee / total) * 100;
                  const etcPct =
                    (estimate.nonBrokerageOtherCostsTotal / total) * 100;
                  return (
                    <div className="space-y-2.5">
                      <div
                        aria-hidden="true"
                        className="flex h-3 w-full overflow-hidden rounded-full bg-hairline-soft"
                      >
                        <span
                          className="h-full bg-primary"
                          style={{ width: `${taxPct}%` }}
                        />
                        <span
                          className="h-full bg-sunshine-500"
                          style={{ width: `${brokerPct}%` }}
                        />
                        <span
                          className="h-full bg-cream-deeper"
                          style={{ width: `${etcPct}%` }}
                        />
                      </div>

                      <dl className="space-y-1.5 text-sm">
                        <div className="flex items-center justify-between gap-2">
                          <dt className="flex items-center gap-2 text-foreground">
                            <span
                              aria-hidden="true"
                              className="size-2.5 rounded-full bg-primary"
                            />
                            취득세 등 세금
                          </dt>
                          <dd className="font-semibold text-foreground tabular-nums">
                            {estimate.taxesTotal.toLocaleString('ko-KR')}원
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <dt className="flex items-center gap-2 text-foreground">
                            <span
                              aria-hidden="true"
                              className="size-2.5 rounded-full bg-sunshine-500"
                            />
                            중개보수
                          </dt>
                          <dd className="font-semibold text-foreground tabular-nums">
                            {estimate.brokerageFee.toLocaleString('ko-KR')}원
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <dt className="flex items-center gap-2 text-foreground">
                            <span
                              aria-hidden="true"
                              className="size-2.5 rounded-full bg-cream-deeper"
                            />
                            등기·이사비 등
                          </dt>
                          <dd className="font-semibold text-foreground tabular-nums">
                            {estimate.nonBrokerageOtherCostsTotal.toLocaleString(
                              'ko-KR'
                            )}
                            원
                          </dd>
                        </div>
                      </dl>
                    </div>
                  );
                })()}

                <details className="rounded-lg border border-hairline bg-canvas/80 px-3 py-2 text-xs">
                  <summary className="cursor-pointer font-semibold text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/60">
                    세부 항목과 계산 가정 보기
                  </summary>
                  <div className="mt-2.5 space-y-2 border-t border-hairline-soft pt-2.5 text-muted-foreground">
                    <p>
                      <strong className="text-foreground">세금:</strong>{' '}
                      {formatCostItems(estimate.taxItems)}
                    </p>
                    <p>
                      <strong className="text-foreground">중개보수 외:</strong>{' '}
                      {formatCostItems(estimate.nonBrokerageOtherItems)}
                    </p>
                    <p className="leading-relaxed">
                      * 시가표준액은 매매가의 70% 가정, 중개보수(부가세 10%
                      포함)·법무사(보수기준 상한)·기본
                      이사비(100만원)·예비비(5%)를 포함한 추정치입니다.
                    </p>
                  </div>
                </details>
              </>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-primary-text">
                    예상 부대비용 계산 결과
                  </span>
                  <span className="rounded-full border border-hairline bg-card px-2.5 py-0.5 text-xs font-semibold text-foreground">
                    {estimate.assumptionLabel}
                  </span>
                </div>

                <dl className="space-y-2.5 text-sm">
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="space-y-0.5">
                      <span className="block font-medium text-foreground">
                        취득세·지방교육세 등 세금
                      </span>
                      <span className="block text-caption text-muted-foreground">
                        {formatCostItems(estimate.taxItems)}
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
                      <span className="block text-caption text-muted-foreground">
                        {formatCostItems(estimate.otherItems)}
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
                    <dd className="shrink-0 text-lg font-bold text-primary-text tabular-nums">
                      {estimate.totalExtraCosts.toLocaleString('ko-KR')}원
                    </dd>
                  </div>
                </dl>

                <p className="text-caption leading-relaxed text-muted-foreground">
                  * 시가표준액은 매매가의 70% 가정, 중개보수(부가세 10%
                  포함)·법무사(보수기준 상한)·기본 이사비(100만원)·예비비(5%)를
                  포함한 추정치입니다.
                </p>
              </>
            )}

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
                    className="font-semibold text-primary-text underline underline-offset-4"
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
