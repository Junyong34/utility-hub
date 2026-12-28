'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalculatorResetMenu,
  readCalculatorSession,
  subscribeCalculatorSession,
  updateCalculatorSession,
} from '@/modules/calculator-session/client';
import {
  clearToolField,
  commitToolField,
  getDraftKey,
  resetSingleTool,
  type CalculatorToolId,
} from '@/modules/calculator-session/public';
import { useCalculationCompleteEvent } from '@/shared/client/use-calculation-complete-event';
import { useKstDate } from '@/shared/client/use-kst-date';
import { parseWonAmount } from '@/shared/domain/money-formatting';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import {
  COMPARISON_YEARS,
  DEFAULT_REFINANCE_DRAFT,
  compareRefinance,
  compareRepaymentTerms,
  findRateCeiling,
  readRefinanceDraft,
  type RefinanceDraft,
  type RefinanceField,
  type RefinanceMethod,
} from '../public.ts';
import {
  RefinanceInsights,
  RefinanceNotes,
  TermComparisonTable,
  formatDuration,
  formatThousandWon,
  formatWon,
} from '../ui.ts';
import { DateRow, NumberRow, RateField, WonRow } from './RefinanceFields.tsx';
import { RefinanceResult } from './RefinanceResult.tsx';

const TOOL_ID: CalculatorToolId = 'mortgage-refinance-calculator';
const FIELD_NAMES = Object.keys(DEFAULT_REFINANCE_DRAFT) as RefinanceField[];
const isFieldName = (name: string): name is RefinanceField =>
  name in DEFAULT_REFINANCE_DRAFT;

const METHOD_OPTIONS = [
  { value: 'equal-payment', label: '원리금균등' },
  { value: 'equal-principal', label: '원금균등' },
] as const;
const FREE_SHARE_OPTIONS = [
  { value: '0', label: '없음' },
  { value: '10', label: '10%' },
  { value: '30', label: '30%' },
  { value: '50', label: '50%' },
] as const;
type FreeShare = (typeof FREE_SHARE_OPTIONS)[number]['value'];

function loadDraft(): RefinanceDraft {
  const saved =
    readCalculatorSession().drafts[getDraftKey(TOOL_ID)]?.values ?? {};
  return Object.fromEntries(
    FIELD_NAMES.map(name => {
      const value = saved[name];
      return [
        name,
        typeof value === 'string' ? value : DEFAULT_REFINANCE_DRAFT[name],
      ];
    })
  ) as RefinanceDraft;
}

/** 입력한 조건과 바로 이어지는 결과. 두 금리와 기간을 바꾸면 결과도 함께 바뀐다. */
export function MortgageRefinanceForm() {
  // 저장된 값을 불러오기 전에 입력하면 지워지므로 그때까지 막는다.
  const [isReady, setIsReady] = useState(false);
  const [values, setValues] = useState<RefinanceDraft>(DEFAULT_REFINANCE_DRAFT);
  // 금액 입력란은 직접 값을 다루므로 복원·초기화할 때만 새로 그린다.
  const [formVersion, setFormVersion] = useState(0);
  const [hasEdited, setHasEdited] = useState(false);
  const [chosenYears, setChosenYears] = useState<number>(
    COMPARISON_YEARS.initial
  );
  const generationRef = useRef(0);
  const today = useKstDate();

  const reading = useMemo(
    () => readRefinanceDraft(values, today),
    [values, today]
  );
  const result = useMemo(() => {
    if (reading.kind !== 'ready') return null;
    return {
      ...reading,
      comparison: compareRefinance(reading.input),
      terms: compareRepaymentTerms(reading.input),
    };
  }, [reading]);
  const years = Math.min(
    chosenYears,
    result?.comparison.maxYears ?? COMPARISON_YEARS.max
  );
  const rateCeiling = useMemo(
    () => (result ? findRateCeiling(result.input, years * 12) : null),
    [result, years]
  );

  useCalculationCompleteEvent({
    toolId: TOOL_ID,
    hasEdited,
    hasResult: result !== null,
  });

  useEffect(() => {
    const load = () => {
      generationRef.current = readCalculatorSession().generation;
      setValues(loadDraft());
      setFormVersion(version => version + 1);
      setIsReady(true);
    };
    const reloadAfterReset = () => {
      if (readCalculatorSession().generation !== generationRef.current) load();
    };

    const frame = requestAnimationFrame(load);
    const unsubscribe = subscribeCalculatorSession(reloadAfterReset);
    window.addEventListener('pageshow', reloadAfterReset);
    return () => {
      cancelAnimationFrame(frame);
      unsubscribe();
      window.removeEventListener('pageshow', reloadAfterReset);
    };
  }, []);

  const change = (fieldName: RefinanceField, value: string) => {
    setValues(current => ({ ...current, [fieldName]: value }));
    setHasEdited(true);
    updateCalculatorSession(
      current =>
        value === ''
          ? clearToolField(current, {
              toolId: TOOL_ID,
              fieldName,
              emptyValue: '',
            })
          : commitToolField(current, { toolId: TOOL_ID, fieldName, value }),
      generationRef.current
    );
  };

  const resetCurrent = () => {
    updateCalculatorSession(
      current => resetSingleTool(current, { toolId: TOOL_ID }),
      generationRef.current
    );
    setValues(DEFAULT_REFINANCE_DRAFT);
    setChosenYears(COMPARISON_YEARS.initial);
    setFormVersion(version => version + 1);
  };

  const errors = reading.kind === 'incomplete' ? reading.errors : {};
  const amountHint = (name: RefinanceField, empty: string) => {
    const amount = parseWonAmount(values[name]);
    return amount === null ? empty : formatWon(amount);
  };
  const loanAge = result
    ? Number(values.term) * 12 - result.comparison.remainingMonths
    : null;
  const estimatedOriginal =
    result && values.original === ''
      ? formatWon(result.input.originalAmountWon)
      : null;

  return (
    <div className="grid min-w-0 gap-x-14 gap-y-10 lg:grid-cols-[21rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
      <form
        key={formVersion}
        method="dialog"
        onSubmit={event => event.preventDefault()}
        onChange={event => {
          const input = event.target;
          if (input instanceof HTMLInputElement && isFieldName(input.name))
            change(input.name, input.value);
        }}
        className="min-w-0"
      >
        <fieldset
          aria-label="갈아타기 조건 입력"
          disabled={!isReady}
          className="flex min-w-0 flex-col gap-7"
        >
          <div className="flex flex-col gap-2.5">
            <div className="flex gap-2.5">
              <RateField
                name="rate"
                label="지금 금리"
                error={errors.rate}
                defaultValue={values.rate}
              />
              <RateField
                name="new-rate"
                label="제안받은 금리"
                error={errors['new-rate']}
                defaultValue={values['new-rate']}
                isNew
              />
            </div>
            <p
              id="rate-hint"
              className={
                errors.rate || errors['new-rate']
                  ? 'text-sm text-destructive'
                  : 'text-sm leading-relaxed break-keep text-muted-foreground'
              }
            >
              {errors.rate || errors['new-rate']
                ? `금리는 ${errors.rate ?? errors['new-rate']}.`
                : result
                  ? describeRateGap(result.comparison.firstMonthSavingWon)
                  : '제안받은 금리는 갈아탈 은행에서 안내받은 값이에요.'}
            </p>
          </div>

          <div className="grid min-w-0 gap-x-12 gap-y-7 md:grid-cols-2 lg:grid-cols-1">
            <div className="flex flex-col gap-3">
              <h3 className="text-[15px] font-bold">지금 대출</h3>
              <WonRow
                name="balance"
                label="남은 대출금"
                hint={amountHint('balance', '처음 빌린 돈이 아니에요')}
                error={errors.balance}
                defaultValue={values.balance}
              />
              <DateRow
                name="loan-date"
                label="대출받은 날"
                hint={
                  loanAge === null
                    ? '수수료 계산에 써요'
                    : loanAge === 0
                      ? '한 달이 안 됐어요'
                      : `${formatDuration(loanAge)} 지났어요`
                }
                error={errors['loan-date']}
                max={today || undefined}
                defaultValue={values['loan-date']}
              />
              <NumberRow
                name="term"
                label="처음 대출 기간"
                unit="년"
                step={1}
                hint={
                  result
                    ? `${formatDuration(result.comparison.remainingMonths)} 남았어요`
                    : '약정한 전체 기간'
                }
                error={errors.term}
                defaultValue={values.term}
              />
              <div className="flex flex-col gap-1.5 pt-1">
                <span className="text-[15px]">갚는 방법</span>
                <SegmentedControl
                  label="갚는 방법"
                  value={values.method as RefinanceMethod}
                  options={METHOD_OPTIONS}
                  onChange={method => change('method', method)}
                />
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <h3 className="text-[15px] font-bold">갈아타는 비용</h3>
              <NumberRow
                name="fee-rate"
                label="중도상환수수료율"
                unit="%"
                hint="약정서에서 확인"
                error={errors['fee-rate']}
                defaultValue={values['fee-rate']}
              />
              <div className="flex flex-col gap-1.5 py-1">
                <span className="text-[15px]">수수료 없이 갚는 한도</span>
                <span className="text-[13px] leading-snug break-keep text-muted-foreground">
                  {values['free-share'] === '0'
                    ? '약정서에 매년 10%나 30%라고 적혀 있으면 골라 주세요.'
                    : '전액을 갚을 때도 빼 주는지 은행에 확인해 주세요.'}
                </span>
                <SegmentedControl
                  label="수수료 없이 갚는 한도"
                  value={values['free-share'] as FreeShare}
                  options={FREE_SHARE_OPTIONS}
                  onChange={share => change('free-share', share)}
                />
              </div>
              {values['free-share'] === '0' ? null : (
                <WonRow
                  name="original"
                  label="처음 대출금"
                  hint={
                    estimatedOriginal
                      ? `비우면 약 ${estimatedOriginal}`
                      : amountHint('original', '비워 두면 추정해요')
                  }
                  error={errors.original}
                  defaultValue={values.original}
                  placeholder="추정"
                />
              )}
              <WonRow
                name="switching-cost"
                label="새 대출 비용"
                hint={
                  result?.isSwitchingCostEstimated
                    ? `비우면 약 ${formatWon(result.input.switchingCostsWon)}`
                    : amountHint('switching-cost', '비워 두면 추정해요')
                }
                error={errors['switching-cost']}
                defaultValue={values['switching-cost']}
                placeholder="추정"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <p className="text-xs leading-relaxed break-keep text-muted-foreground">
              입력한 금액은 이 탭에만 두고 서버로 보내지 않아요.
            </p>
            <CalculatorResetMenu
              scopeLabel="주담대 갈아타기 계산기"
              onResetCurrent={resetCurrent}
              disabled={!isReady}
            />
          </div>
        </fieldset>
      </form>

      <section
        aria-labelledby="mortgage-refinance-result"
        className="min-w-0 rounded-2xl border border-hairline bg-canvas p-5 sm:p-10 lg:row-span-2 lg:self-start"
      >
        <h2 id="mortgage-refinance-result" className="sr-only">
          갈아타기 비교 결과
        </h2>
        {result ? (
          <RefinanceResult
            input={result.input}
            comparison={result.comparison}
            isSwitchingCostEstimated={result.isSwitchingCostEstimated}
            years={years}
            onYearsChange={setChosenYears}
          />
        ) : (
          <div className="flex flex-col gap-1.5 break-keep">
            <p className="text-2xl font-bold tracking-tight">
              언제 갈아타면 비용이 적은지 보여 드려요
            </p>
            <p className="leading-relaxed text-muted-foreground">
              {reading.kind === 'incomplete' && reading.missing.length > 0
                ? `아직 비어 있는 칸은 ${reading.missing.join(', ')}이에요. 모두 넣으면 바로 계산해요.`
                : Object.keys(errors).length > 0
                  ? '표시된 입력란을 고치면 바로 계산해요.'
                  : '입력란을 준비하고 있어요.'}
            </p>
          </div>
        )}
      </section>

      {result ? (
        <>
          <RefinanceInsights
            input={result.input}
            comparison={result.comparison}
            years={years}
            rateCeiling={rateCeiling}
          />
          <div className="grid min-w-0 gap-x-16 gap-y-12 pt-4 lg:col-span-2 lg:grid-cols-2 lg:pt-8">
            <TermComparisonTable
              options={result.terms}
              isPaymentFalling={result.input.method === 'equal-principal'}
            />
            <RefinanceNotes
              input={result.input}
              isSwitchingCostEstimated={result.isSwitchingCostEstimated}
            />
          </div>
        </>
      ) : null}
    </div>
  );
}

function describeRateGap(firstMonthSavingWon: number): string {
  if (firstMonthSavingWon === 0) return '두 금리가 같아 이자가 줄지 않아요.';
  const amount = formatThousandWon(firstMonthSavingWon);
  return firstMonthSavingWon > 0
    ? `첫 달 이자가 ${amount} 줄어요.`
    : `첫 달 이자가 ${amount} 늘어요.`;
}
