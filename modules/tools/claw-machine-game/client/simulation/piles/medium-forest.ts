// pnpm settle-claw-piles로 만든 파일. 직접 고치지 않는다.
import type { DollPlacement } from '../claw-simulation.ts';

/** 인형 수마다 물리로 가라앉혀 둔 인형 배치 */
export const MEDIUM_FOREST_PILES: Readonly<
  Record<number, readonly (readonly DollPlacement[])[]>
> = {
  12: [
    [
      {
        id: 'raccoon',
        position: { x: -3.483, y: 0.003, z: -1.973 },
        rotation: { x: -0.148, y: 0.113, z: 0.109, w: 0.976 },
      },
      {
        id: 'hedgehog',
        position: { x: -1.612, y: -0.012, z: 0.25 },
        rotation: { x: -0.069, y: 0.633, z: 0.013, w: 0.771 },
      },
      {
        id: 'fox',
        position: { x: -0.125, y: 0.24, z: 1.764 },
        rotation: { x: 0.36, y: 0.765, z: 0.372, w: -0.383 },
      },
      {
        id: 'otter',
        position: { x: 3.27, y: 0.024, z: -1.767 },
        rotation: { x: 0.203, y: 0.376, z: -0.068, w: -0.901 },
      },
      {
        id: 'sheep',
        position: { x: 0.097, y: 0.02, z: 0.148 },
        rotation: { x: 0, y: 0.226, z: 0, w: -0.974 },
      },
      {
        id: 'otter',
        position: { x: -1.839, y: 0.02, z: 1.669 },
        rotation: { x: 0.144, y: 0.51, z: -0.02, w: -0.848 },
      },
      {
        id: 'hedgehog',
        position: { x: -3.725, y: 0.277, z: 0.086 },
        rotation: { x: -0.264, y: -0.042, z: -0.272, w: 0.924 },
      },
      {
        id: 'raccoon',
        position: { x: -1.91, y: 0.054, z: -1.899 },
        rotation: { x: 0.114, y: 0.75, z: 0.261, w: -0.597 },
      },
      {
        id: 'fox',
        position: { x: -0.086, y: -0.059, z: -1.883 },
        rotation: { x: -0.013, y: 0.994, z: -0.024, w: 0.101 },
      },
      {
        id: 'sheep',
        position: { x: 1.646, y: 0.098, z: -1.985 },
        rotation: { x: 0.12, y: 0.684, z: -0.116, w: 0.71 },
      },
      {
        id: 'fox',
        position: { x: -3.259, y: 0.104, z: 1.723 },
        rotation: { x: 0.068, y: 0.634, z: -0.377, w: -0.672 },
      },
      {
        id: 'sheep',
        position: { x: 1.444, y: 1.704, z: -1.265 },
        rotation: { x: -0.64, y: 0.544, z: 0.499, w: 0.212 },
      },
    ],
    [
      {
        id: 'hedgehog',
        position: { x: 0.279, y: 0.268, z: -0.227 },
        rotation: { x: -0.354, y: 0.681, z: -0.227, w: 0.6 },
      },
      {
        id: 'otter',
        position: { x: 0.002, y: 0.214, z: 1.604 },
        rotation: { x: 0.478, y: 0.357, z: -0.059, w: -0.8 },
      },
      {
        id: 'sheep',
        position: { x: -1.901, y: 0.02, z: -1.97 },
        rotation: { x: 0, y: 0.633, z: 0, w: 0.774 },
      },
      {
        id: 'fox',
        position: { x: 3.459, y: -0.03, z: -1.742 },
        rotation: { x: 0.072, y: 0.878, z: -0.148, w: 0.45 },
      },
      {
        id: 'raccoon',
        position: { x: -3.408, y: 0.008, z: -2.066 },
        rotation: { x: -0.046, y: 0.782, z: 0.193, w: 0.591 },
      },
      {
        id: 'sheep',
        position: { x: -1.736, y: 0.105, z: -0.123 },
        rotation: { x: -0.036, y: 0.964, z: -0.176, w: -0.194 },
      },
      {
        id: 'fox',
        position: { x: 1.483, y: -0.013, z: -1.857 },
        rotation: { x: -0.122, y: 0.632, z: -0.165, w: -0.747 },
      },
      {
        id: 'hedgehog',
        position: { x: -1.711, y: -0.02, z: 1.901 },
        rotation: { x: -0.025, y: 0.87, z: 0.043, w: 0.491 },
      },
      {
        id: 'raccoon',
        position: { x: 0.075, y: -0.012, z: -1.99 },
        rotation: { x: -0.13, y: 0.031, z: 0.059, w: 0.989 },
      },
      {
        id: 'otter',
        position: { x: -3.333, y: 0.114, z: 1.661 },
        rotation: { x: 0.371, y: 0.35, z: -0.092, w: -0.855 },
      },
      {
        id: 'raccoon',
        position: { x: -3.435, y: -0.004, z: -0.079 },
        rotation: { x: -0.147, y: 0.525, z: 0.081, w: 0.835 },
      },
      {
        id: 'otter',
        position: { x: -0.954, y: 0.392, z: 1.021 },
        rotation: { x: -0.211, y: 0.604, z: -0.281, w: 0.715 },
      },
    ],
    [
      {
        id: 'fox',
        position: { x: 0.076, y: -0.01, z: 1.74 },
        rotation: { x: 0.207, y: 0.44, z: -0.044, w: 0.873 },
      },
      {
        id: 'raccoon',
        position: { x: -3.398, y: 0.109, z: 0.032 },
        rotation: { x: 0.082, y: 0.894, z: 0.354, w: -0.261 },
      },
      {
        id: 'otter',
        position: { x: 1.751, y: 0.021, z: -1.974 },
        rotation: { x: 0.17, y: 0.612, z: -0.005, w: -0.772 },
      },
      {
        id: 'sheep',
        position: { x: 3.201, y: 0.02, z: -1.774 },
        rotation: { x: 0, y: 0.715, z: 0, w: -0.7 },
      },
      {
        id: 'hedgehog',
        position: { x: -3.543, y: 0.064, z: -1.789 },
        rotation: { x: 0.136, y: 0.546, z: -0.1, w: -0.821 },
      },
      {
        id: 'sheep',
        position: { x: -1.682, y: 0.02, z: 1.757 },
        rotation: { x: 0, y: 0.766, z: 0, w: 0.643 },
      },
      {
        id: 'hedgehog',
        position: { x: -1.758, y: -0.02, z: -0.003 },
        rotation: { x: -0.004, y: 0.994, z: 0.049, w: 0.099 },
      },
      {
        id: 'raccoon',
        position: { x: 0.101, y: 0.063, z: -1.902 },
        rotation: { x: -0.191, y: 0.109, z: 0.225, w: 0.949 },
      },
      {
        id: 'otter',
        position: { x: 0.229, y: 0.559, z: 0.009 },
        rotation: { x: 0.65, y: 0.664, z: -0.29, w: -0.231 },
      },
      {
        id: 'fox',
        position: { x: -1.555, y: -0.059, z: -1.955 },
        rotation: { x: -0.021, y: 0.999, z: 0.023, w: 0.029 },
      },
      {
        id: 'hedgehog',
        position: { x: -3.341, y: 0.008, z: 1.758 },
        rotation: { x: -0.07, y: 0.977, z: 0.094, w: -0.177 },
      },
      {
        id: 'otter',
        position: { x: -1.74, y: 1.466, z: 1.874 },
        rotation: { x: -0.125, y: 0.859, z: 0.13, w: -0.479 },
      },
    ],
  ],
  18: [
    [
      {
        id: 'fox',
        position: { x: 0.109, y: -0.059, z: 1.887 },
        rotation: { x: -0.02, y: 0.059, z: 0.015, w: -0.998 },
      },
      {
        id: 'hedgehog',
        position: { x: 1.523, y: 0.907, z: -1.021 },
        rotation: { x: 0.022, y: 0.344, z: 0.725, w: -0.596 },
      },
      {
        id: 'otter',
        position: { x: -3.359, y: 0.022, z: 1.899 },
        rotation: { x: -0.05, y: 0.555, z: 0.187, w: 0.809 },
      },
      {
        id: 'raccoon',
        position: { x: -1.815, y: 0.503, z: 0.367 },
        rotation: { x: -0.224, y: 0.475, z: 0.651, w: 0.547 },
      },
      {
        id: 'sheep',
        position: { x: -1.717, y: 0.02, z: -1.796 },
        rotation: { x: 0, y: 0.309, z: 0, w: -0.951 },
      },
      {
        id: 'fox',
        position: { x: 0.217, y: 0.206, z: 0.363 },
        rotation: { x: 0.169, y: 0.831, z: -0.457, w: -0.268 },
      },
      {
        id: 'hedgehog',
        position: { x: 3.134, y: 0.088, z: -1.658 },
        rotation: { x: 0.206, y: 0.348, z: -0.047, w: -0.913 },
      },
      {
        id: 'sheep',
        position: { x: -3.486, y: 0.02, z: -1.867 },
        rotation: { x: 0, y: 0.582, z: 0, w: -0.813 },
      },
      {
        id: 'raccoon',
        position: { x: -3.544, y: 0.077, z: 0.07 },
        rotation: { x: -0.317, y: 0.176, z: 0.05, w: 0.93 },
      },
      {
        id: 'otter',
        position: { x: -1.755, y: 0.055, z: 1.775 },
        rotation: { x: 0.261, y: 0.92, z: 0.162, w: -0.241 },
      },
      {
        id: 'otter',
        position: { x: -0.12, y: 0.021, z: -1.797 },
        rotation: { x: 0.043, y: 0.832, z: 0.025, w: -0.553 },
      },
      {
        id: 'sheep',
        position: { x: 0.896, y: 1.352, z: -1.872 },
        rotation: { x: -0.918, y: -0.298, z: -0.227, w: 0.132 },
      },
      {
        id: 'hedgehog',
        position: { x: -0.975, y: 1.26, z: 0.944 },
        rotation: { x: 0.361, y: -0.741, z: -0.254, w: -0.505 },
      },
      {
        id: 'fox',
        position: { x: -3.27, y: 1.37, z: -2.257 },
        rotation: { x: 0.006, y: 0.172, z: -0.257, w: 0.951 },
      },
      {
        id: 'raccoon',
        position: { x: 0.284, y: 1.836, z: -2.363 },
        rotation: { x: 0.502, y: 0.525, z: 0.487, w: -0.485 },
      },
      {
        id: 'otter',
        position: { x: -3.371, y: 1.345, z: 2.251 },
        rotation: { x: -0.136, y: -0.106, z: 0.652, w: -0.738 },
      },
      {
        id: 'fox',
        position: { x: -1.656, y: 1.54, z: -1.89 },
        rotation: { x: -0.127, y: 0.162, z: -0.367, w: 0.907 },
      },
      {
        id: 'sheep',
        position: { x: -1.319, y: 1.389, z: 0.248 },
        rotation: { x: -0.124, y: 0.503, z: -0.854, w: 0.042 },
      },
    ],
    [
      {
        id: 'hedgehog',
        position: { x: -3.414, y: -0.017, z: 1.841 },
        rotation: { x: 0.055, y: 0.051, z: 0.021, w: -0.997 },
      },
      {
        id: 'raccoon',
        position: { x: -1.517, y: 0.196, z: 0.041 },
        rotation: { x: 0.108, y: 0.88, z: 0.443, w: 0.132 },
      },
      {
        id: 'fox',
        position: { x: 1.447, y: -0.028, z: -2.04 },
        rotation: { x: -0.165, y: 0.229, z: -0.042, w: -0.958 },
      },
      {
        id: 'sheep',
        position: { x: 0.055, y: 0.027, z: -0.008 },
        rotation: { x: 0.001, y: -0.057, z: -0.011, w: 0.998 },
      },
      {
        id: 'otter',
        position: { x: -1.829, y: 0.023, z: 1.859 },
        rotation: { x: 0.024, y: 0.813, z: 0.199, w: 0.547 },
      },
      {
        id: 'fox',
        position: { x: -3.201, y: 0.027, z: -1.774 },
        rotation: { x: -0.103, y: 0.92, z: 0.259, w: 0.275 },
      },
      {
        id: 'otter',
        position: { x: -1.84, y: 0.061, z: -2.016 },
        rotation: { x: -0.085, y: 0.537, z: 0.306, w: 0.781 },
      },
      {
        id: 'sheep',
        position: { x: 0.132, y: 0.179, z: 1.796 },
        rotation: { x: 0.269, y: 0.531, z: -0.183, w: 0.783 },
      },
      {
        id: 'raccoon',
        position: { x: 0.017, y: 0.022, z: -1.909 },
        rotation: { x: -0.151, y: 0.061, z: -0.114, w: 0.98 },
      },
      {
        id: 'hedgehog',
        position: { x: 3.431, y: 0.019, z: -1.72 },
        rotation: { x: -0.09, y: 0.839, z: 0.078, w: 0.53 },
      },
      {
        id: 'hedgehog',
        position: { x: -3.368, y: -0.006, z: -0.102 },
        rotation: { x: -0.073, y: 0.939, z: 0.047, w: 0.333 },
      },
      {
        id: 'otter',
        position: { x: -3.845, y: 1.701, z: -1.335 },
        rotation: { x: -0.389, y: 0.038, z: -0.01, w: 0.92 },
      },
      {
        id: 'sheep',
        position: { x: 3.112, y: 1.676, z: -1.965 },
        rotation: { x: -0.17, y: -0.119, z: -0.379, w: 0.902 },
      },
      {
        id: 'fox',
        position: { x: 2.238, y: 1.175, z: -0.508 },
        rotation: { x: -0.656, y: 0.665, z: 0.265, w: -0.24 },
      },
      {
        id: 'raccoon',
        position: { x: -3.759, y: 1.721, z: 1.556 },
        rotation: { x: -0.587, y: -0.18, z: 0.165, w: 0.772 },
      },
      {
        id: 'raccoon',
        position: { x: -2.435, y: 0.71, z: 0.26 },
        rotation: { x: 0.242, y: -0.624, z: 0.338, w: -0.661 },
      },
      {
        id: 'hedgehog',
        position: { x: 0.138, y: 2.083, z: 1.723 },
        rotation: { x: 0.069, y: 0.279, z: -0.748, w: -0.598 },
      },
      {
        id: 'fox',
        position: { x: -1.999, y: 1.976, z: 2.449 },
        rotation: { x: 0.254, y: 0.502, z: -0.44, w: 0.7 },
      },
    ],
    [
      {
        id: 'otter',
        position: { x: -1.772, y: 0.023, z: 1.69 },
        rotation: { x: -0.017, y: 0.682, z: 0.024, w: 0.731 },
      },
      {
        id: 'hedgehog',
        position: { x: 0.149, y: 0.195, z: 0.161 },
        rotation: { x: -0.035, y: 0.231, z: 0.364, w: -0.902 },
      },
      {
        id: 'raccoon',
        position: { x: -3.543, y: -0.009, z: 0.053 },
        rotation: { x: -0.034, y: 0.769, z: 0.131, w: 0.624 },
      },
      {
        id: 'sheep',
        position: { x: -0.059, y: 0.02, z: -1.844 },
        rotation: { x: 0, y: 0.841, z: 0, w: -0.541 },
      },
      {
        id: 'fox',
        position: { x: 1.499, y: 0.045, z: -1.775 },
        rotation: { x: 0.234, y: 0.886, z: -0.198, w: 0.347 },
      },
      {
        id: 'hedgehog',
        position: { x: -3.293, y: -0.009, z: -1.941 },
        rotation: { x: -0.058, y: 0.555, z: 0.042, w: 0.829 },
      },
      {
        id: 'raccoon',
        position: { x: 0.116, y: 0.127, z: 2.25 },
        rotation: { x: -0.127, y: 0.205, z: 0.355, w: 0.903 },
      },
      {
        id: 'fox',
        position: { x: 3.231, y: -0.048, z: -2.126 },
        rotation: { x: 0.095, y: 0.148, z: 0.046, w: -0.983 },
      },
      {
        id: 'sheep',
        position: { x: -1.844, y: 0.05, z: -0.136 },
        rotation: { x: 0.011, y: 0.974, z: 0.049, w: -0.223 },
      },
      {
        id: 'otter',
        position: { x: -1.642, y: 0.021, z: -1.747 },
        rotation: { x: 0.049, y: 0.916, z: 0.152, w: 0.368 },
      },
      {
        id: 'raccoon',
        position: { x: -3.548, y: 0.022, z: 1.731 },
        rotation: { x: 0.195, y: 0.871, z: 0.118, w: -0.435 },
      },
      {
        id: 'hedgehog',
        position: { x: -3.16, y: 1.762, z: 1.826 },
        rotation: { x: -0.314, y: 0.678, z: -0.219, w: -0.627 },
      },
      {
        id: 'sheep',
        position: { x: 0.293, y: 2.199, z: 1.281 },
        rotation: { x: 0.725, y: -0.182, z: -0.447, w: 0.491 },
      },
      {
        id: 'fox',
        position: { x: 1.079, y: 0.727, z: 2.951 },
        rotation: { x: 0.747, y: 0.026, z: -0.11, w: -0.655 },
      },
      {
        id: 'otter',
        position: { x: -2.034, y: 1.335, z: -1.74 },
        rotation: { x: -0.053, y: 0.496, z: -0.514, w: -0.698 },
      },
      {
        id: 'hedgehog',
        position: { x: -1.093, y: 1.284, z: 0.134 },
        rotation: { x: 0.713, y: 0.586, z: 0.205, w: 0.325 },
      },
      {
        id: 'fox',
        position: { x: -2.931, y: 1.008, z: -1.43 },
        rotation: { x: -0.269, y: 0.809, z: 0.271, w: -0.446 },
      },
      {
        id: 'sheep',
        position: { x: -3.313, y: 1.468, z: 0.366 },
        rotation: { x: 0.536, y: 0.833, z: 0.08, w: 0.11 },
      },
    ],
  ],
};
