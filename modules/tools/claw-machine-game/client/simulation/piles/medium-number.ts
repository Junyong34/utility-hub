// pnpm settle-claw-piles로 만든 파일. 직접 고치지 않는다.
import type { DollPlacement } from '../claw-simulation.ts';

/** 인형 수마다 물리로 가라앉혀 둔 인형 배치 */
export const MEDIUM_NUMBER_PILES: Readonly<
  Record<number, readonly (readonly DollPlacement[])[]>
> = {
  10: [
    [
      {
        id: 'number-6',
        position: { x: -3.356, y: 0, z: -2.028 },
        rotation: { x: 0, y: 0.595, z: 0, w: -0.804 },
      },
      {
        id: 'number-7',
        position: { x: -1.605, y: 0.437, z: -0.272 },
        rotation: { x: 0.644, y: -0.037, z: -0.292, w: 0.706 },
      },
      {
        id: 'number-8',
        position: { x: 0.258, y: 0.316, z: 1.956 },
        rotation: { x: 0.621, y: -0.16, z: 0.068, w: -0.764 },
      },
      {
        id: 'number-5',
        position: { x: 3.397, y: 0, z: -1.963 },
        rotation: { x: 0, y: 0.086, z: 0, w: -0.996 },
      },
      {
        id: 'number-3',
        position: { x: -0.114, y: 0.105, z: -0.002 },
        rotation: { x: -0.473, y: 0.034, z: 0.018, w: 0.88 },
      },
      {
        id: 'number-2',
        position: { x: -1.708, y: 0.024, z: 1.731 },
        rotation: { x: -0.223, y: 0.114, z: -0.026, w: -0.968 },
      },
      {
        id: 'number-0',
        position: { x: -3.41, y: 0, z: -0.081 },
        rotation: { x: 0, y: 0.976, z: 0, w: 0.216 },
      },
      {
        id: 'number-9',
        position: { x: -1.849, y: 0, z: -1.826 },
        rotation: { x: -0.003, y: 0.954, z: 0.009, w: 0.298 },
      },
      {
        id: 'number-1',
        position: { x: -0.04, y: 0.441, z: -2.169 },
        rotation: { x: -0.671, y: 0.512, z: 0.32, w: 0.43 },
      },
      {
        id: 'number-4',
        position: { x: 1.774, y: -0.169, z: -2.316 },
        rotation: { x: -0.151, y: 0.332, z: -0.417, w: -0.833 },
      },
    ],
    [
      {
        id: 'number-9',
        position: { x: -0.086, y: 0, z: -0.141 },
        rotation: { x: 0, y: 0.422, z: 0, w: 0.907 },
      },
      {
        id: 'number-2',
        position: { x: -0.057, y: 0, z: 1.886 },
        rotation: { x: 0, y: 0.778, z: 0, w: 0.629 },
      },
      {
        id: 'number-1',
        position: { x: -1.785, y: 0.014, z: -2.045 },
        rotation: { x: 0.031, y: 0.969, z: -0.169, w: 0.176 },
      },
      {
        id: 'number-5',
        position: { x: 3.313, y: 0, z: -1.899 },
        rotation: { x: 0, y: 0.752, z: 0, w: 0.659 },
      },
      {
        id: 'number-7',
        position: { x: -3.249, y: -0.264, z: -2.17 },
        rotation: { x: 0.276, y: 0.451, z: 0.443, w: 0.724 },
      },
      {
        id: 'number-4',
        position: { x: -1.871, y: 0.235, z: 0.065 },
        rotation: { x: 0.653, y: 0.272, z: 0.272, w: -0.653 },
      },
      {
        id: 'number-0',
        position: { x: 1.466, y: 0, z: -1.802 },
        rotation: { x: 0, y: 0.712, z: 0, w: -0.702 },
      },
      {
        id: 'number-3',
        position: { x: -1.642, y: 0, z: 1.855 },
        rotation: { x: 0, y: 0.439, z: 0, w: 0.898 },
      },
      {
        id: 'number-8',
        position: { x: -0.077, y: 0.001, z: -1.922 },
        rotation: { x: -0.036, y: 0.484, z: 0.02, w: 0.874 },
      },
      {
        id: 'number-6',
        position: { x: -3.53, y: 0, z: 1.884 },
        rotation: { x: 0, y: 0.7, z: 0, w: 0.714 },
      },
    ],
    [
      {
        id: 'number-0',
        position: { x: 0.087, y: 0.015, z: 1.933 },
        rotation: { x: -0.009, y: 0.983, z: 0.18, w: 0.048 },
      },
      {
        id: 'number-3',
        position: { x: -3.343, y: 0.017, z: -0.089 },
        rotation: { x: -0.086, y: 0.861, z: 0.161, w: 0.475 },
      },
      {
        id: 'number-9',
        position: { x: 1.701, y: 0, z: -1.973 },
        rotation: { x: 0, y: 0.273, z: 0, w: -0.962 },
      },
      {
        id: 'number-1',
        position: { x: 3.229, y: 0, z: -1.828 },
        rotation: { x: 0, y: 0.976, z: 0, w: -0.216 },
      },
      {
        id: 'number-7',
        position: { x: -3.381, y: -0.083, z: -2.132 },
        rotation: { x: 0.257, y: 0.789, z: 0.538, w: 0.151 },
      },
      {
        id: 'number-4',
        position: { x: -2.069, y: 0.235, z: 1.785 },
        rotation: { x: 0.27, y: 0.653, z: -0.653, w: 0.27 },
      },
      {
        id: 'number-8',
        position: { x: -1.428, y: 0.457, z: -0.089 },
        rotation: { x: -0.649, y: 0.531, z: 0.104, w: 0.535 },
      },
      {
        id: 'number-2',
        position: { x: -0.004, y: 0, z: -1.837 },
        rotation: { x: 0, y: 0.366, z: 0, w: -0.931 },
      },
      {
        id: 'number-6',
        position: { x: 0.03, y: 0.385, z: -0.25 },
        rotation: { x: -0.631, y: 0.5, z: 0.2, w: 0.559 },
      },
      {
        id: 'number-5',
        position: { x: -1.707, y: 0.015, z: -1.857 },
        rotation: { x: -0.032, y: 0.968, z: -0.178, w: -0.176 },
      },
    ],
  ],
  20: [
    [
      {
        id: 'number-9',
        position: { x: 0.007, y: 0.082, z: -0.063 },
        rotation: { x: 0.042, y: 0.903, z: 0.418, w: -0.09 },
      },
      {
        id: 'number-2',
        position: { x: -0.242, y: 0.109, z: 1.861 },
        rotation: { x: -0.364, y: 0.574, z: -0.316, w: -0.662 },
      },
      {
        id: 'number-1',
        position: { x: -1.891, y: 0.079, z: -1.754 },
        rotation: { x: -0.093, y: 0.888, z: 0.4, w: 0.206 },
      },
      {
        id: 'number-5',
        position: { x: 3.399, y: 0.017, z: -1.885 },
        rotation: { x: -0.192, y: -0.051, z: -0.01, w: 0.98 },
      },
      {
        id: 'number-7',
        position: { x: -2.81, y: 0.331, z: -1.551 },
        rotation: { x: 0.432, y: -0.716, z: -0.062, w: -0.545 },
      },
      {
        id: 'number-4',
        position: { x: -1.766, y: -0.22, z: -0.216 },
        rotation: { x: 0.153, y: 0.43, z: 0.283, w: 0.844 },
      },
      {
        id: 'number-0',
        position: { x: 1.424, y: 0.438, z: -2.061 },
        rotation: { x: 0.522, y: 0.306, z: -0.245, w: 0.757 },
      },
      {
        id: 'number-3',
        position: { x: -1.88, y: 0.041, z: 1.774 },
        rotation: { x: -0.226, y: 0.447, z: 0.131, w: 0.855 },
      },
      {
        id: 'number-8',
        position: { x: -0.122, y: 0.171, z: -1.871 },
        rotation: { x: -0.603, y: -0.01, z: 0.008, w: -0.798 },
      },
      {
        id: 'number-6',
        position: { x: -3.473, y: 0.051, z: 1.475 },
        rotation: { x: -0.157, y: -0.05, z: 0.037, w: 0.986 },
      },
      {
        id: 'number-6',
        position: { x: -3.198, y: 0.009, z: -0.03 },
        rotation: { x: 0.057, y: 0.264, z: -0.006, w: 0.963 },
      },
      {
        id: 'number-5',
        position: { x: -1.725, y: 1.081, z: 0.936 },
        rotation: { x: 0.423, y: 0.126, z: -0.623, w: 0.646 },
      },
      {
        id: 'number-7',
        position: { x: -0.675, y: 0.496, z: 0.286 },
        rotation: { x: 0.467, y: -0.769, z: 0.178, w: -0.398 },
      },
      {
        id: 'number-3',
        position: { x: -3.665, y: 0.227, z: -1.781 },
        rotation: { x: -0.394, y: 0.258, z: 0.08, w: -0.879 },
      },
      {
        id: 'number-1',
        position: { x: 0.316, y: 1.065, z: -1.028 },
        rotation: { x: 0.835, y: 0.317, z: 0.003, w: -0.451 },
      },
      {
        id: 'number-9',
        position: { x: -0.428, y: 1.388, z: 2.739 },
        rotation: { x: 0.086, y: -0.255, z: 0.832, w: -0.486 },
      },
      {
        id: 'number-2',
        position: { x: 3.232, y: 0.748, z: -1.959 },
        rotation: { x: -0.269, y: 0.571, z: 0.748, w: 0.206 },
      },
      {
        id: 'number-8',
        position: { x: -1.738, y: 0.816, z: -1.45 },
        rotation: { x: 0.733, y: 0.477, z: 0.233, w: -0.425 },
      },
      {
        id: 'number-4',
        position: { x: -3.034, y: 1.593, z: 1.061 },
        rotation: { x: 0.302, y: 0.298, z: 0.814, w: 0.396 },
      },
      {
        id: 'number-0',
        position: { x: 2.554, y: 1.584, z: -1.041 },
        rotation: { x: -0.797, y: 0.268, z: 0.195, w: 0.505 },
      },
    ],
    [
      {
        id: 'number-0',
        position: { x: -0.069, y: 0.292, z: 2.008 },
        rotation: { x: -0.395, y: 0.789, z: -0.284, w: -0.375 },
      },
      {
        id: 'number-5',
        position: { x: 1.785, y: 0.099, z: -2.154 },
        rotation: { x: 0.324, y: 0.63, z: 0.325, w: -0.627 },
      },
      {
        id: 'number-7',
        position: { x: -3.306, y: 0.564, z: 2.141 },
        rotation: { x: 0.433, y: 0.047, z: 0.559, w: -0.706 },
      },
      {
        id: 'number-2',
        position: { x: -1.664, y: 0.137, z: -0.044 },
        rotation: { x: 0.371, y: 0.383, z: 0.239, w: -0.812 },
      },
      {
        id: 'number-1',
        position: { x: -1.438, y: 0.235, z: -1.954 },
        rotation: { x: 0.521, y: 0.478, z: 0.477, w: -0.521 },
      },
      {
        id: 'number-9',
        position: { x: 0.243, y: 0.348, z: -0.075 },
        rotation: { x: 0.181, y: 0.796, z: 0.567, w: 0.11 },
      },
      {
        id: 'number-8',
        position: { x: 3.327, y: 0.023, z: -2.073 },
        rotation: { x: 0.155, y: 0.69, z: 0.155, w: -0.69 },
      },
      {
        id: 'number-6',
        position: { x: -3.337, y: 0.014, z: -2.021 },
        rotation: { x: 0.164, y: 0.015, z: 0.001, w: -0.986 },
      },
      {
        id: 'number-3',
        position: { x: -3.364, y: 0.122, z: -0.168 },
        rotation: { x: 0.01, y: 0.86, z: -0.51, w: 0.016 },
      },
      {
        id: 'number-4',
        position: { x: -1.306, y: -0.045, z: 1.631 },
        rotation: { x: 0.512, y: 0.135, z: -0.164, w: -0.832 },
      },
      {
        id: 'number-6',
        position: { x: 0.344, y: 0.431, z: -1.665 },
        rotation: { x: 0.612, y: -0.086, z: -0.269, w: 0.738 },
      },
      {
        id: 'number-5',
        position: { x: 1.853, y: 0.535, z: -1.386 },
        rotation: { x: -0.13, y: 0.599, z: 0.676, w: -0.41 },
      },
      {
        id: 'number-1',
        position: { x: -1.896, y: 1.561, z: 0.807 },
        rotation: { x: 0.153, y: 0.42, z: 0.879, w: 0.166 },
      },
      {
        id: 'number-4',
        position: { x: -3.491, y: 2.344, z: -2.614 },
        rotation: { x: 0.079, y: 0.428, z: 0.899, w: -0.041 },
      },
      {
        id: 'number-2',
        position: { x: 0.713, y: 1.046, z: -0.713 },
        rotation: { x: 0.224, y: 0.574, z: -0.782, w: -0.093 },
      },
      {
        id: 'number-9',
        position: { x: -2.067, y: 1.645, z: 2.234 },
        rotation: { x: -0.625, y: 0.276, z: -0.686, w: -0.251 },
      },
      {
        id: 'number-8',
        position: { x: -0.51, y: 0.924, z: -1.699 },
        rotation: { x: -0.549, y: 0.38, z: 0.602, w: 0.438 },
      },
      {
        id: 'number-7',
        position: { x: -1.702, y: 0.597, z: -0.414 },
        rotation: { x: 0.412, y: 0.807, z: 0.38, w: 0.188 },
      },
      {
        id: 'number-0',
        position: { x: 2.587, y: 1.17, z: -2.535 },
        rotation: { x: -0.242, y: 0.704, z: 0.667, w: -0.006 },
      },
      {
        id: 'number-3',
        position: { x: -0.797, y: 1.497, z: 2.22 },
        rotation: { x: -0.001, y: 0.081, z: 0.85, w: -0.52 },
      },
    ],
    [
      {
        id: 'number-1',
        position: { x: -1.782, y: 0.055, z: 1.752 },
        rotation: { x: 0.335, y: 0.193, z: 0.07, w: -0.92 },
      },
      {
        id: 'number-7',
        position: { x: -0.042, y: 0.438, z: -0.204 },
        rotation: { x: 0.289, y: 0.359, z: -0.566, w: 0.684 },
      },
      {
        id: 'number-2',
        position: { x: -3.351, y: 0.021, z: -0.085 },
        rotation: { x: -0.151, y: 0.691, z: -0.151, w: -0.691 },
      },
      {
        id: 'number-8',
        position: { x: -0.032, y: 0.08, z: -1.743 },
        rotation: { x: 0.353, y: 0.269, z: -0.082, w: 0.892 },
      },
      {
        id: 'number-3',
        position: { x: 1.551, y: 0.09, z: -1.883 },
        rotation: { x: -0.003, y: 0.899, z: 0.437, w: 0.006 },
      },
      {
        id: 'number-4',
        position: { x: -2.808, y: 0.001, z: -2.019 },
        rotation: { x: -0.215, y: 0.634, z: -0.313, w: -0.674 },
      },
      {
        id: 'number-5',
        position: { x: -0.031, y: 0.167, z: 1.432 },
        rotation: { x: -0.582, y: -0.181, z: -0.135, w: 0.781 },
      },
      {
        id: 'number-0',
        position: { x: 3.639, y: 0.116, z: -1.45 },
        rotation: { x: 0.496, y: 0.017, z: -0.009, w: 0.868 },
      },
      {
        id: 'number-9',
        position: { x: -1.337, y: 0.204, z: 0.621 },
        rotation: { x: -0.258, y: -0.547, z: 0.374, w: -0.703 },
      },
      {
        id: 'number-6',
        position: { x: -1.463, y: 0.163, z: -1.895 },
        rotation: { x: 0.432, y: 0.55, z: 0.338, w: -0.63 },
      },
      {
        id: 'number-3',
        position: { x: -3.453, y: 0.011, z: 1.651 },
        rotation: { x: -0.127, y: 0.532, z: 0.081, w: 0.833 },
      },
      {
        id: 'number-7',
        position: { x: -3.182, y: 0.669, z: 2.227 },
        rotation: { x: -0.125, y: 0.008, z: 0.696, w: -0.707 },
      },
      {
        id: 'number-2',
        position: { x: 0.454, y: 1.459, z: 1.937 },
        rotation: { x: 0.815, y: 0.442, z: 0.364, w: -0.086 },
      },
      {
        id: 'number-5',
        position: { x: 0.692, y: 0.914, z: 0.88 },
        rotation: { x: -0.202, y: 0.546, z: 0.789, w: 0.195 },
      },
      {
        id: 'number-6',
        position: { x: -0.676, y: 1.026, z: -2.225 },
        rotation: { x: -0.585, y: 0.383, z: 0.598, w: 0.391 },
      },
      {
        id: 'number-4',
        position: { x: -0.313, y: 0.072, z: -0.017 },
        rotation: { x: 0.49, y: -0.305, z: -0.37, w: -0.728 },
      },
      {
        id: 'number-0',
        position: { x: -3.719, y: 1.663, z: -2.241 },
        rotation: { x: 0.488, y: 0.445, z: 0.654, w: -0.369 },
      },
      {
        id: 'number-1',
        position: { x: 0.812, y: 1.467, z: -1.331 },
        rotation: { x: -0.257, y: 0.602, z: -0.682, w: -0.327 },
      },
      {
        id: 'number-9',
        position: { x: -3.536, y: 1.292, z: 0.179 },
        rotation: { x: 0.657, y: 0.297, z: -0.557, w: 0.412 },
      },
      {
        id: 'number-8',
        position: { x: 3.654, y: 1.129, z: -0.537 },
        rotation: { x: -0.123, y: 0.489, z: -0.798, w: -0.33 },
      },
    ],
  ],
};
