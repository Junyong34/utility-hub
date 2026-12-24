'use client';

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type Ref,
  type RefObject,
} from 'react';
import {
  Canvas,
  extend,
  useFrame,
  useThree,
  type ThreeEvent,
} from '@react-three/fiber';
import { Color, DoubleSide, Matrix4, Vector3, type InstancedMesh } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';

import { CameraRig, type CameraRigHandle } from './CameraRig.tsx';
import type { ShapeTone } from './item-shape.ts';
import {
  getTruckPalette,
  groupInstances,
  type FloorScene,
  type InstanceGroup,
  type SceneBox,
  type SceneModel,
  type SceneUnit,
  type TruckBody,
  type Vector,
} from './scene-model.ts';
import type { SceneTheme } from './use-scene-theme.ts';

const RoundedBox = extend(RoundedBoxGeometry);
const FatLines = extend(LineSegments2);
const FatLinesGeometry = extend(LineSegmentsGeometry);
const FatLinesMaterial = extend(LineMaterial);

export type LoadScene = Extract<SceneModel, { kind: 'load' }>;

export interface SceneLabel {
  id: string;
  position: Vector;
}

/** 배열 앞의 라벨이 우선한다. 겹치는 뒤쪽 라벨은 숨긴다. */
export type LabelElements = RefObject<Map<string, HTMLElement>>;

const MAX_PIXEL_RATIO = 2;
const CORNER_RADIUS = 0.025;
/** 맞닿은 짐의 면이 겹쳐 깜박이지 않게 안쪽으로 줄이는 폭. */
const INSET = 0.006;
const TONE_LIGHTNESS: Record<ShapeTone, number> = {
  main: 0,
  light: 0.1,
  dark: -0.24,
};

const EDGE_PAIRS = [0, 1, 2].flatMap(axis =>
  [0, 1, 2, 3].map(index => {
    const [a, b] = [0, 1, 2].filter(other => other !== axis);
    const start: Vector = [0, 0, 0];
    start[a] = index & 1 ? 0.5 : -0.5;
    start[b] = index & 2 ? 0.5 : -0.5;
    start[axis] = -0.5;
    const end: Vector = [...start];
    end[axis] = 0.5;
    return [start, end];
  })
);

function boxEdges({ center, size }: SceneBox): number[] {
  return EDGE_PAIRS.flat().flatMap(point =>
    point.map((value, axis) => center[axis] + value * size[axis])
  );
}

function BoxOutline({
  box,
  color,
  width,
  onTop = false,
}: {
  box: SceneBox;
  color: string;
  width: number;
  onTop?: boolean;
}) {
  const geometry = useRef<LineSegmentsGeometry>(null);
  const invalidate = useThree(state => state.invalidate);

  useLayoutEffect(() => {
    geometry.current?.setPositions(boxEdges(box));
    invalidate();
  }, [box, invalidate]);

  return (
    <FatLines renderOrder={onTop ? 10 : 1} frustumCulled={false}>
      <FatLinesGeometry ref={geometry} />
      <FatLinesMaterial
        color={color}
        linewidth={width}
        depthTest={!onTop}
        transparent
      />
    </FatLines>
  );
}

function InstancedBoxes({
  group,
  theme,
}: {
  group: InstanceGroup;
  theme: SceneTheme;
}) {
  const mesh = useRef<InstancedMesh>(null);
  const invalidate = useThree(state => state.invalidate);
  const { size, instances } = group;

  useLayoutEffect(() => {
    if (!mesh.current) return;
    const matrix = new Matrix4();
    const color = new Color();
    instances.forEach(({ box, tone, colorIndex, shade }, index) => {
      if (size) matrix.makeTranslation(...box.center);
      else {
        matrix.makeScale(...insetSize(box.size));
        matrix.setPosition(...box.center);
      }
      color
        .set(theme.items[colorIndex % theme.items.length])
        .offsetHSL(0, 0, TONE_LIGHTNESS[tone] - shade * 0.055);
      mesh.current?.setMatrixAt(index, matrix);
      mesh.current?.setColorAt(index, color);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) {
      mesh.current.instanceColor.needsUpdate = true;
    }
    mesh.current.computeBoundingSphere();
    invalidate();
  }, [instances, invalidate, size, theme]);

  const inner = size ? insetSize(size) : null;
  const canRound = inner && Math.min(...inner) > CORNER_RADIUS * 2.5;

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, instances.length]}>
      {canRound ? (
        <RoundedBox args={[...inner, 1, CORNER_RADIUS]} />
      ) : (
        <boxGeometry args={inner ?? [1, 1, 1]} />
      )}
      <meshLambertMaterial />
    </instancedMesh>
  );
}

function insetSize(size: Vector): Vector {
  return size.map(value => Math.max(value - INSET, value * 0.8)) as Vector;
}

/** 맞닿은 상자끼리 구분되게 포장 경계를 얇은 선으로 그린다. */
function UnitEdges({ units, color }: { units: SceneUnit[]; color: string }) {
  const positions = useMemo(
    () => new Float32Array(units.flatMap(unit => boxEdges(unit.box))),
    [units]
  );
  return (
    <lineSegments key={positions.length} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <lineBasicMaterial color={color} transparent opacity={0.28} />
    </lineSegments>
  );
}

/** 보이지 않는 포장 경계로 선택한다. 의자 다리 사이를 눌러도 의자가 선택된다. */
function PickTargets({
  units,
  onSelect,
}: {
  units: SceneUnit[];
  onSelect: (unitId: string) => void;
}) {
  const mesh = useRef<InstancedMesh>(null);
  const canvas = useThree(state => state.gl.domElement);

  useLayoutEffect(() => {
    const matrix = new Matrix4();
    units.forEach(({ box }, index) => {
      matrix.makeScale(...box.size).setPosition(...box.center);
      mesh.current?.setMatrixAt(index, matrix);
    });
    mesh.current?.computeBoundingSphere();
  }, [units]);

  const setCursor = (cursor: string) => {
    canvas.style.setProperty('cursor', cursor);
  };

  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, units.length]}
      visible={false}
      onPointerOver={() => setCursor('pointer')}
      onPointerOut={() => setCursor('')}
      onClick={(event: ThreeEvent<MouseEvent>) => {
        event.stopPropagation();
        // 돌리다가 손을 뗀 것은 선택이 아니다.
        if (event.delta > 6 || event.instanceId === undefined) return;
        const unit = units[event.instanceId];
        if (unit) onSelect(unit.unitId);
      }}
    >
      <boxGeometry />
      <meshBasicMaterial />
    </instancedMesh>
  );
}

function SolidBox({ box, color }: { box: SceneBox; color: string }) {
  return (
    <mesh position={box.center}>
      <boxGeometry args={box.size} />
      <meshLambertMaterial color={color} />
    </mesh>
  );
}

function GlassBox({
  box,
  color,
  opacity,
}: {
  box: SceneBox;
  color: string;
  opacity: number;
}) {
  return (
    <mesh position={box.center} renderOrder={2}>
      <boxGeometry args={box.size} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={opacity}
        depthWrite={false}
        side={DoubleSide}
      />
    </mesh>
  );
}

function FloorLines({ floor, color }: { floor: SceneBox; color: string }) {
  const positions = useMemo(() => {
    const [length, height, width] = floor.size;
    const minX = floor.center[0] - length / 2;
    const minZ = floor.center[2] - width / 2;
    const maxZ = floor.center[2] + width / 2;
    const y = floor.center[1] + height / 2 + 0.004;
    const points: number[] = [];
    for (let x = 0.5; x < length - 0.05; x += 0.5) {
      points.push(minX + x, y, minZ, minX + x, y, maxZ);
    }
    return new Float32Array(points);
  }, [floor]);
  return (
    <lineSegments key={positions.length}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <lineBasicMaterial color={color} transparent opacity={0.3} />
    </lineSegments>
  );
}

function Truck({
  vehicleId,
  truck,
  theme,
  showWalls,
}: {
  vehicleId: string;
  truck: TruckBody;
  theme: SceneTheme;
  showWalls: boolean;
}) {
  const palette = getTruckPalette(vehicleId, theme.dark, theme);
  return (
    <group>
      <SolidBox box={truck.floor} color={palette.floor} />
      <FloorLines floor={truck.floor} color={theme.ink} />
      <SolidBox box={truck.chassis} color={palette.chassis} />
      <mesh position={truck.cab.center}>
        <RoundedBox
          args={[...truck.cab.size, 3, Math.min(...truck.cab.size) * 0.12]}
        />
        <meshLambertMaterial color={palette.cab} />
      </mesh>
      <SolidBox box={truck.windshield} color={theme.glass} />
      <SolidBox box={truck.sideWindow} color={theme.glass} />
      <SolidBox box={truck.bumper} color={palette.chassis} />
      {truck.wheels.map(({ center, radius, width }) => (
        <mesh
          key={center.join()}
          position={center}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry args={[radius, radius, width, 24]} />
          <meshLambertMaterial color={theme.dark ? '#5b4c3d' : '#3b2d25'} />
        </mesh>
      ))}
      <BoxOutline box={truck.cargo} color={theme.ink} width={1.25} />
      <BoxOutline box={truck.door} color={theme.ink} width={3} />
      {showWalls && (
        <>
          <GlassBox box={truck.cargo} color={palette.wall} opacity={0.18} />
          {truck.doorLeaves.map(leaf => (
            <GlassBox
              key={leaf.center.join()}
              box={leaf}
              color={palette.wall}
              opacity={0.42}
            />
          ))}
        </>
      )}
    </group>
  );
}

/** 렌더링과 라벨 위치 갱신을 함께 맡는다. 요청이 있을 때만 실행된다. */
function RenderLoop({
  labels,
  labelElements,
  bottomInset,
  onFailure,
}: {
  labels: SceneLabel[];
  labelElements: LabelElements;
  bottomInset: number;
  onFailure: () => void;
}) {
  const gl = useThree(state => state.gl);
  const invalidate = useThree(state => state.invalidate);
  const point = useRef(new Vector3());

  useEffect(() => {
    const canvas = gl.domElement;
    const handleLost = () => onFailure();
    // 정리할 때 먼저 떼므로 화면을 떠나며 버리는 컨텍스트는 손실로 보지 않는다.
    canvas.addEventListener('webglcontextlost', handleLost);
    return () => {
      canvas.removeEventListener('webglcontextlost', handleLost);
    };
  }, [gl, onFailure]);

  useLayoutEffect(() => invalidate(), [bottomInset, invalidate, labels]);

  // 우선순위 1을 주면 fiber의 자동 렌더링이 꺼져 렌더링 오류를 직접 잡을 수 있다.
  useFrame(({ gl: renderer, scene, camera, size }) => {
    try {
      renderer.render(scene, camera);
    } catch {
      onFailure();
      return;
    }

    const shown: {
      left: number;
      top: number;
      right: number;
      bottom: number;
    }[] = [];
    const safeBottom = Math.max(size.height - bottomInset, 4);
    for (const { id, position } of labels) {
      const element = labelElements.current.get(id);
      if (!element) continue;
      const { x, y } = point.current.set(...position).project(camera);
      const { offsetWidth: width, offsetHeight: height } = element;
      const clamp = (value: number, max: number) =>
        Math.round(Math.min(Math.max(value, 4), Math.max(max - 4, 4)));
      const left = clamp(
        ((x + 1) / 2) * size.width - width / 2,
        size.width - width
      );
      const top = clamp(
        ((1 - y) / 2) * size.height - height - 4,
        safeBottom - height
      );
      const rect = { left, top, right: left + width, bottom: top + height };
      const overlaps = shown.some(
        other =>
          rect.left < other.right + 2 &&
          rect.right > other.left - 2 &&
          rect.top < other.bottom + 2 &&
          rect.bottom > other.top - 2
      );
      element.style.transform = `translate(${left}px, ${top}px)`;
      element.style.opacity = overlaps ? '0' : '1';
      if (!overlaps) shown.push(rect);
    }
  }, 1);

  return null;
}

export interface TruckCanvasProps {
  model: LoadScene | FloorScene;
  selected: SceneUnit | null;
  theme: SceneTheme;
  showWalls: boolean;
  labels: SceneLabel[];
  labelElements: LabelElements;
  cameraRef: Ref<CameraRigHandle>;
  bottomInset: number;
  onSelect: (unitId: string | null) => void;
  onFailure: () => void;
}

const RENDERER_OPTIONS = { powerPreference: 'default' } as const;
const CAMERA_OPTIONS = { fov: 35 };

export function TruckCanvas({
  model,
  selected,
  theme,
  showWalls,
  labels,
  labelElements,
  cameraRef,
  bottomInset,
  onSelect,
  onFailure,
}: TruckCanvasProps) {
  const units = useMemo(
    () =>
      model.kind === 'load'
        ? [...model.placed, ...model.outside]
        : model.placed,
    [model]
  );
  const groups = useMemo(() => groupInstances(units), [units]);
  const boxUnits = useMemo(
    () =>
      units.filter(unit => unit.shape === 'crate' || unit.shape === 'carton'),
    [units]
  );

  return (
    <Canvas
      flat
      frameloop="demand"
      dpr={[1, MAX_PIXEL_RATIO]}
      gl={RENDERER_OPTIONS}
      camera={CAMERA_OPTIONS}
      onCreated={({ gl }) => {
        gl.debug.onShaderError = onFailure;
      }}
      onPointerMissed={() => onSelect(null)}
    >
      <ambientLight intensity={theme.dark ? 1.5 : 1.9} />
      <directionalLight position={[3, 6, 5]} intensity={1.7} />
      <directionalLight position={[6, 2, -2]} intensity={0.5} />
      {model.kind === 'load' ? (
        model.trucks.map(entry => (
          <Truck
            key={entry.slot}
            vehicleId={entry.vehicle.id}
            truck={entry.truck}
            theme={theme}
            showWalls={showWalls}
          />
        ))
      ) : (
        <>
          <SolidBox box={model.floor} color={theme.floor} />
          <FloorLines floor={model.floor} color={theme.ink} />
        </>
      )}
      {groups.map(group => (
        <InstancedBoxes
          key={`${group.size?.join() ?? 'mixed'}:${group.instances.length}`}
          group={group}
          theme={theme}
        />
      ))}
      <UnitEdges units={boxUnits} color={theme.dark ? '#14100d' : theme.ink} />
      <PickTargets key={units.length} units={units} onSelect={onSelect} />
      {selected && (
        <BoxOutline box={selected.box} color={theme.primary} width={3} onTop />
      )}
      <CameraRig
        ref={cameraRef}
        bounds={model.bounds}
        bottomInset={bottomInset}
      />
      <RenderLoop
        labels={labels}
        labelElements={labelElements}
        bottomInset={bottomInset}
        onFailure={onFailure}
      />
    </Canvas>
  );
}
