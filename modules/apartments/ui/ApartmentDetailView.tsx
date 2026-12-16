import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Bus,
  GraduationCap,
  Receipt,
  Store,
  Train,
} from 'lucide-react';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card';
import { Separator } from '@/shared/ui/separator';
import { StatusBadge } from '@/shared/ui/status-badge';
import {
  buildApartmentAreaGroups,
  matchesAreaFilter,
} from '../domain/area-groups.ts';
import type {
  ApartmentDetail,
  ApartmentFacilityItem,
  ApartmentQuickAreaBand,
  ApartmentSaleRecord,
  ApartmentSectionKey,
  ApartmentSectionStatus,
} from '../domain/contract.ts';
import {
  buildPriceSummary,
  formatCompactKoreanWon,
  splitFacilityChips,
} from '../domain/price-summary.ts';
import { formatAreaWithPyeong } from '../domain/search.ts';
import { ApartmentInfoPopover } from './ApartmentInfoPopover.tsx';
import { ApartmentTradeList } from './ApartmentTradeList.tsx';
import { DeferredSectionCard } from './DeferredSectionCard.tsx';

export interface ApartmentQuickFundPreview {
  requiredCashWon: number;
  monthlyPaymentWon: number;
  onGoToReport: () => void;
  onScrollToCalc: () => void;
}

export interface ApartmentDetailViewProps {
  complex: ApartmentDetail;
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

function facilityIcon(category: ApartmentFacilityItem['category']) {
  switch (category) {
    case 'subway':
      return <Train aria-hidden="true" className="size-4 text-primary" />;
    case 'bus':
      return <Bus aria-hidden="true" className="size-4 text-primary" />;
    case 'school':
      return (
        <GraduationCap aria-hidden="true" className="size-4 text-primary" />
      );
    case 'convenience':
      return <Store aria-hidden="true" className="size-4 text-primary" />;
  }
}

function distanceTypeLabel(
  type: ApartmentFacilityItem['distanceType']
): string {
  switch (type) {
    case 'straight':
      return '직선거리';
    case 'registered':
      return '등록 거리';
    case 'walk':
      return '도보 기준';
  }
}

export function ApartmentDetailView({
  complex,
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
  const hasManagementFee = complex.managementFee.items.length > 0;
  const isFeeDeferred = complex.managementFee.status === 'deferred';
  const showManagementFeeCard = hasManagementFee || isFeeDeferred;

  const subMetaParts = [
    complex.legalDong,
    complex.approvalYear ? `${complex.approvalYear}년` : null,
    complex.households
      ? `${complex.households.toLocaleString('ko-KR')}세대`
      : null,
  ].filter(Boolean);

  return (
    <div className="space-y-4">
      {/* 고정 머리글: 단지명·기본정보·평형 묶음 탭 */}
      <div className="sticky top-[calc(3.5rem+3rem)] z-20 -mx-1 rounded-xl border border-hairline-soft bg-canvas/95 px-4 py-3 backdrop-blur lg:top-0">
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
                className="text-lg font-bold tracking-tight text-foreground outline-none sm:text-xl"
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
                    className="font-medium text-primary underline underline-offset-2"
                  >
                    공통 수집·운영 기준 보기
                  </Link>
                </p>
              </ApartmentInfoPopover>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {subMetaParts.join(' · ')} · {complex.roadAddress}
            </p>
          </div>
          {complex.isSampleData ? (
            <Badge variant="cream">가상 시범 데이터</Badge>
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
                      ? 'bg-primary-deep text-on-primary dark:bg-primary'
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
                      ? 'bg-primary-deep text-on-primary dark:bg-primary'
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
          description="최근 12개월 신고 거래를 조회해 매수 희망가에 반영합니다."
          actionLabel="최근 12개월 실거래가 보기"
          loading={sectionLoads?.sales?.loading ?? false}
          error={sectionLoads?.sales?.error ?? null}
          onLoad={() => onLoadSection?.('sales')}
        />
      ) : (
        <Card>
          <CardHeader className="px-4 pb-3 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">최근 실거래</CardTitle>
                <CardDescription>
                  신고된 과거 거래이며 현재 판매 호가가 아닙니다. 거래를
                  선택하면 매수 희망가에 반영됩니다.
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {quickBandScope ? (
                  <Badge variant="cream" className="text-[11px]">
                    {quickBandScope === 'band-59'
                      ? '59㎡대 범위 적용 중'
                      : '84㎡대 범위 적용 중'}
                  </Badge>
                ) : null}
                <span className="text-xs text-muted-foreground">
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

            {complex.sales.excludedCancelledCount > 0 ? (
              <p className="mt-1.5 text-xs font-medium text-muted-foreground">
                해제된 계약 {complex.sales.excludedCancelledCount}건은 비교에서
                자동 제외했습니다.
              </p>
            ) : null}
          </CardHeader>

          <CardContent className="space-y-3 px-4 sm:px-6">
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
                    className="text-2xl font-bold tracking-tight text-foreground tabular-nums sm:text-[28px]"
                  >
                    {formatCurrencyToKoreanUnits(
                      priceSummary.latestSale.priceWon
                    )}
                  </p>
                  <p className="text-xs font-medium text-foreground tabular-nums">
                    {formatAreaWithPyeong(
                      priceSummary.latestSale.exclusiveAreaM2
                    )}
                    <span className="font-normal text-muted-foreground">
                      {' '}
                      · {priceSummary.latestSale.contractDate} ·{' '}
                      {priceSummary.latestSale.floor}층
                    </span>
                  </p>
                  <p className="text-[11px] text-muted-foreground tabular-nums">
                    기준일 {complex.sales.asOfDate} ·{' '}
                    {complex.sales.sourceLabel}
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

                {/* 대표 실거래가 직후 예상 자금 미리보기 + 바로가기 (A안) */}
                {quickFundPreview ? (
                  <div
                    data-testid="detail-quick-fund-preview"
                    className="rounded-lg border border-hairline-strong bg-cream-soft/80 px-3.5 py-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-muted-foreground">
                      <span className="font-medium text-foreground/80">
                        이 가격 기준 예상 자금
                      </span>
                      <span>기본 대출 가정</span>
                    </div>
                    <p className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums">
                      <span className="text-base font-bold text-foreground">
                        필요 현금 약{' '}
                        {formatCompactKoreanWon(
                          quickFundPreview.requiredCashWon
                        )}
                      </span>
                      <span className="text-xs font-medium text-muted-foreground">
                        · 월{' '}
                        {formatCompactKoreanWon(
                          quickFundPreview.monthlyPaymentWon
                        )}
                      </span>
                    </p>
                    <div className="mt-2.5 flex items-center gap-2">
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        onClick={quickFundPreview.onScrollToCalc}
                      >
                        조건 수정
                      </Button>
                      <Button
                        type="button"
                        size="xs"
                        onClick={quickFundPreview.onGoToReport}
                        className="flex-1 bg-primary-deep text-on-primary hover:bg-primary-deep/90 dark:bg-primary"
                      >
                        자금 분석 바로가기
                        <ArrowRight aria-hidden="true" className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                ) : null}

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
                      <div className="flex items-center justify-between gap-2 text-muted-foreground tabular-nums">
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
                {priceSummary.displayMode === 'chart-range-and-list' &&
                chartSlot
                  ? chartSlot
                  : null}

                {/* 거래 목록: 4열 고정 테이블 + 행 클릭 선택 */}
                <ApartmentTradeList
                  records={visibleTrades}
                  totalCount={priceSummary.totalCount}
                  selectedSaleId={selectedSaleId}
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

      {/* 단지 기본정보 표 */}
      <Card data-testid="detail-complex-info-card">
        <CardHeader className="px-4 pb-2 sm:px-6">
          <CardTitle className="text-base">단지 정보</CardTitle>
          <CardDescription>
            {complex.roadAddress} · 지번 {complex.jibunAddress}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5 px-4 sm:px-6">
          <dl className="grid grid-cols-2 gap-3 rounded-md bg-surface p-3 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-xs text-muted-foreground">준공</dt>
              <dd className="font-medium tabular-nums">
                {complex.approvalYear ? `${complex.approvalYear}년` : '미확인'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">세대수</dt>
              <dd className="font-medium tabular-nums">
                {complex.buildingsCount
                  ? `${complex.buildingsCount}개동 · `
                  : ''}
                {complex.households
                  ? `${complex.households.toLocaleString('ko-KR')}세대`
                  : '미확인'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">난방</dt>
              <dd className="font-medium">{complex.heatingType ?? '미확인'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">주차</dt>
              <dd className="font-medium">
                {complex.parkingInfo ??
                  (complex.facilities.status === 'deferred'
                    ? '주변시설과 함께 조회'
                    : '미확인')}
              </dd>
            </div>
          </dl>

          {!showManagementFeeCard ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-surface px-3 py-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                <Receipt aria-hidden="true" className="size-3.5 text-primary" />
                <span>관리비 참고</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <AlertCircle aria-hidden="true" className="size-3.5 shrink-0" />
                <span>관리비 자료 없음 · 리포트에서 고지서 금액 입력</span>
              </span>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* 관리비 참고 & 주변시설 (양쪽 자료가 있을 때만 2열 상단 정렬) */}
      <div
        className={
          showManagementFeeCard
            ? 'grid items-start gap-4 md:grid-cols-2'
            : undefined
        }
      >
        {isFeeDeferred ? (
          <DeferredSectionCard
            testId="detail-management-fee-deferred"
            title="관리비 참고"
            description="K-apt에 공개된 최근 관리비를 조회합니다."
            actionLabel="관리비 보기"
            loading={sectionLoads?.managementFee?.loading ?? false}
            error={sectionLoads?.managementFee?.error ?? null}
            onLoad={() => onLoadSection?.('managementFee')}
          />
        ) : hasManagementFee ? (
          <Card data-testid="detail-management-fee-card">
            <CardHeader className="px-4 pb-3 sm:px-6">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-1.5 text-base">
                  <Receipt aria-hidden="true" className="size-4 text-primary" />
                  관리비 참고
                </CardTitle>
                <StatusBadge
                  tone={
                    complex.managementFee.status === 'fresh' ? 'ok' : 'warning'
                  }
                >
                  {complex.managementFee.status === 'fresh'
                    ? `기준월 ${complex.managementFee.referenceMonth}`
                    : complex.managementFee.status === 'partial'
                      ? `일부 항목 누락${complex.managementFee.referenceMonth ? ` (${complex.managementFee.referenceMonth})` : ''}`
                      : `이전 자료 표시 중${complex.managementFee.referenceMonth ? ` (${complex.managementFee.referenceMonth})` : ''}`}
                </StatusBadge>
              </div>
              <CardDescription>
                {complex.managementFee.unitLabel} ·{' '}
                {complex.managementFee.sourceLabel}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 px-4 text-xs sm:px-6">
              <ul className="space-y-2">
                {complex.managementFee.items.map(item => (
                  <li key={item.label} className="space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">
                        {item.label}
                      </span>
                      <span className="font-medium text-foreground tabular-nums">
                        {item.amountWon !== null
                          ? `${item.amountWon.toLocaleString('ko-KR')}원 / ${item.unit}`
                          : '미확인'}
                      </span>
                    </div>
                    {item.note ? (
                      <p className="text-[11px] text-muted-foreground">
                        {item.note}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
              <Separator />
              <div className="space-y-1 text-muted-foreground">
                {!complex.managementFee.canAutoConvert ? (
                  <p className="font-medium text-foreground">
                    세대별 부과 면적이 달라 자동 환산하지 않습니다. 리포트에서
                    고지서 총액을 입력하면 포함 항목을 중복 합산하지 않아요.
                  </p>
                ) : null}
                {complex.managementFee.includedItems.length > 0 ? (
                  <p>포함: {complex.managementFee.includedItems.join(', ')}</p>
                ) : null}
                {complex.managementFee.excludedItems.length > 0 ? (
                  <p>
                    제외·주의: {complex.managementFee.excludedItems.join(', ')}
                  </p>
                ) : null}
                <p>{complex.managementFee.note}</p>
              </div>
            </CardContent>
          </Card>
        ) : null}

        {complex.facilities.status === 'deferred' ? (
          <DeferredSectionCard
            testId="detail-facilities-deferred"
            title="주변 교통·생활시설"
            description="지하철·버스·학교·편의시설과 주차 대수를 조회합니다."
            actionLabel="주변시설·주차 보기"
            loading={sectionLoads?.facilities?.loading ?? false}
            error={sectionLoads?.facilities?.error ?? null}
            onLoad={() => onLoadSection?.('facilities')}
          />
        ) : (
          <Card data-testid="detail-facilities-card">
            <CardHeader className="px-4 pb-3 sm:px-6">
              <CardTitle className="text-base">주변 교통·생활시설</CardTitle>
              <CardDescription>
                기준일 {complex.facilities.asOfDate} ·{' '}
                {complex.facilities.sourceLabel}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 px-4 text-xs sm:px-6">
              {complex.facilities.items.length === 0 ? (
                <p className="rounded-md bg-surface p-3 text-muted-foreground">
                  등록된 주변시설 정보가 없습니다.
                </p>
              ) : (
                <ul className="space-y-2">
                  {complex.facilities.items.map(item => {
                    const chips = splitFacilityChips(item.name);
                    return (
                      <li
                        key={`${item.category}-${item.name}`}
                        className="space-y-1.5 rounded-md bg-surface p-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                            {facilityIcon(item.category)}
                            {item.category === 'subway'
                              ? '지하철'
                              : item.category === 'bus'
                                ? '버스'
                                : item.category === 'school'
                                  ? '학교'
                                  : '생활·편의'}
                          </span>
                          <span className="text-muted-foreground">
                            {distanceTypeLabel(item.distanceType)} ·{' '}
                            {item.distanceLabel}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {chips.map(chip => (
                            <span
                              key={chip}
                              className="rounded-full border border-hairline-soft bg-canvas px-2.5 py-0.5 text-xs text-foreground"
                            >
                              {chip}
                            </span>
                          ))}
                        </div>
                        {item.note ? (
                          <p className="text-muted-foreground">{item.note}</p>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
