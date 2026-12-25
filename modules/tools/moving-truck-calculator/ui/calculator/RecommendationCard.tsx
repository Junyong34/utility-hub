import type { Ref } from 'react';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';
import { StatusBadge } from '@/shared/ui/status-badge';
import type {
  PlanResult,
  TransportUnit,
  VehicleCombination,
  VehicleSpec,
} from '../../domain/types.ts';
import { formatVolume, formatWeight } from './format.ts';
import {
  describeConservative,
  describeRecommendation,
  describeRecommendationReason,
  getCombinationLabel,
} from './result-view.ts';
import { focusTarget, viewedArea } from './screen-targets.ts';

/** 자동 추천과 그 이유. 직접 고른 차량의 결과는 여기에 섞지 않는다. */
export function RecommendationCard({
  ref,
  plan,
  units,
  combinations,
  vehicles,
  onEditRow,
  onCompareWithout,
}: {
  ref?: Ref<HTMLDivElement>;
  plan: PlanResult;
  units: TransportUnit[];
  combinations: VehicleCombination[];
  vehicles: VehicleSpec[];
  onEditRow: (rowId: string) => void;
  /** 원래 목록은 그대로 두고 이 짐들을 뺀 결과와 비교한다. */
  onCompareWithout: (rowIds: string[]) => void;
}) {
  const view = describeRecommendation(plan, combinations);
  const reason = describeRecommendationReason(
    plan,
    units,
    vehicles,
    combinations
  );
  const conservative = describeConservative(plan, combinations);
  const isAverage = vehicles.some(vehicle => vehicle.isAverage);
  const { combinationId } = view;

  return (
    <div
      ref={ref}
      {...viewedArea('result')}
      data-testid="recommendation"
      className="flex flex-col gap-3 rounded-lg border border-beige-deep bg-cream-soft p-4"
    >
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-muted-foreground">
            자동 추천
          </p>
          <StatusBadge tone={view.tone}>{view.badge}</StatusBadge>
        </div>
        <h3
          {...focusTarget('recommendation')}
          tabIndex={-1}
          className="flex scroll-mt-32 flex-col gap-1 outline-none"
        >
          {combinationId ? (
            <span className="text-3xl font-semibold tracking-tight tabular-nums">
              {getCombinationLabel(combinationId, combinations)}
            </span>
          ) : null}
          <span
            className={cn(
              'break-keep',
              combinationId ? 'text-body-sm' : 'text-xl font-semibold'
            )}
          >
            {view.title}
          </span>
        </h3>
      </div>
      {reason ? (
        <div
          data-testid="recommendation-reason"
          className="flex flex-col gap-1 rounded-md border border-hairline-strong bg-canvas p-3"
        >
          <p className="text-caption text-muted-foreground">{reason.title}</p>
          <p className="font-semibold break-keep tabular-nums">{reason.text}</p>
          {reason.note ? (
            <p className="text-caption text-muted-foreground break-keep">
              {reason.note}
            </p>
          ) : null}
          {reason.rowIds.length > 0 ? (
            <div className="mt-1 flex flex-wrap gap-2">
              <Button
                type="button"
                variant="onCream"
                className="h-11 px-3"
                onClick={() => onEditRow(reason.rowIds[0])}
              >
                크기 고치기
              </Button>
              {reason.canCompare ? (
                <Button
                  type="button"
                  variant="cream"
                  className="h-11 px-3"
                  onClick={() => onCompareWithout(reason.rowIds)}
                >
                  빼고 비교하기
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
      {view.details.map(detail => (
        <p key={detail} className="text-body-sm break-keep">
          {detail}
        </p>
      ))}
      {conservative?.changed ? (
        <p
          data-testid="conservative"
          className="rounded-md border border-hairline-strong bg-canvas p-3 text-body-sm font-medium"
        >
          {conservative.text}
        </p>
      ) : null}
      <dl className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <div className="flex flex-wrap gap-x-1.5">
          <dt className="text-muted-foreground">포장 후 예상 부피</dt>
          <dd className="font-semibold tabular-nums">
            {formatVolume(plan.totalVolumeMm3)}
          </dd>
        </div>
        <div className="flex flex-wrap gap-x-1.5">
          <dt className="text-muted-foreground">짐 무게</dt>
          <dd className="font-semibold tabular-nums">
            {formatWeight(plan.weight)}
          </dd>
        </div>
      </dl>
      <Basis
        average={isAverage}
        conservative={conservative?.changed ? null : conservative}
      />
    </div>
  );
}

/** 추천이 기댄 전제. 한 줄은 늘 보이고 설명만 접는다. */
function Basis({
  average,
  conservative,
}: {
  average: boolean;
  conservative: { headline: string | null; text: string } | null;
}) {
  if (!average && !conservative) return null;
  return (
    <details className="group/basis -my-2">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-md text-caption leading-snug text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        <span className="break-keep">
          {[
            average ? '트럭 평균 크기 기준이에요' : null,
            conservative?.headline,
          ]
            .filter(Boolean)
            .join('. ')}
        </span>
        <span className="shrink-0 underline underline-offset-4 group-open/basis:hidden">
          자세히
        </span>
        <span className="hidden shrink-0 underline underline-offset-4 group-open/basis:inline">
          접기
        </span>
      </summary>
      <div className="flex flex-col gap-2 pb-2 text-caption leading-relaxed text-muted-foreground break-keep">
        {average ? (
          <p data-testid="average-vehicle">
            트럭 크기는 여러 자료의 평균값이에요. 실제로 올 차량의 적재함과 문
            크기는 이사업체에 확인해 주세요.
          </p>
        ) : null}
        {conservative ? (
          <p data-testid="conservative">{conservative.text}</p>
        ) : null}
      </div>
    </details>
  );
}
