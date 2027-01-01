// pnpm settle-claw-piles로 만든 파일. 직접 고치지 않는다.
import type { DollPlacement } from '../claw-simulation.ts';

/** 인형 수마다 물리로 가라앉혀 둔 인형 배치 */
export const MEDIUM_NUMBER_PILES: Readonly<
  Record<number, readonly (readonly DollPlacement[])[]>
> = {
  11: [
    [
      {
        id: 'number-6',
        position: { x: -3.482, y: 0, z: -1.786 },
        rotation: { x: 0, y: 0.232, z: 0, w: 0.973 },
      },
      {
        id: 'number-7',
        position: { x: -1.5, y: 0.235, z: -0.243 },
        rotation: { x: 0.155, y: 0.69, z: 0.69, w: -0.154 },
      },
      {
        id: 'number-8',
        position: { x: 0.698, y: 0.235, z: 1.891 },
        rotation: { x: 0.707, y: 0.018, z: 0.018, w: -0.707 },
      },
      {
        id: 'number-10',
        position: { x: 3.148, y: 0.035, z: -1.954 },
        rotation: { x: -0.167, y: 0.764, z: 0.218, w: 0.584 },
      },
      {
        id: 'number-5',
        position: { x: 0.027, y: 0.235, z: -0.109 },
        rotation: { x: -0.318, y: 0.632, z: -0.632, w: -0.318 },
      },
      {
        id: 'number-3',
        position: { x: -1.765, y: 0.34, z: 1.698 },
        rotation: { x: -0.568, y: 0.544, z: 0.199, w: 0.584 },
      },
      {
        id: 'number-2',
        position: { x: -3.446, y: 0.014, z: -0.1 },
        rotation: { x: -0.13, y: 0.641, z: 0.111, w: 0.748 },
      },
      {
        id: 'number-0',
        position: { x: -1.853, y: 0, z: -1.837 },
        rotation: { x: 0, y: 0.917, z: 0, w: -0.399 },
      },
      {
        id: 'number-9',
        position: { x: 0.124, y: 0, z: -1.905 },
        rotation: { x: 0, y: 0.953, z: 0, w: -0.304 },
      },
      {
        id: 'number-1',
        position: { x: 1.671, y: 0.022, z: -1.985 },
        rotation: { x: 0.01, y: 0.071, z: 0.024, w: 0.997 },
      },
      {
        id: 'number-4',
        position: { x: -3.309, y: -0.068, z: 1.85 },
        rotation: { x: -0.082, y: 0.667, z: 0.234, w: 0.702 },
      },
    ],
    [
      {
        id: 'number-9',
        position: { x: -0.064, y: 0, z: -0.056 },
        rotation: { x: 0, y: 0.064, z: 0, w: 0.998 },
      },
      {
        id: 'number-2',
        position: { x: 0.002, y: 0.585, z: 1.056 },
        rotation: { x: 0.629, y: 0.696, z: 0.323, w: -0.124 },
      },
      {
        id: 'number-1',
        position: { x: -1.819, y: 0, z: -1.887 },
        rotation: { x: 0, y: 0.101, z: 0, w: 0.995 },
      },
      {
        id: 'number-5',
        position: { x: 3.2, y: 0, z: -1.82 },
        rotation: { x: 0, y: 0.999, z: 0, w: -0.04 },
      },
      {
        id: 'number-7',
        position: { x: -3.017, y: -0.233, z: -1.922 },
        rotation: { x: 0.129, y: 0.5, z: 0.519, w: 0.681 },
      },
      {
        id: 'number-4',
        position: { x: -1.626, y: -0.204, z: -0.288 },
        rotation: { x: 0.239, y: 0.834, z: 0.336, w: 0.367 },
      },
      {
        id: 'number-0',
        position: { x: 1.492, y: 0, z: -1.792 },
        rotation: { x: 0, y: 0.504, z: 0, w: -0.864 },
      },
      {
        id: 'number-3',
        position: { x: -1.86, y: 0, z: 1.718 },
        rotation: { x: 0, y: 0.854, z: 0, w: -0.52 },
      },
      {
        id: 'number-8',
        position: { x: -0.078, y: 0, z: -2.032 },
        rotation: { x: 0, y: 0.949, z: 0, w: 0.316 },
      },
      {
        id: 'number-6',
        position: { x: -3.449, y: 0, z: 1.694 },
        rotation: { x: 0, y: 0.653, z: 0, w: -0.758 },
      },
      {
        id: 'number-10',
        position: { x: -3.419, y: 0, z: 0.148 },
        rotation: { x: 0, y: 0.243, z: 0, w: 0.97 },
      },
    ],
    [
      {
        id: 'number-0',
        position: { x: -0.042, y: 0.009, z: 1.855 },
        rotation: { x: 0.137, y: 0.123, z: 0.017, w: -0.983 },
      },
      {
        id: 'number-3',
        position: { x: -3.278, y: 0, z: 0.105 },
        rotation: { x: 0, y: 0.513, z: 0, w: 0.859 },
      },
      {
        id: 'number-9',
        position: { x: 1.62, y: 0, z: -1.971 },
        rotation: { x: 0, y: 0.726, z: 0, w: 0.688 },
      },
      {
        id: 'number-1',
        position: { x: 3.255, y: 0, z: -1.914 },
        rotation: { x: 0, y: 0.738, z: 0, w: -0.675 },
      },
      {
        id: 'number-7',
        position: { x: -3.524, y: -0.256, z: -1.934 },
        rotation: { x: 0.499, y: 0.845, z: -0.164, w: -0.097 },
      },
      {
        id: 'number-4',
        position: { x: -2.228, y: 0.414, z: 1.957 },
        rotation: { x: 0.062, y: 0.617, z: -0.631, w: 0.466 },
      },
      {
        id: 'number-8',
        position: { x: -1.622, y: 0.11, z: 0.065 },
        rotation: { x: 0.048, y: 0.907, z: -0.417, w: 0.032 },
      },
      {
        id: 'number-2',
        position: { x: -0.101, y: 0, z: -1.862 },
        rotation: { x: 0, y: 0.778, z: 0, w: -0.629 },
      },
      {
        id: 'number-10',
        position: { x: 0.036, y: 0, z: 0.034 },
        rotation: { x: -0.002, y: 0.584, z: 0.001, w: 0.812 },
      },
      {
        id: 'number-6',
        position: { x: -1.599, y: 0.003, z: -2.022 },
        rotation: { x: 0.007, y: 0.993, z: 0.085, w: -0.077 },
      },
      {
        id: 'number-5',
        position: { x: -3.516, y: 0, z: 1.7 },
        rotation: { x: 0, y: 0.252, z: 0, w: -0.968 },
      },
    ],
  ],
  22: [
    [
      {
        id: 'number-6',
        position: { x: -3.537, y: 0.077, z: -1.919 },
        rotation: { x: 0.394, y: 0.214, z: -0.095, w: 0.889 },
      },
      {
        id: 'number-7',
        position: { x: -1.633, y: -0.143, z: -0.096 },
        rotation: { x: 0.367, y: 0.816, z: 0.439, w: 0.083 },
      },
      {
        id: 'number-8',
        position: { x: 0.079, y: 0.136, z: 1.801 },
        rotation: { x: 0.327, y: 0.627, z: 0.379, w: -0.597 },
      },
      {
        id: 'number-10',
        position: { x: 2.973, y: 0.147, z: -1.944 },
        rotation: { x: -0.303, y: 0.697, z: 0.47, w: 0.449 },
      },
      {
        id: 'number-5',
        position: { x: 0.291, y: 0.089, z: 0.087 },
        rotation: { x: 0.156, y: 0.841, z: 0.407, w: -0.321 },
      },
      {
        id: 'number-3',
        position: { x: -1.77, y: 0, z: 1.795 },
        rotation: { x: 0.012, y: 0.515, z: -0.008, w: 0.857 },
      },
      {
        id: 'number-2',
        position: { x: -3.386, y: 0.081, z: -0.057 },
        rotation: { x: 0.229, y: 0.606, z: -0.107, w: 0.754 },
      },
      {
        id: 'number-0',
        position: { x: -1.778, y: 0.013, z: -1.771 },
        rotation: { x: -0.076, y: 0.864, z: -0.132, w: -0.479 },
      },
      {
        id: 'number-9',
        position: { x: -0.053, y: 0.415, z: -1.587 },
        rotation: { x: -0.374, y: 0.881, z: -0.265, w: 0.113 },
      },
      {
        id: 'number-1',
        position: { x: 1.223, y: 0.486, z: -2.263 },
        rotation: { x: -0.39, y: 0.261, z: 0.59, w: 0.657 },
      },
      {
        id: 'number-4',
        position: { x: -3.233, y: -0.041, z: 2.004 },
        rotation: { x: 0.301, y: 0.714, z: -0.173, w: 0.608 },
      },
      {
        id: 'number-4',
        position: { x: 1.753, y: 0.664, z: -1.706 },
        rotation: { x: -0.649, y: 0.695, z: 0.28, w: -0.129 },
      },
      {
        id: 'number-6',
        position: { x: -1.563, y: 0.546, z: -1.371 },
        rotation: { x: -0.444, y: -0.01, z: 0.492, w: -0.748 },
      },
      {
        id: 'number-7',
        position: { x: -3.828, y: -0.126, z: -0.136 },
        rotation: { x: 0.404, y: 0.64, z: 0.299, w: 0.582 },
      },
      {
        id: 'number-5',
        position: { x: -3.235, y: 1.687, z: -1.063 },
        rotation: { x: -0.175, y: 0.384, z: -0.889, w: 0.177 },
      },
      {
        id: 'number-3',
        position: { x: 2.492, y: 0.636, z: -0.282 },
        rotation: { x: 0.361, y: -0.079, z: 0.608, w: -0.703 },
      },
      {
        id: 'number-1',
        position: { x: -0.155, y: 0.337, z: 2.368 },
        rotation: { x: -0.4, y: 0.842, z: 0.155, w: 0.328 },
      },
      {
        id: 'number-10',
        position: { x: -1.141, y: 1.116, z: 0.999 },
        rotation: { x: -0.819, y: 0.207, z: 0.121, w: 0.522 },
      },
      {
        id: 'number-9',
        position: { x: -4.038, y: 0.656, z: 2.75 },
        rotation: { x: -0.568, y: 0.421, z: -0.421, w: 0.568 },
      },
      {
        id: 'number-2',
        position: { x: -0.956, y: 1.342, z: 1.169 },
        rotation: { x: 0.317, y: 0.579, z: 0.68, w: -0.319 },
      },
      {
        id: 'number-0',
        position: { x: -1.857, y: 1.407, z: -1.828 },
        rotation: { x: 0.414, y: 0.586, z: 0.619, w: -0.321 },
      },
      {
        id: 'number-8',
        position: { x: -3.936, y: 0.328, z: -2.504 },
        rotation: { x: -0.339, y: -0.453, z: -0.175, w: -0.805 },
      },
    ],
    [
      {
        id: 'number-9',
        position: { x: 0.295, y: 0.4, z: -0.295 },
        rotation: { x: 0.434, y: -0.476, z: -0.176, w: 0.744 },
      },
      {
        id: 'number-2',
        position: { x: 0.114, y: 0.02, z: 1.786 },
        rotation: { x: -0.148, y: 0.675, z: -0.141, w: -0.709 },
      },
      {
        id: 'number-1',
        position: { x: -1.82, y: 0.02, z: -1.888 },
        rotation: { x: -0.206, y: 0.095, z: 0.02, w: 0.974 },
      },
      {
        id: 'number-5',
        position: { x: 3.21, y: 0.018, z: -1.868 },
        rotation: { x: -0.009, y: 0.979, z: -0.198, w: -0.044 },
      },
      {
        id: 'number-7',
        position: { x: -3.336, y: -0.109, z: -2.017 },
        rotation: { x: 0.534, y: 0.22, z: 0.242, w: 0.78 },
      },
      {
        id: 'number-4',
        position: { x: -1.476, y: -0.151, z: -0.373 },
        rotation: { x: 0.434, y: 0.602, z: 0.087, w: 0.665 },
      },
      {
        id: 'number-0',
        position: { x: 1.643, y: 0.011, z: -1.804 },
        rotation: { x: -0.113, y: 0.679, z: -0.107, w: -0.717 },
      },
      {
        id: 'number-3',
        position: { x: -1.85, y: 0.01, z: 1.72 },
        rotation: { x: 0.078, y: 0.84, z: 0.125, w: -0.522 },
      },
      {
        id: 'number-8',
        position: { x: -0.061, y: 0.007, z: -2.041 },
        rotation: { x: 0.03, y: 0.959, z: -0.114, w: 0.258 },
      },
      {
        id: 'number-6',
        position: { x: -3.221, y: 0.095, z: 1.754 },
        rotation: { x: -0.163, y: 0.818, z: -0.077, w: -0.546 },
      },
      {
        id: 'number-10',
        position: { x: -3.393, y: 0.028, z: 0.073 },
        rotation: { x: 0.245, y: 0.077, z: -0.02, w: 0.966 },
      },
      {
        id: 'number-5',
        position: { x: -1.299, y: 2.269, z: 1.511 },
        rotation: { x: -0.788, y: 0.142, z: 0.142, w: 0.581 },
      },
      {
        id: 'number-4',
        position: { x: -2.207, y: -0.133, z: -0.551 },
        rotation: { x: 0.282, y: 0.838, z: 0.335, w: 0.325 },
      },
      {
        id: 'number-9',
        position: { x: -4.061, y: 0.614, z: -0.313 },
        rotation: { x: 0.675, y: 0.476, z: -0.21, w: -0.523 },
      },
      {
        id: 'number-10',
        position: { x: -0.349, y: 0.96, z: -1.458 },
        rotation: { x: -0.362, y: 0.231, z: 0.608, w: -0.668 },
      },
      {
        id: 'number-6',
        position: { x: 0.196, y: 0.613, z: 2.291 },
        rotation: { x: 0.37, y: 0.058, z: 0.611, w: -0.698 },
      },
      {
        id: 'number-2',
        position: { x: 3.556, y: 1.759, z: -1.822 },
        rotation: { x: -0.583, y: 0.2, z: 0.681, w: -0.397 },
      },
      {
        id: 'number-0',
        position: { x: -1.832, y: 0.088, z: -1.564 },
        rotation: { x: 0.047, y: 0.897, z: 0.429, w: -0.098 },
      },
      {
        id: 'number-8',
        position: { x: -3.396, y: 0.655, z: 2.744 },
        rotation: { x: 0.408, y: -0.219, z: 0.577, w: -0.672 },
      },
      {
        id: 'number-1',
        position: { x: 1.637, y: 0.995, z: -1.594 },
        rotation: { x: -0.072, y: -0.025, z: 0.681, w: -0.729 },
      },
      {
        id: 'number-7',
        position: { x: -2.878, y: 1.219, z: 0.418 },
        rotation: { x: 0.322, y: 0.286, z: -0.687, w: -0.586 },
      },
      {
        id: 'number-3',
        position: { x: -2.81, y: 0.241, z: -2.609 },
        rotation: { x: -0.252, y: 0.959, z: 0.111, w: 0.074 },
      },
    ],
    [
      {
        id: 'number-0',
        position: { x: -0.037, y: 0.058, z: 1.874 },
        rotation: { x: -0.179, y: 0.115, z: 0.028, w: -0.977 },
      },
      {
        id: 'number-3',
        position: { x: -3.169, y: 0.304, z: 0.168 },
        rotation: { x: 0.452, y: 0.347, z: -0.422, w: 0.705 },
      },
      {
        id: 'number-9',
        position: { x: 1.665, y: 0.173, z: -2.073 },
        rotation: { x: -0.33, y: 0.734, z: 0.337, w: 0.488 },
      },
      {
        id: 'number-1',
        position: { x: 3.266, y: 0.026, z: -1.914 },
        rotation: { x: 0.161, y: 0.715, z: 0.175, w: -0.658 },
      },
      {
        id: 'number-7',
        position: { x: -3.412, y: -0.134, z: -1.926 },
        rotation: { x: 0.193, y: 0.963, z: -0.188, w: -0.029 },
      },
      {
        id: 'number-4',
        position: { x: -2.084, y: 0.235, z: 1.54 },
        rotation: { x: 0.395, y: 0.586, z: -0.586, w: 0.395 },
      },
      {
        id: 'number-8',
        position: { x: -1.624, y: 0.096, z: 0.008 },
        rotation: { x: 0.105, y: 0.91, z: -0.363, w: 0.173 },
      },
      {
        id: 'number-2',
        position: { x: -0.542, y: 0.14, z: -1.744 },
        rotation: { x: -0.106, y: 0.447, z: 0.113, w: -0.881 },
      },
      {
        id: 'number-10',
        position: { x: -0.046, y: 0.14, z: -0.079 },
        rotation: { x: 0.338, y: 0.567, z: -0.207, w: 0.722 },
      },
      {
        id: 'number-6',
        position: { x: -1.649, y: 0.013, z: -2.023 },
        rotation: { x: 0, y: 0.986, z: -0.167, w: 0 },
      },
      {
        id: 'number-5',
        position: { x: -3.589, y: 0.037, z: 1.759 },
        rotation: { x: 0.252, y: 0.348, z: 0.094, w: -0.898 },
      },
      {
        id: 'number-1',
        position: { x: -1.111, y: 0.852, z: 1.18 },
        rotation: { x: 0.255, y: 0.762, z: 0.323, w: 0.501 },
      },
      {
        id: 'number-0',
        position: { x: 3.454, y: 0.318, z: -0.61 },
        rotation: { x: -0.463, y: 0.25, z: 0.377, w: 0.762 },
      },
      {
        id: 'number-4',
        position: { x: 0.346, y: 2.285, z: -1.208 },
        rotation: { x: 0.011, y: 0.403, z: 0.806, w: 0.434 },
      },
      {
        id: 'number-8',
        position: { x: -1.413, y: 0.944, z: 0.058 },
        rotation: { x: -0.209, y: 0.312, z: 0.019, w: -0.926 },
      },
      {
        id: 'number-3',
        position: { x: 0.846, y: 1.571, z: -2.59 },
        rotation: { x: -0.074, y: -0.043, z: -0.86, w: 0.503 },
      },
      {
        id: 'number-6',
        position: { x: -2.563, y: 1.072, z: 0.54 },
        rotation: { x: -0.792, y: 0.247, z: 0.268, w: 0.489 },
      },
      {
        id: 'number-7',
        position: { x: -3.414, y: 0.299, z: 1.031 },
        rotation: { x: -0.093, y: -0.333, z: -0.347, w: 0.872 },
      },
      {
        id: 'number-9',
        position: { x: -4.155, y: 0.791, z: -2.416 },
        rotation: { x: -0.018, y: 0.551, z: 0.622, w: -0.556 },
      },
      {
        id: 'number-5',
        position: { x: 0.899, y: 0.573, z: 1.676 },
        rotation: { x: -0.253, y: 0.616, z: -0.66, w: 0.347 },
      },
      {
        id: 'number-10',
        position: { x: -1.49, y: 1.067, z: -2.11 },
        rotation: { x: 0.286, y: 0.384, z: 0.453, w: 0.753 },
      },
      {
        id: 'number-2',
        position: { x: -1.398, y: 1.065, z: 2.81 },
        rotation: { x: 0.452, y: 0.437, z: -0.426, w: -0.65 },
      },
    ],
  ],
};
