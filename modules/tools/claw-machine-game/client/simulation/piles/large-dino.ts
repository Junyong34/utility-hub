// pnpm settle-claw-piles로 만든 파일. 직접 고치지 않는다.
import type { DollPlacement } from '../claw-simulation.ts';

/** 인형 수마다 물리로 가라앉혀 둔 인형 배치 */
export const LARGE_DINO_PILES: Readonly<
  Record<number, readonly (readonly DollPlacement[])[]>
> = {
  4: [
    [
      {
        id: 'tri',
        position: { x: -3.592, y: 0, z: -2.126 },
        rotation: { x: 0, y: 0.42, z: 0, w: -0.908 },
      },
      {
        id: 'brachio',
        position: { x: -1.122, y: 0, z: 0.201 },
        rotation: { x: 0, y: 1, z: 0, w: 0.015 },
      },
      {
        id: 'trex',
        position: { x: 3.632, y: -0.022, z: -2.062 },
        rotation: { x: 0.045, y: 0.912, z: 0.104, w: -0.395 },
      },
      {
        id: 'trex',
        position: { x: -0.963, y: -0.001, z: 1.892 },
        rotation: { x: 0.004, y: 0.994, z: 0.039, w: -0.099 },
      },
    ],
    [
      {
        id: 'tri',
        position: { x: 3.449, y: 0, z: -2.062 },
        rotation: { x: 0, y: 0.424, z: 0, w: 0.906 },
      },
      {
        id: 'brachio',
        position: { x: -1.174, y: 0, z: -2.011 },
        rotation: { x: 0, y: 0.983, z: 0, w: -0.184 },
      },
      {
        id: 'trex',
        position: { x: -3.725, y: -0.022, z: -2.23 },
        rotation: { x: 0.099, y: 0.485, z: 0.055, w: -0.867 },
      },
      {
        id: 'brachio',
        position: { x: -1.035, y: 0, z: 0.02 },
        rotation: { x: 0, y: 0.442, z: 0, w: -0.897 },
      },
    ],
    [
      {
        id: 'trex',
        position: { x: -3.605, y: -0.022, z: 0.009 },
        rotation: { x: -0.031, y: 0.956, z: 0.109, w: 0.27 },
      },
      {
        id: 'tri',
        position: { x: -3.702, y: 0, z: -2.027 },
        rotation: { x: 0, y: 0.929, z: 0, w: -0.371 },
      },
      {
        id: 'brachio',
        position: { x: -1.166, y: 0, z: 2.11 },
        rotation: { x: 0, y: 0.037, z: 0, w: 0.999 },
      },
      {
        id: 'brachio',
        position: { x: -1.11, y: 0, z: 0.236 },
        rotation: { x: 0, y: 0.548, z: 0, w: 0.836 },
      },
    ],
  ],
  6: [
    [
      {
        id: 'tri',
        position: { x: 3.582, y: 0, z: -1.966 },
        rotation: { x: 0, y: 0.983, z: 0, w: -0.183 },
      },
      {
        id: 'brachio',
        position: { x: -1.219, y: 0, z: -2.234 },
        rotation: { x: 0, y: 0.484, z: 0, w: -0.875 },
      },
      {
        id: 'trex',
        position: { x: -3.541, y: -0.022, z: -2.181 },
        rotation: { x: 0.101, y: 0.445, z: 0.051, w: -0.889 },
      },
      {
        id: 'brachio',
        position: { x: -1.126, y: 0, z: 0.08 },
        rotation: { x: 0, y: 0.14, z: 0, w: -0.99 },
      },
      {
        id: 'trex',
        position: { x: -0.999, y: -0.01, z: 2.286 },
        rotation: { x: -0.068, y: 0.141, z: 0.01, w: 0.988 },
      },
      {
        id: 'tri',
        position: { x: 1.301, y: 0, z: -1.956 },
        rotation: { x: 0, y: 0.505, z: 0, w: -0.863 },
      },
    ],
    [
      {
        id: 'tri',
        position: { x: -3.472, y: 0, z: 2.343 },
        rotation: { x: 0, y: 0.818, z: 0, w: -0.576 },
      },
      {
        id: 'brachio',
        position: { x: -1.268, y: 0, z: -2.116 },
        rotation: { x: 0, y: 0.349, z: 0, w: 0.937 },
      },
      {
        id: 'trex',
        position: { x: -3.602, y: -0.002, z: -0.038 },
        rotation: { x: 0.006, y: 0.991, z: 0.042, w: -0.13 },
      },
      {
        id: 'trex',
        position: { x: 3.545, y: -0.022, z: -2.138 },
        rotation: { x: 0.101, y: 0.441, z: 0.05, w: -0.89 },
      },
      {
        id: 'tri',
        position: { x: -3.699, y: 0.024, z: -1.972 },
        rotation: { x: -0.001, y: 0.993, z: 0.01, w: 0.117 },
      },
      {
        id: 'brachio',
        position: { x: -1.203, y: 0.157, z: 2.396 },
        rotation: { x: -0.043, y: 0.616, z: -0.055, w: 0.785 },
      },
    ],
    [
      {
        id: 'tri',
        position: { x: -3.437, y: 0.006, z: 2.422 },
        rotation: { x: 0.002, y: 0.636, z: -0.001, w: -0.771 },
      },
      {
        id: 'trex',
        position: { x: -1.058, y: -0.022, z: 0.099 },
        rotation: { x: -0.048, y: 0.899, z: 0.103, w: 0.422 },
      },
      {
        id: 'brachio',
        position: { x: -0.966, y: 0, z: -2.131 },
        rotation: { x: 0, y: 0.495, z: 0, w: -0.869 },
      },
      {
        id: 'tri',
        position: { x: 3.616, y: 0.013, z: -1.991 },
        rotation: { x: 0.004, y: 0.649, z: 0.004, w: -0.761 },
      },
      {
        id: 'brachio',
        position: { x: -3.527, y: 0.084, z: -2.146 },
        rotation: { x: -0.031, y: 0.836, z: 0.021, w: -0.548 },
      },
      {
        id: 'trex',
        position: { x: -3.483, y: 0.013, z: -0.004 },
        rotation: { x: 0.009, y: 0.978, z: 0.129, w: 0.165 },
      },
    ],
  ],
};
