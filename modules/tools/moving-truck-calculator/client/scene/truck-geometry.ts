import {
  BoxGeometry,
  BufferAttribute,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Shape,
  Vector2,
  type BufferGeometry,
} from 'three';
import {
  mergeGeometries,
  toCreasedNormals,
} from 'three/addons/utils/BufferGeometryUtils.js';

import type { TruckPart, TruckTone, TruckWheel } from './truck-shape.ts';

export type TruckColors = Record<TruckTone, string>;

/** 이보다 완만하게 꺾인 면은 이어진 곡면으로 보이게 한다. */
const CREASE_ANGLE = 0.6;
const BOLT_COUNT = 6;

function paint(geometry: BufferGeometry, color: string): BufferGeometry {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  if (flat !== geometry) geometry.dispose();
  flat.deleteAttribute('uv');
  flat.clearGroups();
  const { r, g, b } = new Color(color);
  const colors = new Float32Array(flat.getAttribute('position').count * 3);
  for (let index = 0; index < colors.length; index += 3) {
    colors.set([r, g, b], index);
  }
  flat.setAttribute('color', new BufferAttribute(colors, 3));
  return flat;
}

function extrudePart({ profile, y, bevel }: TruckPart): BufferGeometry {
  const shape = new Shape(
    profile.map(([x, z]) => new Vector2(x / 1000, z / 1000))
  );
  const depth = (y[1] - y[0]) / 1000;
  const bevelDepth = bevel ? bevel.depth / 1000 : 0;
  const inset = bevel ? bevel.inset / 1000 : 0;
  const geometry = new ExtrudeGeometry(shape, {
    depth: depth - bevelDepth * 2,
    bevelEnabled: bevel !== undefined,
    bevelThickness: bevelDepth,
    bevelSize: inset,
    bevelOffset: -inset,
    bevelSegments: 4,
    steps: 1,
  });
  // 차량의 폭 방향 y는 장면의 −z다.
  geometry.translate(0, 0, bevelDepth - y[1] / 1000);
  const creased = toCreasedNormals(geometry, CREASE_ANGLE);
  if (creased !== geometry) geometry.dispose();
  return creased;
}

function wheelGeometries(
  { x, y, z, radius, width }: TruckWheel,
  outward: 1 | -1,
  colors: TruckColors
): BufferGeometry[] {
  const [r, w] = [radius / 1000, width / 1000];
  const disc = (size: number, thickness: number, offset: number) =>
    new CylinderGeometry(size, size, thickness, 28)
      .rotateX(Math.PI / 2)
      .translate(0, 0, outward * offset);
  const face = w / 2;
  const parts = [
    paint(disc(r, w * 0.84, 0), colors.tire),
    paint(disc(r * 0.94, w, 0), colors.tire),
    paint(disc(r * 0.62, 0.02, face), colors.metal),
    paint(disc(r * 0.52, 0.02, face + 0.004), colors.chassis),
    paint(disc(r * 0.45, 0.03, face + 0.006), colors.metal),
    paint(disc(r * 0.17, 0.06, face + 0.012), colors.dark),
    ...Array.from({ length: BOLT_COUNT }, (_, index) => {
      const angle = (index / BOLT_COUNT) * Math.PI * 2;
      const size = r * 0.08;
      return paint(
        new BoxGeometry(size, size, 0.05).translate(
          Math.cos(angle) * r * 0.31,
          Math.sin(angle) * r * 0.31,
          outward * (face + 0.004)
        ),
        colors.dark
      );
    }),
  ];
  return parts.map(part => part.translate(x / 1000, z / 1000, -y / 1000));
}

/** 부품을 정점 색을 넣은 형상 하나로 합쳐 차량마다 한 번에 그린다. */
export function buildTruckGeometry(
  parts: readonly TruckPart[],
  wheels: readonly TruckWheel[],
  colors: TruckColors
): BufferGeometry {
  const middle =
    wheels.reduce((sum, wheel) => sum + wheel.y, 0) / (wheels.length || 1);
  const geometries = [
    ...parts.map(part => paint(extrudePart(part), colors[part.tone])),
    ...wheels.flatMap(wheel =>
      wheelGeometries(wheel, wheel.y < middle ? 1 : -1, colors)
    ),
  ];
  const merged = mergeGeometries(geometries);
  geometries.forEach(geometry => geometry.dispose());
  return merged;
}
