'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Shape, type Group, type MeshStandardMaterial } from 'three';

import { BRAND_MARK } from '@/config/brand';

import type { ClawSession } from '../game/claw-session.ts';
import { TRIM, cabinetFrame } from './cabinet-geometry.ts';

const COIN_RADIUS = 0.4;
const COIN_THICKNESS = 0.12;
/** 전체 진행 중 이만큼까지 날아오고, 나머지는 투입구로 들어간다. */
const ARRIVAL = 0.68;

/** 로고의 직선 경로(M·L·H·V·Z)를 동전에 새길 도형으로 바꾼다. */
export function createLogoShape(size: number): Shape {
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
  const { x, y, z } = cabinetFrame(session.machine).slot;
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
    <group position={[x, y, z]} rotation={[-0.12, 0, 0]}>
      <mesh castShadow>
        <boxGeometry args={[1.05, 1.4, 0.2]} />
        <meshStandardMaterial
          ref={glow}
          color={TRIM}
          emissive="#ffb300"
          roughness={0.45}
        />
      </mesh>
      <mesh position={[0, 0, 0.08]}>
        <boxGeometry args={[0.78, 1.12, 0.12]} />
        <meshStandardMaterial color="#a9a49b" roughness={0.35} />
      </mesh>
      <mesh position={[0, 0, 0.13]}>
        <boxGeometry args={[0.17, COIN_RADIUS * 2 + 0.06, 0.04]} />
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
  const target = cabinetFrame(session.machine).slot;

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
