'use client';

import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
  type RefObject,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  MathUtils,
  Object3D,
  PerspectiveCamera,
  type Group,
  type InstancedMesh,
  type Mesh,
} from 'three';

import { canAim, canPressDrop } from '../../domain/play-state.ts';
import type { DollId } from '../../domain/dolls.ts';
import type { ClawSession } from '../game/claw-session.ts';
import { cabinetFrame } from './cabinet-geometry.ts';
import { Cabinet, MachineLights } from './Cabinet.tsx';
import { Claw } from './Claw.tsx';
import { CoinSlot, FlyingCoin } from './CoinSlot.tsx';
import { createPlushMaterial, type DollModels } from './doll-models.ts';
import { applyPose } from './pose.ts';
import { PrizeDoor } from './PrizeDoor.tsx';

export interface ClawSceneProps {
  session: ClawSession;
  models: DollModels;
  /** 문 안에서 꺼내 주기를 기다리는 인형 */
  prizes: readonly DollId[];
  /** 문이나 그 안의 인형을 눌렀을 때 */
  onTakePrize: () => void;
  /** 인형 배치가 바뀔 때마다 커지는 번호 */
  layoutVersion: number;
  onUnavailable: () => void;
}

const MAX_PIXEL_RATIO = 2;
const FIELD_OF_VIEW = 30;
/** 기계 전체가 들어오도록 카메라가 맞추는 가운데와 반높이, 반너비 */
const LOOK_HEIGHT = 3.35;
const FIT_HALF_HEIGHT = 6.15;
/** 위의 값을 맞춘 중형 기계의 높이. 더 높거나 낮은 만큼 화면을 넓히거나 좁힌다. */
const FIT_MACHINE_HEIGHT = 8.3;
/** 위에서 볼 때는 인형이 있는 바닥만 크게 보여 준다. 유리 안쪽 끝에 더하는 여백 */
const FIT_TOP_MARGIN = 2.1;
const FIT_SIDE_RATIO = 1.16;
/** 꺼내는 문을 볼 때 화면에 담는 반높이와 반너비 */
const FIT_DOOR_HEIGHT = 2.3;
const FIT_DOOR_WIDTH = 2;
/** 문을 눌렀다고 보는 반너비와 반높이. 손가락 크기만큼 넉넉하다. */
const DOOR_TAP_WIDTH = 1.6;
const DOOR_TAP_HEIGHT = 1.3;
/** 이보다 적게 움직이면 끈 것이 아니라 누른 것이다(px). */
const TAP_SLOP = 10;
const MARKER_DOTS = 9;

const posed = new Object3D();

function groupByKind(dolls: readonly { id: DollId }[]) {
  const kinds = new Map<DollId, number[]>();
  dolls.forEach(({ id }, index) =>
    kinds.set(id, [...(kinds.get(id) ?? []), index])
  );
  return [...kinds].map(([id, indices]) => ({ id, indices }));
}

function Dolls({
  session,
  models: { geometries, unit },
}: {
  session: ClawSession;
  models: DollModels;
}) {
  const material = useMemo(() => createPlushMaterial(unit), [unit]);
  useEffect(() => () => material.dispose(), [material]);
  const meshes = useRef<Partial<Record<DollId, InstancedMesh | null>>>({});
  /** 같은 종류끼리 한 번에 그린다. 가득 찬 기계도 그리기 명령이 종류 수만큼만 든다. */
  const [kinds] = useState(() => groupByKind(session.current.dolls));

  useFrame(() => {
    const { previous, current, progress } = session;
    for (const { id, indices } of kinds) {
      const mesh = meshes.current[id];
      if (!mesh) continue;
      indices.forEach((index, slot) => {
        const doll = current.dolls[index];
        applyPose(posed, previous.dolls[index], doll, progress);
        posed.scale.setScalar(doll.caught ? 0 : doll.scale * unit);
        posed.updateMatrix();
        mesh.setMatrixAt(slot, posed.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  });

  return kinds.map(({ id, indices }) => (
    <instancedMesh
      key={id}
      ref={mesh => {
        meshes.current[id] = mesh;
      }}
      args={[geometries[id], material, indices.length]}
      frustumCulled={false}
      castShadow
      receiveShadow
    />
  ));
}

/** 집게가 내려갈 자리의 고리와 점선. 짧은 막대 세 개는 발의 방향이다. */
function LandingMarker({ session }: { session: ClawSession }) {
  const { fingerCount, scale } = session.machine.claw;
  const group = useRef<Group>(null);
  const ring = useRef<Group>(null);
  const dots = useRef<(Mesh | null)[]>([]);

  useFrame(() => {
    if (!group.current || !ring.current) return;
    const { phase, hub } = session.current;
    group.current.visible = session.settings.showsGuide && canPressDrop(phase);
    if (!group.current.visible) return;
    const { x, y, z } = hub.position;
    const height = session.landingHeight();
    group.current.position.set(x, 0, z);
    ring.current.position.y = height + 0.04;
    // 기울어진 집게에서 돌린 각도만 뽑아 바닥에 눕힌다.
    ring.current.rotation.y = 2 * Math.atan2(hub.rotation.y, hub.rotation.w);
    const top = y - 0.6;
    dots.current.forEach((dot, index) => {
      if (!dot) return;
      dot.position.y =
        height + ((index + 1) / (MARKER_DOTS + 1)) * (top - height);
      dot.visible = canAim(phase) && top > height + 0.3;
    });
  });

  return (
    <group ref={group} renderOrder={5}>
      <group ref={ring}>
        {[
          { inner: 0.44, outer: 0.7, color: '#211712' },
          { inner: 0.49, outer: 0.65, color: '#fffdf8' },
        ].map(({ inner, outer, color }, index) => (
          <mesh
            key={color}
            rotation={[-Math.PI / 2, 0, 0]}
            renderOrder={5 + index}
          >
            <ringGeometry args={[inner * scale, outer * scale, 48]} />
            <meshBasicMaterial color={color} depthTest={false} transparent />
          </mesh>
        ))}
        {Array.from({ length: fingerCount }, (_, index) => {
          const angle = (index * 2 * Math.PI) / fingerCount;
          return (
            <mesh
              key={index}
              position={[
                Math.cos(angle) * 0.86 * scale,
                0,
                Math.sin(angle) * 0.86 * scale,
              ]}
              rotation={[0, -angle, 0]}
              renderOrder={5}
            >
              <boxGeometry args={[0.28 * scale, 0.01, 0.14 * scale]} />
              <meshBasicMaterial
                color="#c94b00"
                depthTest={false}
                transparent
              />
            </mesh>
          );
        })}
      </group>
      {Array.from({ length: MARKER_DOTS }, (_, index) => (
        <mesh
          key={index}
          ref={dot => {
            dots.current[index] = dot;
          }}
          renderOrder={5}
        >
          <sphereGeometry args={[0.045, 10, 8]} />
          <meshBasicMaterial color="#211712" depthTest={false} transparent />
        </mesh>
      ))}
    </group>
  );
}

function GameLoop({
  session,
  onUnavailable,
}: Pick<ClawSceneProps, 'session' | 'onUnavailable'>) {
  const canvas = useThree(state => state.gl.domElement);

  useEffect(() => {
    canvas.addEventListener('webglcontextlost', onUnavailable);
    return () => canvas.removeEventListener('webglcontextlost', onUnavailable);
  }, [canvas, onUnavailable]);

  // 음수 순서는 자동 그리기를 끄지 않으면서 다른 useFrame보다 먼저 돈다.
  useFrame(({ camera, size }, elapsed) => {
    session.frame(elapsed);
    if (!(camera instanceof PerspectiveCamera)) return;
    const slope = Math.tan((FIELD_OF_VIEW * Math.PI) / 360);
    const { angle, tilt } = session.view;
    // 위에서 보면 기계의 윗부분이 카메라에 가까워 더 크게 보인다.
    const fromTop = Math.sin(tilt) ** 2;
    const topRoom = 1 + 0.22 * fromTop;
    const { halfWidth, halfDepth, height } = session.machine;
    const extra = (height - FIT_MACHINE_HEIGHT) / 2;
    const halfHeight = MathUtils.lerp(
      FIT_HALF_HEIGHT + extra,
      halfDepth + FIT_TOP_MARGIN,
      fromTop
    );
    const aspect = size.width / size.height;
    const farDistance =
      Math.max(
        halfHeight / slope,
        (halfWidth * FIT_SIDE_RATIO) / (slope * aspect)
      ) *
        topRoom +
      halfDepth;
    const { door } = cabinetFrame(session.machine);
    const focus = session.doorFocus;
    const nearDistance =
      Math.max(FIT_DOOR_HEIGHT, FIT_DOOR_WIDTH / aspect) / slope;
    const distance = MathUtils.lerp(farDistance, nearDistance, focus);
    const flat = Math.cos(tilt) * distance;
    // 위에서 볼 때는 바닥을 가운데에 둔다.
    const lookX = door.x * focus;
    const lookY = MathUtils.lerp(
      (LOOK_HEIGHT + extra) * Math.cos(tilt),
      door.y,
      focus
    );
    const lookZ = door.z * focus;
    camera.position.set(
      lookX + Math.sin(angle) * flat,
      lookY + Math.sin(tilt) * distance,
      lookZ + Math.cos(angle) * flat
    );
    camera.lookAt(lookX, lookY, lookZ);
  }, -1);

  return null;
}

/** 가까이서 본 문은 화면 가운데에 있다. 누른 곳이 문 안인지 본다. */
function isOnDoor(event: PointerEvent<HTMLDivElement>): boolean {
  const { left, top, width, height } =
    event.currentTarget.getBoundingClientRect();
  const pixels = Math.min(
    width / 2 / FIT_DOOR_WIDTH,
    height / 2 / FIT_DOOR_HEIGHT
  );
  return (
    Math.abs(event.clientX - left - width / 2) < DOOR_TAP_WIDTH * pixels &&
    Math.abs(event.clientY - top - height / 2) < DOOR_TAP_HEIGHT * pixels
  );
}

/** 끌면 기계가 돌고, 끌지 않고 문을 누르면 인형을 꺼낸다. */
function useDragToOrbit(
  session: ClawSession,
  onTapDoor: (() => void) | null
): Record<
  'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel',
  (event: PointerEvent<HTMLDivElement>) => void
> {
  const drag: RefObject<{
    id: number;
    x: number;
    y: number;
    moved: number;
  } | null> = useRef(null);
  const end = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id === event.pointerId) drag.current = null;
  };

  return {
    onPointerDown(event) {
      if (drag.current) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        moved: 0,
      };
    },
    onPointerMove(event) {
      const last = drag.current;
      if (last?.id !== event.pointerId) return;
      session.dragView(event.clientX - last.x, event.clientY - last.y);
      drag.current = {
        ...last,
        x: event.clientX,
        y: event.clientY,
        moved:
          last.moved +
          Math.hypot(event.clientX - last.x, event.clientY - last.y),
      };
    },
    onPointerUp(event) {
      const isTap =
        drag.current?.id === event.pointerId && drag.current.moved < TAP_SLOP;
      end(event);
      if (isTap && onTapDoor && session.isNearDoor && isOnDoor(event))
        onTapDoor();
    },
    onPointerCancel: end,
  };
}

export function ClawScene({
  session,
  models,
  prizes,
  onTakePrize,
  layoutVersion,
  onUnavailable,
}: ClawSceneProps) {
  const orbit = useDragToOrbit(session, prizes.length > 0 ? onTakePrize : null);
  return (
    <div
      data-testid="claw-scene"
      className="absolute inset-0 touch-none cursor-grab active:cursor-grabbing"
      {...orbit}
    >
      <Canvas
        flat
        shadows="percentage"
        dpr={[1, MAX_PIXEL_RATIO]}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance',
        }}
        camera={{ fov: FIELD_OF_VIEW, near: 1, far: 80 }}
      >
        <MachineLights session={session} />
        <GameLoop session={session} onUnavailable={onUnavailable} />
        {/* 기계를 바꾸면 크기가 달라져서 부품을 새로 만든다. */}
        <Fragment key={session.machine.id}>
          <Cabinet session={session} />
          <CoinSlot session={session} />
          <FlyingCoin session={session} />
          <Dolls key={layoutVersion} session={session} models={models} />
          <PrizeDoor session={session} models={models} prizes={prizes} />
          <Claw session={session} />
          <LandingMarker session={session} />
        </Fragment>
      </Canvas>
    </div>
  );
}
