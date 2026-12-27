'use client';

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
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
  recordAutoFilledField,
  resetSingleTool,
  resolveFieldHydration,
  type CalculatorToolId,
  type FieldSuggestion,
} from '@/modules/calculator-session/public';
import {
  listRegionOptions,
  resolveHousingRegion,
} from '@/modules/housing-region/public';
import { useCalculationCompleteEvent } from '@/shared/client/use-calculation-complete-event';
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
import { WonInput } from '@/shared/ui/won-input';
import {
  DEFAULT_ASSUMPTIONS,
  DEFAULT_RATE_BASIS,
  planFunding,
  type FundingPlan,
  type JeonseVsPurchaseInput,
  type LoanArea,
} from '../public.ts';
import { CashShortageView } from '../ui.ts';
import { ComparisonResult } from './ComparisonResult.tsx';

const TOOL_ID: CalculatorToolId = 'jeonse-vs-purchase-calculator';
const MAX_AMOUNT = 100_000_000_000;

const AREA_OPTIONS = [
  { value: 'regulated', label: '규제지역' },
  { value: 'capital', label: '수도권 비규제' },
  { value: 'local', label: '그 밖의 지역' },
] as const;
const BUYER_OPTIONS = [
  { value: 'no', label: '아니요' },
  { value: 'yes', label: '네, 생애 첫 집' },
] as const;

/** 다른 계산기와 이어지는 금액. 매매가는 바로 채우고 보증금은 물어본다. */
const SHARED_FIELDS = {
  price: { sharedKey: 'purchase.priceWon', policy: 'auto', label: '매매가' },
  deposit: {
    sharedKey: 'lease.jeonseDepositWon',
    policy: 'suggest',
    label: '전세 보증금',
  },
} as const;
type SharedField = keyof typeof SHARED_FIELDS;
type SharedSuggestion = FieldSuggestion<
  (typeof SHARED_FIELDS)[SharedField]['sharedKey']
>;

const DEFAULTS = {
  price: '',
  deposit: '',
  cash: '',
  area: 'capital',
  'first-home': 'no',
  'mortgage-rate': String(DEFAULT_RATE_BASIS.mortgagePercent),
  'jeonse-rate': String(DEFAULT_ASSUMPTIONS.jeonseLoanRatePercent),
  'savings-rate': String(DEFAULT_ASSUMPTIONS.savingsRatePercent),
  'deposit-growth': String(DEFAULT_ASSUMPTIONS.depositGrowthPercent),
  repair: String(DEFAULT_ASSUMPTIONS.repairPercent),
  assessed: String(DEFAULT_ASSUMPTIONS.assessedPricePercent),
};
type FieldName = keyof typeof DEFAULTS;
type Draft = Record<FieldName, string>;

const FIELD_NAMES = Object.keys(DEFAULTS) as FieldName[];

const isFieldName = (name: string): name is FieldName => name in DEFAULTS;
const isSharedField = (name: string): name is SharedField =>
  name in SHARED_FIELDS;

/** 시·도 전체가 규제지역이면 시·도 이름만, 아니면 시·군·구를 적는다. */
const REGULATED_AREA_NAMES = listRegionOptions()
  .flatMap(({ name, districts }) => {
    const regulated = districts.filter(
      ({ code }) => resolveHousingRegion(code)?.isRegulated
    );
    if (regulated.length === 0) return [];
    return regulated.length === districts.length
      ? [`${name} 전체`]
      : [`${name} ${regulated.map(district => district.name).join(', ')}`];
  })
  .join(' / ');

interface LoadedDraft {
  values: Draft;
  autoFilledFrom: CalculatorToolId | undefined;
  suggestions: Partial<Record<SharedField, SharedSuggestion>>;
}

/** 저장된 초안을 읽고, 비어 있는 금액은 다른 계산기에서 넣은 값으로 잇는다. */
function loadDraft(): LoadedDraft {
  const session = readCalculatorSession();
  const saved = session.drafts[getDraftKey(TOOL_ID)]?.values ?? {};
  const values = Object.fromEntries(
    FIELD_NAMES.map(name => {
      const value = saved[name];
      return [name, typeof value === 'string' ? value : DEFAULTS[name]];
    })
  ) as Draft;
  const suggestions: LoadedDraft['suggestions'] = {};
  let autoFilledFrom: CalculatorToolId | undefined;

  for (const fieldName of Object.keys(SHARED_FIELDS) as SharedField[]) {
    const { sharedKey, policy } = SHARED_FIELDS[fieldName];
    const resolution = resolveFieldHydration(session, {
      toolId: TOOL_ID,
      fieldName,
      sharedKey,
      policy,
    });
    const { action, sharedEntry, suggestion } = resolution;
    if (action === 'auto-fill' && sharedEntry) {
      const value = formatNumberWithCommas(sharedEntry.value);
      values[fieldName] = value;
      autoFilledFrom = sharedEntry.sourceTool;
      updateCalculatorSession(
        current =>
          recordAutoFilledField(current, {
            toolId: TOOL_ID,
            fieldName,
            value,
            sourceTool: sharedEntry.sourceTool,
            appliedSeq: sharedEntry.seq,
          }),
        session.generation
      );
    } else if (resolution.draftProvenance === 'auto-filled') {
      autoFilledFrom = resolution.draftSourceTool;
    }
    if (suggestion && suggestion.value !== parseWonAmount(values[fieldName]))
      suggestions[fieldName] = suggestion;
  }
  return { values, autoFilledFrom, suggestions };
}

interface Calculated {
  input: JeonseVsPurchaseInput;
  plan: FundingPlan;
}

export function JeonseVsPurchaseForm() {
  // 저장된 값을 불러오기 전에 입력하면 지워지므로 그때까지 막는다.
  const [isReady, setIsReady] = useState(false);
  const [values, setValues] = useState<Draft>(DEFAULTS);
  const [autoFilledFrom, setAutoFilledFrom] = useState<CalculatorToolId>();
  const [suggestions, setSuggestions] = useState<LoadedDraft['suggestions']>(
    {}
  );
  // 금액 입력란은 직접 값을 다루므로 복원·초기화할 때만 새로 그린다.
  const [formVersion, setFormVersion] = useState(0);
  const [hasEdited, setHasEdited] = useState(false);
  const [calculated, setCalculated] = useState<Calculated | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const assumptionsRef = useRef<HTMLDetailsElement>(null);
  const generationRef = useRef(0);

  useCalculationCompleteEvent({
    toolId: TOOL_ID,
    hasEdited,
    hasResult: calculated !== null,
  });

  useEffect(() => {
    const load = () => {
      generationRef.current = readCalculatorSession().generation;
      const draft = loadDraft();
      setValues(draft.values);
      setAutoFilledFrom(draft.autoFilledFrom);
      setSuggestions(draft.suggestions);
      setFormVersion(version => version + 1);
      setCalculated(null);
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

  const change = (fieldName: FieldName, value: string) => {
    setValues(current => ({ ...current, [fieldName]: value }));
    setHasEdited(true);
    setCalculated(null);
    if (fieldName === 'price') setAutoFilledFrom(undefined);
    const shared = isSharedField(fieldName)
      ? {
          sharedKey: SHARED_FIELDS[fieldName].sharedKey,
          sharedValue: parseWonAmount(value) || undefined,
        }
      : {};
    updateCalculatorSession(
      current =>
        value === ''
          ? clearToolField(current, {
              toolId: TOOL_ID,
              fieldName,
              emptyValue: '',
              ...(shared.sharedKey ? { sharedKey: shared.sharedKey } : {}),
            })
          : commitToolField(current, {
              toolId: TOOL_ID,
              fieldName,
              value,
              ...(shared.sharedValue ? shared : {}),
            }),
      generationRef.current
    );
  };

  const resetCurrent = () => {
    updateCalculatorSession(
      current => resetSingleTool(current, { toolId: TOOL_ID }),
      generationRef.current
    );
    setValues(DEFAULTS);
    setAutoFilledFrom(undefined);
    setSuggestions({});
    setFormVersion(version => version + 1);
    setCalculated(null);
  };

  const closeSuggestion = (fieldName: SharedField) =>
    setSuggestions(current => ({ ...current, [fieldName]: undefined }));

  const suggestionItems = (Object.keys(SHARED_FIELDS) as SharedField[]).flatMap(
    (fieldName): SuggestionGroupItem[] => {
      const suggestion = suggestions[fieldName];
      if (!suggestion) return [];
      const { sourceTool, seq } = suggestion;
      return [
        {
          id: fieldName,
          sourceTool,
          summaryText: `${SHARED_FIELDS[fieldName].label} ${formatCurrencyToKoreanUnits(suggestion.value)}`,
          actionLabel: '불러오기',
          onApply: () => {
            const value = formatNumberWithCommas(suggestion.value);
            setValues(current => ({ ...current, [fieldName]: value }));
            if (fieldName === 'price') setAutoFilledFrom(undefined);
            setFormVersion(version => version + 1);
            setCalculated(null);
            closeSuggestion(fieldName);
            updateCalculatorSession(
              current =>
                applySuggestedField(current, {
                  toolId: TOOL_ID,
                  fieldName,
                  value,
                  sourceTool,
                  appliedSeq: seq,
                }),
              generationRef.current
            );
          },
          onDismiss: () => {
            closeSuggestion(fieldName);
            updateCalculatorSession(
              current =>
                dismissSuggestion(current, {
                  toolId: TOOL_ID,
                  fieldName,
                  dismissedSeq: seq,
                }),
              generationRef.current
            );
          },
        },
      ];
    }
  );

  const calculate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const won = (name: FieldName) => parseWonAmount(values[name]) ?? 0;
    const input: JeonseVsPurchaseInput = {
      priceWon: won('price'),
      depositWon: won('deposit'),
      cashWon: won('cash'),
      area: values.area as LoanArea,
      isFirstTime: values['first-home'] === 'yes',
      mortgageRatePercent: Number(values['mortgage-rate']),
      assumptions: {
        jeonseLoanRatePercent: Number(values['jeonse-rate']),
        savingsRatePercent: Number(values['savings-rate']),
        depositGrowthPercent: Number(values['deposit-growth']),
        repairPercent: Number(values.repair),
        assessedPricePercent: Number(values.assessed),
      },
    };
    setCalculated({ input, plan: planFunding(input) });
    requestAnimationFrame(() =>
      resultRef.current?.scrollIntoView({ block: 'start' })
    );
  };

  const wonField = (
    name: FieldName,
    label: string,
    hint: string,
    { min = 1, extra }: { min?: number; extra?: ReactNode } = {}
  ) => (
    <CalculatorField name={name} label={`${label} (원)`} hint={hint}>
      <WonInput
        id={name}
        name={name}
        required
        min={min}
        max={MAX_AMOUNT}
        defaultValue={values[name]}
        aria-describedby={`${name}-hint`}
      />
      {extra}
    </CalculatorField>
  );

  const percentField = (
    name: FieldName,
    label: string,
    max: number,
    hint: string,
    min = 0
  ) => (
    <CalculatorField name={name} label={`${label} (%)`} hint={hint}>
      <Input
        id={name}
        name={name}
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step="any"
        required
        defaultValue={values[name]}
        aria-describedby={`${name}-hint`}
      />
    </CalculatorField>
  );

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <Card>
        <CardContent className="space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-muted-foreground">
              조건 입력
            </h2>
            <CalculatorResetMenu
              scopeLabel="전세와 매매 비용 비교"
              onResetCurrent={resetCurrent}
              disabled={!isReady}
            />
          </div>
          <SharedSuggestionBanner items={suggestionItems} />
          <form
            key={formVersion}
            method="dialog"
            onSubmit={calculate}
            onChange={event => {
              const input = event.target;
              if (input instanceof HTMLInputElement && isFieldName(input.name))
                change(input.name, input.value);
            }}
            onInvalidCapture={event => {
              // 접힌 입력란에는 브라우저가 초점을 옮기지 못해 먼저 펼친다.
              const details = assumptionsRef.current;
              if (details?.contains(event.target as Node)) details.open = true;
            }}
          >
            <fieldset
              aria-label="전세와 매매 비용 비교 입력"
              disabled={!isReady}
              className="flex min-w-0 flex-col gap-6"
            >
              <FieldSection title="집과 가진 돈">
                {wonField('price', '매매가', '사려는 집의 가격이에요.', {
                  min: 10_000_000,
                  extra: (
                    <AutoFillProvenanceHint
                      sourceTool={autoFilledFrom}
                      fieldLabel="매매가"
                    />
                  ),
                })}
                {wonField(
                  'deposit',
                  '전세 보증금',
                  '같은 집이나 비슷한 집의 보증금을 넣어 주세요.'
                )}
                {wonField(
                  'cash',
                  '쓸 수 있는 현금',
                  '비상금은 빼고, 돌려받을 보증금은 더해 주세요.',
                  { min: 0 }
                )}
              </FieldSection>

              <div className="flex min-w-0 flex-col gap-4">
                <p className="text-lg font-semibold">대출 조건</p>
                <div className="flex min-w-0 flex-col gap-2">
                  <p className="text-sm font-medium">지역</p>
                  <SegmentedControl
                    label="지역"
                    value={values.area as LoanArea}
                    options={AREA_OPTIONS}
                    onChange={area => change('area', area)}
                    className="max-w-xl"
                  />
                  <details className="text-sm">
                    <summary className="flex min-h-11 cursor-pointer items-center font-medium text-primary-deep underline underline-offset-4 dark:text-primary">
                      규제지역이 어디인지 보기
                    </summary>
                    <p className="leading-relaxed break-keep text-muted-foreground">
                      {REGULATED_AREA_NAMES}
                    </p>
                  </details>
                </div>
                <div className="grid min-w-0 items-start gap-4 calculator-fields">
                  <div className="flex min-w-0 flex-col gap-2">
                    <p className="text-sm font-medium">처음 사는 집인가요?</p>
                    <SegmentedControl
                      label="처음 사는 집인가요?"
                      value={values['first-home'] as 'yes' | 'no'}
                      options={BUYER_OPTIONS}
                      onChange={value => change('first-home', value)}
                    />
                    <p className="text-sm text-muted-foreground break-keep">
                      지금 가진 집이 없다고 보고 계산해요.
                    </p>
                  </div>
                  {percentField(
                    'mortgage-rate',
                    '주담대 금리, 연',
                    20,
                    `${DEFAULT_RATE_BASIS.month} 은행 신규 대출 평균이 들어 있어요. 상담받은 금리로 바꿔 보세요.`
                  )}
                </div>
              </div>

              <details ref={assumptionsRef}>
                <summary className="flex min-h-11 cursor-pointer items-center font-medium text-primary-deep underline underline-offset-4 dark:text-primary">
                  다른 가정도 바꾸기
                </summary>
                <div className="grid min-w-0 gap-4 pt-2 calculator-fields">
                  {percentField(
                    'jeonse-rate',
                    '전세대출 금리, 연',
                    20,
                    `${DEFAULT_RATE_BASIS.month} 은행 신규 대출 평균이에요.`
                  )}
                  {percentField(
                    'savings-rate',
                    '저축 수익률, 연',
                    10,
                    '세금을 뗀 수익률이에요. 저축하지 않을 거면 0을 넣어 주세요.'
                  )}
                  {percentField(
                    'deposit-growth',
                    '2년마다 보증금 인상',
                    20,
                    '5%는 계약을 갱신할 때의 상한이고 전망이 아니에요.'
                  )}
                  {percentField(
                    'repair',
                    '한 해 수선비, 매매가의',
                    5,
                    '0.25%는 2021년 연구의 설문 평균이에요.'
                  )}
                  {percentField(
                    'assessed',
                    '공시가격, 시세의',
                    100,
                    '보유세 계산에 써요. 9억 원 미만 공동주택의 2026년 평균이에요.',
                    1
                  )}
                </div>
              </details>

              <div className="space-y-2">
                <Button type="submit" className="min-h-11 w-full">
                  비용 비교하기
                </Button>
                <p className="text-center text-xs text-muted-foreground break-keep">
                  입력한 금액은 이 탭에만 두고 서버로 보내지 않아요.
                </p>
              </div>
            </fieldset>
          </form>
        </CardContent>
      </Card>

      <section
        ref={resultRef}
        aria-labelledby="jeonse-vs-purchase-result"
        className="flex min-w-0 scroll-mt-24 flex-col gap-4"
      >
        <h2
          id="jeonse-vs-purchase-result"
          className="text-xl font-semibold break-keep"
        >
          비용 비교 결과
        </h2>
        {calculated === null ? (
          <p className="rounded-xl border border-hairline-soft bg-surface p-4 text-sm break-keep text-muted-foreground sm:p-5">
            조건을 넣고 비교하면 두 비용이 같아지는 집값 상승률부터 보여드려요.
          </p>
        ) : calculated.plan.kind === 'cash-shortage' ? (
          <div
            role="status"
            className="rounded-xl border border-hairline-soft bg-card p-4 sm:p-6"
          >
            <CashShortageView {...calculated} />
          </div>
        ) : (
          <ComparisonResult {...calculated} />
        )}
      </section>
    </div>
  );
}
