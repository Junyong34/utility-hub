import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import { FormSelect } from '@/shared/ui/select';
import { StatusBadge } from '@/shared/ui/status-badge';
import type { InventoryDraft, MovingDataSet } from '../../domain/types.ts';
import {
  AllLoadsList,
  LoadList,
  getLoadLabel,
} from '../../ui/calculator/LoadDetails.tsx';
import {
  describePinnedStageBanner,
  describeRecommendation,
  type SelectedUnitView,
} from '../../ui/calculator/result-view.ts';
import { SelectionCard } from '../../ui/calculator/SelectionCard.tsx';
import type { MovingTruckFormProps } from '../contracts.ts';
import { SceneView } from './SceneView.tsx';
import {
  countWrappedRows,
  shouldCollapseSlotsToSelect,
} from './slot-selector-layout.ts';
import type { Stage } from './use-stage.ts';

const AUTO = 'auto';
const ALL_TRUCKS = 'all';
const VIEW_OPTIONS = [
  { value: '3d', label: '3D' },
  { value: 'list', label: '목록' },
] as const;

type ViewMode = (typeof VIEW_OPTIONS)[number]['value'];

interface StagePanelProps {
  data: MovingDataSet;
  draft: InventoryDraft;
  stage: Stage;
  Scene: MovingTruckFormProps['Scene'];
  inventoryCollapsed: boolean;
  inventoryPanelId: string;
  targetStageHeight?: number | null;
  selection: SelectedUnitView | null;
  onToggleInventory: () => void;
  onPin: (combinationId: string | null) => void;
  onEditRow: (rowId: string) => void;
  onViewReason: () => void;
  onAddLiving: () => void;
  onAddCustom: () => void;
}

/** 가운데 캔버스. 배치가 있으면 적재함을, 없으면 담은 짐을 바닥에 펼쳐 보여준다. */
export function StagePanel({
  data,
  draft,
  stage,
  Scene,
  inventoryCollapsed,
  inventoryPanelId,
  targetStageHeight = null,
  selection,
  onToggleInventory,
  onPin,
  onEditRow,
  onViewReason,
  onAddLiving,
  onAddCustom,
}: StagePanelProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('3d');
  const [sceneFailed, setSceneFailed] = useState(false);
  const [useSlotSelect, setUseSlotSelect] = useState(false);
  const headerRef = useRef<HTMLDivElement>(null);
  const slotContainerRef = useRef<HTMLDivElement>(null);
  const slotMeasureRef = useRef<HTMLDivElement>(null);
  const slotHasFocusRef = useRef(false);
  const {
    units,
    shown,
    loads,
    hasLoads,
    load,
    activeSlot,
    selectedUnitId,
    selectUnit,
  } = stage;
  const showsList = hasLoads && (viewMode === 'list' || sceneFailed);
  const hasMultiSlotButtons = hasLoads && loads.length >= 3;
  const slotOptions = useMemo(
    () =>
      hasLoads && loads.length >= 2
        ? [
            { value: ALL_TRUCKS, label: `전체 (${loads.length}대)` },
            ...loads.map(current => ({
              value: String(current.slot),
              label: getLoadLabel(current, loads.length, data.vehicles),
            })),
          ]
        : [],
    [data.vehicles, hasLoads, loads]
  );

  const showsSlotSelect = hasMultiSlotButtons && useSlotSelect;
  const prevUseSlotSelectRef = useRef(showsSlotSelect);

  useLayoutEffect(() => {
    if (!hasMultiSlotButtons) return;
    const header = headerRef.current;
    const container = slotContainerRef.current;
    const measureEl = slotMeasureRef.current;
    if (!header || !container || !measureEl) return;

    const evaluate = () => {
      const children = Array.from(measureEl.children) as HTMLElement[];
      const rowCount = countWrappedRows(children.map(el => el.offsetTop));
      const buttonsHeight = measureEl.offsetHeight;
      const currentSlotHeight = container.offsetHeight;
      const otherHeaderHeight = Math.max(
        0,
        header.offsetHeight - currentSlotHeight
      );
      const stageWidth = header.clientWidth;
      const minBodyHeight = stageWidth >= 456 ? 288 : 314;
      const next = shouldCollapseSlotsToSelect({
        slotCount: loads.length,
        rowCount,
        buttonsHeight,
        availableStageHeight: targetStageHeight,
        otherHeaderHeight,
        minBodyHeight,
      });
      setUseSlotSelect(prev => (prev === next ? prev : next));
    };

    evaluate();
    const observer = new ResizeObserver(evaluate);
    observer.observe(container);
    observer.observe(header);
    return () => observer.disconnect();
  }, [hasMultiSlotButtons, loads.length, slotOptions, targetStageHeight]);

  useLayoutEffect(() => {
    if (prevUseSlotSelectRef.current === showsSlotSelect) return;
    prevUseSlotSelectRef.current = showsSlotSelect;
    if (!hasMultiSlotButtons || !slotHasFocusRef.current) return;
    const container = slotContainerRef.current;
    if (!container) return;
    const target = showsSlotSelect
      ? container.querySelector<HTMLElement>('[data-slot="select-trigger"]')
      : container.querySelector<HTMLElement>('button[aria-pressed="true"]');
    target?.focus();
  }, [hasMultiSlotButtons, showsSlotSelect]);
  const planLabel = stage.planId === 'reduced' ? '줄인 목록' : '원래 목록';
  const pinnedBanner =
    shown !== null
      ? describePinnedStageBanner(
          shown.plan,
          shown,
          units,
          data.vehicles,
          data.combinations
        )
      : null;
  const fallbackRec =
    shown && !hasLoads
      ? describeRecommendation(shown.plan, data.combinations)
      : null;

  const toggleButton = (
    <Button
      type="button"
      variant="outline"
      aria-expanded={!inventoryCollapsed}
      aria-controls={inventoryPanelId}
      onClick={onToggleInventory}
      className="hidden h-11 shrink-0 gap-1.5 lg:col-start-1 lg:row-start-1 lg:inline-flex lg:justify-self-start"
    >
      {inventoryCollapsed ? (
        <>
          <PanelLeftOpen aria-hidden="true" className="size-4" />짐 펼치기
        </>
      ) : (
        <>
          <PanelLeftClose aria-hidden="true" className="size-4" />짐 접기
        </>
      )}
    </Button>
  );

  if (units.length === 0)
    return (
      <div className="flex min-h-[18rem] flex-col lg:min-h-[24rem] xl:flex-1">
        {inventoryCollapsed ? <div className="p-3">{toggleButton}</div> : null}
        <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
          <p className="max-w-80 text-lg font-semibold break-keep">
            {draft.rows.length === 0 && draft.unmeasured.length === 0
              ? '짐을 고르면 여기에 3D로 보여드려요'
              : draft.rows.length === 0
                ? '미측정 짐만 있어요'
                : '지금 보여드릴 짐이 없어요'}
          </p>
          <p className="max-w-80 text-sm leading-relaxed text-muted-foreground break-keep">
            {draft.rows.length === 0 && draft.unmeasured.length === 0
              ? '소파나 침대처럼 큰 가구부터 담아 보세요.'
              : draft.rows.length === 0
                ? '나중에 측정할 짐의 크기를 입력하면 3D와 차량 추천에 반영해요.'
                : '짐 목록의 값과 별도 운송 표시를 확인해 주세요.'}
          </p>
          {draft.rows.length === 0 ? (
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                size="lg"
                className="bg-primary-deep"
                onClick={onAddLiving}
              >
                거실 짐 추가
              </Button>
              <Button
                type="button"
                size="lg"
                variant="onCream"
                onClick={onAddCustom}
              >
                직접 입력
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    );

  return (
    <div className="flex flex-col xl:min-h-0 xl:flex-1">
      <div
        ref={headerRef}
        className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 p-3 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]"
      >
        {toggleButton}

        {hasLoads ? (
          <SegmentedControl
            label="배치 보기 방식"
            value={showsList ? 'list' : '3d'}
            options={VIEW_OPTIONS}
            onChange={mode => {
              setViewMode(mode);
              if (mode === '3d') setSceneFailed(false);
            }}
            className="col-span-2 row-start-4 w-40 justify-self-center lg:col-span-1 lg:col-start-2 lg:row-start-1"
          />
        ) : null}

        <span
          data-testid="stage-plan-badge"
          className="col-start-2 row-start-1 inline-flex min-h-8 items-center justify-self-end rounded-full border border-hairline bg-canvas px-3 text-xs font-semibold tabular-nums lg:col-start-3 lg:row-start-1"
        >
          {planLabel} {units.length}개
        </span>

        <div className="contents lg:col-span-3 lg:row-start-2 lg:flex lg:flex-wrap lg:items-center lg:gap-2">
          {data.vehicles.length > 0 ? (
            <div className="col-start-1 row-start-1 w-full max-w-44 min-w-0 lg:w-44 lg:shrink-0">
              <FormSelect
                ariaLabel="비교할 차량"
                value={draft.pinnedCombinationId ?? AUTO}
                required
                options={[
                  { value: AUTO, label: '자동 추천' },
                  ...data.combinations.map(({ id, label }) => ({
                    value: id,
                    label,
                  })),
                ]}
                onValueChange={value => onPin(value === AUTO ? null : value)}
              />
            </div>
          ) : null}

          {hasLoads && loads.length === 2 ? (
            <SegmentedControl
              label="볼 차량"
              value={String(activeSlot)}
              options={slotOptions}
              onChange={value =>
                stage.selectSlot(
                  value === ALL_TRUCKS ? ALL_TRUCKS : Number(value)
                )
              }
              className="col-span-2 row-start-3 lg:w-auto lg:min-w-0 lg:flex-1"
            />
          ) : hasLoads && loads.length >= 3 ? (
            <div
              ref={slotContainerRef}
              className="relative col-span-2 row-start-3 lg:w-auto lg:min-w-0 lg:flex-1"
              onFocus={() => {
                slotHasFocusRef.current = true;
              }}
              onBlur={event => {
                if (
                  !(event.relatedTarget instanceof Node) ||
                  !event.currentTarget.contains(event.relatedTarget)
                ) {
                  slotHasFocusRef.current = false;
                }
              }}
            >
              <div
                ref={slotMeasureRef}
                aria-hidden="true"
                className="pointer-events-none invisible absolute inset-x-0 top-0 -z-10 flex flex-wrap gap-1.5"
              >
                {slotOptions.map(option => (
                  <span
                    key={option.value}
                    className="inline-flex min-h-11 items-center rounded-full border px-3 text-sm font-semibold"
                  >
                    {option.label}
                  </span>
                ))}
              </div>
              {showsSlotSelect ? (
                <div className="w-full max-w-56">
                  <FormSelect
                    ariaLabel="볼 차량"
                    value={String(activeSlot)}
                    required
                    options={slotOptions}
                    onValueChange={value =>
                      stage.selectSlot(
                        value === ALL_TRUCKS ? ALL_TRUCKS : Number(value)
                      )
                    }
                  />
                </div>
              ) : (
                <div
                  role="group"
                  aria-label="볼 차량"
                  className="flex flex-wrap gap-1.5"
                >
                  {slotOptions.map(option => {
                    const active = String(activeSlot) === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          stage.selectSlot(
                            option.value === ALL_TRUCKS
                              ? ALL_TRUCKS
                              : Number(option.value)
                          )
                        }
                        className={cn(
                          'min-h-11 cursor-pointer rounded-full border px-3 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                          active
                            ? 'border-primary bg-cream font-semibold text-primary-deep dark:bg-primary/15 dark:text-primary'
                            : 'border-hairline bg-canvas text-muted-foreground hover:text-foreground'
                        )}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : null}
        </div>

        {pinnedBanner ? (
          <div
            data-testid="pinned-stage-banner"
            className="col-span-2 row-start-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-hairline-strong bg-canvas px-3 py-2 text-sm lg:col-span-3 lg:row-start-3"
          >
            <div className="flex min-w-0 flex-1 basis-52 flex-col gap-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  {pinnedBanner.recommendedText}
                </span>
                <StatusBadge tone={pinnedBanner.statusTone}>
                  {pinnedBanner.statusLabel}
                </StatusBadge>
              </div>
              <p className="font-medium break-keep">{pinnedBanner.summary}</p>
            </div>
            {pinnedBanner.showReasonLink ? (
              <Button
                type="button"
                variant="outline"
                className="h-11 shrink-0"
                onClick={onViewReason}
              >
                이유 보기
              </Button>
            ) : null}
          </div>
        ) : null}

        {/* 배치가 없는 장면을 적재 결과로 읽지 않게 항상 적는다. */}
        {!hasLoads ? (
          <p className="col-span-full min-w-0 text-sm leading-relaxed break-keep">
            <span className="text-muted-foreground">
              바닥에 펼친 모습이에요. 차량에 실은 결과가 아니에요.
              {fallbackRec && !pinnedBanner ? ` (${fallbackRec.badge})` : ''}
            </span>
          </p>
        ) : null}
        {stage.stale ? (
          <p className="col-span-full text-sm text-muted-foreground break-keep">
            바뀐 짐으로 다시 배치하고 있어요. 아래는 직전 배치예요.
          </p>
        ) : null}
      </div>

      {sceneFailed ? (
        <div
          role="status"
          className="mx-3 mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-hairline bg-canvas px-4 py-2 text-sm"
        >
          <span className="py-1 break-keep">
            {hasLoads
              ? '3D를 열지 못해 같은 배치를 목록으로 보여드려요.'
              : '3D를 열지 못했어요. 담은 짐과 계산은 그대로예요.'}
          </span>
          <Button
            type="button"
            variant="onCream"
            className="h-11"
            onClick={() => {
              setSceneFailed(false);
              setViewMode('3d');
            }}
          >
            3D 다시 열기
          </Button>
        </div>
      ) : null}

      {showsList ? (
        <div className="panel-scrollbar px-3 pb-3 xl:h-0 xl:min-h-[15rem] xl:flex-1 xl:overflow-y-auto">
          {activeSlot === ALL_TRUCKS && loads.length > 1 ? (
            <AllLoadsList
              loads={loads}
              vehicles={data.vehicles}
              units={units}
              selectedUnitId={selectedUnitId}
              onSelectUnit={selectUnit}
            />
          ) : load ? (
            <LoadList
              load={load}
              units={units}
              selectedUnitId={selectedUnitId}
              onSelectUnit={selectUnit}
            />
          ) : null}
        </div>
      ) : sceneFailed ? null : (
        <div className="min-w-0 xl:flex xl:min-h-0 xl:flex-1 xl:flex-col">
          <SceneView
            Scene={Scene}
            units={units}
            vehicles={data.vehicles}
            plan={hasLoads && shown ? shown.plan : null}
            combinationId={hasLoads && shown ? shown.combinationId : null}
            activeSlot={activeSlot}
            selectedUnitId={selectedUnitId}
            stale={stage.stale}
            onSelectUnit={selectUnit}
            onShowList={slot => {
              stage.selectSlot(slot);
              setViewMode('list');
            }}
            onUnavailable={() => setSceneFailed(true)}
          />
        </div>
      )}

      {selection ? (
        <div className="px-3 pb-3">
          <SelectionCard
            selection={selection}
            onEdit={() => onEditRow(selection.rowId)}
          />
        </div>
      ) : null}
    </div>
  );
}
