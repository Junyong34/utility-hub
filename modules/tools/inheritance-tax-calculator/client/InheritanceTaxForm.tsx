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
  calculateInheritanceTax,
  MAX_AMOUNT,
  type InheritanceReport,
} from '../domain/calculation';
import { InheritanceTaxResults } from '../ui/InheritanceTaxResults';

const TOOL_ID: CalculatorToolId = 'inheritance-tax-calculator';

const WON_FIELDS = new Set<string>([
  'spouseAmount',
  'estate',
  'debt',
  'funeral',
  'burial',
  'netFinancial',
  'giftAmount',
  'giftDeducted',
  'giftTax',
  'homeAmount',
]);

function Amount({
  name,
  label,
  hint,
}: {
  name: string;
  label: string;
  hint?: string;
}) {
  return (
    <WonField
      name={name}
      label={label + ' (원)'}
      hint={hint}
      max={MAX_AMOUNT}
    />
  );
}

export function InheritanceTaxForm({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const [report, setReport] = useState<InheritanceReport | null>(null);
  const [scope, setScope] = useState('');
  const [spouse, setSpouse] = useState('');
  const [gift, setGift] = useState('');
  const [home, setHome] = useState('');
  const [formResetKey, setFormResetKey] = useState(0);

  const formRef = useRef<HTMLFormElement>(null);
  const didHydrateRef = useRef(false);
  const generationRef = useRef(0);

  const clearAllLocalState = useCallback(() => {
    setScope('');
    setSpouse('');
    setGift('');
    setHome('');
    setReport(null);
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
      if (typeof draftValues.scope === 'string') setScope(draftValues.scope);
      if (typeof draftValues.spouse === 'string') setSpouse(draftValues.spouse);
      if (typeof draftValues.gift === 'string') setGift(draftValues.gift);
      if (typeof draftValues.home === 'string') setHome(draftValues.home);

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
              formatAndValidateWonInput(el, { min: 0, max: MAX_AMOUNT });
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

  const commitChoice = (name: string, value: string) => {
    updateCalculatorSession(
      current =>
        commitToolField(current, {
          toolId: TOOL_ID,
          fieldName: name,
          value,
        }),
      generationRef.current
    );
  };

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const read = (name: string) => String(data.get(name) ?? '');
    const won = (name: string) =>
      data.has(name) ? (parseWonAmount(read(name)) ?? NaN) : 0;
    setReport(
      calculateInheritanceTax({
        date: read('date'),
        scope: read('scope'),
        children: Number(read('children')),
        spouse: read('spouse'),
        spouseAmount: won('spouseAmount'),
        estate: won('estate'),
        debt: won('debt'),
        funeral: won('funeral'),
        burial: won('burial'),
        netFinancial: won('netFinancial'),
        home: read('home'),
        homeAmount: won('homeAmount'),
        gift: read('gift'),
        giftAmount: won('giftAmount'),
        giftDeducted: won('giftDeducted'),
        giftTax: won('giftTax'),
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

  const blocked =
    scope === 'other'
      ? '가업상속·해외 재산 등은 별도 평가와 공제가 필요해요. 세무 전문가에게 확인하세요.'
      : spouse === 'sole'
        ? '배우자 단독 상속은 일괄공제 적용 여부를 별도로 확인해야 해요.'
        : gift === 'other' || (gift === 'single' && spouse === 'joint')
          ? '공동상속의 과세 증여나 복잡한 증여 이력은 상속인별 공제 한도를 별도로 확인해야 해요.'
          : home === 'unknown'
            ? '동거주택 공제 요건을 먼저 확인하세요. 함께 살았다는 사실만으로는 공제할 수 없어요.'
            : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <CalculatorResetMenu
          onResetCurrent={handleResetCurrent}
          onResetAll={handleResetAll}
          scopeLabel="상속세 계산기"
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
              setReport(null);
              persistInputsToDraft();
            }}
          >
            <fieldset
              disabled={!hydrated}
              className="flex min-w-0 flex-col gap-7"
              aria-label="상속세 입력"
            >
              <FieldSection
                title="상속인"
                hint="국내 거주자끼리 성년 자녀만 또는 성년 자녀와 법률상 배우자가 상속받는 경우예요. 가업·영농, 비상장주식, 해외 재산, 유증·상속 포기·대습상속, 상속인 외 5년 내 증여, 미성년·65세 이상·장애인 추가 인적공제나 특례가 있다면 기타를 선택하세요."
              >
                <Choice
                  required
                  name="scope"
                  label="상속 범위"
                  value={scope}
                  options={[
                    ['ordinary', '국내 일반 상속'],
                    ['other', '기타 또는 확인 전'],
                  ]}
                  onSelect={value => {
                    setScope(value);
                    commitChoice('scope', value);
                  }}
                />
                <DateField name="date" label="상속개시일 (사망일)" />
                <CalculatorField name="children" label="자녀 수 (명)">
                  <Input
                    type="number"
                    inputMode="numeric"
                    name="children"
                    id="children"
                    min={1}
                    max={99}
                    required
                  />
                </CalculatorField>
                <Choice
                  required
                  name="spouse"
                  label="배우자 유무와 상속 방식"
                  value={spouse}
                  options={[
                    ['none', '배우자 없음'],
                    ['joint', '배우자 있음 · 자녀도 상속'],
                    ['sole', '배우자만 상속'],
                  ]}
                  onSelect={value => {
                    setSpouse(value);
                    commitChoice('spouse', value);
                  }}
                />
                {spouse === 'joint' && (
                  <Amount
                    name="spouseAmount"
                    label="배우자 실제 상속액"
                    hint="배우자가 맡은 공과금과 빚을 뺀 금액이에요. 사전증여는 제외하세요. 기한 안에 분할·등기·신고한다고 가정해요."
                  />
                )}
              </FieldSection>
              <FieldSection
                title="상속재산과 비용"
                hint="금액은 원 단위로 적고, 해당 금액이 없으면 0을 입력하세요."
              >
                <Amount
                  name="estate"
                  label="상속재산 총액"
                  hint="금융재산과 주택을 포함한 과세 대상 재산의 시가예요. 사전증여는 따로 적으세요."
                />
                <Amount
                  name="debt"
                  label="채무와 공과금"
                  hint="금융채무를 포함해 증빙할 수 있는 금액을 적으세요."
                />
                <Amount
                  name="funeral"
                  label="장례비"
                  hint="사망일부터 장례일까지 직접 쓴 비용이에요. 봉안·자연장 비용은 빼세요."
                />
                <Amount name="burial" label="봉안시설·자연장지 사용료" />
                <Amount
                  name="netFinancial"
                  label="순금융재산"
                  hint="공제 대상 금융재산에서 금융채무를 뺀 금액이에요. 음수면 0을 적으세요."
                />
              </FieldSection>
              <FieldSection title="사전증여와 동거주택">
                <Choice
                  required
                  name="gift"
                  label="10년 이내 상속인 사전증여 여부"
                  value={gift}
                  hint="고인이 상속인에게 준 일반 증여 중 신고서로 공제액을 확인한 경우만 계산해요. 과세된 증여는 자녀 한 명이 단독 상속하고 일반 현금 증여 1건만 있을 때 선택하세요."
                  options={[
                    ['none', '없음'],
                    ['exempt', '증여재산 전액 공제'],
                    ['single', '단독 자녀 · 과세 1건'],
                    ['other', '그 외 또는 확인 전'],
                  ]}
                  onSelect={value => {
                    setGift(value);
                    commitChoice('gift', value);
                  }}
                />
                {(gift === 'single' || gift === 'exempt') && (
                  <Amount name="giftAmount" label="증여 당시 재산가액 합계" />
                )}
                {gift === 'single' && (
                  <>
                    <Amount
                      name="giftDeducted"
                      label="당시 증여재산공제 합계"
                      hint="혼인·출산 공제를 포함하세요."
                    />
                    <Amount
                      name="giftTax"
                      label="당시 증여세 산출세액"
                      hint="신고세액공제를 빼기 전 금액이에요."
                    />
                  </>
                )}
                <Choice
                  required
                  name="home"
                  label="동거주택 공제"
                  value={home}
                  hint="미성년 기간을 제외하고 10년 이상 동거하고 10년 이상 1세대 1주택 요건을 충족해야 해요. 무주택이거나 고인과 그 집을 공동 소유한 자녀가 상속받아야 해요."
                  options={[
                    ['none', '해당 없음'],
                    ['eligible', '요건 확인 완료'],
                    ['unknown', '확인 전'],
                  ]}
                  onSelect={value => {
                    setHome(value);
                    commitChoice('home', value);
                  }}
                />
                {home === 'eligible' && (
                  <Amount
                    name="homeAmount"
                    label="자녀가 상속한 주택 순가액"
                    hint="공제 대상 주택과 부수토지에서 고인의 담보 채무를 뺀 금액이에요."
                  />
                )}
              </FieldSection>
              {blocked ? (
                <p role="status" className="rounded-lg bg-muted p-4">
                  {blocked}
                </p>
              ) : (
                <Button type="submit" size="lg">
                  상속세 계산하기
                </Button>
              )}
            </fieldset>
          </form>
        </CardContent>
      </Card>
      {report && (
        <section
          tabIndex={-1}
          aria-label="상속세 결과"
          ref={node => {
            node?.focus();
          }}
          className="scroll-mt-28 space-y-4 outline-none"
        >
          <InheritanceTaxResults report={report} />
          {children}
        </section>
      )}
    </div>
  );
}
