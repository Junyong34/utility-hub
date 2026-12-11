'use client';

import { useMemo } from 'react';
import { PlusIcon } from 'lucide-react';

import { Button } from '@/shared/ui/button';
import { Checkbox } from '@/shared/ui/checkbox';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { ToggleGroup, ToggleGroupItem } from '@/shared/ui/toggle-group';
import {
  calculateBalanceSummary,
  summarizePayments,
  type PaymentItem,
  type PaymentPayer,
} from '../../public';
import { AmountInput } from '../../ui/planner/AmountInput';
import { BankField } from './BankField';
import { BasicsCard } from './BasicsCard';
import { createItemId } from './ids';
import { ItemOrderControls } from './ItemOrderControls';
import { moveById, patchById, removeById } from './list-actions';
import { PaymentSummaryCard } from './PaymentSummaryCard';
import { usePlanner } from './PlannerProvider';

const PAYMENT_QUICK_LABELS = [
  '분양원금',
  '추가선택품목',
  '중도금대출 (원금+이자)',
  '후불제 이자·보증료',
  '주택도시기금 상환',
];

function createPayment(label: string): PaymentItem {
  return {
    id: createItemId('payment'),
    label,
    bank: '',
    accountNumber: '',
    amount: 0,
    payer: 'loan',
    confirmed: false,
    memo: '',
  };
}

/** 대출 실행일 납부 내역: 납부 건별 항목·은행·계좌번호·금액·상환 확인·메모 */
export function PaymentsPanel() {
  const { state, update } = usePlanner();
  const payments = state.payments;
  const summary = useMemo(() => summarizePayments(payments), [payments]);
  const balance = useMemo(
    () => calculateBalanceSummary(state.balance.groups),
    [state.balance.groups]
  );

  const setPayments = (next: PaymentItem[]) =>
    update(current => ({ ...current, payments: next }));

  return (
    <div className="flex flex-col gap-4">
      <PaymentSummaryCard summary={summary} balance={balance} />

      <BasicsCard
        fields={['unitLabel', 'balanceDate']}
        title="동·호와 대출 실행일"
      />

      <section
        aria-labelledby="payment-quick-add"
        className="flex flex-col gap-2.5 rounded-lg border border-hairline-soft bg-card px-4 py-3.5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="payment-quick-add"
            className="text-sm leading-[1.4] font-semibold text-foreground"
          >
            납부 건 추가
          </h2>
          <p className="text-xs leading-[1.45] text-muted-foreground">
            계좌번호는 이 기기에만 저장되고 인쇄할 때는 끝 네 자리만 보여줘요.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {PAYMENT_QUICK_LABELS.map(label => (
            <Button
              key={label}
              type="button"
              variant="cream"
              size="xs"
              onClick={() => setPayments([...payments, createPayment(label)])}
            >
              <PlusIcon aria-hidden="true" />
              {label}
            </Button>
          ))}
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => setPayments([...payments, createPayment('')])}
          >
            <PlusIcon aria-hidden="true" />
            직접 추가
          </Button>
        </div>
      </section>

      <section aria-labelledby="payment-list" className="flex flex-col gap-2.5">
        <h2
          id="payment-list"
          className="text-base leading-[1.35] font-semibold tracking-[-0.01em] tabular-nums"
        >
          납부 내역 {payments.length}건
        </h2>
        {payments.length === 0 ? (
          <p className="rounded-lg border border-dashed border-hairline-strong px-4 py-6 text-center text-sm leading-[1.5] text-pretty text-muted-foreground">
            위 버튼으로 분양원금·중도금대출 같은 납부 건을 추가해 보세요.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {payments.map((payment, index) => {
              const name = payment.label || `납부 건 ${index + 1}`;
              const patch = (value: Partial<PaymentItem>) =>
                setPayments(patchById(payments, payment.id, value));

              return (
                <li
                  key={payment.id}
                  className="rounded-lg border border-hairline-soft bg-card px-4 py-3"
                  data-testid="payment-row"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id={`payment-confirmed-${payment.id}`}
                        checked={payment.confirmed}
                        onCheckedChange={checked =>
                          patch({ confirmed: checked === true })
                        }
                      />
                      <Label
                        htmlFor={`payment-confirmed-${payment.id}`}
                        className="text-sm"
                      >
                        상환 확인
                      </Label>
                    </div>
                    <ItemOrderControls
                      label={name}
                      isFirst={index === 0}
                      isLast={index === payments.length - 1}
                      onMove={offset =>
                        setPayments(moveById(payments, payment.id, offset))
                      }
                      onRemove={() =>
                        setPayments(removeById(payments, payment.id))
                      }
                    />
                  </div>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    <Input
                      aria-label="납부 항목"
                      placeholder="항목 (예: 분양원금)"
                      value={payment.label}
                      maxLength={60}
                      onChange={event => patch({ label: event.target.value })}
                    />
                    <AmountInput
                      ariaLabel={`${name} 금액`}
                      value={payment.amount}
                      onChange={amount => patch({ amount })}
                      showHint
                    />
                    <BankField
                      ariaLabel={`${name} 은행`}
                      value={payment.bank}
                      onChange={bank => patch({ bank })}
                    />
                    <Input
                      aria-label={`${name} 계좌번호`}
                      placeholder="계좌번호"
                      inputMode="numeric"
                      autoComplete="off"
                      value={payment.accountNumber}
                      maxLength={40}
                      onChange={event =>
                        patch({ accountNumber: event.target.value })
                      }
                    />
                    <ToggleGroup
                      type="single"
                      value={payment.payer}
                      onValueChange={value =>
                        value && patch({ payer: value as PaymentPayer })
                      }
                      aria-label={`${name} 내는 돈`}
                      className="justify-start"
                    >
                      <ToggleGroupItem variant="outline" size="sm" value="loan">
                        대출금에서
                      </ToggleGroupItem>
                      <ToggleGroupItem variant="outline" size="sm" value="self">
                        내 돈으로
                      </ToggleGroupItem>
                    </ToggleGroup>
                    <Input
                      aria-label={`${name} 메모`}
                      placeholder="메모 (선택)"
                      value={payment.memo}
                      maxLength={200}
                      onChange={event => patch({ memo: event.target.value })}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
