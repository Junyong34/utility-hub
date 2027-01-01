'use client';

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  AdditiveBlending,
  Matrix4,
  MathUtils,
  PerspectiveCamera,
  Quaternion,
  Vector3,
  type BufferGeometry,
  type Group,
  type InstancedMesh,
  type MeshStandardMaterial,
  type Texture,
} from 'three';

import { DOLL_IDS, type DollId } from '../../domain/dolls.ts';
import { SHOP_NAME, type ShopStop } from '../../domain/shop.ts';
import type { MachineDisplay } from '../game/machine-display.ts';
import {
  BACK_WALL_Z,
  CEILING_Y,
  FACADE_Z,
  FLOOR_Y,
  STOP_PLACES,
  placeOf,
} from '../game/shop-layout.ts';
import type { ShopTour } from '../game/shop-tour.ts';
import type { DollPlacement } from '../simulation/claw-simulation.ts';
import { TRIM, cabinetFrame } from './cabinet-geometry.ts';
import { Cabinet } from './Cabinet.tsx';
import { Claw } from './Claw.tsx';
import { createLogoShape } from './CoinSlot.tsx';
import { createPlushMaterial, type DollModels } from './doll-models.ts';
import { createSignTexture } from './machine-themes.ts';
import {
  CEILING_LIGHTS,
  CHANGER,
  FACADE,
  NIGHT,
  ROOM_LEFT,
  ROOM_RIGHT,
  SHELF_SIGN_Y,
  createBoardTexture,
  createChangerGeometry,
  createFacadeGeometry,
  createFloorTexture,
  createRoomGeometry,
  createShelfGeometry,
  createSoftSpot,
  shelfGrid,
  shelfLights,
  shelfSlot,
  slotRoom,
  type ShelfGrid,
} from './shop-geometry.ts';

export interface ShopSceneProps {
  tour: ShopTour;
  displays: readonly MachineDisplay[];
  models: DollModels;
  /** 진열장에 놓을 인형의 종류 */
  collected: ReadonlySet<DollId>;
  /** 진열장에 보여 줄 인형 */
  shelfDolls: readonly DollId[];
  /** 화면을 끌지 않고 눌렀을 때 그 자리에 있는 곳 */
  onTapStop: (stop: ShopStop) => void;
  onUnavailable: () => void;
}

const MAX_PIXEL_RATIO = 2;
const FIELD_OF_VIEW = 40;
const SLOPE = Math.tan((FIELD_OF_VIEW * Math.PI) / 360);
/** 기계 앞에 섰을 때 화면에 담는 반높이와 반너비 */
const STAND = { halfHeight: 9.6, halfWidth: 6.3, lookY: 2.75 };
/** 문 밖에서 화면에 담는 반높이와 반너비 */
const OUTSIDE = { halfHeight: 13.4, halfWidth: 13.2, lookY: 5 };
const APPROACH_RATIO = 0.35;
/** 이보다 적게 움직이면 끈 것이 아니라 누른 것이다(px). */
const TAP_SLOP = 10;

function standDistance(aspect: number): number {
  return Math.min(
    FACADE_Z - 2,
    Math.max(STAND.halfHeight / SLOPE, STAND.halfWidth / (SLOPE * aspect))
  );
}

/** 만든 것을 화면에서 사라질 때 함께 지운다. */
function useOwned<T extends { dispose: () => void }>(create: () => T): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps -- 처음 한 번만 만든다.
  const made = useMemo(create, []);
  useEffect(() => () => made.dispose(), [made]);
  return made;
}

function Walk({
  tour,
  onUnavailable,
}: Pick<ShopSceneProps, 'tour' | 'onUnavailable'>) {
  const canvas = useThree(state => state.gl.domElement);

  useEffect(() => {
    canvas.addEventListener('webglcontextlost', onUnavailable);
    return () => canvas.removeEventListener('webglcontextlost', onUnavailable);
  }, [canvas, onUnavailable]);

  useFrame(({ camera, size }, elapsed) => {
    tour.frame(elapsed);
    if (!(camera instanceof PerspectiveCamera)) return;
    const aspect = size.width / size.height;
    const outside =
      FACADE_Z +
      Math.max(
        OUTSIDE.halfHeight / SLOPE,
        OUTSIDE.halfWidth / (SLOPE * aspect)
      );
    const inside =
      standDistance(aspect) * (1 - APPROACH_RATIO * tour.approached);
    const lookY = MathUtils.lerp(OUTSIDE.lookY, STAND.lookY, tour.walked);
    camera.position.set(
      tour.x,
      lookY + 0.8 * tour.walked,
      MathUtils.lerp(outside, inside, tour.walked)
    );
    camera.lookAt(tour.x, lookY, 0);
  }, -1);

  return null;
}

/** 화면 밖에 있는 것은 그리지 않는다. */
function Stop({ stop, children }: { stop: ShopStop; children: ReactNode }) {
  const { x, width } = placeOf(stop);
  const group = useRef<Group>(null);

  useFrame(({ camera, size }) => {
    if (!group.current) return;
    // 기계 뒤쪽까지 보이는 너비
    const half =
      SLOPE *
      (size.width / size.height) *
      (camera.position.z + Math.abs(BACK_WALL_Z));
    group.current.visible = Math.abs(x - camera.position.x) < half + width / 2;
  });

  return (
    <group ref={group} position={[x, 0, 0]}>
      {children}
    </group>
  );
}

function FloorShadow({
  texture,
  width,
  depth,
  z,
}: {
  texture: Texture;
  width: number;
  depth: number;
  z: number;
}) {
  return (
    <mesh
      position={[0, FLOOR_Y + 0.03, z]}
      rotation={[-Math.PI / 2, 0, 0]}
      renderOrder={1}
    >
      <planeGeometry args={[width * 1.5, depth * 1.7]} />
      <meshBasicMaterial
        map={texture}
        transparent
        opacity={0.55}
        depthWrite={false}
      />
    </mesh>
  );
}

/** 움직이지 않는 인형. 같은 종류끼리 한 번에 그린다. */
function StillDolls({
  dolls,
  models: { geometries, unit },
  material,
}: {
  dolls: readonly (DollPlacement & { scale: number })[];
  models: DollModels;
  material: MeshStandardMaterial;
}) {
  return DOLL_IDS.map(id => {
    const same = dolls.filter(doll => doll.id === id);
    if (same.length === 0) return null;
    return (
      <instancedMesh
        // 인형 수가 달라지면 새로 만든다.
        key={`${id}-${same.length}`}
        ref={mesh => placeDolls(mesh, same, unit)}
        args={[geometries[id], material, same.length]}
      />
    );
  });
}

function placeDolls(
  mesh: InstancedMesh | null,
  dolls: readonly (DollPlacement & { scale: number })[],
  unit: number
) {
  if (!mesh) return;
  const matrix = new Matrix4();
  dolls.forEach(({ position, rotation, scale }, index) =>
    mesh.setMatrixAt(
      index,
      matrix.compose(
        new Vector3(position.x, position.y, position.z),
        new Quaternion(rotation.x, rotation.y, rotation.z, rotation.w),
        new Vector3().setScalar(scale * unit)
      )
    )
  );
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
}

function Machine({
  display,
  models,
  material,
  shadow,
  glow,
}: {
  display: MachineDisplay;
  models: DollModels;
  material: MeshStandardMaterial;
  shadow: Texture;
  /** 기계 색이 바닥에 비친 자리 */
  glow: Texture;
}) {
  const { width, depth, front } = cabinetFrame(display.machine);
  return (
    <>
      <group position={[0, 0, -front]}>
        <Cabinet session={display} />
        <Claw session={display} />
        <StillDolls
          dolls={display.current.dolls}
          models={models}
          material={material}
        />
      </group>
      <FloorShadow texture={shadow} width={width} depth={depth} z={-front} />
      <mesh
        position={[0, FLOOR_Y + 0.04, 2.6]}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={2}
      >
        <planeGeometry args={[width * 1.25, 7]} />
        <meshBasicMaterial
          map={glow}
          color={display.machine.theme.body}
          transparent
          opacity={0.3}
          depthWrite={false}
        />
      </mesh>
    </>
  );
}

/** 벽이나 간판에 바로 붙인 빛나는 글자 */
function Sign({
  text,
  width,
  position,
}: {
  text: string;
  width: number;
  position: [number, number, number];
}) {
  const texture = useMemo(() => createSignTexture(text), [text]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh position={position}>
      <planeGeometry args={[width, (width * 192) / 1024]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  );
}

/** 크기가 제각각인 인형을 한 칸에 들어가게 줄이고, 등을 뒤판에 붙인다. */
function fitInSlot(geometry: BufferGeometry, grid: ShelfGrid) {
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  const room = slotRoom(grid);
  const scale = Math.min(
    room.width / (max.x - min.x),
    room.height / (max.y - min.y),
    room.depth / (max.z - min.z)
  );
  return { scale, back: -min.z * scale };
}

/** 뽑은 인형은 제 모습으로, 아직 못 뽑은 인형은 그림자로 선다. */
function Shelf({
  models,
  material,
  collected,
  dollIds,
}: {
  models: DollModels;
  material: MeshStandardMaterial;
  collected: ReadonlySet<DollId>;
  /** 진열장에 보여 줄 인형. 수가 적으면 크게 놓는다. */
  dollIds: readonly DollId[];
}) {
  const { columns, rows } = shelfGrid(dollIds.length);
  const geometry = useMemo(
    () => createShelfGeometry({ columns, rows }),
    [columns, rows]
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  const dolls = useMemo(
    () =>
      dollIds.map((id, index) => {
        const { scale, back } = fitInSlot(models.geometries[id], {
          columns,
          rows,
        });
        const [x, y, z] = shelfSlot({ columns, rows }, index);
        return { id, scale, position: [x, y, z + back] as const };
      }),
    [columns, dollIds, models, rows]
  );
  return (
    <>
      <mesh geometry={geometry}>
        <meshStandardMaterial vertexColors roughness={0.7} />
      </mesh>
      <Sign text="내 진열장" width={7.4} position={[0, SHELF_SIGN_Y, 0.2]} />
      {shelfLights({ columns, rows }).map(({ y, width, z }) => (
        <mesh key={y} position={[0, y, z]}>
          <boxGeometry args={[width, 0.05, 0.08]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      ))}
      {dolls.map(({ id, scale, position }) => (
        <mesh
          // 그림자가 제 모습으로 바뀌면 재질을 새로 붙인다.
          key={`${id}-${collected.has(id)}`}
          geometry={models.geometries[id]}
          material={collected.has(id) ? material : undefined}
          position={position}
          rotation={[0, id === 'brachio' ? 0 : 0.2, 0]}
          scale={scale}
        >
          {collected.has(id) ? null : <meshBasicMaterial color="#dbbfa9" />}
        </mesh>
      ))}
    </>
  );
}

function CoinChanger() {
  const geometry = useOwned(createChangerGeometry);
  const coin = useRef<Group>(null);
  const logo = useMemo(() => createLogoShape(2), []);
  useFrame(({ clock }) => {
    if (coin.current)
      coin.current.rotation.y = Math.sin(clock.elapsedTime * 1.4) * 0.35;
  });
  return (
    <>
      <mesh geometry={geometry}>
        <meshStandardMaterial vertexColors roughness={0.55} />
      </mesh>
      <Sign text="동전교환기" width={5.4} position={[0, CHANGER.signY, 0.06]} />
      <group ref={coin} position={[0, CHANGER.coinY, 0.75]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.4, 1.4, 0.3, 40]} />
          <meshStandardMaterial color="#f6a90f" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.17]}>
          <shapeGeometry args={[logo]} />
          <meshStandardMaterial color={TRIM} roughness={0.4} />
        </mesh>
      </group>
    </>
  );
}

/** 바닥과 벽. 천장 조명은 가게 끝까지 한 줄로 이어진다. */
function Room() {
  const geometry = useOwned(createRoomGeometry);
  const floor = useOwned(createFloorTexture);
  const width = ROOM_RIGHT - ROOM_LEFT;
  const depth = FACADE_Z - BACK_WALL_Z;
  useLayoutEffect(() => {
    floor.repeat.set(width / 7, depth / 7);
  }, [depth, floor, width]);
  return (
    <>
      <mesh geometry={geometry}>
        <meshStandardMaterial vertexColors roughness={0.9} />
      </mesh>
      <mesh
        position={[
          (ROOM_LEFT + ROOM_RIGHT) / 2,
          FLOOR_Y,
          (FACADE_Z + BACK_WALL_Z) / 2,
        ]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[width, depth]} />
        <meshStandardMaterial map={floor} roughness={0.35} />
      </mesh>
      <CeilingLights />
    </>
  );
}

/** 천장의 긴 조명과, 그 빛이 뒷벽 위쪽과 바닥에 번진 자리 */
function CeilingLights() {
  const glow = useOwned(() => createSoftSpot('#ffffff'));
  const width = ROOM_RIGHT - ROOM_LEFT;
  const center = (ROOM_LEFT + ROOM_RIGHT) / 2;
  return (
    <>
      {CEILING_LIGHTS.map(({ z, width: thickness }) => (
        <mesh key={z} position={[center, CEILING_Y - 0.06, z]}>
          <boxGeometry args={[width - 3, 0.12, thickness]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      ))}
      <mesh position={[center, CEILING_Y - 0.5, BACK_WALL_Z + 0.5]}>
        <boxGeometry args={[width, 0.12, 0.2]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh
        position={[center, CEILING_Y - 0.6, BACK_WALL_Z + 0.45]}
        renderOrder={1}
      >
        <planeGeometry args={[width * 1.2, 7]} />
        <meshBasicMaterial
          map={glow}
          transparent
          opacity={0.6}
          depthWrite={false}
        />
      </mesh>
    </>
  );
}

function GlassPane({
  width,
  height,
  position,
  opacity,
}: {
  width: number;
  height: number;
  position: [number, number, number];
  opacity: number;
}) {
  return (
    <mesh position={position} renderOrder={4}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial
        color="#fff4d6"
        transparent
        opacity={opacity}
        depthWrite={false}
      />
    </mesh>
  );
}

/** 양옆으로 열리는 유리문 한 짝 */
function DoorLeaf({ tour, side }: { tour: ShopTour; side: -1 | 1 }) {
  const { halfWidth, top } = FACADE.door;
  const leaf = useRef<Group>(null);
  const height = top - FLOOR_Y;
  useFrame(() => {
    if (leaf.current)
      leaf.current.position.x = side * halfWidth * (0.5 + tour.doorOpen * 0.94);
  });
  const frame = <meshStandardMaterial color={TRIM} roughness={0.5} />;
  return (
    <group ref={leaf} position={[side * halfWidth * 0.5, 0, FACADE_Z - 0.9]}>
      <GlassPane
        width={halfWidth}
        height={height}
        position={[0, FLOOR_Y + height / 2, 0]}
        opacity={0.16}
      />
      {[-1, 1].map(edge => (
        <mesh
          key={edge}
          position={[edge * (halfWidth / 2 - 0.14), FLOOR_Y + height / 2, 0]}
        >
          <boxGeometry args={[0.28, height, 0.3]} />
          {frame}
        </mesh>
      ))}
      {[FLOOR_Y + 0.4, top - 0.2].map(y => (
        <mesh key={y} position={[0, y, 0]}>
          <boxGeometry args={[halfWidth, 0.6, 0.3]} />
          {frame}
        </mesh>
      ))}
      <mesh position={[-side * (halfWidth / 2 - 0.65), 0.4, 0.35]}>
        <boxGeometry args={[0.22, 3, 0.25]} />
        <meshStandardMaterial color="#e2540f" roughness={0.4} />
      </mesh>
    </group>
  );
}

function Street({ tour }: { tour: ShopTour }) {
  const geometry = useOwned(createFacadeGeometry);
  const spill = useOwned(() => createSoftSpot('#ffb85c'));
  const board = useOwned(() =>
    createBoardTexture(['영업 중', '인형뽑기', '한 판에', '동전 1개'])
  );
  const { window: pane, sign } = FACADE;
  const street = useRef<Group>(null);
  // 안으로 들어오면 앞벽은 등 뒤에 있다.
  useFrame(({ camera }) => {
    if (street.current) street.current.visible = camera.position.z > FACADE_Z;
  });
  return (
    <group ref={street}>
      <mesh geometry={geometry}>
        <meshStandardMaterial vertexColors roughness={0.8} />
      </mesh>
      <Sign
        text={SHOP_NAME}
        width={sign.width}
        position={[0, sign.y, FACADE_Z + 0.65]}
      />
      <mesh position={[0, FACADE.door.top + 0.26, FACADE_Z + 3.3]}>
        <boxGeometry args={[FACADE.halfWidth * 2, 0.12, 0.16]} />
        <meshBasicMaterial color="#fff3e2" />
      </mesh>
      {([-1, 1] as const).map(side => (
        <group key={side}>
          <GlassPane
            width={pane.to - pane.from}
            height={pane.top - pane.bottom}
            position={[
              (side * (pane.from + pane.to)) / 2,
              (pane.bottom + pane.top) / 2,
              FACADE_Z,
            ]}
            opacity={0.1}
          />
          <DoorLeaf tour={tour} side={side} />
        </group>
      ))}
      <mesh
        position={[9.4, FLOOR_Y + 3.12, FACADE_Z + 5.29]}
        rotation={[-0.16, 0, 0]}
      >
        <planeGeometry args={[3.5, 4.92]} />
        <meshBasicMaterial map={board} />
      </mesh>
      <mesh
        position={[0, FLOOR_Y - 0.05, FACADE_Z + 45]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[200, 90]} />
        <meshStandardMaterial color="#4b3a4c" roughness={0.9} />
      </mesh>
      <mesh
        position={[0, FLOOR_Y, FACADE_Z + 9]}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={1}
      >
        <planeGeometry args={[46, 30]} />
        <meshBasicMaterial
          map={spill}
          transparent
          opacity={0.75}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

/** 끌면 옆으로 걷고, 끌지 않고 누르면 그 자리를 고른다. */
function useWalkByDrag(tour: ShopTour, onTapStop: (stop: ShopStop) => void) {
  const drag = useRef<{ id: number; x: number; moved: number } | null>(null);
  /** 기계 앞면에서 화면 1px이 차지하는 너비 */
  const unitsPerPixel = (element: HTMLElement) => {
    const { clientWidth, clientHeight } = element;
    return (
      (2 * SLOPE * standDistance(clientWidth / clientHeight)) / clientHeight
    );
  };
  return {
    onPointerDown(event: PointerEvent<HTMLDivElement>) {
      if (drag.current) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = { id: event.pointerId, x: event.clientX, moved: 0 };
    },
    onPointerMove(event: PointerEvent<HTMLDivElement>) {
      const last = drag.current;
      if (last?.id !== event.pointerId) return;
      const distance = event.clientX - last.x;
      tour.drag(distance * unitsPerPixel(event.currentTarget));
      drag.current = {
        ...last,
        x: event.clientX,
        moved: last.moved + Math.abs(distance),
      };
    },
    onPointerUp(event: PointerEvent<HTMLDivElement>) {
      if (drag.current?.id !== event.pointerId) return;
      const isTap = drag.current.moved < TAP_SLOP;
      drag.current = null;
      tour.release();
      if (!isTap) return;
      const { left, width } = event.currentTarget.getBoundingClientRect();
      const x =
        tour.x +
        (event.clientX - left - width / 2) * unitsPerPixel(event.currentTarget);
      const tapped = STOP_PLACES.find(
        place => Math.abs(place.x - x) < place.width / 2
      );
      if (tapped) onTapStop(tapped.stop);
    },
    onPointerCancel(event: PointerEvent<HTMLDivElement>) {
      if (drag.current?.id !== event.pointerId) return;
      drag.current = null;
      tour.release();
    },
  };
}

export function ShopScene({
  tour,
  displays,
  models,
  collected,
  shelfDolls,
  onTapStop,
  onUnavailable,
}: ShopSceneProps) {
  const walk = useWalkByDrag(tour, onTapStop);
  return (
    <div
      data-testid="claw-shop-scene"
      className="absolute inset-0 touch-none cursor-grab active:cursor-grabbing"
      {...walk}
    >
      <Canvas
        flat
        dpr={[1, MAX_PIXEL_RATIO]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        camera={{ fov: FIELD_OF_VIEW, near: 1, far: 260 }}
      >
        <color attach="background" args={[NIGHT]} />
        <hemisphereLight args={['#ffffff', '#f2e2da', 2.3]} />
        <directionalLight position={[-4, 13, 12]} intensity={1.35} />
        <Walk tour={tour} onUnavailable={onUnavailable} />
        <ShopFloor
          tour={tour}
          displays={displays}
          models={models}
          collected={collected}
          shelfDolls={shelfDolls}
        />
      </Canvas>
    </div>
  );
}

function ShopFloor({
  tour,
  displays,
  models,
  collected,
  shelfDolls,
}: Pick<
  ShopSceneProps,
  'tour' | 'displays' | 'models' | 'collected' | 'shelfDolls'
>) {
  const material = useOwned(() => createPlushMaterial(models.unit));
  const shadow = useOwned(() => createSoftSpot('#7d6470'));
  const glow = useOwned(() => createSoftSpot('#ffffff'));
  return (
    <>
      <Room />
      <Street tour={tour} />
      <Stop stop="shelf">
        <Shelf
          models={models}
          material={material}
          collected={collected}
          dollIds={shelfDolls}
        />
      </Stop>
      {displays.map(display => (
        <Stop key={display.machine.id} stop={display.machine.id}>
          <Machine
            display={display}
            models={models}
            material={material}
            shadow={shadow}
            glow={glow}
          />
        </Stop>
      ))}
      <Stop stop="coins">
        <CoinChanger />
      </Stop>
    </>
  );
}
