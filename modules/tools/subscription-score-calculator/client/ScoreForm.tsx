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
import { useHydrated } from '@/shared/client/use-hydrated';
import { Button } from '@/shared/ui/button';
import { Card, CardContent } from '@/shared/ui/card';
import { Choice, DateField, FieldSection } from '@/shared/ui/calculator-fields';
import { calculateScore, type ScoreReport } from '../domain/calculation';
import { SCORE_POLICY } from '../domain/policies';
import { ScoreResults } from '../ui/ScoreResults';

const TOOL_ID: CalculatorToolId = 'subscription-score-calculator';

const DATE_FIELD_NAMES = [
  'notice',
  'birth',
  'sold',
  'married',
  'joined',
  'partnerBirth',
  'partnerJoined',
] as const;

const SELECT_FIELD_NAMES = [
  'home',
  'marital',
  'combine',
  'head',
  'parents',
  'young',
  'older',
] as const;

const counts = Array.from(
  { length: 7 },
  (_, i) => [String(i), i === 6 ? '6명 이상' : i + '명'] as const
);
const yesNo = [
  ['yes', '예'],
  ['no', '아니요'],
] as const;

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
  return currentNoticeDate === SCORE_POLICY.checkedAt;
}

interface ScoreSuggestionsState {
  notice?: FieldSuggestion<'subscription.noticeDate'>;
  head?: FieldSuggestion<'subscription.isHouseholder'>;
}

export function ScoreForm({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const [report, setReport] = useState<ScoreReport | null>(null);
  const [home, setHome] = useState('');
  const [married, setMarried] = useState(false);
  const [combine, setCombine] = useState(false);
  const [head, setHead] = useState(false);
  const [selectValues, setSelectValues] = useState<Record<string, string>>({});
  const [formResetKey, setFormResetKey] = useState(0);
  const [autoFilledNoticeSource, setAutoFilledNoticeSource] =
    useState<CalculatorToolId | null>(null);
  const [autoFilledHeadSource, setAutoFilledHeadSource] =
    useState<CalculatorToolId | null>(null);
  const [suggestions, setSuggestions] = useState<ScoreSuggestionsState>({});
  const [sessionGeneration, setSessionGeneration] = useState(0);

  const formRef = useRef<HTMLFormElement>(null);
  const didHydrateRef = useRef(false);
  const generationRef = useRef(0);

  const clearAllLocalState = useCallback(() => {
    setHome('');
    setMarried(false);
    setCombine(false);
    setHead(false);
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

      const restoredHome = nextSelectValues.home ?? '';
      setHome(restoredHome);
      setMarried(nextSelectValues.marital === 'married');
      setCombine(
        nextSelectValues.marital === 'married' &&
          nextSelectValues.combine === 'yes' &&
          restoredHome !== 'owned'
      );
      setHead(restoredHome !== 'owned' && nextSelectValues.head === 'yes');

      if (form) {
        for (const name of DATE_FIELD_NAMES) {
          const val = draftValues[name];
          if (typeof val === 'string' && val !== '') {
            const el = form.elements.namedItem(name);
            if (el instanceof HTMLInputElement) {
              el.value = val;
            }
          }
        }
      }

      let nextSession: CalculatorSessionState = initialSession;
      let sessionChanged = false;
      const nextSuggestions: ScoreSuggestionsState = {};
      let currentNotice =
        typeof draftValues.notice === 'string' && draftValues.notice !== ''
          ? draftValues.notice
          : SCORE_POLICY.checkedAt;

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
        if (form) {
          const el = form.elements.namedItem('notice');
          if (el instanceof HTMLInputElement) el.value = currentNotice;
        }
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

      // 세대의 주택 보유가 'owned'이면 세대주 항목이 숨겨지므로 강제로 켜거나 덮지 않는다.
      if (restoredHome !== 'owned') {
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
          setHead(headRes.sharedEntry.value);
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
      for (const name of DATE_FIELD_NAMES) {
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
    const read = (name: string) => String(data.get(name) ?? '');
    setReport(
      calculateScore({
        notice: read('notice'),
        birth: read('birth'),
        joined: read('joined'),
        married: read('married') || null,
        sold: read('sold') || null,
        spouse: combine
          ? { birth: read('partnerBirth'), joined: read('partnerJoined') }
          : null,
        parents: Number(read('parents')),
        young: Number(read('young')),
        older: Number(read('older')),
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
    (key: keyof ScoreSuggestionsState, suggestion: FieldSuggestion) => {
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
      } else if (
        key === 'head' &&
        typeof suggestion.value === 'boolean' &&
        home !== 'owned'
      ) {
        const mapped = suggestion.value ? 'yes' : 'no';
        setSelectValues(prev => ({ ...prev, head: mapped }));
        setHead(suggestion.value);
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
    [home, sessionGeneration]
  );

  const dismissSuggestionItem = useCallback(
    (
      key: keyof ScoreSuggestionsState,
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
        id: 'score-notice',
        sourceTool: s.sourceTool,
        summaryText: `입주자모집공고일 ${s.value}이 있어요.`,
        actionLabel: '공고일 적용',
        onApply: () => applySuggestionItem('notice', s),
        onDismiss: () => dismissSuggestionItem('notice', s, 'notice'),
      });
    }

    if (
      suggestions.head &&
      typeof suggestions.head.value === 'boolean' &&
      home !== 'owned'
    ) {
      const s = suggestions.head;
      items.push({
        id: 'score-head',
        sourceTool: s.sourceTool,
        summaryText: `본인 세대주 여부(${s.value ? '예' : '아니요'})가 있어요.`,
        actionLabel: '적용',
        onApply: () => applySuggestionItem('head', s),
        onDismiss: () => dismissSuggestionItem('head', s, 'head'),
      });
    }

    return items;
  }, [applySuggestionItem, dismissSuggestionItem, home, suggestions]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <CalculatorResetMenu
          onResetCurrent={handleResetCurrent}
          onResetAll={handleResetAll}
          scopeLabel="청약 가점 계산기"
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
              className="flex min-w-0 flex-col gap-7"
              aria-label="청약가점 입력"
            >
              <FieldSection
                title="무주택기간"
                hint="성인 무주택 세대 기준이에요. 이혼·재혼 등 혼인 이력이 복잡한 경우에는 청약홈에서 산정 기준을 확인하세요."
              >
                <DateField
                  name="notice"
                  label="입주자모집공고일"
                  defaultValue={SCORE_POLICY.checkedAt}
                />
                {autoFilledNoticeSource ? (
                  <div className="sm:col-span-2">
                    <AutoFillProvenanceHint
                      sourceTool={autoFilledNoticeSource}
                      fieldLabel="입주자모집공고일"
                    />
                  </div>
                ) : null}
                <DateField name="birth" label="본인 생년월일" />
                <Choice
                  required
                  name="home"
                  label="세대의 주택 보유"
                  value={selectValues.home ?? ''}
                  options={[
                    ['none', '계속 무주택'],
                    ['sold', '처분 후 무주택'],
                    ['owned', '현재 보유 또는 불확실'],
                  ]}
                  onSelect={value => {
                    setHome(value);
                    handleSelectChange('home', value);
                    if (value === 'owned') {
                      setCombine(false);
                      setHead(false);
                    }
                  }}
                />
                <Choice
                  required
                  name="marital"
                  label="혼인 상태"
                  value={selectValues.marital ?? ''}
                  options={[
                    ['single', '미혼'],
                    ['married', '기혼'],
                  ]}
                  onSelect={value => {
                    setMarried(value === 'married');
                    setCombine(false);
                    handleSelectChange('marital', value);
                    handleSelectChange('combine', '');
                  }}
                />
                {home === 'sold' && (
                  <DateField
                    name="sold"
                    label="최종 주택 처분일"
                    hint="본인과 배우자가 마지막으로 무주택이 된 날이에요."
                  />
                )}
                {married && <DateField name="married" label="혼인신고일" />}
              </FieldSection>
              {home === 'owned' ? (
                <p role="status">
                  무주택 세대만 계산해요. 보유 주택이 무주택으로 인정되는지
                  청약홈에서 확인하세요.
                </p>
              ) : (
                <>
                  <FieldSection
                    title="청약통장"
                    hint="민영주택 가입 기간을 인정받는 최초 가입일을 입력하세요. 청약저축에서 종합저축으로 바꿨다면 전환일을 쓰세요."
                  >
                    <DateField name="joined" label="본인 통장 가입일" />
                    {married && (
                      <Choice
                        required
                        name="combine"
                        label="배우자 통장 합산"
                        value={selectValues.combine ?? ''}
                        options={yesNo}
                        onSelect={v => {
                          setCombine(v === 'yes');
                          handleSelectChange('combine', v);
                        }}
                      />
                    )}
                    {combine && (
                      <>
                        <DateField
                          name="partnerBirth"
                          label="배우자 생년월일"
                        />
                        <DateField
                          name="partnerJoined"
                          label="배우자 통장 가입일"
                        />
                      </>
                    )}
                  </FieldSection>
                  <FieldSection
                    title="부양가족"
                    hint="본인 또는 배우자와 같은 등본에 올라 실제 함께 사는 가족만 세세요. 해당자가 없으면 0명을 선택하세요. 기혼이면 배우자 1명을 자동으로 더해요."
                  >
                    {autoFilledHeadSource ? (
                      <div className="sm:col-span-2">
                        <AutoFillProvenanceHint
                          sourceTool={autoFilledHeadSource}
                          fieldLabel="본인 세대주 여부"
                        />
                      </div>
                    ) : null}
                    <Choice
                      required
                      name="head"
                      label="본인의 세대주 여부"
                      value={selectValues.head ?? ''}
                      options={yesNo}
                      onSelect={v => {
                        setHead(v === 'yes');
                        handleSelectChange('head', v);
                      }}
                    />
                    {head && (
                      <Choice
                        required
                        name="parents"
                        label="3년 이상 같은 등본인 직계존속"
                        value={selectValues.parents ?? ''}
                        onSelect={v => handleSelectChange('parents', v)}
                        options={counts}
                        hint="부부 양쪽 부모·조부모 중 계속 동거한 분만 세세요. 두 분 중 한 분이라도 유주택이면 두 분 모두 제외해요."
                      />
                    )}
                    <Choice
                      required
                      name="young"
                      label="만 30세 미만 미혼 자녀"
                      value={selectValues.young ?? ''}
                      onSelect={v => handleSelectChange('young', v)}
                      options={counts}
                    />
                    <Choice
                      required
                      name="older"
                      label="만 30세 이상 미혼 자녀"
                      value={selectValues.older ?? ''}
                      onSelect={v => handleSelectChange('older', v)}
                      options={counts}
                      hint="최근 1년 이상 계속 같은 등본에 올라 함께 산 자녀만 세세요."
                    />
                  </FieldSection>
                  <Button type="submit" size="lg">
                    가점 계산하기
                  </Button>
                </>
              )}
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
          aria-label="청약가점 결과"
          className="scroll-mt-28 space-y-4 outline-none"
        >
          <ScoreResults report={report} />
          {children}
        </section>
      )}
    </div>
  );
}
