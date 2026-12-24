'use client';

import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type Ref,
} from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { PerspectiveCamera, Spherical, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import {
  computeCameraFrame,
  type SceneBox,
  type Vector,
} from './scene-model.ts';

export type SceneView = 'home' | 'top' | 'side';

export interface CameraRigHandle {
  show: (view: SceneView) => void;
  rotate: (degrees: number) => void;
  zoom: (factor: number) => void;
}

/** 후문이 오른쪽, 운전석이 왼쪽에 보이도록 차량 왼쪽에서 본다. */
const VIEW_DIRECTIONS: Record<SceneView, Vector> = {
  home: [0.85, 0.6, 1],
  top: [0, 1, 0.001],
  side: [0, 0.1, 1],
};
const MOVE_MS = 320;
const MAX_POLAR = Math.PI * 0.495;

interface CameraMove {
  from: Spherical;
  to: Spherical;
  startedAt: number;
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function CameraRig({
  bounds,
  bottomInset = 0,
  ref,
}: {
  bounds: SceneBox;
  bottomInset?: number;
  ref: Ref<CameraRigHandle>;
}) {
  const get = useThree(state => state.get);
  const camera = useThree(state => state.camera);
  const canvas = useThree(state => state.gl.domElement);
  const invalidate = useThree(state => state.invalidate);
  const width = useThree(state => state.size.width);
  const height = useThree(state => state.size.height);
  const controlsRef = useRef<OrbitControls | null>(null);
  const moveRef = useRef<CameraMove | null>(null);
  const viewRef = useRef<SceneView | 'free'>('home');
  const shownBoundsRef = useRef<SceneBox | null>(null);
  const fitDistanceRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    const controls = new OrbitControls(camera, canvas);
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.zoomSpeed = 1;
    controls.maxPolarAngle = MAX_POLAR;
    // 한 손가락으로 위아래로 밀면 페이지가 스크롤되고, 옆으로 밀면 회전한다.
    // 데스크톱에서는 캔버스 위 마우스 휠·트랙패드 핀치로 확대·축소한다.
    canvas.style.setProperty('touch-action', 'pan-y');
    const handleStart = () => {
      moveRef.current = null;
      viewRef.current = 'free';
    };
    const handleChange = () => invalidate();
    controls.addEventListener('start', handleStart);
    controls.addEventListener('change', handleChange);

    controlsRef.current = controls;
    return () => {
      controls.removeEventListener('start', handleStart);
      controls.removeEventListener('change', handleChange);
      controls.dispose();
      controlsRef.current = null;
    };
  }, [camera, canvas, invalidate]);

  const place = useCallback((position: Spherical) => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.object.position.setFromSpherical(position).add(controls.target);
    controls.update();
  }, []);

  const moveTo = useCallback(
    (to: Spherical, animate: boolean) => {
      const controls = controlsRef.current;
      if (!controls) return;
      if (!animate || prefersReducedMotion()) {
        moveRef.current = null;
        place(to);
      } else {
        const from = new Spherical().setFromVector3(
          controls.object.position.clone().sub(controls.target)
        );
        // 반대쪽으로 한 바퀴 돌지 않게 가까운 방향을 고른다.
        const turn = to.theta - from.theta;
        to.theta = from.theta + Math.atan2(Math.sin(turn), Math.cos(turn));
        moveRef.current = { from, to, startedAt: performance.now() };
      }
      invalidate();
    },
    [invalidate, place]
  );

  const applyFrame = useCallback(
    (view: SceneView | 'free', animate: boolean, preserveFreeZoom: boolean) => {
      const controls = controlsRef.current;
      const { size } = get();
      if (!controls || !(controls.object instanceof PerspectiveCamera)) return;
      if (size.width <= 0 || size.height <= 0) return;

      const lens = controls.object;
      const currentOffset = moveRef.current
        ? new Vector3().setFromSpherical(moveRef.current.to)
        : lens.position.clone().sub(controls.target);
      const currentRadius = currentOffset.length();
      const direction: Vector =
        view === 'free' && currentOffset.lengthSq() > 0
          ? (currentOffset.toArray() as Vector)
          : VIEW_DIRECTIONS[view === 'free' ? 'home' : view];

      const frame = computeCameraFrame({
        bounds,
        direction,
        fovDegrees: lens.fov,
        viewport: size,
        insets: { bottom: bottomInset },
      });
      if (!frame) return;

      lens.near = frame.near;
      lens.far = frame.far;
      if (frame.viewOffset) {
        lens.setViewOffset(
          frame.viewOffset.fullWidth,
          frame.viewOffset.fullHeight,
          frame.viewOffset.offsetX,
          frame.viewOffset.offsetY,
          frame.viewOffset.width,
          frame.viewOffset.height
        );
      } else {
        lens.clearViewOffset();
        lens.aspect = size.width / size.height;
        lens.updateProjectionMatrix();
      }

      controls.target.set(...frame.target);
      controls.minDistance = frame.minDistance;
      controls.maxDistance = frame.maxDistance;

      const previousFit = fitDistanceRef.current;
      const targetRadius =
        preserveFreeZoom &&
        view === 'free' &&
        previousFit !== null &&
        previousFit > 0 &&
        currentRadius > 0
          ? Math.min(
              Math.max(
                frame.distance * (currentRadius / previousFit),
                frame.minDistance
              ),
              frame.maxDistance
            )
          : frame.distance;

      fitDistanceRef.current = frame.distance;
      viewRef.current = view;
      moveTo(
        new Spherical().setFromVector3(
          new Vector3(...direction).setLength(targetRadius)
        ),
        animate
      );
    },
    [bottomInset, bounds, get, moveTo]
  );

  useLayoutEffect(() => {
    const isNewScene = shownBoundsRef.current !== bounds;
    shownBoundsRef.current = bounds;
    // 짐을 더하거나 패널 폭을 바꿔도 사용자가 돌려 둔 방향과 확대 비율은 유지한다.
    applyFrame(viewRef.current, false, !isNewScene);
  }, [applyFrame, bounds, bottomInset, camera, height, width]);

  useEffect(() => () => void (moveRef.current = null), []);

  useImperativeHandle(ref, () => {
    /** 움직이는 중에 다시 누르면 목표 위치에서 이어 간다. */
    const nudge = (change: (position: Spherical) => void) => {
      const controls = controlsRef.current;
      if (!controls) return;
      const next =
        moveRef.current?.to.clone() ??
        new Spherical().setFromVector3(
          controls.object.position.clone().sub(controls.target)
        );
      change(next);
      viewRef.current = 'free';
      moveTo(next, true);
    };

    return {
      show: view => applyFrame(view, true, false),
      rotate: degrees =>
        nudge(position => {
          position.theta += (degrees * Math.PI) / 180;
        }),
      zoom: factor =>
        nudge(position => {
          const { minDistance = 0, maxDistance = Infinity } =
            controlsRef.current ?? {};
          position.radius = Math.min(
            Math.max(position.radius / factor, minDistance),
            maxDistance
          );
        }),
    };
  }, [applyFrame, moveTo]);

  useFrame(() => {
    const move = moveRef.current;
    if (!move) return;
    const progress = Math.min(
      (performance.now() - move.startedAt) / MOVE_MS,
      1
    );
    const eased = 1 - (1 - progress) ** 3;
    const mix = (from: number, to: number) => from + (to - from) * eased;
    if (progress === 1) moveRef.current = null;
    place(
      new Spherical(
        mix(move.from.radius, move.to.radius),
        mix(move.from.phi, move.to.phi),
        mix(move.from.theta, move.to.theta)
      )
    );
    invalidate();
  });

  return null;
}
