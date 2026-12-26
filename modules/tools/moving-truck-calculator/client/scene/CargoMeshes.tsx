'use client';

import { useLayoutEffect, useMemo, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import type { DirectionalLight, InstancedMesh } from 'three';

import type { CargoMotion } from './cargo-layout.ts';
import { groupCargo, type CargoGroup } from './cargo-parts.ts';
import { getCargoKit, toShadeColor } from './cargo-shader.ts';
import type { SceneBox, SceneUnit, Vector } from './scene-model.ts';

function CargoMesh({
  group,
  motion,
}: {
  group: CargoGroup;
  motion: CargoMotion;
}) {
  const mesh = useRef<InstancedMesh>(null);
  const gl = useThree(state => state.gl);
  const invalidate = useThree(state => state.invalidate);
  const { form, material, instances } = group;
  const kit = getCargoKit(gl);
  const paint = kit.paint(material);
  const isClear = material.opacity !== undefined;

  useLayoutEffect(() => {
    instances.forEach(({ shade }, index) =>
      mesh.current?.setColorAt(index, toShadeColor(shade))
    );
    if (mesh.current?.instanceColor)
      mesh.current.instanceColor.needsUpdate = true;
  }, [instances]);

  useLayoutEffect(() => {
    const place = () => {
      if (!mesh.current) return;
      const { instanceMatrix } = mesh.current;
      let unitId: string | null = null;
      let offset: Vector = [0, 0, 0];
      instances.forEach((instance, index) => {
        // 한 짐의 부품은 이어서 나오므로 이동량을 한 번만 구한다.
        if (instance.unitId !== unitId) {
          unitId = instance.unitId;
          offset = motion.offsetOf(unitId);
        }
        const start = index * 16;
        instanceMatrix.array.set(instance.matrix, start);
        offset.forEach((value, axis) => {
          instanceMatrix.array[start + 12 + axis] += value;
        });
      });
      instanceMatrix.needsUpdate = true;
    };
    place();
    invalidate();
    return motion.subscribe(place);
  }, [instances, invalidate, motion]);

  // 도형의 실제 크기는 셰이더에서 정해지므로 화면 밖인지 미리 가려낼 수 없다.
  return (
    <instancedMesh
      ref={mesh}
      args={[kit.geometry(form), paint.surface, instances.length]}
      customDepthMaterial={paint.shadow}
      castShadow={!isClear}
      receiveShadow={!isClear}
      frustumCulled={false}
      dispose={null}
    />
  );
}

/** 짐 고르기 그림과 같은 부품과 재질로 짐을 그린다. */
export function CargoMeshes({
  units,
  motion,
}: {
  units: SceneUnit[];
  motion: CargoMotion;
}) {
  const groups = useMemo(() => groupCargo(units), [units]);
  return groups.map(group => (
    <CargoMesh
      key={`${group.key}:${group.instances.length}`}
      group={group}
      motion={motion}
    />
  ));
}

const LIGHT_DIRECTION: Vector = [3, 6, 5];
const SHADOW_MAP_SIZE = 2048;

/** 짐 위로 떨어지는 조명. 그림자는 짐이 바뀌거나 움직일 때만 다시 만든다. */
export function CargoLight({
  bounds,
  units,
  motion,
}: {
  bounds: SceneBox;
  units: SceneUnit[];
  motion: CargoMotion;
}) {
  const light = useRef<DirectionalLight>(null);
  const get = useThree(state => state.get);

  useLayoutEffect(() => {
    const { current } = light;
    if (!current) return;
    const radius = Math.hypot(...bounds.size) / 2;
    const scale = (radius * 2) / Math.hypot(...LIGHT_DIRECTION);
    current.target.position.set(...bounds.center);
    current.target.updateMatrixWorld();
    current.position
      .set(...LIGHT_DIRECTION)
      .multiplyScalar(scale)
      .add(current.target.position);
    const { camera } = current.shadow;
    camera.left = camera.bottom = -radius;
    camera.right = camera.top = radius;
    camera.near = radius * 0.5;
    camera.far = radius * 3.5;
    camera.updateProjectionMatrix();
    // 그림자 한 칸보다 조금 안쪽에서 재야 면에 줄무늬가 생기지 않는다.
    current.shadow.normalBias = (radius * 2 * 1.5) / SHADOW_MAP_SIZE;
  }, [bounds]);

  useLayoutEffect(() => {
    const refresh = () => {
      const { shadowMap } = get().gl;
      shadowMap.autoUpdate = false;
      shadowMap.needsUpdate = true;
    };
    refresh();
    return motion.subscribe(refresh);
  }, [bounds, get, motion, units]);

  return (
    <directionalLight
      ref={light}
      intensity={1.7}
      castShadow
      shadow-mapSize={[SHADOW_MAP_SIZE, SHADOW_MAP_SIZE]}
      shadow-bias={-0.0004}
    />
  );
}
