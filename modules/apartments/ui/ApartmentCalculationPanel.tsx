import * as React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { resolveLandPermit } from '@/modules/housing-region/public';
import type { PreCalcNotice } from '@/modules/purchase-report/public';
import type { RepaymentMethod } from '@/modules/tools/loan-calculator/public';
import {
  formatCurrencyToKoreanUnits,
  formatNumberWithCommas,
} from '@/shared/domain/money-formatting';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Separator } from '@/shared/ui/separator';
import { StatusBadge } from '@/shared/ui/status-badge';
import { WonInput } from '@/shared/ui/won-input';
import type { ExploreReliefType } from '../domain/quick-calculation.ts';
import { describeCashGap } from '../domain/budget.ts';
import { formatAreaWithPyeong } from '../domain/search.ts';

export type { ExploreReliefType };

export interface ApartmentCalculationPanelProps {
  directInputMode: boolean;
  regionOptions: ReadonlyArray<{
    code: string;
    name: string;
    districts: ReadonlyArray<{ code: string; name: string }>;
  }>;
  activeSidoCode: string;
  activeRegionCode: string;
  activeDistricts: ReadonlyArray<{ code: string; name: string }>;
  selectedAreaM2: number | null;
  purchasePriceWon: number;
  priceFieldVersion: number;
  priceDefaultText: string;
  priceSourceLabel: string;
  priceModified: boolean;
  /** 대출 입력란에 처음 채울 금액 */
  defaultLoanWon: number;
  /** 예산에 넣은 보유 현금. 예산을 넣지 않았으면 null */
  heldCashWon: number | null;
  desiredLoanWon: number;
  ownedHouseCount: number;
  reliefType: ExploreReliefType;
  annualRateText: string;
  termYears: number;
  repaymentMethod: RepaymentMethod;
  conditionsExpanded: boolean;
  preCalcNotices: readonly PreCalcNotice[];
  landPermitAsOf: string;
  hasViewedPreCalcNotice?: boolean;
  quickAcquisitionCosts: number;
  quickMinRequiredCash: number | null;
  quickMonthlyPayment: number | null;
  noticeRef?: React.Ref<HTMLDivElement>;
  onChangeSido: (sidoCode: string) => void;
  onChangeDistrict: (districtCode: string) => void;
  onChangeAreaM2: (rawValue: string) => void;
  onChangePurchasePrice: (rawValue: string) => void;
  onChangeLoanAmount: (rawValue: string) => void;
  onChangeOwnedHouseCount: (count: number) => void;
  onChangeReliefType: (reliefType: ExploreReliefType) => void;
  onChangeAnnualRate: (rateText: string) => void;
  onChangeTermYears: (years: number) => void;
  onChangeRepaymentMethod: (method: RepaymentMethod) => void;
  onToggleConditions: () => void;
  onNoticeVisibleClick?: () => void;
  onGoToReport?: () => void;
}

function formatReliefSummary(reliefType: ExploreReliefType): string {
  switch (reliefType) {
    case 'first-time':
      return '생애최초 감면';
    case 'newborn':
      return '출산가구 감면';
    case 'none':
      return '감면 없음';
  }
}

function formatRepaymentLabel(method: RepaymentMethod): string {
  switch (method) {
    case 'equal-payment':
      return '원리금균등';
    case 'equal-principal':
      return '원금균등';
    case 'lump-sum':
      return '만기일시';
  }
}

export function ApartmentCalculationPanel({
  directInputMode,
  regionOptions,
  activeSidoCode,
  activeRegionCode,
  activeDistricts,
  selectedAreaM2,
  purchasePriceWon,
  priceFieldVersion,
  priceDefaultText,
  priceSourceLabel,
  priceModified,
  defaultLoanWon,
  heldCashWon,
  desiredLoanWon,
  ownedHouseCount,
  reliefType,
  annualRateText,
  termYears,
  repaymentMethod,
  conditionsExpanded,
  preCalcNotices,
  landPermitAsOf,
  quickAcquisitionCosts,
  quickMinRequiredCash,
  quickMonthlyPayment,
  noticeRef,
  onChangeSido,
  onChangeDistrict,
  onChangeAreaM2,
  onChangePurchasePrice,
  onChangeLoanAmount,
  onChangeOwnedHouseCount,
  onChangeReliefType,
  onChangeAnnualRate,
  onChangeTermYears,
  onChangeRepaymentMethod,
  onToggleConditions,
  onGoToReport,
}: ApartmentCalculationPanelProps) {
  const houseLabel =
    ownedHouseCount === 0
      ? '무주택'
      : ownedHouseCount === 1
        ? '1주택'
        : '2주택+';
  const conditionSummary = `${houseLabel} · ${formatReliefSummary(reliefType)} · 연 ${annualRateText || '0'}% · ${termYears}년 · ${formatRepaymentLabel(repaymentMethod)} 가정`;
  const landPermit = resolveLandPermit(activeRegionCode, landPermitAsOf);

  return (
    <Card
      id="explore-calc-panel"
      className="@container/calc gap-3 border-beige-deep bg-cream-soft/45 py-4 break-keep [overflow-wrap:anywhere]"
    >
      <CardHeader className="px-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Calculator aria-hidden="true" className="size-5 text-primary" />
            매수 계산
          </CardTitle>
          {priceSourceLabel ? (
            <StatusBadge
              className="max-w-full whitespace-normal"
              tone={priceModified ? 'warning' : 'neutral'}
            >
              {priceSourceLabel}
            </StatusBadge>
          ) : null}
        </div>
        <CardDescription>
          매수 희망가는 실거래가(참고용)·은행 담보평가액·시가표준액과 다른
          값입니다. 필요에 따라 직접 고쳐 보세요.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4 px-4">
        {directInputMode ? (
          <div className="grid gap-3 @min-[32rem]/calc:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="direct-sido">시·도</Label>
              <select
                id="direct-sido"
                value={activeSidoCode}
                onChange={event => onChangeSido(event.target.value)}
                className="flex h-11 w-full rounded-md border border-input bg-canvas px-3 text-base md:text-sm"
              >
                {regionOptions.map(sido => (
                  <option key={sido.code} value={sido.code}>
                    {sido.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="direct-district">시·군·구</Label>
              <select
                id="direct-district"
                value={activeRegionCode}
                onChange={event => onChangeDistrict(event.target.value)}
                className="flex h-11 w-full rounded-md border border-input bg-canvas px-3 text-base md:text-sm"
              >
                {activeDistricts.map(district => (
                  <option key={district.code} value={district.code}>
                    {district.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ) : null}

        <div className="grid gap-4 @min-[36rem]/calc:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="explore-area-m2">전용면적 (㎡)</Label>
            <Input
              id="explore-area-m2"
              type="number"
              min={10}
              max={300}
              step="0.01"
              value={selectedAreaM2 ?? ''}
              onChange={event => onChangeAreaM2(event.target.value)}
              placeholder="예: 84.97"
            />
            <p className="text-xs text-muted-foreground">
              {selectedAreaM2 !== null && selectedAreaM2 > 0
                ? `${formatAreaWithPyeong(selectedAreaM2)} · 85㎡ 초과 여부에 따라 세율이 달라집니다.`
                : '전용면적을 입력해 주세요.'}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="explore-purchase-price">매수 희망 가격 (원)</Label>
            <WonInput
              key={`explore-price-${priceFieldVersion}`}
              id="explore-purchase-price"
              defaultValue={priceDefaultText}
              onInput={event =>
                onChangePurchasePrice(event.currentTarget.value)
              }
              placeholder="예: 1,015,000,000"
            />
            <p className="text-xs text-muted-foreground">
              {purchasePriceWon > 0
                ? formatCurrencyToKoreanUnits(purchasePriceWon)
                : '매수 희망 가격을 입력해 주세요'}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="explore-loan-amount">희망 대출 원금 (원)</Label>
            <WonInput
              key={`explore-loan-${defaultLoanWon}`}
              id="explore-loan-amount"
              defaultValue={formatNumberWithCommas(defaultLoanWon)}
              onInput={event => onChangeLoanAmount(event.currentTarget.value)}
              placeholder="예: 400,000,000"
            />
            <p className="text-xs text-muted-foreground">
              {desiredLoanWon > 0
                ? formatCurrencyToKoreanUnits(desiredLoanWon)
                : '대출 없음'}
              {heldCashWon !== null &&
              purchasePriceWon > 0 &&
              desiredLoanWon === defaultLoanWon
                ? ' · 연소득으로 추정한 한도'
                : ''}
            </p>
          </div>
        </div>

        {/* 보조 조건 요약 & 접기 */}
        <div className="rounded-lg border border-hairline-soft bg-canvas p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={onToggleConditions}
              aria-expanded={conditionsExpanded}
              aria-controls="explore-secondary-conditions"
              className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2 text-start text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>{conditionSummary}</span>
              <span className="inline-flex shrink-0 items-center gap-1 text-sunshine-900 dark:text-primary">
                조건 바꾸기
                {conditionsExpanded ? (
                  <ChevronUp aria-hidden="true" className="size-3.5" />
                ) : (
                  <ChevronDown aria-hidden="true" className="size-3.5" />
                )}
              </span>
            </button>
          </div>

          {conditionsExpanded ? (
            <div
              id="explore-secondary-conditions"
              className="mt-3 grid gap-3 border-t border-hairline-soft pt-3 @min-[32rem]/calc:grid-cols-2"
            >
              <div className="space-y-1.5">
                <Label htmlFor="explore-house-count">현재 보유 주택 수</Label>
                <select
                  id="explore-house-count"
                  value={ownedHouseCount}
                  onChange={event =>
                    onChangeOwnedHouseCount(Number(event.target.value))
                  }
                  className="flex h-10 w-full rounded-md border border-input bg-canvas px-3 text-base md:text-sm"
                >
                  <option value={0}>무주택 (0채)</option>
                  <option value={1}>1주택 보유</option>
                  <option value={2}>2주택 이상</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="explore-tax-relief">취득세 감면</Label>
                <select
                  id="explore-tax-relief"
                  value={reliefType}
                  onChange={event =>
                    onChangeReliefType(event.target.value as ExploreReliefType)
                  }
                  className="flex h-10 w-full rounded-md border border-input bg-canvas px-3 text-base md:text-sm"
                >
                  <option value="none">감면 없음</option>
                  <option value="first-time">생애최초 (최대 200만 원)</option>
                  <option value="newborn">출산가구 (최대 500만 원)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="explore-loan-rate">예상 연 금리 (%)</Label>
                <Input
                  id="explore-loan-rate"
                  type="number"
                  min={0}
                  max={20}
                  step="0.1"
                  value={annualRateText}
                  onChange={event => onChangeAnnualRate(event.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="explore-loan-term">기간·상환 방식</Label>
                <div className="flex flex-wrap gap-2">
                  <select
                    id="explore-loan-term"
                    aria-label="대출 기간"
                    value={termYears}
                    onChange={event =>
                      onChangeTermYears(Number(event.target.value))
                    }
                    className="flex h-10 w-24 rounded-md border border-input bg-canvas px-2 text-base md:text-sm"
                  >
                    <option value={20}>20년</option>
                    <option value={30}>30년</option>
                    <option value={40}>40년</option>
                  </select>
                  <select
                    aria-label="상환 방식"
                    value={repaymentMethod}
                    onChange={event =>
                      onChangeRepaymentMethod(
                        event.target.value as RepaymentMethod
                      )
                    }
                    className="flex h-10 max-w-full flex-auto rounded-md border border-input bg-canvas px-2 text-base md:text-sm"
                  >
                    <option value="equal-payment">원리금균등</option>
                    <option value="equal-principal">원금균등</option>
                    <option value="lump-sum">만기일시</option>
                  </select>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* 계산 전 외부 변수 사전 안내 (항상 결과보다 먼저 배치) */}
        <div
          id="explore-pre-calc-notice"
          ref={noticeRef}
          tabIndex={-1}
          aria-label="계산 전 확인 안내"
          className="space-y-2 rounded-lg border border-hairline-soft bg-canvas p-3.5 text-xs outline-none"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 font-semibold text-foreground">
              <AlertTriangle
                aria-hidden="true"
                className="size-4 text-primary"
              />
              계산 결과를 보기 전에 꼭 확인해 주세요
            </p>
          </div>
          <ul className="list-disc space-y-1 pl-4 text-muted-foreground">
            {preCalcNotices.map(notice => (
              <li key={notice.id}>
                <span className="font-medium text-foreground">
                  {notice.title}:
                </span>{' '}
                {notice.message}
              </li>
            ))}
            <li>
              <span className="font-medium text-foreground">
                토지거래허가 ({landPermitAsOf} 기준)
              </span>{' '}
              {landPermit.message} 계약 전에{' '}
              <a
                href="https://www.eum.go.kr/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-foreground underline underline-offset-2"
              >
                토지이음
              </a>
              과 관할 시·군·구에서 해당 필지의 최신 공고와 주택 유형, 용도지역,
              대지지분을 확인해 주세요.{' '}
              <a
                href="/blog/investment/land-transaction-permit-guide"
                target="_blank"
                rel="noopener noreferrer"
                className="break-keep font-medium text-foreground underline underline-offset-2"
              >
                토지거래허가 안내 글
              </a>
            </li>
          </ul>
        </div>

        <Separator />

        {/* 부대비용 우선 실시간 결과 표시 + 인라인 리포트 CTA */}
        {quickMinRequiredCash !== null ? (
          <div
            data-testid="explore-quick-calc-result"
            className="space-y-3 rounded-lg border border-hairline-soft bg-canvas p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-foreground">
                간편 계산 요약
              </p>
              <Badge variant="dark" className="text-caption">
                입력 조건 기준 실시간 계산
              </Badge>
            </div>

            <div className="grid gap-3 @min-[36rem]/calc:grid-cols-3">
              <div className="rounded-md bg-surface p-3">
                <p className="text-xs text-muted-foreground">
                  취득·중개·등기 등 부대비용
                </p>
                <p className="mt-1 text-base font-bold text-foreground tabular-nums">
                  {formatCurrencyToKoreanUnits(quickAcquisitionCosts)}
                </p>
              </div>
              <div className="rounded-md bg-surface p-3">
                <p className="text-xs text-muted-foreground">
                  대출 제외 필요 자기자본
                </p>
                <p className="mt-1 text-base font-bold text-foreground tabular-nums">
                  {formatCurrencyToKoreanUnits(quickMinRequiredCash)}
                </p>
              </div>
              <div className="rounded-md bg-surface p-3">
                <p className="text-xs text-muted-foreground">
                  첫 달 예상 원리금
                </p>
                <p className="mt-1 text-base font-bold text-foreground tabular-nums">
                  {quickMonthlyPayment !== null
                    ? formatCurrencyToKoreanUnits(quickMonthlyPayment)
                    : '0원 (대출 없음)'}
                </p>
              </div>
            </div>

            {heldCashWon !== null ? (
              <p
                data-testid="explore-budget-gap"
                className="text-sm font-semibold break-keep"
              >
                내 현금 {formatCurrencyToKoreanUnits(heldCashWon)}으로{' '}
                {describeCashGap(heldCashWon - quickMinRequiredCash)}
              </p>
            ) : null}

            {onGoToReport ? (
              <Button
                type="button"
                size="default"
                onClick={onGoToReport}
                variant="outline"
                className="h-auto min-h-10 w-full whitespace-normal font-semibold"
              >
                내 조건으로 리포트 보기
                <ArrowRight aria-hidden="true" className="size-4" />
              </Button>
            ) : null}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            전용면적과 매수 희망 가격을 입력하면 부대비용과 필요 자기자본이 바로
            계산됩니다.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
