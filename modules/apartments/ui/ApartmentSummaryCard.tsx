import { Building2, MapPin, MapPinOff } from 'lucide-react';
import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import { Badge } from '@/shared/ui/badge';
import { cn } from '@/shared/ui/class-names';
import { StatusBadge } from '@/shared/ui/status-badge';
import type { ApartmentSummary } from '../domain/contract.ts';
import { formatAreaWithPyeong } from '../domain/search.ts';

export interface ApartmentSummaryCardProps {
  complex: ApartmentSummary;
  selected: boolean;
  onSelect: (complexId: string) => void;
  buttonRef?: (element: HTMLButtonElement | null) => void;
}

export function ApartmentSummaryCard({
  complex,
  selected,
  onSelect,
  buttonRef,
}: ApartmentSummaryCardProps) {
  const title = complex.phaseLabel
    ? `${complex.name} (${complex.phaseLabel})`
    : complex.name;

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={() => onSelect(complex.id)}
      aria-pressed={selected}
      data-complex-id={complex.id}
      className={cn(
        'w-full rounded-lg border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        selected
          ? 'border-primary bg-cream-soft shadow-xs'
          : 'border-hairline-soft bg-canvas hover:border-beige-deep hover:bg-surface'
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Building2
              aria-hidden="true"
              className="size-4 shrink-0 text-primary"
            />
            <span className="text-base font-semibold text-foreground">
              {title}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            {complex.roadAddress} ({complex.legalDong})
          </p>
        </div>
        {complex.isSampleData ? (
          <Badge variant="cream" className="text-[11px]">
            가상 시범 데이터
          </Badge>
        ) : null}
      </div>

      {complex.disambiguationNote ? (
        <p className="mt-1.5 text-xs font-medium text-foreground/80">
          {complex.disambiguationNote}
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        {complex.recentSaleSummary ? (
          <span className="rounded-md bg-surface px-2 py-1 font-medium text-foreground">
            최근 실거래{' '}
            {formatCurrencyToKoreanUnits(
              complex.recentSaleSummary.latestPriceWon
            )}{' '}
            · {formatAreaWithPyeong(complex.recentSaleSummary.latestAreaM2)} (
            {complex.recentSaleSummary.latestContractDate})
          </span>
        ) : (
          <StatusBadge tone="neutral">최근 12개월 신고 거래 없음</StatusBadge>
        )}

        {complex.coordinateStatus === 'missing' ? (
          <StatusBadge tone="missing">
            <MapPinOff aria-hidden="true" className="size-3" />
            좌표 미확인 (핀 생략)
          </StatusBadge>
        ) : (
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <MapPin aria-hidden="true" className="size-3" />
            지도 위치 확인됨
          </span>
        )}

        {complex.managementFeeStatus === 'fresh' ? (
          <StatusBadge tone="ok">관리비 참고 확인</StatusBadge>
        ) : complex.managementFeeStatus === 'missing' ? (
          <StatusBadge tone="missing">관리비 누락</StatusBadge>
        ) : complex.managementFeeStatus === 'partial' ||
          complex.managementFeeStatus === 'delayed' ? (
          <StatusBadge tone="warning">관리비 일부만 확인</StatusBadge>
        ) : null}
      </div>
    </button>
  );
}
