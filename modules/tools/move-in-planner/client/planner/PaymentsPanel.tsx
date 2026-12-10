'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { PlusIcon, PrinterIcon } from 'lucide-react';

import { Button } from '@/shared/ui/button';
import { Checkbox } from '@/shared/ui/checkbox';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { StatTile } from '@/shared/ui/stat-tile';
import { ToggleGroup, ToggleGroupItem } from '@/shared/ui/toggle-group';
import {
  calculateBalanceSummary,
  summarizePayments,
  type PaymentItem,
  type PaymentPayer,
} from '../../public';
import { AmountInput } from '../../ui/planner/AmountInput';
import { formatWon, formatWonShort } from '../../ui/planner/format';
import { PLANNER_BASE_PATH } from '../../ui/planner/navigation';
import { BasicsCard } from './BasicsCard';
import { createItemId } from './ids';
import { ItemOrderControls } from './ItemOrderControls';
import { moveById, patchById, removeById } from './list-actions';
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
      <BasicsCard
        fields={['unitLabel', 'balanceDate']}
        title="동·호와 대출 실행일"
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="대출 신청 금액 합계"
          value={formatWonShort(summary.loanAmount)}
        />
        <StatTile
          label="내 부담 금액"
          value={formatWonShort(summary.selfAmount)}
          hint={`잔금 필요 현금 ${formatWonShort(Math.max(balance.cashNeeded, 0))}`}
        />
        <StatTile
          label="납부 합계"
          value={formatWonShort(summary.totalAmount)}
        />
        <StatTile
          label="상환 확인"
          value={`${summary.confirmedCount} / ${summary.totalCount}건`}
        />
      </div>

      <p className="text-xs text-muted-foreground">
        계좌번호는 이 기기에만 저장되고 주소(URL)나 통계에는 담기지 않아요.
        인쇄할 때는 기본으로 끝 네 자리만 보여줘요.
      </p>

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
                  onRemove={() => setPayments(removeById(payments, payment.id))}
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
                <Input
                  aria-label={`${name} 은행`}
                  placeholder="은행"
                  value={payment.bank}
                  maxLength={40}
                  onChange={event => patch({ bank: event.target.value })}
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

      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">납부 건 추가</p>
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
      </div>

      {payments.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-surface px-4 py-3 text-sm">
          <span>
            납부 합계{' '}
            <strong className="tabular-nums">
              {formatWon(summary.totalAmount)}
            </strong>
          </span>
          <Button asChild variant="outline" size="sm">
            <Link href={`${PLANNER_BASE_PATH}/print`}>
              <PrinterIcon aria-hidden="true" />
              확인표 인쇄
            </Link>
          </Button>
        </div>
      ) : null}
    </div>
  );
}
