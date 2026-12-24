'use client';

import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type Ref,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  Canvas,
  extend,
  useFrame,
  useThree,
  type ThreeEvent,
} from '@react-three/fiber';
import {
  Color,
  DoubleSide,
  Matrix4,
  Vector3,
  type BufferAttribute,
  type Group,
  type InstancedMesh,
  type MeshBasicMaterial,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';

import {
  CameraRig,
  prefersReducedMotion,
  type CameraRigHandle,
} from './CameraRig.tsx';
import { CARGO_MOVE_MS, CargoMotion, type CargoView } from './cargo-layout.ts';
import type { ShapeTone } from './item-shape.ts';
import {
  getTruckPalette,
  groupInstances,
  type FloorScene,
  type InstanceGroup,
  type SceneBox,
  type SceneModel,
  type SceneTruck,
  type SceneUnit,
  type TruckBody,
  type Vector,
} from './scene-model.ts';
import { buildTruckGeometry, type TruckColors } from './truck-geometry.ts';
import type { TruckPart, TruckWheel } from './truck-shape.ts';
import type { SceneTheme } from './use-scene-theme.ts';

const RoundedBox = extend(RoundedBoxGeometry);
const FatLines = extend(LineSegments2);
const FatLinesGeometry = extend(LineSegmentsGeometry);
const FatLinesMaterial = extend(LineMaterial);

export type LoadScene = Extract<SceneModel, { kind: 'load' }>;

export interface SceneLabel {
  id: string;
  position: Vector;
  /** 이 짐이 움직이면 라벨도 따라간다. */
  unitId?: string;
  /** 짐을 옮기는 동안에도 보인다. */
  showsWhileMoving?: boolean;
  /** 겹쳐서 숨기면 생략한 수로 센다. */
  countsWhenHidden?: boolean;
}

/** 배열 앞의 라벨이 우선한다. 겹치는 뒤쪽 라벨은 숨긴다. */
export type LabelElements = RefObject<Map<string, HTMLElement>>;

const MAX_PIXEL_RATIO = 2;
/** 이보다 많이 움직였으면 누른 것이 아니라 돌린 것이다(px). */
const MAX_CLICK_MOVE = 6;
const CARGO_TARGET = { isCargo: true };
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

/** 겹친 대상 사이를 오가도 커서가 깜박이지 않게 올라가 있는 대상을 모아 본다. */
class HoverCursor {
  private readonly hovered = new Set<string>();

  set(canvas: HTMLElement, key: string, on: boolean) {
    if (on) this.hovered.add(key);
    else this.hovered.delete(key);
    canvas.style.setProperty('cursor', this.hovered.size > 0 ? 'pointer' : '');
  }

  clear(canvas: HTMLElement, prefix: string) {
    for (const key of [...this.hovered]) {
      if (key.startsWith(prefix)) this.set(canvas, key, false);
    }
  }
}

function InstancedBoxes({
  group,
  theme,
  motion,
}: {
  group: InstanceGroup;
  theme: SceneTheme;
  motion: CargoMotion;
}) {
  const mesh = useRef<InstancedMesh>(null);
  const invalidate = useThree(state => state.invalidate);
  const { size, instances } = group;

  useLayoutEffect(() => {
    if (!mesh.current) return;
    const color = new Color();
    instances.forEach(({ tone, colorIndex, shade }, index) => {
      color
        .set(theme.items[colorIndex % theme.items.length])
        .offsetHSL(0, 0, TONE_LIGHTNESS[tone] - shade * 0.055);
      mesh.current?.setColorAt(index, color);
    });
    if (mesh.current.instanceColor) {
      mesh.current.instanceColor.needsUpdate = true;
    }
    invalidate();
  }, [instances, invalidate, theme]);

  useLayoutEffect(() => {
    const matrix = new Matrix4();
    const place = () => {
      if (!mesh.current) return;
      let unitId: string | null = null;
      let offset: Vector = [0, 0, 0];
      instances.forEach((instance, index) => {
        // 한 짐의 부품은 이어서 나오므로 이동량을 한 번만 구한다.
        if (instance.unitId !== unitId) {
          unitId = instance.unitId;
          offset = motion.offsetOf(unitId);
        }
        const { center, size: boxSize } = instance.box;
        if (size) matrix.identity();
        else matrix.makeScale(...insetSize(boxSize));
        matrix.setPosition(...shifted(center, offset));
        mesh.current?.setMatrixAt(index, matrix);
      });
      mesh.current.instanceMatrix.needsUpdate = true;
      mesh.current.computeBoundingSphere();
    };
    place();
    invalidate();
    return motion.subscribe(place);
  }, [instances, invalidate, motion, size]);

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

function shifted(point: Vector, offset: Vector): Vector {
  return [point[0] + offset[0], point[1] + offset[1], point[2] + offset[2]];
}

function insetSize(size: Vector): Vector {
  return size.map(value => Math.max(value - INSET, value * 0.8)) as Vector;
}

/** 맞닿은 상자끼리 구분되게 포장 경계를 얇은 선으로 그린다. */
function UnitEdges({
  units,
  color,
  motion,
}: {
  units: SceneUnit[];
  color: string;
  motion: CargoMotion;
}) {
  const attribute = useRef<BufferAttribute>(null);
  const positions = useMemo(
    () => new Float32Array(units.flatMap(unit => boxEdges(unit.box))),
    [units]
  );

  useLayoutEffect(() => {
    const place = () => {
      if (!attribute.current) return;
      let index = 0;
      for (const { unitId, box } of units) {
        const center = shifted(box.center, motion.offsetOf(unitId));
        const edges = boxEdges({ center, size: box.size });
        attribute.current.array.set(edges, index);
        index += edges.length;
      }
      attribute.current.needsUpdate = true;
    };
    place();
    return motion.subscribe(place);
  }, [motion, positions, units]);

  return (
    <lineSegments key={positions.length} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute
          ref={attribute}
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <lineBasicMaterial color={color} transparent opacity={0.28} />
    </lineSegments>
  );
}

/** 보이지 않는 포장 경계로 선택한다. 의자 다리 사이를 눌러도 의자가 선택된다. */
function PickTargets({
  units,
  motion,
  cursor,
  onSelect,
}: {
  units: SceneUnit[];
  motion: CargoMotion;
  cursor: HoverCursor;
  onSelect: (unitId: string) => void;
}) {
  const mesh = useRef<InstancedMesh>(null);
  const canvas = useThree(state => state.gl.domElement);

  useLayoutEffect(() => {
    const matrix = new Matrix4();
    const place = () => {
      units.forEach(({ unitId, box }, index) => {
        matrix
          .makeScale(...box.size)
          .setPosition(...shifted(box.center, motion.offsetOf(unitId)));
        mesh.current?.setMatrixAt(index, matrix);
      });
      mesh.current?.computeBoundingSphere();
    };
    place();
    return motion.subscribe(place);
  }, [motion, units]);

  useEffect(() => () => cursor.clear(canvas, 'unit:'), [canvas, cursor]);

  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, units.length]}
      visible={false}
      userData={CARGO_TARGET}
      onPointerOver={event =>
        cursor.set(canvas, `unit:${event.instanceId}`, true)
      }
      onPointerOut={event =>
        cursor.set(canvas, `unit:${event.instanceId}`, false)
      }
      onClick={(event: ThreeEvent<MouseEvent>) => {
        event.stopPropagation();
        // 돌리다가 손을 뗀 것은 선택이 아니다.
        if (event.delta > MAX_CLICK_MOVE || event.instanceId === undefined)
          return;
        const unit = units[event.instanceId];
        if (unit) onSelect(unit.unitId);
      }}
    >
      <boxGeometry />
      <meshBasicMaterial />
    </instancedMesh>
  );
}

/**
 * 차를 누르는 보이지 않는 영역. 운전석·차대·바퀴는 가까운 쪽이 먼저 받고,
 * 적재함 안쪽은 같은 시선에 짐이 없을 때만 차를 누른 것으로 본다.
 */
function TruckTarget({
  slot,
  truck,
  cursor,
  onToggle,
}: {
  slot: number;
  truck: TruckBody;
  cursor: HoverCursor;
  onToggle: (slot: number) => void;
}) {
  const canvas = useThree(state => state.gl.domElement);
  const key = `truck:${slot}:`;

  useEffect(() => () => cursor.clear(canvas, key), [canvas, cursor, key]);

  const handleClick = (event: ThreeEvent<MouseEvent>, isInside: boolean) => {
    const seesCargo = event.intersections.some(
      ({ object }) => object.userData.isCargo
    );
    if (isInside && seesCargo) return;
    event.stopPropagation();
    if (event.delta <= MAX_CLICK_MOVE) onToggle(slot);
  };
  const body: SceneBox[] = [
    truck.cab,
    truck.chassis,
    truck.floor,
    ...truck.wheels.map(({ center, radius, width }) => ({
      center,
      size: [radius * 2, radius * 2, width] as Vector,
    })),
  ];

  return [...body, truck.cargo].map((box, index) => {
    const isInside = index === body.length;
    return (
      <mesh
        key={index}
        position={box.center}
        visible={false}
        onPointerOver={() => cursor.set(canvas, `${key}${index}`, true)}
        onPointerOut={() => cursor.set(canvas, `${key}${index}`, false)}
        onClick={event => handleClick(event, isInside)}
      >
        <boxGeometry args={box.size} />
        <meshBasicMaterial />
      </mesh>
    );
  });
}

/** 꺼낸 짐이 놓이는 바닥. 짐이 나오는 만큼 짙어진다. */
function CargoFloor({
  box,
  color,
  motion,
}: {
  box: SceneBox;
  color: string;
  motion: CargoMotion;
}) {
  const material = useRef<MeshBasicMaterial>(null);

  useLayoutEffect(() => {
    const fade = () =>
      material.current?.setValues({ opacity: motion.progress });
    fade();
    return motion.subscribe(fade);
  }, [motion]);

  return (
    <mesh position={box.center}>
      <boxGeometry args={box.size} />
      <meshBasicMaterial
        ref={material}
        color={color}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}

/** 선택 테두리가 짐을 따라가게 한다. */
function FollowUnit({
  unitId,
  motion,
  children,
}: {
  unitId: string;
  motion: CargoMotion;
  children: ReactNode;
}) {
  const group = useRef<Group>(null);

  useLayoutEffect(() => {
    const place = () => group.current?.position.set(...motion.offsetOf(unitId));
    place();
    return motion.subscribe(place);
  }, [motion, unitId]);

  return <group ref={group}>{children}</group>;
}

/** 전환 하나를 한 프레임씩 진행한다. 움직일 때만 다음 프레임을 요청한다. */
function CargoDriver({
  cargo,
  motion,
  onSettled,
}: {
  cargo: CargoView | null;
  motion: CargoMotion;
  onSettled: (view: CargoView) => void;
}) {
  const invalidate = useThree(state => state.invalidate);
  const lastFrameAt = useRef<number | null>(null);

  useLayoutEffect(() => {
    motion.show(cargo);
    lastFrameAt.current = null;
    invalidate();
  }, [cargo, invalidate, motion]);

  useFrame(() => {
    if (!cargo || !motion.moving) return;
    const now = performance.now();
    motion.advance(
      prefersReducedMotion()
        ? CARGO_MOVE_MS
        : now - (lastFrameAt.current ?? now)
    );
    lastFrameAt.current = now;
    if (motion.moving) invalidate();
    else onSettled(cargo);
  });

  return null;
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
  motion,
}: {
  box: SceneBox;
  color: string;
  opacity: number;
  motion: CargoMotion;
}) {
  const material = useRef<MeshBasicMaterial>(null);

  // 짐을 꺼내면 빈 적재함 안이 보이게 외벽을 옅게 한다.
  useLayoutEffect(() => {
    const fade = () =>
      material.current?.setValues({
        opacity: opacity * (1 - 0.6 * motion.progress),
      });
    fade();
    return motion.subscribe(fade);
  }, [motion, opacity]);

  return (
    <mesh position={box.center} renderOrder={2}>
      <boxGeometry args={box.size} />
      <meshBasicMaterial
        ref={material}
        color={color}
        transparent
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

/** 차체 색은 등급과 상관없이 같다. 등급은 모양과 띠 색으로 구분한다. */
const TRUCK_COLORS: Record<
  'light' | 'dark',
  Omit<TruckColors, 'accent' | 'chassis'>
> = {
  light: {
    body: '#e9e7e1',
    dark: '#34383b',
    glass: '#41535c',
    metal: '#b7bdc0',
    lamp: '#fffbe9',
    amber: '#e8902f',
    red: '#c23a2d',
    tire: '#2a2724',
  },
  dark: {
    body: '#cfcabf',
    dark: '#4b5053',
    glass: '#33434b',
    metal: '#8d9498',
    lamp: '#fff3c9',
    amber: '#d9822a',
    red: '#b93a2e',
    tire: '#51463c',
  },
};
const NO_WHEELS: TruckWheel[] = [];

function TruckMesh({
  parts,
  wheels = NO_WHEELS,
  origin,
  colors,
}: {
  parts: TruckPart[];
  wheels?: TruckWheel[];
  origin: Vector;
  colors: TruckColors;
}) {
  const invalidate = useThree(state => state.invalidate);
  const geometry = useMemo(
    () => buildTruckGeometry(parts, wheels, colors),
    [colors, parts, wheels]
  );

  useEffect(() => {
    invalidate();
    return () => geometry.dispose();
  }, [geometry, invalidate]);

  return (
    <mesh position={origin} geometry={geometry}>
      <meshLambertMaterial vertexColors />
    </mesh>
  );
}

function Truck({
  vehicleId,
  truck,
  theme,
  showWalls,
  motion,
}: {
  vehicleId: string;
  truck: TruckBody;
  theme: SceneTheme;
  showWalls: boolean;
  motion: CargoMotion;
}) {
  const palette = getTruckPalette(vehicleId, theme.dark, theme);
  const colors = useMemo(
    () => ({
      ...TRUCK_COLORS[theme.dark ? 'dark' : 'light'],
      accent: palette.cab,
      chassis: palette.chassis,
    }),
    [palette, theme.dark]
  );
  return (
    <group>
      <SolidBox box={truck.floor} color={palette.floor} />
      <FloorLines floor={truck.floor} color={theme.ink} />
      <TruckMesh
        parts={truck.shape.body}
        wheels={truck.shape.wheels}
        origin={truck.origin}
        colors={colors}
      />
      {showWalls && (
        <TruckMesh
          parts={truck.shape.shell}
          origin={truck.origin}
          colors={colors}
        />
      )}
      <BoxOutline box={truck.cargo} color={theme.ink} width={1.25} />
      <BoxOutline box={truck.door} color={theme.ink} width={3} />
      {showWalls && (
        <>
          <GlassBox
            box={truck.cargo}
            color={palette.wall}
            opacity={0.18}
            motion={motion}
          />
          {truck.doorLeaves.map(leaf => (
            <GlassBox
              key={leaf.center.join()}
              box={leaf}
              color={palette.wall}
              opacity={0.42}
              motion={motion}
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
  motion,
  topInset,
  bottomInset,
  onHiddenLabels,
  onFailure,
}: {
  labels: SceneLabel[];
  labelElements: LabelElements;
  motion: CargoMotion;
  topInset: number;
  bottomInset: number;
  onHiddenLabels: (count: number) => void;
  onFailure: () => void;
}) {
  const gl = useThree(state => state.gl);
  const invalidate = useThree(state => state.invalidate);
  const point = useRef(new Vector3());
  const hiddenCount = useRef(0);

  useEffect(() => {
    const canvas = gl.domElement;
    const handleLost = () => onFailure();
    // 정리할 때 먼저 떼므로 화면을 떠나며 버리는 컨텍스트는 손실로 보지 않는다.
    canvas.addEventListener('webglcontextlost', handleLost);
    return () => {
      canvas.removeEventListener('webglcontextlost', handleLost);
    };
  }, [gl, onFailure]);

  useLayoutEffect(
    () => invalidate(),
    [bottomInset, invalidate, labels, topInset]
  );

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
    let hidden = 0;
    for (const label of labels) {
      const { id, position, unitId } = label;
      const element = labelElements.current.get(id);
      if (!element) continue;
      if (motion.moving && !label.showsWhileMoving) {
        element.style.opacity = '0';
        continue;
      }
      const anchor = unitId
        ? shifted(position, motion.offsetOf(unitId))
        : position;
      const { x, y } = point.current.set(...anchor).project(camera);
      const { offsetWidth: width, offsetHeight: height } = element;
      const clamp = (value: number, max: number, min = 4) =>
        Math.round(Math.min(Math.max(value, min), Math.max(max - 4, min)));
      const left = clamp(
        ((x + 1) / 2) * size.width - width / 2,
        size.width - width
      );
      const top = clamp(
        ((1 - y) / 2) * size.height - height - 4,
        safeBottom - height,
        topInset + 4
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
      else if (label.countsWhenHidden) hidden += 1;
    }
    if (!motion.moving && hidden !== hiddenCount.current) {
      hiddenCount.current = hidden;
      onHiddenLabels(hidden);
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
  topInset: number;
  bottomInset: number;
  /** 짐을 꺼냈거나 다시 싣는 중인 차. 이 차만 그린다. */
  cargo: CargoView | null;
  /** 누를 수 있는 차. 짐이 없거나 다시 계산하는 중이면 비어 있다. */
  toggleSlots: number[];
  onToggleCargo: (slot: number) => void;
  onCargoSettled: (view: CargoView) => void;
  onHiddenLabels: (count: number) => void;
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
  topInset,
  bottomInset,
  cargo,
  toggleSlots,
  onToggleCargo,
  onCargoSettled,
  onHiddenLabels,
  onSelect,
  onFailure,
}: TruckCanvasProps) {
  const [motion] = useState(() => new CargoMotion());
  const [cursor] = useState(() => new HoverCursor());
  const cargoSlot = cargo?.layout.slot ?? null;
  const trucks = useMemo<SceneTruck[]>(
    () =>
      model.kind === 'load'
        ? model.trucks.filter(
            ({ slot }) => cargoSlot === null || slot === cargoSlot
          )
        : [],
    [cargoSlot, model]
  );
  const units = useMemo(
    () =>
      model.kind === 'load'
        ? [...trucks.flatMap(({ placed }) => placed), ...model.outside]
        : model.placed,
    [model, trucks]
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
      {/* 아래 요소가 모두 이번 전환을 읽도록 맨 앞에 둔다. */}
      <CargoDriver cargo={cargo} motion={motion} onSettled={onCargoSettled} />
      {model.kind === 'load' ? (
        trucks.map(entry => (
          <Fragment key={entry.slot}>
            <Truck
              vehicleId={entry.vehicle.id}
              truck={entry.truck}
              theme={theme}
              showWalls={showWalls}
              motion={motion}
            />
            {toggleSlots.includes(entry.slot) && (
              <TruckTarget
                slot={entry.slot}
                truck={entry.truck}
                cursor={cursor}
                onToggle={onToggleCargo}
              />
            )}
          </Fragment>
        ))
      ) : (
        <>
          <SolidBox box={model.floor} color={theme.floor} />
          <FloorLines floor={model.floor} color={theme.ink} />
        </>
      )}
      {cargo && (
        <CargoFloor
          box={cargo.layout.floor}
          color={theme.floor}
          motion={motion}
        />
      )}
      {groups.map(group => (
        <InstancedBoxes
          key={`${group.size?.join() ?? 'mixed'}:${group.instances.length}`}
          group={group}
          theme={theme}
          motion={motion}
        />
      ))}
      <UnitEdges
        units={boxUnits}
        color={theme.dark ? '#14100d' : theme.ink}
        motion={motion}
      />
      <PickTargets
        key={units.length}
        units={units}
        motion={motion}
        cursor={cursor}
        onSelect={onSelect}
      />
      {selected && (
        <FollowUnit unitId={selected.unitId} motion={motion}>
          <BoxOutline
            box={selected.box}
            color={theme.primary}
            width={3}
            onTop
          />
        </FollowUnit>
      )}
      <CameraRig
        ref={cameraRef}
        bounds={model.bounds}
        cargoBounds={cargo?.open ? cargo.layout.bounds : null}
        motion={motion}
        topInset={topInset}
        bottomInset={bottomInset}
      />
      <RenderLoop
        labels={labels}
        labelElements={labelElements}
        motion={motion}
        topInset={topInset}
        bottomInset={bottomInset}
        onHiddenLabels={onHiddenLabels}
        onFailure={onFailure}
      />
    </Canvas>
  );
}
