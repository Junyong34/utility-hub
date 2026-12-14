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
import { FormSelect } from '@/shared/ui/select';
import { formatAndValidateWonInput } from '@/shared/ui/won-input';
import { calculateHoldingTax, type HoldingTaxResult } from '../public';
import { HoldingTaxResults } from '../ui/HoldingTaxResults';

const TOOL_ID: CalculatorToolId = 'holding-tax-calculator';

function PropertyFields({
  index,
  multiple,
  urbanValue,
  onUrbanChange,
}: {
  index: number;
  multiple: boolean;
  urbanValue?: string;
  onUrbanChange: (value: string) => void;
}) {
  const prefix = 'unit-' + index + '-';
  return (
    <FieldSection title={multiple ? '주택 ' + (index + 1) : '주택 정보'}>
      <WonField
        name={prefix + 'price'}
        label="공시가격 (원)"
        min={1}
        hint="2026년 공동주택가격 또는 개별주택가격을 입력하세요."
      />
      <Choice
        name={prefix + 'urban'}
        label="도시지역분 적용"
        value={urbanValue}
        onSelect={onUrbanChange}
        required
        options={[
          ['yes', '적용'],
          ['no', '미적용'],
        ]}
        hint="재산세 고지서에서 도시지역분 부과 여부를 확인하세요."
      />
      <WonField
        name={prefix + 'previous'}
        label="2025년 공시가격 (원, 선택)"
        min={1}
        required={false}
        hint="비워 두면 이 주택의 과세표준 상한을 적용하지 않아요."
      />
    </FieldSection>
  );
}

export function HoldingTaxForm({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const [year, setYear] = useState('2026');
  const [owner, setOwner] = useState('');
  const [household, setHousehold] = useState('');
  const [count, setCount] = useState(1);
  const [unitUrbanValues, setUnitUrbanValues] = useState<
    Record<string, string>
  >({});
  const [report, setReport] = useState<HoldingTaxResult | null>(null);
  const [formResetKey, setFormResetKey] = useState(0);
  const [detailsForceOpen, setDetailsForceOpen] = useState(false);
  const [contractSuggestion, setContractSuggestion] =
    useState<FieldSuggestion<'tax.contractDate'> | null>(null);
  const [sessionGeneration, setSessionGeneration] = useState(0);

  const formRef = useRef<HTMLFormElement>(null);
  const didHydrateRef = useRef(false);
  const generationRef = useRef(0);

  const calculate = year === '2026';
  const single = household === 'single';
  const blocked = calculate && owner === 'other';

  const clearAllLocalState = useCallback(() => {
    setYear('2026');
    setOwner('');
    setHousehold('');
    setCount(1);
    setUnitUrbanValues({});
    setReport(null);
    setDetailsForceOpen(false);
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
      if (draftValues.year === '2026' || draftValues.year === '2027') {
        setYear(draftValues.year);
      }
      if (typeof draftValues.owner === 'string') setOwner(draftValues.owner);
      if (typeof draftValues.household === 'string') {
        setHousehold(draftValues.household);
      }
      if (
        typeof draftValues.unitCount === 'number' &&
        Number.isFinite(draftValues.unitCount) &&
        draftValues.unitCount >= 1
      ) {
        setCount(Math.round(draftValues.unitCount));
      }

      const nextUrbans: Record<string, string> = {};
      for (const [key, val] of Object.entries(draftValues)) {
        if (key.startsWith('urban:') && typeof val === 'string') {
          nextUrbans[key.slice(6)] = val;
        }
      }
      setUnitUrbanValues(nextUrbans);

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
            if (
              fieldName === 'priorTax' ||
              fieldName.endsWith('-price') ||
              fieldName.endsWith('-previous')
            ) {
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

  const commitMetaField = (fieldName: string, value: string | number) => {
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
    if (blocked || (calculate && (!owner || !household))) return;
    const data = new FormData(event.currentTarget);
    const read = (key: string) => String(data.get(key) ?? '');
    const won = (key: string) =>
      read(key) === '' ? undefined : (parseWonAmount(read(key)) ?? NaN);
    const units = Array.from({ length: count }, (_, index) => {
      const prefix = 'unit-' + index + '-';
      const urban = read(prefix + 'urban');
      return {
        price: won(prefix + 'price') ?? NaN,
        share: 100,
        urban: urban === '' ? null : urban === 'yes',
        previousPrice: won(prefix + 'previous'),
      };
    });
    setReport(
      calculateHoldingTax({
        assessmentDate: year + '-06-01',
        contractDate: read('contract') || undefined,
        closingDate: read('closing') || undefined,
        registrationDate: read('registration') || undefined,
        property: calculate
          ? {
              units,
              singleHousehold: single,
              age: single ? Number(read('age')) : 0,
              holdingYears: single ? Number(read('years')) : 0,
              priorTax: won('priorTax'),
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
      setDetailsForceOpen(true);
      const el = document.getElementById('contract');
      if (el instanceof HTMLInputElement) {
        el.value = suggestion.value;
      }
      setReport(null);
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
    if (!contractSuggestion) return [];
    return [
      {
        id: 'holding-contract-date',
        sourceTool: contractSuggestion.sourceTool,
        summaryText: `매매계약일 ${contractSuggestion.value}이 있어요 (납세자 확인용 계약일 적용 여부를 확인하세요).`,
        actionLabel: '계약일 적용',
        onApply: () => applyContractSuggestion(contractSuggestion),
        onDismiss: () => dismissContractSuggestion(contractSuggestion),
      },
    ];
  }, [applyContractSuggestion, contractSuggestion, dismissContractSuggestion]);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <CalculatorResetMenu
          onResetCurrent={handleResetCurrent}
          onResetAll={handleResetAll}
          scopeLabel="보유세 계산기"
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
            autoComplete="off"
            method="dialog"
            onChange={() => {
              setReport(null);
              persistInputsToDraft();
            }}
            onSubmit={submit}
          >
            <fieldset
              disabled={!hydrated}
              aria-label="보유세 입력"
              className="flex min-w-0 flex-col gap-8"
            >
              <FieldSection
                title="과세 기준"
                hint="매년 6월 1일 기준이에요. 2027년은 납세자와 납기만 확인할 수 있어요."
              >
                <CalculatorField name="year" label="과세 연도">
                  <FormSelect
                    id="year"
                    name="year"
                    value={year}
                    options={[
                      { value: '2026', label: '2026년 · 예상 세액' },
                      { value: '2027', label: '2027년 · 납기만 확인' },
                    ]}
                    onValueChange={nextYear => {
                      setYear(nextYear);
                      setOwner('');
                      setHousehold('');
                      setCount(1);
                      commitMetaField('year', nextYear);
                      commitMetaField('owner', '');
                      commitMetaField('household', '');
                      commitMetaField('unitCount', 1);
                    }}
                    triggerClassName="text-base md:text-sm"
                  />
                </CalculatorField>
                {calculate && (
                  <Choice
                    required
                    name="owner"
                    label="소유 형태"
                    value={owner}
                    options={[
                      ['sole', '개인 단독명의'],
                      ['other', '공동명의·법인·특례'],
                    ]}
                    onSelect={v => {
                      setOwner(v);
                      commitMetaField('owner', v);
                      if (v === 'other') {
                        setHousehold('');
                        setCount(1);
                        commitMetaField('household', '');
                        commitMetaField('unitCount', 1);
                      }
                    }}
                    hint="합산배제·감면 및 특례 주택은 별도 확인이 필요해요."
                  />
                )}
                {calculate && !blocked && (
                  <Choice
                    required
                    name="household"
                    label="세대 구분"
                    value={household}
                    options={[
                      ['single', '1세대 1주택'],
                      ['general', '그 외 일반 과세'],
                    ]}
                    onSelect={v => {
                      setHousehold(v);
                      setCount(1);
                      commitMetaField('household', v);
                      commitMetaField('unitCount', 1);
                    }}
                    hint="세대 전체에 주택이 한 채이고 본인이 단독 소유하면 1세대 1주택을 선택하세요."
                  />
                )}
              </FieldSection>
              {blocked ? (
                <p role="status" className="rounded-lg bg-muted p-4">
                  공동명의·법인·특례 주택은 지분과 공제 요건이 달라 이
                  계산기에서 지원하지 않아요.
                </p>
              ) : (
                <>
                  {calculate && (
                    <>
                      {single && (
                        <FieldSection
                          title="1주택 공제"
                          hint="6월 1일 기준 나이와 실제 보유한 기간을 입력하세요."
                        >
                          <CalculatorField name="age" label="만 나이">
                            <Input
                              id="age"
                              name="age"
                              type="number"
                              inputMode="numeric"
                              required
                              min={0}
                            />
                          </CalculatorField>
                          <CalculatorField name="years" label="보유 기간 (년)">
                            <Input
                              id="years"
                              name="years"
                              type="number"
                              inputMode="numeric"
                              required
                              min={0}
                            />
                          </CalculatorField>
                        </FieldSection>
                      )}
                      {Array.from({ length: count }, (_, index) => (
                        <PropertyFields
                          key={index}
                          index={index}
                          multiple={household === 'general'}
                          urbanValue={
                            unitUrbanValues[`unit-${index}-urban`] ?? ''
                          }
                          onUrbanChange={val => {
                            const key = `unit-${index}-urban`;
                            setUnitUrbanValues(prev => ({
                              ...prev,
                              [key]: val,
                            }));
                            commitMetaField(`urban:${key}`, val);
                          }}
                        />
                      ))}
                      {household === 'general' && (
                        <div className="space-y-2">
                          <p className="text-sm text-muted-foreground">
                            본인이 소유한 주택만 한 채씩 추가하세요. 세대원의
                            주택은 합산하지 않아요.
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => {
                                const next = count + 1;
                                setCount(next);
                                setReport(null);
                                commitMetaField('unitCount', next);
                              }}
                            >
                              주택 추가
                            </Button>
                            {count > 1 && (
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                  const next = count - 1;
                                  setCount(next);
                                  setReport(null);
                                  commitMetaField('unitCount', next);
                                }}
                              >
                                마지막 주택 삭제
                              </Button>
                            )}
                          </div>
                        </div>
                      )}
                      <WonField
                        name="priorTax"
                        label="전년도 총세액 상당액 (원, 선택)"
                        required={false}
                        hint="올해 보유한 주택 기준으로 계산한 전년도 재산세와 종부세 상당액의 합계예요. 작년에 실제 낸 금액과 다를 수 있어요. 모르면 비워 두세요."
                      />
                    </>
                  )}
                  <details
                    key={year}
                    open={!calculate || detailsForceOpen}
                    className="rounded-lg bg-surface p-4"
                  >
                    <summary className="cursor-pointer font-semibold">
                      매매 일정으로 납세자 확인 {calculate ? '(선택)' : ''}
                    </summary>
                    <div className="mt-4 grid min-w-0 gap-4 calculator-fields">
                      <DateField
                        label="매매계약일"
                        name="contract"
                        required={false}
                      />
                      <DateField
                        label="잔금일"
                        name="closing"
                        required={false}
                      />
                      <DateField
                        label="소유권 이전 등기일"
                        name="registration"
                        required={false}
                        hint="잔금을 내기 전에 등기했다면 입력하세요."
                      />
                    </div>
                    <p className="mt-3 text-sm text-muted-foreground">
                      매매일은 납세자 확인에만 사용해요. 6월 1일에 소유한 주택만
                      위의 계산에 포함하세요.
                    </p>
                  </details>
                  <Button type="submit" size="lg">
                    {calculate ? '보유세 계산하기' : '과세 기준과 납기 확인'}
                  </Button>
                </>
              )}
            </fieldset>
          </form>
        </CardContent>
      </Card>
      {report && (
        <section
          tabIndex={-1}
          ref={node => {
            node?.focus();
          }}
          aria-label="보유세 확인 결과"
          className="min-w-0 space-y-5 rounded-xl focus-visible:ring-2 focus-visible:ring-ring"
        >
          <HoldingTaxResults report={report} />
          {children}
        </section>
      )}
    </div>
  );
}
