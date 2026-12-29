'use client';

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  CanvasTexture,
  Color,
  Matrix4,
  SRGBColorSpace,
  type DirectionalLight,
  type Group,
  type HemisphereLight,
  type InstancedMesh,
  type Mesh,
  type MeshStandardMaterial,
} from 'three';

import { canPressDrop } from '../../domain/play-state.ts';
import type { ClawSession } from '../game/claw-session.ts';
import type { MachineLook } from '../game/machine-display.ts';
import {
  PAINTS,
  bulbPositions,
  cabinetFrame,
  createBodyGeometry,
  createRoofGeometry,
} from './cabinet-geometry.ts';

/** 이보다 내려다보면 지붕이 인형을 가려서 숨긴다. */
const ROOF_HIDE_TILT = 0.7;
const STICK_LEAN = 0.4;
const BUTTON_TRAVEL = 0.09;
/** 전구가 켜지고 꺼진 색. 1보다 밝은 색은 화면에서 하얗게 뭉개져 쓰지 않는다. */
const BULB_ON = new Color('#fff2a8');
const BULB_WARM = new Color('#ff9d2e');
const BULB_OFF = new Color('#7a6250');

export function createSignTexture(text: string): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const context = canvas.getContext('2d');
  if (context) {
    context.fillStyle = '#fff2cd';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#211712';
    context.font = `700 128px ${getComputedStyle(document.body).fontFamily}`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, canvas.width / 2, canvas.height / 2 + 6);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function Bulbs({
  session,
  positions,
}: {
  session: MachineLook;
  positions: readonly (readonly [number, number, number])[];
}) {
  const mesh = useRef<InstancedMesh>(null);
  const color = useMemo(() => new Color(), []);
  const { width } = cabinetFrame(session.machine);

  useLayoutEffect(() => {
    if (!mesh.current) return;
    const matrix = new Matrix4();
    positions.forEach(([x, y, z], index) =>
      mesh.current?.setMatrixAt(index, matrix.makeTranslation(x, y, z))
    );
    mesh.current.instanceMatrix.needsUpdate = true;
  }, [positions]);

  useFrame(({ clock }) => {
    if (!mesh.current) return;
    // 조준하는 동안 전구 불빛이 옆으로 흐른다.
    const shift = session.hasCalmLights
      ? 0
      : Math.floor(clock.elapsedTime * 4) % 2;
    positions.forEach(([x], index) => {
      const isLit = session.power * (width + 0.2) > x + width / 2;
      const isWarm = (index + shift) % 2 === 1;
      mesh.current?.setColorAt(
        index,
        color.copy(isLit ? (isWarm ? BULB_WARM : BULB_ON) : BULB_OFF)
      );
    });
    if (mesh.current.instanceColor)
      mesh.current.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, positions.length]}
      frustumCulled={false}
    >
      <sphereGeometry args={[0.13, 12, 8]} />
      <meshBasicMaterial />
    </instancedMesh>
  );
}

function Glass({
  size,
  at,
  opacity,
}: {
  size: [number, number, number];
  at: [number, number, number];
  opacity: number;
}) {
  return (
    <mesh position={at} renderOrder={3}>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color="#ffffff"
        transparent
        opacity={opacity}
        roughness={0.05}
        depthWrite={false}
      />
    </mesh>
  );
}

/** 화면의 막대와 버튼을 누르면 기계의 막대와 버튼도 같이 움직인다. */
function Controls({ session }: { session: MachineLook }) {
  const { stick, dropButton, consoleTilt } = cabinetFrame(session.machine);
  const lever = useRef<Group>(null);
  const button = useRef<Mesh>(null);

  useFrame((_, elapsed) => {
    const ratio = 1 - Math.exp(-14 * Math.min(0.1, elapsed));
    if (lever.current) {
      const { moveX, moveZ } = session.push;
      const { rotation } = lever.current;
      rotation.x += (consoleTilt + moveZ * STICK_LEAN - rotation.x) * ratio;
      rotation.z += (-moveX * STICK_LEAN - rotation.z) * ratio;
    }
    if (button.current) {
      const { phase } = session.current;
      const isDown = phase !== 'READY' && !canPressDrop(phase);
      const y = dropButton.y - (isDown ? BUTTON_TRAVEL : 0);
      button.current.position.y += (y - button.current.position.y) * ratio;
    }
  });

  return (
    <>
      <group ref={lever} position={[stick.x, stick.y, stick.z]}>
        <mesh position={[0, 0.45, 0]}>
          <cylinderGeometry args={[0.09, 0.09, 0.9, 14]} />
          <meshStandardMaterial color="#cfcac2" roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.98, 0]} castShadow>
          <sphereGeometry args={[0.32, 24, 16]} />
          <meshStandardMaterial
            color={PAINTS[session.machine.id].body}
            roughness={0.3}
          />
        </mesh>
      </group>
      <mesh
        ref={button}
        position={[dropButton.x, dropButton.y, dropButton.z]}
        rotation={[consoleTilt, 0, 0]}
      >
        <cylinderGeometry args={[0.52, 0.52, 0.24, 32]} />
        <meshStandardMaterial
          color={PAINTS[session.machine.id].deep}
          roughness={0.3}
        />
      </mesh>
    </>
  );
}

function Roof({ session }: { session: MachineLook }) {
  const { machine } = session;
  const roof = useRef<Group>(null);
  const face = useRef<MeshStandardMaterial>(null);
  const geometry = useMemo(() => createRoofGeometry(machine), [machine]);
  const texture = useMemo(() => createSignTexture(machine.name), [machine]);
  const { sign } = cabinetFrame(machine);
  const bulbs = useMemo(() => bulbPositions(machine).roof, [machine]);

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => texture.dispose(), [texture]);
  useFrame(() => {
    if (roof.current) roof.current.visible = session.view.tilt < ROOF_HIDE_TILT;
    if (face.current) face.current.emissiveIntensity = session.power * 0.55;
  });

  return (
    <group ref={roof}>
      <mesh geometry={geometry}>
        <meshStandardMaterial vertexColors roughness={0.55} />
      </mesh>
      <mesh position={[0, sign.y, sign.z + 0.08]}>
        <planeGeometry args={[sign.width - 0.2, sign.height - 0.12]} />
        <meshStandardMaterial
          ref={face}
          map={texture}
          emissive="#ffe9a8"
          emissiveMap={texture}
          emissiveIntensity={0}
          roughness={0.6}
        />
      </mesh>
      <Bulbs session={session} positions={bulbs} />
    </group>
  );
}

/** 출구 위에서 누르면 턱이 바닥 아래로 내려갔다가 다시 올라온다. */
function ChuteRim({ session }: { session: MachineLook }) {
  const { x, z, size, rimHeight } = session.machine.chute;
  const edge = size / 2 + 0.04;
  const rim = useRef<Group>(null);

  useFrame((_, elapsed) => {
    if (!rim.current) return;
    const { position } = rim.current;
    const y = session.current.isRimDown ? -rimHeight - 0.1 : 0;
    position.y +=
      (y - position.y) * (1 - Math.exp(-14 * Math.min(0.1, elapsed)));
  });

  return (
    <group ref={rim}>
      <Glass
        size={[0.08, rimHeight, size]}
        at={[x - edge, rimHeight / 2, z]}
        opacity={0.3}
      />
      <Glass
        size={[size, rimHeight, 0.08]}
        at={[x, rimHeight / 2, z - edge]}
        opacity={0.3}
      />
      <mesh position={[x - edge, rimHeight, z]}>
        <boxGeometry args={[0.1, 0.08, size + 0.1]} />
        <meshStandardMaterial color="#fff2cd" roughness={0.5} />
      </mesh>
      <mesh position={[x, rimHeight, z - edge]}>
        <boxGeometry args={[size + 0.1, 0.08, 0.1]} />
        <meshStandardMaterial color="#fff2cd" roughness={0.5} />
      </mesh>
    </group>
  );
}

export function Cabinet({ session }: { session: MachineLook }) {
  const { machine } = session;
  const { halfWidth, halfDepth, height } = machine;
  const geometry = useMemo(() => createBodyGeometry(machine), [machine]);
  const bulbs = useMemo(() => bulbPositions(machine).body, [machine]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <>
      <mesh geometry={geometry} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.6} />
      </mesh>
      <Bulbs session={session} positions={bulbs} />
      <Controls session={session} />
      <ChuteRim session={session} />
      {[-1, 1].map(side => (
        <Glass
          key={side}
          size={[0.04, height, halfDepth * 2]}
          at={[side * (halfWidth + 0.1), height / 2, 0]}
          opacity={0.08}
        />
      ))}
      <Glass
        size={[halfWidth * 2, height, 0.04]}
        at={[0, height / 2, halfDepth + 0.15]}
        opacity={0.06}
      />
      <Roof session={session} />
    </>
  );
}

/** 동전을 넣기 전에는 어둡고, 들어가면 간판과 함께 밝아진다. */
export function MachineLights({ session }: { session: ClawSession }) {
  const ambient = useRef<HemisphereLight>(null);
  const sun = useRef<DirectionalLight>(null);

  useFrame(() => {
    const { power } = session;
    if (ambient.current) ambient.current.intensity = 1.35 + power * 0.85;
    if (sun.current) sun.current.intensity = 1 + power * 0.9;
  });

  return (
    <>
      <hemisphereLight ref={ambient} args={['#ffffff', '#e0b488', 1.35]} />
      <directionalLight
        ref={sun}
        position={[-4, 13, 7]}
        intensity={1}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-5}
        shadow-normalBias={0.03}
      />
    </>
  );
}
