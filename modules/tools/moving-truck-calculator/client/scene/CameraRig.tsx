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

import { fitDistance, type SceneBox, type Vector } from './scene-model.ts';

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
/** 아래에 띄운 메뉴에 가리지 않게 장면을 맞출 세로 비율. */
const USABLE_HEIGHT = 0.75;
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
  ref,
}: {
  bounds: SceneBox;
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

  useLayoutEffect(() => {
    const controls = new OrbitControls(camera, canvas);
    controls.enablePan = false;
    controls.maxPolarAngle = MAX_POLAR;
    // 한 손가락으로 위아래로 밀면 페이지가 스크롤되고, 옆으로 밀면 회전한다.
    canvas.style.setProperty('touch-action', 'pan-y');
    const handleStart = () => {
      moveRef.current = null;
      viewRef.current = 'free';
    };
    const handleChange = () => invalidate();
    controls.addEventListener('start', handleStart);
    controls.addEventListener('change', handleChange);

    // 일반 휠은 페이지 스크롤에 양보하고 Ctrl·⌘ 휠과 트랙패드 벌리기만 확대에 쓴다.
    const container = canvas.parentElement;
    const releaseWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) event.stopPropagation();
    };
    container?.addEventListener('wheel', releaseWheel, {
      capture: true,
      passive: true,
    });

    controlsRef.current = controls;
    return () => {
      container?.removeEventListener('wheel', releaseWheel, { capture: true });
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

  const show = useCallback(
    (view: SceneView | 'free', animate: boolean) => {
      const controls = controlsRef.current;
      const { size } = get();
      if (!controls || !(controls.object instanceof PerspectiveCamera)) return;
      const lens = controls.object;
      const direction: Vector =
        view === 'free'
          ? lens.position.clone().sub(controls.target).toArray()
          : VIEW_DIRECTIONS[view];
      const usableFov =
        (Math.atan(Math.tan((lens.fov * Math.PI) / 360) * USABLE_HEIGHT) *
          360) /
        Math.PI;
      const distance = fitDistance(
        bounds,
        direction,
        usableFov,
        size.width / (size.height * USABLE_HEIGHT)
      );
      lens.near = distance / 50;
      lens.far = distance * 8;
      lens.updateProjectionMatrix();
      controls.target.set(...bounds.center);
      // 바라보는 점을 낮춰 장면을 아래쪽 메뉴 위로 올린다.
      controls.target.y -=
        distance *
        Math.tan((lens.fov * Math.PI) / 360) *
        (1 - USABLE_HEIGHT) *
        0.7;
      controls.minDistance = distance * 0.25;
      controls.maxDistance = distance * 2;
      viewRef.current = view;
      moveTo(
        new Spherical().setFromVector3(
          new Vector3(...direction).setLength(distance)
        ),
        animate
      );
    },
    [bounds, get, moveTo]
  );

  useLayoutEffect(() => {
    const isNewScene = shownBoundsRef.current !== bounds;
    shownBoundsRef.current = bounds;
    // 짐을 더해도 사용자가 돌려 둔 방향은 유지하고 거리만 다시 맞춘다.
    if (isNewScene) show(viewRef.current, false);
    else if (viewRef.current !== 'free') show(viewRef.current, false);
  }, [bounds, camera, height, show, width]);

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
      show: view => show(view, true),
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
  }, [moveTo, show]);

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
