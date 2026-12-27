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

import { CARGO_VIEW_DIRECTION, type CargoMotion } from './cargo-layout.ts';
import {
  computeCameraFrame,
  type CameraFrame,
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
  fromTarget: Vector3;
  toTarget: Vector3;
  startedAt: number;
  durationMs: number;
}

/** 짐을 꺼내기 전의 구도. 거리는 화면에 맞춘 거리에 대한 비율로 남긴다. */
interface SavedView {
  view: SceneView | 'free';
  direction: Vector;
  zoomRatio: number;
}

export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function CameraRig({
  bounds,
  cargoBounds,
  motion,
  topInset = 0,
  bottomInset = 0,
  ref,
}: {
  bounds: SceneBox;
  /** 짐을 꺼내 보는 동안 맞출 범위. */
  cargoBounds: SceneBox | null;
  motion: CargoMotion;
  topInset?: number;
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
  const shownCargoRef = useRef<SceneBox | null>(null);
  const savedViewRef = useRef<SavedView | null>(null);
  const frameRef = useRef<CameraFrame | null>(null);

  /** 움직이는 중에는 출발점과 도착점을 모두 담고, 멈추면 도착한 구도의 한계를 쓴다. */
  const applyLimits = useCallback((from: Spherical | null) => {
    const controls = controlsRef.current;
    const frame = frameRef.current;
    if (!controls || !frame) return;
    const radius = from?.radius ?? frame.distance;
    controls.minDistance = Math.min(frame.minDistance, radius);
    controls.maxDistance = Math.max(frame.maxDistance, radius);
    if (controls.object instanceof PerspectiveCamera) {
      controls.object.near = Math.min(frame.near, radius / 50);
      controls.object.far = Math.max(frame.far, radius * 8);
      controls.object.updateProjectionMatrix();
    }
  }, []);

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
      // 되돌아가던 중에 직접 돌리면 그 자리에서 멈춘다.
      if (shownCargoRef.current === null) savedViewRef.current = null;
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

  const place = useCallback((position: Spherical, target: Vector3) => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.target.copy(target);
    controls.object.position.setFromSpherical(position).add(target);
    controls.update();
  }, []);

  const moveTo = useCallback(
    (to: Spherical, toTarget: Vector3, durationMs: number) => {
      const controls = controlsRef.current;
      if (!controls) return;
      if (durationMs <= 0 || prefersReducedMotion()) {
        moveRef.current = null;
        applyLimits(null);
        place(to, toTarget);
      } else {
        const fromTarget = controls.target.clone();
        const from = new Spherical().setFromVector3(
          controls.object.position.clone().sub(fromTarget)
        );
        // 반대쪽으로 한 바퀴 돌지 않게 가까운 방향을 고른다.
        const turn = to.theta - from.theta;
        to.theta = from.theta + Math.atan2(Math.sin(turn), Math.cos(turn));
        applyLimits(from);
        moveRef.current = {
          from,
          to,
          fromTarget,
          toTarget,
          startedAt: performance.now(),
          durationMs,
        };
      }
      invalidate();
    },
    [applyLimits, invalidate, place]
  );

  /** 지금 향하고 있는 구도. 움직이는 중이면 도착할 구도다. */
  const readView = useCallback((): SavedView | null => {
    const controls = controlsRef.current;
    if (!controls) return null;
    const offset = moveRef.current
      ? new Vector3().setFromSpherical(moveRef.current.to)
      : controls.object.position.clone().sub(controls.target);
    const radius = offset.length();
    const fitted = frameRef.current?.distance ?? 0;
    if (radius === 0) return null;
    return {
      view: viewRef.current,
      direction: offset.toArray() as Vector,
      zoomRatio: fitted > 0 ? radius / fitted : 1,
    };
  }, []);

  const applyFrame = useCallback(
    ({ view, direction, zoomRatio }: SavedView, durationMs: number) => {
      const controls = controlsRef.current;
      const { size } = get();
      if (!controls || !(controls.object instanceof PerspectiveCamera)) return;
      if (size.width <= 0 || size.height <= 0) return;

      const lens = controls.object;
      const frame = computeCameraFrame({
        bounds: cargoBounds ?? bounds,
        direction,
        fovDegrees: lens.fov,
        viewport: size,
        insets: { top: topInset, bottom: bottomInset },
      });
      if (!frame) return;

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

      frameRef.current = frame;
      viewRef.current = view;
      const radius = Math.min(
        Math.max(frame.distance * zoomRatio, frame.minDistance),
        frame.maxDistance
      );
      moveTo(
        new Spherical().setFromVector3(
          new Vector3(...direction).setLength(radius)
        ),
        new Vector3(...frame.target),
        durationMs
      );
    },
    [bottomInset, bounds, cargoBounds, get, moveTo, topInset]
  );

  /** 정해진 시점. 꺼내 본 상태의 ‘원위치’는 꺼낸 짐 전체를 내려다본다. */
  const fixedView = useCallback(
    (view: SceneView): SavedView => ({
      view,
      direction:
        view === 'home' && cargoBounds
          ? CARGO_VIEW_DIRECTION
          : VIEW_DIRECTIONS[view],
      zoomRatio: 1,
    }),
    [cargoBounds]
  );

  useLayoutEffect(() => {
    const isNewScene = shownBoundsRef.current !== bounds;
    const wasOpen = shownCargoRef.current !== null;
    shownBoundsRef.current = bounds;
    shownCargoRef.current = cargoBounds;
    const current = readView();

    if (cargoBounds && !wasOpen) {
      // 되돌아가던 중에 다시 꺼내면 처음 기억한 구도를 그대로 쓴다.
      savedViewRef.current ??= current;
      applyFrame(fixedView('home'), motion.remainingMs);
      return;
    }
    if (!cargoBounds && wasOpen && savedViewRef.current) {
      const saved = savedViewRef.current;
      const back = motion.moving ? motion.remainingMs : 0;
      if (back === 0) savedViewRef.current = null;
      applyFrame(
        saved.view === 'free'
          ? { ...saved, zoomRatio: isNewScene ? 1 : saved.zoomRatio }
          : fixedView(saved.view),
        back
      );
      return;
    }

    // 옮기는 동안 조작부 높이가 바뀌면 남은 시간 안에 새 구도로 이어 간다.
    const remaining = motion.moving ? motion.remainingMs : 0;
    if (!cargoBounds && remaining === 0) savedViewRef.current = null;
    // 짐을 더하거나 패널 폭을 바꿔도 사용자가 돌려 둔 방향과 확대 비율은 유지한다.
    applyFrame(
      viewRef.current === 'free' && current
        ? { ...current, zoomRatio: isNewScene ? 1 : current.zoomRatio }
        : fixedView(viewRef.current === 'free' ? 'home' : viewRef.current),
      remaining
    );
  }, [
    applyFrame,
    bounds,
    camera,
    cargoBounds,
    fixedView,
    height,
    motion,
    readView,
    width,
  ]);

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
      const target = moveRef.current?.toTarget ?? controls.target;
      change(next);
      viewRef.current = 'free';
      moveTo(next, target.clone(), MOVE_MS);
    };

    return {
      show: view => applyFrame(fixedView(view), MOVE_MS),
      rotate: degrees =>
        nudge(position => {
          position.theta += (degrees * Math.PI) / 180;
        }),
      zoom: factor =>
        nudge(position => {
          const { minDistance = 0, maxDistance = Infinity } =
            frameRef.current ?? {};
          position.radius = Math.min(
            Math.max(position.radius / factor, minDistance),
            maxDistance
          );
        }),
    };
  }, [applyFrame, fixedView, moveTo]);

  useFrame(() => {
    const move = moveRef.current;
    if (!move) return;
    const progress = prefersReducedMotion()
      ? 1
      : Math.min((performance.now() - move.startedAt) / move.durationMs, 1);
    const eased = 1 - (1 - progress) ** 3;
    const mix = (from: number, to: number) => from + (to - from) * eased;
    if (progress === 1) {
      moveRef.current = null;
      if (!cargoBounds) savedViewRef.current = null;
      applyLimits(null);
    }
    place(
      new Spherical(
        mix(move.from.radius, move.to.radius),
        mix(move.from.phi, move.to.phi),
        mix(move.from.theta, move.to.theta)
      ),
      move.fromTarget.clone().lerp(move.toTarget, eased)
    );
    invalidate();
  });

  return null;
}
