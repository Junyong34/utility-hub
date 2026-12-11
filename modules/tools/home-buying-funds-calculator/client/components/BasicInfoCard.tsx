'use client';

import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { AmountInputField } from '@/shared/ui/AmountInputField';
import { Label } from '@/shared/ui/label';
import { Input } from '@/shared/ui/input';
import { Checkbox } from '@/shared/ui/checkbox';
import {
  calculateDefenseFundAmount,
  resolvePurchasePrice,
  summarizePaidAmounts,
  type HomeBuyingInput,
  type PurchaseType,
} from '../../public';
import { cn } from '@/shared/ui/class-names';
import {
  ARIA_LABELS,
  FIELD_LABELS,
  FIELD_TOOLTIPS,
  QUICK_ACTIONS,
} from '../../ui';
import { DefenseFundInfoDialog } from './DefenseFundInfoDialog';
import { FieldHelpPopover } from './FieldHelpPopover';
import { RadioGroup, RadioGroupItem } from '@/shared/ui/radio-group';

interface BasicInfoCardProps {
  input: HomeBuyingInput;
  onChange: (updates: Partial<HomeBuyingInput>) => void;
}

export function BasicInfoCard({ input, onChange }: BasicInfoCardProps) {
  const handleAmountChange = (field: keyof HomeBuyingInput, value: string) => {
    const numericValue = value.replace(/[^\d]/g, '');
    onChange({ [field]: numericValue === '' ? 0 : parseInt(numericValue, 10) });
  };

  const handleManualAmountChange = (
    field: keyof HomeBuyingInput,
    value: string
  ) => {
    const numericValue = value.replace(/[^\d]/g, '');
    if (numericValue === '') {
      onChange({ [field]: null });
    } else {
      onChange({ [field]: parseInt(numericValue, 10) });
    }
  };

  // 매매·분양 취득가액 요약
  const priceSummary = resolvePurchasePrice(input);

  // 방공제 금액 계산
  const defenseFundAmount =
    input.manualDefenseFundAmount ??
    calculateDefenseFundAmount(input.regionalType);

  // 실제 대출 가능 금액
  const actualLoanAmount = input.hasDefenseFund
    ? input.loanAmount - defenseFundAmount
    : input.loanAmount;

  // 이미 납부한 금액 요약 (레거시 ?hasDownPaymentPaid=true 호환 포함)
  const paidSummary = summarizePaidAmounts({
    ...input,
    salePrice: priceSummary.totalPrice,
  });

  // 이미 납부한 계약금의 분양가(매매가) 대비 비율 (소수 첫째 자리까지)
  const paidDownPaymentPercent =
    priceSummary.basePrice > 0 && paidSummary.paidDownPayment > 0
      ? Math.round(
          (paidSummary.paidDownPayment / priceSummary.basePrice) * 1000
        ) / 10
      : null;

  const handlePurchaseTypeChange = (nextType: PurchaseType) => {
    if (nextType === priceSummary.purchaseType) return;
    onChange({ purchaseType: nextType });
  };
  const interimPayments = input.paidInterimPayments ?? [];
  const maxInterimCount = 12;

  const parseWonInput = (value: string) => {
    const numericValue = value.replace(/[^\d]/g, '');
    return numericValue === '' ? 0 : parseInt(numericValue, 10);
  };

  const handlePaidDownPaymentChange = (value: string) => {
    onChange({
      paidDownPayment: parseWonInput(value),
      hasDownPaymentPaid: false,
    });
  };

  const handlePaidOptionChange = (value: string) => {
    onChange({
      paidOptionAmount: parseWonInput(value),
      ...(paidSummary.usedLegacyDownPaymentFlag
        ? {
            paidDownPayment: paidSummary.paidDownPayment,
            hasDownPaymentPaid: false,
          }
        : {}),
    });
  };

  const handleInterimAmountChange = (index: number, value: string) => {
    const next = interimPayments.map((amount, itemIndex) =>
      itemIndex === index ? parseWonInput(value) : amount
    );
    onChange({
      paidInterimPayments: next,
      ...(paidSummary.usedLegacyDownPaymentFlag
        ? {
            paidDownPayment: paidSummary.paidDownPayment,
            hasDownPaymentPaid: false,
          }
        : {}),
    });
  };

  const handleAddInterimPayment = () => {
    if (interimPayments.length >= maxInterimCount) return;
    onChange({
      paidInterimPayments: [...interimPayments, 0],
      ...(paidSummary.usedLegacyDownPaymentFlag
        ? {
            paidDownPayment: paidSummary.paidDownPayment,
            hasDownPaymentPaid: false,
          }
        : {}),
    });
  };

  const handleRemoveInterimPayment = (index: number) => {
    onChange({
      paidInterimPayments: interimPayments.filter(
        (_, itemIndex) => itemIndex !== index
      ),
    });
  };

  return (
    <Card aria-label={ARIA_LABELS.basicInfoCard}>
      <CardHeader className="space-y-3">
        <CardTitle>기본 정보</CardTitle>
        <div
          role="group"
          aria-label="구입 유형"
          className="grid grid-cols-2 gap-1 rounded-lg border border-hairline-soft bg-surface p-1"
        >
          {(
            [
              { value: 'resale', label: '매매 아파트' },
              { value: 'presale', label: '분양 아파트' },
            ] as const
          ).map(option => {
            const active = priceSummary.purchaseType === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => handlePurchaseTypeChange(option.value)}
                className={cn(
                  'rounded-md px-3 py-2 text-sm font-semibold transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none',
                  active
                    ? 'bg-card text-foreground shadow-subtle'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* 매매가 (매매 아파트) / 주택가격 + 발코니 확장비 + 옵션비용 (분양 아파트) */}
        {priceSummary.isPresale ? (
          <div className="space-y-4">
            <AmountInputField
              id="salePrice"
              label="주택가격 (분양가)"
              value={input.salePrice.toLocaleString('ko-KR')}
              onChange={value => handleAmountChange('salePrice', value)}
              placeholder="500000000"
              unitText="원"
              tooltipContent="분양 계약서에 적힌 순수 주택 분양 가격입니다."
              quickActions={QUICK_ACTIONS.salePrice.map(action => ({
                ...action,
                label: action.label,
                onSelect: () =>
                  onChange({ salePrice: input.salePrice + action.amount }),
              }))}
            />

            <AmountInputField
              id="balconyExtensionFee"
              label="발코니 확장비"
              value={(input.balconyExtensionFee ?? 0).toLocaleString('ko-KR')}
              onChange={value =>
                handleAmountChange('balconyExtensionFee', value)
              }
              placeholder="15000000"
              unitText="원"
              tooltipContent="분양 계약 시 선택한 발코니 확장 비용입니다. 취득세 과세표준에 합산됩니다."
              quickActions={[
                {
                  amount: 10_000_000,
                  label: '+1천만',
                  onSelect: () =>
                    onChange({
                      balconyExtensionFee:
                        (input.balconyExtensionFee ?? 0) + 10_000_000,
                    }),
                },
                {
                  amount: 20_000_000,
                  label: '+2천만',
                  onSelect: () =>
                    onChange({
                      balconyExtensionFee:
                        (input.balconyExtensionFee ?? 0) + 20_000_000,
                    }),
                },
                {
                  amount: 30_000_000,
                  label: '+3천만',
                  onSelect: () =>
                    onChange({
                      balconyExtensionFee:
                        (input.balconyExtensionFee ?? 0) + 30_000_000,
                    }),
                },
              ]}
            />

            <AmountInputField
              id="optionFee"
              label="옵션비용"
              value={(input.optionFee ?? 0).toLocaleString('ko-KR')}
              onChange={value => handleAmountChange('optionFee', value)}
              placeholder="10000000"
              unitText="원"
              tooltipContent="시스템에어컨·붙박이장·중문 등 분양 유상옵션 총액입니다. 취득세 과세표준에 합산됩니다."
              quickActions={[
                {
                  amount: 5_000_000,
                  label: '+5백만',
                  onSelect: () =>
                    onChange({
                      optionFee: (input.optionFee ?? 0) + 5_000_000,
                    }),
                },
                {
                  amount: 10_000_000,
                  label: '+1천만',
                  onSelect: () =>
                    onChange({
                      optionFee: (input.optionFee ?? 0) + 10_000_000,
                    }),
                },
                {
                  amount: 20_000_000,
                  label: '+2천만',
                  onSelect: () =>
                    onChange({
                      optionFee: (input.optionFee ?? 0) + 20_000_000,
                    }),
                },
              ]}
            />

            <div className="space-y-1 rounded-lg border border-beige-deep/70 bg-cream-soft/65 px-3.5 py-2.5 dark:border-hairline dark:bg-cream/25">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-semibold text-muted-foreground">
                  총 분양가 (취득가액)
                </span>
                <span className="text-base font-bold whitespace-nowrap text-foreground tabular-nums">
                  {priceSummary.totalPrice.toLocaleString('ko-KR')}원
                </span>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                취득세는 위 합계 기준으로 계산되며, 분양 아파트는 중개보수가
                0원으로 자동 반영됩니다.
              </p>
            </div>
          </div>
        ) : (
          <AmountInputField
            id="salePrice"
            label={FIELD_LABELS.salePrice}
            value={input.salePrice.toLocaleString('ko-KR')}
            onChange={value => handleAmountChange('salePrice', value)}
            placeholder="500000000"
            unitText="원"
            tooltipContent={FIELD_TOOLTIPS.salePrice}
            quickActions={QUICK_ACTIONS.salePrice.map(action => ({
              ...action,
              label: action.label,
              onSelect: () =>
                onChange({ salePrice: input.salePrice + action.amount }),
            }))}
          />
        )}

        {/* 이미 납부한 금액 */}
        <div
          aria-labelledby="paid-amounts-title"
          className="space-y-4 rounded-lg border border-hairline-soft bg-surface/65 p-4"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex items-center gap-2">
              <h3
                id="paid-amounts-title"
                className="text-base font-bold text-foreground"
              >
                이미 납부한 금액
              </h3>
              <FieldHelpPopover
                label="이미 납부한 금액"
                content="매매가(총 분양가)에 포함된 금액 중 계약금·옵션·중도금으로 이미 낸 돈을 입력하세요. 입력한 합계만큼 앞으로 필요한 현금에서 자동으로 차감됩니다."
              />
            </div>
            <span
              className={`text-sm font-bold whitespace-nowrap tabular-nums ${
                paidSummary.hasAnyPaidAmount
                  ? 'text-primary-deep dark:text-primary'
                  : 'text-muted-foreground'
              }`}
            >
              합계 {paidSummary.totalPaidAmount.toLocaleString('ko-KR')}원
            </span>
          </div>

          <div className="space-y-3">
            {/* 계약금 */}
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <Label
                  htmlFor="paidDownPayment"
                  className="text-sm font-semibold text-foreground"
                >
                  계약금
                </Label>
                {paidDownPaymentPercent !== null ? (
                  <span className="text-xs font-medium text-muted-foreground tabular-nums">
                    {priceSummary.isPresale ? '분양가' : '매매가'} 대비{' '}
                    {Number.isInteger(paidDownPaymentPercent)
                      ? paidDownPaymentPercent
                      : paidDownPaymentPercent.toFixed(1)}
                    %
                  </span>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                <Input
                  id="paidDownPayment"
                  type="text"
                  inputMode="numeric"
                  value={paidSummary.paidDownPayment.toLocaleString('ko-KR')}
                  onChange={e => handlePaidDownPaymentChange(e.target.value)}
                  placeholder="0"
                  className="bg-card text-base tabular-nums"
                />
                <span className="min-w-fit text-sm font-semibold text-foreground">
                  원
                </span>
              </div>
            </div>

            {/* 옵션 */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <Label
                  htmlFor="paidOptionAmount"
                  className="text-sm font-semibold text-foreground"
                >
                  옵션
                </Label>
                <span className="text-xs text-muted-foreground">
                  발코니 확장·유상옵션 기납부분
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Input
                  id="paidOptionAmount"
                  type="text"
                  inputMode="numeric"
                  value={paidSummary.paidOptionAmount.toLocaleString('ko-KR')}
                  onChange={e => handlePaidOptionChange(e.target.value)}
                  placeholder="0"
                  className="bg-card text-base tabular-nums"
                />
                <span className="min-w-fit text-sm font-semibold text-foreground">
                  원
                </span>
              </div>
            </div>

            {/* 중도금 (헤더 우측 추가 버튼 + 차수별 인라인 행) */}
            <div className="space-y-2.5 border-t border-hairline-soft pt-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-sm font-semibold text-foreground">
                    중도금
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {interimPayments.length > 0
                      ? `${interimPayments.length}건 · 합계 ${paidSummary.paidInterimTotal.toLocaleString('ko-KR')}원`
                      : '1차~n차 선택 입력'}
                  </span>
                </div>
                {interimPayments.length < maxInterimCount ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={handleAddInterimPayment}
                    className="h-7 shrink-0 bg-card px-2.5 text-xs font-medium"
                  >
                    + {interimPayments.length + 1}차 추가
                  </Button>
                ) : null}
              </div>

              {interimPayments.length > 0 ? (
                <div className="space-y-2">
                  {interimPayments.map((amount, index) => (
                    <div
                      key={`interim-${index + 1}`}
                      className="flex items-center gap-2"
                    >
                      <Label
                        htmlFor={`paidInterimPayment-${index + 1}`}
                        className="w-10 shrink-0 text-xs font-semibold text-muted-foreground tabular-nums"
                      >
                        {index + 1}차
                      </Label>
                      <Input
                        id={`paidInterimPayment-${index + 1}`}
                        type="text"
                        inputMode="numeric"
                        value={amount.toLocaleString('ko-KR')}
                        onChange={e =>
                          handleInterimAmountChange(index, e.target.value)
                        }
                        placeholder="0"
                        aria-label={`중도금 ${index + 1}차`}
                        className="h-9 min-w-0 flex-1 bg-card text-sm tabular-nums"
                      />
                      <span className="shrink-0 text-xs font-semibold text-foreground">
                        원
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveInterimPayment(index)}
                        aria-label={`중도금 ${index + 1}차 삭제`}
                        className="h-9 shrink-0 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors duration-150 hover:bg-destructive/10 hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                      >
                        삭제
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {/* 대출금 + 방공제 (보유 현금 바로 위) */}
        <div className="space-y-2">
          <AmountInputField
            id="loanAmount"
            label={FIELD_LABELS.loanAmount}
            value={input.loanAmount.toLocaleString('ko-KR')}
            onChange={value => handleAmountChange('loanAmount', value)}
            placeholder="350000000"
            unitText="원"
            tooltipContent={FIELD_TOOLTIPS.loanAmount}
            quickActions={QUICK_ACTIONS.loanAmount.map(action => ({
              ...action,
              label: action.label,
              onSelect: () =>
                onChange({ loanAmount: input.loanAmount + action.amount }),
            }))}
          />
          <p className="text-xs text-muted-foreground">
            * 인지세는 대출금액에 따라 자동 계산됩니다 (1천만원~5천만원: 5만원,
            5천만원~1억: 10만원, 1억 초과: 15만원)
          </p>

          {/* 방공제 체크박스 */}
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Checkbox
                id="hasDefenseFund"
                checked={input.hasDefenseFund}
                onCheckedChange={checked =>
                  onChange({ hasDefenseFund: !!checked })
                }
              />
              <Label
                htmlFor="hasDefenseFund"
                className="cursor-pointer font-normal"
              >
                {FIELD_LABELS.hasDefenseFund}
              </Label>
              <DefenseFundInfoDialog />
            </div>
            <p className="text-xs text-muted-foreground pl-6">
              방공제는 은행이 소액임차인 보호를 위해 대출금에서 차감하는
              금액입니다.
              <br />
              체크 해제 시 방공제 없이 대출금 전액을 받을 수 있습니다.
            </p>
          </div>

          {/* 방공제 적용 시 지역 구분 및 입력 필드 */}
          {input.hasDefenseFund && (
            <>
              {/* 지역 구분 */}
              <div className="space-y-2">
                <div className="flex items-baseline gap-2">
                  <Label className="text-sm font-semibold">
                    {FIELD_LABELS.regionalType}
                  </Label>
                  <span className="text-xs text-muted-foreground">
                    (방공제 금액 기준)
                  </span>
                </div>
                <RadioGroup
                  value={input.regionalType}
                  onValueChange={value =>
                    onChange({
                      regionalType: value as
                        | 'seoul'
                        | 'overconcentration'
                        | 'metro'
                        | 'other',
                    })
                  }
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="seoul" id="regional-seoul-basic" />
                    <Label
                      htmlFor="regional-seoul-basic"
                      className="cursor-pointer font-normal text-sm"
                    >
                      서울 (5,500만원)
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem
                      value="overconcentration"
                      id="regional-overconcentration-basic"
                    />
                    <Label
                      htmlFor="regional-overconcentration-basic"
                      className="cursor-pointer font-normal text-sm"
                    >
                      과밀억제권역 (5,000만원)
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="metro" id="regional-metro-basic" />
                    <Label
                      htmlFor="regional-metro-basic"
                      className="cursor-pointer font-normal text-sm"
                    >
                      광역시 (2,800만원)
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="other" id="regional-other-basic" />
                    <Label
                      htmlFor="regional-other-basic"
                      className="cursor-pointer font-normal text-sm"
                    >
                      기타 지방 (2,000만원)
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              <AmountInputField
                id="defenseFundAmount"
                label="방공제 금액"
                value={
                  input.manualDefenseFundAmount !== undefined
                    ? input.manualDefenseFundAmount.toLocaleString('ko-KR')
                    : ''
                }
                onChange={value =>
                  handleManualAmountChange('manualDefenseFundAmount', value)
                }
                placeholder={`지역 기준: ${defenseFundAmount.toLocaleString('ko-KR')}원`}
                unitText="원"
                quickActions={[]}
              />
              <p className="text-sm text-muted-foreground">
                실제 대출 가능 금액: {actualLoanAmount.toLocaleString('ko-KR')}
                원
                <br />
                <span className="text-xs">
                  (대출금 {input.loanAmount.toLocaleString('ko-KR')}원 - 방공제{' '}
                  {defenseFundAmount.toLocaleString('ko-KR')}원)
                </span>
              </p>
            </>
          )}
        </div>

        {/* 보유 현금 */}
        <div className="space-y-2">
          <AmountInputField
            id="currentCash"
            label={FIELD_LABELS.currentCash}
            value={input.currentCash.toLocaleString('ko-KR')}
            onChange={value => handleAmountChange('currentCash', value)}
            placeholder="150000000"
            unitText="원"
            tooltipContent={FIELD_TOOLTIPS.currentCash}
            quickActions={QUICK_ACTIONS.currentCash.map(action => ({
              ...action,
              label: action.label,
              onSelect: () =>
                onChange({ currentCash: input.currentCash + action.amount }),
            }))}
          />
          {paidSummary.hasAnyPaidAmount ? (
            <p className="text-xs leading-relaxed text-muted-foreground">
              이미 납부한 금액을 제외하고 현재 통장에 남아 있는 현금을
              입력하세요.
            </p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
