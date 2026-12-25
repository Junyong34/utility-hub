import type { VehicleSpec } from '../../domain/types.ts';
import { buildTruckShape, type TruckTone } from './truck-shape.ts';

export type OutlineTone = TruckTone | 'panel';

export interface TruckOutline {
  lengthMm: number;
  heightMm: number;
  /** 먼저 그릴 것부터 놓인 SVG 경로. 왼쪽 위가 원점이고 단위는 mm다. */
  layers: { tone: OutlineTone; path: string }[];
}

type Point = readonly [number, number];

const cache = new WeakMap<VehicleSpec, TruckOutline>();

function circle(x: number, z: number, radius: number): Point[] {
  return Array.from({ length: 24 }, (_, index) => {
    const angle = (index / 24) * Math.PI * 2;
    return [x + Math.cos(angle) * radius, z + Math.sin(angle) * radius];
  });
}

/** 3D 트럭의 부품을 옆에서 본 그림으로 바꾼다. 캡이 왼쪽이다. */
export function buildTruckOutline(vehicle: VehicleSpec): TruckOutline {
  const cached = cache.get(vehicle);
  if (cached) return cached;

  const { length, width, height } = vehicle.innerMm;
  const shape = buildTruckShape(vehicle);
  const wall = Math.max(
    ...shape.shell.flatMap(({ profile }) => profile.map(([, z]) => z - height))
  );
  // 옆에서 볼 때 앞에 오는 면(y가 작은 쪽)일수록 나중에 그린다.
  const pieces = [
    ...[...shape.body, ...shape.shell]
      .filter(part => part.y[0] < width / 2)
      .map(({ tone, profile, y }) => ({
        tone: tone as OutlineTone,
        points: profile as Point[],
        y: y[0],
      })),
    {
      tone: 'panel' as const,
      points: [
        [-wall, 0],
        [-wall, height + wall],
        [length + wall, height + wall],
        [length + wall, 0],
      ] as Point[],
      y: 0,
    },
    ...shape.wheels
      .filter(wheel => wheel.y < width / 2)
      .flatMap(({ x, z, radius, y, width: tireWidth }) =>
        (
          [
            ['tire', 1],
            ['metal', 0.6],
            ['dark', 0.2],
          ] as const
        ).map(([tone, ratio]) => ({
          tone,
          points: circle(x, z, radius * ratio),
          y: y - tireWidth / 2,
        }))
      ),
  ].sort((a, b) => b.y - a.y);

  const all = pieces.flatMap(({ points }) => points);
  const left = Math.min(...all.map(([x]) => x));
  const right = Math.max(...all.map(([x]) => x));
  const top = Math.max(...all.map(([, z]) => z));
  const toPath = (points: readonly Point[]) =>
    `M${points
      .map(([x, z]) => `${Math.round(x - left)} ${Math.round(top - z)}`)
      .join('L')}Z`;

  const layers: TruckOutline['layers'] = [];
  for (const { tone, points } of pieces) {
    const last = layers.at(-1);
    if (last?.tone === tone) last.path += toPath(points);
    else layers.push({ tone, path: toPath(points) });
  }
  const outline = {
    lengthMm: Math.ceil(right - left),
    heightMm: Math.ceil(top + shape.bedMm),
    layers,
  };
  cache.set(vehicle, outline);
  return outline;
}
