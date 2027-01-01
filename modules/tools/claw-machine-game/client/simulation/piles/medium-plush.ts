// pnpm settle-claw-piles로 만든 파일. 직접 고치지 않는다.
import type { DollPlacement } from '../claw-simulation.ts';

/** 인형 수마다 물리로 가라앉혀 둔 인형 배치 */
export const MEDIUM_PLUSH_PILES: Readonly<
  Record<number, readonly (readonly DollPlacement[])[]>
> = {
  11: [
    [
      {
        id: 'plush-6',
        position: { x: -3.763, y: 0.347, z: -1.637 },
        rotation: { x: 0.559, y: 0.402, z: 0.174, w: 0.704 },
      },
      {
        id: 'plush-7',
        position: { x: -1.626, y: 0.119, z: 0.065 },
        rotation: { x: -0.454, y: 0.798, z: -0.386, w: 0.085 },
      },
      {
        id: 'plush-8',
        position: { x: 0.142, y: 0, z: 1.896 },
        rotation: { x: 0, y: 0.574, z: 0, w: -0.819 },
      },
      {
        id: 'plush-10',
        position: { x: 3.157, y: 0.037, z: -2.008 },
        rotation: { x: -0.206, y: 0.774, z: 0.272, w: 0.534 },
      },
      {
        id: 'plush-5',
        position: { x: 0.137, y: 0, z: 0.056 },
        rotation: { x: 0.001, y: 0.908, z: -0.001, w: -0.42 },
      },
      {
        id: 'plush-3',
        position: { x: -1.549, y: 0.727, z: 1.386 },
        rotation: { x: -0.371, y: 0.348, z: -0.628, w: 0.589 },
      },
      {
        id: 'plush-2',
        position: { x: -3.421, y: 0.256, z: 0.003 },
        rotation: { x: 0.477, y: 0.606, z: -0.36, w: 0.525 },
      },
      {
        id: 'plush-0',
        position: { x: -2.077, y: 0.235, z: -2.05 },
        rotation: { x: -0.468, y: 0.53, z: -0.53, w: -0.468 },
      },
      {
        id: 'plush-9',
        position: { x: -0.782, y: 0.245, z: -2.56 },
        rotation: { x: -0.661, y: 0.293, z: -0.185, w: -0.666 },
      },
      {
        id: 'plush-1',
        position: { x: 1.6, y: 0.048, z: -2.132 },
        rotation: { x: 0.103, y: 0.279, z: 0.032, w: 0.954 },
      },
      {
        id: 'plush-4',
        position: { x: -3.334, y: -0.08, z: 1.867 },
        rotation: { x: 0.008, y: 0.576, z: 0.335, w: 0.746 },
      },
    ],
    [
      {
        id: 'plush-9',
        position: { x: 0.441, y: 0.173, z: 0.781 },
        rotation: { x: 0.01, y: 0.605, z: -0.56, w: 0.565 },
      },
      {
        id: 'plush-2',
        position: { x: -0.018, y: 0, z: 1.763 },
        rotation: { x: 0, y: 0.605, z: 0, w: -0.797 },
      },
      {
        id: 'plush-1',
        position: { x: -1.799, y: 0.183, z: -1.787 },
        rotation: { x: 0.623, y: 0.067, z: -0.054, w: 0.778 },
      },
      {
        id: 'plush-5',
        position: { x: 3.203, y: 0, z: -1.821 },
        rotation: { x: 0.001, y: 0.999, z: 0, w: -0.04 },
      },
      {
        id: 'plush-7',
        position: { x: -3.286, y: 0.149, z: -1.862 },
        rotation: { x: 0.252, y: 0.382, z: -0.574, w: 0.679 },
      },
      {
        id: 'plush-4',
        position: { x: -1.668, y: 0.129, z: -0.141 },
        rotation: { x: -0.04, y: 0.771, z: 0.606, w: 0.192 },
      },
      {
        id: 'plush-0',
        position: { x: 1.162, y: 0.27, z: -1.807 },
        rotation: { x: -0.656, y: 0.326, z: -0.236, w: -0.639 },
      },
      {
        id: 'plush-3',
        position: { x: -2, y: 0.224, z: 1.912 },
        rotation: { x: -0.511, y: 0.523, z: -0.439, w: -0.522 },
      },
      {
        id: 'plush-8',
        position: { x: -0.135, y: 0.088, z: -1.994 },
        rotation: { x: -0.214, y: 0.636, z: 0.376, w: 0.639 },
      },
      {
        id: 'plush-6',
        position: { x: -3.168, y: 0.131, z: 1.552 },
        rotation: { x: 0.441, y: 0.31, z: -0.048, w: -0.84 },
      },
      {
        id: 'plush-10',
        position: { x: -3.339, y: 0.018, z: 0.23 },
        rotation: { x: -0.161, y: 0.374, z: 0.008, w: 0.913 },
      },
    ],
    [
      {
        id: 'plush-0',
        position: { x: 0.159, y: 0.176, z: 1.923 },
        rotation: { x: 0.464, y: -0.338, z: 0.144, w: -0.806 },
      },
      {
        id: 'plush-3',
        position: { x: -2.415, y: 0.447, z: 0.029 },
        rotation: { x: -0.006, y: 0.632, z: -0.717, w: 0.294 },
      },
      {
        id: 'plush-9',
        position: { x: 1.616, y: 0.149, z: -2.073 },
        rotation: { x: -0.472, y: 0.863, z: -0.15, w: 0.103 },
      },
      {
        id: 'plush-1',
        position: { x: 3.255, y: 0, z: -1.914 },
        rotation: { x: 0, y: 0.738, z: 0, w: -0.675 },
      },
      {
        id: 'plush-7',
        position: { x: -3.178, y: 0.22, z: -1.881 },
        rotation: { x: -0.074, y: 0.72, z: 0.69, w: 0.001 },
      },
      {
        id: 'plush-4',
        position: { x: -1.947, y: 0.235, z: 1.796 },
        rotation: { x: 0.187, y: 0.682, z: -0.682, w: 0.187 },
      },
      {
        id: 'plush-8',
        position: { x: -1.647, y: 0.018, z: 0.034 },
        rotation: { x: 0.186, y: 0.918, z: 0.064, w: -0.345 },
      },
      {
        id: 'plush-2',
        position: { x: -0.113, y: 0.006, z: -1.856 },
        rotation: { x: 0.071, y: 0.781, z: 0.09, w: -0.614 },
      },
      {
        id: 'plush-10',
        position: { x: 0.016, y: -0.01, z: 0.047 },
        rotation: { x: -0.143, y: 0.546, z: 0.073, w: 0.823 },
      },
      {
        id: 'plush-6',
        position: { x: -1.507, y: 0.312, z: -2.367 },
        rotation: { x: 0.491, y: 0.832, z: -0.169, w: 0.195 },
      },
      {
        id: 'plush-5',
        position: { x: -3.517, y: 0, z: 1.699 },
        rotation: { x: 0, y: 0.252, z: -0.001, w: -0.968 },
      },
    ],
  ],
  22: [
    [
      {
        id: 'plush-6',
        position: { x: -2.936, y: 0.515, z: -1.47 },
        rotation: { x: -0.093, y: 0.407, z: -0.626, w: 0.659 },
      },
      {
        id: 'plush-7',
        position: { x: -1.685, y: 0.1, z: 0.131 },
        rotation: { x: -0.485, y: 0.763, z: -0.31, w: 0.292 },
      },
      {
        id: 'plush-8',
        position: { x: 0.342, y: 0.1, z: 1.775 },
        rotation: { x: 0.209, y: 0.675, z: 0.411, w: -0.575 },
      },
      {
        id: 'plush-10',
        position: { x: 2.856, y: 0.116, z: -1.953 },
        rotation: { x: -0.22, y: 0.78, z: 0.459, w: 0.365 },
      },
      {
        id: 'plush-5',
        position: { x: 0.137, y: 0, z: 0.056 },
        rotation: { x: 0.001, y: 0.908, z: -0.001, w: -0.42 },
      },
      {
        id: 'plush-3',
        position: { x: -1.844, y: 0.125, z: 1.745 },
        rotation: { x: -0.333, y: 0.546, z: -0.135, w: 0.757 },
      },
      {
        id: 'plush-2',
        position: { x: -3.398, y: 0.049, z: -0.077 },
        rotation: { x: 0.249, y: 0.6, z: -0.204, w: 0.733 },
      },
      {
        id: 'plush-0',
        position: { x: -1.84, y: -0.03, z: -1.8 },
        rotation: { x: 0.053, y: 0.873, z: 0.083, w: -0.477 },
      },
      {
        id: 'plush-9',
        position: { x: -0.352, y: 0.158, z: -2.324 },
        rotation: { x: -0.506, y: 0.639, z: 0.11, w: -0.568 },
      },
      {
        id: 'plush-1',
        position: { x: 1.612, y: 0.235, z: -1.853 },
        rotation: { x: 0.707, y: -0.022, z: 0.022, w: 0.707 },
      },
      {
        id: 'plush-4',
        position: { x: -3.17, y: 0.568, z: 2.232 },
        rotation: { x: 0.285, y: 0.175, z: -0.601, w: 0.726 },
      },
      {
        id: 'plush-4',
        position: { x: 0.195, y: 1.464, z: -1.566 },
        rotation: { x: 0.458, y: 0.378, z: -0.804, w: 0.032 },
      },
      {
        id: 'plush-6',
        position: { x: -0.695, y: 1.315, z: -1.608 },
        rotation: { x: 0.704, y: 0.254, z: 0.572, w: -0.336 },
      },
      {
        id: 'plush-7',
        position: { x: -4.169, y: 1.532, z: 1.175 },
        rotation: { x: -0.744, y: 0.144, z: -0.379, w: 0.532 },
      },
      {
        id: 'plush-5',
        position: { x: -2.197, y: 1.709, z: -2.683 },
        rotation: { x: 0.004, y: -0.043, z: -0.934, w: -0.355 },
      },
      {
        id: 'plush-3',
        position: { x: 2.988, y: 0.656, z: -1.274 },
        rotation: { x: 0.635, y: 0.404, z: 0.102, w: -0.651 },
      },
      {
        id: 'plush-1',
        position: { x: -0.219, y: 0.235, z: 2.604 },
        rotation: { x: -0.243, y: 0.664, z: -0.664, w: -0.243 },
      },
      {
        id: 'plush-10',
        position: { x: -2.172, y: 1.402, z: -0.518 },
        rotation: { x: 0.773, y: 0.5, z: -0.337, w: 0.194 },
      },
      {
        id: 'plush-9',
        position: { x: -2.309, y: 0.823, z: 1.362 },
        rotation: { x: -0.62, y: 0.574, z: -0.502, w: -0.185 },
      },
      {
        id: 'plush-2',
        position: { x: -0.622, y: 0.725, z: 0.944 },
        rotation: { x: -0.106, y: 0.692, z: 0.708, w: 0.096 },
      },
      {
        id: 'plush-0',
        position: { x: -3.529, y: 1.595, z: -1.226 },
        rotation: { x: -0.939, y: 0.132, z: -0.143, w: 0.284 },
      },
      {
        id: 'plush-8',
        position: { x: -4.185, y: 0.432, z: -1.775 },
        rotation: { x: -0.416, y: 0.065, z: 0.441, w: -0.793 },
      },
    ],
    [
      {
        id: 'plush-9',
        position: { x: -0.001, y: 0.456, z: -0.353 },
        rotation: { x: -0.202, y: -0.138, z: -0.609, w: 0.754 },
      },
      {
        id: 'plush-2',
        position: { x: -0.05, y: 0.058, z: 1.774 },
        rotation: { x: -0.287, y: 0.54, z: -0.203, w: -0.765 },
      },
      {
        id: 'plush-1',
        position: { x: -1.801, y: 0.026, z: -1.933 },
        rotation: { x: -0.232, y: 0.122, z: 0.029, w: 0.964 },
      },
      {
        id: 'plush-5',
        position: { x: 3.31, y: 0.136, z: -1.669 },
        rotation: { x: 0.101, y: 0.841, z: 0.529, w: -0.048 },
      },
      {
        id: 'plush-7',
        position: { x: -3.19, y: 0.125, z: -1.911 },
        rotation: { x: 0.439, y: 0.541, z: -0.232, w: 0.678 },
      },
      {
        id: 'plush-4',
        position: { x: -1.746, y: 0.235, z: 0.134 },
        rotation: { x: 0.516, y: 0.483, z: -0.483, w: 0.516 },
      },
      {
        id: 'plush-0',
        position: { x: 1.52, y: 0.328, z: -1.66 },
        rotation: { x: -0.6, y: 0.573, z: -0.239, w: -0.505 },
      },
      {
        id: 'plush-3',
        position: { x: -1.714, y: 0.169, z: 2.052 },
        rotation: { x: -0.365, y: 0.871, z: 0.238, w: 0.225 },
      },
      {
        id: 'plush-8',
        position: { x: -0.03, y: 0.03, z: -2.061 },
        rotation: { x: 0.16, y: 0.966, z: -0.195, w: 0.05 },
      },
      {
        id: 'plush-6',
        position: { x: -3.557, y: 0.041, z: 1.691 },
        rotation: { x: -0.291, y: 0.442, z: -0.053, w: -0.847 },
      },
      {
        id: 'plush-10',
        position: { x: -3.055, y: 0.486, z: -0.152 },
        rotation: { x: 0.658, y: -0.276, z: -0.11, w: 0.692 },
      },
      {
        id: 'plush-5',
        position: { x: -1.615, y: 1.749, z: 2.344 },
        rotation: { x: -0.553, y: 0.356, z: -0.638, w: 0.4 },
      },
      {
        id: 'plush-4',
        position: { x: -1.768, y: 0.063, z: 0.442 },
        rotation: { x: 0.041, y: 0.812, z: 0.514, w: 0.273 },
      },
      {
        id: 'plush-9',
        position: { x: -3.284, y: 0.428, z: -1.185 },
        rotation: { x: 0.53, y: 0.142, z: -0.4, w: -0.734 },
      },
      {
        id: 'plush-10',
        position: { x: -0.257, y: 1.288, z: -2.016 },
        rotation: { x: -0.674, y: 0.426, z: 0.476, w: -0.371 },
      },
      {
        id: 'plush-6',
        position: { x: 0.079, y: 0.622, z: 2.172 },
        rotation: { x: 0.705, y: 0.103, z: 0.312, w: -0.629 },
      },
      {
        id: 'plush-2',
        position: { x: 4.391, y: 0.853, z: -1.081 },
        rotation: { x: -0.342, y: 0.387, z: -0.592, w: -0.619 },
      },
      {
        id: 'plush-0',
        position: { x: -1.158, y: 0.671, z: -2.085 },
        rotation: { x: -0.172, y: 0.665, z: 0.726, w: 0.025 },
      },
      {
        id: 'plush-8',
        position: { x: -3.828, y: 1.827, z: 2.624 },
        rotation: { x: 0.738, y: -0.13, z: 0.366, w: -0.552 },
      },
      {
        id: 'plush-1',
        position: { x: 1.322, y: 0.579, z: -0.894 },
        rotation: { x: 0.44, y: -0.016, z: 0.64, w: -0.629 },
      },
      {
        id: 'plush-7',
        position: { x: -3.967, y: 0.138, z: -0.362 },
        rotation: { x: -0.312, y: -0.224, z: 0.531, w: -0.755 },
      },
      {
        id: 'plush-3',
        position: { x: -2.617, y: 1.568, z: -1.948 },
        rotation: { x: 0.892, y: 0.059, z: 0.325, w: 0.308 },
      },
    ],
    [
      {
        id: 'plush-2',
        position: { x: -3.465, y: 0.044, z: 1.72 },
        rotation: { x: -0.302, y: 0.163, z: -0.052, w: -0.938 },
      },
      {
        id: 'plush-8',
        position: { x: 0.057, y: 0.039, z: 1.901 },
        rotation: { x: -0.152, y: 0.957, z: 0.245, w: 0.027 },
      },
      {
        id: 'plush-10',
        position: { x: 1.68, y: 0.205, z: -1.7 },
        rotation: { x: -0.062, y: 0.817, z: 0.571, w: -0.049 },
      },
      {
        id: 'plush-0',
        position: { x: -1.757, y: 0.235, z: -1.873 },
        rotation: { x: -0.689, y: 0.157, z: -0.157, w: -0.689 },
      },
      {
        id: 'plush-4',
        position: { x: -3.441, y: -0.058, z: 0.161 },
        rotation: { x: 0.16, y: -0.036, z: -0.172, w: -0.971 },
      },
      {
        id: 'plush-7',
        position: { x: 3.344, y: 0.164, z: -1.935 },
        rotation: { x: -0.076, y: 0.708, z: 0.637, w: -0.296 },
      },
      {
        id: 'plush-1',
        position: { x: 0.041, y: 0.009, z: -0.115 },
        rotation: { x: -0.035, y: 0.116, z: -0.008, w: 0.993 },
      },
      {
        id: 'plush-9',
        position: { x: -3.582, y: 0.165, z: -2.062 },
        rotation: { x: -0.533, y: 0.413, z: 0.136, w: -0.726 },
      },
      {
        id: 'plush-3',
        position: { x: -1.388, y: 0.235, z: 1.276 },
        rotation: { x: 0.544, y: 0.452, z: 0.452, w: -0.544 },
      },
      {
        id: 'plush-5',
        position: { x: 0.533, y: 0.384, z: -1.857 },
        rotation: { x: 0.53, y: 0.37, z: 0.173, w: 0.743 },
      },
      {
        id: 'plush-6',
        position: { x: -1.674, y: 0.053, z: -0.119 },
        rotation: { x: 0.247, y: 0.726, z: 0.229, w: -0.6 },
      },
      {
        id: 'plush-7',
        position: { x: 2.851, y: 0.083, z: -0.14 },
        rotation: { x: -0.326, y: 0.597, z: -0.429, w: 0.594 },
      },
      {
        id: 'plush-1',
        position: { x: -1.226, y: 0.235, z: 1.676 },
        rotation: { x: -0.375, y: 0.6, z: 0.6, w: 0.375 },
      },
      {
        id: 'plush-4',
        position: { x: -2.869, y: 0.839, z: -2.12 },
        rotation: { x: 0.37, y: 0.308, z: -0.753, w: 0.449 },
      },
      {
        id: 'plush-10',
        position: { x: -2.333, y: 1.212, z: -0.59 },
        rotation: { x: -0.184, y: 0.452, z: 0.828, w: -0.276 },
      },
      {
        id: 'plush-2',
        position: { x: -1.283, y: 0.89, z: -1.042 },
        rotation: { x: -0.744, y: 0.022, z: -0.345, w: 0.572 },
      },
      {
        id: 'plush-5',
        position: { x: 0.931, y: 0.488, z: -2.206 },
        rotation: { x: -0.343, y: -0.282, z: -0.611, w: 0.655 },
      },
      {
        id: 'plush-6',
        position: { x: 0.167, y: 0.717, z: 1.512 },
        rotation: { x: 0.482, y: 0.59, z: -0.639, w: 0.105 },
      },
      {
        id: 'plush-0',
        position: { x: -3.582, y: 1.451, z: -0.815 },
        rotation: { x: 0.861, y: 0.141, z: 0.23, w: -0.431 },
      },
      {
        id: 'plush-9',
        position: { x: -1.881, y: 1.57, z: -1.895 },
        rotation: { x: -0.276, y: 0.478, z: 0.819, w: -0.155 },
      },
      {
        id: 'plush-3',
        position: { x: -4.242, y: 1.629, z: 1.42 },
        rotation: { x: -0.544, y: 0.031, z: -0.79, w: 0.281 },
      },
      {
        id: 'plush-8',
        position: { x: -1.835, y: 1.043, z: 1.694 },
        rotation: { x: 0.324, y: 0.294, z: -0.662, w: 0.608 },
      },
    ],
  ],
};
