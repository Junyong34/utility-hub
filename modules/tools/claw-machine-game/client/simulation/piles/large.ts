// pnpm settle-claw-piles로 만든 파일. 직접 고치지 않는다.
import type { DollPlacement } from '../claw-simulation.ts';

/** 인형 수마다 물리로 가라앉혀 둔 인형 배치 */
export const LARGE_PILES: Readonly<
  Record<number, readonly (readonly DollPlacement[])[]>
> = {
  4: [
    [
      {
        id: 'fox',
        position: { x: -3.715, y: 0.002, z: -2.244 },
        rotation: { x: -0.222, y: -0.008, z: -0.075, w: -0.972 },
      },
      {
        id: 'sheep',
        position: { x: -1.16, y: 0.147, z: 0.018 },
        rotation: { x: -0.094, y: 0.688, z: -0.098, w: 0.713 },
      },
      {
        id: 'hedgehog',
        position: { x: 3.661, y: 0.199, z: -2.239 },
        rotation: { x: -0.31, y: 0.893, z: -0.032, w: 0.324 },
      },
      {
        id: 'tri',
        position: { x: -1.139, y: 0, z: 2.063 },
        rotation: { x: 0, y: 0.282, z: 0, w: -0.959 },
      },
    ],
    [
      {
        id: 'sheep',
        position: { x: 3.521, y: 0.028, z: -1.968 },
        rotation: { x: 0, y: 0.759, z: 0, w: -0.651 },
      },
      {
        id: 'raccoon',
        position: { x: -0.847, y: 0.103, z: -1.859 },
        rotation: { x: -0.044, y: 0.491, z: 0.307, w: 0.814 },
      },
      {
        id: 'tri',
        position: { x: -3.592, y: 0.005, z: -1.997 },
        rotation: { x: 0, y: 0.132, z: -0.004, w: -0.991 },
      },
      {
        id: 'otter',
        position: { x: -1.277, y: 0.753, z: 0.494 },
        rotation: { x: 0.2, y: 0.703, z: 0.683, w: -0.011 },
      },
    ],
    [
      {
        id: 'trex',
        position: { x: -3.459, y: -0.022, z: 0.227 },
        rotation: { x: -0.006, y: 0.992, z: 0.113, w: 0.053 },
      },
      {
        id: 'raccoon',
        position: { x: -3.576, y: 0.235, z: -2.167 },
        rotation: { x: 0.107, y: 0.694, z: 0.408, w: 0.584 },
      },
      {
        id: 'sheep',
        position: { x: -1.181, y: 0.028, z: 2.217 },
        rotation: { x: 0, y: 0.796, z: 0, w: -0.605 },
      },
      {
        id: 'tri',
        position: { x: -1.16, y: 0, z: -0.118 },
        rotation: { x: 0, y: 0.265, z: 0, w: -0.964 },
      },
    ],
  ],
  6: [
    [
      {
        id: 'fox',
        position: { x: -3.621, y: -0.02, z: -2.266 },
        rotation: { x: -0.185, y: 0.056, z: -0.082, w: -0.978 },
      },
      {
        id: 'sheep',
        position: { x: -1.16, y: 0.147, z: 0.018 },
        rotation: { x: -0.094, y: 0.688, z: -0.098, w: 0.713 },
      },
      {
        id: 'hedgehog',
        position: { x: 3.804, y: 0.023, z: -2.002 },
        rotation: { x: 0.053, y: 0.851, z: 0.126, w: 0.507 },
      },
      {
        id: 'tri',
        position: { x: -1.139, y: 0, z: 2.063 },
        rotation: { x: 0, y: 0.282, z: 0, w: -0.959 },
      },
      {
        id: 'raccoon',
        position: { x: -3.669, y: -0.01, z: 0.057 },
        rotation: { x: -0.065, y: 0.763, z: 0.145, w: 0.627 },
      },
      {
        id: 'brachio',
        position: { x: -1.141, y: 0.015, z: -2.076 },
        rotation: { x: -0.011, y: 0.101, z: -0.002, w: -0.995 },
      },
    ],
    [
      {
        id: 'trex',
        position: { x: -3.397, y: -0.02, z: -0.147 },
        rotation: { x: -0.01, y: 0.988, z: 0.114, w: 0.108 },
      },
      {
        id: 'raccoon',
        position: { x: -3.567, y: 0.147, z: -2.223 },
        rotation: { x: 0.053, y: 0.729, z: 0.349, w: 0.587 },
      },
      {
        id: 'sheep',
        position: { x: -1.107, y: 0.028, z: 2.285 },
        rotation: { x: 0, y: 0.721, z: 0, w: -0.693 },
      },
      {
        id: 'tri',
        position: { x: -1.18, y: 0, z: -0.064 },
        rotation: { x: 0, y: 0.246, z: 0, w: -0.969 },
      },
      {
        id: 'otter',
        position: { x: 1.719, y: 0.071, z: -2.386 },
        rotation: { x: 0.29, y: 0.796, z: 0.084, w: -0.525 },
      },
      {
        id: 'fox',
        position: { x: 3.634, y: -0.009, z: -1.98 },
        rotation: { x: 0.217, y: 0.772, z: 0.033, w: 0.597 },
      },
    ],
    [
      {
        id: 'otter',
        position: { x: -3.468, y: 0.028, z: 2 },
        rotation: { x: 0.083, y: 0.722, z: 0.018, w: -0.687 },
      },
      {
        id: 'fox',
        position: { x: -1.244, y: -0.019, z: -2.086 },
        rotation: { x: -0.198, y: 0.021, z: -0.049, w: -0.979 },
      },
      {
        id: 'tri',
        position: { x: -3.552, y: 0, z: 0.02 },
        rotation: { x: 0, y: 0.751, z: 0, w: 0.66 },
      },
      {
        id: 'raccoon',
        position: { x: -1.027, y: -0.022, z: 2.218 },
        rotation: { x: -0.028, y: 0.983, z: 0.127, w: -0.13 },
      },
      {
        id: 'sheep',
        position: { x: -1.112, y: 0.071, z: 0.215 },
        rotation: { x: 0.026, y: 0.856, z: 0.043, w: -0.515 },
      },
      {
        id: 'brachio',
        position: { x: -3.703, y: 0.148, z: -2.295 },
        rotation: { x: 0.054, y: 0.89, z: 0.108, w: -0.439 },
      },
    ],
  ],
  8: [
    [
      {
        id: 'fox',
        position: { x: -3.541, y: 0.016, z: -2.305 },
        rotation: { x: -0.216, y: 0.096, z: -0.09, w: -0.968 },
      },
      {
        id: 'sheep',
        position: { x: -1.16, y: 0.138, z: -0.013 },
        rotation: { x: -0.086, y: 0.681, z: -0.092, w: 0.722 },
      },
      {
        id: 'hedgehog',
        position: { x: 3.89, y: -0.028, z: -1.853 },
        rotation: { x: -0.032, y: 0.747, z: 0.038, w: 0.663 },
      },
      {
        id: 'tri',
        position: { x: -1.138, y: 0, z: 2.066 },
        rotation: { x: 0, y: 0.284, z: 0, w: -0.959 },
      },
      {
        id: 'raccoon',
        position: { x: -3.638, y: -0.014, z: 0.111 },
        rotation: { x: -0.107, y: 0.763, z: 0.107, w: 0.629 },
      },
      {
        id: 'brachio',
        position: { x: -1.133, y: 0.007, z: -2.07 },
        rotation: { x: -0.006, y: 0.111, z: -0.001, w: -0.994 },
      },
      {
        id: 'trex',
        position: { x: 1.61, y: -0.015, z: -1.995 },
        rotation: { x: -0.111, y: 0.343, z: 0.034, w: 0.932 },
      },
      {
        id: 'otter',
        position: { x: -3.442, y: 0.028, z: 2.236 },
        rotation: { x: 0.055, y: 0.96, z: 0.123, w: 0.245 },
      },
    ],
    [
      {
        id: 'trex',
        position: { x: -3.291, y: -0.022, z: -0.134 },
        rotation: { x: -0.018, y: 0.98, z: 0.112, w: 0.162 },
      },
      {
        id: 'raccoon',
        position: { x: -3.524, y: 0.135, z: -2.207 },
        rotation: { x: 0.058, y: 0.707, z: 0.336, w: 0.62 },
      },
      {
        id: 'sheep',
        position: { x: -1.116, y: 0.028, z: 2.292 },
        rotation: { x: 0, y: 0.717, z: 0, w: -0.697 },
      },
      {
        id: 'tri',
        position: { x: -1.187, y: 0, z: -0.046 },
        rotation: { x: 0, y: 0.249, z: 0, w: -0.968 },
      },
      {
        id: 'otter',
        position: { x: 1.708, y: 0.046, z: -2.361 },
        rotation: { x: 0.267, y: 0.797, z: 0.066, w: -0.538 },
      },
      {
        id: 'fox',
        position: { x: 3.68, y: -0.043, z: -1.914 },
        rotation: { x: 0.071, y: 0.891, z: -0.145, w: 0.424 },
      },
      {
        id: 'brachio',
        position: { x: -1.129, y: 0.075, z: -2.089 },
        rotation: { x: -0.023, y: 0.128, z: 0.02, w: -0.991 },
      },
      {
        id: 'hedgehog',
        position: { x: -3.446, y: 0.016, z: 2.369 },
        rotation: { x: -0.013, y: 0.541, z: 0.126, w: 0.832 },
      },
    ],
    [
      {
        id: 'fox',
        position: { x: -3.509, y: -0.028, z: 2.276 },
        rotation: { x: 0.161, y: 0.622, z: -0.098, w: 0.76 },
      },
      {
        id: 'tri',
        position: { x: -1.162, y: 0, z: -2.083 },
        rotation: { x: 0, y: 0.954, z: 0, w: 0.301 },
      },
      {
        id: 'brachio',
        position: { x: -3.599, y: 0.028, z: -0.006 },
        rotation: { x: 0.009, y: 0.506, z: 0.015, w: 0.862 },
      },
      {
        id: 'raccoon',
        position: { x: 3.203, y: 0.236, z: -2.194 },
        rotation: { x: 0.229, y: 0.894, z: 0.362, w: -0.128 },
      },
      {
        id: 'sheep',
        position: { x: -3.695, y: 0.056, z: -2.235 },
        rotation: { x: 0.011, y: 0.966, z: -0.043, w: 0.255 },
      },
      {
        id: 'hedgehog',
        position: { x: -1.015, y: 0.034, z: 2.262 },
        rotation: { x: -0.005, y: 0.079, z: 0, w: -0.997 },
      },
      {
        id: 'otter',
        position: { x: 1.325, y: 0.028, z: -2.297 },
        rotation: { x: 0.109, y: 0.21, z: -0.052, w: -0.97 },
      },
      {
        id: 'trex',
        position: { x: -1.146, y: 0.011, z: -0.2 },
        rotation: { x: 0.061, y: 0.956, z: 0.113, w: -0.265 },
      },
    ],
  ],
};
