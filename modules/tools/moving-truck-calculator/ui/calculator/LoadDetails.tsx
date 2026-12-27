import type { ReactNode } from 'react';
import { cn } from '@/shared/ui/class-names';
import type {
  TransportUnit,
  VehicleLoad,
  VehicleSpec,
} from '../../domain/types.ts';
import { nextUnitId } from './CombinationIssues.tsx';
import {
  formatKg,
  formatMm,
  formatPercent,
  formatSize,
  formatVolume,
  formatWeight,
} from './format.ts';
import { groupPlacements } from './result-view.ts';

function innerVolume({ innerMm }: VehicleSpec): number {
  return innerMm.length * innerMm.width * innerMm.height;
}

export function getLoadLabel(
  load: VehicleLoad,
  loadCount: number,
  vehicles: VehicleSpec[]
): string {
  const label =
    vehicles.find(({ id }) => id === load.vehicleId)?.label ?? '차량';
  return loadCount > 1 ? `${load.slot + 1}번 차 · ${label}` : label;
}

/** 두 대여도 사용률을 모두 보여준다. */
export function LoadUsage({
  loads,
  vehicles,
}: {
  loads: VehicleLoad[];
  vehicles: VehicleSpec[];
}) {
  const capacities = loads.map(load => {
    const vehicle = vehicles.find(({ id }) => id === load.vehicleId);
    return vehicle ? innerVolume(vehicle) : 0;
  });
  const total = capacities.reduce((sum, capacity) => sum + capacity, 0);
  const used = loads.reduce((sum, load) => sum + load.usedVolumeMm3, 0);

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-3">
        {loads.map((load, index) => {
          const percent = formatPercent(load.usedVolumeMm3, capacities[index]);
          const vehicle = vehicles.find(({ id }) => id === load.vehicleId);
          return (
            <li key={load.slot} className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="font-medium">
                  {getLoadLabel(load, loads.length, vehicles)}
                </span>
                <span className="text-sm tabular-nums">
                  공간 <strong>{percent}</strong> 사용
                </span>
              </div>
              <div
                aria-hidden="true"
                className="h-2 overflow-hidden rounded-full bg-hairline"
              >
                <div
                  className="h-full rounded-full bg-primary"
                  style={{
                    width: `${capacities[index] > 0 ? (load.usedVolumeMm3 / capacities[index]) * 100 : 0}%`,
                  }}
                />
              </div>
              <p className="text-sm text-muted-foreground tabular-nums">
                {formatWeight(load.weight)}
                {vehicle ? ` / 한도 ${formatKg(vehicle.payloadGrams)}` : ''}
                {' · '}남은 부피{' '}
                {formatVolume(
                  Math.max(0, capacities[index] - load.usedVolumeMm3)
                )}
              </p>
            </li>
          );
        })}
      </ul>
      {loads.length > 1 ? (
        <p className="text-sm tabular-nums">
          {loads.length}대 합계 공간 {formatPercent(used, total)} 사용
        </p>
      ) : null}
      <p className="text-xs leading-relaxed text-muted-foreground">
        남은 부피는 여러 곳에 나뉜 빈 공간을 더한 값이에요. 한 덩어리로 비어
        있다는 뜻은 아니에요.
      </p>
    </div>
  );
}

/** 3D와 같은 배치를 글로 읽는 목록. */
export function LoadList({
  load,
  units,
  selectedUnitId,
  renderImage,
  onSelectUnit,
}: {
  load: VehicleLoad;
  units: TransportUnit[];
  selectedUnitId: string | null;
  /** 짐 이름 옆에 놓을 장식용 그림. */
  renderImage: (unit: TransportUnit) => ReactNode;
  onSelectUnit: (unitId: string) => void;
}) {
  const groups = groupPlacements(load, units);
  if (groups.length === 0)
    return (
      <p className="rounded-lg border border-hairline-soft bg-surface p-4 text-sm">
        이 차에 실은 짐이 없어요.
      </p>
    );
  const unitById = new Map(units.map(unit => [unit.id, unit]));
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,13rem),1fr))] gap-2">
      {groups.map(group => {
        const unit = unitById.get(group.unitIds[0]);
        const index =
          selectedUnitId === null ? -1 : group.unitIds.indexOf(selectedUnitId);
        const selected = index >= 0;
        return (
          <li key={group.key}>
            <button
              type="button"
              aria-pressed={selected}
              onClick={() =>
                onSelectUnit(nextUnitId(group.unitIds, selectedUnitId))
              }
              className={cn(
                'flex h-full min-h-14 w-full cursor-pointer items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                selected
                  ? 'border-primary bg-cream-soft'
                  : 'border-hairline bg-canvas'
              )}
            >
              {unit ? renderImage(unit) : null}
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <span className="min-w-0 text-body-sm font-medium break-keep wrap-anywhere">
                    {group.label} {group.unitIds.length}개
                  </span>
                  {selected ? (
                    <span className="text-xs font-semibold text-primary-deep dark:text-primary">
                      {group.unitIds.length > 1
                        ? `${index + 1}번째 짐 선택 중`
                        : '선택 중'}
                    </span>
                  ) : null}
                </span>
                <span className="flex flex-wrap gap-x-2 text-caption text-muted-foreground tabular-nums break-keep">
                  <span>{formatSize(group.size)}</span>{' '}
                  <span>{group.pose}</span>
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** 여러 차량에 나뉜 배치를 차량 순서대로 한 목록에 보여 준다. */
export function AllLoadsList({
  loads,
  vehicles,
  units,
  selectedUnitId,
  renderImage,
  onSelectUnit,
}: {
  loads: VehicleLoad[];
  vehicles: VehicleSpec[];
  units: TransportUnit[];
  selectedUnitId: string | null;
  /** 짐 이름 옆에 놓을 장식용 그림. */
  renderImage: (unit: TransportUnit) => ReactNode;
  onSelectUnit: (unitId: string) => void;
}) {
  return (
    <div className="flex flex-col gap-5">
      {loads.map(load => (
        <section key={load.slot} className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold">
            {getLoadLabel(load, loads.length, vehicles)}
          </h3>
          <LoadList
            load={load}
            units={units}
            selectedUnitId={selectedUnitId}
            renderImage={renderImage}
            onSelectUnit={onSelectUnit}
          />
        </section>
      ))}
    </div>
  );
}

const SOURCE_KINDS = {
  measured: '실측',
  manufacturer: '제조사 자료',
  operational: '업체 안내·가정',
} as const;

export function VehicleSpecList({ vehicles }: { vehicles: VehicleSpec[] }) {
  if (vehicles.length === 0)
    return <p className="text-sm">확인된 차량 규격이 없어요.</p>;
  return (
    <ul className="flex flex-col gap-4">
      {vehicles.map(vehicle => (
        <li key={vehicle.id} className="flex flex-col gap-1 text-sm">
          <p className="font-semibold">{vehicle.label}</p>
          <p className="tabular-nums">
            안쪽 {formatMm(vehicle.innerMm.length)} ×{' '}
            {formatMm(vehicle.innerMm.width)} ×{' '}
            {formatMm(vehicle.innerMm.height)} (길이 × 폭 × 높이)
          </p>
          <p className="tabular-nums">
            문 폭 {formatMm(vehicle.doorMm.width)}, 높이{' '}
            {formatMm(vehicle.doorMm.height)} · 적재 한도{' '}
            {formatKg(vehicle.payloadGrams)}
          </p>
          {vehicle.note ? (
            <p className="text-muted-foreground">{vehicle.note}</p>
          ) : null}
          <ul className="text-muted-foreground">
            {vehicle.sources.map(source => (
              <li key={`${source.title}${source.checkedOn}`}>
                {SOURCE_KINDS[source.kind]} ·{' '}
                {source.url ? (
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noreferrer"
                    className="underline underline-offset-4 wrap-anywhere"
                  >
                    {source.title}
                  </a>
                ) : (
                  source.title
                )}{' '}
                · {source.checkedOn} 확인
                {source.note ? ` · ${source.note}` : ''}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
