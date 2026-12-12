'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent, type Ref } from 'react';
import { consumeHandoff } from '@/shared/client/session-handoff';
import { useHydrated } from '@/shared/client/use-hydrated';
import { parseWonAmount } from '@/shared/domain/money-formatting';
import { Button } from '@/shared/ui/button';
import { Card, CardContent } from '@/shared/ui/card';
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';
import { formatAndValidateWonInput, WonInput } from '@/shared/ui/won-input';
import { calculateRentalYield, type RentalYieldResult } from '../public.ts';
import { RentalYieldResultView } from '../ui.ts';

const MAX_AMOUNT = 999_999_999_999;

interface NumericFieldProps {
  name: string;
  label: string;
  required?: boolean;
  minimum?: number;
  percent?: boolean;
  description?: string;
  inputRef?: Ref<HTMLInputElement>;
}

function NumericField({
  name,
  label,
  required,
  minimum = 0,
  percent,
  description,
  inputRef,
}: NumericFieldProps) {
  const inputProps = {
    id: name,
    name,
    ref: inputRef,
    required,
    min: minimum,
    'aria-describedby': description ? `${name}-description` : undefined,
  };
  return (
    <Field className="min-w-0">
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      {percent ? (
        <Input
          {...inputProps}
          type="number"
          max={100}
          step="any"
          inputMode="decimal"
        />
      ) : (
        <WonInput {...inputProps} max={MAX_AMOUNT} />
      )}
      {description ? (
        <FieldDescription id={`${name}-description`}>
          {description}
        </FieldDescription>
      ) : null}
    </Field>
  );
}

export function RentalYieldForm({
  purchaseCostsHref,
}: {
  purchaseCostsHref: string | null;
}) {
  const hydrated = useHydrated();
  const purchasePrice = useRef<HTMLInputElement>(null);
  const acquisitionCosts = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<RentalYieldResult | null>(null);

  useEffect(() => {
    const fromPurchase = consumeHandoff('zento:rental-yield-handoff:v1');
    if (!fromPurchase || !purchasePrice.current || !acquisitionCosts.current)
      return;
    purchasePrice.current.value = String(fromPurchase.purchasePrice);
    acquisitionCosts.current.value = String(fromPurchase.acquisitionCosts);
    formatAndValidateWonInput(purchasePrice.current, {
      min: 1,
      max: MAX_AMOUNT,
    });
    formatAndValidateWonInput(acquisitionCosts.current, { max: MAX_AMOUNT });
  }, []);

  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const loanAmount = parseWonAmount(data.get('loan-amount')) ?? 0;
    if (loanAmount > 0 && data.get('loan-rate') === '') {
      setResult({
        kind: 'invalid',
        message: '대출금이 있으면 연 대출 금리를 입력해 주세요.',
      });
      return;
    }
    setResult(
      calculateRentalYield({
        purchasePrice: parseWonAmount(data.get('purchase-price')) ?? 0,
        acquisitionCosts: parseWonAmount(data.get('acquisition-costs')) ?? 0,
        deposit: parseWonAmount(data.get('deposit')) ?? 0,
        monthlyRent: parseWonAmount(data.get('monthly-rent')) ?? 0,
        monthlyOperatingCost:
          parseWonAmount(data.get('monthly-operating-cost')) ?? 0,
        vacancyPercent: Number(data.get('vacancy')),
        loanAmount,
        loanRatePercent: Number(data.get('loan-rate')),
      })
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardContent>
          <form
            method="dialog"
            onSubmit={calculate}
            onChange={() => setResult(null)}
          >
            <fieldset
              aria-label="임대수익률 계산 입력"
              disabled={!hydrated}
              className="flex min-w-0 flex-col gap-6"
            >
              <FieldSet className="min-w-0">
                <FieldLegend className="text-base font-semibold">
                  매입 비용
                </FieldLegend>
                <FieldGroup className="grid gap-4 sm:grid-cols-2">
                  <NumericField
                    name="purchase-price"
                    label="매매가 (원)"
                    required
                    minimum={1}
                    inputRef={purchasePrice}
                  />
                  <NumericField
                    name="acquisition-costs"
                    label="취득 비용 (원)"
                    inputRef={acquisitionCosts}
                  />
                </FieldGroup>
                {purchaseCostsHref ? (
                  <p className="text-sm text-muted-foreground">
                    <Link
                      href={purchaseCostsHref}
                      className="font-medium text-primary-deep underline underline-offset-4 dark:text-primary"
                    >
                      주택 구입 비용 계산기
                    </Link>{' '}
                    결과에서 ‘임대수익률에 취득 비용 가져가기’를 선택하면
                    매매가와 취득 비용을 채울 수 있어요.
                  </p>
                ) : null}
              </FieldSet>
              <FieldSet className="min-w-0">
                <FieldLegend className="text-base font-semibold">
                  임대 조건
                </FieldLegend>
                <FieldGroup className="grid gap-4 sm:grid-cols-2">
                  <NumericField name="deposit" label="세입자 보증금 (원)" />
                  <NumericField
                    name="monthly-rent"
                    label="월세 (원)"
                    required
                  />
                  <NumericField
                    name="monthly-operating-cost"
                    label="월 운영비 (원)"
                    description="공실이어도 지출되는 비용을 입력하세요."
                  />
                  <NumericField name="vacancy" label="공실률 (%)" percent />
                </FieldGroup>
              </FieldSet>
              <FieldSet className="min-w-0">
                <FieldLegend className="text-base font-semibold">
                  대출
                </FieldLegend>
                <FieldGroup className="grid gap-4 sm:grid-cols-2">
                  <NumericField name="loan-amount" label="대출금 (원)" />
                  <NumericField
                    name="loan-rate"
                    label="연 대출 금리 (%)"
                    percent
                  />
                </FieldGroup>
                <p className="text-sm text-muted-foreground">
                  해당 없는 금액이나 비율은 비워 두면 0으로 계산해요.
                </p>
              </FieldSet>
              <Button
                type="submit"
                className="min-h-11 self-stretch sm:self-start"
              >
                임대수익률 계산
              </Button>
            </fieldset>
          </form>
        </CardContent>
      </Card>
      <RentalYieldResultView
        result={result}
        purchaseCostsHref={purchaseCostsHref}
      />
    </div>
  );
}
