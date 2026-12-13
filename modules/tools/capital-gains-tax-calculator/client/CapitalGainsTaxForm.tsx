'use client';

import { useState, type ReactNode, type FormEvent } from 'react';
import { useHydrated } from '@/shared/client/use-hydrated';
import { parseWonAmount } from '@/shared/domain/money-formatting';
import { Button } from '@/shared/ui/button';
import { Card, CardContent } from '@/shared/ui/card';
import { Input } from '@/shared/ui/input';
import {
  CalculatorField,
  Choice,
  DateField,
  FieldSection,
  WonField,
} from '@/shared/ui/calculator-fields';
import {
  saleTypes,
  calculateCapitalGainsTax,
  type CapitalGainsTaxInput,
  type CapitalGainsTaxResult,
} from '../public.ts';
import { CapitalGainsTaxResultView } from '../ui.ts';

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
  const [result, setResult] = useState<CapitalGainsTaxResult | null>(null);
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
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <Card>
        <CardContent>
          <form
            method="dialog"
            autoComplete="off"
            onSubmit={submit}
            onChange={() => setResult(null)}
          >
            <fieldset
              disabled={!hydrated}
              className="flex min-w-0 flex-col gap-6"
              aria-label="양도세 계산 입력"
            >
              <p className="text-sm text-muted-foreground">
                국내 거주자가 2026년에 등기된 국내 주택 한 채만 팔고, 연간
                기본공제를 아직 쓰지 않은 경우입니다.
              </p>
              <Choice
                required
                name="sale-type"
                label="거래 유형"
                options={saleTypes}
                onSelect={value => {
                  setType(value);
                  setHomes('');
                  setTransition(false);
                  setRegion('');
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
                      options={[
                        ['1', '1주택'],
                        ['2', '2주택'],
                        ['3', '3주택 이상'],
                      ]}
                      hint="파는 주택을 포함한 양도 당시 세대 기준입니다."
                      onSelect={value => {
                        setHomes(value);
                        if (Number(value) < 2) setTransition(false);
                      }}
                    />
                    <Choice
                      required
                      name="purchase-region"
                      label="취득 당시 조정대상지역"
                      options={regions}
                    />
                    <Choice
                      required
                      name="sale-region"
                      label="양도 당시 조정대상지역"
                      options={regions}
                      onSelect={value => {
                        setRegion(value);
                        if (value !== 'yes') setTransition(false);
                      }}
                    />
                    {Number(homes) > 1 && region === 'yes' ? (
                      <Choice
                        required
                        name="exception"
                        label="다주택 중과 예외"
                        onSelect={value =>
                          setTransition(value === 'transition')
                        }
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
