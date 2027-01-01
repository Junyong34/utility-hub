'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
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
  type CalculatorSessionState,
  type CalculatorToolId,
} from '@/modules/calculator-session/public';
import { useHydrated } from '@/shared/client/use-hydrated';
import { parseWonAmount } from '@/shared/domain/money-formatting';
import { Button } from '@/shared/ui/button';
import { Choice, DateField, WonField } from '@/shared/ui/calculator-fields';
import { Card, CardContent } from '@/shared/ui/card';
import { FieldLegend, FieldSet } from '@/shared/ui/field';
import { formatAndValidateWonInput } from '@/shared/ui/won-input';
import {
  calculateGiftTax,
  isAncestor,
  type GiftRelationship,
  type GiftTaxResult,
  type PriorGift,
} from '../public.ts';
import { GiftTaxResultView } from '../ui.ts';

const TOOL_ID: CalculatorToolId = 'gift-tax-calculator';
const grid = 'grid min-w-0 gap-4 calculator-fields';
const relationships = [
  ['parent', '부모'],
  ['grandparent', '조부모 등 (세대생략)'],
  ['exemptGrandparent', '조부모 등 (사망 예외)'],
  ['spouse', '배우자'],
  ['descendant', '자녀·손자녀 등 직계비속'],
  ['relative', '기타 친족'],
  ['other', '그 외'],
] as const satisfies readonly (readonly [GiftRelationship, string])[];

function HistoryRow({
  index,
  ancestor,
  sourceValue,
  onSourceChange,
}: {
  index: number;
  ancestor: boolean;
  sourceValue?: string;
  onSourceChange: (value: string) => void;
}) {
  const prefix = 'prior-' + index + '-';
  return (
    <FieldSet className="min-w-0 rounded-lg border border-hairline-soft p-4">
      <FieldLegend>이전 증여 {index + 1}</FieldLegend>
      <div className={grid}>
        <DateField name={prefix + 'date'} label="이전 증여일" />
        <Choice
          required
          name={prefix + 'source'}
          label="누가 줬나요?"
          value={sourceValue}
          onSelect={onSourceChange}
          options={[
            ['same', '이번과 같은 사람'],
            ...(ancestor ? [['spouse', '이번 증여자의 배우자'] as const] : []),
            ['other', '공제만 공유하는 사람'],
          ]}
          hint={
            ancestor
              ? '이번 증여자가 부모라면 조부모는 공제만 공유해요.'
              : undefined
          }
        />
        <WonField
          name={prefix + 'amount'}
          min={1}
          label="이전 증여액 (원)"
          hint="이 건의 채무를 뺀 후, 공제 전 금액입니다."
        />
        <WonField
          name={prefix + 'basic'}
          label="사용한 기본공제 (원)"
          required={false}
        />
        {ancestor ? (
          <WonField
            name={prefix + 'special'}
            label="사용한 혼인·출산 공제 (원)"
            required={false}
          />
        ) : null}
      </div>
    </FieldSet>
  );
}

export function GiftTaxForm({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const [relationship, setRelationship] = useState<GiftRelationship | null>(
    null
  );
  const [count, setCount] = useState(0);
  const [selectValues, setSelectValues] = useState<Record<string, string>>({});
  const [result, setResult] = useState<GiftTaxResult | null>(null);
  const [formResetKey, setFormResetKey] = useState(0);

  const formRef = useRef<HTMLFormElement>(null);
  const didHydrateRef = useRef(false);
  const generationRef = useRef(0);

  const ancestor = relationship !== null && isAncestor(relationship);

  const clearAllLocalState = useCallback(() => {
    setRelationship(null);
    setCount(0);
    setSelectValues({});
    setResult(null);
    setFormResetKey(prev => prev + 1);
  }, []);

  useEffect(() => {
    const syncOnGenerationChange = (nextSession: CalculatorSessionState) => {
      if (nextSession.generation !== generationRef.current) {
        generationRef.current = nextSession.generation;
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

      const draftValues =
        initialSession.drafts[getDraftKey(TOOL_ID, 'default')]?.values ?? {};
      const nextSelects: Record<string, string> = {};
      for (const [key, val] of Object.entries(draftValues)) {
        if (key.startsWith('sel:') && typeof val === 'string') {
          nextSelects[key.slice(4)] = val;
        }
      }
      if (typeof draftValues.relationship === 'string') {
        const matched =
          relationships.find(([id]) => id === draftValues.relationship)?.[0] ??
          null;
        setRelationship(matched);
      }
      if (
        typeof draftValues.historyCount === 'number' &&
        Number.isFinite(draftValues.historyCount) &&
        draftValues.historyCount > 0
      ) {
        setCount(Math.round(draftValues.historyCount));
      }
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
            if (el.inputMode === 'numeric') {
              formatAndValidateWonInput(el, { min: 0, max: 999_999_999_999 });
            }
          }
        }
      });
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
        if (el.value === '') {
          next = clearToolField(next, {
            toolId: TOOL_ID,
            fieldName: fieldKey,
            emptyValue: '',
          });
        } else {
          next = commitToolField(next, {
            toolId: TOOL_ID,
            fieldName: fieldKey,
            value: el.value,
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
    if (!relationship) return;
    const data = new FormData(event.currentTarget);
    const amount = (name: string) => {
      const raw = data.get(name);
      return raw === null || raw === '' ? 0 : (parseWonAmount(raw) ?? NaN);
    };
    const history = Array.from({ length: count }, (_, index): PriorGift => {
      const prefix = 'prior-' + index + '-';
      return {
        date: String(data.get(prefix + 'date')),
        source: data.get(prefix + 'source') as PriorGift['source'],
        amount: amount(prefix + 'amount'),
        basic: amount(prefix + 'basic'),
        special: amount(prefix + 'special'),
      };
    });
    setResult(
      calculateGiftTax({
        date: String(data.get('gift-date')),
        relationship,
        minor: data.get('age') === 'minor',
        amount: amount('gift-amount'),
        debt: amount('gift-debt'),
        special: data.get('special') === 'yes',
        history,
        previousTax: amount('previous-tax'),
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
    clearAllLocalState();
  };

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <CalculatorResetMenu
          onResetCurrent={handleResetCurrent}
          onResetAll={handleResetAll}
          scopeLabel="증여세 계산기"
        />
      </div>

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
              aria-label="증여세 계산 입력"
              className="flex min-w-0 flex-col gap-6"
            >
              <p className="text-sm text-muted-foreground">
                국내 거주자가 2026~2027년에 받은 일반 증여를 계산합니다.
                특례세율이나 비과세가 적용되는 재산은 지원하지 않아요.
              </p>
              <div className={grid}>
                <DateField name="gift-date" label="이번 증여일" />
                <Choice
                  required
                  name="relationship"
                  label="증여한 사람"
                  value={relationship ?? ''}
                  options={relationships}
                  onSelect={value => {
                    const matched =
                      relationships.find(([id]) => id === value)?.[0] ?? null;
                    setRelationship(matched);
                    setCount(0);
                    commitMetaField('relationship', value);
                    commitMetaField('historyCount', 0);
                  }}
                  hint="기타 친족은 4촌 이내 혈족·3촌 이내 인척입니다."
                />
                <Choice
                  required
                  name="age"
                  label="받는 사람의 연령"
                  value={selectValues.age ?? ''}
                  onSelect={value => {
                    setSelectValues(prev => ({ ...prev, age: value }));
                    commitMetaField('sel:age', value);
                  }}
                  options={[
                    ['adult', '성년'],
                    ['minor', '미성년'],
                  ]}
                />
                <WonField
                  name="gift-amount"
                  min={1}
                  label="이번 증여액 (원)"
                  hint="채무를 빼기 전 재산가액입니다."
                />
                <WonField
                  name="gift-debt"
                  label="넘겨받은 채무 (원, 선택)"
                  required={false}
                  hint="증여재산에 담보된 채무나 임대보증금 중 실제 인수를 입증할 수 있는 금액만 입력하세요."
                />
                {ancestor ? (
                  <Choice
                    required
                    name="special"
                    label="혼인·출산 추가 공제 적용"
                    value={selectValues.special ?? ''}
                    onSelect={value => {
                      setSelectValues(prev => ({ ...prev, special: value }));
                      commitMetaField('sel:special', value);
                    }}
                    hint="혼인신고일 전후 2년 이내 또는 자녀 출생일·입양신고일부터 2년 이내에 받은 경우 합산 1억 원 한도입니다."
                    options={[
                      ['no', '적용 안 함'],
                      ['yes', '요건 충족, 적용'],
                    ]}
                  />
                ) : null}
              </div>
              {relationship === 'grandparent' ||
              relationship === 'exemptGrandparent' ? (
                <p className="text-sm">
                  증여자의 가장 가까운 직계비속이 사망하고 그 사망자의 가장
                  가까운 직계비속이 받으면 사망 예외를 선택하세요. 같은 조부모
                  부부의 이전 증여를 합산하는 경우는 지원하지 않습니다.
                </p>
              ) : null}
              <FieldSet className="min-w-0" key={relationship}>
                <FieldLegend>지난 10년간 받은 증여</FieldLegend>
                <Choice
                  required
                  options={[
                    ['no', '없음'],
                    ['yes', '있음'],
                  ]}
                  name="history"
                  label="이전 증여 내역이 있나요?"
                  value={selectValues.history ?? ''}
                  onSelect={value => {
                    const nextCount = value === 'yes' ? 1 : 0;
                    setCount(nextCount);
                    setSelectValues(prev => ({ ...prev, history: value }));
                    commitMetaField('sel:history', value);
                    commitMetaField('historyCount', nextCount);
                  }}
                  hint={
                    ancestor
                      ? '부모와 조부모 등 모든 직계존속이 공제 한도를 공유해요.'
                      : '이번과 같은 사람 또는 같은 공제 한도를 쓰는 사람에게 받은 내역입니다.'
                  }
                />
                {count > 0 ? (
                  <>
                    <p className="text-sm text-muted-foreground">
                      신고서에서 각 건에 새로 적용한 공제액만 입력하세요. 쓰지
                      않은 공제는 비워 두세요. 이전 증여와 공제 내역을 모르면
                      먼저 신고서를 확인하세요.
                    </p>
                    {Array.from({ length: count }, (_, index) => (
                      <HistoryRow
                        key={index}
                        index={index}
                        ancestor={ancestor}
                        sourceValue={
                          selectValues[`prior-${index}-source`] ?? ''
                        }
                        onSourceChange={val => {
                          const name = `prior-${index}-source`;
                          setSelectValues(prev => ({ ...prev, [name]: val }));
                          commitMetaField(`sel:${name}`, val);
                        }}
                      />
                    ))}
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          const next = count + 1;
                          setCount(next);
                          setResult(null);
                          commitMetaField('historyCount', next);
                        }}
                      >
                        이전 증여 추가
                      </Button>
                      {count > 1 ? (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            const next = count - 1;
                            setCount(next);
                            setResult(null);
                            commitMetaField('historyCount', next);
                          }}
                        >
                          마지막 건 삭제
                        </Button>
                      ) : null}
                    </div>
                    <WonField
                      name="previous-tax"
                      label="합산 대상의 이전 산출세액 (원)"
                      required={false}
                      hint="10년 내 동일인(직계존속은 그 배우자 포함)에게 받은 합계가 1,000만 원 이상일 때만 입력하세요. 신고세액공제 전 산출세액으로, 여러 신고서에 누적된 세액은 한 번만 포함하세요."
                    />
                  </>
                ) : null}
              </FieldSet>
              <Button type="submit" className="min-h-11 self-stretch">
                증여세 계산하기
              </Button>
            </fieldset>
          </form>
        </CardContent>
      </Card>
      <GiftTaxResultView result={result}>{children}</GiftTaxResultView>
    </div>
  );
}
