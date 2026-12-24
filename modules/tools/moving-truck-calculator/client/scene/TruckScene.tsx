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

import type { TruckSceneProps } from '../contracts.ts';
import type { CameraRigHandle } from './CameraRig.tsx';
import {
  buildFloorModel,
  buildSceneModel,
  getTruckPalette,
  type FloorScene,
  type SceneUnit,
} from './scene-model.ts';
import {
  TruckCanvas,
  type LoadScene,
  type SceneLabel,
} from './TruckCanvas.tsx';
import { useSceneTheme, type SceneTheme } from './use-scene-theme.ts';

const ROTATE_STEP = 30;
const ZOOM_STEP = 1.25;
const MAX_NAME_LABELS = 6;
const LG_QUERY = '(min-width: 1024px)';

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
  dotColor?: string;
}

function above({ center, size }: SceneUnit['box']): SceneLabel['position'] {
  return [center[0], center[1] + size[1] / 2, center[2]];
}

function buildLabels(
  model: LoadScene | FloorScene,
  selected: SceneUnit | null,
  theme: SceneTheme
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
    if (model.mode === 'all') {
      for (const entry of model.trucks) {
        const palette = getTruckPalette(entry.vehicle.id, theme.dark, theme);
        labels.push({
          id: `truck:${entry.slot}`,
          text: `${entry.slot + 1}번 차 · ${entry.vehicle.label}`,
          tone: 'guide',
          dotColor: palette.cab,
          position: above(entry.truck.cab),
        });
      }
    } else {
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

interface ToolbarLayout {
  singleRow: boolean;
  floating: boolean;
  bottomInset: number;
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
  const [toolbarLayout, setToolbarLayout] = useState<ToolbarLayout>({
    singleRow: false,
    floating: false,
    bottomInset: 0,
  });
  const viewportRef = useRef<HTMLDivElement>(null);
  const toolbarWrapperRef = useRef<HTMLDivElement>(null);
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
  const labels = useMemo(
    () => buildLabels(model, selected, theme),
    [model, selected, theme]
  );
  const isLoad = model.kind === 'load';

  useEffect(() => {
    if (failed) return;
    const viewport = viewportRef.current;
    if (!viewport) return;

    const mq = window.matchMedia(LG_QUERY);
    let rafId: number | null = null;

    const measure = () => {
      rafId = null;
      const width = viewport.clientWidth;
      const height = viewport.clientHeight;
      if (width <= 0 || height <= 0) return;

      const rootFontSize =
        Number.parseFloat(
          getComputedStyle(document.documentElement).fontSize
        ) || 16;
      const singleRowMinPx = (isLoad ? 28.5 : 25) * rootFontSize;
      const singleRow = width >= singleRowMinPx;
      setToolbarLayout(prev => {
        const floating =
          mq.matches &&
          singleRow &&
          (prev.floating
            ? height >= 18 * rootFontSize
            : height >= 15.5 * rootFontSize);
        const bottomInset = floating
          ? Math.ceil(toolbarWrapperRef.current?.offsetHeight ?? 0)
          : 0;
        return prev.singleRow === singleRow &&
          prev.floating === floating &&
          prev.bottomInset === bottomInset
          ? prev
          : { singleRow, floating, bottomInset };
      });
    };

    const schedule = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(measure);
    };

    const observer = new ResizeObserver(schedule);
    observer.observe(viewport);
    if (toolbarWrapperRef.current) {
      observer.observe(toolbarWrapperRef.current);
    }
    mq.addEventListener('change', schedule);
    measure();

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      observer.disconnect();
      mq.removeEventListener('change', schedule);
    };
  }, [failed, isLoad]);

  if (failed) {
    return (
      <p className="text-muted-foreground grid min-h-[15rem] place-items-center p-6 text-sm break-keep xl:flex-1">
        이 기기에서 3D 화면을 표시하지 못했어요.
      </p>
    );
  }

  const description =
    model.kind === 'load'
      ? model.mode === 'all'
        ? `차량 ${model.trucks.length}대 전체 적재 장면. 실은 짐 ${model.placed.length}개, 차량 밖에 남은 짐 ${model.unplaced.length}개`
        : `${model.slotCount > 1 && typeof model.slot === 'number' ? `${model.slot + 1}번째 차량 · ` : ''}${model.vehicle.label} 적재 장면. 실은 짐 ${model.placed.length}개, 차량 밖에 남은 짐 ${model.unplaced.length}개`
      : `차량 없이 바닥에 펼친 짐 ${model.placed.length}개`;

  const divider = toolbarLayout.singleRow ? (
    <span
      aria-hidden="true"
      className="mx-0.5 h-6 w-px shrink-0 self-center bg-hairline-soft"
    />
  ) : null;

  return (
    <div className="relative flex flex-col xl:min-h-0 xl:flex-1">
      <div
        ref={viewportRef}
        data-testid="truck-scene-viewport"
        className="relative h-[clamp(15rem,40dvh,24rem)] min-h-[15rem] w-full overflow-hidden lg:h-[clamp(22rem,48dvh,32rem)] xl:h-auto xl:min-h-[15rem] xl:flex-1"
      >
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
              bottomInset={toolbarLayout.bottomInset}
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
              {label.dotColor ? (
                <span
                  aria-hidden="true"
                  className="mr-1.5 inline-block size-2 rounded-full align-middle"
                  style={{ backgroundColor: label.dotColor }}
                />
              ) : null}
              {label.text}
            </span>
          ))}
        </div>
      </div>

      <div
        ref={toolbarWrapperRef}
        className={
          toolbarLayout.floating
            ? 'pointer-events-none absolute inset-x-0 bottom-0 flex justify-center px-3 pt-2 pb-3 *:pointer-events-auto'
            : 'flex justify-center p-2'
        }
      >
        <div
          role="group"
          aria-label="3D 화면 조작"
          className={cn(
            'border-hairline bg-canvas/95 shadow-card gap-0.5 rounded-xl border p-1',
            toolbarLayout.singleRow
              ? 'inline-flex w-auto items-center'
              : 'grid w-full grid-cols-4'
          )}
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
          {divider}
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
          {isLoad ? (
            <>
              {divider}
              <SceneButton
                label="외벽 표시"
                text="외벽"
                icon={<Box />}
                pressed={showWalls}
                onClick={() => setShowWalls(value => !value)}
              />
            </>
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
