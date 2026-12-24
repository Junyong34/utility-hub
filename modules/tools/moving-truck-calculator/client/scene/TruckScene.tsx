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
  buildFloorModel,
  buildSceneModel,
  locateUnit,
  type FloorScene,
  type SceneUnit,
  type UnitLocation,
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
  model: LoadScene | FloorScene,
  selected: SceneUnit | null
): OverlayLabel[] {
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
  if (model.kind === 'load') {
    const numberById = new Map(
      model.unplaced.map(entry => [entry.unitId, entry.number])
    );
    for (const unit of model.outside) {
      if (unit.unitId === selected?.unitId) continue;
      labels.push({
        id: `unplaced:${unit.unitId}`,
        text: `${numberById.get(unit.unitId)}. ${unit.label}`,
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
  }
  // 차 안에서는 상자로 그린 짐만, 바닥에 펼쳤을 때는 종류마다 하나씩 이름을 붙인다.
  for (const unit of model.placed) {
    if (named.size === MAX_NAME_LABELS) break;
    if (
      (model.kind === 'load' && unit.shape !== 'crate') ||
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
      position: model.kind === 'load' ? unit.box.center : above(unit.box),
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
  model: LoadScene | FloorScene
): string | null {
  if (!location) return null;
  if (location.kind === 'unplaced') {
    return location.reason === 'rejected'
      ? '배치 전 검사에서 제외'
      : '차량 밖에 남음';
  }
  const pose = location.lying ? '자세를 바꿔 실음' : '기본 자세로 실음';
  if (model.kind === 'load' && model.slot === location.slot) return pose;
  return `${location.slot + 1}번째 차량에 ${pose}`;
}

function SelectionSummary({
  unit,
  location,
  onEdit,
}: {
  unit: TransportUnit;
  location: string | null;
  onEdit: () => void;
}) {
  const { widthMm, depthMm, heightMm } = unit.packedSize;
  const size = [widthMm, depthMm, heightMm]
    .map(value => value.toLocaleString('ko-KR'))
    .join(' × ');
  return (
    <div className="border-hairline-strong bg-canvas shadow-card flex max-w-full items-center gap-3 rounded-lg border py-1.5 pr-1.5 pl-4">
      <p className="min-w-0 text-sm break-keep wrap-anywhere">
        <strong className="font-semibold">{unit.label}</strong>
        <span className="text-muted-foreground block tabular-nums">
          {`가로 × 깊이 × 높이 ${size}mm`}
          {location && ` · ${location}`}
        </span>
      </p>
      <Button type="button" variant="cream" className="h-11" onClick={onEdit}>
        수정
      </Button>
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
  onEditUnit,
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

  const model = useMemo(() => {
    if (plan && combinationId) {
      const loaded = buildSceneModel({
        units,
        vehicles,
        plan,
        combinationId,
        activeSlot,
      });
      if (loaded.kind === 'load') return loaded;
    }
    return buildFloorModel(units);
  }, [activeSlot, combinationId, plan, units, vehicles]);
  const selected = useMemo(
    () =>
      [...model.placed, ...(model.kind === 'load' ? model.outside : [])].find(
        unit => unit.unitId === selectedUnitId
      ) ?? null,
    [model, selectedUnitId]
  );
  const labels = useMemo(() => buildLabels(model, selected), [model, selected]);
  const location =
    plan && combinationId && selectedUnitId
      ? locateUnit(plan, combinationId, selectedUnitId)
      : null;
  const selectedUnit = units.find(unit => unit.id === selectedUnitId);

  if (failed) {
    return (
      <p className="text-muted-foreground grid h-full place-items-center p-6 text-sm break-keep">
        이 기기에서 3D 화면을 표시하지 못했어요.
      </p>
    );
  }

  const description =
    model.kind === 'load'
      ? `${model.slotCount > 1 ? `${model.slot + 1}번째 차량 · ` : ''}${model.vehicle.label} 적재 장면. 실은 짐 ${model.placed.length}개, 차량 밖에 남은 짐 ${model.unplaced.length}개`
      : `차량 없이 바닥에 펼친 짐 ${model.placed.length}개`;

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <div role="img" aria-label={description} className="absolute inset-0">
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
      <div className="pointer-events-none flex flex-col items-center gap-2 p-2 *:pointer-events-auto sm:absolute sm:inset-x-0 sm:bottom-0 sm:p-3">
        {selectedUnit ? (
          <SelectionSummary
            unit={selectedUnit}
            location={describeLocation(location, model)}
            onEdit={() => onEditUnit(selectedUnit.id)}
          />
        ) : null}
        <div
          role="group"
          aria-label="3D 화면 조작"
          className="border-hairline bg-canvas/95 shadow-card grid w-full grid-cols-4 gap-0.5 rounded-xl border p-1 sm:flex sm:w-auto"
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
          {model.kind === 'load' ? (
            <SceneButton
              label="외벽 표시"
              text="외벽"
              icon={<Box />}
              pressed={showWalls}
              onClick={() => setShowWalls(value => !value)}
            />
          ) : null}
        </div>
      </div>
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
      variant={pressed ? 'secondary' : 'ghost'}
      className="h-12 min-w-12 flex-col gap-0.5 px-2 text-xs"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
    >
      {icon}
      {text}
    </Button>
  );
}
