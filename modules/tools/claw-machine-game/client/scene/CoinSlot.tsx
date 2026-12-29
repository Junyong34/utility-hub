'use client';

import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  Matrix4,
  Shape,
  Color,
  type DirectionalLight,
  type Group,
  type HemisphereLight,
  type InstancedMesh,
  type MeshStandardMaterial,
} from 'three';

import { BRAND_MARK } from '@/config/brand';

import type { MachineSpec } from '../../domain/machines.ts';
import type { ClawSession } from '../game/claw-session.ts';

const PANEL_SKIN = 0.1;
const COIN_RADIUS = 0.45;
const COIN_THICKNESS = 0.12;
/** 전체 진행 중 이만큼까지 날아오고, 나머지는 투입구로 들어간다. */
const ARRIVAL = 0.68;
const BULB_GAP = 0.62;

/** 앞판 왼쪽의 투입구. 화면 아래 동전 접시와 가까운 쪽이다. */
function slotPosition({ halfWidth, halfDepth }: MachineSpec) {
  return { x: -halfWidth + 1.05, y: -0.8, z: halfDepth + PANEL_SKIN };
}

/** 로고의 직선 경로(M·L·H·V·Z)를 동전에 새길 도형으로 바꾼다. */
function createLogoShape(size: number): Shape {
  const shape = new Shape();
  const scale = size / BRAND_MARK.size;
  const half = BRAND_MARK.size / 2;
  let x = 0;
  let y = 0;
  for (const [, command, values] of BRAND_MARK.path.matchAll(
    /([MLHV])([\d. ]+)/g
  )) {
    const numbers = values.trim().split(/\s+/).map(Number);
    if (command === 'H') [x] = numbers;
    else if (command === 'V') [y] = numbers;
    else [x, y] = numbers;
    const point = [(x - half) * scale, (half - y) * scale] as const;
    if (command === 'M') shape.moveTo(...point);
    else shape.lineTo(...point);
  }
  shape.closePath();
  return shape;
}

export function CoinSlot({ session }: { session: ClawSession }) {
  const { x, y, z } = slotPosition(session.machine);
  const glow = useRef<MeshStandardMaterial>(null);

  // 동전을 기다릴 때만 테두리가 천천히 밝아졌다 어두워진다.
  useFrame(({ clock }) => {
    if (!glow.current) return;
    const isWaiting =
      session.current.phase === 'READY' && session.coinProgress === null;
    glow.current.emissiveIntensity = isWaiting
      ? 0.55 + Math.sin(clock.elapsedTime * 3) * 0.35
      : 0.1;
  });

  return (
    <group position={[x, y, z]}>
      <mesh>
        <boxGeometry args={[1.3, 1.3, 0.1]} />
        <meshStandardMaterial
          ref={glow}
          color="#ffd35a"
          emissive="#ffb300"
          roughness={0.5}
        />
      </mesh>
      <mesh position={[0, 0, 0.05]}>
        <boxGeometry args={[1.08, 1.08, 0.08]} />
        <meshStandardMaterial color="#7d8287" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0, 0.08]}>
        <boxGeometry args={[0.18, COIN_RADIUS * 2 + 0.06, 0.04]} />
        <meshBasicMaterial color="#1a1310" />
      </mesh>
    </group>
  );
}

const easeOut = (t: number) => 1 - (1 - t) ** 2;

/** 접시 쪽에서 날아와 세로로 서서 투입구에 들어가는 동전 */
export function FlyingCoin({ session }: { session: ClawSession }) {
  const coin = useRef<Group>(null);
  const logo = useMemo(() => createLogoShape(COIN_RADIUS * 1.5), []);
  const target = slotPosition(session.machine);

  useFrame(() => {
    if (!coin.current) return;
    const progress = session.coinProgress;
    coin.current.visible = progress !== null;
    if (progress === null) return;
    const flight = easeOut(Math.min(1, progress / ARRIVAL));
    const push = Math.max(0, (progress - ARRIVAL) / (1 - ARRIVAL));
    const front = target.z + COIN_RADIUS + 0.35;
    coin.current.position.set(
      target.x + (1 - flight) * 0.2,
      target.y - (1 - flight) * 2.6 + Math.sin(flight * Math.PI) * 1.4,
      front + (1 - flight) * 2.4 - push * (COIN_RADIUS * 2 + 0.5)
    );
    // 가까이 있던 동전이 멀어지며 투입구 크기에 맞게 작아진다.
    coin.current.scale.setScalar(1 + (1 - flight) * 1.1);
    // 앞면을 보이며 날아오다가 투입구 앞에서 옆으로 선다.
    coin.current.rotation.y = flight * Math.PI * 2.5;
  });

  return (
    <group ref={coin} visible={false}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry
          args={[COIN_RADIUS, COIN_RADIUS, COIN_THICKNESS, 40]}
        />
        <meshStandardMaterial
          color="#e09a1f"
          emissive="#e09a1f"
          emissiveIntensity={0.35}
          roughness={0.45}
        />
      </mesh>
      {[0, Math.PI].map(turn => (
        <group key={turn} rotation={[0, turn, 0]}>
          <mesh position={[0, 0, COIN_THICKNESS / 2]}>
            <torusGeometry args={[COIN_RADIUS * 0.92, 0.03, 8, 40]} />
            <meshStandardMaterial color="#f3b32c" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0, COIN_THICKNESS / 2 + 0.005]}>
            <shapeGeometry args={[logo]} />
            <meshStandardMaterial
              color="#ffe07a"
              emissive="#ffe07a"
              emissiveIntensity={0.35}
              roughness={0.4}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

const SIGN_HEIGHT = 0.95;
/** 전구가 켜지고 꺼진 색. 1보다 밝은 색은 화면에서 하얗게 뭉개져 쓰지 않는다. */
const BULB_ON = new Color('#fff2a8');
const BULB_WARM = new Color('#ff9d2e');
const BULB_OFF = new Color('#5b4a3f');

/** 간판 위아래와 앞판 윗변의 전구. 왼쪽부터 차례로 켠다. */
function bulbPositions({ halfWidth, halfDepth, height }: MachineSpec) {
  const front = halfDepth + PANEL_SKIN + 0.12;
  const count = Math.round((halfWidth * 2) / BULB_GAP);
  return Array.from({ length: count + 1 }, (_, index) => {
    const x = -halfWidth + (index * halfWidth * 2) / count;
    return [
      [x, height + 0.08, front + 0.1],
      [x, height - SIGN_HEIGHT, front + 0.1],
      [x, -0.05, front],
    ] as const;
  }).flat();
}

/** 동전을 넣기 전에는 꺼져 있고, 들어가면 전구가 차례로 켜지며 간판과 조명이 밝아진다. */
export function MachineLights({ session }: { session: ClawSession }) {
  const { halfWidth, halfDepth, height } = session.machine;
  const ambient = useRef<HemisphereLight>(null);
  const sun = useRef<DirectionalLight>(null);
  const bulbs = useRef<InstancedMesh>(null);
  const sign = useRef<MeshStandardMaterial>(null);
  const signLogos = useRef<(MeshStandardMaterial | null)[]>([]);
  const logo = useMemo(() => createLogoShape(0.8), []);
  const color = useMemo(() => new Color(), []);
  const positions = useMemo(
    () => bulbPositions(session.machine),
    [session.machine]
  );

  useLayoutEffect(() => {
    const matrix = new Matrix4();
    positions.forEach(([x, y, z], index) =>
      bulbs.current?.setMatrixAt(index, matrix.makeTranslation(x, y, z))
    );
    if (bulbs.current) bulbs.current.instanceMatrix.needsUpdate = true;
  }, [positions]);

  useFrame(({ clock }) => {
    const { power } = session;
    if (ambient.current) ambient.current.intensity = 0.75 + power * 1.25;
    if (sun.current) sun.current.intensity = 0.55 + power * 1.15;
    if (sign.current) sign.current.emissiveIntensity = power * 0.75;
    for (const material of signLogos.current)
      if (material) material.emissiveIntensity = power * 0.9;
    if (!bulbs.current) return;
    // 조준하는 동안 전구 불빛이 옆으로 흐른다.
    const shift = session.hasCalmLights
      ? 0
      : Math.floor(clock.elapsedTime * 4) % 2;
    for (let index = 0; index < positions.length; index += 1) {
      const isLit =
        power * (halfWidth * 2 + 0.1) > positions[index][0] + halfWidth;
      const isWarm = (Math.floor(index / 3) + shift) % 2 === 1;
      bulbs.current.setColorAt(
        index,
        color.copy(isLit ? (isWarm ? BULB_WARM : BULB_ON) : BULB_OFF)
      );
    }
    if (bulbs.current.instanceColor)
      bulbs.current.instanceColor.needsUpdate = true;
  });

  return (
    <>
      <hemisphereLight ref={ambient} args={['#ffffff', '#c9a27a', 0.75]} />
      <directionalLight
        ref={sun}
        position={[-4, 13, 7]}
        intensity={0.55}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={7}
        shadow-camera-bottom={-6}
        shadow-normalBias={0.03}
      />
      <group
        position={[0, height - SIGN_HEIGHT / 2 + 0.05, halfDepth + PANEL_SKIN]}
      >
        <mesh>
          <boxGeometry args={[halfWidth * 2 + 0.3, SIGN_HEIGHT, 0.2]} />
          <meshStandardMaterial
            ref={sign}
            color="#d95a12"
            emissive="#ff6a00"
            emissiveIntensity={0}
            roughness={0.6}
          />
        </mesh>
        {/* 가운데는 남은 시간 숫자가 덮는 자리라 로고를 양옆에 둔다. */}
        {[-0.55, 0.55].map(side => (
          <mesh key={side} position={[side * halfWidth, 0, 0.11]}>
            <shapeGeometry args={[logo]} />
            <meshStandardMaterial
              color="#fff2c9"
              emissive="#fff2c9"
              emissiveIntensity={0}
              ref={material => {
                signLogos.current[side < 0 ? 0 : 1] = material;
              }}
            />
          </mesh>
        ))}
      </group>
      <instancedMesh
        ref={bulbs}
        args={[undefined, undefined, positions.length]}
        frustumCulled={false}
      >
        <sphereGeometry args={[0.13, 12, 8]} />
        <meshBasicMaterial />
      </instancedMesh>
    </>
  );
}
