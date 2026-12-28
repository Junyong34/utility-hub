import { Suspense, lazy, useState, type ReactNode } from 'react';
import { Check, ChevronDown, WandSparkles } from 'lucide-react';
import { cn } from '@/shared/ui/class-names';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import type { VehicleSpec } from '../../domain/types.ts';
import {
  groupVehicles,
  type TruckOption,
  type TruckOptions,
} from './truck-options.ts';

// 차체 모양은 장면과 함께 쓰므로 짐을 담은 뒤에 받는다.
const TruckIcon = lazy(() => import('../scene/TruckIcon.tsx'));

/** 가장 긴 5톤이 칸을 채우는 길이. 모든 아이콘을 같은 축척으로 그린다. */
const ICON_SCALE_MM = 8_700;

const TILE_CLASS =
  'relative flex min-h-16 min-w-0 cursor-pointer flex-col items-center justify-end gap-0.5 rounded-lg border px-0.5 pt-2 pb-1 text-center transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 @[40rem]/trucks:min-h-13 @[40rem]/trucks:flex-row @[40rem]/trucks:justify-center @[40rem]/trucks:gap-2 @[40rem]/trucks:px-1.5 @[40rem]/trucks:py-1.5 @[40rem]/trucks:text-start';

const getTileTone = (selected: boolean) =>
  selected
    ? 'border-primary bg-cream ring-1 ring-inset ring-primary dark:bg-primary/15'
    : 'border-hairline bg-canvas hover:border-hairline-strong';

function Icons({
  vehicles,
  vehicleIds,
  className,
}: {
  vehicles: readonly VehicleSpec[];
  vehicleIds: readonly string[];
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn('flex h-[21px] w-[50px] shrink-0 items-end', className)}
    >
      <Suspense>
        {vehicleIds.map((id, index) => {
          const vehicle = vehicles.find(current => current.id === id);
          return vehicle ? (
            <span
              key={index}
              className="flex min-w-0 flex-1 items-end justify-center"
            >
              <TruckIcon vehicle={vehicle} scaleLengthMm={ICON_SCALE_MM} />
            </span>
          ) : null;
        })}
      </Suspense>
    </span>
  );
}

function TileText({
  name,
  status,
  selected,
}: {
  name: ReactNode;
  status: ReactNode;
  selected: boolean;
}) {
  return (
    <span className="flex min-w-0 flex-col leading-tight">
      <span
        className={cn(
          'line-clamp-2 text-[13px] font-semibold break-keep',
          selected && 'text-primary-deep dark:text-primary'
        )}
      >
        {name}{' '}
      </span>
      <span className="min-h-[1.25em] text-[11px] text-muted-foreground tabular-nums break-keep">
        {status}
      </span>
    </span>
  );
}

function SelectedMark() {
  return (
    <span
      aria-hidden="true"
      className="absolute -top-1.5 -right-1 grid size-4 place-items-center rounded-full bg-primary-action text-on-primary-action"
    >
      <Check className="size-3" strokeWidth={3} />
    </span>
  );
}

function RecommendedMark() {
  return (
    <span className="absolute -top-2 left-1 rounded-full border border-beige-deep bg-cream px-1.5 text-[10px] leading-[14px] font-semibold text-primary-deep dark:text-primary">
      추천
    </span>
  );
}

/** 짐을 실어 볼 차량을 고른다. 고른 차량으로 배치와 결과가 바뀐다. */
export function TruckPicker({
  options: { auto, singles, groups, selectedGroup },
  vehicles,
  stale,
  onPin,
}: {
  options: TruckOptions;
  vehicles: readonly VehicleSpec[];
  /** 새 짐으로 계산하는 중이라 앞선 결과를 적지 않는다. */
  stale: boolean;
  onPin: (combinationId: string | null) => void;
}) {
  const [groupsOpen, setGroupsOpen] = useState(false);
  const getStatus = ({ status }: TruckOption) =>
    stale ? '계산 중' : (status ?? '');

  return (
    <div className="@container/trucks min-w-0 flex-1">
      <div
        role="group"
        aria-label="다른 트럭과 비교"
        className="grid grid-cols-5 gap-1.5"
      >
        <button
          type="button"
          aria-pressed={auto.selected}
          onClick={() => onPin(null)}
          className={cn(TILE_CLASS, getTileTone(auto.selected))}
        >
          {auto.selected ? <SelectedMark /> : null}
          <WandSparkles
            aria-hidden="true"
            className="size-[21px] shrink-0 text-primary-deep dark:text-primary"
          />
          <TileText
            name="자동 추천"
            status={stale ? '계산 중' : (auto.label ?? '')}
            selected={auto.selected}
          />
        </button>

        {singles.map(option => (
          <button
            key={option.id}
            type="button"
            aria-pressed={option.selected}
            onClick={() => onPin(option.id)}
            className={cn(TILE_CLASS, getTileTone(option.selected))}
          >
            {option.selected ? <SelectedMark /> : null}
            <Icons vehicles={vehicles} vehicleIds={option.vehicleIds} />
            <TileText
              name={option.label}
              status={getStatus(option)}
              selected={option.selected}
            />
            {option.recommended && !stale ? <RecommendedMark /> : null}
          </button>
        ))}

        <Popover open={groupsOpen} onOpenChange={setGroupsOpen}>
          <PopoverTrigger
            className={cn(
              TILE_CLASS,
              '@[40rem]/trucks:pe-4',
              getTileTone(selectedGroup !== null)
            )}
          >
            {selectedGroup ? <SelectedMark /> : null}
            <ChevronDown
              aria-hidden="true"
              className="absolute top-1 right-1 size-3 text-muted-foreground"
            />
            <Icons
              vehicles={vehicles}
              vehicleIds={(selectedGroup ?? groups[0])?.vehicleIds.slice(0, 2)}
            />
            <TileText
              name={
                <>
                  {selectedGroup ? (
                    <span className="sr-only">여러 대, </span>
                  ) : null}
                  {selectedGroup?.label ?? '여러 대'}
                </>
              }
              status={
                selectedGroup
                  ? getStatus(selectedGroup)
                  : `${groups.length}개 조합`
              }
              selected={selectedGroup !== null}
            />
            {!stale && groups.some(({ recommended }) => recommended) ? (
              <RecommendedMark />
            ) : null}
          </PopoverTrigger>
          <PopoverContent
            align="end"
            aria-label="여러 대 조합"
            className="max-h-[min(26rem,var(--radix-popover-content-available-height))] w-[min(21rem,calc(100vw-1.5rem))] overflow-y-auto rounded-xl p-1.5"
          >
            <ul className="flex flex-col gap-1">
              {groups.map(option => (
                <li key={option.id}>
                  <button
                    type="button"
                    aria-pressed={option.selected}
                    onClick={() => {
                      onPin(option.id);
                      setGroupsOpen(false);
                    }}
                    className={cn(
                      'flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-start outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/50',
                      option.selected
                        ? 'border-primary bg-cream dark:bg-primary/15'
                        : 'border-transparent hover:bg-cream-soft'
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className="flex w-32 shrink-0 items-end gap-2"
                    >
                      {groupVehicles(option.vehicleIds).map(
                        ({ vehicleId, count }) => (
                          <span
                            key={vehicleId}
                            className="flex items-end gap-0.5 text-[11px] font-semibold text-muted-foreground tabular-nums"
                          >
                            <Icons
                              vehicles={vehicles}
                              vehicleIds={[vehicleId]}
                              className="w-11"
                            />
                            {count > 1 ? `×${count}` : null}
                          </span>
                        )
                      )}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-sm font-semibold break-keep">
                        {option.label}{' '}
                      </span>
                      <span className="text-caption text-muted-foreground tabular-nums">
                        {option.recommended && !stale ? '추천 · ' : ''}
                        {getStatus(option)}
                      </span>
                    </span>
                    {option.selected ? (
                      <Check
                        aria-hidden="true"
                        className="size-4 shrink-0 text-primary-deep dark:text-primary"
                      />
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
