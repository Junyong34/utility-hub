'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  CatmullRomCurve3,
  MathUtils,
  PMREMGenerator,
  SphereGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
  type Group,
  type Mesh,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import type { MachineLook } from '../game/machine-display.ts';
import {
  FINGER_HALF_THICKNESS,
  FINGER_HALF_WIDTH,
  FINGER_PROFILE,
  ROPE_TOP_GAP,
} from '../simulation/claw-simulation.ts';
import { PAINTS } from './cabinet-geometry.ts';
import { applyPose } from './pose.ts';

const UP = new Vector3(0, 1, 0);
const scratch = { top: new Vector3(), along: new Vector3() };

/** 물리의 발 상자를 따라 휘어진 갈고리. 두께와 폭도 물리와 같다. */
function createFingerGeometry(scale: number): BufferGeometry {
  const flatten = FINGER_HALF_WIDTH / FINGER_HALF_THICKNESS;
  const curve = new CatmullRomCurve3(
    FINGER_PROFILE.map(([out, up]) => new Vector3(out, up, 0))
  );
  const [tipOut, tipUp] = FINGER_PROFILE[FINGER_PROFILE.length - 1];
  const parts = [
    new TubeGeometry(curve, 24, FINGER_HALF_THICKNESS, 10).scale(1, 1, flatten),
    new SphereGeometry(1, 14, 10)
      .scale(0.1, 0.08, 0.15)
      .translate(tipOut, tipUp, 0),
    new SphereGeometry(1, 14, 10).scale(0.13, 0.13, 0.17),
  ];
  const merged = mergeGeometries(parts).scale(scale, scale, scale);
  parts.forEach(part => part.dispose());
  return merged;
}

const reflections = new WeakMap<WebGLRenderer, Texture>();

/** 금속에 비칠 방. 가게에서는 집게 여섯 개가 한 장을 함께 쓰고, 화면을 닫을 때 같이 사라진다. */
function reflectionOf(gl: WebGLRenderer): Texture {
  const made = reflections.get(gl);
  if (made) return made;
  const generator = new PMREMGenerator(gl);
  const { texture } = generator.fromScene(new RoomEnvironment(), 0.04);
  generator.dispose();
  reflections.set(gl, texture);
  return texture;
}

export function Claw({ session }: { session: MachineLook }) {
  const { fingerCount, scale } = session.machine.claw;
  const hub = useRef<Group>(null);
  const cable = useRef<Mesh>(null);
  const rail = useRef<Group>(null);
  const carriage = useRef<Mesh>(null);
  const fingers = useRef<(Group | null)[]>([]);
  const reflection = useThree(state => reflectionOf(state.gl));
  const finger = useMemo(() => createFingerGeometry(scale), [scale]);
  useEffect(() => () => finger.dispose(), [finger]);

  useFrame(() => {
    const { previous, current, progress, machine } = session;
    applyPose(hub.current, previous.hub, current.hub, progress);
    current.fingers.forEach((pose, index) =>
      applyPose(fingers.current[index], previous.fingers[index], pose, progress)
    );
    if (!hub.current) return;
    const x = MathUtils.lerp(previous.rail.x, current.rail.x, progress);
    const z = MathUtils.lerp(previous.rail.z, current.rail.z, progress);
    if (rail.current) rail.current.position.z = z;
    if (carriage.current) carriage.current.position.x = x;
    if (!cable.current) return;
    // 줄은 레일에서 집게까지 비스듬히 이어진다.
    const top = scratch.top.set(x, machine.height - ROPE_TOP_GAP, z);
    const along = scratch.along.copy(top).sub(hub.current.position);
    const length = Math.max(0.01, along.length());
    cable.current.position.copy(top).addScaledVector(along, -0.5);
    cable.current.scale.y = length;
    cable.current.quaternion.setFromUnitVectors(UP, along.divideScalar(length));
  });

  const chrome = (
    <meshStandardMaterial
      color="#e9e6e0"
      metalness={1}
      roughness={0.22}
      envMap={reflection}
      envMapIntensity={0.75}
    />
  );

  return (
    <>
      <mesh ref={cable}>
        <cylinderGeometry args={[0.055, 0.055, 1, 10]} />
        <meshStandardMaterial color="#4c3b33" />
      </mesh>
      <group ref={rail} position={[0, session.machine.height - 0.45, 0]}>
        <mesh>
          <boxGeometry args={[session.machine.halfWidth * 2, 0.16, 0.22]} />
          <meshStandardMaterial color="#8a5a3c" roughness={0.7} />
        </mesh>
        <mesh ref={carriage}>
          <boxGeometry args={[0.6, 0.3, 0.5]} />
          <meshStandardMaterial color="#4c3b33" roughness={0.6} />
        </mesh>
      </group>
      <group ref={hub}>
        <group scale={scale}>
          <mesh position={[0, 0.18, 0]} castShadow>
            <cylinderGeometry args={[0.32, 0.4, 0.5, 28]} />
            <meshStandardMaterial
              color={PAINTS[session.machine.id].body}
              roughness={0.3}
            />
          </mesh>
          <mesh position={[0, -0.1, 0]} castShadow>
            <cylinderGeometry args={[0.43, 0.43, 0.12, 28]} />
            {chrome}
          </mesh>
          <mesh position={[0, -0.2, 0]} scale={[0.26, 0.2, 0.26]}>
            <sphereGeometry args={[1, 20, 14]} />
            {chrome}
          </mesh>
        </group>
      </group>
      {Array.from({ length: fingerCount }, (_, index) => (
        <group
          key={index}
          ref={group => {
            fingers.current[index] = group;
          }}
        >
          <mesh
            geometry={finger}
            rotation={[0, (-index * 2 * Math.PI) / fingerCount, 0]}
            castShadow
          >
            {chrome}
          </mesh>
        </group>
      ))}
    </>
  );
}
