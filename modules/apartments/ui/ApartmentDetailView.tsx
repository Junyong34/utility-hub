import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, Building2 } from 'lucide-react';
import { ApartmentPropertyDetails } from './ApartmentPropertyDetails.tsx';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader } from '@/shared/ui/card';
import {
  buildApartmentAreaGroups,
  matchesAreaFilter,
} from '../domain/area-groups.ts';
import type {
  ApartmentDetail,
  ApartmentQuickAreaBand,
  ApartmentSaleRecord,
  ApartmentSectionKey,
  ApartmentSectionStatus,
} from '../domain/contract.ts';
import {
  buildPriceSummary,
  formatCompactKoreanWon,
} from '../domain/price-summary.ts';
import { formatAreaWithPyeong } from '../domain/search.ts';
import { ApartmentInfoPopover } from './ApartmentInfoPopover.tsx';
import { ApartmentTradeList } from './ApartmentTradeList.tsx';
import { DeferredSectionCard } from './DeferredSectionCard.tsx';

export interface ApartmentQuickFundPreview {
  priceWon: number;
  priceModified: boolean;
  loanWon: number;
  annualRate: number;
  termYears: number;
  requiredCashWon: number;
  monthlyPaymentWon: number;
  onGoToReport: () => void;
  onScrollToCalc: () => void;
}

export interface ApartmentDetailViewProps {
  complex: ApartmentDetail;
  renderAddress: (label: string, address: string) => React.ReactNode;
  searchSourceLabel?: string;
  searchAsOfDate?: string;
  selectedAreaGroupKey: string | null;
  selectedAreaM2: number | null;
  selectedSaleId: string | null;
  quickBandScope: ApartmentQuickAreaBand | null;
  showAllTrades: boolean;
  quickFundPreview?: ApartmentQuickFundPreview | null;
  chartSlot?: React.ReactNode;
  headingRef?: React.Ref<HTMLHeadingElement>;
  onSelectAreaGroup: (groupKey: string) => void;
  onSelectAreaRaw?: (areaM2: number) => void;
  onSelectSalePrice: (record: ApartmentSaleRecord) => void;
  onToggleShowAllTrades: () => void;
  onFocusManualInput: () => void;
  sectionLoads?: Partial<
    Record<ApartmentSectionKey, { loading: boolean; error: string | null }>
  >;
  onLoadSection?: (section: ApartmentSectionKey) => void;
}

function asOfLabel(status: ApartmentSectionStatus, label: string): string {
  return status === 'deferred' ? '아직 조회하지 않음' : label;
}

export function ApartmentDetailView({
  complex,
  renderAddress,
  searchSourceLabel,
  searchAsOfDate,
  selectedAreaGroupKey,
  selectedAreaM2,
  selectedSaleId,
  quickBandScope,
  showAllTrades,
  quickFundPreview,
  chartSlot,
  headingRef,
  onSelectAreaGroup,
  onSelectAreaRaw,
  onSelectSalePrice,
  onToggleShowAllTrades,
  onFocusManualInput,
  sectionLoads,
  onLoadSection,
}: ApartmentDetailViewProps) {
  const title = complex.phaseLabel
    ? `${complex.name} (${complex.phaseLabel})`
    : complex.name;

  const areaGroups = buildApartmentAreaGroups(complex.sales.records);
  const activeGroup =
    areaGroups.find(g => g.groupKey === selectedAreaGroupKey) ??
    (selectedAreaM2 !== null
      ? areaGroups.find(g => g.areasM2.includes(selectedAreaM2))
      : undefined) ??
    areaGroups[0] ??
    null;

  const scopedRecords = quickBandScope
    ? complex.sales.records.filter(record =>
        matchesAreaFilter(record.exclusiveAreaM2, quickBandScope)
      )
    : activeGroup
      ? activeGroup.records
      : complex.sales.records;

  const coverageState = complex.sales.coverage?.state ?? 'unverified';
  const hasCompleteBaseline =
    coverageState === 'complete' ||
    complex.sales.coverage?.lastCompleteAsOfDate !== null ||
    (coverageState === 'unverified' &&
      (complex.sales.status === 'fresh' ||
        complex.sales.status === 'delayed' ||
        complex.sales.records.length > 0));

  const priceSummary = buildPriceSummary(
    scopedRecords,
    coverageState,
    hasCompleteBaseline
  );

  const visibleTrades = showAllTrades
    ? scopedRecords
    : scopedRecords.slice(0, priceSummary.initialVisibleCount);
  const subMetaParts = [
    complex.legalDong,
    complex.approvalYear ? `${complex.approvalYear}년` : null,
    complex.households
      ? `${complex.households.toLocaleString('ko-KR')}세대`
      : null,
  ].filter(Boolean);

  const fundPreview = quickFundPreview && (
    <div
      data-testid="detail-quick-fund-preview"
      className="space-y-3 rounded-lg border border-hairline-strong bg-cream-soft/80 p-3"
    >
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-caption tabular-nums">
        <strong>
          계산 기준 {formatCurrencyToKoreanUnits(quickFundPreview.priceWon)}
        </strong>
        <span className="text-muted-foreground">
          {quickFundPreview.priceModified
            ? '직접 수정'
            : selectedSaleId === priceSummary.latestSale?.id
              ? '최근 거래'
              : '선택한 거래'}{' '}
          · 전용 {selectedAreaM2}㎡
        </span>
      </div>
      <dl className="flex flex-wrap gap-x-6 gap-y-2 tabular-nums">
        <div>
          <dt className="text-caption text-muted-foreground">예상 필요 현금</dt>
          <dd className="text-heading-5 font-bold">
            {formatCompactKoreanWon(quickFundPreview.requiredCashWon)}
          </dd>
        </div>
        <div>
          <dt className="text-caption text-muted-foreground">첫 달 원리금</dt>
          <dd className="text-heading-5 font-bold">
            {formatCompactKoreanWon(quickFundPreview.monthlyPaymentWon)}
          </dd>
        </div>
      </dl>
      <p className="text-caption text-muted-foreground tabular-nums">
        {quickFundPreview.loanWon > 0 ? (
          <>
            대출 {formatCurrencyToKoreanUnits(quickFundPreview.loanWon)} · 연{' '}
            {quickFundPreview.annualRate}% · {quickFundPreview.termYears}년 가정
          </>
        ) : (
          '대출 없음'
        )}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-auto min-h-9 max-w-full whitespace-normal"
          onClick={quickFundPreview.onScrollToCalc}
        >
          조건 수정
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="h-auto min-h-9 max-w-full flex-auto whitespace-normal"
          onClick={quickFundPreview.onGoToReport}
        >
          자금 분석 바로가기
          <ArrowRight aria-hidden="true" />
        </Button>
      </div>
    </div>
  );

  return (
    <div className="@container/detail space-y-4 break-keep [overflow-wrap:anywhere]">
      {/* 고정 머리글: 단지명·기본정보·평형 묶음 탭 */}
      <div className="top-[calc(3.5rem+3rem)] z-20 border-b border-hairline bg-canvas pb-3 pt-2 @min-[23rem]/detail:sticky lg:top-0">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <Building2
                aria-hidden="true"
                className="size-4 shrink-0 text-primary"
              />
              <h2
                ref={headingRef}
                tabIndex={-1}
                className="text-heading-5 font-bold text-foreground focus-visible:outline-2 @min-[23rem]/detail:text-xl"
              >
                {title}
              </h2>
              <ApartmentInfoPopover
                key={complex.id}
                triggerLabel="자료 출처"
                title={`${title} 자료 출처`}
                align="end"
              >
                <dl className="space-y-2">
                  <div>
                    <dt className="font-semibold text-foreground">
                      검색·단지 기본정보
                    </dt>
                    <dd>
                      {searchSourceLabel ?? complex.sales.sourceLabel} · 기준일{' '}
                      {searchAsOfDate ?? complex.sales.asOfDate}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-foreground">실거래가</dt>
                    <dd>
                      {complex.sales.sourceLabel} ·{' '}
                      {asOfLabel(
                        complex.sales.status,
                        `기준일 ${complex.sales.asOfDate}`
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-foreground">관리비</dt>
                    <dd>
                      {complex.managementFee.sourceLabel} ·{' '}
                      {asOfLabel(
                        complex.managementFee.status,
                        `${
                          complex.managementFee.referenceMonth
                            ? `기준월 ${complex.managementFee.referenceMonth}`
                            : '자료 없음'
                        } (${complex.managementFee.unitLabel})`
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-foreground">
                      주변 교통·생활시설
                    </dt>
                    <dd>
                      {complex.facilities.sourceLabel} ·{' '}
                      {asOfLabel(
                        complex.facilities.status,
                        `기준일 ${complex.facilities.asOfDate}`
                      )}
                    </dd>
                  </div>
                </dl>
                <p className="border-t border-hairline-soft pt-2">
                  <Link
                    href="/about"
                    className="font-medium text-foreground underline underline-offset-2"
                  >
                    공통 수집·운영 기준 보기
                  </Link>
                </p>
              </ApartmentInfoPopover>
            </div>
            <p className="mt-0.5 text-caption text-muted-foreground tabular-nums">
              {subMetaParts.join(' · ')}
            </p>
          </div>
          {complex.isSampleData ? (
            <Badge variant="cream">가상 예시 데이터</Badge>
          ) : null}
        </div>

        {complex.disambiguationNote ? (
          <p className="mt-2 rounded-md border border-hairline-soft bg-surface px-2.5 py-1.5 text-xs text-foreground">
            동명 단지 구분: {complex.disambiguationNote}
          </p>
        ) : null}

        {areaGroups.length > 0 ? (
          <div
            className="mt-2.5 flex flex-wrap gap-1.5"
            role="group"
            aria-label="전용면적 선택"
          >
            {areaGroups.map(group => {
              const isSelected =
                !quickBandScope && activeGroup?.groupKey === group.groupKey;
              return (
                <Button
                  key={group.groupKey}
                  type="button"
                  size="xs"
                  variant={isSelected ? 'default' : 'outline'}
                  aria-pressed={isSelected}
                  onClick={() => onSelectAreaGroup(group.groupKey)}
                  className={
                    isSelected
                      ? 'bg-primary-deep text-canvas dark:bg-primary dark:text-on-primary'
                      : ''
                  }
                >
                  {group.label}
                </Button>
              );
            })}
          </div>
        ) : complex.sales.exclusiveAreasM2.length > 0 ? (
          <div
            className="mt-2.5 flex flex-wrap gap-1.5"
            role="group"
            aria-label="전용면적 선택"
          >
            {complex.sales.exclusiveAreasM2.map(area => {
              const isSelected = selectedAreaM2 === area;
              return (
                <Button
                  key={area}
                  type="button"
                  size="xs"
                  variant={isSelected ? 'default' : 'outline'}
                  aria-pressed={isSelected}
                  onClick={() => onSelectAreaRaw?.(area)}
                  className={
                    isSelected
                      ? 'bg-primary-deep text-canvas dark:bg-primary dark:text-on-primary'
                      : ''
                  }
                >
                  {formatAreaWithPyeong(area)}
                </Button>
              );
            })}
          </div>
        ) : null}
      </div>

      {/* 최근 실거래 요약 · 12개월 범위 막대 · 동적 산점도 · 5건+더보기 */}
      {complex.sales.status === 'deferred' ? (
        <DeferredSectionCard
          testId="detail-sales-deferred"
          title="최근 실거래"
          description="신고된 과거 거래로 현재 호가와 다릅니다."
          onManualInput={onFocusManualInput}
          actionLabel="최근 12개월 실거래가 보기"
          loading={sectionLoads?.sales?.loading ?? false}
          error={sectionLoads?.sales?.error ?? null}
          onLoad={() => onLoadSection?.('sales')}
        />
      ) : (
        <Card className="gap-2 py-4">
          <CardHeader className="px-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-semibold">최근 실거래</h3>
              <div className="flex flex-wrap items-center gap-1.5">
                {quickBandScope ? (
                  <Badge variant="cream" className="text-caption">
                    {quickBandScope === 'band-59'
                      ? '59㎡대 범위 적용 중'
                      : '84㎡대 범위 적용 중'}
                  </Badge>
                ) : null}
                <span className="text-caption text-muted-foreground">
                  기준일 {complex.sales.asOfDate}
                </span>
              </div>
            </div>

            {complex.sales.status === 'delayed' ? (
              <p className="mt-2 rounded-md border border-hairline-strong bg-cream-soft px-3 py-2 text-xs text-foreground">
                실거래 최신 갱신이 지연되어 직전 정상 자료(기준일{' '}
                {complex.sales.asOfDate})를 표시하고 있습니다.
                {complex.sales.coverage?.failedMonths.length
                  ? ` (미확인 월: ${complex.sales.coverage.failedMonths.length}개월)`
                  : ''}
              </p>
            ) : coverageState === 'partial' && !hasCompleteBaseline ? (
              <p className="mt-2 rounded-md border border-hairline-strong bg-cream-soft px-3 py-2 text-xs text-foreground">
                일부 계약월(
                {complex.sales.coverage?.succeededMonths.length ?? 0}/
                {complex.sales.coverage?.requestedMonths.length ?? 12}개월)만
                확인되어 12개월 최저·최고와 자동 가격 입력을 보류했습니다.
              </p>
            ) : coverageState === 'failed' && !hasCompleteBaseline ? (
              <p className="mt-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                실거래 자료를 확인하지 못했습니다. 아래 계산 패널에서 매수
                희망가를 직접 입력해 주세요.
              </p>
            ) : coverageState === 'unverified' ? (
              <p className="mt-2 rounded-md border border-hairline-soft bg-surface px-3 py-2 text-xs text-muted-foreground">
                수집 기간 미확인 자료입니다. 확인된 거래 내역만 참고용으로
                표시합니다.
              </p>
            ) : null}
          </CardHeader>

          <CardContent className="space-y-3 px-4">
            {priceSummary.displayMode === 'empty' ||
            !priceSummary.latestSale ? (
              <div className="space-y-2.5 rounded-md border border-hairline-soft bg-surface p-4 text-sm">
                <p className="font-medium text-foreground">
                  {complex.sales.status === 'empty'
                    ? '최근 12개월 신고 거래가 없습니다.'
                    : '선택한 전용면적의 최근 거래 기록이 없습니다.'}
                </p>
                <p className="text-xs text-muted-foreground">
                  거래 공백은 0원이 아닙니다. 아래 계산 패널에서 전용면적과 매수
                  희망 가격을 직접 입력해 주세요.
                </p>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  className="h-auto min-h-8 max-w-full whitespace-normal"
                  onClick={onFocusManualInput}
                >
                  매수 희망가 직접 입력하기
                </Button>
              </div>
            ) : (
              <>
                {/* 대표 실거래가 강조 블록 (가격 → 면적 → 차트 순) */}
                <div className="space-y-1">
                  <p
                    data-testid="detail-latest-price"
                    className="text-heading-3 font-bold text-foreground tabular-nums"
                  >
                    {formatCurrencyToKoreanUnits(
                      priceSummary.latestSale.priceWon
                    )}
                  </p>
                  <p className="flex flex-wrap gap-x-2 text-body-sm font-medium text-foreground tabular-nums">
                    {formatAreaWithPyeong(
                      priceSummary.latestSale.exclusiveAreaM2
                    )}{' '}
                    <span className="inline-block font-normal text-muted-foreground">
                      {priceSummary.latestSale.contractDate} ·{' '}
                      {priceSummary.latestSale.floor}층
                    </span>
                  </p>
                  <p className="text-caption text-muted-foreground">
                    신고된 과거 거래 · 현재 호가 아님
                    {complex.sales.excludedCancelledCount > 0 && (
                      <span className="inline-block">
                        {' '}
                        · 해제 계약 {complex.sales.excludedCancelledCount}건
                        제외
                      </span>
                    )}
                  </p>
                  {priceSummary.sameDayCount >= 2 &&
                  priceSummary.sameDayMinPriceWon !== null &&
                  priceSummary.sameDayMaxPriceWon !== null ? (
                    <p className="text-xs font-medium text-foreground">
                      같은 날 거래 {priceSummary.sameDayCount}건 (
                      {formatCurrencyToKoreanUnits(
                        priceSummary.sameDayMinPriceWon
                      )}{' '}
                      ~{' '}
                      {formatCurrencyToKoreanUnits(
                        priceSummary.sameDayMaxPriceWon
                      )}
                      )
                    </p>
                  ) : null}
                </div>

                {fundPreview}

                {/* 12개월 가격 범위 막대 (3건 이상 + 서로 다른 가격 + 완전 수집 기준선) */}
                {(priceSummary.displayMode === 'range-and-list' ||
                  priceSummary.displayMode === 'chart-range-and-list') &&
                priceSummary.canConfirm12mRange &&
                priceSummary.minPriceWon !== null &&
                priceSummary.maxPriceWon !== null ? (
                  priceSummary.isSinglePrice ? (
                    <p className="rounded-md bg-surface px-3 py-2 text-xs text-muted-foreground tabular-nums">
                      12개월 확인 거래 {priceSummary.totalCount}건 모두 동일
                      금액(
                      {formatCurrencyToKoreanUnits(priceSummary.minPriceWon)})
                    </p>
                  ) : (
                    <div
                      data-testid="detail-price-range-bar"
                      className="space-y-1.5 rounded-md bg-surface px-3 py-2.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-muted-foreground tabular-nums">
                        <span>
                          12개월 최저{' '}
                          <strong className="font-semibold text-foreground">
                            {formatCurrencyToKoreanUnits(
                              priceSummary.minPriceWon
                            )}
                          </strong>
                        </span>
                        <span>
                          최고{' '}
                          <strong className="font-semibold text-foreground">
                            {formatCurrencyToKoreanUnits(
                              priceSummary.maxPriceWon
                            )}
                          </strong>
                        </span>
                      </div>
                      <div className="relative h-2 w-full rounded-full bg-hairline">
                        <span
                          aria-hidden="true"
                          style={{
                            left: `${Math.round((priceSummary.latestPositionRatio ?? 0.5) * 100)}%`,
                          }}
                          className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-canvas bg-primary transition-[left] duration-200 motion-reduce:transition-none"
                        />
                      </div>
                    </div>
                  )
                ) : null}

                {/* 5건 이상일 때만 동적으로 불러온 거래 점 그래프 */}
                {priceSummary.displayMode === 'chart-range-and-list' ? (
                  chartSlot
                ) : (
                  <p
                    data-testid="detail-chart-unavailable"
                    className="text-caption text-muted-foreground"
                  >
                    이 면적은 확인된 거래가 5건 미만이라 차트를 표시하지
                    않습니다.
                  </p>
                )}

                {/* 거래 내역 선택 */}
                <ApartmentTradeList
                  records={visibleTrades}
                  totalCount={priceSummary.totalCount}
                  selectedSaleId={selectedSaleId}
                  priceModified={quickFundPreview?.priceModified}
                  maxPriceWon={priceSummary.maxPriceWon}
                  canHighlightMaxPrice={
                    priceSummary.canConfirm12mRange &&
                    !priceSummary.isSinglePrice &&
                    priceSummary.totalCount >= 3
                  }
                  showAllTrades={showAllTrades}
                  hasMoreTrades={priceSummary.hasMoreTrades}
                  hiddenCount={
                    scopedRecords.length - priceSummary.initialVisibleCount
                  }
                  onSelectSalePrice={onSelectSalePrice}
                  onToggleShowAllTrades={onToggleShowAllTrades}
                />
              </>
            )}
          </CardContent>
        </Card>
      )}

      {(complex.sales.status === 'deferred' || !priceSummary.latestSale) &&
        fundPreview}
      <ApartmentPropertyDetails
        key={complex.id}
        complex={complex}
        renderAddress={renderAddress}
        sectionLoads={sectionLoads}
        onLoadSection={onLoadSection}
      />
    </div>
  );
}
