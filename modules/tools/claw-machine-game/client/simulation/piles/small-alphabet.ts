// pnpm settle-claw-piles로 만든 파일. 직접 고치지 않는다.
import type { DollPlacement } from '../claw-simulation.ts';

/** 인형 수마다 물리로 가라앉혀 둔 인형 배치 */
export const SMALL_ALPHABET_PILES: Readonly<
  Record<number, readonly (readonly DollPlacement[])[]>
> = {
  13: [
    [
      {
        id: 'letter-n',
        position: { x: 1.883, y: 0, z: -0.509 },
        rotation: { x: 0.002, y: 0.48, z: 0.001, w: -0.877 },
      },
      {
        id: 'letter-v',
        position: { x: -3.068, y: 0, z: -2.026 },
        rotation: { x: 0, y: 0.936, z: 0, w: -0.353 },
      },
      {
        id: 'letter-i',
        position: { x: -1.799, y: 0, z: -1.879 },
        rotation: { x: 0, y: 0.931, z: 0, w: 0.366 },
      },
      {
        id: 'letter-b',
        position: { x: -0.716, y: 0, z: -1.914 },
        rotation: { x: 0, y: 0.999, z: 0, w: -0.046 },
      },
      {
        id: 'letter-p',
        position: { x: -0.658, y: -0.197, z: 0.674 },
        rotation: { x: -0.353, y: 0.908, z: -0.082, w: 0.21 },
      },
      {
        id: 'letter-e',
        position: { x: -1.87, y: 0.043, z: 1.799 },
        rotation: { x: 0.076, y: 0.973, z: 0.137, w: -0.171 },
      },
      {
        id: 'letter-q',
        position: { x: 0.588, y: 0.146, z: -1.958 },
        rotation: { x: 0.26, y: 0.698, z: 0.597, w: -0.298 },
      },
      {
        id: 'letter-g',
        position: { x: -0.744, y: -0.019, z: 1.945 },
        rotation: { x: 0.003, y: 0.076, z: -0.072, w: 0.994 },
      },
      {
        id: 'letter-f',
        position: { x: -1.828, y: -0.172, z: -0.765 },
        rotation: { x: -0.087, y: 0.207, z: 0.378, w: -0.898 },
      },
      {
        id: 'letter-z',
        position: { x: -3.096, y: 0, z: -0.747 },
        rotation: { x: 0, y: 0.51, z: 0, w: -0.86 },
      },
      {
        id: 'letter-c',
        position: { x: -3.062, y: 0.319, z: 2.384 },
        rotation: { x: 0.544, y: 0.839, z: 0.017, w: 0.001 },
      },
      {
        id: 'letter-d',
        position: { x: 2.954, y: 0, z: -0.676 },
        rotation: { x: 0, y: 0.6, z: 0, w: -0.8 },
      },
      {
        id: 'letter-m',
        position: { x: 2.923, y: 0, z: -1.832 },
        rotation: { x: 0, y: 0.995, z: 0, w: -0.101 },
      },
    ],
    [
      {
        id: 'letter-v',
        position: { x: 1.742, y: 0.075, z: -2.083 },
        rotation: { x: 0.124, y: -0.058, z: 0.445, w: -0.885 },
      },
      {
        id: 'letter-x',
        position: { x: 0.627, y: 0, z: 1.973 },
        rotation: { x: 0, y: 0.98, z: 0, w: 0.197 },
      },
      {
        id: 'letter-d',
        position: { x: -0.689, y: 0, z: 2.067 },
        rotation: { x: 0, y: 0.069, z: 0, w: -0.998 },
      },
      {
        id: 'letter-t',
        position: { x: -1.929, y: 0, z: 2.018 },
        rotation: { x: 0, y: 0.062, z: 0, w: 0.998 },
      },
      {
        id: 'letter-m',
        position: { x: 1.887, y: 0.176, z: -0.565 },
        rotation: { x: -0.706, y: 0.039, z: 0.039, w: 0.706 },
      },
      {
        id: 'letter-q',
        position: { x: 3.141, y: 0.183, z: -0.656 },
        rotation: { x: -0.127, y: 0.676, z: -0.577, w: -0.44 },
      },
      {
        id: 'letter-y',
        position: { x: -0.646, y: 0, z: -1.83 },
        rotation: { x: 0, y: 0.905, z: 0, w: 0.425 },
      },
      {
        id: 'letter-f',
        position: { x: -2.919, y: -0.172, z: 1.832 },
        rotation: { x: -0.08, y: 0.191, z: -0.379, w: 0.902 },
      },
      {
        id: 'letter-p',
        position: { x: -0.465, y: -0.197, z: 0.7 },
        rotation: { x: -0.331, y: 0.851, z: 0.147, w: -0.379 },
      },
      {
        id: 'letter-i',
        position: { x: -3.019, y: 0, z: -2.013 },
        rotation: { x: 0, y: 0.899, z: 0, w: 0.437 },
      },
      {
        id: 'letter-j',
        position: { x: 0.58, y: 0.476, z: 0.354 },
        rotation: { x: -0.547, y: 0.547, z: -0.448, w: 0.448 },
      },
      {
        id: 'letter-l',
        position: { x: -1.924, y: 0, z: -1.867 },
        rotation: { x: 0, y: 0.945, z: 0, w: -0.328 },
      },
      {
        id: 'letter-u',
        position: { x: 2.899, y: 0.006, z: -2.076 },
        rotation: { x: -0.026, y: 0.244, z: -0.13, w: 0.961 },
      },
    ],
    [
      {
        id: 'letter-c',
        position: { x: 1.662, y: 0.401, z: -2.105 },
        rotation: { x: 0.137, y: 0.025, z: -0.599, w: -0.789 },
      },
      {
        id: 'letter-x',
        position: { x: -0.73, y: 0.115, z: -1.806 },
        rotation: { x: -0.247, y: 0.735, z: 0.483, w: 0.406 },
      },
      {
        id: 'letter-p',
        position: { x: -3.101, y: -0.18, z: -0.994 },
        rotation: { x: -0.362, y: 0.662, z: 0.129, w: -0.644 },
      },
      {
        id: 'letter-r',
        position: { x: 1.681, y: 0, z: -0.532 },
        rotation: { x: -0.001, y: 0.995, z: -0.011, w: -0.096 },
      },
      {
        id: 'letter-a',
        position: { x: 0.711, y: 0.047, z: 1.913 },
        rotation: { x: 0.259, y: 0.657, z: 0.258, w: -0.659 },
      },
      {
        id: 'letter-i',
        position: { x: 3.139, y: 0, z: -2.061 },
        rotation: { x: 0, y: 0.986, z: 0, w: -0.169 },
      },
      {
        id: 'letter-s',
        position: { x: -0.639, y: -0.013, z: -0.665 },
        rotation: { x: -0.009, y: 0.263, z: -0.035, w: 0.964 },
      },
      {
        id: 'letter-z',
        position: { x: -0.425, y: 0.13, z: 0.718 },
        rotation: { x: 0.558, y: 0.312, z: -0.238, w: 0.731 },
      },
      {
        id: 'letter-k',
        position: { x: -2.651, y: 0.049, z: -1.969 },
        rotation: { x: -0.268, y: 0.649, z: 0.263, w: 0.661 },
      },
      {
        id: 'letter-t',
        position: { x: 0.572, y: 0.143, z: -1.936 },
        rotation: { x: -0.365, y: 0.332, z: -0.521, w: -0.696 },
      },
      {
        id: 'letter-y',
        position: { x: -1.429, y: 0.176, z: -0.491 },
        rotation: { x: 0.697, y: 0.118, z: -0.118, w: 0.697 },
      },
      {
        id: 'letter-e',
        position: { x: 0.679, y: 0, z: -0.762 },
        rotation: { x: -0.001, y: 0.966, z: 0.005, w: 0.257 },
      },
      {
        id: 'letter-g',
        position: { x: -1.851, y: 0.274, z: -1.865 },
        rotation: { x: -0.688, y: 0.267, z: -0.085, w: -0.67 },
      },
    ],
  ],
  26: [
    [
      {
        id: 'letter-n',
        position: { x: 1.797, y: 0.094, z: -0.485 },
        rotation: { x: -0.444, y: 0.438, z: -0.265, w: -0.735 },
      },
      {
        id: 'letter-v',
        position: { x: -3.058, y: 0.108, z: -2.111 },
        rotation: { x: 0.544, y: 0.83, z: -0.107, w: -0.063 },
      },
      {
        id: 'letter-i',
        position: { x: -1.836, y: 0.13, z: -1.828 },
        rotation: { x: -0.224, y: 0.738, z: 0.566, w: 0.292 },
      },
      {
        id: 'letter-b',
        position: { x: -0.7, y: 0.058, z: -1.882 },
        rotation: { x: -0.033, y: 0.914, z: 0.401, w: 0.051 },
      },
      {
        id: 'letter-p',
        position: { x: -0.708, y: -0.175, z: 0.741 },
        rotation: { x: -0.304, y: 0.903, z: -0.247, w: 0.177 },
      },
      {
        id: 'letter-e',
        position: { x: -1.861, y: 0.113, z: 1.773 },
        rotation: { x: -0.042, y: 0.865, z: -0.452, w: -0.213 },
      },
      {
        id: 'letter-q',
        position: { x: 0.561, y: 0.087, z: -1.99 },
        rotation: { x: 0.209, y: 0.789, z: 0.48, w: -0.322 },
      },
      {
        id: 'letter-g',
        position: { x: -0.725, y: 0.028, z: 2.003 },
        rotation: { x: 0.173, y: -0.119, z: 0.159, w: 0.965 },
      },
      {
        id: 'letter-f',
        position: { x: -1.808, y: 0.003, z: -0.836 },
        rotation: { x: -0.182, y: 0.212, z: 0.468, w: -0.839 },
      },
      {
        id: 'letter-z',
        position: { x: -3.098, y: 0.005, z: -0.751 },
        rotation: { x: -0.099, y: 0.515, z: -0.06, w: -0.85 },
      },
      {
        id: 'letter-c',
        position: { x: -2.892, y: 0.284, z: 1.86 },
        rotation: { x: 0.573, y: 0.632, z: -0.335, w: 0.4 },
      },
      {
        id: 'letter-d',
        position: { x: 2.956, y: 0.039, z: -0.659 },
        rotation: { x: -0.065, y: 0.567, z: 0.328, w: -0.753 },
      },
      {
        id: 'letter-m',
        position: { x: 2.98, y: 0.115, z: -1.839 },
        rotation: { x: 0.034, y: 0.877, z: 0.479, w: 0.005 },
      },
      {
        id: 'letter-k',
        position: { x: -1.742, y: 0.303, z: 0.644 },
        rotation: { x: -0.243, y: 0.457, z: 0.529, w: 0.672 },
      },
      {
        id: 'letter-h',
        position: { x: -0.617, y: 0.001, z: -0.502 },
        rotation: { x: -0.051, y: 0.317, z: -0.017, w: -0.947 },
      },
      {
        id: 'letter-a',
        position: { x: -2.931, y: 0.147, z: 0.685 },
        rotation: { x: 0.137, y: 0.746, z: -0.632, w: 0.161 },
      },
      {
        id: 'letter-u',
        position: { x: 0.686, y: 0.04, z: 2.106 },
        rotation: { x: 0.269, y: 0.772, z: 0.141, w: -0.559 },
      },
      {
        id: 'letter-w',
        position: { x: 0.541, y: 0.063, z: -0.622 },
        rotation: { x: -0.335, y: 0.414, z: -0.135, w: -0.835 },
      },
      {
        id: 'letter-j',
        position: { x: 1.674, y: 0.207, z: -1.587 },
        rotation: { x: -0.664, y: -0.003, z: 0.154, w: -0.732 },
      },
      {
        id: 'letter-r',
        position: { x: 0.686, y: 0, z: 0.747 },
        rotation: { x: 0, y: 1, z: 0.01, w: -0.013 },
      },
      {
        id: 'letter-o',
        position: { x: -3.468, y: 1.085, z: 2.491 },
        rotation: { x: -0.558, y: -0.383, z: 0.707, w: 0.207 },
      },
      {
        id: 'letter-s',
        position: { x: -2.55, y: 0.344, z: -1.529 },
        rotation: { x: -0.423, y: 0.007, z: 0.43, w: 0.797 },
      },
      {
        id: 'letter-y',
        position: { x: 0.822, y: 0.478, z: 1.842 },
        rotation: { x: -0.589, y: 0.148, z: 0.452, w: 0.653 },
      },
      {
        id: 'letter-t',
        position: { x: -1.326, y: 0.099, z: -2.384 },
        rotation: { x: -0.529, y: 0.435, z: 0.029, w: -0.728 },
      },
      {
        id: 'letter-l',
        position: { x: -0.28, y: 0.448, z: -1.879 },
        rotation: { x: 0.753, y: -0.511, z: -0.064, w: -0.41 },
      },
      {
        id: 'letter-x',
        position: { x: -1.664, y: 0.947, z: 1.117 },
        rotation: { x: 0.687, y: -0.047, z: 0.17, w: 0.705 },
      },
    ],
    [
      {
        id: 'letter-v',
        position: { x: 1.738, y: 0.116, z: -1.988 },
        rotation: { x: -0.56, y: 0.59, z: 0.129, w: -0.567 },
      },
      {
        id: 'letter-x',
        position: { x: 0.591, y: 0.013, z: 2.107 },
        rotation: { x: 0.01, y: 0.995, z: 0.101, w: 0.015 },
      },
      {
        id: 'letter-d',
        position: { x: -0.675, y: 0.03, z: 2.053 },
        rotation: { x: -0.116, y: 0.147, z: 0.269, w: -0.945 },
      },
      {
        id: 'letter-t',
        position: { x: -1.898, y: 0.035, z: 2.03 },
        rotation: { x: 0.154, y: -0.045, z: -0.277, w: 0.947 },
      },
      {
        id: 'letter-m',
        position: { x: 1.895, y: 0.001, z: -0.723 },
        rotation: { x: 0.05, y: 0.316, z: -0.017, w: 0.947 },
      },
      {
        id: 'letter-q',
        position: { x: 2.866, y: 0.005, z: -0.756 },
        rotation: { x: 0.129, y: 0.873, z: 0.225, w: -0.414 },
      },
      {
        id: 'letter-y',
        position: { x: -0.646, y: 0, z: -1.83 },
        rotation: { x: 0, y: 0.905, z: 0, w: 0.425 },
      },
      {
        id: 'letter-f',
        position: { x: -2.962, y: -0.063, z: 1.798 },
        rotation: { x: 0.263, y: 0.362, z: -0.436, w: 0.781 },
      },
      {
        id: 'letter-p',
        position: { x: -0.796, y: -0.042, z: 0.557 },
        rotation: { x: -0.049, y: 0.792, z: 0.531, w: -0.298 },
      },
      {
        id: 'letter-i',
        position: { x: -3.02, y: 0, z: -2.014 },
        rotation: { x: 0, y: 0.899, z: 0, w: 0.437 },
      },
      {
        id: 'letter-j',
        position: { x: 0.281, y: 0.114, z: 0.583 },
        rotation: { x: -0.543, y: 0.286, z: 0.065, w: 0.787 },
      },
      {
        id: 'letter-l',
        position: { x: -1.946, y: 0.009, z: -1.931 },
        rotation: { x: -0.038, y: 0.959, z: -0.154, w: -0.236 },
      },
      {
        id: 'letter-u',
        position: { x: 2.883, y: 0.007, z: -2.056 },
        rotation: { x: 0.034, y: 0.612, z: 0.14, w: 0.778 },
      },
      {
        id: 'letter-w',
        position: { x: -0.511, y: 0.062, z: -0.662 },
        rotation: { x: -0.169, y: 0.856, z: 0.31, w: 0.377 },
      },
      {
        id: 'letter-o',
        position: { x: -1.665, y: 0.214, z: -0.524 },
        rotation: { x: 0.275, y: 0.711, z: 0.624, w: -0.171 },
      },
      {
        id: 'letter-b',
        position: { x: -1.682, y: 0.077, z: 0.623 },
        rotation: { x: -0.032, y: 0.882, z: 0.466, w: 0.06 },
      },
      {
        id: 'letter-k',
        position: { x: 0.532, y: 0.065, z: -0.652 },
        rotation: { x: -0.082, y: 0.903, z: -0.389, w: -0.161 },
      },
      {
        id: 'letter-a',
        position: { x: -2.931, y: 0.129, z: 0.745 },
        rotation: { x: -0.534, y: -0.098, z: -0.026, w: 0.84 },
      },
      {
        id: 'letter-r',
        position: { x: -2.893, y: 0.118, z: -0.7 },
        rotation: { x: 0.318, y: 0.692, z: 0.46, w: -0.455 },
      },
      {
        id: 'letter-h',
        position: { x: 0.625, y: 0, z: -1.886 },
        rotation: { x: 0.002, y: 0.974, z: -0.007, w: 0.227 },
      },
      {
        id: 'letter-c',
        position: { x: 3.176, y: 0.131, z: -1.444 },
        rotation: { x: 0.364, y: 0.211, z: 0.259, w: 0.869 },
      },
      {
        id: 'letter-n',
        position: { x: 2.772, y: 0.018, z: -1.829 },
        rotation: { x: -0.013, y: 0.979, z: -0.047, w: 0.196 },
      },
      {
        id: 'letter-z',
        position: { x: -3.299, y: 0.76, z: 0.632 },
        rotation: { x: 0.436, y: 0.488, z: 0.634, w: 0.412 },
      },
      {
        id: 'letter-e',
        position: { x: -2.186, y: 0.573, z: -1.236 },
        rotation: { x: -0.585, y: 0.589, z: 0.506, w: 0.234 },
      },
      {
        id: 'letter-g',
        position: { x: 2.212, y: 0.407, z: -1.611 },
        rotation: { x: -0.623, y: 0.597, z: 0.078, w: 0.499 },
      },
      {
        id: 'letter-s',
        position: { x: 0.048, y: 0.68, z: 2.145 },
        rotation: { x: -0.804, y: -0.261, z: 0.108, w: 0.523 },
      },
    ],
    [
      {
        id: 'letter-c',
        position: { x: 1.663, y: 0.401, z: -2.115 },
        rotation: { x: 0.135, y: 0.02, z: -0.599, w: -0.789 },
      },
      {
        id: 'letter-x',
        position: { x: -0.473, y: 0, z: -1.96 },
        rotation: { x: -0.002, y: 0.691, z: 0.002, w: 0.723 },
      },
      {
        id: 'letter-p',
        position: { x: -2.993, y: -0.174, z: -0.944 },
        rotation: { x: -0.382, y: 0.684, z: 0.09, w: -0.615 },
      },
      {
        id: 'letter-r',
        position: { x: 1.681, y: 0, z: -0.532 },
        rotation: { x: -0.001, y: 0.995, z: -0.011, w: -0.096 },
      },
      {
        id: 'letter-a',
        position: { x: 0.643, y: 0.055, z: 1.851 },
        rotation: { x: 0.278, y: 0.651, z: 0.279, w: -0.648 },
      },
      {
        id: 'letter-i',
        position: { x: 3.139, y: 0, z: -2.061 },
        rotation: { x: 0, y: 0.986, z: 0, w: -0.169 },
      },
      {
        id: 'letter-s',
        position: { x: -0.667, y: 0.068, z: -0.632 },
        rotation: { x: -0.316, y: 0.108, z: 0.119, w: 0.935 },
      },
      {
        id: 'letter-z',
        position: { x: -0.557, y: 0.256, z: 0.623 },
        rotation: { x: -0.567, y: 0.154, z: 0.311, w: 0.747 },
      },
      {
        id: 'letter-k',
        position: { x: -2.865, y: 0, z: -1.988 },
        rotation: { x: 0.004, y: 0.877, z: -0.007, w: 0.481 },
      },
      {
        id: 'letter-t',
        position: { x: 0.689, y: 0.056, z: -1.803 },
        rotation: { x: -0.389, y: 0.812, z: -0.085, w: -0.427 },
      },
      {
        id: 'letter-y',
        position: { x: -1.546, y: 0.101, z: -0.611 },
        rotation: { x: 0.026, y: 0.826, z: -0.536, w: 0.175 },
      },
      {
        id: 'letter-e',
        position: { x: 0.679, y: 0, z: -0.762 },
        rotation: { x: -0.001, y: 0.966, z: 0.005, w: 0.257 },
      },
      {
        id: 'letter-g',
        position: { x: -1.847, y: 0.089, z: -1.809 },
        rotation: { x: 0.266, y: 0.003, z: 0.219, w: -0.939 },
      },
      {
        id: 'letter-n',
        position: { x: -0.622, y: 0.008, z: 2.042 },
        rotation: { x: 0.004, y: 0.989, z: 0.147, w: -0.025 },
      },
      {
        id: 'letter-b',
        position: { x: 3.025, y: 0.027, z: -0.545 },
        rotation: { x: -0.148, y: 0.744, z: -0.125, w: 0.639 },
      },
      {
        id: 'letter-l',
        position: { x: -1.965, y: 0.03, z: 0.617 },
        rotation: { x: 0.048, y: 0.91, z: -0.006, w: -0.411 },
      },
      {
        id: 'letter-j',
        position: { x: 0.653, y: 0.203, z: 0.675 },
        rotation: { x: -0.425, y: 0.66, z: 0.529, w: 0.323 },
      },
      {
        id: 'letter-d',
        position: { x: -1.701, y: 0.022, z: 1.803 },
        rotation: { x: 0.174, y: 0.431, z: -0.177, w: 0.868 },
      },
      {
        id: 'letter-m',
        position: { x: -3.07, y: 0, z: 2.015 },
        rotation: { x: 0, y: 0.938, z: 0, w: -0.347 },
      },
      {
        id: 'letter-h',
        position: { x: -3.137, y: 0.115, z: 0.702 },
        rotation: { x: 0.246, y: 0.724, z: -0.448, w: 0.463 },
      },
      {
        id: 'letter-u',
        position: { x: -1.148, y: 1.484, z: 2.015 },
        rotation: { x: 0.147, y: 0.599, z: -0.782, w: 0.089 },
      },
      {
        id: 'letter-f',
        position: { x: -1.169, y: 0.099, z: -1.478 },
        rotation: { x: 0.074, y: 0.946, z: -0.263, w: -0.177 },
      },
      {
        id: 'letter-o',
        position: { x: -3.029, y: 0.725, z: -1.16 },
        rotation: { x: 0.758, y: 0.375, z: -0.365, w: 0.389 },
      },
      {
        id: 'letter-q',
        position: { x: -0.533, y: 0.202, z: 1.835 },
        rotation: { x: -0.086, y: 0.816, z: -0.571, w: 0.037 },
      },
      {
        id: 'letter-w',
        position: { x: -1.535, y: 0.624, z: 0.461 },
        rotation: { x: 0.671, y: 0.219, z: 0.075, w: 0.704 },
      },
      {
        id: 'letter-v',
        position: { x: -2.575, y: 1.376, z: 0.777 },
        rotation: { x: -0.917, y: 0.051, z: -0.375, w: -0.124 },
      },
    ],
  ],
};
