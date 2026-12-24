'use client';

import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  Box,
  Minus,
  PanelRight,
  PanelTop,
  Plus,
  RefreshCcw,
  RotateCcw,
  RotateCw,
} from 'lucide-react';

import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';

import type { TransportUnit } from '../../domain/types.ts';
import type { TruckSceneProps } from '../contracts.ts';
import type { CameraRigHandle } from './CameraRig.tsx';
import {
  buildSceneModel,
  locateUnit,
  type SceneModel,
  type SceneUnit,
  type UnitLocation,
  type UnplacedEntry,
} from './scene-model.ts';
import {
  TruckCanvas,
  type LoadScene,
  type SceneLabel,
} from './TruckCanvas.tsx';
import { useSceneTheme } from './use-scene-theme.ts';

const ROTATE_STEP = 30;
const ZOOM_STEP = 1.25;
const MAX_NAME_LABELS = 6;
const MAX_UNPLACED_BUTTONS = 12;

const EMPTY_MESSAGES = {
  rejected: '배치 전 검사에서 제외된 차량이라 적재 위치가 없어요.',
  error: '이 차량은 계산을 끝내지 못해 적재 위치를 표시하지 않아요.',
  'no-result': '이 차량의 배치 결과가 없어요.',
} as const;

class SceneErrorBoundary extends Component<
  { onError: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

interface OverlayLabel extends SceneLabel {
  text: string;
  tone: 'selected' | 'unplaced' | 'name' | 'guide';
}

function above({ center, size }: SceneUnit['box']): SceneLabel['position'] {
  return [center[0], center[1] + size[1] / 2, center[2]];
}

function buildLabels(
  model: LoadScene,
  selected: SceneUnit | null
): OverlayLabel[] {
  const numberById = new Map(
    model.unplaced.map(entry => [entry.unitId, entry.number])
  );
  const named = new Set<string>();
  const labels: OverlayLabel[] = [];

  if (selected) {
    labels.push({
      id: `selected:${selected.unitId}`,
      text: selected.label,
      tone: 'selected',
      position: above(selected.box),
    });
  }
  for (const unit of model.outside) {
    if (unit.unitId === selected?.unitId) continue;
    labels.push({
      id: `unplaced:${unit.unitId}`,
      text: `${numberById.get(unit.unitId)}`,
      tone: 'unplaced',
      position: above(unit.box),
    });
  }
  labels.push(
    {
      id: 'door',
      text: '후문',
      tone: 'guide',
      position: above(model.truck.door),
    },
    {
      id: 'cab',
      text: '운전석',
      tone: 'guide',
      position: above(model.truck.cab),
    }
  );
  // 전용 모양이 없는 짐은 상자만 봐서는 알 수 없어 이름을 붙인다.
  for (const unit of model.placed) {
    if (named.size === MAX_NAME_LABELS) break;
    if (
      unit.shape !== 'crate' ||
      named.has(unit.label) ||
      unit.unitId === selected?.unitId
    ) {
      continue;
    }
    named.add(unit.label);
    labels.push({
      id: `name:${unit.unitId}`,
      text: unit.label,
      tone: 'name',
      position: unit.box.center,
    });
  }
  return labels;
}

const LABEL_TONES: Record<OverlayLabel['tone'], string> = {
  selected: 'bg-primary text-primary-foreground font-semibold',
  unplaced: 'bg-ink text-canvas min-w-6 text-center font-semibold',
  name: 'bg-canvas/90 text-foreground border-hairline-strong border',
  guide: 'bg-canvas/80 text-muted-foreground',
};

function describeLocation(
  location: UnitLocation | null,
  model: SceneModel
): string | null {
  if (!location) return null;
  if (location.kind === 'unplaced') {
    return location.reason === 'rejected'
      ? '배치 전 검사에서 제외'
      : '차량 밖에 남음';
  }
  const pose = location.lying ? '눕혀서 실음' : '세워서 실음';
  if (model.kind === 'load' && model.slot === location.slot) return pose;
  return `${location.slot + 1}번째 차량에 ${pose}`;
}

function SelectionSummary({
  unit,
  location,
}: {
  unit: TransportUnit | undefined;
  location: string | null;
}) {
  if (!unit) {
    return (
      <p className="text-muted-foreground text-sm">
        짐을 누르면 이름과 계산에 쓴 크기를 볼 수 있어요.
      </p>
    );
  }
  const { widthMm, depthMm, heightMm } = unit.packedSize;
  const size = [widthMm, depthMm, heightMm]
    .map(value => value.toLocaleString('ko-KR'))
    .join(' × ');
  return (
    <p className="text-sm break-keep wrap-anywhere">
      <strong className="font-semibold">{unit.label}</strong>
      <span className="text-muted-foreground">
        {` · 가로 × 깊이 × 높이 ${size}mm`}
        {location && ` · ${location}`}
      </span>
    </p>
  );
}

function UnplacedList({
  entries,
  selectedUnitId,
  onSelect,
}: {
  entries: UnplacedEntry[];
  selectedUnitId: string | null;
  onSelect: (unitId: string) => void;
}) {
  if (entries.length === 0) return null;
  const visible = entries.slice(0, MAX_UNPLACED_BUTTONS);
  const rejectedOnly = entries.every(entry => entry.reason === 'rejected');

  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold">
        {rejectedOnly ? '배치 전 검사에서 제외' : '차량 밖에 남은 짐'}{' '}
        {entries.length}개
      </p>
      <ul className="flex flex-wrap gap-2">
        {visible.map(entry => (
          <li key={entry.unitId} className="max-w-full">
            <Button
              type="button"
              variant="outline"
              size="lg"
              className={cn(
                'max-w-full px-3',
                entry.unitId === selectedUnitId && 'border-primary'
              )}
              aria-pressed={entry.unitId === selectedUnitId}
              onClick={() => onSelect(entry.unitId)}
            >
              <span className="bg-ink text-canvas min-w-6 rounded-full px-1.5 py-0.5 text-xs">
                {entry.number}
              </span>
              <span className="truncate">{entry.label}</span>
              {!rejectedOnly && entry.reason === 'rejected' && (
                <span className="text-muted-foreground text-xs">
                  배치 전 제외
                </span>
              )}
            </Button>
          </li>
        ))}
      </ul>
      {entries.length > visible.length && (
        <p className="text-muted-foreground text-sm">
          외 {entries.length - visible.length}개는 목록에서 볼 수 있어요.
        </p>
      )}
    </div>
  );
}

export function TruckScene({
  units,
  vehicles,
  plan,
  combinationId,
  activeSlot,
  selectedUnitId,
  onSelectUnit,
  onUnavailable,
}: TruckSceneProps) {
  const [failed, setFailed] = useState(false);
  const [showWalls, setShowWalls] = useState(true);
  const camera = useRef<CameraRigHandle>(null);
  const labelElements = useRef(new Map<string, HTMLElement>());
  const reported = useRef(false);
  const callbacks = useRef({ onSelectUnit, onUnavailable });
  const theme = useSceneTheme();

  useEffect(() => {
    callbacks.current = { onSelectUnit, onUnavailable };
  }, [onSelectUnit, onUnavailable]);

  const handleFailure = useCallback(() => {
    if (reported.current) return;
    reported.current = true;
    setFailed(true);
    callbacks.current.onUnavailable();
  }, []);
  const handleSelect = useCallback((unitId: string | null) => {
    callbacks.current.onSelectUnit(unitId);
  }, []);

  const model = useMemo(
    () => buildSceneModel({ units, vehicles, plan, combinationId, activeSlot }),
    [activeSlot, combinationId, plan, units, vehicles]
  );
  const selected = useMemo(
    () =>
      model.kind === 'load'
        ? ([...model.placed, ...model.outside].find(
            unit => unit.unitId === selectedUnitId
          ) ?? null)
        : null,
    [model, selectedUnitId]
  );
  const labels = useMemo(
    () => (model.kind === 'load' ? buildLabels(model, selected) : []),
    [model, selected]
  );
  const location = selectedUnitId
    ? locateUnit(plan, combinationId, selectedUnitId)
    : null;

  if (failed) {
    return (
      <p className="bg-surface text-muted-foreground rounded-lg p-6 text-sm break-keep">
        이 기기에서 3D 화면을 표시하지 못했어요. 적재 결과는 목록에서 볼 수
        있어요.
      </p>
    );
  }

  const summary = (
    <SelectionSummary
      unit={units.find(unit => unit.id === selectedUnitId)}
      location={describeLocation(location, model)}
    />
  );
  const unplacedList = (
    <UnplacedList
      entries={model.unplaced}
      selectedUnitId={selectedUnitId}
      onSelect={handleSelect}
    />
  );

  if (model.kind === 'empty') {
    return (
      <div className="space-y-3">
        <p className="bg-surface text-muted-foreground rounded-lg p-6 text-sm break-keep">
          {EMPTY_MESSAGES[model.reason]}
        </p>
        {selectedUnitId && summary}
        {unplacedList}
      </div>
    );
  }

  const vehicleName =
    model.slotCount > 1
      ? `${model.slot + 1}번째 차량 · ${model.vehicle.label}`
      : model.vehicle.label;

  return (
    <div className="space-y-3">
      <div className="bg-cream-soft border-hairline relative aspect-[4/3] max-h-[32rem] min-h-64 w-full overflow-hidden rounded-lg border sm:aspect-[16/9]">
        <div
          role="img"
          aria-label={`${vehicleName} 적재 장면. 실은 짐 ${model.placed.length}개, 차량 밖에 남은 짐 ${model.unplaced.length}개`}
          className="absolute inset-0"
        >
          <SceneErrorBoundary onError={handleFailure}>
            <TruckCanvas
              model={model}
              selected={selected}
              theme={theme}
              showWalls={showWalls}
              labels={labels}
              labelElements={labelElements}
              cameraRef={camera}
              onSelect={handleSelect}
              onFailure={handleFailure}
            />
          </SceneErrorBoundary>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 text-xs"
        >
          {labels.map(label => (
            <span
              key={label.id}
              ref={element => {
                if (!element) return;
                const elements = labelElements.current;
                elements.set(label.id, element);
                return () => {
                  elements.delete(label.id);
                };
              }}
              className={cn(
                'absolute top-0 left-0 max-w-40 truncate rounded-full px-2 py-0.5 opacity-0',
                LABEL_TONES[label.tone]
              )}
            >
              {label.text}
            </span>
          ))}
        </div>
      </div>
      <p className="text-sm font-semibold">
        {vehicleName}{' '}
        <span className="text-muted-foreground font-normal">
          실은 짐 {model.placed.length}개
        </span>
      </p>
      <div
        role="group"
        aria-label="3D 화면 조작"
        className="grid grid-cols-4 gap-2 sm:flex sm:flex-wrap"
      >
        <SceneButton
          label="왼쪽으로 회전"
          text="왼쪽"
          icon={<RotateCcw />}
          onClick={() => camera.current?.rotate(-ROTATE_STEP)}
        />
        <SceneButton
          label="오른쪽으로 회전"
          text="오른쪽"
          icon={<RotateCw />}
          onClick={() => camera.current?.rotate(ROTATE_STEP)}
        />
        <SceneButton
          label="확대"
          icon={<Plus />}
          onClick={() => camera.current?.zoom(ZOOM_STEP)}
        />
        <SceneButton
          label="축소"
          icon={<Minus />}
          onClick={() => camera.current?.zoom(1 / ZOOM_STEP)}
        />
        <SceneButton
          label="위에서 보기"
          text="위"
          icon={<PanelTop />}
          onClick={() => camera.current?.show('top')}
        />
        <SceneButton
          label="옆에서 보기"
          text="옆"
          icon={<PanelRight />}
          onClick={() => camera.current?.show('side')}
        />
        <SceneButton
          label="원위치"
          icon={<RefreshCcw />}
          onClick={() => camera.current?.show('home')}
        />
        <SceneButton
          label="외벽 표시"
          text="외벽"
          icon={<Box />}
          pressed={showWalls}
          onClick={() => setShowWalls(value => !value)}
        />
      </div>
      {summary}
      {unplacedList}
    </div>
  );
}

function SceneButton({
  label,
  text = label,
  icon,
  pressed,
  onClick,
}: {
  label: string;
  text?: string;
  icon: ReactNode;
  pressed?: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      variant={pressed ? 'secondary' : 'outline'}
      size="lg"
      className="min-w-11 px-2 sm:px-4"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
    >
      {icon}
      {text}
    </Button>
  );
}
