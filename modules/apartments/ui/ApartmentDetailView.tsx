import {
  AlertCircle,
  Building2,
  Bus,
  GraduationCap,
  MapPin,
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
import type {
  ApartmentDetail,
  ApartmentFacilityItem,
  ApartmentSaleRecord,
} from '../domain/contract.ts';
import { formatAreaWithPyeong } from '../domain/search.ts';

export interface ApartmentDetailViewProps {
  complex: ApartmentDetail;
  selectedAreaM2: number | null;
  selectedSaleId: string | null;
  onSelectArea: (areaM2: number) => void;
  onSelectSalePrice: (record: ApartmentSaleRecord) => void;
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
  selectedAreaM2,
  selectedSaleId,
  onSelectArea,
  onSelectSalePrice,
}: ApartmentDetailViewProps) {
  const title = complex.phaseLabel
    ? `${complex.name} (${complex.phaseLabel})`
    : complex.name;

  const filteredRecords =
    selectedAreaM2 === null
      ? complex.sales.records
      : complex.sales.records.filter(
          record => record.exclusiveAreaM2 === selectedAreaM2
        );

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Building2 aria-hidden="true" className="size-5 text-primary" />
                <CardTitle className="text-xl">{title}</CardTitle>
              </div>
              <CardDescription className="mt-1">
                {complex.roadAddress} · 지번 {complex.jibunAddress}
              </CardDescription>
            </div>
            {complex.isSampleData ? (
              <Badge variant="cream">가상 시범 데이터 (A01 검증용)</Badge>
            ) : null}
          </div>
          {complex.disambiguationNote ? (
            <p className="mt-2 rounded-md border border-hairline-soft bg-surface px-3 py-2 text-xs text-foreground">
              동명 단지 구분: {complex.disambiguationNote}
            </p>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <dl className="grid grid-cols-2 gap-3 rounded-md bg-surface p-3 sm:grid-cols-4">
            <div>
              <dt className="text-xs text-muted-foreground">사용승인</dt>
              <dd className="font-medium">
                {complex.approvalYear ? `${complex.approvalYear}년` : '미확인'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">규모</dt>
              <dd className="font-medium">
                {complex.buildingsCount ? `${complex.buildingsCount}개동 ` : ''}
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
              <dd className="font-medium">{complex.parkingInfo ?? '미확인'}</dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <MapPin aria-hidden="true" className="size-3.5" />
            <span>
              좌표 출처:{' '}
              {complex.coordinates
                ? complex.coordinates.sourceLabel
                : '좌표 미확인 — 지도 핀을 생략하고 목록에서 선택합니다'}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">
                과거 매매 실거래가 (참고용)
              </CardTitle>
              <CardDescription>
                신고된 과거 계약이며 현재 판매 호가가 아닙니다. 거래를 누르면
                희망 매수가에 반영됩니다.
              </CardDescription>
            </div>
            <span className="text-xs text-muted-foreground">
              기준일 {complex.sales.asOfDate} · {complex.sales.sourceLabel}
            </span>
          </div>
          {complex.sales.excludedCancelledCount > 0 ? (
            <p className="mt-1 text-xs font-medium text-muted-foreground">
              해제된 계약 {complex.sales.excludedCancelledCount}건은 비교에서
              자동 제외했습니다.
            </p>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-3">
          {complex.sales.exclusiveAreasM2.length > 0 ? (
            <div
              className="flex flex-wrap gap-2"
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
                    onClick={() => onSelectArea(area)}
                  >
                    {formatAreaWithPyeong(area)}
                  </Button>
                );
              })}
            </div>
          ) : null}

          {complex.sales.status === 'empty' || filteredRecords.length === 0 ? (
            <div className="rounded-md border border-hairline-soft bg-surface p-4 text-sm">
              <p className="font-medium text-foreground">
                {complex.sales.status === 'empty'
                  ? '최근 12개월 신고 거래가 없습니다.'
                  : '선택한 전용면적의 최근 거래 기록이 없습니다.'}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                거래 공백은 0원이 아닙니다. 아래 계산 패널에서 전용면적과 매수
                희망 가격을 직접 입력해 주세요.
              </p>
            </div>
          ) : (
            <ul className="max-h-80 divide-y divide-hairline-soft overflow-y-auto rounded-md border border-hairline-soft">
              {filteredRecords.map(record => {
                const isActive = selectedSaleId === record.id;
                return (
                  <li
                    key={record.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-foreground">
                        {formatCurrencyToKoreanUnits(record.priceWon)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {record.contractDate} · 전용 {record.exclusiveAreaM2}㎡
                        · {record.floor}층
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="xs"
                      variant={isActive ? 'secondary' : 'outline'}
                      onClick={() => onSelectSalePrice(record)}
                    >
                      {isActive ? '적용됨' : '이 가격으로 계산'}
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-1.5 text-base">
                <Receipt aria-hidden="true" className="size-4 text-primary" />
                관리비 참고
              </CardTitle>
              <StatusBadge
                tone={
                  complex.managementFee.status === 'fresh'
                    ? 'ok'
                    : complex.managementFee.status === 'partial' ||
                        complex.managementFee.status === 'delayed'
                      ? 'warning'
                      : 'missing'
                }
              >
                {complex.managementFee.status === 'fresh'
                  ? `기준월 ${complex.managementFee.referenceMonth}`
                  : complex.managementFee.status === 'partial'
                    ? `일부 항목 누락${complex.managementFee.referenceMonth ? ` (${complex.managementFee.referenceMonth})` : ''}`
                    : complex.managementFee.status === 'delayed'
                      ? `이전 자료 표시 중${complex.managementFee.referenceMonth ? ` (${complex.managementFee.referenceMonth})` : ''}`
                      : '관리비 자료 없음'}
              </StatusBadge>
            </div>
            <CardDescription>
              {complex.managementFee.unitLabel} ·{' '}
              {complex.managementFee.sourceLabel}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {complex.managementFee.items.length > 0 ? (
              <ul className="space-y-2">
                {complex.managementFee.items.map(item => (
                  <li key={item.label} className="space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">
                        {item.label}
                      </span>
                      <span className="font-medium text-foreground">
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
            ) : (
              <p className="flex items-start gap-1.5 rounded-md bg-surface p-2.5 text-muted-foreground">
                <AlertCircle
                  aria-hidden="true"
                  className="mt-0.5 size-3.5 shrink-0"
                />
                <span>
                  단지 관리비 참고 자료가 없거나 자동 환산이 중단된 상태입니다.
                  리포트에서 고지서 총액을 직접 입력할 수 있어요.
                </span>
              </p>
            )}

            <Separator />
            <div className="space-y-1 text-muted-foreground">
              {complex.managementFee.items.length > 0 &&
              !complex.managementFee.canAutoConvert ? (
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

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">주변 교통·생활시설</CardTitle>
            <CardDescription>
              기준일 {complex.facilities.asOfDate} ·{' '}
              {complex.facilities.sourceLabel}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            {complex.facilities.items.length === 0 ? (
              <p className="rounded-md bg-surface p-3 text-muted-foreground">
                등록된 주변시설 정보가 없습니다.
              </p>
            ) : (
              <ul className="space-y-2">
                {complex.facilities.items.map(item => (
                  <li
                    key={`${item.category}-${item.name}`}
                    className="rounded-md border border-hairline-soft bg-surface p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                        {facilityIcon(item.category)}
                        {item.name}
                      </span>
                      <span className="text-muted-foreground">
                        {distanceTypeLabel(item.distanceType)} ·{' '}
                        {item.distanceLabel}
                      </span>
                    </div>
                    {item.note ? (
                      <p className="mt-1 text-muted-foreground">{item.note}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
