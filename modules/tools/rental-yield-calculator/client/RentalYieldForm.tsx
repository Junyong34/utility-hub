'use client';

import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type Ref,
} from 'react';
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
  applySuggestedField,
  clearToolField,
  commitToolField,
  dismissSuggestion,
  getDraftKey,
  resetSingleTool,
  resolveFieldHydration,
  type CalculatorSessionState,
  type CalculatorToolId,
  type FieldSuggestion,
} from '@/modules/calculator-session/public';
import {
  consumeHandoff,
  type RentalYieldHandoffPayload,
} from '@/shared/client/session-handoff';
import {
  getHousingRegionLabel,
  resolveLandPermit,
} from '@/modules/housing-region/public';
import { getKstIsoDate } from '@/modules/tools/mortgage-limit-calculator/public';
import { useHydrated } from '@/shared/client/use-hydrated';
import {
  formatCurrencyToKoreanUnits,
  parseWonAmount,
} from '@/shared/domain/money-formatting';
import { Button } from '@/shared/ui/button';
import { Card, CardContent } from '@/shared/ui/card';
import {
  Field,
  FieldDescription,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';
import { formatAndValidateWonInput, WonInput } from '@/shared/ui/won-input';
import { calculateRentalYield, type RentalYieldResult } from '../public.ts';
import { RentalYieldResultView } from '../ui.ts';

const TOOL_ID: CalculatorToolId = 'rental-yield-calculator';
const MAX_AMOUNT = 999_999_999_999;

const FIELD_NAMES = [
  'purchase-price',
  'acquisition-costs',
  'deposit',
  'monthly-rent',
  'monthly-operating-cost',
  'vacancy',
  'loan-amount',
  'loan-rate',
] as const;

const WON_FIELD_SET = new Set<string>([
  'purchase-price',
  'acquisition-costs',
  'deposit',
  'monthly-rent',
  'monthly-operating-cost',
  'loan-amount',
]);

interface NumericFieldProps {
  name: string;
  label: string;
  required?: boolean;
  minimum?: number;
  percent?: boolean;
  description?: string;
  inputRef?: Ref<HTMLInputElement>;
}

function NumericField({
  name,
  label,
  required,
  minimum = 0,
  percent,
  description,
  inputRef,
}: NumericFieldProps) {
  const inputProps = {
    id: name,
    name,
    ref: inputRef,
    required,
    min: minimum,
    'aria-describedby': description ? `${name}-description` : undefined,
  };
  return (
    <Field className="min-w-0">
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      {percent ? (
        <Input
          {...inputProps}
          type="number"
          max={100}
          step="any"
          inputMode="decimal"
        />
      ) : (
        <WonInput {...inputProps} max={MAX_AMOUNT} />
      )}
      {description ? (
        <FieldDescription id={`${name}-description`}>
          {description}
        </FieldDescription>
      ) : null}
    </Field>
  );
}

function setFormInputValue(
  form: HTMLFormElement,
  name: string,
  value: string,
  options?: { min?: number }
): void {
  const el = form.elements.namedItem(name);
  if (!(el instanceof HTMLInputElement)) return;
  el.value = value;
  if (WON_FIELD_SET.has(name)) {
    formatAndValidateWonInput(el, {
      min: options?.min ?? 0,
      max: MAX_AMOUNT,
    });
  }
}

function clearFormInputs(form: HTMLFormElement | null): void {
  if (!form) return;
  for (const name of FIELD_NAMES) {
    const el = form.elements.namedItem(name);
    if (el instanceof HTMLInputElement) {
      el.value = '';
      el.setCustomValidity('');
    }
  }
}

export function RentalYieldForm({
  purchaseCostsHref,
}: {
  purchaseCostsHref: string | null;
}) {
  const hydrated = useHydrated();
  const formRef = useRef<HTMLFormElement>(null);
  const purchasePrice = useRef<HTMLInputElement>(null);
  const acquisitionCosts = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<RentalYieldResult | null>(null);
  const [handoffSource, setHandoffSource] = useState<CalculatorToolId | null>(
    null
  );
  const [handoffBundle, setHandoffBundle] =
    useState<RentalYieldHandoffPayload | null>(null);
  const [purchaseRegion, setPurchaseRegion] = useState<string>();
  const regionLabel = purchaseRegion && getHousingRegionLabel(purchaseRegion);
  const permit = purchaseRegion
    ? resolveLandPermit(purchaseRegion, getKstIsoDate())
    : null;
  const [priceSuggestion, setPriceSuggestion] =
    useState<FieldSuggestion<'purchase.priceWon'> | null>(null);
  const [sessionGeneration, setSessionGeneration] = useState(0);

  const didHydrateRef = useRef(false);
  const generationRef = useRef(0);

  useEffect(() => {
    const syncOnGenerationChange = (nextSession: CalculatorSessionState) => {
      if (nextSession.generation !== generationRef.current) {
        generationRef.current = nextSession.generation;
        setSessionGeneration(nextSession.generation);
        clearFormInputs(formRef.current);
        setResult(null);
        setHandoffSource(null);
        setPurchaseRegion(undefined);
        setHandoffBundle(null);
        setPriceSuggestion(null);
      }
    };

    const unsubscribe = subscribeCalculatorSession(syncOnGenerationChange);
    const onPageShow = () => {
      syncOnGenerationChange(readCalculatorSession());
    };
    window.addEventListener('pageshow', onPageShow);

    return () => {
      unsubscribe();
      window.removeEventListener('pageshow', onPageShow);
    };
  }, []);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active || didHydrateRef.current || typeof window === 'undefined') {
        return;
      }
      didHydrateRef.current = true;

      const initialSession = readCalculatorSession();
      generationRef.current = initialSession.generation;
      setSessionGeneration(initialSession.generation);

      const form = formRef.current;
      const draftValues =
        initialSession.drafts[getDraftKey(TOOL_ID, 'default')]?.values ?? {};

      // 저장된 개별 초안을 먼저 복원한다.
      if (form) {
        for (const name of FIELD_NAMES) {
          const val = draftValues[name];
          if (typeof val === 'string' && val !== '') {
            setFormInputValue(form, name, val, {
              min: name === 'purchase-price' ? 1 : 0,
            });
          }
        }
      }

      const fromPurchase = consumeHandoff('zento:rental-yield-handoff:v1');
      if (fromPurchase && purchasePrice.current && acquisitionCosts.current) {
        const existingPrice = parseWonAmount(purchasePrice.current.value);
        const hasDifferentUserDraft =
          existingPrice !== null &&
          existingPrice > 0 &&
          existingPrice !== fromPurchase.purchasePrice;

        if (hasDifferentUserDraft) {
          // 사용자가 이미 입력한 다른 매매가가 있으면 묶음으로 제안한다.
          setHandoffBundle(fromPurchase);
        } else {
          purchasePrice.current.value = String(fromPurchase.purchasePrice);
          acquisitionCosts.current.value = String(
            fromPurchase.acquisitionCosts
          );
          formatAndValidateWonInput(purchasePrice.current, {
            min: 1,
            max: MAX_AMOUNT,
          });
          formatAndValidateWonInput(acquisitionCosts.current, {
            max: MAX_AMOUNT,
          });
          setPurchaseRegion(fromPurchase.regionCode);
          setHandoffSource('home-buying-funds-calculator');

          updateCalculatorSession(current => {
            let next = current;
            next = commitToolField(next, {
              toolId: TOOL_ID,
              fieldName: 'purchase-price',
              value: purchasePrice.current?.value ?? '',
            });
            next = commitToolField(next, {
              toolId: TOOL_ID,
              fieldName: 'acquisition-costs',
              value: acquisitionCosts.current?.value ?? '',
            });
            return next;
          }, initialSession.generation);
        }
        return;
      }

      // 일반 진입 시 매매가는 자동 입력하지 않고 제안(suggest)만 표시한다.
      const priceRes = resolveFieldHydration(initialSession, {
        toolId: TOOL_ID,
        fieldName: 'purchase-price',
        sharedKey: 'purchase.priceWon',
        policy: 'suggest',
      });
      setPriceSuggestion(priceRes.suggestion);
    });

    return () => {
      active = false;
    };
  }, []);

  const handleFormChange = (event: FormEvent<HTMLFormElement>) => {
    setResult(null);
    const form = formRef.current;
    if (!form) return;

    updateCalculatorSession(current => {
      let next = current;
      for (const name of FIELD_NAMES) {
        const el = form.elements.namedItem(name);
        if (!(el instanceof HTMLInputElement)) continue;
        if (el.value === '') {
          next = clearToolField(next, {
            toolId: TOOL_ID,
            fieldName: name,
            emptyValue: '',
          });
        } else {
          next = commitToolField(next, {
            toolId: TOOL_ID,
            fieldName: name,
            value: el.value,
          });
        }
      }
      return next;
    }, generationRef.current);

    if (event.target === purchasePrice.current) {
      setHandoffSource(null);
      setPurchaseRegion(undefined);
      setPriceSuggestion(null);
    }
  };

  const handleResetCurrent = () => {
    clearFormInputs(formRef.current);
    setResult(null);
    setHandoffSource(null);
    setPurchaseRegion(undefined);
    setHandoffBundle(null);

    const updated = updateCalculatorSession(
      current => resetSingleTool(current, { toolId: TOOL_ID }),
      generationRef.current
    );

    const priceRes = resolveFieldHydration(updated.state, {
      toolId: TOOL_ID,
      fieldName: 'purchase-price',
      sharedKey: 'purchase.priceWon',
      policy: 'suggest',
    });
    setPriceSuggestion(priceRes.suggestion);
  };

  const handleResetAll = () => {
    generationRef.current = readCalculatorSession().generation;
    setSessionGeneration(generationRef.current);
    clearFormInputs(formRef.current);
    setResult(null);
    setHandoffSource(null);
    setPurchaseRegion(undefined);
    setHandoffBundle(null);
    setPriceSuggestion(null);
  };

  const applyHandoffBundle = useCallback(() => {
    const priceEl = document.getElementById('purchase-price');
    const costsEl = document.getElementById('acquisition-costs');
    if (
      !handoffBundle ||
      !(priceEl instanceof HTMLInputElement) ||
      !(costsEl instanceof HTMLInputElement)
    ) {
      return;
    }
    priceEl.value = String(handoffBundle.purchasePrice);
    costsEl.value = String(handoffBundle.acquisitionCosts);
    formatAndValidateWonInput(priceEl, {
      min: 1,
      max: MAX_AMOUNT,
    });
    formatAndValidateWonInput(costsEl, { max: MAX_AMOUNT });
    setResult(null);
    setHandoffBundle(null);
    setPurchaseRegion(handoffBundle.regionCode);
    setHandoffSource('home-buying-funds-calculator');

    updateCalculatorSession(current => {
      let next = current;
      next = commitToolField(next, {
        toolId: TOOL_ID,
        fieldName: 'purchase-price',
        value: priceEl.value,
      });
      next = commitToolField(next, {
        toolId: TOOL_ID,
        fieldName: 'acquisition-costs',
        value: costsEl.value,
      });
      return next;
    }, sessionGeneration);
  }, [handoffBundle, sessionGeneration]);

  const applyPriceSuggestion = useCallback(() => {
    const priceEl = document.getElementById('purchase-price');
    if (!priceSuggestion || !(priceEl instanceof HTMLInputElement)) return;
    priceEl.value = String(priceSuggestion.value);
    formatAndValidateWonInput(priceEl, {
      min: 1,
      max: MAX_AMOUNT,
    });
    setResult(null);
    setHandoffSource(null);
    setPurchaseRegion(undefined);

    updateCalculatorSession(
      current =>
        applySuggestedField(current, {
          toolId: TOOL_ID,
          fieldName: 'purchase-price',
          value: priceEl.value || String(priceSuggestion.value),
          sourceTool: priceSuggestion.sourceTool,
          appliedSeq: priceSuggestion.seq,
        }),
      sessionGeneration
    );
    setPriceSuggestion(null);
  }, [priceSuggestion, sessionGeneration]);

  const dismissPriceSuggestion = useCallback(() => {
    if (!priceSuggestion) return;
    updateCalculatorSession(
      current =>
        dismissSuggestion(current, {
          toolId: TOOL_ID,
          fieldName: 'purchase-price',
          dismissedSeq: priceSuggestion.seq,
        }),
      sessionGeneration
    );
    setPriceSuggestion(null);
  }, [priceSuggestion, sessionGeneration]);

  const suggestionItems = useMemo<SuggestionGroupItem[]>(() => {
    const items: SuggestionGroupItem[] = [];

    if (handoffBundle) {
      const location =
        handoffBundle.regionCode &&
        getHousingRegionLabel(handoffBundle.regionCode);
      items.push({
        id: 'handoff-bundle',
        sourceTool: 'home-buying-funds-calculator',
        summaryText: `${location ? location + ' · ' : ''}매매가 ${formatCurrencyToKoreanUnits(handoffBundle.purchasePrice)} · 취득 비용 ${formatCurrencyToKoreanUnits(handoffBundle.acquisitionCosts)}`,
        actionLabel: '적용',
        onApply: applyHandoffBundle,
        onDismiss: () => setHandoffBundle(null),
      });
    } else if (priceSuggestion) {
      items.push({
        id: `price:${priceSuggestion.sourceTool}:${priceSuggestion.seq}`,
        sourceTool: priceSuggestion.sourceTool,
        summaryText: `매매가 ${formatCurrencyToKoreanUnits(priceSuggestion.value)}`,
        actionLabel: '불러오기',
        onApply: applyPriceSuggestion,
        onDismiss: dismissPriceSuggestion,
      });
    }

    return items;
  }, [
    applyHandoffBundle,
    applyPriceSuggestion,
    dismissPriceSuggestion,
    handoffBundle,
    priceSuggestion,
  ]);

  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const loanAmount = parseWonAmount(data.get('loan-amount')) ?? 0;
    if (loanAmount > 0 && data.get('loan-rate') === '') {
      setResult({
        kind: 'invalid',
        message: '대출금이 있으면 연 대출 금리를 입력해 주세요.',
      });
      return;
    }
    setResult(
      calculateRentalYield({
        purchasePrice: parseWonAmount(data.get('purchase-price')) ?? 0,
        acquisitionCosts: parseWonAmount(data.get('acquisition-costs')) ?? 0,
        deposit: parseWonAmount(data.get('deposit')) ?? 0,
        monthlyRent: parseWonAmount(data.get('monthly-rent')) ?? 0,
        monthlyOperatingCost:
          parseWonAmount(data.get('monthly-operating-cost')) ?? 0,
        vacancyPercent: Number(data.get('vacancy')),
        loanAmount,
        loanRatePercent: Number(data.get('loan-rate')),
      })
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardContent className="space-y-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-muted-foreground">
              조건 입력
            </p>
            <CalculatorResetMenu
              scopeLabel="임대수익률 계산기"
              onResetCurrent={handleResetCurrent}
              onResetAll={handleResetAll}
              disabled={!hydrated}
            />
          </div>

          <SharedSuggestionBanner items={suggestionItems} />

          <form
            ref={formRef}
            method="dialog"
            onSubmit={calculate}
            onChange={handleFormChange}
          >
            <fieldset
              aria-label="임대수익률 계산 입력"
              disabled={!hydrated}
              className="flex min-w-0 flex-col gap-6"
            >
              <FieldSet className="min-w-0">
                <FieldLegend className="text-base font-semibold">
                  매입 비용
                </FieldLegend>
                <div className="grid min-w-0 gap-4 calculator-fields">
                  <NumericField
                    name="purchase-price"
                    label="매매가 (원)"
                    required
                    minimum={1}
                    inputRef={purchasePrice}
                  />
                  <NumericField
                    name="acquisition-costs"
                    label="취득 비용 (원)"
                    inputRef={acquisitionCosts}
                  />
                </div>
                <AutoFillProvenanceHint
                  sourceTool={handoffSource}
                  fieldLabel="매매가와 취득 비용"
                />
                {purchaseCostsHref ? (
                  <p className="text-sm text-muted-foreground">
                    <Link
                      href={purchaseCostsHref}
                      className="font-medium text-primary-deep underline underline-offset-4 dark:text-primary"
                    >
                      주택 구입 비용 계산기
                    </Link>{' '}
                    결과에서 ‘임대수익률에 취득 비용 가져가기’를 선택하면
                    매매가와 취득 비용을 채울 수 있어요.
                  </p>
                ) : null}
              </FieldSet>
              <FieldSet className="min-w-0">
                <FieldLegend className="text-base font-semibold">
                  임대 조건
                </FieldLegend>
                <p
                  aria-label="임대 전 토지거래허가 안내"
                  className="break-keep text-sm text-muted-foreground"
                >
                  {regionLabel && permit && permit.status !== 'unknown' && (
                    <span>
                      <strong className="font-semibold text-foreground">
                        {regionLabel} 토지거래허가구역 안내
                      </strong>{' '}
                      {permit.message}{' '}
                    </span>
                  )}
                  토지거래허가에 따른 실거주 의무가 있으면 매수 직후 임대가
                  어려울 수 있어요.{' '}
                  <Link
                    className="underline underline-offset-4"
                    href="/blog/investment/land-transaction-permit-guide"
                  >
                    입주·임대 조건 확인
                  </Link>
                </p>
                <div className="grid min-w-0 gap-4 calculator-fields">
                  <NumericField name="deposit" label="세입자 보증금 (원)" />
                  <NumericField
                    name="monthly-rent"
                    label="월세 (원)"
                    required
                  />
                  <NumericField
                    name="monthly-operating-cost"
                    label="월 운영비 (원)"
                    description="공실이어도 지출되는 비용을 입력하세요."
                  />
                  <NumericField name="vacancy" label="공실률 (%)" percent />
                </div>
              </FieldSet>
              <FieldSet className="min-w-0">
                <FieldLegend className="text-base font-semibold">
                  대출
                </FieldLegend>
                <div className="grid min-w-0 gap-4 calculator-fields">
                  <NumericField name="loan-amount" label="대출금 (원)" />
                  <NumericField
                    name="loan-rate"
                    label="연 대출 금리 (%)"
                    percent
                  />
                </div>
                <p className="text-sm text-muted-foreground">
                  해당 없는 금액이나 비율은 비워 두면 0으로 계산해요.
                </p>
              </FieldSet>
              <Button type="submit" className="min-h-11 self-stretch">
                임대수익률 계산
              </Button>
            </fieldset>
          </form>
        </CardContent>
      </Card>
      <RentalYieldResultView
        result={result}
        purchaseCostsHref={purchaseCostsHref}
      />
    </div>
  );
}
