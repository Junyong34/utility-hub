import { StatusBadge } from '@/shared/ui/status-badge';
import type {
  PlanResult,
  VehicleCombination,
  VehicleSpec,
} from '../../domain/types.ts';
import { formatVolume, formatWeight } from './format.ts';
import {
  describeConservative,
  describeRecommendation,
  getCombinationLabel,
} from './result-view.ts';

/** 자동 추천. 직접 고른 차량의 결과는 여기에 섞지 않는다. */
export function RecommendationCard({
  plan,
  combinations,
  vehicles,
}: {
  plan: PlanResult;
  combinations: VehicleCombination[];
  vehicles: VehicleSpec[];
}) {
  const view = describeRecommendation(plan, combinations);
  const conservative = describeConservative(plan, combinations);
  const { combinationId } = view;

  return (
    <div
      data-testid="recommendation"
      className="flex flex-col gap-3 rounded-lg border border-beige-deep bg-cream-soft p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-muted-foreground">자동 추천</p>
        <StatusBadge tone={view.tone}>{view.badge}</StatusBadge>
      </div>
      <div className="flex flex-col gap-1">
        {combinationId ? (
          <p className="text-3xl font-semibold tracking-tight tabular-nums">
            {getCombinationLabel(combinationId, combinations)}
          </p>
        ) : null}
        <h3
          className={
            combinationId
              ? 'text-base font-medium'
              : 'text-xl font-semibold break-keep'
          }
        >
          {view.title}
        </h3>
      </div>
      {view.details.map(detail => (
        <p key={detail} className="text-body-sm">
          {detail}
        </p>
      ))}
      {vehicles.some(({ isAverage }) => isAverage) ? (
        <p
          data-testid="average-vehicle"
          className="text-body-sm text-muted-foreground break-keep"
        >
          트럭 크기는 여러 자료의 평균값이에요. 실제로 올 차량의 적재함과 문
          크기는 이사업체에 확인해 주세요.
        </p>
      ) : null}
      {conservative ? (
        <p
          data-testid="conservative"
          className={
            conservative.changed
              ? 'rounded-md border border-hairline-strong bg-canvas p-3 text-body-sm font-medium'
              : 'text-body-sm text-muted-foreground'
          }
        >
          {conservative.text}
        </p>
      ) : null}
      <dl className="grid gap-3 border-t border-beige-deep/60 pt-3 sm:grid-cols-2">
        <div>
          <dt className="text-caption text-muted-foreground">
            포장 후 예상 부피
          </dt>
          <dd className="text-lg font-semibold tabular-nums">
            {formatVolume(plan.totalVolumeMm3)}
          </dd>
        </div>
        <div>
          <dt className="text-caption text-muted-foreground">짐 무게</dt>
          <dd className="font-semibold tabular-nums sm:pt-0.5">
            {formatWeight(plan.weight)}
          </dd>
        </div>
      </dl>
    </div>
  );
}
