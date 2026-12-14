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
  type CalculatorSessionState,
  type CalculatorToolId,
  type FieldSuggestion,
  type SharedFieldKey,
} from '@/modules/calculator-session/public';
import { listRegionOptions } from '@/modules/housing-region/public';
import { useHydrated } from '@/shared/client/use-hydrated';
import { parseWonAmount } from '@/shared/domain/money-formatting';
import { Button } from '@/shared/ui/button';
import {
  CalculatorField,
  Choice,
  DateField,
  FieldSection,
} from '@/shared/ui/calculator-fields';
import { Card, CardContent } from '@/shared/ui/card';
import { Input } from '@/shared/ui/input';
import { formatAndValidateWonInput, WonInput } from '@/shared/ui/won-input';
import { checkPriority, type PriorityReport } from '../domain/calculation';
import { PRIORITY_POLICY } from '../domain/policies';
import { PriorityResults } from '../ui/PriorityResults';

const TOOL_ID: CalculatorToolId = 'subscription-priority-checker';
const regions = listRegionOptions();

const INPUT_FIELD_NAMES = [
  'notice',
  'joined',
  'deposit',
  'payments',
  'nextPayment',
  'month',
  'amount',
  'area',
] as const;

const WON_INPUT_SET = new Set<string>(['deposit', 'amount']);

const SELECT_FIELD_NAMES = [
  'account',
  'sample',
  'addressSido',
  'address',
  'districtSido',
  'district',
  'designation',
  'head',
  'homes',
  'won',
] as const;

const accounts = [
  ['combined', '주택청약종합저축'],
  ['savings', '청약저축'],
  ['deposit', '청약예금'],
  ['installment', '청약부금'],
] as const;
const designations = [
  ['ordinary', '일반지역'],
  ['regulated', '투기과열·청약과열'],
  ['shrinking', '위축지역'],
] as const;
const yesNo = [
  ['yes', '예'],
  ['no', '아니요'],
] as const;

function RegionFields({
  name,
  label,
  sido,
  district,
  onSidoChange,
  onDistrictChange,
}: {
  name: string;
  label: string;
  sido: string;
  district: string;
  onSidoChange: (value: string) => void;
  onDistrictChange: (value: string) => void;
}) {
  const districts = regions.find(r => r.code === sido)?.districts ?? [];
  return (
    <>
      <Choice
        required
        name={name + 'Sido'}
        label={label + ' 시·도'}
        value={sido}
        options={regions.map(r => [r.code, r.name])}
        onSelect={onSidoChange}
      />
      <Choice
        required
        key={sido}
        name={name}
        label={label + ' 시·군·구'}
        value={district}
        options={districts.map(r => [r.code, r.name])}
        onSelect={onDistrictChange}
      />
    </>
  );
}

function setFormInputValue(
  form: HTMLFormElement,
  name: string,
  value: string
): void {
  const el = form.elements.namedItem(name);
  if (!(el instanceof HTMLInputElement)) return;
  el.value = value;
  if (WON_INPUT_SET.has(name)) {
    formatAndValidateWonInput(el, { min: 0, max: 999_999_999_999 });
  }
}

function hasSameNoticeDate(
  session: CalculatorSessionState,
  sourceTool: CalculatorToolId,
  currentNoticeDate: string
): boolean {
  const sourceDraft =
    session.drafts[getDraftKey(sourceTool, 'default')]?.values;
  const sourceNotice = sourceDraft?.notice;
  if (typeof sourceNotice === 'string' && sourceNotice !== '') {
    return sourceNotice === currentNoticeDate;
  }
  return currentNoticeDate === PRIORITY_POLICY.checkedAt;
}

interface PrioritySuggestionsState {
  notice?: FieldSuggestion<'subscription.noticeDate'>;
  head?: FieldSuggestion<'subscription.isHouseholder'>;
}

export function PriorityForm({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const [report, setReport] = useState<PriorityReport | null>(null);
  const [account, setAccount] = useState('');
  const [sample, setSample] = useState(false);
  const [selectValues, setSelectValues] = useState<Record<string, string>>({});
  const [formResetKey, setFormResetKey] = useState(0);
  const [autoFilledNoticeSource, setAutoFilledNoticeSource] =
    useState<CalculatorToolId | null>(null);
  const [autoFilledHeadSource, setAutoFilledHeadSource] =
    useState<CalculatorToolId | null>(null);
  const [suggestions, setSuggestions] = useState<PrioritySuggestionsState>({});
  const [sessionGeneration, setSessionGeneration] = useState(0);

  const formRef = useRef<HTMLFormElement>(null);
  const didHydrateRef = useRef(false);
  const generationRef = useRef(0);

  const clearAllLocalState = useCallback(() => {
    setAccount('');
    setSample(false);
    setSelectValues({});
    setReport(null);
    setAutoFilledNoticeSource(null);
    setAutoFilledHeadSource(null);
    setSuggestions({});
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
      const form = formRef.current;

      const nextSelectValues: Record<string, string> = {};
      for (const name of SELECT_FIELD_NAMES) {
        const val = draftValues[name];
        if (typeof val === 'string') {
          nextSelectValues[name] = val;
        }
      }
      if (typeof nextSelectValues.account === 'string') {
        setAccount(nextSelectValues.account);
      }
      setSample(nextSelectValues.sample === 'yes');

      if (form) {
        for (const name of INPUT_FIELD_NAMES) {
          const val = draftValues[name];
          if (typeof val === 'string' && val !== '') {
            setFormInputValue(form, name, val);
          }
        }
      }

      let nextSession: CalculatorSessionState = initialSession;
      let sessionChanged = false;
      const nextSuggestions: PrioritySuggestionsState = {};
      let currentNotice =
        typeof draftValues.notice === 'string' && draftValues.notice !== ''
          ? draftValues.notice
          : PRIORITY_POLICY.checkedAt;

      const noticeRes = resolveFieldHydration(nextSession, {
        toolId: TOOL_ID,
        fieldName: 'notice',
        sharedKey: 'subscription.noticeDate',
        policy: 'auto',
      });
      if (noticeRes.action === 'keep-draft') {
        if (
          noticeRes.draftProvenance === 'auto-filled' &&
          noticeRes.draftSourceTool
        ) {
          setAutoFilledNoticeSource(noticeRes.draftSourceTool);
        }
        if (noticeRes.suggestion) {
          nextSuggestions.notice = noticeRes.suggestion;
        }
      } else if (
        noticeRes.action === 'auto-fill' &&
        noticeRes.sharedEntry &&
        typeof noticeRes.sharedEntry.value === 'string'
      ) {
        currentNotice = noticeRes.sharedEntry.value;
        if (form) setFormInputValue(form, 'notice', currentNotice);
        setAutoFilledNoticeSource(noticeRes.sharedEntry.sourceTool);
        nextSession = recordAutoFilledField(nextSession, {
          toolId: TOOL_ID,
          fieldName: 'notice',
          value: currentNotice,
          sourceTool: noticeRes.sharedEntry.sourceTool,
          appliedSeq: noticeRes.sharedEntry.seq,
        });
        sessionChanged = true;
      } else if (noticeRes.suggestion) {
        nextSuggestions.notice = noticeRes.suggestion;
      }

      const headShared = nextSession.shared['subscription.isHouseholder'];
      const headPolicy =
        headShared &&
        hasSameNoticeDate(nextSession, headShared.sourceTool, currentNotice)
          ? 'auto'
          : 'suggest';
      const headRes = resolveFieldHydration(nextSession, {
        toolId: TOOL_ID,
        fieldName: 'head',
        sharedKey: 'subscription.isHouseholder',
        policy: headPolicy,
      });
      if (headRes.action === 'keep-draft') {
        if (
          headRes.draftProvenance === 'auto-filled' &&
          headRes.draftSourceTool
        ) {
          setAutoFilledHeadSource(headRes.draftSourceTool);
        }
        if (headRes.suggestion) {
          nextSuggestions.head = headRes.suggestion;
        }
      } else if (
        headRes.action === 'auto-fill' &&
        headRes.sharedEntry &&
        typeof headRes.sharedEntry.value === 'boolean'
      ) {
        const mapped = headRes.sharedEntry.value ? 'yes' : 'no';
        nextSelectValues.head = mapped;
        setAutoFilledHeadSource(headRes.sharedEntry.sourceTool);
        nextSession = recordAutoFilledField(nextSession, {
          toolId: TOOL_ID,
          fieldName: 'head',
          value: mapped,
          sourceTool: headRes.sharedEntry.sourceTool,
          appliedSeq: headRes.sharedEntry.seq,
        });
        sessionChanged = true;
      } else if (headRes.suggestion) {
        nextSuggestions.head = headRes.suggestion;
      }

      if (sessionChanged) {
        updateCalculatorSession(() => nextSession, initialSession.generation);
      }

      setSelectValues(nextSelectValues);
      setSuggestions(nextSuggestions);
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
      for (const name of INPUT_FIELD_NAMES) {
        const el = form.elements.namedItem(name);
        if (!(el instanceof HTMLInputElement)) continue;

        let sharedKey: SharedFieldKey | undefined;
        let sharedValue: string | undefined;
        if (name === 'notice' && el.value !== '') {
          sharedKey = 'subscription.noticeDate';
          sharedValue = el.value;
        }

        if (el.value === '') {
          next = clearToolField(next, {
            toolId: TOOL_ID,
            fieldName: name,
            emptyValue: '',
            sharedKey,
          });
        } else {
          next = commitToolField(next, {
            toolId: TOOL_ID,
            fieldName: name,
            value: el.value,
            sharedKey,
            sharedValue,
          });
        }
      }
      return next;
    }, generationRef.current);
  }, []);

  const handleSelectChange = (name: string, value: string) => {
    setSelectValues(prev => ({ ...prev, [name]: value }));
    if (name === 'head') {
      setAutoFilledHeadSource(null);
      setSuggestions(prev => ({ ...prev, head: undefined }));
    }

    updateCalculatorSession(current => {
      if (name === 'head') {
        if (value === 'yes' || value === 'no') {
          return commitToolField(current, {
            toolId: TOOL_ID,
            fieldName: 'head',
            value,
            sharedKey: 'subscription.isHouseholder',
            sharedValue: value === 'yes',
          });
        }
        return clearToolField(current, {
          toolId: TOOL_ID,
          fieldName: 'head',
          emptyValue: '',
          sharedKey: 'subscription.isHouseholder',
        });
      }

      return commitToolField(current, {
        toolId: TOOL_ID,
        fieldName: name,
        value,
      });
    }, generationRef.current);
  };

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const read = (key: string) => String(data.get(key) ?? '');
    const number = (key: string) =>
      read(key) === '' ? null : Number(read(key));
    const flag = (key: string) =>
      read(key) === '' ? null : read(key) === 'yes';
    const type = accounts.find(([id]) => id === read('account'))?.[0];
    if (!type) return;
    const amount = parseWonAmount(read('amount'));
    setReport(
      checkPriority({
        notice: read('notice'),
        account: type,
        joined: read('joined'),
        payments: number('payments'),
        nextPayment: read('nextPayment') || null,
        deposit: parseWonAmount(read('deposit')),
        address: read('address'),
        district: read('district'),
        designation:
          designations.find(([id]) => id === read('designation'))?.[0] ??
          'auto',
        area: number('area'),
        head: flag('head'),
        homes: number('homes'),
        won: flag('won'),
        installment: amount === null ? null : { amount, month: read('month') },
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

  const applySuggestionItem = useCallback(
    (key: keyof PrioritySuggestionsState, suggestion: FieldSuggestion) => {
      if (key === 'notice' && typeof suggestion.value === 'string') {
        const el = document.getElementById('notice');
        if (el instanceof HTMLInputElement) {
          el.value = suggestion.value;
        }
        setAutoFilledNoticeSource(suggestion.sourceTool);
        updateCalculatorSession(
          current =>
            applySuggestedField(current, {
              toolId: TOOL_ID,
              fieldName: 'notice',
              value: suggestion.value,
              sourceTool: suggestion.sourceTool,
              appliedSeq: suggestion.seq,
            }),
          sessionGeneration
        );
      } else if (key === 'head' && typeof suggestion.value === 'boolean') {
        const mapped = suggestion.value ? 'yes' : 'no';
        setSelectValues(prev => ({ ...prev, head: mapped }));
        setAutoFilledHeadSource(suggestion.sourceTool);
        updateCalculatorSession(
          current =>
            applySuggestedField(current, {
              toolId: TOOL_ID,
              fieldName: 'head',
              value: mapped,
              sourceTool: suggestion.sourceTool,
              appliedSeq: suggestion.seq,
            }),
          sessionGeneration
        );
      }

      setReport(null);
      setSuggestions(prev => ({ ...prev, [key]: undefined }));
    },
    [sessionGeneration]
  );

  const dismissSuggestionItem = useCallback(
    (
      key: keyof PrioritySuggestionsState,
      suggestion: FieldSuggestion,
      fieldName: string
    ) => {
      updateCalculatorSession(
        current =>
          dismissSuggestion(current, {
            toolId: TOOL_ID,
            fieldName,
            dismissedSeq: suggestion.seq,
          }),
        sessionGeneration
      );
      setSuggestions(prev => ({ ...prev, [key]: undefined }));
    },
    [sessionGeneration]
  );

  const suggestionItems = useMemo<SuggestionGroupItem[]>(() => {
    const items: SuggestionGroupItem[] = [];

    if (suggestions.notice && typeof suggestions.notice.value === 'string') {
      const s = suggestions.notice;
      items.push({
        id: 'priority-notice',
        sourceTool: s.sourceTool,
        summaryText: `입주자모집공고일 ${s.value}이 있어요.`,
        actionLabel: '공고일 적용',
        onApply: () => applySuggestionItem('notice', s),
        onDismiss: () => dismissSuggestionItem('notice', s, 'notice'),
      });
    }

    if (suggestions.head && typeof suggestions.head.value === 'boolean') {
      const s = suggestions.head;
      items.push({
        id: 'priority-head',
        sourceTool: s.sourceTool,
        summaryText: `본인 세대주 여부(${s.value ? '예' : '아니요'})가 있어요.`,
        actionLabel: '적용',
        onApply: () => applySuggestionItem('head', s),
        onDismiss: () => dismissSuggestionItem('head', s, 'head'),
      });
    }

    return items;
  }, [applySuggestionItem, dismissSuggestionItem, suggestions]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <CalculatorResetMenu
          onResetCurrent={handleResetCurrent}
          onResetAll={handleResetAll}
          scopeLabel="청약 1순위 확인"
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
            onSubmit={submit}
            onChange={() => {
              setReport(null);
              setAutoFilledNoticeSource(null);
              persistInputsToDraft();
            }}
          >
            <fieldset
              disabled={!hydrated}
              aria-label="1순위 조건 입력"
              className="flex min-w-0 flex-col gap-7"
            >
              <FieldSection
                title="공고일과 청약통장"
                hint="성인 일반분양 기준이에요. 통장을 전환했다면 유형별 인정 가입일을 은행에서 확인하세요."
              >
                <DateField
                  name="notice"
                  label="입주자모집공고일"
                  defaultValue={PRIORITY_POLICY.checkedAt}
                />
                {autoFilledNoticeSource ? (
                  <div className="sm:col-span-2">
                    <AutoFillProvenanceHint
                      sourceTool={autoFilledNoticeSource}
                      fieldLabel="입주자모집공고일"
                    />
                  </div>
                ) : null}
                <Choice
                  required
                  name="account"
                  label="통장 종류"
                  value={account}
                  options={accounts}
                  onSelect={v => {
                    setAccount(v);
                    setSample(false);
                    handleSelectChange('account', v);
                    handleSelectChange('sample', '');
                  }}
                />
                <DateField name="joined" label="통장 가입일" />
                {account !== 'savings' && (
                  <CalculatorField
                    name="deposit"
                    label="민영주택 예치금 잔액 (원)"
                  >
                    <WonInput name="deposit" id="deposit" />
                  </CalculatorField>
                )}
                {account !== 'deposit' && account !== 'installment' && (
                  <>
                    <CalculatorField
                      name="payments"
                      label="국민주택 납입 인정 횟수"
                      hint="은행에서 확인한 공고일 기준 횟수예요."
                    >
                      <Input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        id="payments"
                        name="payments"
                        aria-describedby="payments-hint"
                      />
                    </CalculatorField>
                    <DateField
                      name="nextPayment"
                      label="다음 납입 인정일 (선택)"
                      required={false}
                      hint="횟수가 부족하면 공고일 이후 첫 인정일을 넣으세요."
                    />
                    <Choice
                      key={account}
                      name="sample"
                      label="한 회차의 인정액도 계산할까요?"
                      value={selectValues.sample ?? ''}
                      options={yesNo}
                      onSelect={v => {
                        setSample(v === 'yes');
                        handleSelectChange('sample', v);
                      }}
                    />
                    {sample && (
                      <>
                        <CalculatorField name="month" label="약정 납입월">
                          <Input
                            type="month"
                            name="month"
                            id="month"
                            required
                          />
                        </CalculatorField>
                        <CalculatorField
                          name="amount"
                          label="해당 회차 납입액 (원)"
                          hint="약정 회차 하나의 금액만 입력하세요."
                        >
                          <WonInput
                            id="amount"
                            name="amount"
                            aria-describedby="amount-hint"
                            min={PRIORITY_POLICY.minPayment}
                            required
                          />
                        </CalculatorField>
                      </>
                    )}
                  </>
                )}
              </FieldSection>
              <FieldSection
                title="주소지와 분양 단지"
                hint="예치금은 공고일에 주민등록이 된 주소지를 기준으로 계산해요."
              >
                <RegionFields
                  name="address"
                  label="신청자 주소지"
                  sido={selectValues.addressSido ?? ''}
                  district={selectValues.address ?? ''}
                  onSidoChange={v => {
                    handleSelectChange('addressSido', v);
                    handleSelectChange('address', '');
                  }}
                  onDistrictChange={v => handleSelectChange('address', v)}
                />
                <RegionFields
                  name="district"
                  label="분양 단지"
                  sido={selectValues.districtSido ?? ''}
                  district={selectValues.district ?? ''}
                  onSidoChange={v => {
                    handleSelectChange('districtSido', v);
                    handleSelectChange('district', '');
                  }}
                  onDistrictChange={v => handleSelectChange('district', v)}
                />
                <CalculatorField name="area" label="전용면적 (㎡)">
                  <Input
                    type="number"
                    id="area"
                    name="area"
                    min="0.0001"
                    step="any"
                    inputMode="decimal"
                    required
                  />
                </CalculatorField>
                <Choice
                  name="designation"
                  label="공고문 지역 구분"
                  value={selectValues.designation ?? ''}
                  onSelect={v => handleSelectChange('designation', v)}
                  options={designations}
                  hint="확인 전에는 단지 위치로 추정해요. 위축지역은 직접 선택하세요."
                />
              </FieldSection>
              <FieldSection title="세대 조건">
                {autoFilledHeadSource ? (
                  <div className="sm:col-span-2">
                    <AutoFillProvenanceHint
                      sourceTool={autoFilledHeadSource}
                      fieldLabel="본인 세대주 여부"
                    />
                  </div>
                ) : null}
                <Choice
                  name="head"
                  label="본인의 세대주 여부"
                  value={selectValues.head ?? ''}
                  onSelect={v => handleSelectChange('head', v)}
                  options={yesNo}
                />
                <Choice
                  name="homes"
                  label="세대 주택 수"
                  value={selectValues.homes ?? ''}
                  onSelect={v => handleSelectChange('homes', v)}
                  options={[
                    ['0', '무주택'],
                    ['1', '1주택'],
                    ['2', '2주택 이상'],
                  ]}
                />
                <Choice
                  name="won"
                  label="세대원 중 최근 5년 이내 당첨자 있음"
                  value={selectValues.won ?? ''}
                  onSelect={v => handleSelectChange('won', v)}
                  options={yesNo}
                />
              </FieldSection>
              <Button size="lg" type="submit">
                1순위 조건 확인하기
              </Button>
            </fieldset>
          </form>
        </CardContent>
      </Card>
      {report && (
        <section
          ref={node => {
            node?.focus();
          }}
          tabIndex={-1}
          className="scroll-mt-28 space-y-4 outline-none"
          aria-label="1순위 확인 결과"
        >
          <PriorityResults report={report} />
          {children}
        </section>
      )}
    </div>
  );
}
