// pnpm settle-claw-piles로 만든 파일. 직접 고치지 않는다.
import type { DollPlacement } from '../claw-simulation.ts';

/** 인형 수마다 물리로 가라앉혀 둔 인형 배치 */
export const MEDIUM_BEANS_PILES: Readonly<
  Record<number, readonly (readonly DollPlacement[])[]>
> = {
  30: [
    [
      {
        id: 'bunny',
        position: { x: 2.103, y: -0.008, z: -0.571 },
        rotation: { x: -0.004, y: 0.01, z: 0.016, w: -1 },
      },
      {
        id: 'frog',
        position: { x: -0.486, y: 0.019, z: 0.629 },
        rotation: { x: 0.15, y: 0.855, z: -0.033, w: -0.496 },
      },
      {
        id: 'cat',
        position: { x: -0.708, y: 0.008, z: -0.779 },
        rotation: { x: 0.099, y: 0.939, z: 0.068, w: -0.321 },
      },
      {
        id: 'octopus',
        position: { x: -0.853, y: 0.029, z: -2.123 },
        rotation: { x: 0.166, y: 0.662, z: 0.067, w: 0.728 },
      },
      {
        id: 'panda',
        position: { x: -2.128, y: 0.018, z: -1.937 },
        rotation: { x: -0.135, y: 0.839, z: 0.067, w: 0.524 },
      },
      {
        id: 'chick',
        position: { x: 0.617, y: 0.025, z: -0.655 },
        rotation: { x: 0.051, y: 0.841, z: 0.16, w: 0.515 },
      },
      {
        id: 'cat',
        position: { x: 0.849, y: 0.012, z: -2.179 },
        rotation: { x: 0.125, y: 0.778, z: 0.039, w: 0.614 },
      },
      {
        id: 'chick',
        position: { x: -3.804, y: 0.118, z: -2.279 },
        rotation: { x: 0.304, y: 0.91, z: -0.118, w: 0.256 },
      },
      {
        id: 'frog',
        position: { x: -3.611, y: 0.019, z: -0.567 },
        rotation: { x: -0.064, y: -0.007, z: 0.137, w: 0.988 },
      },
      {
        id: 'bunny',
        position: { x: 3.701, y: 0.162, z: -2.079 },
        rotation: { x: 0.376, y: 0.289, z: 0.042, w: 0.879 },
      },
      {
        id: 'panda',
        position: { x: -2.013, y: 0.047, z: 1.999 },
        rotation: { x: 0.152, y: 0.933, z: -0.154, w: -0.287 },
      },
      {
        id: 'octopus',
        position: { x: -2.13, y: 0.006, z: 0.76 },
        rotation: { x: 0.017, y: 0.983, z: -0.112, w: -0.144 },
      },
      {
        id: 'frog',
        position: { x: 0.768, y: 0, z: 0.669 },
        rotation: { x: 0.086, y: 0.605, z: 0.012, w: 0.792 },
      },
      {
        id: 'cat',
        position: { x: -3.67, y: 0, z: 0.518 },
        rotation: { x: -0.017, y: 0.09, z: -0.082, w: -0.992 },
      },
      {
        id: 'octopus',
        position: { x: 2.222, y: 0.045, z: -1.971 },
        rotation: { x: -0.022, y: 0.945, z: 0.213, w: 0.248 },
      },
      {
        id: 'bunny',
        position: { x: 3.524, y: 0.053, z: -0.792 },
        rotation: { x: -0.202, y: 0.065, z: -0.105, w: -0.972 },
      },
      {
        id: 'panda',
        position: { x: -3.8, y: 0.014, z: 2.143 },
        rotation: { x: 0.056, y: -0.911, z: -0.127, w: 0.388 },
      },
      {
        id: 'chick',
        position: { x: -0.791, y: 0.007, z: 2.18 },
        rotation: { x: -0.007, y: 0.992, z: 0.113, w: 0.049 },
      },
      {
        id: 'panda',
        position: { x: -2.307, y: 0.007, z: -0.874 },
        rotation: { x: -0.097, y: -0.167, z: -0.063, w: -0.979 },
      },
      {
        id: 'frog',
        position: { x: 0.758, y: 0.025, z: 2.061 },
        rotation: { x: -0.165, y: -0.355, z: 0.033, w: -0.92 },
      },
      {
        id: 'octopus',
        position: { x: 1.65, y: 1.324, z: -0.659 },
        rotation: { x: -0.457, y: 0.646, z: -0.609, w: 0.061 },
      },
      {
        id: 'bunny',
        position: { x: -3.47, y: 1.536, z: -1.035 },
        rotation: { x: 0.861, y: 0.395, z: -0.111, w: -0.301 },
      },
      {
        id: 'chick',
        position: { x: -2.128, y: 1.397, z: -2.305 },
        rotation: { x: 0.7, y: 0.696, z: 0.108, w: -0.119 },
      },
      {
        id: 'cat',
        position: { x: 0.561, y: 1.325, z: -2.006 },
        rotation: { x: -0.666, y: 0.691, z: -0.245, w: 0.134 },
      },
      {
        id: 'frog',
        position: { x: -3.627, y: 2.037, z: 2.206 },
        rotation: { x: 0.881, y: 0.314, z: -0.29, w: 0.204 },
      },
      {
        id: 'chick',
        position: { x: -3.284, y: 1.465, z: 1.411 },
        rotation: { x: 0.892, y: 0.231, z: -0.382, w: 0.066 },
      },
      {
        id: 'cat',
        position: { x: -3.304, y: 1.563, z: -2.487 },
        rotation: { x: -0.507, y: 0.775, z: 0.365, w: 0.096 },
      },
      {
        id: 'bunny',
        position: { x: 3.573, y: 1.688, z: -1.778 },
        rotation: { x: -0.28, y: 0.452, z: -0.708, w: 0.465 },
      },
      {
        id: 'octopus',
        position: { x: -1.9, y: 1.147, z: -0.62 },
        rotation: { x: 0.345, y: -0.214, z: -0.623, w: 0.669 },
      },
      {
        id: 'panda',
        position: { x: 2.472, y: 1.472, z: -1.745 },
        rotation: { x: -0.534, y: 0.286, z: -0.465, w: 0.645 },
      },
    ],
    [
      {
        id: 'panda',
        position: { x: -1.02, y: 0.187, z: 2.116 },
        rotation: { x: -0.406, y: 0.087, z: -0.014, w: 0.91 },
      },
      {
        id: 'octopus',
        position: { x: 3.626, y: 0.027, z: -1.925 },
        rotation: { x: -0.016, y: 0.85, z: 0.174, w: 0.496 },
      },
      {
        id: 'chick',
        position: { x: -3.231, y: 0.046, z: 2.067 },
        rotation: { x: 0.027, y: 0.882, z: 0.213, w: 0.419 },
      },
      {
        id: 'bunny',
        position: { x: 2.382, y: 0.005, z: -2.16 },
        rotation: { x: -0.036, y: 0.918, z: -0.104, w: 0.38 },
      },
      {
        id: 'cat',
        position: { x: 0.613, y: 0.028, z: -0.537 },
        rotation: { x: 0.173, y: 0.981, z: -0.033, w: -0.078 },
      },
      {
        id: 'frog',
        position: { x: 3.494, y: 0.031, z: -0.63 },
        rotation: { x: 0.182, y: 0.956, z: 0.012, w: 0.231 },
      },
      {
        id: 'chick',
        position: { x: 0.851, y: 0.014, z: 0.486 },
        rotation: { x: 0.129, y: 0.76, z: 0.046, w: 0.635 },
      },
      {
        id: 'bunny',
        position: { x: -3.691, y: 0.091, z: 0.64 },
        rotation: { x: 0.152, y: 0.944, z: -0.247, w: 0.16 },
      },
      {
        id: 'octopus',
        position: { x: -3.644, y: -0.007, z: -1.891 },
        rotation: { x: -0.039, y: 0.359, z: 0.018, w: 0.932 },
      },
      {
        id: 'panda',
        position: { x: -2.109, y: 0.06, z: 0.898 },
        rotation: { x: 0.175, y: 0.929, z: -0.166, w: 0.282 },
      },
      {
        id: 'cat',
        position: { x: -1.972, y: 0.052, z: -2.058 },
        rotation: { x: 0.167, y: -0.425, z: 0.153, w: -0.877 },
      },
      {
        id: 'frog',
        position: { x: -3.743, y: -0.008, z: -0.747 },
        rotation: { x: -0.003, y: 0.041, z: -0.017, w: -0.999 },
      },
      {
        id: 'chick',
        position: { x: -0.714, y: 0.057, z: 0.797 },
        rotation: { x: -0.102, y: 0.664, z: -0.213, w: 0.71 },
      },
      {
        id: 'cat',
        position: { x: -2.014, y: 0.221, z: -0.877 },
        rotation: { x: 0.239, y: 0.371, z: 0.369, w: -0.818 },
      },
      {
        id: 'bunny',
        position: { x: -0.689, y: 0.073, z: -0.752 },
        rotation: { x: 0.26, y: 0.851, z: -0.039, w: 0.455 },
      },
      {
        id: 'octopus',
        position: { x: 1.029, y: 0.012, z: 2.223 },
        rotation: { x: -0.086, y: 0.954, z: 0.1, w: 0.269 },
      },
      {
        id: 'frog',
        position: { x: -0.699, y: -0.003, z: -1.864 },
        rotation: { x: 0.04, y: -0.162, z: 0.058, w: 0.984 },
      },
      {
        id: 'panda',
        position: { x: 0.684, y: -0.005, z: -2.2 },
        rotation: { x: -0.026, y: 0.681, z: -0.053, w: 0.73 },
      },
      {
        id: 'octopus',
        position: { x: 2.266, y: 0.015, z: -0.743 },
        rotation: { x: 0.134, y: 0.41, z: 0.044, w: 0.901 },
      },
      {
        id: 'chick',
        position: { x: -2.327, y: 0.027, z: 2.138 },
        rotation: { x: 0.024, y: 0.514, z: 0.172, w: -0.84 },
      },
      {
        id: 'cat',
        position: { x: -2.16, y: 0.894, z: 0.127 },
        rotation: { x: 0.093, y: 0.334, z: -0.865, w: -0.364 },
      },
      {
        id: 'bunny',
        position: { x: -2.37, y: 1.514, z: 1.619 },
        rotation: { x: 0.638, y: 0.596, z: 0.327, w: -0.362 },
      },
      {
        id: 'panda',
        position: { x: -3.785, y: 1.005, z: 1.927 },
        rotation: { x: -0.578, y: 0.184, z: -0.145, w: 0.781 },
      },
      {
        id: 'frog',
        position: { x: -0.117, y: 1.595, z: -1.738 },
        rotation: { x: 0.393, y: 0.516, z: -0.686, w: -0.33 },
      },
      {
        id: 'chick',
        position: { x: 1.711, y: 0.883, z: -2.042 },
        rotation: { x: 0.756, y: -0.271, z: -0.127, w: 0.583 },
      },
      {
        id: 'cat',
        position: { x: 3.435, y: 1.402, z: -1.887 },
        rotation: { x: 0.103, y: 0.682, z: -0.59, w: 0.42 },
      },
      {
        id: 'bunny',
        position: { x: 0.347, y: 1.311, z: 1.118 },
        rotation: { x: -0.456, y: -0.157, z: -0.807, w: -0.34 },
      },
      {
        id: 'frog',
        position: { x: 2.663, y: 1.102, z: -1.965 },
        rotation: { x: -0.481, y: 0.42, z: 0.253, w: -0.727 },
      },
      {
        id: 'octopus',
        position: { x: -3.124, y: 1.146, z: 0.273 },
        rotation: { x: 0.496, y: 0.783, z: 0.063, w: 0.37 },
      },
      {
        id: 'panda',
        position: { x: -0.372, y: 1.601, z: 1.754 },
        rotation: { x: 0.512, y: 0.347, z: 0.591, w: 0.517 },
      },
    ],
    [
      {
        id: 'cat',
        position: { x: 0.807, y: 0.039, z: 0.753 },
        rotation: { x: -0.201, y: 0.372, z: -0.004, w: 0.906 },
      },
      {
        id: 'frog',
        position: { x: 0.658, y: 0.15, z: 2.012 },
        rotation: { x: 0.366, y: 0.628, z: 0.003, w: -0.687 },
      },
      {
        id: 'chick',
        position: { x: -3.461, y: 0.037, z: 2.056 },
        rotation: { x: -0.187, y: 0.481, z: -0.064, w: 0.854 },
      },
      {
        id: 'panda',
        position: { x: -3.584, y: 0.005, z: -2.19 },
        rotation: { x: 0.009, y: 0.957, z: -0.108, w: 0.268 },
      },
      {
        id: 'octopus',
        position: { x: -2.276, y: -0.008, z: -0.746 },
        rotation: { x: 0.002, y: 0.929, z: -0.028, w: -0.369 },
      },
      {
        id: 'bunny',
        position: { x: -2.266, y: 0.041, z: 0.546 },
        rotation: { x: 0.1, y: 0.9, z: -0.178, w: 0.386 },
      },
      {
        id: 'chick',
        position: { x: -2.353, y: 0.208, z: 2.006 },
        rotation: { x: -0.398, y: 0.274, z: -0.154, w: 0.862 },
      },
      {
        id: 'bunny',
        position: { x: -3.459, y: 0.036, z: 0.619 },
        rotation: { x: -0.024, y: 0.359, z: -0.192, w: 0.913 },
      },
      {
        id: 'cat',
        position: { x: -0.745, y: -0.007, z: -2.227 },
        rotation: { x: 0.007, y: 0.991, z: 0.034, w: 0.127 },
      },
      {
        id: 'octopus',
        position: { x: -0.388, y: 0.285, z: 1.818 },
        rotation: { x: 0.476, y: 0.034, z: 0.142, w: -0.867 },
      },
      {
        id: 'frog',
        position: { x: 3.654, y: 0.067, z: -0.623 },
        rotation: { x: -0.249, y: 0.967, z: 0.041, w: -0.031 },
      },
      {
        id: 'panda',
        position: { x: 2.039, y: 0.007, z: -0.681 },
        rotation: { x: -0.075, y: 0.253, z: 0.088, w: -0.961 },
      },
      {
        id: 'bunny',
        position: { x: -0.793, y: 0.06, z: -0.795 },
        rotation: { x: 0.228, y: 0.37, z: 0.073, w: -0.897 },
      },
      {
        id: 'octopus',
        position: { x: 2.032, y: 0.022, z: -2.088 },
        rotation: { x: -0.147, y: 0.533, z: -0.066, w: 0.83 },
      },
      {
        id: 'frog',
        position: { x: -2.085, y: 0.01, z: -2.014 },
        rotation: { x: 0.086, y: 0.441, z: -0.09, w: 0.889 },
      },
      {
        id: 'cat',
        position: { x: 0.885, y: 0.039, z: -0.747 },
        rotation: { x: -0.174, y: 0.979, z: 0.1, w: 0.036 },
      },
      {
        id: 'chick',
        position: { x: -0.6, y: 0.148, z: 0.577 },
        rotation: { x: 0.197, y: 0.888, z: -0.301, w: -0.286 },
      },
      {
        id: 'panda',
        position: { x: 3.651, y: 0.014, z: -2.176 },
        rotation: { x: 0.107, y: 0.589, z: 0.09, w: -0.796 },
      },
      {
        id: 'panda',
        position: { x: -3.695, y: 0.029, z: -0.646 },
        rotation: { x: 0.171, y: 0.942, z: -0.053, w: 0.284 },
      },
      {
        id: 'octopus',
        position: { x: 0.797, y: 0.014, z: -1.955 },
        rotation: { x: 0.138, y: 0.702, z: 0.01, w: 0.698 },
      },
      {
        id: 'frog',
        position: { x: -3.773, y: 1.236, z: 1.85 },
        rotation: { x: -0.402, y: 0.411, z: 0.163, w: -0.802 },
      },
      {
        id: 'cat',
        position: { x: 3.548, y: 1.254, z: -0.796 },
        rotation: { x: -0.173, y: 0.567, z: -0.61, w: 0.527 },
      },
      {
        id: 'chick',
        position: { x: 0.384, y: 1.159, z: 1.794 },
        rotation: { x: -0.712, y: 0.279, z: -0.069, w: -0.64 },
      },
      {
        id: 'bunny',
        position: { x: -2.231, y: 1.232, z: -1.998 },
        rotation: { x: -0.452, y: 0.23, z: 0.381, w: 0.773 },
      },
      {
        id: 'panda',
        position: { x: 2.382, y: 1.087, z: -2.464 },
        rotation: { x: 0.532, y: 0.818, z: 0.013, w: 0.218 },
      },
      {
        id: 'frog',
        position: { x: -1.884, y: 1.264, z: 1.248 },
        rotation: { x: 0.744, y: 0.578, z: -0.297, w: 0.152 },
      },
      {
        id: 'cat',
        position: { x: -1.843, y: 0.979, z: -0.641 },
        rotation: { x: 0.562, y: 0.772, z: 0.155, w: 0.252 },
      },
      {
        id: 'bunny',
        position: { x: 0.617, y: 1.485, z: -1.992 },
        rotation: { x: 0.028, y: 0.328, z: -0.779, w: -0.534 },
      },
      {
        id: 'octopus',
        position: { x: -3.285, y: 1.574, z: 0.868 },
        rotation: { x: -0.544, y: 0.602, z: 0.544, w: 0.214 },
      },
      {
        id: 'chick',
        position: { x: -4.172, y: 1.135, z: -1.877 },
        rotation: { x: 0.444, y: 0.817, z: 0.312, w: 0.194 },
      },
    ],
  ],
  45: [
    [
      {
        id: 'panda',
        position: { x: -0.61, y: 0.029, z: 2.023 },
        rotation: { x: -0.117, y: 0.712, z: -0.133, w: 0.679 },
      },
      {
        id: 'chick',
        position: { x: -2.001, y: -0.005, z: -2.119 },
        rotation: { x: 0.049, y: 0.683, z: 0.033, w: 0.728 },
      },
      {
        id: 'cat',
        position: { x: 0.85, y: 0.03, z: 0.729 },
        rotation: { x: 0.177, y: 0.561, z: -0.038, w: -0.808 },
      },
      {
        id: 'octopus',
        position: { x: -0.723, y: 0.168, z: 0.739 },
        rotation: { x: -0.068, y: 0.256, z: -0.355, w: 0.897 },
      },
      {
        id: 'frog',
        position: { x: 3.525, y: 0.004, z: -0.567 },
        rotation: { x: -0.018, y: 0.178, z: 0.104, w: 0.978 },
      },
      {
        id: 'bunny',
        position: { x: -1.358, y: 0.328, z: 0.517 },
        rotation: { x: 0.338, y: 0.493, z: 0.367, w: 0.713 },
      },
      {
        id: 'panda',
        position: { x: -3.598, y: 0.032, z: -0.871 },
        rotation: { x: -0.157, y: 0.716, z: 0.103, w: 0.672 },
      },
      {
        id: 'frog',
        position: { x: 0.781, y: 0.01, z: -0.813 },
        rotation: { x: -0.002, y: 0.761, z: 0.126, w: 0.636 },
      },
      {
        id: 'bunny',
        position: { x: 2.272, y: 0.048, z: -2.04 },
        rotation: { x: -0.019, y: 0.94, z: 0.217, w: 0.264 },
      },
      {
        id: 'chick',
        position: { x: 3.682, y: 0.048, z: -2.248 },
        rotation: { x: -0.219, y: 0.606, z: -0.013, w: -0.765 },
      },
      {
        id: 'octopus',
        position: { x: -2.045, y: 0.137, z: -0.646 },
        rotation: { x: 0.319, y: 0.795, z: -0.145, w: 0.496 },
      },
      {
        id: 'cat',
        position: { x: -3.836, y: 0.003, z: -2.182 },
        rotation: { x: 0.063, y: 0.904, z: -0.077, w: -0.417 },
      },
      {
        id: 'panda',
        position: { x: -3.779, y: 0.003, z: 0.832 },
        rotation: { x: 0.025, y: 0.947, z: -0.098, w: -0.305 },
      },
      {
        id: 'frog',
        position: { x: -0.73, y: 0.043, z: -0.619 },
        rotation: { x: 0.185, y: 0.806, z: 0.101, w: -0.553 },
      },
      {
        id: 'cat',
        position: { x: 2.175, y: 0.011, z: -0.747 },
        rotation: { x: 0.071, y: 0.846, z: 0.108, w: 0.518 },
      },
      {
        id: 'bunny',
        position: { x: 0.73, y: 0.03, z: -2.11 },
        rotation: { x: 0.164, y: 0.811, z: 0.075, w: 0.557 },
      },
      {
        id: 'chick',
        position: { x: 0.524, y: -0.005, z: 2.341 },
        rotation: { x: -0.036, y: 0.265, z: 0.046, w: 0.962 },
      },
      {
        id: 'octopus',
        position: { x: -0.872, y: 0.03, z: -2.031 },
        rotation: { x: -0.076, y: 0.541, z: 0.163, w: -0.822 },
      },
      {
        id: 'bunny',
        position: { x: -2.073, y: 0.134, z: 2.345 },
        rotation: { x: 0.105, y: 0.404, z: -0.33, w: 0.846 },
      },
      {
        id: 'frog',
        position: { x: -3.197, y: 0.034, z: 2.465 },
        rotation: { x: 0.19, y: 0.579, z: -0.025, w: -0.792 },
      },
      {
        id: 'octopus',
        position: { x: 3.389, y: 0.995, z: -1.28 },
        rotation: { x: 0.086, y: 0.2, z: 0.378, w: -0.9 },
      },
      {
        id: 'cat',
        position: { x: -3.998, y: 1.253, z: -2.183 },
        rotation: { x: 0.346, y: 0.802, z: 0.003, w: 0.487 },
      },
      {
        id: 'panda',
        position: { x: -1.676, y: 1.096, z: -2.515 },
        rotation: { x: 0.045, y: -0.427, z: -0.34, w: 0.837 },
      },
      {
        id: 'chick',
        position: { x: 2.683, y: 1.201, z: -0.149 },
        rotation: { x: -0.275, y: -0.768, z: 0.293, w: 0.499 },
      },
      {
        id: 'octopus',
        position: { x: 1.236, y: 1.137, z: -1.9 },
        rotation: { x: 0.208, y: 0.866, z: -0.434, w: 0.137 },
      },
      {
        id: 'bunny',
        position: { x: -0.963, y: 1.688, z: -0.493 },
        rotation: { x: -0.574, y: 0.427, z: 0.618, w: -0.326 },
      },
      {
        id: 'frog',
        position: { x: 1.836, y: 1.347, z: -0.658 },
        rotation: { x: -0.426, y: 0.728, z: -0.536, w: 0.043 },
      },
      {
        id: 'cat',
        position: { x: -1.984, y: 1.945, z: 0.746 },
        rotation: { x: -0.959, y: 0.116, z: 0.118, w: 0.231 },
      },
      {
        id: 'panda',
        position: { x: -1.906, y: 1.691, z: 2.569 },
        rotation: { x: -0.339, y: 0.505, z: -0.725, w: -0.324 },
      },
      {
        id: 'chick',
        position: { x: 2.322, y: 1.101, z: -2.117 },
        rotation: { x: -0.249, y: -0.167, z: -0.34, w: 0.891 },
      },
      {
        id: 'panda',
        position: { x: -3.246, y: 1.351, z: -1.117 },
        rotation: { x: 0.523, y: 0.089, z: 0.717, w: -0.452 },
      },
      {
        id: 'octopus',
        position: { x: 0.607, y: 1.349, z: 2.661 },
        rotation: { x: -0.014, y: 0.648, z: -0.478, w: 0.593 },
      },
      {
        id: 'bunny',
        position: { x: -3.473, y: 1.692, z: 2.744 },
        rotation: { x: -0.395, y: 0.58, z: -0.708, w: -0.081 },
      },
      {
        id: 'chick',
        position: { x: -0.567, y: 1.227, z: 1.967 },
        rotation: { x: 0.32, y: 0.893, z: 0.314, w: 0.034 },
      },
      {
        id: 'cat',
        position: { x: -0.456, y: 1.128, z: -1.991 },
        rotation: { x: -0.413, y: -0.179, z: -0.366, w: 0.815 },
      },
      {
        id: 'frog',
        position: { x: -3.438, y: 1.349, z: 0.897 },
        rotation: { x: 0.549, y: 0.64, z: 0.538, w: -0.006 },
      },
      {
        id: 'panda',
        position: { x: -2.784, y: 0.693, z: 0.208 },
        rotation: { x: -0.36, y: 0.113, z: 0.212, w: 0.901 },
      },
      {
        id: 'cat',
        position: { x: -2.34, y: 1.213, z: -2.577 },
        rotation: { x: -0.229, y: 0.908, z: 0.166, w: -0.309 },
      },
      {
        id: 'bunny',
        position: { x: -4.001, y: 2.173, z: 0.843 },
        rotation: { x: -0.894, y: -0.111, z: -0.256, w: 0.351 },
      },
      {
        id: 'octopus',
        position: { x: -1.487, y: 2.09, z: 1.802 },
        rotation: { x: 0.79, y: 0.105, z: 0.585, w: -0.148 },
      },
      {
        id: 'chick',
        position: { x: -4.251, y: 1.519, z: -1.08 },
        rotation: { x: 0.289, y: 0.762, z: 0.473, w: -0.336 },
      },
      {
        id: 'frog',
        position: { x: 0.036, y: 2.073, z: -1.093 },
        rotation: { x: 0.375, y: -0.03, z: 0.925, w: -0.049 },
      },
      {
        id: 'frog',
        position: { x: 2.468, y: 2.533, z: -1.44 },
        rotation: { x: -0.163, y: -0.146, z: 0.811, w: -0.543 },
      },
      {
        id: 'panda',
        position: { x: -2.68, y: 1.784, z: -0.772 },
        rotation: { x: -0.764, y: -0.625, z: 0.043, w: -0.153 },
      },
      {
        id: 'octopus',
        position: { x: 3.356, y: 2.325, z: -2.439 },
        rotation: { x: 0.836, y: 0.443, z: 0.32, w: -0.044 },
      },
    ],
    [
      {
        id: 'bunny',
        position: { x: -1.073, y: -0.006, z: 2.205 },
        rotation: { x: 0.047, y: -0.066, z: 0.025, w: 0.996 },
      },
      {
        id: 'panda',
        position: { x: 0.831, y: 0.001, z: -1.997 },
        rotation: { x: -0.052, y: 0.696, z: 0.074, w: -0.713 },
      },
      {
        id: 'chick',
        position: { x: 3.618, y: 0.007, z: -2.21 },
        rotation: { x: -0.1, y: 0.939, z: -0.058, w: 0.324 },
      },
      {
        id: 'octopus',
        position: { x: 2.433, y: 0.253, z: -2.414 },
        rotation: { x: 0.206, y: -0.611, z: -0.422, w: -0.638 },
      },
      {
        id: 'frog',
        position: { x: -0.722, y: 0.046, z: -0.589 },
        rotation: { x: 0.14, y: 0.338, z: -0.162, w: 0.917 },
      },
      {
        id: 'cat',
        position: { x: -1.742, y: 0.173, z: -0.876 },
        rotation: { x: -0.037, y: 0.914, z: 0.39, w: -0.104 },
      },
      {
        id: 'octopus',
        position: { x: -3.717, y: 0.039, z: 2.098 },
        rotation: { x: 0.166, y: 0.892, z: 0.114, w: 0.406 },
      },
      {
        id: 'panda',
        position: { x: -0.803, y: 0.047, z: -1.887 },
        rotation: { x: 0.089, y: 0.215, z: 0.199, w: 0.952 },
      },
      {
        id: 'frog',
        position: { x: -2.118, y: -0.005, z: 0.588 },
        rotation: { x: -0.056, y: 0.318, z: 0.007, w: -0.946 },
      },
      {
        id: 'chick',
        position: { x: 2.01, y: 0.008, z: -0.653 },
        rotation: { x: -0.098, y: 0.346, z: -0.067, w: -0.931 },
      },
      {
        id: 'bunny',
        position: { x: -3.294, y: 0.209, z: -0.793 },
        rotation: { x: 0.258, y: 0.704, z: -0.341, w: 0.566 },
      },
      {
        id: 'cat',
        position: { x: 0.255, y: 0.271, z: 2.219 },
        rotation: { x: -0.468, y: 0.094, z: 0.127, w: 0.87 },
      },
      {
        id: 'chick',
        position: { x: -3.491, y: 0.063, z: -2.252 },
        rotation: { x: 0.224, y: 0.835, z: 0.103, w: -0.491 },
      },
      {
        id: 'octopus',
        position: { x: -0.556, y: 0.024, z: 0.533 },
        rotation: { x: -0.061, y: 0.762, z: 0.154, w: -0.626 },
      },
      {
        id: 'frog',
        position: { x: 0.973, y: 0.014, z: 0.734 },
        rotation: { x: -0.131, y: 0.694, z: -0.044, w: 0.706 },
      },
      {
        id: 'bunny',
        position: { x: -2.066, y: 0.037, z: -2.089 },
        rotation: { x: 0.107, y: 0.905, z: -0.164, w: -0.378 },
      },
      {
        id: 'cat',
        position: { x: -4.151, y: 0.2, z: 0.365 },
        rotation: { x: 0.408, y: 0.708, z: -0.01, w: -0.576 },
      },
      {
        id: 'panda',
        position: { x: 3.318, y: 0.353, z: -0.986 },
        rotation: { x: -0.502, y: 0.44, z: 0.229, w: 0.709 },
      },
      {
        id: 'chick',
        position: { x: -2.194, y: 0.034, z: 2.139 },
        rotation: { x: -0.145, y: 0.181, z: -0.124, w: -0.965 },
      },
      {
        id: 'panda',
        position: { x: 0.786, y: 0.004, z: -0.749 },
        rotation: { x: 0.039, y: 0.38, z: 0.096, w: 0.919 },
      },
      {
        id: 'cat',
        position: { x: 3.578, y: 1.215, z: -2.519 },
        rotation: { x: 0.253, y: 0.906, z: 0.1, w: 0.324 },
      },
      {
        id: 'octopus',
        position: { x: 4.223, y: 1.01, z: -0.565 },
        rotation: { x: -0.301, y: 0.121, z: 0.875, w: 0.359 },
      },
      {
        id: 'frog',
        position: { x: -3.78, y: 1.756, z: 0.234 },
        rotation: { x: 0.586, y: 0.59, z: 0.554, w: 0.04 },
      },
      {
        id: 'bunny',
        position: { x: -3.427, y: 1.635, z: -1.208 },
        rotation: { x: -0.379, y: 0.103, z: -0.857, w: -0.334 },
      },
      {
        id: 'cat',
        position: { x: -3.364, y: 1.366, z: -1.974 },
        rotation: { x: -0.499, y: 0.384, z: 0.253, w: 0.734 },
      },
      {
        id: 'panda',
        position: { x: -1.236, y: 0.754, z: 0.891 },
        rotation: { x: 0.271, y: 0.426, z: 0.229, w: 0.832 },
      },
      {
        id: 'frog',
        position: { x: 2.313, y: 1.923, z: -1.964 },
        rotation: { x: 0.439, y: 0.087, z: 0.826, w: -0.342 },
      },
      {
        id: 'octopus',
        position: { x: -0.987, y: 0.881, z: 0.238 },
        rotation: { x: -0.042, y: 0.874, z: -0.175, w: -0.452 },
      },
      {
        id: 'bunny',
        position: { x: -3.755, y: 1.178, z: 2.161 },
        rotation: { x: -0.141, y: 0.886, z: -0.341, w: 0.281 },
      },
      {
        id: 'chick',
        position: { x: 0.347, y: 0.735, z: -1.496 },
        rotation: { x: 0.117, y: -0.02, z: 0.307, w: 0.944 },
      },
      {
        id: 'bunny',
        position: { x: -1.821, y: 1.039, z: 2.084 },
        rotation: { x: -0.133, y: 0.446, z: 0.154, w: -0.872 },
      },
      {
        id: 'panda',
        position: { x: 0.407, y: 1.081, z: 1.609 },
        rotation: { x: -0.054, y: 0.784, z: -0.369, w: 0.497 },
      },
      {
        id: 'octopus',
        position: { x: -2.781, y: 1.185, z: 1.917 },
        rotation: { x: 0.358, y: 0.799, z: -0.455, w: -0.161 },
      },
      {
        id: 'cat',
        position: { x: -2.035, y: 1.692, z: -1.931 },
        rotation: { x: -0.116, y: 0.379, z: 0.835, w: 0.383 },
      },
      {
        id: 'chick',
        position: { x: 1.689, y: 1.675, z: -1.916 },
        rotation: { x: -0.885, y: 0.046, z: -0.026, w: -0.463 },
      },
      {
        id: 'frog',
        position: { x: -1.691, y: 1.028, z: -1.237 },
        rotation: { x: 0.317, y: 0.862, z: -0.01, w: 0.395 },
      },
      {
        id: 'octopus',
        position: { x: 0.315, y: 1.103, z: -2.376 },
        rotation: { x: 0.191, y: 0.961, z: 0.015, w: 0.198 },
      },
      {
        id: 'chick',
        position: { x: -2.163, y: 1.827, z: -0.357 },
        rotation: { x: -0.706, y: 0.08, z: -0.596, w: -0.375 },
      },
      {
        id: 'frog',
        position: { x: -2.274, y: 2.438, z: 1.009 },
        rotation: { x: 0.481, y: -0.057, z: 0.735, w: -0.475 },
      },
      {
        id: 'bunny',
        position: { x: -0.425, y: 2.111, z: -2.206 },
        rotation: { x: 0.633, y: -0.118, z: -0.733, w: -0.217 },
      },
      {
        id: 'panda',
        position: { x: -0.24, y: 1.87, z: 2.754 },
        rotation: { x: 0.537, y: 0.256, z: -0.717, w: -0.364 },
      },
      {
        id: 'cat',
        position: { x: 4.123, y: 2.085, z: -0.936 },
        rotation: { x: -0.926, y: 0.327, z: -0.12, w: 0.147 },
      },
      {
        id: 'bunny',
        position: { x: 1.309, y: 0.892, z: 1.935 },
        rotation: { x: 0.468, y: -0.809, z: -0.243, w: 0.261 },
      },
      {
        id: 'panda',
        position: { x: -2.697, y: 2.639, z: 2.028 },
        rotation: { x: 0.86, y: -0.219, z: -0.428, w: 0.17 },
      },
      {
        id: 'chick',
        position: { x: 0.897, y: 1.125, z: -0.569 },
        rotation: { x: 0.001, y: 0.535, z: 0.279, w: -0.798 },
      },
    ],
    [
      {
        id: 'octopus',
        position: { x: 2.228, y: 0.18, z: -1.648 },
        rotation: { x: 0.281, y: 0.695, z: 0.282, w: -0.598 },
      },
      {
        id: 'cat',
        position: { x: -3.548, y: 0.075, z: -2.127 },
        rotation: { x: -0.205, y: 0.211, z: -0.168, w: -0.941 },
      },
      {
        id: 'panda',
        position: { x: 0.86, y: 0.019, z: 2.025 },
        rotation: { x: 0.155, y: 0.289, z: -0.007, w: -0.945 },
      },
      {
        id: 'chick',
        position: { x: -2.18, y: 0.173, z: -2.018 },
        rotation: { x: -0.247, y: 0.836, z: 0.304, w: 0.385 },
      },
      {
        id: 'frog',
        position: { x: 3.984, y: 0.059, z: -1.048 },
        rotation: { x: -0.031, y: -0.051, z: -0.237, w: -0.97 },
      },
      {
        id: 'bunny',
        position: { x: -0.607, y: 0.137, z: 2.039 },
        rotation: { x: 0.328, y: 0.743, z: -0.124, w: 0.57 },
      },
      {
        id: 'octopus',
        position: { x: 3.55, y: 0.043, z: -2.236 },
        rotation: { x: 0.199, y: 0.978, z: -0.062, w: -0.024 },
      },
      {
        id: 'bunny',
        position: { x: 0.664, y: 0.009, z: 0.65 },
        rotation: { x: -0.093, y: 0.947, z: 0.079, w: 0.298 },
      },
      {
        id: 'panda',
        position: { x: -3.731, y: 0.065, z: 0.675 },
        rotation: { x: 0.04, y: 0.879, z: -0.245, w: -0.406 },
      },
      {
        id: 'chick',
        position: { x: 0.687, y: -0.003, z: -0.601 },
        rotation: { x: 0.053, y: 0.724, z: 0.043, w: 0.687 },
      },
      {
        id: 'frog',
        position: { x: -2.172, y: 0.026, z: -0.678 },
        rotation: { x: -0.049, y: 0.006, z: -0.164, w: 0.985 },
      },
      {
        id: 'cat',
        position: { x: -0.657, y: 0.012, z: 0.788 },
        rotation: { x: 0.028, y: 0.978, z: 0.131, w: 0.162 },
      },
      {
        id: 'frog',
        position: { x: -0.51, y: 0.166, z: -0.797 },
        rotation: { x: 0.379, y: 0.109, z: 0.055, w: 0.917 },
      },
      {
        id: 'cat',
        position: { x: 2.029, y: 0.05, z: -0.817 },
        rotation: { x: 0.119, y: 0.511, z: 0.188, w: 0.83 },
      },
      {
        id: 'chick',
        position: { x: -2.245, y: 0.349, z: 1.642 },
        rotation: { x: 0.255, y: 0.672, z: -0.485, w: 0.498 },
      },
      {
        id: 'bunny',
        position: { x: 1.437, y: 0.186, z: -2.709 },
        rotation: { x: 0.293, y: 0.565, z: 0.243, w: 0.732 },
      },
      {
        id: 'octopus',
        position: { x: -3.017, y: 0.281, z: 1.936 },
        rotation: { x: -0.235, y: 0.666, z: -0.401, w: 0.583 },
      },
      {
        id: 'panda',
        position: { x: -2.104, y: 0.147, z: 0.501 },
        rotation: { x: -0.076, y: 0.498, z: -0.354, w: -0.788 },
      },
      {
        id: 'bunny',
        position: { x: -0.77, y: 0.082, z: -2.033 },
        rotation: { x: -0.242, y: 0.889, z: 0.135, w: 0.364 },
      },
      {
        id: 'cat',
        position: { x: -3.671, y: 0.168, z: -0.76 },
        rotation: { x: 0.106, y: 0.466, z: -0.37, w: 0.797 },
      },
      {
        id: 'frog',
        position: { x: 1.074, y: 1.753, z: -2.116 },
        rotation: { x: -0.694, y: 0.464, z: -0.53, w: -0.151 },
      },
      {
        id: 'octopus',
        position: { x: -3.681, y: 1.193, z: 0.134 },
        rotation: { x: -0.123, y: 0.101, z: -0.499, w: 0.852 },
      },
      {
        id: 'chick',
        position: { x: 1.085, y: 1.196, z: 2.209 },
        rotation: { x: -0.151, y: 0.566, z: 0.294, w: 0.755 },
      },
      {
        id: 'panda',
        position: { x: -0.535, y: 1.134, z: -1.281 },
        rotation: { x: 0.61, y: 0.237, z: 0.595, w: -0.467 },
      },
      {
        id: 'octopus',
        position: { x: 2.407, y: 1.911, z: -1.994 },
        rotation: { x: -0.026, y: 0.286, z: -0.949, w: -0.127 },
      },
      {
        id: 'chick',
        position: { x: -2.214, y: 1.723, z: -1.958 },
        rotation: { x: 0.312, y: 0.434, z: -0.824, w: 0.188 },
      },
      {
        id: 'bunny',
        position: { x: -2.658, y: 1.317, z: 0.584 },
        rotation: { x: -0.401, y: 0.155, z: 0.35, w: -0.832 },
      },
      {
        id: 'frog',
        position: { x: -1.746, y: 1.459, z: 2.255 },
        rotation: { x: 0.836, y: 0.541, z: 0.091, w: 0 },
      },
      {
        id: 'panda',
        position: { x: 4.01, y: 1.39, z: -1.053 },
        rotation: { x: -0.477, y: 0.595, z: 0.192, w: -0.618 },
      },
      {
        id: 'cat',
        position: { x: 0.509, y: 1.093, z: 1.44 },
        rotation: { x: -0.401, y: 0.894, z: -0.163, w: -0.116 },
      },
      {
        id: 'panda',
        position: { x: 2.102, y: 1.424, z: -0.664 },
        rotation: { x: 0.585, y: 0.52, z: 0.37, w: -0.5 },
      },
      {
        id: 'chick',
        position: { x: 3.656, y: 1.476, z: -2.226 },
        rotation: { x: 0.548, y: 0.209, z: 0.414, w: 0.696 },
      },
      {
        id: 'cat',
        position: { x: -1.122, y: 1.026, z: -0.327 },
        rotation: { x: 0.232, y: 0.455, z: 0.633, w: 0.581 },
      },
      {
        id: 'octopus',
        position: { x: -2.637, y: 0.928, z: -1.044 },
        rotation: { x: 0.057, y: 0.915, z: -0.04, w: -0.397 },
      },
      {
        id: 'frog',
        position: { x: -3.656, y: 1.665, z: -2.052 },
        rotation: { x: 0.735, y: 0.397, z: 0.32, w: -0.447 },
      },
      {
        id: 'bunny',
        position: { x: -4.384, y: 1.488, z: 1.209 },
        rotation: { x: 0.51, y: 0.31, z: -0.582, w: 0.552 },
      },
      {
        id: 'panda',
        position: { x: -0.847, y: 1.937, z: 1.9 },
        rotation: { x: 0.049, y: 0.488, z: 0.601, w: -0.632 },
      },
      {
        id: 'bunny',
        position: { x: -3.498, y: 0.937, z: 2.686 },
        rotation: { x: -0.247, y: 0.42, z: -0.857, w: -0.169 },
      },
      {
        id: 'octopus',
        position: { x: 3.435, y: 2.404, z: -0.167 },
        rotation: { x: -0.2, y: 0.704, z: -0.581, w: -0.357 },
      },
      {
        id: 'frog',
        position: { x: 1.414, y: 0.77, z: -0.987 },
        rotation: { x: -0.016, y: 0.902, z: -0.313, w: -0.295 },
      },
      {
        id: 'cat',
        position: { x: -2.47, y: 2.775, z: -1.5 },
        rotation: { x: -0.881, y: -0.171, z: 0.267, w: 0.35 },
      },
      {
        id: 'chick',
        position: { x: -1.986, y: 0.967, z: 2.547 },
        rotation: { x: 0.172, y: -0.761, z: 0.409, w: 0.472 },
      },
      {
        id: 'frog',
        position: { x: -4.222, y: 1.654, z: -1.644 },
        rotation: { x: -0.707, y: -0.591, z: -0.287, w: -0.261 },
      },
      {
        id: 'bunny',
        position: { x: -0.604, y: 1.51, z: -1.244 },
        rotation: { x: -0.634, y: 0.576, z: 0.489, w: 0.162 },
      },
      {
        id: 'panda',
        position: { x: 0.48, y: 1.922, z: 0.03 },
        rotation: { x: -0.902, y: -0.425, z: -0.026, w: -0.076 },
      },
    ],
  ],
  60: [
    [
      {
        id: 'bunny',
        position: { x: 0.902, y: -0.005, z: 2.132 },
        rotation: { x: 0.058, y: 0.366, z: -0.01, w: -0.929 },
      },
      {
        id: 'cat',
        position: { x: 0.91, y: -0.004, z: -2.133 },
        rotation: { x: -0.035, y: 0.708, z: 0.057, w: 0.703 },
      },
      {
        id: 'frog',
        position: { x: -0.828, y: 0.001, z: 0.617 },
        rotation: { x: 0.094, y: 0.931, z: 0.009, w: 0.353 },
      },
      {
        id: 'panda',
        position: { x: -2.067, y: 0.022, z: -2.104 },
        rotation: { x: 0.07, y: 0.862, z: -0.145, w: -0.48 },
      },
      {
        id: 'octopus',
        position: { x: 0.534, y: 0.067, z: -0.505 },
        rotation: { x: 0.224, y: 0.955, z: 0.116, w: 0.157 },
      },
      {
        id: 'chick',
        position: { x: 3.709, y: 0.024, z: -2.155 },
        rotation: { x: 0.017, y: 0.913, z: 0.167, w: -0.373 },
      },
      {
        id: 'octopus',
        position: { x: -2.037, y: 0.021, z: 0.736 },
        rotation: { x: 0.043, y: 0.985, z: -0.155, w: -0.055 },
      },
      {
        id: 'cat',
        position: { x: -0.731, y: 0.02, z: -0.617 },
        rotation: { x: 0.143, y: 0.952, z: 0.065, w: 0.263 },
      },
      {
        id: 'frog',
        position: { x: 2.161, y: 0.027, z: -1.98 },
        rotation: { x: 0.115, y: 0.034, z: 0.132, w: 0.984 },
      },
      {
        id: 'panda',
        position: { x: -3.574, y: 0.059, z: 1.936 },
        rotation: { x: -0.218, y: 0.401, z: -0.097, w: -0.884 },
      },
      {
        id: 'bunny',
        position: { x: 0.701, y: 0.038, z: 0.87 },
        rotation: { x: 0.182, y: 0.85, z: 0.084, w: -0.486 },
      },
      {
        id: 'chick',
        position: { x: -2.386, y: 0.054, z: 2.099 },
        rotation: { x: -0.201, y: 0.237, z: -0.109, w: -0.944 },
      },
      {
        id: 'panda',
        position: { x: -3.947, y: 0.152, z: 0.587 },
        rotation: { x: 0.367, y: 0.396, z: -0.025, w: -0.841 },
      },
      {
        id: 'frog',
        position: { x: -2.254, y: 0.019, z: -0.612 },
        rotation: { x: -0.083, y: -0.061, z: -0.129, w: 0.986 },
      },
      {
        id: 'cat',
        position: { x: 2.269, y: 0.111, z: -0.583 },
        rotation: { x: -0.29, y: 0.94, z: -0.12, w: -0.133 },
      },
      {
        id: 'octopus',
        position: { x: -3.474, y: 0.075, z: -1.843 },
        rotation: { x: 0.16, y: 0.945, z: -0.212, w: 0.19 },
      },
      {
        id: 'bunny',
        position: { x: -0.888, y: 0.15, z: -2.018 },
        rotation: { x: 0.187, y: 0.931, z: 0.315, w: 0.016 },
      },
      {
        id: 'chick',
        position: { x: -3.463, y: 0.003, z: -0.836 },
        rotation: { x: -0.04, y: -0.061, z: -0.092, w: 0.993 },
      },
      {
        id: 'frog',
        position: { x: -0.664, y: 0.118, z: 1.75 },
        rotation: { x: 0.298, y: 0.734, z: -0.134, w: 0.595 },
      },
      {
        id: 'chick',
        position: { x: 3.476, y: 0.003, z: -0.795 },
        rotation: { x: 0.069, y: 0.832, z: 0.071, w: 0.546 },
      },
      {
        id: 'octopus',
        position: { x: 0.403, y: 1.2, z: 1.731 },
        rotation: { x: -0.441, y: 0.707, z: -0.326, w: 0.446 },
      },
      {
        id: 'cat',
        position: { x: -3.4, y: 1.045, z: -0.017 },
        rotation: { x: 0.612, y: 0.791, z: 0.015, w: -0.013 },
      },
      {
        id: 'panda',
        position: { x: 3.519, y: 1.254, z: -1.87 },
        rotation: { x: 0.192, y: 0.649, z: -0.39, w: -0.625 },
      },
      {
        id: 'bunny',
        position: { x: -3.486, y: 1.152, z: -1.009 },
        rotation: { x: 0.156, y: -0.402, z: -0.245, w: -0.868 },
      },
      {
        id: 'chick',
        position: { x: -2.254, y: 1.215, z: -2.536 },
        rotation: { x: 0.207, y: -0.007, z: 0.356, w: 0.911 },
      },
      {
        id: 'panda',
        position: { x: 2.389, y: 1.541, z: -0.33 },
        rotation: { x: 0.121, y: 0.643, z: -0.715, w: 0.245 },
      },
      {
        id: 'cat',
        position: { x: -4.313, y: 1.517, z: 1.388 },
        rotation: { x: 0.801, y: 0.548, z: -0.226, w: -0.084 },
      },
      {
        id: 'bunny',
        position: { x: 3.764, y: 1.147, z: -0.814 },
        rotation: { x: 0.352, y: 0.327, z: -0.103, w: -0.871 },
      },
      {
        id: 'octopus',
        position: { x: -1.817, y: 1.117, z: -0.785 },
        rotation: { x: -0.375, y: -0.327, z: -0.224, w: 0.838 },
      },
      {
        id: 'frog',
        position: { x: -1.664, y: 1.312, z: 0.615 },
        rotation: { x: -0.43, y: 0.191, z: -0.416, w: 0.778 },
      },
      {
        id: 'octopus',
        position: { x: 2.205, y: 1.337, z: -1.803 },
        rotation: { x: -0.218, y: 0.778, z: -0.443, w: 0.389 },
      },
      {
        id: 'frog',
        position: { x: 0.905, y: 1.375, z: 1.851 },
        rotation: { x: 0.056, y: 0.807, z: 0.455, w: 0.371 },
      },
      {
        id: 'panda',
        position: { x: -3.265, y: 1.372, z: -2.193 },
        rotation: { x: -0.236, y: 0.456, z: -0.517, w: -0.685 },
      },
      {
        id: 'bunny',
        position: { x: -2.524, y: 1.219, z: 1.89 },
        rotation: { x: 0.09, y: 0.579, z: -0.653, w: 0.48 },
      },
      {
        id: 'chick',
        position: { x: -0.281, y: 1.018, z: -1.407 },
        rotation: { x: -0.196, y: 0.442, z: 0.101, w: -0.869 },
      },
      {
        id: 'cat',
        position: { x: 0.584, y: 1.125, z: -1.686 },
        rotation: { x: 0.426, y: 0.791, z: 0.368, w: 0.241 },
      },
      {
        id: 'octopus',
        position: { x: -3.625, y: 2.602, z: -1.696 },
        rotation: { x: 0.697, y: 0.661, z: 0.139, w: 0.243 },
      },
      {
        id: 'chick',
        position: { x: -2.168, y: 2.773, z: -1.714 },
        rotation: { x: 0.345, y: 0.035, z: 0.871, w: -0.349 },
      },
      {
        id: 'panda',
        position: { x: 0.852, y: 1.805, z: 0.814 },
        rotation: { x: -0.817, y: -0.095, z: 0.1, w: 0.56 },
      },
      {
        id: 'frog',
        position: { x: 1.342, y: 2.351, z: -2.013 },
        rotation: { x: -0.624, y: -0.02, z: 0.699, w: 0.349 },
      },
      {
        id: 'bunny',
        position: { x: 1.82, y: 2.503, z: -0.45 },
        rotation: { x: -0.931, y: 0.18, z: -0.314, w: 0.044 },
      },
      {
        id: 'cat',
        position: { x: -2.41, y: 2.057, z: -1.261 },
        rotation: { x: -0.841, y: 0.239, z: 0.485, w: -0.003 },
      },
      {
        id: 'cat',
        position: { x: -0.907, y: 1.076, z: 1.575 },
        rotation: { x: -0.257, y: 0.421, z: -0.066, w: 0.867 },
      },
      {
        id: 'panda',
        position: { x: -3.274, y: 1.888, z: 2.087 },
        rotation: { x: 0.478, y: -0.176, z: 0.625, w: 0.592 },
      },
      {
        id: 'bunny',
        position: { x: 3.058, y: 2.184, z: -1.01 },
        rotation: { x: -0.379, y: -0.823, z: -0.345, w: -0.244 },
      },
      {
        id: 'octopus',
        position: { x: -3.573, y: 2.451, z: -1.866 },
        rotation: { x: 0.482, y: -0.538, z: 0.083, w: -0.686 },
      },
      {
        id: 'frog',
        position: { x: -0.96, y: 1.875, z: -2.543 },
        rotation: { x: -0.937, y: 0.232, z: -0.114, w: -0.233 },
      },
      {
        id: 'chick',
        position: { x: -1.384, y: 0.189, z: 2.295 },
        rotation: { x: -0.017, y: -0.929, z: -0.001, w: -0.371 },
      },
      {
        id: 'bunny',
        position: { x: 3.067, y: 2.867, z: -1.978 },
        rotation: { x: 0.015, y: 0.324, z: 0.918, w: 0.227 },
      },
      {
        id: 'panda',
        position: { x: -0.402, y: 1.762, z: -2.533 },
        rotation: { x: -0.908, y: -0.341, z: 0.079, w: -0.233 },
      },
      {
        id: 'octopus',
        position: { x: -2.317, y: 1.823, z: 0.721 },
        rotation: { x: -0.617, y: 0.715, z: -0.087, w: -0.316 },
      },
      {
        id: 'cat',
        position: { x: 0.01, y: 2.377, z: 0.006 },
        rotation: { x: -0.7, y: 0.19, z: 0.671, w: 0.153 },
      },
      {
        id: 'chick',
        position: { x: -0.208, y: 1.927, z: 1.827 },
        rotation: { x: 0.826, y: -0.323, z: -0.194, w: 0.419 },
      },
      {
        id: 'frog',
        position: { x: -2.75, y: 2.499, z: 0.001 },
        rotation: { x: 0.715, y: 0.512, z: -0.472, w: 0.073 },
      },
      {
        id: 'bunny',
        position: { x: 1.278, y: 2.627, z: 0.756 },
        rotation: { x: 0.665, y: -0.017, z: 0.51, w: 0.544 },
      },
      {
        id: 'octopus',
        position: { x: 1.119, y: 2.363, z: -1.694 },
        rotation: { x: 0.445, y: 0.637, z: -0.254, w: 0.576 },
      },
      {
        id: 'chick',
        position: { x: -1.841, y: 2.576, z: 0.331 },
        rotation: { x: 0.271, y: 0.545, z: 0.785, w: 0.114 },
      },
      {
        id: 'panda',
        position: { x: -3.4, y: 2.091, z: 0.554 },
        rotation: { x: -0.776, y: 0.304, z: 0.213, w: 0.51 },
      },
      {
        id: 'octopus',
        position: { x: 4.265, y: 3.094, z: -2.215 },
        rotation: { x: 0.85, y: -0.39, z: -0.32, w: -0.15 },
      },
      {
        id: 'frog',
        position: { x: -2.243, y: 1.718, z: 1.926 },
        rotation: { x: -0.257, y: 0.762, z: 0.521, w: 0.285 },
      },
    ],
    [
      {
        id: 'frog',
        position: { x: -1.856, y: 0.167, z: 0.745 },
        rotation: { x: 0.375, y: 0.454, z: -0.084, w: 0.804 },
      },
      {
        id: 'octopus',
        position: { x: -3.649, y: 0, z: -0.515 },
        rotation: { x: 0.008, y: 0.492, z: 0.087, w: 0.866 },
      },
      {
        id: 'panda',
        position: { x: 0.749, y: 0.004, z: 0.674 },
        rotation: { x: 0.102, y: 0.92, z: 0.014, w: 0.378 },
      },
      {
        id: 'chick',
        position: { x: 0.435, y: 0.142, z: -0.521 },
        rotation: { x: -0.154, y: -0.244, z: 0.32, w: -0.902 },
      },
      {
        id: 'cat',
        position: { x: -0.232, y: 0.21, z: 0.568 },
        rotation: { x: -0.073, y: 0.899, z: 0.423, w: 0.091 },
      },
      {
        id: 'bunny',
        position: { x: 2.27, y: 0.169, z: -1.058 },
        rotation: { x: -0.324, y: 0.873, z: -0.21, w: -0.297 },
      },
      {
        id: 'bunny',
        position: { x: -0.849, y: -0.001, z: 2.18 },
        rotation: { x: 0.065, y: 0.988, z: 0.053, w: 0.131 },
      },
      {
        id: 'panda',
        position: { x: -3.839, y: 0.045, z: 0.959 },
        rotation: { x: 0.111, y: -0.355, z: 0.181, w: -0.911 },
      },
      {
        id: 'chick',
        position: { x: 0.934, y: 0.129, z: -1.853 },
        rotation: { x: -0.291, y: 0.531, z: -0.178, w: -0.775 },
      },
      {
        id: 'frog',
        position: { x: 3.596, y: -0.008, z: -0.605 },
        rotation: { x: 0.002, y: 0.998, z: 0.033, w: 0.056 },
      },
      {
        id: 'cat',
        position: { x: -0.873, y: 0.291, z: -2.062 },
        rotation: { x: 0.461, y: 0.67, z: 0.122, w: 0.569 },
      },
      {
        id: 'octopus',
        position: { x: 0.627, y: 0.087, z: 1.749 },
        rotation: { x: -0.015, y: 0.685, z: 0.283, w: 0.671 },
      },
      {
        id: 'chick',
        position: { x: -3.616, y: 0.003, z: 1.913 },
        rotation: { x: 0.021, y: 0.687, z: 0.099, w: 0.719 },
      },
      {
        id: 'bunny',
        position: { x: -2.029, y: 0.014, z: -0.539 },
        rotation: { x: 0.03, y: 0.931, z: -0.138, w: 0.336 },
      },
      {
        id: 'panda',
        position: { x: -2.245, y: 0.021, z: 2.182 },
        rotation: { x: 0.143, y: 0.937, z: 0.07, w: 0.311 },
      },
      {
        id: 'octopus',
        position: { x: 3.382, y: 0.022, z: -2.501 },
        rotation: { x: 0.039, y: 0.937, z: 0.156, w: 0.31 },
      },
      {
        id: 'frog',
        position: { x: -0.626, y: 0.038, z: -0.618 },
        rotation: { x: -0.196, y: 0.636, z: 0.036, w: -0.745 },
      },
      {
        id: 'cat',
        position: { x: -2.049, y: 0.181, z: -2.365 },
        rotation: { x: 0.203, y: 0.238, z: -0.343, w: 0.886 },
      },
      {
        id: 'chick',
        position: { x: -3.762, y: 0.003, z: -2.099 },
        rotation: { x: 0.098, y: 0.853, z: -0.017, w: 0.513 },
      },
      {
        id: 'octopus',
        position: { x: 2.166, y: 0.05, z: -2.056 },
        rotation: { x: -0.207, y: -0.382, z: 0.083, w: 0.897 },
      },
      {
        id: 'panda',
        position: { x: 0.689, y: 1.533, z: -1.728 },
        rotation: { x: -0.197, y: 0.728, z: -0.649, w: 0.099 },
      },
      {
        id: 'cat',
        position: { x: -1.638, y: 0.989, z: -0.957 },
        rotation: { x: -0.33, y: -0.307, z: -0.179, w: 0.875 },
      },
      {
        id: 'bunny',
        position: { x: 1.485, y: 1.022, z: -1.271 },
        rotation: { x: 0.073, y: -0.188, z: -0.269, w: -0.942 },
      },
      {
        id: 'frog',
        position: { x: -3.268, y: 0.947, z: 2.363 },
        rotation: { x: 0.256, y: 0.904, z: -0.141, w: 0.314 },
      },
      {
        id: 'cat',
        position: { x: -1.361, y: 1.288, z: 2.394 },
        rotation: { x: 0.577, y: 0.099, z: -0.155, w: -0.796 },
      },
      {
        id: 'frog',
        position: { x: -3.206, y: 1.02, z: -1.639 },
        rotation: { x: 0.508, y: 0.408, z: -0.571, w: 0.5 },
      },
      {
        id: 'octopus',
        position: { x: 3.581, y: 1.079, z: -0.99 },
        rotation: { x: -0.109, y: -0.29, z: -0.16, w: 0.937 },
      },
      {
        id: 'chick',
        position: { x: -0.592, y: 1.151, z: 2.406 },
        rotation: { x: 0.321, y: 0.893, z: 0.026, w: -0.315 },
      },
      {
        id: 'panda',
        position: { x: 0.434, y: 1.384, z: 2.045 },
        rotation: { x: -0.4, y: -0.2, z: 0.436, w: -0.781 },
      },
      {
        id: 'bunny',
        position: { x: 1.924, y: 1.326, z: -2.761 },
        rotation: { x: 0.347, y: 0.338, z: 0.257, w: 0.836 },
      },
      {
        id: 'panda',
        position: { x: -0.058, y: 0.819, z: -0.592 },
        rotation: { x: -0.156, y: 0.628, z: -0.239, w: 0.724 },
      },
      {
        id: 'chick',
        position: { x: -3.288, y: 1.091, z: 0.021 },
        rotation: { x: 0.81, y: 0.565, z: 0.157, w: -0.006 },
      },
      {
        id: 'bunny',
        position: { x: -2.904, y: 1.05, z: 0.761 },
        rotation: { x: 0.633, y: 0.52, z: 0.485, w: 0.306 },
      },
      {
        id: 'cat',
        position: { x: -1.299, y: 1.577, z: -2.607 },
        rotation: { x: -0.412, y: 0.778, z: 0.434, w: 0.189 },
      },
      {
        id: 'frog',
        position: { x: -1.393, y: 0.783, z: 0.345 },
        rotation: { x: 0.135, y: 0.428, z: -0.112, w: -0.887 },
      },
      {
        id: 'octopus',
        position: { x: 3.448, y: 1.197, z: -2.226 },
        rotation: { x: 0.167, y: 0.412, z: 0.28, w: -0.851 },
      },
      {
        id: 'cat',
        position: { x: 1.324, y: 2.077, z: 1.337 },
        rotation: { x: -0.619, y: 0.411, z: -0.66, w: -0.112 },
      },
      {
        id: 'chick',
        position: { x: 3.373, y: 2.118, z: -0.988 },
        rotation: { x: -0.434, y: 0.805, z: 0.284, w: -0.289 },
      },
      {
        id: 'octopus',
        position: { x: -0.551, y: 2.383, z: 2 },
        rotation: { x: -0.295, y: -0.062, z: -0.555, w: -0.775 },
      },
      {
        id: 'panda',
        position: { x: -0.341, y: 2.045, z: -2.654 },
        rotation: { x: -0.858, y: 0.341, z: 0.326, w: -0.204 },
      },
      {
        id: 'frog',
        position: { x: -2.309, y: 2.006, z: -2.186 },
        rotation: { x: -0.488, y: 0.799, z: 0.075, w: 0.343 },
      },
      {
        id: 'bunny',
        position: { x: -3.41, y: 1.887, z: -0.742 },
        rotation: { x: -0.155, y: -0.362, z: 0.895, w: 0.211 },
      },
      {
        id: 'cat',
        position: { x: -2.314, y: 2.583, z: 1.944 },
        rotation: { x: -0.918, y: 0.133, z: -0.151, w: 0.341 },
      },
      {
        id: 'frog',
        position: { x: 2.623, y: 1.834, z: -0.445 },
        rotation: { x: 0.277, y: -0.1, z: 0.955, w: -0.023 },
      },
      {
        id: 'bunny',
        position: { x: -2.706, y: 1.782, z: -1.082 },
        rotation: { x: -0.358, y: 0.284, z: 0.656, w: -0.601 },
      },
      {
        id: 'chick',
        position: { x: -3.751, y: 2.156, z: 1.479 },
        rotation: { x: 0.542, y: 0.034, z: -0.836, w: -0.084 },
      },
      {
        id: 'octopus',
        position: { x: -0.3, y: 2.719, z: -1.732 },
        rotation: { x: 0.847, y: 0.381, z: 0.37, w: 0.019 },
      },
      {
        id: 'panda',
        position: { x: 2.214, y: 1.576, z: -1.803 },
        rotation: { x: 0.651, y: 0.573, z: 0.42, w: -0.267 },
      },
      {
        id: 'frog',
        position: { x: -3.751, y: 2.309, z: -2.232 },
        rotation: { x: 0.893, y: -0.025, z: -0.444, w: -0.068 },
      },
      {
        id: 'bunny',
        position: { x: 1.901, y: 2.938, z: -1.537 },
        rotation: { x: -0.757, y: -0.291, z: -0.525, w: 0.259 },
      },
      {
        id: 'cat',
        position: { x: -3.542, y: 2.12, z: 0.171 },
        rotation: { x: -0.634, y: 0.13, z: 0.736, w: 0.198 },
      },
      {
        id: 'panda',
        position: { x: -0.468, y: 1.919, z: -0.069 },
        rotation: { x: 0.562, y: -0.136, z: -0.732, w: 0.361 },
      },
      {
        id: 'octopus',
        position: { x: -3.407, y: 2.719, z: 2.172 },
        rotation: { x: 0.152, y: 0.066, z: 0.907, w: 0.388 },
      },
      {
        id: 'chick',
        position: { x: -4.179, y: 3.032, z: -1.705 },
        rotation: { x: 0.599, y: 0.357, z: 0.704, w: -0.132 },
      },
      {
        id: 'cat',
        position: { x: -2.935, y: 2.858, z: 0.974 },
        rotation: { x: 0.283, y: -0.262, z: 0.892, w: 0.237 },
      },
      {
        id: 'frog',
        position: { x: -0.892, y: 2.171, z: 0.114 },
        rotation: { x: -0.422, y: 0.519, z: -0.572, w: 0.475 },
      },
      {
        id: 'panda',
        position: { x: -3.001, y: 3.011, z: -1.578 },
        rotation: { x: 0.581, y: -0.11, z: -0.633, w: 0.499 },
      },
      {
        id: 'chick',
        position: { x: -1.862, y: 2.825, z: 0.259 },
        rotation: { x: -0.78, y: 0.063, z: -0.584, w: -0.217 },
      },
      {
        id: 'bunny',
        position: { x: 3.495, y: 2.993, z: -1.84 },
        rotation: { x: 0.731, y: 0.064, z: -0.454, w: -0.505 },
      },
      {
        id: 'octopus',
        position: { x: 1.388, y: 2.052, z: -0.215 },
        rotation: { x: -0.48, y: -0.133, z: -0.428, w: 0.754 },
      },
    ],
    [
      {
        id: 'bunny',
        position: { x: 2.22, y: 0.059, z: -2.228 },
        rotation: { x: -0.109, y: 0.505, z: -0.212, w: -0.829 },
      },
      {
        id: 'chick',
        position: { x: 0.355, y: 0.05, z: 1.906 },
        rotation: { x: -0.195, y: 0.214, z: -0.108, w: 0.951 },
      },
      {
        id: 'cat',
        position: { x: 0.731, y: 0.077, z: -0.593 },
        rotation: { x: -0.116, y: 0.444, z: 0.243, w: 0.854 },
      },
      {
        id: 'frog',
        position: { x: -2.26, y: 0.112, z: 0.677 },
        rotation: { x: 0.081, y: 0.108, z: 0.299, w: -0.945 },
      },
      {
        id: 'panda',
        position: { x: -3.689, y: 0.011, z: -2.189 },
        rotation: { x: 0.119, y: -0.402, z: -0.05, w: -0.907 },
      },
      {
        id: 'octopus',
        position: { x: -2.27, y: 0.068, z: -2.151 },
        rotation: { x: 0.056, y: 0.347, z: -0.247, w: -0.903 },
      },
      {
        id: 'panda',
        position: { x: -2.056, y: -0.001, z: 2.174 },
        rotation: { x: 0.035, y: 0.686, z: -0.077, w: 0.722 },
      },
      {
        id: 'cat',
        position: { x: 2.185, y: 0.305, z: -1.119 },
        rotation: { x: -0.346, y: 0.841, z: 0.379, w: 0.172 },
      },
      {
        id: 'octopus',
        position: { x: 3.407, y: 0.1, z: -1.949 },
        rotation: { x: -0.237, y: 0.953, z: -0.189, w: 0.009 },
      },
      {
        id: 'bunny',
        position: { x: -0.629, y: 0.001, z: 0.622 },
        rotation: { x: 0.089, y: -0.207, z: 0.029, w: -0.974 },
      },
      {
        id: 'chick',
        position: { x: -0.544, y: 0.066, z: -2.092 },
        rotation: { x: -0.023, y: 0.197, z: -0.25, w: 0.948 },
      },
      {
        id: 'frog',
        position: { x: -0.782, y: -0.008, z: -0.629 },
        rotation: { x: -0.01, y: 0.365, z: -0.03, w: 0.93 },
      },
      {
        id: 'frog',
        position: { x: -3.534, y: 0.042, z: 0.713 },
        rotation: { x: 0.098, y: 0.525, z: -0.184, w: 0.825 },
      },
      {
        id: 'cat',
        position: { x: -0.812, y: -0.005, z: 2.253 },
        rotation: { x: 0.059, y: 0.807, z: 0.004, w: -0.587 },
      },
      {
        id: 'octopus',
        position: { x: 3.674, y: 0.046, z: -0.615 },
        rotation: { x: -0.105, y: 0.299, z: -0.188, w: -0.93 },
      },
      {
        id: 'chick',
        position: { x: 0.788, y: 0.133, z: -2.087 },
        rotation: { x: -0.323, y: 0.115, z: 0.121, w: -0.931 },
      },
      {
        id: 'bunny',
        position: { x: -3.31, y: 0.213, z: -0.943 },
        rotation: { x: 0.43, y: 0.666, z: 0.047, w: -0.608 },
      },
      {
        id: 'panda',
        position: { x: 0.918, y: -0.002, z: 0.562 },
        rotation: { x: -0.061, y: 0.442, z: -0.044, w: 0.894 },
      },
      {
        id: 'chick',
        position: { x: -3.491, y: 0.023, z: 1.929 },
        rotation: { x: 0.165, y: 0.891, z: 0.012, w: 0.424 },
      },
      {
        id: 'octopus',
        position: { x: -2.159, y: 0.041, z: -0.701 },
        rotation: { x: 0.132, y: 0.966, z: 0.156, w: -0.157 },
      },
      {
        id: 'frog',
        position: { x: -1.839, y: 1.212, z: 1.914 },
        rotation: { x: 0.168, y: 0.384, z: -0.437, w: 0.796 },
      },
      {
        id: 'bunny',
        position: { x: -3.034, y: 1, z: 1.148 },
        rotation: { x: 0.386, y: 0.847, z: -0.14, w: 0.337 },
      },
      {
        id: 'panda',
        position: { x: 0.518, y: 0.941, z: 1.013 },
        rotation: { x: -0.329, y: 0.674, z: 0.116, w: 0.651 },
      },
      {
        id: 'cat',
        position: { x: 1.53, y: 1.056, z: -0.535 },
        rotation: { x: -0.384, y: 0.826, z: -0.008, w: -0.412 },
      },
      {
        id: 'frog',
        position: { x: 1.842, y: 1.415, z: -2.255 },
        rotation: { x: 0.483, y: 0.805, z: -0.218, w: 0.268 },
      },
      {
        id: 'bunny',
        position: { x: 2.286, y: 0.977, z: -0.847 },
        rotation: { x: -0.105, y: 0.471, z: -0.575, w: 0.661 },
      },
      {
        id: 'octopus',
        position: { x: -0.271, y: 1.622, z: -2.406 },
        rotation: { x: -0.318, y: 0.193, z: -0.646, w: -0.667 },
      },
      {
        id: 'chick',
        position: { x: 0.496, y: 1.363, z: -1.438 },
        rotation: { x: -0.417, y: 0.26, z: -0.553, w: -0.673 },
      },
      {
        id: 'cat',
        position: { x: -2.732, y: 1.064, z: 2.498 },
        rotation: { x: 0.197, y: 0.237, z: 0.13, w: -0.943 },
      },
      {
        id: 'panda',
        position: { x: -2.584, y: 1.468, z: -2.371 },
        rotation: { x: 0.526, y: 0.649, z: -0.263, w: 0.483 },
      },
      {
        id: 'chick',
        position: { x: 3.334, y: 1.668, z: -1.42 },
        rotation: { x: 0.242, y: -0.144, z: 0.776, w: -0.565 },
      },
      {
        id: 'frog',
        position: { x: -3.241, y: 1.492, z: -1.108 },
        rotation: { x: -0.462, y: 0.415, z: -0.639, w: -0.454 },
      },
      {
        id: 'octopus',
        position: { x: -1.436, y: 0.997, z: 0.612 },
        rotation: { x: 0.108, y: 0.357, z: -0.123, w: 0.92 },
      },
      {
        id: 'panda',
        position: { x: -0.368, y: 1.084, z: 2.139 },
        rotation: { x: 0.065, y: 0.962, z: 0.167, w: -0.206 },
      },
      {
        id: 'cat',
        position: { x: -1.841, y: 1.405, z: -0.318 },
        rotation: { x: 0.124, y: 0.347, z: 0.568, w: 0.736 },
      },
      {
        id: 'bunny',
        position: { x: -4.217, y: 1.391, z: -2.509 },
        rotation: { x: -0.029, y: 0.338, z: 0.412, w: -0.845 },
      },
      {
        id: 'octopus',
        position: { x: 1.909, y: 1.981, z: -1.587 },
        rotation: { x: 0.108, y: 0.05, z: 0.936, w: 0.33 },
      },
      {
        id: 'panda',
        position: { x: -1.313, y: 2.742, z: 2.148 },
        rotation: { x: -0.513, y: 0.257, z: -0.628, w: -0.526 },
      },
      {
        id: 'cat',
        position: { x: 4.078, y: 1.574, z: -1.061 },
        rotation: { x: 0.601, y: -0.207, z: 0.176, w: 0.752 },
      },
      {
        id: 'bunny',
        position: { x: -0.2, y: 2.557, z: 1.686 },
        rotation: { x: -0.871, y: 0.384, z: -0.147, w: 0.267 },
      },
      {
        id: 'chick',
        position: { x: 1.406, y: 1.557, z: 1.982 },
        rotation: { x: 0.14, y: 0.258, z: 0.777, w: 0.557 },
      },
      {
        id: 'frog',
        position: { x: -3.959, y: 2.189, z: 2.254 },
        rotation: { x: -0.168, y: -0.078, z: -0.971, w: 0.15 },
      },
      {
        id: 'panda',
        position: { x: 2.048, y: 1.553, z: -0.903 },
        rotation: { x: -0.084, y: 0.753, z: 0.287, w: -0.586 },
      },
      {
        id: 'chick',
        position: { x: -4.307, y: 1.861, z: 1.192 },
        rotation: { x: -0.849, y: -0.442, z: -0.236, w: 0.168 },
      },
      {
        id: 'frog',
        position: { x: -3.66, y: 2.064, z: 0.077 },
        rotation: { x: -0.083, y: -0.085, z: 0.984, w: -0.13 },
      },
      {
        id: 'octopus',
        position: { x: -1.333, y: 1.921, z: -1.93 },
        rotation: { x: -0.173, y: 0.784, z: 0.125, w: -0.583 },
      },
      {
        id: 'bunny',
        position: { x: -1.428, y: 1.277, z: -1.905 },
        rotation: { x: 0.551, y: -0.441, z: -0.435, w: 0.559 },
      },
      {
        id: 'cat',
        position: { x: -3.506, y: 1.918, z: -1.643 },
        rotation: { x: 0.551, y: 0.566, z: -0.382, w: 0.48 },
      },
      {
        id: 'frog',
        position: { x: 3.503, y: 2.332, z: -1.254 },
        rotation: { x: -0.174, y: -0.16, z: 0.7, w: 0.674 },
      },
      {
        id: 'chick',
        position: { x: 0.721, y: 1.965, z: -2.585 },
        rotation: { x: 0.901, y: -0.146, z: 0.276, w: 0.303 },
      },
      {
        id: 'cat',
        position: { x: -2.758, y: 2.247, z: -0.868 },
        rotation: { x: 0.477, y: 0.785, z: 0.258, w: -0.3 },
      },
      {
        id: 'octopus',
        position: { x: -1.436, y: 2.46, z: 0.865 },
        rotation: { x: -0.718, y: 0.542, z: -0.193, w: -0.391 },
      },
      {
        id: 'panda',
        position: { x: 1.243, y: 2.436, z: 0.973 },
        rotation: { x: 0.459, y: -0.512, z: -0.725, w: -0.041 },
      },
      {
        id: 'bunny',
        position: { x: -1.656, y: 2.458, z: -0.573 },
        rotation: { x: 0.706, y: 0.291, z: -0.209, w: 0.61 },
      },
      {
        id: 'frog',
        position: { x: -0.711, y: 3.446, z: 0.491 },
        rotation: { x: 0.842, y: -0.457, z: -0.237, w: 0.163 },
      },
      {
        id: 'chick',
        position: { x: 3.439, y: 2.423, z: -2.763 },
        rotation: { x: 0.48, y: -0.021, z: -0.422, w: 0.769 },
      },
      {
        id: 'cat',
        position: { x: -2.885, y: 2.651, z: 1.268 },
        rotation: { x: 0.661, y: 0.135, z: 0.445, w: 0.588 },
      },
      {
        id: 'panda',
        position: { x: -0.061, y: 2.744, z: -1.345 },
        rotation: { x: -0.821, y: 0.203, z: -0.311, w: 0.433 },
      },
      {
        id: 'octopus',
        position: { x: -2.627, y: 2.466, z: 0.981 },
        rotation: { x: -0.304, y: -0.137, z: 0.676, w: 0.657 },
      },
      {
        id: 'bunny',
        position: { x: -0.294, y: 1.703, z: -0.744 },
        rotation: { x: 0.539, y: 0.387, z: 0.515, w: 0.542 },
      },
    ],
  ],
};
