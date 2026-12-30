'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils, type Group, type MeshStandardMaterial } from 'three';

import type { DollId } from '../../domain/dolls.ts';
import type { ClawSession } from '../game/claw-session.ts';
import { TRIM, cabinetFrame } from './cabinet-geometry.ts';
import { createPlushMaterial, type DollModels } from './doll-models.ts';
import { THEMES } from './machine-themes.ts';

const DOOR_WIDTH = 2.3;
const DOOR_HEIGHT = 1.5;
const DOLL_HEIGHT = 1.25;
/** 인형 여러 개가 나란히 있어도 문 안에 들어가게 한 칸의 너비를 나눈다. */
const MAX_SLOT = 1.5;
/** 문 안은 얕아서 꺼내기 전의 인형을 앞뒤로 눌러 그린다. */
const SQUASHED = 0.45;
/** 전체 진행 중 이만큼까지 문이 열리고, 나머지 동안 인형이 나온다. */
const OPENED = 0.25;
const OPEN_ANGLE = -1.9;

const { clamp, lerp, smoothstep } = MathUtils;

function Prize({
  id,
  x,
  slot,
  session,
  models: { geometries },
  material,
}: {
  id: DollId;
  x: number;
  slot: number;
  session: ClawSession;
  models: DollModels;
  material: MeshStandardMaterial;
}) {
  const doll = useRef<Group>(null);
  const geometry = geometries[id];
  const fit = useMemo(() => {
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox!;
    return {
      scale: Math.min(DOLL_HEIGHT / (max.y - min.y), slot / (max.x - min.x)),
      center: [
        -(min.x + max.x) / 2,
        -(min.y + max.y) / 2,
        -(min.z + max.z) / 2,
      ] as const,
    };
  }, [geometry, slot]);

  useFrame(() => {
    if (!doll.current) return;
    const progress = session.takeProgress ?? 0;
    const out = clamp((progress - OPENED) / (1 - OPENED), 0, 1);
    // 문 앞으로 나와 한 바퀴 돌며 보이고, 화면 아래 바구니로 내려간다.
    const forward = smoothstep(out, 0, 0.55);
    const down = smoothstep(out, 0.65, 1);
    const { position, rotation, scale } = doll.current;
    position.set(
      x * (1 + forward * 0.4),
      forward * 0.5 - down * 4,
      0.35 + forward * 2.2
    );
    rotation.y = forward * Math.PI * 2;
    const size = fit.scale * (1 + forward * 0.15);
    scale.set(size, size, size * lerp(SQUASHED, 1, clamp(forward * 4, 0, 1)));
  });

  return (
    <group ref={doll}>
      <mesh geometry={geometry} material={material} position={fit.center} />
    </group>
  );
}

/** 뽑은 인형이 나오는 문. 꺼내면 위로 열리고 인형이 앞으로 나온다. */
export function PrizeDoor({
  session,
  models,
  prizes,
}: {
  session: ClawSession;
  models: DollModels;
  prizes: readonly DollId[];
}) {
  const { door } = cabinetFrame(session.machine);
  const flap = useRef<Group>(null);
  const glow = useRef<MeshStandardMaterial>(null);
  const material = useMemo(
    () => createPlushMaterial(models.unit),
    [models.unit]
  );
  useEffect(() => () => material.dispose(), [material]);
  const slot = Math.min(MAX_SLOT, (DOOR_WIDTH - 0.1) / prizes.length);

  useFrame(({ clock }, elapsed) => {
    const progress = session.takeProgress;
    if (flap.current) {
      const target = progress === null ? 0 : OPEN_ANGLE;
      const ratio = 1 - Math.exp(-10 * Math.min(0.1, elapsed));
      flap.current.rotation.x += (target - flap.current.rotation.x) * ratio;
    }
    // 꺼내기를 기다리는 동안 문틀이 천천히 밝아졌다 어두워진다.
    if (glow.current)
      glow.current.emissiveIntensity =
        prizes.length > 0 && progress === null
          ? 0.55 + Math.sin(clock.elapsedTime * 3) * 0.35
          : 0;
  });

  return (
    <group position={[door.x, door.y, door.z]}>
      <mesh position={[0, DOOR_HEIGHT / 2 + 0.12, 0.35]}>
        <boxGeometry args={[DOOR_WIDTH + 0.5, 0.24, 0.8]} />
        <meshStandardMaterial
          ref={glow}
          color={TRIM}
          emissive="#ffb300"
          emissiveIntensity={0}
          roughness={0.5}
        />
      </mesh>
      {prizes.map((id, index) => (
        <Prize
          key={`${id}-${index}`}
          id={id}
          x={(index - (prizes.length - 1) / 2) * slot}
          slot={slot}
          session={session}
          models={models}
          material={material}
        />
      ))}
      <group ref={flap} position={[0, DOOR_HEIGHT / 2, 0.72]}>
        <mesh position={[0, -DOOR_HEIGHT / 2, 0]} renderOrder={4}>
          <boxGeometry args={[DOOR_WIDTH, DOOR_HEIGHT, 0.05]} />
          <meshStandardMaterial
            color="#ffd9a0"
            transparent
            opacity={0.28}
            roughness={0.1}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0, -DOOR_HEIGHT + 0.08, 0.02]} renderOrder={5}>
          <boxGeometry args={[DOOR_WIDTH, 0.16, 0.1]} />
          <meshStandardMaterial
            color={THEMES[session.machine.id].body}
            roughness={0.4}
          />
        </mesh>
      </group>
    </group>
  );
}
