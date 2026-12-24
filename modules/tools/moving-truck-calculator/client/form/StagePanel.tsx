import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import { FormSelect } from '@/shared/ui/select';
import { StatusBadge } from '@/shared/ui/status-badge';
import type { InventoryDraft, MovingDataSet } from '../../domain/types.ts';
import { LoadList, getLoadLabel } from '../../ui/calculator/LoadDetails.tsx';
import {
  describePinnedStageBanner,
  describeRecommendation,
} from '../../ui/calculator/result-view.ts';
import type { MovingTruckFormProps } from '../contracts.ts';
import { SceneView } from './SceneView.tsx';
import type { Stage } from './use-stage.ts';

const AUTO = 'auto';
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
  onPin,
  onEditRow,
  onViewReason,
  onAddLiving,
  onAddCustom,
}: StagePanelProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('3d');
  const [sceneFailed, setSceneFailed] = useState(false);
  const { units, shown, load, selectedUnitId, selectUnit } = stage;
  const loads = shown?.result.loads ?? [];
  const showsList = load !== null && (viewMode === 'list' || sceneFailed);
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
    shown && load === null
      ? describeRecommendation(shown.plan, data.combinations)
      : null;

  if (units.length === 0)
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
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
    );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 p-3">
        {data.vehicles.length > 0 ? (
          <div className="w-40">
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
        {load ? (
          <SegmentedControl
            label="배치 보기 방식"
            value={showsList ? 'list' : '3d'}
            options={VIEW_OPTIONS}
            onChange={mode => {
              setViewMode(mode);
              if (mode === '3d') setSceneFailed(false);
            }}
            className="w-40"
          />
        ) : null}
        {load && loads.length > 1 ? (
          <SegmentedControl
            label="볼 차량"
            value={String(load.slot)}
            options={loads.map(current => ({
              value: String(current.slot),
              label: getLoadLabel(current, loads.length, data.vehicles),
            }))}
            onChange={value => stage.selectSlot(Number(value))}
          />
        ) : null}
        <span
          data-testid="stage-plan-badge"
          className="inline-flex min-h-8 items-center rounded-full border border-hairline bg-canvas px-3 text-xs font-semibold tabular-nums"
        >
          {planLabel} {units.length}개
        </span>
        {/* 배치가 없는 장면을 적재 결과로 읽지 않게 항상 적는다. */}
        {load === null ? (
          <p className="min-w-0 flex-1 basis-48 text-sm leading-relaxed break-keep">
            <span className="text-muted-foreground">
              바닥에 펼친 모습이에요. 차량에 실은 결과가 아니에요.
              {fallbackRec && !pinnedBanner ? ` (${fallbackRec.badge})` : ''}
            </span>
          </p>
        ) : null}
        {stage.stale ? (
          <p className="text-sm text-muted-foreground break-keep">
            바뀐 짐으로 다시 배치하고 있어요. 아래는 직전 배치예요.
          </p>
        ) : null}
      </div>

      {pinnedBanner ? (
        <div
          data-testid="pinned-stage-banner"
          className="mx-3 mb-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-hairline-strong bg-canvas px-3 py-2 text-sm"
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

      {sceneFailed ? (
        <div
          role="status"
          className="mx-3 mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-hairline bg-canvas px-4 py-2 text-sm"
        >
          <span className="py-1 break-keep">
            {load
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
        <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
          <LoadList
            load={load}
            units={units}
            selectedUnitId={selectedUnitId}
            onSelectUnit={selectUnit}
          />
        </div>
      ) : sceneFailed ? null : (
        <div className="min-h-0 flex-1">
          <SceneView
            Scene={Scene}
            units={units}
            vehicles={data.vehicles}
            plan={load && shown ? shown.plan : null}
            combinationId={load && shown ? shown.combinationId : null}
            activeSlot={load?.slot ?? 0}
            selectedUnitId={selectedUnitId}
            onSelectUnit={selectUnit}
            onEditUnit={unitId => {
              const unit = units.find(({ id }) => id === unitId);
              if (unit) onEditRow(unit.rowId);
            }}
            onUnavailable={() => setSceneFailed(true)}
          />
        </div>
      )}
    </div>
  );
}
