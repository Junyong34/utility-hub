'use client';

import { useState, type FormEvent } from 'react';
import { useHydrated } from '@/shared/client/use-hydrated';
import { Button } from '@/shared/ui/button';
import { Card, CardContent } from '@/shared/ui/card';
import { Choice, DateField, FieldSection } from '@/shared/ui/calculator-fields';
import { calculateScore, type ScoreReport } from '../domain/calculation';
import { SCORE_POLICY } from '../domain/policies';
import { ScoreResults } from '../ui/ScoreResults';

const counts = Array.from(
  { length: 7 },
  (_, i) => [String(i), i === 6 ? '6명 이상' : i + '명'] as const
);
const yesNo = [
  ['yes', '예'],
  ['no', '아니요'],
] as const;

export function ScoreForm({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated();
  const [report, setReport] = useState<ScoreReport | null>(null);
  const [home, setHome] = useState('');
  const [married, setMarried] = useState(false);
  const [combine, setCombine] = useState(false);
  const [head, setHead] = useState(false);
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
  return (
    <>
      <Card>
        <CardContent>
          <form
            method="dialog"
            onSubmit={submit}
            onChange={() => setReport(null)}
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
                <DateField name="birth" label="본인 생년월일" />
                <Choice
                  required
                  name="home"
                  label="세대의 주택 보유"
                  options={[
                    ['none', '계속 무주택'],
                    ['sold', '처분 후 무주택'],
                    ['owned', '현재 보유 또는 불확실'],
                  ]}
                  onSelect={value => {
                    setHome(value);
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
                  options={[
                    ['single', '미혼'],
                    ['married', '기혼'],
                  ]}
                  onSelect={value => {
                    setMarried(value === 'married');
                    setCombine(false);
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
                        options={yesNo}
                        onSelect={v => setCombine(v === 'yes')}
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
                    <Choice
                      required
                      name="head"
                      label="본인의 세대주 여부"
                      options={yesNo}
                      onSelect={v => setHead(v === 'yes')}
                    />
                    {head && (
                      <Choice
                        required
                        name="parents"
                        label="3년 이상 같은 등본인 직계존속"
                        options={counts}
                        hint="부부 양쪽 부모·조부모 중 계속 동거한 분만 세세요. 두 분 중 한 분이라도 유주택이면 두 분 모두 제외해요."
                      />
                    )}
                    <Choice
                      required
                      name="young"
                      label="만 30세 미만 미혼 자녀"
                      options={counts}
                    />
                    <Choice
                      required
                      name="older"
                      label="만 30세 이상 미혼 자녀"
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
          className="scroll-mt-28 space-y-4 outline-none"
          aria-label="청약가점 결과"
        >
          <ScoreResults report={report} />
          {children}
        </section>
      )}
    </>
  );
}
