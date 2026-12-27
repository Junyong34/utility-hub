'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  CalculatorResetMenu,
  readCalculatorSession,
  subscribeCalculatorSession,
  updateCalculatorSession,
} from '@/modules/calculator-session/client';
import {
  commitToolField,
  getDraftKey,
  resetSingleTool,
  type CalculatorToolId,
} from '@/modules/calculator-session/public';
import {
  getHousingRegionLabel,
  listRegionOptions,
} from '@/modules/housing-region/public';
import { useKstDate } from '@/shared/client/use-kst-date';
import {
  consumeHandoff,
  writeHandoff,
  type AffordableBudgetHandoff,
} from '@/shared/client/session-handoff';
import { useHydrated } from '@/shared/client/use-hydrated';
import {
  formatCurrencyToKoreanUnits,
  formatNumberWithCommas,
  parseWonAmount,
} from '@/shared/domain/money-formatting';
import { Button } from '@/shared/ui/button';
import { CalculatorField, FieldSection } from '@/shared/ui/calculator-fields';
import { Card, CardContent } from '@/shared/ui/card';
import { Input } from '@/shared/ui/input';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import { FormSelect } from '@/shared/ui/select';
import { WonInput } from '@/shared/ui/won-input';
import {
  calculateAffordableHomePrice,
  formatAffordableDefaultRateHint,
  type AffordableDefaultRateInfo,
  type AffordableHomePriceResult,
  type BuyerType,
} from '../public.ts';
import { AffordableHomePriceResultView } from '../ui.ts';

const TOOL_ID: CalculatorToolId = 'affordable-home-price-calculator';
const APARTMENTS_PATH = '/home-buying/apartments';
const MAX_AMOUNT = 999_999_999_999;
const REGIONS = listRegionOptions();

const BUYER_OPTIONS = [
  { value: 'no-house', label: '없어요' },
  { value: 'first-time', label: '없고, 생애 첫 집이에요' },
  { value: 'owner', label: '1채 있어요' },
];
const DEBT_OPTIONS = [
  { value: 'none', label: '없어요' },
  { value: 'has-debt', label: '있어요' },
] as const;
const TERM_OPTIONS = ['10', '15', '20', '25', '30', '40'].map(value => ({
  value,
  label: `${value}년`,
}));

type Draft = Record<string, string>;

function readDraft(defaults: Draft): Draft {
  const values =
    readCalculatorSession().drafts[getDraftKey(TOOL_ID)]?.values ?? {};
  return Object.fromEntries(
    Object.entries(defaults).map(([name, fallback]) => {
      const saved = values[name];
      return [name, typeof saved === 'string' ? saved : fallback];
    })
  );
}

interface AffordableHomePriceFormProps {
  defaultRateInfo: AffordableDefaultRateInfo;
  /** 아파트 단지 자료가 있는 시·군·구 코드 */
  searchableRegionCodes: readonly string[];
}

export function AffordableHomePriceForm({
  defaultRateInfo,
  searchableRegionCodes,
}: AffordableHomePriceFormProps) {
  const router = useRouter();
  const hydrated = useHydrated();
  const rateHint = formatAffordableDefaultRateHint(defaultRateInfo);
  const [defaults] = useState<Draft>(() => ({
    sido: '',
    region: '',
    buyer: 'no-house',
    cash: '',
    reserve: '',
    income: '',
    'net-income': '',
    'living-cost': '',
    debt: 'none',
    'debt-balance': '',
    'debt-payment': '',
    overdraft: '',
    rate: String(defaultRateInfo.defaultRate),
    term: '30',
  }));
  const [values, setValues] = useState(defaults);
  const [suggestion, setSuggestion] = useState<AffordableBudgetHandoff | null>(
    null
  );
  // 금액 입력란은 직접 값을 다루므로 복원·초기화할 때만 새로 그린다.
  const [formVersion, setFormVersion] = useState(0);
  const asOfDate = useKstDate();
  const [calculated, setResult] = useState<AffordableHomePriceResult | null>(
    null
  );
  const [calculatedOn, setCalculatedOn] = useState('');
  const result = calculatedOn === asOfDate ? calculated : null;
  const [moveError, setMoveError] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);
  const generationRef = useRef(0);

  useEffect(() => {
    const load = () => {
      generationRef.current = readCalculatorSession().generation;
      setValues(readDraft(defaults));
      const incoming = consumeHandoff('zento:affordable-budget-handoff:v1');
      setSuggestion(
        incoming && getHousingRegionLabel(incoming.regionCode) ? incoming : null
      );
      setFormVersion(version => version + 1);
      setResult(null);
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
  }, [defaults]);

  const change = (changes: Draft) => {
    setValues(current => ({ ...current, ...changes }));
    setResult(null);
    updateCalculatorSession(
      current =>
        Object.entries(changes).reduce(
          (next, [fieldName, value]) =>
            commitToolField(next, { toolId: TOOL_ID, fieldName, value }),
          current
        ),
      generationRef.current
    );
  };

  const resetCurrent = () => {
    updateCalculatorSession(
      current => resetSingleTool(current, { toolId: TOOL_ID }),
      generationRef.current
    );
    setSuggestion(null);
    setValues(defaults);
    setFormVersion(version => version + 1);
    setResult(null);
  };

  const applyBudget = (incoming: AffordableBudgetHandoff) => {
    const region = incoming.regionCode;
    const sido = REGIONS.find(item =>
      item.districts.some(district => district.code === region)
    );
    if (!sido) return;
    change({
      sido: sido.code,
      region,
      buyer: incoming.buyer,
      debt: 'has-debt',
      ...(incoming.heldCashWon
        ? { cash: formatNumberWithCommas(incoming.heldCashWon) }
        : {}),
      ...(incoming.annualIncomeWon
        ? { income: formatNumberWithCommas(incoming.annualIncomeWon) }
        : {}),
    });
    setSuggestion(null);
    setFormVersion(version => version + 1);
  };
  const amount = (name: string) => parseWonAmount(values[name]) ?? 0;
  const hasDebt = values.debt === 'has-debt';
  const districts =
    REGIONS.find(sido => sido.code === values.sido)?.districts ?? [];

  const calculate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMoveError(false);
    setCalculatedOn(asOfDate);
    setResult(
      calculateAffordableHomePrice({
        regionCode: values.region,
        buyerType: values.buyer as BuyerType,
        cashWon: amount('cash'),
        reserveWon: amount('reserve'),
        annualIncomeWon: amount('income'),
        monthlyNetIncomeWon: amount('net-income'),
        monthlyLivingCostWon: amount('living-cost'),
        debt: hasDebt
          ? {
              balanceWon: amount('debt-balance'),
              monthlyPaymentWon: amount('debt-payment'),
              overdraftLimitWon: amount('overdraft'),
            }
          : null,
        annualRatePercent: Number(values.rate),
        termYears: Number(values.term),
        asOfDate,
      })
    );
    requestAnimationFrame(() =>
      resultRef.current?.scrollIntoView({ block: 'start' })
    );
  };

  const openApartments = (maxPriceWon: number) => {
    const saved = writeHandoff('zento:apartment-price-handoff:v1', {
      regionCode: values.region,
      maxPriceWon,
    });
    if (saved) router.push(APARTMENTS_PATH);
    else setMoveError(true);
  };

  const wonField = (
    name: string,
    label: string,
    options: { required?: boolean; min?: number; hint?: string } = {}
  ) => (
    <CalculatorField name={name} label={`${label} (원)`} hint={options.hint}>
      <WonInput
        id={name}
        name={name}
        required={options.required}
        min={options.min ?? 0}
        max={MAX_AMOUNT}
        defaultValue={values[name]}
        placeholder={options.required ? undefined : '0'}
        aria-describedby={options.hint ? `${name}-hint` : undefined}
      />
    </CalculatorField>
  );

  const selectField = (
    name: string,
    label: string,
    options: readonly { value: string; label: string }[],
    onValueChange = (value: string) => change({ [name]: value })
  ) => (
    <CalculatorField name={name} label={label}>
      <FormSelect
        id={name}
        value={values[name]}
        required
        disabled={!hydrated || options.length === 0}
        options={options}
        onValueChange={onValueChange}
        triggerClassName="text-base md:text-sm"
      />
    </CalculatorField>
  );

  const searchablePriceWon =
    result?.safe && searchableRegionCodes.includes(values.region)
      ? result.safe.priceWon
      : 0;

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardContent className="space-y-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-muted-foreground">
              조건 입력
            </p>
            <CalculatorResetMenu
              scopeLabel="살 수 있는 집값 계산기"
              onResetCurrent={resetCurrent}
              disabled={!hydrated}
            />
          </div>
          <p className="text-sm text-muted-foreground break-keep">
            은행 주택담보대출 한도와 매달 갚을 여유를 함께 봐요.
          </p>
          {suggestion ? (
            <div className="rounded-lg bg-surface px-3 py-2 text-sm break-keep">
              <p className="font-semibold">아파트 지도에서 입력한 조건</p>
              <p className="my-1 text-muted-foreground">
                {[
                  getHousingRegionLabel(suggestion.regionCode),
                  suggestion.buyer === 'no-house'
                    ? '무주택'
                    : suggestion.buyer === 'owner'
                      ? '1주택'
                      : '생애최초',
                  suggestion.heldCashWon
                    ? `현금 ${formatCurrencyToKoreanUnits(suggestion.heldCashWon)}`
                    : null,
                  suggestion.annualIncomeWon
                    ? `연소득 ${formatCurrencyToKoreanUnits(suggestion.annualIncomeWon)}`
                    : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <p>표시한 조건을 적용하고 기존 대출 입력란을 열어요.</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => applyBudget(suggestion)}
                >
                  지도 예산 적용
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setSuggestion(null)}
                >
                  기존 입력 유지
                </Button>
              </div>
            </div>
          ) : null}
          <form
            key={formVersion}
            method="dialog"
            onSubmit={calculate}
            onChange={event => {
              const input = event.target;
              if (input instanceof HTMLInputElement && input.name in defaults)
                change({ [input.name]: input.value });
            }}
          >
            <fieldset
              aria-label="살 수 있는 집값 계산 입력"
              disabled={!hydrated}
              className="flex min-w-0 flex-col gap-6"
            >
              <FieldSection title="어디에 살 집인가요?">
                {selectField(
                  'sido',
                  '시·도',
                  REGIONS.map(({ code, name }) => ({
                    value: code,
                    label: name,
                  })),
                  value => {
                    const options =
                      REGIONS.find(sido => sido.code === value)?.districts ??
                      [];
                    change({
                      sido: value,
                      region: options.length === 1 ? options[0].code : '',
                    });
                  }
                )}
                {selectField(
                  'region',
                  '시·군·구',
                  districts.map(({ code, name }) => ({
                    value: code,
                    label: name,
                  }))
                )}
                {selectField('buyer', '지금 가진 집', BUYER_OPTIONS)}
              </FieldSection>

              <FieldSection title="자산">
                {wonField('cash', '집 사는 데 쓸 수 있는 돈', {
                  required: true,
                  min: 1,
                  hint: '예금과 돌려받을 전세보증금을 더하고, 갚아야 할 전세대출은 빼 주세요.',
                })}
                {wonField('reserve', '남겨 둘 비상금', {
                  hint: '집을 산 뒤에도 갖고 있을 돈이에요.',
                })}
              </FieldSection>

              <FieldSection title="소득과 생활비">
                {wonField('income', '연소득, 세전', {
                  required: true,
                  hint: '대출 심사에 쓰는 차주의 연소득이에요. 0원이면 현금만 계산해요.',
                })}
                {wonField('net-income', '가구 월 실수령액', {
                  hint: '생활비를 빼고 매달 갚을 수 있는 돈을 계산해요.',
                  required: true,
                  min: 1,
                })}
                {wonField('living-cost', '월 생활비', {
                  required: true,
                  min: 1,
                  hint: '관리비·보험료·교육비를 넣고, 대출 상환액과 지금 내는 월세는 빼 주세요.',
                })}
              </FieldSection>

              <div className="space-y-4">
                <div className="space-y-2">
                  <p className="text-lg font-semibold">갚고 있는 대출</p>
                  <SegmentedControl
                    label="갚고 있는 대출"
                    value={hasDebt ? 'has-debt' : 'none'}
                    options={DEBT_OPTIONS}
                    onChange={debt => change({ debt })}
                    className="max-w-sm"
                  />
                </div>
                {hasDebt ? (
                  <div className="grid min-w-0 gap-4 calculator-fields">
                    {wonField('debt-balance', '남은 대출 잔액', {
                      required: true,
                      hint: '신용·자동차·학자금 대출을 더하고, 마이너스통장과 갚을 전세대출은 빼 주세요.',
                    })}
                    {wonField('debt-payment', '매달 갚는 금액', {
                      required: true,
                      hint: '원금과 이자를 더한 금액이에요.',
                    })}
                    {wonField('overdraft', '마이너스통장 한도', {
                      hint: '쓰지 않아도 약정 한도 전체가 빚으로 잡혀요.',
                    })}
                  </div>
                ) : null}
              </div>

              <FieldSection title="새 주택담보대출">
                <CalculatorField
                  name="rate"
                  label="예상 금리 (연 %)"
                  hint={rateHint}
                >
                  <Input
                    id="rate"
                    name="rate"
                    type="number"
                    inputMode="decimal"
                    min={0.1}
                    max={20}
                    step="any"
                    required
                    defaultValue={values.rate}
                    aria-describedby="rate-hint"
                  />
                </CalculatorField>
                {selectField('term', '상환 기간', TERM_OPTIONS)}
              </FieldSection>

              <div className="space-y-2">
                <Button
                  type="submit"
                  className="min-h-11 w-full"
                  disabled={!values.region}
                >
                  살 수 있는 집값 계산
                </Button>
                <p className="text-center text-xs text-muted-foreground break-keep">
                  {values.region
                    ? '입력한 금액은 이 탭에만 두고 서버로 보내지 않아요.'
                    : '시·도와 시·군·구를 고르면 계산할 수 있어요.'}
                </p>
              </div>
            </fieldset>
          </form>
        </CardContent>
      </Card>

      <div ref={resultRef} className="scroll-mt-24">
        <AffordableHomePriceResultView
          result={result}
          regionLabel={getHousingRegionLabel(values.region) ?? ''}
          hasDebt={hasDebt}
          action={
            searchablePriceWon > 0 ? (
              <div className="space-y-2">
                <Button
                  type="button"
                  className="min-h-11 w-full sm:w-auto"
                  onClick={() => openApartments(searchablePriceWon)}
                >
                  {formatCurrencyToKoreanUnits(searchablePriceWon)} 이하 단지
                  보기
                </Button>
                {moveError ? (
                  <p role="alert" className="text-sm text-destructive">
                    브라우저 저장소가 막혀 있어 가격을 넘기지 못했어요. 시크릿
                    모드를 끄고 다시 시도해 주세요.
                  </p>
                ) : null}
              </div>
            ) : null
          }
        />
      </div>
    </div>
  );
}
