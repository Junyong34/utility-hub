// pnpm settle-claw-piles로 만든 파일. 직접 고치지 않는다.
import type { DollCount } from '../../domain/play-settings.ts';
import type { DollPlacement } from './claw-simulation.ts';

/** 인형 수마다 물리로 가라앉혀 둔 인형 배치 */
export const PILES: Readonly<
  Record<DollCount, readonly (readonly DollPlacement[])[]>
> = {
  4: [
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
  7: [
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
  12: [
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
  18: [
    [
      {
        id: 'hedgehog',
        position: { x: -2.225, y: 0.036, z: -1.232 },
        rotation: { x: 0.122, y: -0.258, z: 0.124, w: -0.95 },
      },
      {
        id: 'trex',
        position: { x: -2.474, y: 0.068, z: 1.497 },
        rotation: { x: -0.046, y: 0.935, z: 0.159, w: -0.313 },
      },
      {
        id: 'sheep',
        position: { x: -0.541, y: 0.125, z: -1.627 },
        rotation: { x: 0.068, y: 0.779, z: -0.16, w: 0.603 },
      },
      {
        id: 'brachio',
        position: { x: -0.559, y: 0, z: 1.1 },
        rotation: { x: 0, y: 0.711, z: 0, w: -0.704 },
      },
      {
        id: 'raccoon',
        position: { x: 1.55, y: 0.228, z: -0.952 },
        rotation: { x: -0.154, y: 0.446, z: 0.459, w: 0.753 },
      },
      {
        id: 'otter',
        position: { x: -2.356, y: 0.152, z: -0.061 },
        rotation: { x: 0.319, y: 0.896, z: 0.279, w: -0.132 },
      },
      {
        id: 'fox',
        position: { x: 2.406, y: -0.031, z: -1.831 },
        rotation: { x: 0.111, y: 0.527, z: 0.118, w: -0.834 },
      },
      {
        id: 'tri',
        position: { x: -0.835, y: 1.075, z: -1.058 },
        rotation: { x: -0.364, y: 0.486, z: -0.08, w: -0.791 },
      },
      {
        id: 'brachio',
        position: { x: -2.114, y: 2.302, z: 2.049 },
        rotation: { x: 0.018, y: 0.12, z: -0.513, w: 0.85 },
      },
      {
        id: 'fox',
        position: { x: 1.958, y: 1.536, z: -0.468 },
        rotation: { x: 0.791, y: -0.209, z: 0.12, w: -0.562 },
      },
      {
        id: 'raccoon',
        position: { x: -0.351, y: 1.882, z: -1.401 },
        rotation: { x: 0.348, y: 0.898, z: -0.119, w: -0.243 },
      },
      {
        id: 'sheep',
        position: { x: 3.015, y: 2.575, z: -2.48 },
        rotation: { x: 0.385, y: 0.445, z: 0.607, w: 0.534 },
      },
      {
        id: 'tri',
        position: { x: -2.364, y: 2.147, z: 0.665 },
        rotation: { x: -0.172, y: 0.551, z: -0.268, w: 0.771 },
      },
      {
        id: 'otter',
        position: { x: -2.148, y: 2.888, z: 1.684 },
        rotation: { x: -0.215, y: 0.857, z: -0.433, w: -0.18 },
      },
      {
        id: 'trex',
        position: { x: -1.081, y: 3.653, z: -1.95 },
        rotation: { x: -0.597, y: 0.104, z: -0.792, w: -0.074 },
      },
      {
        id: 'fox',
        position: { x: 1.127, y: 1.596, z: -1.411 },
        rotation: { x: 0.082, y: 0.838, z: -0.127, w: 0.524 },
      },
      {
        id: 'hedgehog',
        position: { x: -1.905, y: 2.204, z: -1.488 },
        rotation: { x: -0.274, y: 0.428, z: -0.691, w: -0.514 },
      },
      {
        id: 'otter',
        position: { x: -1.886, y: 3.301, z: -0.856 },
        rotation: { x: -0.615, y: 0.629, z: -0.183, w: 0.439 },
      },
    ],
    [
      {
        id: 'tri',
        position: { x: -2.478, y: 0, z: -1.612 },
        rotation: { x: 0, y: 0.944, z: 0, w: 0.33 },
      },
      {
        id: 'fox',
        position: { x: -2.243, y: 0.065, z: 1.656 },
        rotation: { x: 0.026, y: 0.844, z: -0.334, w: -0.42 },
      },
      {
        id: 'brachio',
        position: { x: -0.668, y: 0.132, z: -1.452 },
        rotation: { x: 0.119, y: 0.991, z: -0.007, w: -0.058 },
      },
      {
        id: 'hedgehog',
        position: { x: -0.428, y: 0.247, z: 1.177 },
        rotation: { x: -0.033, y: 0.936, z: 0.337, w: -0.095 },
      },
      {
        id: 'otter',
        position: { x: 1.532, y: 0.033, z: -1.56 },
        rotation: { x: -0.194, y: 0.038, z: 0.195, w: 0.961 },
      },
      {
        id: 'trex',
        position: { x: -2.228, y: 0.003, z: -0.263 },
        rotation: { x: 0.004, y: 0.985, z: 0.026, w: -0.169 },
      },
      {
        id: 'raccoon',
        position: { x: 2.808, y: 0.201, z: -1.068 },
        rotation: { x: -0.184, y: 0.565, z: 0.422, w: 0.685 },
      },
      {
        id: 'sheep',
        position: { x: -2.04, y: 2.091, z: -1.003 },
        rotation: { x: 0.067, y: 0.351, z: -0.633, w: 0.686 },
      },
      {
        id: 'sheep',
        position: { x: -1.78, y: 1.614, z: 0.148 },
        rotation: { x: -0.078, y: 0.411, z: 0.794, w: -0.441 },
      },
      {
        id: 'otter',
        position: { x: 0.182, y: 0.977, z: -1.186 },
        rotation: { x: -0.635, y: -0.224, z: 0.146, w: -0.724 },
      },
      {
        id: 'raccoon',
        position: { x: 0.547, y: 2.77, z: -1.721 },
        rotation: { x: -0.455, y: 0.816, z: -0.261, w: -0.241 },
      },
      {
        id: 'fox',
        position: { x: -2.173, y: 3.328, z: -0.795 },
        rotation: { x: -0.655, y: 0.521, z: 0.523, w: -0.164 },
      },
      {
        id: 'tri',
        position: { x: -1.96, y: 1.753, z: 1.818 },
        rotation: { x: -0.432, y: 0.686, z: 0.175, w: 0.558 },
      },
      {
        id: 'brachio',
        position: { x: -1.194, y: 2.97, z: -1.13 },
        rotation: { x: 0.011, y: 0.899, z: 0.089, w: 0.429 },
      },
      {
        id: 'sheep',
        position: { x: 2.556, y: 2.028, z: -2.249 },
        rotation: { x: 0.954, y: 0.162, z: 0.163, w: 0.191 },
      },
      {
        id: 'brachio',
        position: { x: -0.591, y: 2.212, z: 2.051 },
        rotation: { x: -0.474, y: 0.524, z: 0.341, w: 0.62 },
      },
      {
        id: 'fox',
        position: { x: -2.353, y: 3.276, z: -0.815 },
        rotation: { x: -0.369, y: 0.8, z: -0.33, w: 0.34 },
      },
      {
        id: 'raccoon',
        position: { x: -1.886, y: 2.671, z: 0.112 },
        rotation: { x: 0.702, y: 0.704, z: 0.063, w: -0.082 },
      },
    ],
    [
      {
        id: 'tri',
        position: { x: -2.426, y: 0, z: -1.724 },
        rotation: { x: 0.001, y: 0.878, z: 0, w: -0.478 },
      },
      {
        id: 'hedgehog',
        position: { x: -2.605, y: 0.01, z: 1.493 },
        rotation: { x: 0.036, y: 0.377, z: 0.119, w: -0.918 },
      },
      {
        id: 'otter',
        position: { x: -0.384, y: 0.146, z: -1.577 },
        rotation: { x: 0.377, y: 0.783, z: 0.179, w: -0.461 },
      },
      {
        id: 'brachio',
        position: { x: -0.371, y: 0.007, z: 1.592 },
        rotation: { x: 0.009, y: 0.209, z: -0.002, w: 0.978 },
      },
      {
        id: 'trex',
        position: { x: 1.446, y: 0.241, z: -1.206 },
        rotation: { x: 0.163, y: 0.784, z: 0.209, w: 0.562 },
      },
      {
        id: 'sheep',
        position: { x: -2.634, y: 0.076, z: -0.163 },
        rotation: { x: -0.117, y: 0.268, z: -0.033, w: -0.956 },
      },
      {
        id: 'raccoon',
        position: { x: 2.481, y: 0.099, z: -1.495 },
        rotation: { x: -0.204, y: -0.013, z: 0.276, w: 0.939 },
      },
      {
        id: 'fox',
        position: { x: -1.717, y: 1.316, z: -1.171 },
        rotation: { x: 0.786, y: 0.378, z: -0.315, w: 0.374 },
      },
      {
        id: 'tri',
        position: { x: -1.795, y: 1.607, z: 1.177 },
        rotation: { x: 0.302, y: 0.811, z: -0.501, w: 0.014 },
      },
      {
        id: 'hedgehog',
        position: { x: 2.46, y: 1.196, z: -1.326 },
        rotation: { x: 0.13, y: 0.94, z: -0.19, w: 0.254 },
      },
      {
        id: 'sheep',
        position: { x: 0.012, y: 1.716, z: 0.266 },
        rotation: { x: -0.145, y: 0.139, z: 0.816, w: -0.542 },
      },
      {
        id: 'fox',
        position: { x: 0.723, y: 1.189, z: -0.261 },
        rotation: { x: -0.502, y: 0.153, z: 0.311, w: 0.792 },
      },
      {
        id: 'raccoon',
        position: { x: -1.531, y: 2.009, z: -0.569 },
        rotation: { x: -0.611, y: 0.081, z: 0.13, w: 0.777 },
      },
      {
        id: 'otter',
        position: { x: -2.943, y: 1.534, z: 0.065 },
        rotation: { x: -0.1, y: 0.146, z: -0.058, w: 0.982 },
      },
      {
        id: 'brachio',
        position: { x: -0.568, y: 2.582, z: -2.004 },
        rotation: { x: 0.51, y: 0.546, z: 0.543, w: -0.384 },
      },
      {
        id: 'sheep',
        position: { x: 1.755, y: 3.256, z: -0.908 },
        rotation: { x: -0.361, y: -0.02, z: -0.742, w: -0.565 },
      },
      {
        id: 'otter',
        position: { x: -2.181, y: 3.664, z: -1.25 },
        rotation: { x: -0.939, y: 0.215, z: -0.252, w: -0.087 },
      },
      {
        id: 'raccoon',
        position: { x: -1.256, y: 3.006, z: -0.188 },
        rotation: { x: 0.661, y: 0.576, z: 0.458, w: -0.147 },
      },
    ],
  ],
};
