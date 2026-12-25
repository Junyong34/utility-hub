import { cn } from '@/shared/ui/class-names';
import type {
  CombinationResult,
  PlanResult,
  TransportUnit,
  VehicleCombination,
  VehicleSpec,
} from '../../domain/types.ts';
import { formatSize } from './format.ts';
import {
  groupUnplaced,
  listRejections,
  summarizeRejections,
} from './result-view.ts';

function RejectionList({
  reasons,
}: {
  reasons: { title: string; detail: string }[];
}) {
  return (
    <ul className="flex flex-col gap-3">
      {reasons.map(({ title, detail }) => (
        <li key={`${title}${detail}`}>
          <p className="font-semibold break-keep">{title}</p>
          <p className="text-sm text-muted-foreground break-keep tabular-nums">
            {detail}
          </p>
        </li>
      ))}
    </ul>
  );
}

/** 배치를 시도한 차량이 하나도 없을 때 무엇에 걸렸는지 보여준다. */
export function AllRejectedIssues({
  plan,
  units,
  vehicles,
  combinations,
}: {
  plan: PlanResult;
  units: TransportUnit[];
  vehicles: VehicleSpec[];
  combinations: VehicleCombination[];
}) {
  const { common, reasons } = summarizeRejections(
    plan,
    units,
    vehicles,
    combinations
  );
  // 차량 자료가 없으면 짐을 고쳐도 달라지지 않는다. 추천 카드에서 알린다.
  if (vehicles.length === 0 || reasons.length === 0) return null;
  return (
    <section
      aria-labelledby="moving-truck-rejected"
      data-testid="all-rejected"
      className="flex flex-col gap-3 rounded-lg border border-hairline-strong bg-surface p-4"
    >
      <h3 id="moving-truck-rejected" className="text-sm font-semibold">
        실을 수 없는 이유
      </h3>
      <RejectionList reasons={reasons} />
      <p className="text-sm leading-relaxed text-muted-foreground break-keep">
        {common
          ? '비교한 모든 차량에 해당해요. 한도에 가장 가까운 차량의 수치예요. 분해할 수 있거나 크기를 다시 쟀다면 짐 정보를 고쳐 보세요.'
          : '차량마다 걸린 이유가 달라요.'}
      </p>
    </section>
  );
}

/** 탈락 이유와 싣지 못한 짐. 하나라도 있으면 접지 않고 보여준다. */
export function CombinationIssues({
  result,
  units,
  vehicles,
  selectedUnitId,
  onSelectUnit,
}: {
  result: CombinationResult;
  units: TransportUnit[];
  vehicles: VehicleSpec[];
  selectedUnitId: string | null;
  onSelectUnit: (unitId: string) => void;
}) {
  const rejections = listRejections(result, units, vehicles);
  const unplaced = groupUnplaced(result.unplaced, units);
  const incomplete =
    result.status === 'search-limit' || result.status === 'error';
  if (rejections.length === 0 && unplaced.length === 0 && !incomplete)
    return null;
  const rejected = result.status === 'rejected';

  return (
    <div
      data-testid="combination-issues"
      className="flex flex-col gap-4 rounded-lg border border-hairline-strong bg-surface p-4"
    >
      {incomplete ? (
        <p className="text-sm leading-relaxed">
          {result.status === 'error'
            ? '이 차량은 계산을 마치지 못했어요. 들어가지 않는다는 뜻은 아니에요.'
            : '정해 둔 횟수까지 시도했지만 배치를 끝내지 못했어요. 들어가지 않는다는 뜻은 아니에요.'}
        </p>
      ) : null}
      {rejections.length > 0 ? <RejectionList reasons={rejections} /> : null}
      {unplaced.length > 0 ? (
        <div className="flex flex-col gap-2">
          <h4 className="font-semibold">
            {rejected
              ? `아직 배치하지 않은 짐 ${result.unplaced.length}개`
              : `이번 배치에서 짐 ${result.unplaced.length}개가 남았어요`}
          </h4>
          {rejected ? null : (
            <p className="text-sm leading-relaxed text-muted-foreground">
              다른 순서로 실으면 들어갈 수도 있어요. 남은 짐이 원인이라는 뜻은
              아니에요.
            </p>
          )}
          <ul className="flex flex-col gap-1">
            {unplaced.map(group => {
              const selected =
                selectedUnitId !== null &&
                group.unitIds.includes(selectedUnitId);
              const content = (
                <>
                  <span className="min-w-0 font-medium wrap-anywhere">
                    {group.label} {group.unitIds.length}개
                  </span>
                  <span className="text-sm text-muted-foreground tabular-nums">
                    {group.size ? formatSize(group.size) : ''}
                  </span>
                </>
              );
              const className =
                'flex min-h-11 w-full flex-wrap items-center justify-between gap-x-3 rounded-md border px-3 py-2 text-left';
              return (
                <li key={group.key}>
                  {rejected ? (
                    <div className={cn(className, 'border-transparent')}>
                      {content}
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        onSelectUnit(nextUnitId(group.unitIds, selectedUnitId))
                      }
                      className={cn(
                        className,
                        'cursor-pointer outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                        selected
                          ? 'border-primary bg-cream-soft'
                          : 'border-hairline bg-canvas'
                      )}
                    >
                      {content}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

/** 묶음을 다시 누르면 같은 짐의 다음 개체로 옮긴다. */
export function nextUnitId(
  unitIds: string[],
  selectedUnitId: string | null
): string {
  const index = selectedUnitId === null ? -1 : unitIds.indexOf(selectedUnitId);
  return unitIds[(index + 1) % unitIds.length];
}
