'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  AdditiveBlending,
  Color,
  LatheGeometry,
  Vector2,
  type DirectionalLight,
  type Group,
  type HemisphereLight,
  type Mesh,
  type MeshBasicMaterial,
  type MeshStandardMaterial,
} from 'three';

import { canPressDrop } from '../../domain/play-state.ts';
import type { ClawSession } from '../game/claw-session.ts';
import type { MachineLook } from '../game/machine-display.ts';
import {
  INK,
  TRIM,
  cabinetFrame,
  cabinetGeometry,
  createStripGeometry,
  lightStrips,
  stripHalos,
} from './cabinet-geometry.ts';
import {
  createSignTexture,
  createWallTexture,
  paint,
} from './machine-themes.ts';

/** 이보다 내려다보면 지붕이 인형을 가려서 숨긴다. */
const ROOF_HIDE_TILT = 0.7;
const STICK_LEAN = 0.4;
const BUTTON_TRAVEL = 0.09;
const STRIP_OFF = new Color('#8d8590');
const SIGN_OFF = new Color('#a59ca6');
const SIGN_ON = new Color('#ffffff');
const HALO_WIDTH = 0.8;
const HALO_OPACITY = 0.2;

/** 띠에서 위아래로, 또 양 끝으로 옅어지는 빛 */
function createHaloTexture() {
  const fade = (gradient: CanvasGradient, edge: number) => {
    gradient.addColorStop(0, 'rgba(255,255,255,0)');
    gradient.addColorStop(edge, 'rgba(255,255,255,1)');
    gradient.addColorStop(1 - edge, 'rgba(255,255,255,1)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    return gradient;
  };
  return paint(128, 64, context => {
    context.fillStyle = fade(context.createLinearGradient(0, 0, 0, 64), 0.5);
    context.fillRect(0, 0, 128, 64);
    context.globalCompositeOperation = 'destination-in';
    context.fillStyle = fade(context.createLinearGradient(0, 0, 128, 0), 0.12);
    context.fillRect(0, 0, 128, 64);
  });
}

/** 테두리를 따라 고르게 켜지는 불빛 띠. 조준하는 동안 천천히 숨 쉬듯 밝아진다. */
function LightStrips({
  session,
  part,
}: {
  session: MachineLook;
  part: 'body' | 'roof';
}) {
  const { machine } = session;
  const strips = useMemo(() => lightStrips(machine)[part], [machine, part]);
  const geometry = useMemo(() => createStripGeometry(strips), [strips]);
  const halo = useMemo(() => createHaloTexture(), []);
  const lit = useMemo(() => new Color(machine.theme.light), [machine]);
  const line = useRef<MeshBasicMaterial>(null);
  const glows = useRef<(MeshBasicMaterial | null)[]>([]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => halo.dispose(), [halo]);

  useFrame(({ clock }) => {
    const breath =
      session.hasCalmLights || !canPressDrop(session.current.phase)
        ? 1
        : 0.8 + Math.sin(clock.elapsedTime * 3) * 0.2;
    line.current?.color.copy(STRIP_OFF).lerp(lit, session.power);
    for (const glow of glows.current)
      if (glow) glow.opacity = session.power * breath * HALO_OPACITY;
  });

  return (
    <>
      <mesh geometry={geometry}>
        <meshBasicMaterial ref={line} />
      </mesh>
      {stripHalos(strips).map(({ length, turn, at }, index) => (
        <mesh key={index} position={at} rotation={[0, 0, turn]} renderOrder={4}>
          <planeGeometry args={[length, HALO_WIDTH]} />
          <meshBasicMaterial
            ref={material => {
              glows.current[index] = material;
            }}
            map={halo}
            color={lit}
            transparent
            opacity={0}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}
    </>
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

/** 엄지를 얹는 오목하고 납작한 손잡이 */
function createStickCap() {
  return new LatheGeometry(
    [
      [0, 0],
      [0.34, 0.02],
      [0.43, 0.08],
      [0.45, 0.16],
      [0.4, 0.23],
      [0.32, 0.23],
      [0.2, 0.17],
      [0, 0.14],
    ].map(([radius, y]) => new Vector2(radius, y)),
    36
  );
}

/** 화면의 막대와 버튼을 누르면 기계의 막대와 버튼도 같이 움직인다. */
function Controls({ session }: { session: MachineLook }) {
  const { stick, dropButton, consoleTilt } = cabinetFrame(session.machine);
  const lever = useRef<Group>(null);
  const button = useRef<Mesh>(null);
  const ring = useRef<MeshBasicMaterial>(null);
  const cap = useMemo(() => createStickCap(), []);
  const lit = useMemo(() => new Color(session.machine.theme.light), [session]);
  useEffect(() => () => cap.dispose(), [cap]);

  useFrame((_, elapsed) => {
    ring.current?.color.copy(STRIP_OFF).lerp(lit, session.power);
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
        <mesh position={[0, 0.16, 0]}>
          <cylinderGeometry args={[0.13, 0.36, 0.3, 28]} />
          <meshStandardMaterial color={INK} roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.42, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 0.44, 16]} />
          <meshStandardMaterial color="#d9d5de" roughness={0.25} />
        </mesh>
        <mesh geometry={cap} position={[0, 0.6, 0]} castShadow>
          <meshStandardMaterial
            color={session.machine.theme.body}
            roughness={0.35}
          />
        </mesh>
      </group>
      <mesh
        position={[stick.x, stick.y + 0.1, stick.z]}
        rotation={[consoleTilt + Math.PI / 2, 0, 0]}
      >
        <torusGeometry args={[0.5, 0.045, 10, 40]} />
        <meshBasicMaterial ref={ring} />
      </mesh>
      <mesh
        ref={button}
        position={[dropButton.x, dropButton.y, dropButton.z]}
        rotation={[consoleTilt, 0, 0]}
      >
        <cylinderGeometry args={[0.52, 0.52, 0.24, 32]} />
        <meshStandardMaterial
          color={session.machine.theme.deep}
          roughness={0.3}
        />
      </mesh>
    </>
  );
}

function Roof({ session }: { session: MachineLook }) {
  const { machine } = session;
  const roof = useRef<Group>(null);
  const face = useRef<MeshBasicMaterial>(null);
  const { theme } = machine;
  const texture = useMemo(
    () => createSignTexture(machine.name, theme.sign),
    [machine, theme]
  );
  const { sign } = cabinetFrame(machine);

  useEffect(() => () => texture.dispose(), [texture]);
  useFrame(() => {
    if (roof.current) roof.current.visible = session.view.tilt < ROOF_HIDE_TILT;
    face.current?.color.copy(SIGN_OFF).lerp(SIGN_ON, session.power);
  });

  return (
    <group ref={roof}>
      <mesh geometry={cabinetGeometry(machine).roof}>
        <meshStandardMaterial vertexColors roughness={0.32} />
      </mesh>
      <mesh position={[0, sign.y, sign.z + 0.03]}>
        <planeGeometry args={[sign.width, sign.height]} />
        <meshBasicMaterial
          ref={face}
          map={texture}
          transparent
          depthWrite={false}
        />
      </mesh>
      <LightStrips session={session} part="roof" />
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
        <meshStandardMaterial color={TRIM} roughness={0.5} />
      </mesh>
      <mesh position={[x, rimHeight, z - edge]}>
        <boxGeometry args={[size + 0.1, 0.08, 0.1]} />
        <meshStandardMaterial color={TRIM} roughness={0.5} />
      </mesh>
    </group>
  );
}

export function Cabinet({ session }: { session: MachineLook }) {
  const { machine } = session;
  const { halfWidth, halfDepth, height } = machine;
  const backlight = useRef<MeshStandardMaterial>(null);
  const wall = useMemo(() => createWallTexture(machine.theme), [machine]);
  useEffect(() => () => wall.dispose(), [wall]);
  useFrame(() => {
    if (backlight.current)
      backlight.current.emissiveIntensity = session.power * 0.24;
  });

  return (
    <>
      <mesh geometry={cabinetGeometry(machine).body} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.35} />
      </mesh>
      <mesh position={[0, height / 2, -halfDepth]} receiveShadow>
        <planeGeometry args={[halfWidth * 2, height]} />
        <meshStandardMaterial
          ref={backlight}
          map={wall}
          emissive="#ffffff"
          emissiveMap={wall}
          emissiveIntensity={0}
          roughness={0.9}
        />
      </mesh>
      <LightStrips session={session} part="body" />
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
      <hemisphereLight ref={ambient} args={['#ffffff', '#d9c9d6', 1.35]} />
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
