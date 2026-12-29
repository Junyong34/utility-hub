'use client';

import { useEffect, useRef, type PointerEvent, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  PerspectiveCamera,
  Quaternion,
  type Group,
  type Mesh,
  type Object3D,
} from 'three';

import { DOLLS, type ColliderShape, type DollId } from '../../domain/dolls.ts';
import type { MachineSpec } from '../../domain/machines.ts';
import { canAim, canPressDrop } from '../../domain/play-state.ts';
import type { ClawSession } from '../game/claw-session.ts';
import { CoinSlot, FlyingCoin, MachineLights } from './CoinSlot.tsx';
import {
  fingerSegments,
  floorSlabs,
  type Pose,
} from '../simulation/claw-simulation.ts';

export interface ClawSceneProps {
  session: ClawSession;
  onUnavailable: () => void;
}

const MAX_PIXEL_RATIO = 2;
const FIELD_OF_VIEW = 30;
/** 기계 전체가 들어오도록 카메라가 맞추는 가운데와 반높이, 반너비 */
const LOOK_HEIGHT = 3.35;
const FIT_HALF_HEIGHT = 5.3;
const FIT_HALF_WIDTH = 4.4;
const MARKER_DOTS = 9;
const FRAME_COLOR = '#a89f92';
const BODY_COLOR = '#c9c1b4';
const CLAW_COLOR = '#7d8287';
const DOLL_COLORS: Partial<Record<DollId, string>> = {
  brachio: '#a58fc4',
  raccoon: '#8b8f96',
  trex: '#d4705c',
};

const targetRotation = new Quaternion();

/** 물리 자세 두 개 사이를 이어 화면 주사율과 상관없이 부드럽게 보인다. */
function applyPose(
  object: Object3D | null,
  from: Pose,
  to: Pose,
  ratio: number
) {
  if (!object) return;
  object.position.set(from.position.x, from.position.y, from.position.z);
  object.position.lerp(to.position, ratio);
  object.quaternion.copy(from.rotation as Quaternion);
  object.quaternion.slerp(
    targetRotation.copy(to.rotation as Quaternion),
    ratio
  );
}

function ShapeMesh({ shape, color }: { shape: ColliderShape; color: string }) {
  return (
    <mesh
      position={[...shape.at]}
      rotation={[0, 0, shape.kind === 'capsule' ? shape.tilt : 0]}
      castShadow
      receiveShadow
    >
      {shape.kind === 'ball' ? (
        <sphereGeometry args={[shape.radius, 24, 16]} />
      ) : shape.kind === 'capsule' ? (
        <capsuleGeometry args={[shape.radius, shape.length, 8, 20]} />
      ) : (
        <boxGeometry
          args={[shape.half[0] * 2, shape.half[1] * 2, shape.half[2] * 2]}
        />
      )}
      <meshStandardMaterial color={color} roughness={0.8} />
    </mesh>
  );
}

function Dolls({ session }: { session: ClawSession }) {
  const groups = useRef<(Group | null)[]>([]);

  useFrame(() => {
    const { previous, current, progress } = session;
    current.dolls.forEach((doll, index) => {
      const group = groups.current[index];
      if (!group) return;
      group.visible = !doll.caught;
      applyPose(group, previous.dolls[index], doll, progress);
    });
  });

  return session.current.dolls.map(({ id, scale }, index) => (
    <group
      key={index}
      ref={group => {
        groups.current[index] = group;
      }}
      scale={scale}
    >
      {DOLLS[id].colliders.map((shape, part) => (
        <ShapeMesh
          key={part}
          shape={shape}
          color={DOLL_COLORS[id] ?? '#b9b2a7'}
        />
      ))}
    </group>
  ));
}

function Claw({ session }: { session: ClawSession }) {
  const { fingerCount, scale } = session.machine.claw;
  const hub = useRef<Group>(null);
  const cable = useRef<Mesh>(null);
  const fingers = useRef<(Group | null)[]>([]);

  useFrame(() => {
    const { previous, current, progress, machine } = session;
    applyPose(hub.current, previous.hub, current.hub, progress);
    current.fingers.forEach((pose, index) =>
      applyPose(fingers.current[index], previous.fingers[index], pose, progress)
    );
    if (!cable.current || !hub.current) return;
    const { x, y, z } = hub.current.position;
    const length = Math.max(0.01, machine.height - y);
    cable.current.position.set(x, y + length / 2, z);
    cable.current.scale.y = length;
  });

  return (
    <>
      <mesh ref={cable}>
        <cylinderGeometry args={[0.05, 0.05, 1, 10]} />
        <meshStandardMaterial color="#4b4b4b" />
      </mesh>
      <group ref={hub}>
        <mesh castShadow>
          <cylinderGeometry args={[0.36 * scale, 0.42 * scale, 0.5, 24]} />
          <meshStandardMaterial color={CLAW_COLOR} roughness={0.5} />
        </mesh>
      </group>
      {Array.from({ length: fingerCount }, (_, index) => (
        <group
          key={index}
          ref={group => {
            fingers.current[index] = group;
          }}
        >
          {fingerSegments((index * 2 * Math.PI) / fingerCount, scale).map(
            ({ half, position, rotation }, part) => (
              <mesh
                key={part}
                position={[position.x, position.y, position.z]}
                quaternion={[rotation.x, rotation.y, rotation.z, rotation.w]}
                castShadow
              >
                <boxGeometry args={[half[0] * 2, half[1] * 2, half[2] * 2]} />
                <meshStandardMaterial color={CLAW_COLOR} roughness={0.5} />
              </mesh>
            )
          )}
        </group>
      ))}
    </>
  );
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
    group.current.visible = canPressDrop(phase);
    if (!group.current.visible) return;
    const { x, y, z } = hub.position;
    const height = session.landingHeight();
    group.current.position.set(x, 0, z);
    ring.current.position.y = height + 0.04;
    ring.current.quaternion.copy(hub.rotation as Quaternion);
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
        <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={5}>
          <ringGeometry args={[0.5 * scale, 0.6 * scale, 48]} />
          <meshBasicMaterial color="#211712" depthTest={false} transparent />
        </mesh>
        {Array.from({ length: fingerCount }, (_, index) => {
          const angle = (index * 2 * Math.PI) / fingerCount;
          return (
            <mesh
              key={index}
              position={[
                Math.cos(angle) * 0.76 * scale,
                0,
                Math.sin(angle) * 0.76 * scale,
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

function Panel({
  size,
  at,
  color = BODY_COLOR,
}: {
  size: [number, number, number];
  at: [number, number, number];
  color?: string;
}) {
  return (
    <mesh position={at} receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.9} />
    </mesh>
  );
}

function Cabinet({ machine }: { machine: MachineSpec }) {
  const { halfWidth, halfDepth, height, chute } = machine;
  const width = halfWidth * 2;
  const depth = halfDepth * 2;
  const skin = 0.1;
  const sides = [-1, 1];

  return (
    <>
      {floorSlabs(machine).map(({ half, at }, index) => (
        <Panel
          key={index}
          size={[half[0] * 2, half[1] * 2, half[2] * 2]}
          at={at}
          color="#e6ded1"
        />
      ))}
      {sides.map(side => (
        <Panel
          key={`x${side}`}
          size={[skin, chute.depth, depth + skin * 2]}
          at={[side * (halfWidth + skin / 2), -chute.depth / 2, 0]}
        />
      ))}
      {sides.map(side => (
        <Panel
          key={`z${side}`}
          size={[width, chute.depth, skin]}
          at={[0, -chute.depth / 2, side * (halfDepth + skin / 2)]}
        />
      ))}
      <Panel
        size={[chute.size, 0.05, chute.size]}
        at={[chute.x, -chute.depth + 0.03, chute.z]}
        color="#5d554c"
      />
      {/* 출구 테두리. 물리에서는 이 높이까지 벽이 있다. */}
      <mesh
        position={[
          chute.x - chute.size / 2 - 0.04,
          chute.rimHeight / 2,
          chute.z,
        ]}
      >
        <boxGeometry args={[0.08, chute.rimHeight, chute.size]} />
        <meshStandardMaterial color="#fff8e7" transparent opacity={0.55} />
      </mesh>
      <mesh
        position={[
          chute.x,
          chute.rimHeight / 2,
          chute.z - chute.size / 2 - 0.04,
        ]}
      >
        <boxGeometry args={[chute.size, chute.rimHeight, 0.08]} />
        <meshStandardMaterial color="#fff8e7" transparent opacity={0.55} />
      </mesh>
      {sides.flatMap(x =>
        sides.map(z => (
          <Panel
            key={`${x}${z}`}
            size={[0.16, height, 0.16]}
            at={[
              x * (halfWidth + skin / 2),
              height / 2,
              z * (halfDepth + skin / 2),
            ]}
            color={FRAME_COLOR}
          />
        ))
      )}
      {sides.map(side => (
        <Panel
          key={`top-x${side}`}
          size={[0.2, 0.3, depth + 0.4]}
          at={[side * (halfWidth + skin / 2), height, 0]}
          color={FRAME_COLOR}
        />
      ))}
      {sides.map(side => (
        <Panel
          key={`top-z${side}`}
          size={[width + 0.4, 0.3, 0.2]}
          at={[0, height, side * (halfDepth + skin / 2)]}
          color={FRAME_COLOR}
        />
      ))}
    </>
  );
}

function GameLoop({ session, onUnavailable }: ClawSceneProps) {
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
    const topRoom = 1 + 0.22 * Math.sin(tilt) ** 2;
    const distance =
      Math.max(
        FIT_HALF_HEIGHT / slope,
        FIT_HALF_WIDTH / (slope * (size.width / size.height))
      ) *
        topRoom +
      session.machine.halfDepth;
    const flat = Math.cos(tilt) * distance;
    // 위에서 볼 때는 바닥을 가운데에 둔다.
    const lookHeight = LOOK_HEIGHT * Math.cos(tilt);
    camera.position.set(
      Math.sin(angle) * flat,
      lookHeight + Math.sin(tilt) * distance,
      Math.cos(angle) * flat
    );
    camera.lookAt(0, lookHeight, 0);
  }, -1);

  return null;
}

function useDragToOrbit(
  session: ClawSession
): Record<
  'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel',
  (event: PointerEvent<HTMLDivElement>) => void
> {
  const drag: RefObject<{ id: number; x: number; y: number } | null> =
    useRef(null);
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
      };
    },
    onPointerMove(event) {
      const last = drag.current;
      if (last?.id !== event.pointerId) return;
      session.dragView(event.clientX - last.x, event.clientY - last.y);
      drag.current = { ...last, x: event.clientX, y: event.clientY };
    },
    onPointerUp: end,
    onPointerCancel: end,
  };
}

/** 회색 모형으로 물리와 똑같은 모양을 보여 준다. */
export function ClawScene({ session, onUnavailable }: ClawSceneProps) {
  const orbit = useDragToOrbit(session);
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
        <directionalLight
          position={[-4, 13, 7]}
          intensity={1.7}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-6}
          shadow-camera-right={6}
          shadow-camera-top={7}
          shadow-camera-bottom={-6}
          shadow-normalBias={0.03}
        />
        <GameLoop session={session} onUnavailable={onUnavailable} />
        <Cabinet machine={session.machine} />
        <CoinSlot session={session} />
        <FlyingCoin session={session} />
        <Dolls session={session} />
        <Claw session={session} />
        <LandingMarker session={session} />
      </Canvas>
    </div>
  );
}
