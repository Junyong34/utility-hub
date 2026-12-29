// pnpm settle-claw-piles로 만든 파일. 직접 고치지 않는다.
import type { DifficultyId } from '../../domain/difficulty.ts';
import type { DollPlacement } from './claw-simulation.ts';

/** 난이도마다 물리로 가라앉혀 둔 인형 배치 */
export const PILES: Readonly<
  Record<DifficultyId, readonly (readonly DollPlacement[])[]>
> = {
  easy: [
    [
      {
        id: 'trex',
        position: { x: -2.628, y: 0.005, z: -1.525 },
        rotation: { x: 0.017, y: 0.204, z: 0.004, w: -0.979 },
      },
      {
        id: 'otter',
        position: { x: -0.608, y: 0.125, z: 1.47 },
        rotation: { x: 0.28, y: 0.906, z: 0.278, w: -0.153 },
      },
      {
        id: 'sheep',
        position: { x: 1.579, y: 0.02, z: -1.703 },
        rotation: { x: 0, y: 0.062, z: 0, w: 0.998 },
      },
      {
        id: 'hedgehog',
        position: { x: -2.478, y: -0.019, z: 1.428 },
        rotation: { x: -0.016, y: 0.887, z: 0.051, w: 0.459 },
      },
    ],
    [
      {
        id: 'sheep',
        position: { x: -2.604, y: 0.02, z: -1.616 },
        rotation: { x: 0, y: 0.01, z: 0, w: 1 },
      },
      {
        id: 'fox',
        position: { x: -0.519, y: -0.009, z: 1.377 },
        rotation: { x: 0.213, y: 0.355, z: 0.007, w: 0.91 },
      },
      {
        id: 'trex',
        position: { x: 1.604, y: -0.016, z: -1.621 },
        rotation: { x: -0.102, y: 0.432, z: 0.049, w: 0.895 },
      },
      {
        id: 'otter',
        position: { x: -2.178, y: 0.541, z: 1.389 },
        rotation: { x: 0.696, y: 0.532, z: 0.145, w: -0.459 },
      },
    ],
    [
      {
        id: 'brachio',
        position: { x: -2.599, y: 0.028, z: -1.65 },
        rotation: { x: -0.004, y: 0.217, z: -0.017, w: 0.976 },
      },
      {
        id: 'trex',
        position: { x: -0.593, y: 0, z: 1.391 },
        rotation: { x: 0.026, y: 0.696, z: 0.025, w: -0.718 },
      },
      {
        id: 'hedgehog',
        position: { x: 1.632, y: 0.012, z: -1.579 },
        rotation: { x: 0.022, y: 0.744, z: 0.126, w: 0.656 },
      },
      {
        id: 'otter',
        position: { x: -2.579, y: 0.02, z: 1.373 },
        rotation: { x: -0.069, y: 0.313, z: 0.103, w: 0.942 },
      },
    ],
  ],
  normal: [
    [
      {
        id: 'trex',
        position: { x: -2.628, y: 0.005, z: -1.525 },
        rotation: { x: 0.017, y: 0.204, z: 0.004, w: -0.979 },
      },
      {
        id: 'otter',
        position: { x: -2.619, y: 0.032, z: 1.45 },
        rotation: { x: 0.14, y: 0.965, z: 0.121, w: -0.184 },
      },
      {
        id: 'sheep',
        position: { x: -0.43, y: 0.02, z: -1.705 },
        rotation: { x: 0, y: 0.062, z: 0, w: 0.998 },
      },
      {
        id: 'hedgehog',
        position: { x: -0.829, y: 0.01, z: 1.151 },
        rotation: { x: -0.103, y: 0.987, z: 0.068, w: 0.102 },
      },
      {
        id: 'brachio',
        position: { x: 1.371, y: 0.023, z: -1.554 },
        rotation: { x: 0.008, y: 0.385, z: 0.019, w: 0.923 },
      },
      {
        id: 'fox',
        position: { x: -2.26, y: -0.029, z: 0.12 },
        rotation: { x: -0.166, y: 0.037, z: -0.003, w: -0.985 },
      },
      {
        id: 'raccoon',
        position: { x: 2.536, y: -0.019, z: -1.229 },
        rotation: { x: 0.103, y: 0.594, z: 0.055, w: -0.796 },
      },
    ],
    [
      {
        id: 'sheep',
        position: { x: -2.611, y: 0.02, z: -1.607 },
        rotation: { x: 0, y: 0.02, z: 0, w: 1 },
      },
      {
        id: 'fox',
        position: { x: -2.405, y: -0.015, z: 1.393 },
        rotation: { x: 0.195, y: 0.409, z: -0.045, w: 0.89 },
      },
      {
        id: 'trex',
        position: { x: -0.4, y: -0.016, z: -1.624 },
        rotation: { x: -0.102, y: 0.433, z: 0.049, w: 0.894 },
      },
      {
        id: 'otter',
        position: { x: -0.241, y: 0.306, z: 1.333 },
        rotation: { x: 0.47, y: 0.588, z: -0.269, w: -0.601 },
      },
      {
        id: 'hedgehog',
        position: { x: 1.083, y: 0.326, z: -1.669 },
        rotation: { x: -0.313, y: 0.909, z: 0.274, w: 0.028 },
      },
      {
        id: 'raccoon',
        position: { x: -2.427, y: 0.082, z: -0.044 },
        rotation: { x: 0.085, y: 0.9, z: 0.317, w: -0.286 },
      },
      {
        id: 'tri',
        position: { x: 2.667, y: 0.244, z: -1.596 },
        rotation: { x: -0.12, y: 0.556, z: 0.082, w: 0.818 },
      },
    ],
    [
      {
        id: 'brachio',
        position: { x: -2.599, y: 0.028, z: -1.65 },
        rotation: { x: -0.004, y: 0.217, z: -0.017, w: 0.976 },
      },
      {
        id: 'trex',
        position: { x: -2.498, y: -0.016, z: 1.388 },
        rotation: { x: 0.081, y: 0.695, z: 0.079, w: -0.71 },
      },
      {
        id: 'hedgehog',
        position: { x: 0.015, y: 0.647, z: -1.011 },
        rotation: { x: 0.63, y: 0.221, z: 0.304, w: 0.68 },
      },
      {
        id: 'otter',
        position: { x: -0.53, y: 0.025, z: 1.378 },
        rotation: { x: -0.114, y: 0.311, z: 0.198, w: 0.923 },
      },
      {
        id: 'raccoon',
        position: { x: 1.297, y: -0.004, z: -1.563 },
        rotation: { x: 0.121, y: 0.651, z: 0.034, w: -0.748 },
      },
      {
        id: 'sheep',
        position: { x: -2.459, y: 0.02, z: 0.099 },
        rotation: { x: 0, y: 0.386, z: 0, w: 0.923 },
      },
      {
        id: 'fox',
        position: { x: 3.059, y: -0.039, z: -1.58 },
        rotation: { x: -0.082, y: 0.821, z: -0.113, w: -0.553 },
      },
    ],
  ],
  hard: [
    [
      {
        id: 'otter',
        position: { x: -2.474, y: 0.023, z: -1.617 },
        rotation: { x: -0.002, y: 0.987, z: 0.025, w: 0.159 },
      },
      {
        id: 'raccoon',
        position: { x: -2.576, y: 0.044, z: 1.459 },
        rotation: { x: 0.029, y: 0.752, z: 0.218, w: 0.621 },
      },
      {
        id: 'brachio',
        position: { x: -0.52, y: 0, z: -1.705 },
        rotation: { x: 0, y: -0.005, z: 0, w: -1 },
      },
      {
        id: 'hedgehog',
        position: { x: -0.662, y: 0.037, z: 1.321 },
        rotation: { x: -0.152, y: 0.984, z: 0.084, w: 0.033 },
      },
      {
        id: 'trex',
        position: { x: 1.306, y: 0.374, z: -1.472 },
        rotation: { x: -0.203, y: 0.73, z: 0.432, w: -0.489 },
      },
      {
        id: 'tri',
        position: { x: -2.448, y: 0, z: -0.014 },
        rotation: { x: 0, y: 0.988, z: 0, w: -0.157 },
      },
      {
        id: 'sheep',
        position: { x: 2.636, y: 0.02, z: -1.594 },
        rotation: { x: 0, y: 0.261, z: 0, w: 0.965 },
      },
      {
        id: 'fox',
        position: { x: -2.095, y: 1.804, z: -1.133 },
        rotation: { x: 0.018, y: 0.994, z: -0.061, w: 0.093 },
      },
      {
        id: 'fox',
        position: { x: -1.851, y: 0.793, z: 1.24 },
        rotation: { x: -0.117, y: 0.54, z: 0.168, w: 0.816 },
      },
      {
        id: 'raccoon',
        position: { x: 1.647, y: 1.966, z: -0.679 },
        rotation: { x: 0.455, y: 0.655, z: -0.554, w: -0.24 },
      },
      {
        id: 'tri',
        position: { x: 0.023, y: 0.869, z: -0.503 },
        rotation: { x: 0.363, y: 0.601, z: 0.594, w: 0.394 },
      },
      {
        id: 'hedgehog',
        position: { x: 0.875, y: 2.113, z: -1.029 },
        rotation: { x: 0.261, y: 0.428, z: -0.734, w: -0.458 },
      },
    ],
    [
      {
        id: 'otter',
        position: { x: -2.424, y: 0.087, z: -1.726 },
        rotation: { x: -0.005, y: 0.995, z: -0.063, w: -0.075 },
      },
      {
        id: 'raccoon',
        position: { x: -2.498, y: 0.332, z: 1.256 },
        rotation: { x: 0.533, y: 0.618, z: 0.206, w: -0.54 },
      },
      {
        id: 'fox',
        position: { x: -0.592, y: 0.285, z: -1.324 },
        rotation: { x: 0.543, y: 0.44, z: 0.067, w: 0.713 },
      },
      {
        id: 'sheep',
        position: { x: -0.517, y: 0.19, z: 1.555 },
        rotation: { x: -0.204, y: 0.645, z: 0.097, w: -0.73 },
      },
      {
        id: 'tri',
        position: { x: 1.43, y: 0, z: -1.598 },
        rotation: { x: 0, y: 0.199, z: 0, w: -0.98 },
      },
      {
        id: 'hedgehog',
        position: { x: -2.177, y: 0.147, z: -0.026 },
        rotation: { x: -0.219, y: 0.478, z: 0.134, w: 0.84 },
      },
      {
        id: 'trex',
        position: { x: 2.746, y: -0.002, z: -1.511 },
        rotation: { x: 0.009, y: 0.99, z: 0.122, w: 0.074 },
      },
      {
        id: 'brachio',
        position: { x: -1.987, y: 0.583, z: -1.438 },
        rotation: { x: 0.561, y: 0.706, z: 0.294, w: 0.317 },
      },
      {
        id: 'sheep',
        position: { x: -2.802, y: 2.509, z: -0.178 },
        rotation: { x: 0.295, y: 0.487, z: -0.811, w: -0.131 },
      },
      {
        id: 'otter',
        position: { x: 1.715, y: 1.695, z: -1.741 },
        rotation: { x: 0.221, y: 0.954, z: -0.142, w: 0.146 },
      },
      {
        id: 'tri',
        position: { x: 0.122, y: 1.995, z: 0.141 },
        rotation: { x: 0.785, y: 0.264, z: 0.448, w: 0.337 },
      },
      {
        id: 'hedgehog',
        position: { x: -1.587, y: 1.099, z: -1.866 },
        rotation: { x: -0.524, y: -0.561, z: 0.427, w: -0.478 },
      },
    ],
    [
      {
        id: 'tri',
        position: { x: -2.467, y: 0, z: -1.525 },
        rotation: { x: -0.001, y: 0.427, z: 0, w: -0.904 },
      },
      {
        id: 'hedgehog',
        position: { x: -2.458, y: 0.015, z: 1.598 },
        rotation: { x: 0.046, y: 0.289, z: 0.128, w: -0.948 },
      },
      {
        id: 'otter',
        position: { x: -0.49, y: 0.276, z: -1.603 },
        rotation: { x: 0.502, y: 0.65, z: 0.18, w: -0.541 },
      },
      {
        id: 'brachio',
        position: { x: -0.542, y: 0.01, z: 1.532 },
        rotation: { x: 0.004, y: 0.925, z: 0.011, w: -0.379 },
      },
      {
        id: 'trex',
        position: { x: 1.62, y: -0.006, z: -1.518 },
        rotation: { x: -0.035, y: 0.973, z: 0.114, w: 0.197 },
      },
      {
        id: 'sheep',
        position: { x: -2.347, y: 0.033, z: -0.092 },
        rotation: { x: -0.021, y: 0.207, z: -0.009, w: -0.978 },
      },
      {
        id: 'raccoon',
        position: { x: 2.704, y: 0.122, z: -1.599 },
        rotation: { x: 0.005, y: 0.917, z: 0.378, w: -0.126 },
      },
      {
        id: 'fox',
        position: { x: -1.554, y: 0.681, z: -0.115 },
        rotation: { x: -0.285, y: -0.054, z: 0.373, w: -0.881 },
      },
      {
        id: 'tri',
        position: { x: -2.068, y: 1.557, z: 1.133 },
        rotation: { x: 0.062, y: 0.656, z: -0.062, w: 0.749 },
      },
      {
        id: 'hedgehog',
        position: { x: 1.884, y: 2.186, z: -1.612 },
        rotation: { x: 0.674, y: 0.733, z: 0.006, w: 0.091 },
      },
      {
        id: 'sheep',
        position: { x: -1.045, y: 3.276, z: 1.538 },
        rotation: { x: -0.141, y: 0.958, z: -0.214, w: 0.128 },
      },
      {
        id: 'fox',
        position: { x: -0.101, y: 1.834, z: -2.235 },
        rotation: { x: -0.614, y: 0.513, z: -0.349, w: -0.487 },
      },
    ],
  ],
};
