// pnpm settle-claw-piles로 만든 파일. 직접 고치지 않는다.
import type { DollPlacement } from '../claw-simulation.ts';

/** 인형 수마다 물리로 가라앉혀 둔 인형 배치 */
export const MEDIUM_HANGUL_PILES: Readonly<
  Record<number, readonly (readonly DollPlacement[])[]>
> = {
  7: [
    [
      {
        id: 'hangul-sa',
        position: { x: -3.258, y: -0.017, z: -1.805 },
        rotation: { x: 0, y: 0.574, z: 0, w: -0.819 },
      },
      {
        id: 'hangul-aa',
        position: { x: -1.869, y: -0.017, z: -0.135 },
        rotation: { x: 0, y: 0.795, z: 0, w: 0.607 },
      },
      {
        id: 'hangul-ja',
        position: { x: 0.137, y: -0.017, z: 1.857 },
        rotation: { x: 0, y: 0.908, z: 0, w: -0.42 },
      },
      {
        id: 'hangul-ka',
        position: { x: 3.279, y: -0.017, z: -1.911 },
        rotation: { x: 0, y: 0.509, z: 0, w: 0.861 },
      },
      {
        id: 'hangul-ba',
        position: { x: -0.027, y: -0.017, z: -0.077 },
        rotation: { x: 0, y: 0.654, z: 0, w: 0.756 },
      },
      {
        id: 'hangul-ra',
        position: { x: -1.854, y: -0.017, z: 1.865 },
        rotation: { x: 0, y: 0.917, z: 0, w: -0.399 },
      },
      {
        id: 'hangul-da',
        position: { x: -3.302, y: -0.017, z: 0.001 },
        rotation: { x: 0, y: 0.959, z: 0, w: -0.284 },
      },
    ],
    [
      {
        id: 'hangul-cha',
        position: { x: -0.068, y: -0.017, z: 0.013 },
        rotation: { x: 0, y: 0.101, z: 0, w: 0.995 },
      },
      {
        id: 'hangul-da',
        position: { x: -0.096, y: -0.017, z: 1.879 },
        rotation: { x: 0, y: 0.999, z: 0, w: -0.04 },
      },
      {
        id: 'hangul-na',
        position: { x: -1.675, y: -0.017, z: -1.926 },
        rotation: { x: 0, y: 0.263, z: 0, w: 0.965 },
      },
      {
        id: 'hangul-ba',
        position: { x: 3.375, y: -0.017, z: -2.023 },
        rotation: { x: 0, y: 0.889, z: 0, w: 0.459 },
      },
      {
        id: 'hangul-aa',
        position: { x: -3.506, y: -0.017, z: -1.791 },
        rotation: { x: 0, y: 0.504, z: 0, w: -0.864 },
      },
      {
        id: 'hangul-ha',
        position: { x: -1.852, y: -0.017, z: -0.097 },
        rotation: { x: 0, y: 0.855, z: 0, w: -0.519 },
      },
      {
        id: 'hangul-ta',
        position: { x: 1.523, y: -0.017, z: -2.02 },
        rotation: { x: 0, y: 0.949, z: 0, w: 0.314 },
      },
    ],
    [
      {
        id: 'hangul-ga',
        position: { x: 0.021, y: -0.017, z: 1.731 },
        rotation: { x: 0, y: 0.726, z: 0, w: 0.688 },
      },
      {
        id: 'hangul-pa',
        position: { x: -3.445, y: -0.017, z: -0.014 },
        rotation: { x: 0, y: 0.738, z: 0, w: -0.675 },
      },
      {
        id: 'hangul-ta',
        position: { x: 1.611, y: -0.017, z: -2.007 },
        rotation: { x: 0, y: 0.995, z: 0, w: -0.1 },
      },
      {
        id: 'hangul-ra',
        position: { x: 3.17, y: -0.017, z: -1.857 },
        rotation: { x: 0, y: 0.996, z: 0, w: -0.088 },
      },
      {
        id: 'hangul-cha',
        position: { x: -3.285, y: -0.017, z: -1.902 },
        rotation: { x: 0, y: 0.98, z: 0, w: 0.198 },
      },
      {
        id: 'hangul-na',
        position: { x: -1.851, y: -0.017, z: 1.84 },
        rotation: { x: 0, y: 0.778, z: 0, w: -0.629 },
      },
      {
        id: 'hangul-aa',
        position: { x: -1.727, y: -0.017, z: 0.046 },
        rotation: { x: 0, y: 0.58, z: 0, w: 0.815 },
      },
    ],
  ],
  14: [
    [
      {
        id: 'hangul-sa',
        position: { x: -3.258, y: -0.017, z: -1.805 },
        rotation: { x: 0, y: 0.574, z: 0, w: -0.819 },
      },
      {
        id: 'hangul-aa',
        position: { x: -1.869, y: -0.017, z: -0.135 },
        rotation: { x: 0, y: 0.795, z: 0, w: 0.607 },
      },
      {
        id: 'hangul-ja',
        position: { x: 0.137, y: -0.017, z: 1.857 },
        rotation: { x: 0, y: 0.908, z: 0, w: -0.42 },
      },
      {
        id: 'hangul-ka',
        position: { x: 3.28, y: -0.017, z: -1.91 },
        rotation: { x: 0, y: 0.509, z: 0, w: 0.861 },
      },
      {
        id: 'hangul-ba',
        position: { x: -0.027, y: -0.017, z: -0.077 },
        rotation: { x: 0, y: 0.654, z: 0, w: 0.756 },
      },
      {
        id: 'hangul-ra',
        position: { x: -1.794, y: -0.017, z: 1.881 },
        rotation: { x: 0, y: 0.904, z: 0, w: -0.427 },
      },
      {
        id: 'hangul-da',
        position: { x: -3.302, y: -0.017, z: 0.001 },
        rotation: { x: 0, y: 0.959, z: 0, w: -0.284 },
      },
      {
        id: 'hangul-pa',
        position: { x: -1.669, y: -0.017, z: -1.987 },
        rotation: { x: 0, y: 0.071, z: 0, w: 0.997 },
      },
      {
        id: 'hangul-ga',
        position: { x: 0.081, y: -0.017, z: -1.803 },
        rotation: { x: 0, y: 0.678, z: 0, w: 0.735 },
      },
      {
        id: 'hangul-cha',
        position: { x: 1.66, y: -0.017, z: -2.025 },
        rotation: { x: 0, y: 0.465, z: 0, w: -0.885 },
      },
      {
        id: 'hangul-ha',
        position: { x: -3.307, y: -0.017, z: 1.887 },
        rotation: { x: 0, y: 0.794, z: 0, w: -0.607 },
      },
      {
        id: 'hangul-ta',
        position: { x: 1.685, y: 1.239, z: -1.778 },
        rotation: { x: 0, y: 0.973, z: 0, w: 0.231 },
      },
      {
        id: 'hangul-na',
        position: { x: 0.071, y: 1.239, z: -1.911 },
        rotation: { x: 0, y: 0.955, z: 0, w: -0.295 },
      },
      {
        id: 'hangul-ma',
        position: { x: -3.263, y: 1.239, z: -0.103 },
        rotation: { x: 0, y: 0.999, z: 0, w: -0.041 },
      },
    ],
    [
      {
        id: 'hangul-cha',
        position: { x: -0.068, y: -0.017, z: 0.013 },
        rotation: { x: 0, y: 0.101, z: 0, w: 0.995 },
      },
      {
        id: 'hangul-da',
        position: { x: -0.096, y: -0.017, z: 1.879 },
        rotation: { x: 0, y: 0.999, z: 0, w: -0.04 },
      },
      {
        id: 'hangul-na',
        position: { x: -1.675, y: -0.017, z: -1.926 },
        rotation: { x: 0, y: 0.263, z: 0, w: 0.965 },
      },
      {
        id: 'hangul-ba',
        position: { x: 3.375, y: -0.017, z: -2.023 },
        rotation: { x: 0, y: 0.889, z: 0, w: 0.459 },
      },
      {
        id: 'hangul-aa',
        position: { x: -3.506, y: -0.017, z: -1.791 },
        rotation: { x: 0, y: 0.504, z: 0, w: -0.864 },
      },
      {
        id: 'hangul-ha',
        position: { x: -1.852, y: -0.017, z: -0.098 },
        rotation: { x: 0, y: 0.855, z: 0, w: -0.519 },
      },
      {
        id: 'hangul-ta',
        position: { x: 1.523, y: -0.017, z: -2.02 },
        rotation: { x: 0, y: 0.949, z: 0, w: 0.314 },
      },
      {
        id: 'hangul-ma',
        position: { x: -1.798, y: -0.017, z: 1.695 },
        rotation: { x: 0, y: 0.653, z: 0, w: -0.758 },
      },
      {
        id: 'hangul-ga',
        position: { x: -0.018, y: -0.017, z: -1.753 },
        rotation: { x: 0, y: 0.243, z: 0, w: 0.97 },
      },
      {
        id: 'hangul-pa',
        position: { x: -3.466, y: -0.017, z: 1.652 },
        rotation: { x: 0, y: 0.185, z: 0, w: 0.983 },
      },
      {
        id: 'hangul-ra',
        position: { x: -3.54, y: -0.017, z: -0.11 },
        rotation: { x: 0, y: 0.841, z: 0, w: 0.54 },
      },
      {
        id: 'hangul-ja',
        position: { x: -1.896, y: 1.239, z: 1.679 },
        rotation: { x: 0, y: 0.566, z: 0, w: -0.824 },
      },
      {
        id: 'hangul-sa',
        position: { x: -1.896, y: 1.239, z: 0.119 },
        rotation: { x: 0, y: 0.793, z: 0, w: -0.609 },
      },
      {
        id: 'hangul-ka',
        position: { x: -3.339, y: 1.239, z: -1.828 },
        rotation: { x: 0, y: 0.578, z: 0, w: -0.816 },
      },
    ],
    [
      {
        id: 'hangul-ga',
        position: { x: 0.021, y: -0.017, z: 1.731 },
        rotation: { x: 0, y: 0.726, z: 0, w: 0.688 },
      },
      {
        id: 'hangul-pa',
        position: { x: -3.445, y: -0.017, z: -0.014 },
        rotation: { x: 0, y: 0.738, z: 0, w: -0.675 },
      },
      {
        id: 'hangul-ta',
        position: { x: 1.611, y: -0.017, z: -2.007 },
        rotation: { x: 0, y: 0.995, z: 0, w: -0.1 },
      },
      {
        id: 'hangul-ra',
        position: { x: 3.17, y: -0.017, z: -1.857 },
        rotation: { x: 0, y: 0.996, z: 0, w: -0.088 },
      },
      {
        id: 'hangul-cha',
        position: { x: -3.285, y: -0.017, z: -1.902 },
        rotation: { x: 0, y: 0.98, z: 0, w: 0.198 },
      },
      {
        id: 'hangul-na',
        position: { x: -1.851, y: -0.017, z: 1.84 },
        rotation: { x: 0, y: 0.778, z: 0, w: -0.629 },
      },
      {
        id: 'hangul-aa',
        position: { x: -1.727, y: -0.017, z: 0.046 },
        rotation: { x: 0, y: 0.58, z: 0, w: 0.815 },
      },
      {
        id: 'hangul-ma',
        position: { x: 0.123, y: -0.017, z: -2.023 },
        rotation: { x: 0, y: 0.997, z: 0, w: -0.077 },
      },
      {
        id: 'hangul-ja',
        position: { x: -0.117, y: -0.017, z: -0.1 },
        rotation: { x: 0, y: 0.252, z: 0, w: -0.968 },
      },
      {
        id: 'hangul-da',
        position: { x: -1.643, y: -0.017, z: -1.769 },
        rotation: { x: 0, y: 0.755, z: 0, w: 0.655 },
      },
      {
        id: 'hangul-ka',
        position: { x: -3.527, y: -0.017, z: 1.78 },
        rotation: { x: 0, y: 0.209, z: 0, w: -0.978 },
      },
      {
        id: 'hangul-sa',
        position: { x: -1.824, y: 1.239, z: 1.724 },
        rotation: { x: 0, y: 0.567, z: 0, w: 0.824 },
      },
      {
        id: 'hangul-ha',
        position: { x: 3.234, y: 1.239, z: -1.938 },
        rotation: { x: 0, y: 0.544, z: 0, w: -0.839 },
      },
      {
        id: 'hangul-ba',
        position: { x: -0.014, y: 1.239, z: -1.953 },
        rotation: { x: 0, y: 0.292, z: 0, w: 0.956 },
      },
    ],
  ],
};
