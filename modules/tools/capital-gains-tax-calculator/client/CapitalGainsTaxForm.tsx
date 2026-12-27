'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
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
  type SharedFieldKey,
} from '@/modules/calculator-session/public';
import { useHydrated } from '@/shared/client/use-hydrated';
import { parseWonAmount } from '@/shared/domain/money-formatting';
import { Button } from '@/shared/ui/button';
import {
  CalculatorField,
  Choice,
  DateField,
  FieldSection,
  WonField,
} from '@/shared/ui/calculator-fields';
import { Card, CardContent } from '@/shared/ui/card';
import { Input } from '@/shared/ui/input';
import { formatAndValidateWonInput } from '@/shared/ui/won-input';
import {
  calculateCapitalGainsTax,
  saleTypes,
  type CapitalGainsTaxInput,
  type CapitalGainsTaxResult,
} from '../public.ts';
import { CapitalGainsTaxResultView } from '../ui.ts';

const TOOL_ID: CalculatorToolId = 'capital-gains-tax-calculator';

const WON_FIELDS = new Set<string>(['purchase', 'price', 'expenses']);

const regions = [
  ['yes', '조정대상지역'],
  ['no', '조정대상지역 외'],
] as const;

export function CapitalGainsTaxForm({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const [type, setType] = useState('');
  const [homes, setHomes] = useState('');
  const [transition, setTransition] = useState(false);
  const [region, setRegion] = useState('');
  const [selectValues, setSelectValues] = useState<Record<string, string>>({});
  const [result, setResult] = useState<CapitalGainsTaxResult | null>(null);
  const [formResetKey, setFormResetKey] = useState(0);
  const [contractSuggestion, setContractSuggestion] =
    useState<FieldSuggestion<'tax.contractDate'> | null>(null);
  const [sessionGeneration, setSessionGeneration] = useState(0);

  const formRef = useRef<HTMLFormElement>(null);
  const didHydrateRef = useRef(false);
  const generationRef = useRef(0);

  const clearAllLocalState = useCallback(() => {
    setType('');
    setHomes('');
    setTransition(false);
    setRegion('');
    setSelectValues({});
    setResult(null);
    setContractSuggestion(null);
    setFormResetKey(prev => prev + 1);
  }, []);

  useEffect(() => {
    const syncOnGenerationChange = (nextSession: CalculatorSessionState) => {
      if (nextSession.generation !== generationRef.current) {
        generationRef.current = nextSession.generation;
        setSessionGeneration(nextSession.generation);
        clearAllLocalState();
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
  }, [clearAllLocalState]);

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

      const draftValues =
        initialSession.drafts[getDraftKey(TOOL_ID, 'default')]?.values ?? {};
      const nextSelects: Record<string, string> = {};
      for (const [key, val] of Object.entries(draftValues)) {
        if (key.startsWith('sel:') && typeof val === 'string') {
          nextSelects[key.slice(4)] = val;
        }
      }
      if (typeof draftValues.type === 'string') setType(draftValues.type);
      if (typeof draftValues.homes === 'string') setHomes(draftValues.homes);
      if (typeof draftValues.region === 'string') {
        setRegion(draftValues.region);
      }
      const restoredTransition = draftValues.transition === true;
      setTransition(restoredTransition);
      setSelectValues(nextSelects);

      window.requestAnimationFrame(() => {
        const form = formRef.current;
        if (!form) return;
        for (const [key, val] of Object.entries(draftValues)) {
          if (
            !key.startsWith('inp:') ||
            typeof val !== 'string' ||
            val === ''
          ) {
            continue;
          }
          const fieldName = key.slice(4);
          const el = form.elements.namedItem(fieldName);
          if (el instanceof HTMLInputElement) {
            el.value = val;
            if (WON_FIELDS.has(fieldName)) {
              formatAndValidateWonInput(el, { min: 0, max: 999_999_999_999 });
            }
          }
        }
      });

      const contractRes = resolveFieldHydration(initialSession, {
        toolId: TOOL_ID,
        fieldName: 'inp:contract',
        sharedKey: 'tax.contractDate',
        policy: 'suggest',
      });
      if (contractRes.suggestion) {
        setContractSuggestion(contractRes.suggestion);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const persistInputsToDraft = useCallback(() => {
    const form = formRef.current;
    if (!form) return;

    updateCalculatorSession(current => {
      let next = current;
      for (const el of Array.from(form.elements)) {
        if (!(el instanceof HTMLInputElement) || !el.name) continue;
        const fieldKey = `inp:${el.name}`;
        let sharedKey: SharedFieldKey | undefined;
        let sharedValue: string | undefined;
        if (el.name === 'contract' && el.value !== '') {
          sharedKey = 'tax.contractDate';
          sharedValue = el.value;
        }

        if (el.value === '') {
          next = clearToolField(next, {
            toolId: TOOL_ID,
            fieldName: fieldKey,
            emptyValue: '',
            sharedKey,
          });
        } else {
          next = commitToolField(next, {
            toolId: TOOL_ID,
            fieldName: fieldKey,
            value: el.value,
            sharedKey,
            sharedValue,
          });
        }
      }
      return next;
    }, generationRef.current);
  }, []);

  const commitMetaField = (
    fieldName: string,
    value: string | number | boolean
  ) => {
    updateCalculatorSession(
      current =>
        commitToolField(current, {
          toolId: TOOL_ID,
          fieldName,
          value,
        }),
      generationRef.current
    );
  };

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const proof = data.get('proof');
    const zone = data.get('transition-zone');
    setResult(
      calculateCapitalGainsTax({
        type: data.get('sale-type') as CapitalGainsTaxInput['type'],
        bought: String(data.get('bought')),
        sold: String(data.get('sold')),
        purchase: parseWonAmount(data.get('purchase')) ?? NaN,
        price: parseWonAmount(data.get('price')) ?? NaN,
        expenses: parseWonAmount(data.get('expenses')) ?? NaN,
        residence: Number(data.get('residence')),
        homes: Number(data.get('homes')) as CapitalGainsTaxInput['homes'],
        regulatedAtPurchase: data.get('purchase-region') === 'yes',
        regulatedAtSale: data.get('sale-region') === 'yes',
        exception: data.get('exception') as CapitalGainsTaxInput['exception'],
        transition:
          (proof === 'permit' || proof === 'standard') &&
          (zone === 'standard' || zone === 'extended')
            ? {
                contract: String(data.get('contract')),
                proof,
                extended: zone === 'extended',
              }
            : undefined,
      })
    );
  }

  const handleResetCurrent = () => {
    clearAllLocalState();
    updateCalculatorSession(
      current => resetSingleTool(current, { toolId: TOOL_ID }),
      generationRef.current
    );
  };

  const handleResetAll = () => {
    const latestSession = readCalculatorSession();
    generationRef.current = latestSession.generation;
    setSessionGeneration(latestSession.generation);
    clearAllLocalState();
  };

  const applyContractSuggestion = useCallback(
    (suggestion: FieldSuggestion<'tax.contractDate'>) => {
      const el = document.getElementById('contract');
      if (el instanceof HTMLInputElement) {
        el.value = suggestion.value;
      }
      setResult(null);
      updateCalculatorSession(
        current =>
          applySuggestedField(current, {
            toolId: TOOL_ID,
            fieldName: 'inp:contract',
            value: suggestion.value,
            sourceTool: suggestion.sourceTool,
            appliedSeq: suggestion.seq,
          }),
        sessionGeneration
      );
      setContractSuggestion(null);
    },
    [sessionGeneration]
  );

  const dismissContractSuggestion = useCallback(
    (suggestion: FieldSuggestion<'tax.contractDate'>) => {
      updateCalculatorSession(
        current =>
          dismissSuggestion(current, {
            toolId: TOOL_ID,
            fieldName: 'inp:contract',
            dismissedSeq: suggestion.seq,
          }),
        sessionGeneration
      );
      setContractSuggestion(null);
    },
    [sessionGeneration]
  );

  const suggestionItems = useMemo<SuggestionGroupItem[]>(() => {
    if (!transition || !contractSuggestion) return [];
    return [
      {
        id: 'cap-gains-contract-date',
        sourceTool: contractSuggestion.sourceTool,
        summaryText: `매매계약일 ${contractSuggestion.value}이 있어요.`,
        actionLabel: '계약일 적용',
        onApply: () => applyContractSuggestion(contractSuggestion),
        onDismiss: () => dismissContractSuggestion(contractSuggestion),
      },
    ];
  }, [
    applyContractSuggestion,
    contractSuggestion,
    dismissContractSuggestion,
    transition,
  ]);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <CalculatorResetMenu
          onResetCurrent={handleResetCurrent}
          onResetAll={handleResetAll}
          scopeLabel="양도소득세 계산기"
        />
      </div>

      {suggestionItems.length > 0 ? (
        <SharedSuggestionBanner items={suggestionItems} />
      ) : null}

      <Card>
        <CardContent>
          <form
            key={formResetKey}
            ref={formRef}
            method="dialog"
            autoComplete="off"
            onSubmit={submit}
            onChange={() => {
              setResult(null);
              persistInputsToDraft();
            }}
          >
            <fieldset
              disabled={!hydrated}
              className="flex min-w-0 flex-col gap-6"
              aria-label="양도세 계산 입력"
            >
              <p className="text-sm text-muted-foreground">
                국내 거주자가 2026년이나 2027년에 등기된 국내 주택 한 채만 팔고,
                연간 기본공제를 아직 쓰지 않은 경우입니다.
              </p>
              <Choice
                required
                name="sale-type"
                label="거래 유형"
                value={type}
                options={saleTypes}
                onSelect={value => {
                  setType(value);
                  setHomes('');
                  setTransition(false);
                  setRegion('');
                  commitMetaField('type', value);
                  commitMetaField('homes', '');
                  commitMetaField('region', '');
                  commitMetaField('transition', false);
                }}
              />
              {type === 'ordinary' ? (
                <>
                  <FieldSection
                    title="매매 내역"
                    hint="일반적으로 잔금을 치른 날을 씁니다. 소유권 이전 등기를 먼저 접수했다면 등기 접수일을 확인하세요."
                  >
                    <DateField name="bought" label="취득일" />
                    <DateField name="sold" label="양도일" />
                    <WonField name="purchase" label="취득가액 (원)" min={1} />
                    <WonField name="price" label="양도가액 (원)" min={1} />
                    <WonField
                      name="expenses"
                      label="필요경비 (원)"
                      hint="취득세, 중개보수 등 증빙 가능한 비용을 합산하세요. 없다면 0을 입력하세요."
                    />
                  </FieldSection>
                  <FieldSection
                    title="보유·거주 요건"
                    hint="현재 지정 상태와 다를 수 있어요. 각 거래일의 지역 지정을 따로 확인하세요."
                  >
                    <CalculatorField
                      name="residence"
                      label="실거주 기간 (년)"
                      hint="보유 중 실제 거주한 기간입니다. 2년 8개월은 2, 1년 미만은 0을 입력하세요."
                    >
                      <Input
                        name="residence"
                        id="residence"
                        type="number"
                        inputMode="numeric"
                        min={0}
                        step={1}
                        required
                        aria-describedby="residence-hint"
                      />
                    </CalculatorField>
                    <Choice
                      required
                      name="homes"
                      label="세대 보유 주택 수"
                      value={homes}
                      options={[
                        ['1', '1주택'],
                        ['2', '2주택'],
                        ['3', '3주택 이상'],
                      ]}
                      hint="파는 주택을 포함한 양도 당시 세대 기준입니다."
                      onSelect={value => {
                        setHomes(value);
                        commitMetaField('homes', value);
                        if (Number(value) < 2) {
                          setTransition(false);
                          commitMetaField('transition', false);
                        }
                      }}
                    />
                    <Choice
                      required
                      name="purchase-region"
                      label="취득 당시 조정대상지역"
                      value={selectValues['purchase-region'] ?? ''}
                      onSelect={value => {
                        setSelectValues(prev => ({
                          ...prev,
                          'purchase-region': value,
                        }));
                        commitMetaField('sel:purchase-region', value);
                      }}
                      options={regions}
                    />
                    <Choice
                      required
                      name="sale-region"
                      label="양도 당시 조정대상지역"
                      value={region}
                      options={regions}
                      onSelect={value => {
                        setRegion(value);
                        commitMetaField('region', value);
                        if (value !== 'yes') {
                          setTransition(false);
                          commitMetaField('transition', false);
                        }
                      }}
                    />
                    {Number(homes) > 1 && region === 'yes' ? (
                      <Choice
                        required
                        name="exception"
                        label="다주택 중과 예외"
                        value={selectValues.exception ?? ''}
                        onSelect={value => {
                          const isTrans = value === 'transition';
                          setTransition(isTrans);
                          setSelectValues(prev => ({
                            ...prev,
                            exception: value,
                          }));
                          commitMetaField('sel:exception', value);
                          commitMetaField('transition', isTrans);
                        }}
                        options={[
                          ['none', '별도 예외 없음'],
                          ['transition', '경과조치 기한 확인'],
                          ['unknown', '다른 예외 또는 확인 전'],
                        ]}
                        hint="2년 이상 보유하고 5월 9일까지 양도한 경우는 자동 반영합니다. 이후 양도분은 아래 계약·허가 요건을 확인하세요."
                      />
                    ) : null}
                  </FieldSection>
                  {transition && (
                    <FieldSection
                      title="다주택 경과조치"
                      hint="정식 매매계약서와 계약금 수령 증빙을 확인한 경우만 선택하세요. 가계약은 제외해요."
                    >
                      <DateField label="매매계약일" name="contract" />
                      <Choice
                        name="proof"
                        label="허가·계약 증빙"
                        value={selectValues.proof ?? ''}
                        onSelect={value => {
                          setSelectValues(prev => ({ ...prev, proof: value }));
                          commitMetaField('sel:proof', value);
                        }}
                        required
                        options={[
                          ['standard', '허가 불필요 · 계약금 확인'],
                          ['permit', '허가 신청·승인 및 계약금 확인'],
                          ['unknown', '증빙 확인 전'],
                        ]}
                        hint="허가 대상은 5월 9일까지 허가를 신청해 승인을 받은 경우, 그 외에는 이날까지 정식 계약과 계약금 수령을 마친 경우예요."
                      />
                      <Choice
                        required
                        name="transition-zone"
                        label="경과조치 지역"
                        value={selectValues['transition-zone'] ?? ''}
                        onSelect={value => {
                          setSelectValues(prev => ({
                            ...prev,
                            'transition-zone': value,
                          }));
                          commitMetaField('sel:transition-zone', value);
                        }}
                        options={[
                          ['standard', '기본 지역 (4개월)'],
                          ['extended', '시행령 표 지역 (6개월)'],
                          ['unknown', '확인 전'],
                        ]}
                        hint="아래 안내의 6개월 적용 지역을 확인하세요."
                      />
                    </FieldSection>
                  )}
                </>
              ) : null}
              <Button type="submit">
                {type && type !== 'ordinary'
                  ? '지원 여부 확인'
                  : '양도세 계산하기'}
              </Button>
            </fieldset>
          </form>
        </CardContent>
      </Card>
      <CapitalGainsTaxResultView result={result}>
        {children}
      </CapitalGainsTaxResultView>
    </div>
  );
}
