// pnpm settle-claw-piles로 만든 파일. 직접 고치지 않는다.
import type { DollPlacement } from '../claw-simulation.ts';

/** 인형 수마다 물리로 가라앉혀 둔 인형 배치 */
export const MEDIUM_VEHICLE_PILES: Readonly<
  Record<number, readonly (readonly DollPlacement[])[]>
> = {
  10: [
    [
      {
        id: 'plane',
        position: { x: -3.225, y: -0.243, z: -1.87 },
        rotation: { x: -0.059, y: 0.846, z: 0.096, w: 0.522 },
      },
      {
        id: 'train',
        position: { x: -1.833, y: 0.001, z: -0.101 },
        rotation: { x: 0, y: 0.268, z: -0.001, w: -0.964 },
      },
      {
        id: 'bus',
        position: { x: -0.066, y: 0, z: 1.724 },
        rotation: { x: 0, y: 0.805, z: 0, w: 0.593 },
      },
      {
        id: 'firetruck',
        position: { x: 3.3, y: 0, z: -1.861 },
        rotation: { x: 0, y: 0, z: 0, w: -1 },
      },
      {
        id: 'rocket',
        position: { x: -0.017, y: -0.12, z: 0.086 },
        rotation: { x: 0, y: 0.216, z: 0, w: 0.976 },
      },
      {
        id: 'firetruck',
        position: { x: -1.608, y: 0, z: 1.924 },
        rotation: { x: 0, y: 0.965, z: 0, w: 0.264 },
      },
      {
        id: 'train',
        position: { x: -3.344, y: 0, z: 0.202 },
        rotation: { x: 0, y: 0.518, z: 0, w: -0.855 },
      },
      {
        id: 'plane',
        position: { x: -1.796, y: -0.243, z: -1.799 },
        rotation: { x: 0.076, y: 0.737, z: -0.083, w: 0.667 },
      },
      {
        id: 'bus',
        position: { x: 0.135, y: 0, z: -1.842 },
        rotation: { x: 0, y: 0.907, z: 0, w: -0.42 },
      },
      {
        id: 'rocket',
        position: { x: 1.511, y: -0.12, z: -1.892 },
        rotation: { x: 0, y: 0.523, z: 0, w: 0.852 },
      },
    ],
    [
      {
        id: 'train',
        position: { x: 0.006, y: 0, z: 0.103 },
        rotation: { x: 0, y: 0.133, z: 0, w: -0.991 },
      },
      {
        id: 'firetruck',
        position: { x: 0.14, y: 0, z: 2.232 },
        rotation: { x: 0, y: 0.998, z: 0, w: -0.065 },
      },
      {
        id: 'rocket',
        position: { x: -1.696, y: -0.12, z: -1.786 },
        rotation: { x: 0, y: -0.016, z: 0, w: 1 },
      },
      {
        id: 'bus',
        position: { x: 3.343, y: 0, z: -1.817 },
        rotation: { x: 0, y: 0.883, z: 0, w: -0.469 },
      },
      {
        id: 'plane',
        position: { x: -3.189, y: -0.236, z: -1.743 },
        rotation: { x: -0.1, y: 0.141, z: 0.022, w: 0.985 },
      },
      {
        id: 'rocket',
        position: { x: -1.875, y: -0.12, z: -0.17 },
        rotation: { x: 0, y: 0.724, z: 0, w: -0.69 },
      },
      {
        id: 'bus',
        position: { x: 1.588, y: 0.022, z: -1.778 },
        rotation: { x: -0.029, y: 0.199, z: 0.008, w: 0.98 },
      },
      {
        id: 'train',
        position: { x: -2.356, y: 0.597, z: 0.814 },
        rotation: { x: -0.258, y: 0.638, z: 0.684, w: 0.241 },
      },
      {
        id: 'plane',
        position: { x: 0.057, y: -0.219, z: -1.859 },
        rotation: { x: -0.115, y: 0.305, z: 0.053, w: 0.944 },
      },
      {
        id: 'firetruck',
        position: { x: -2.807, y: 0.847, z: -0.795 },
        rotation: { x: -0.297, y: 0.372, z: 0.543, w: 0.692 },
      },
    ],
    [
      {
        id: 'bus',
        position: { x: -0.087, y: 0, z: 1.622 },
        rotation: { x: 0.001, y: 0.981, z: 0, w: -0.192 },
      },
      {
        id: 'plane',
        position: { x: -3.437, y: -0.256, z: -0.055 },
        rotation: { x: 0.04, y: 0.262, z: 0.013, w: -0.964 },
      },
      {
        id: 'firetruck',
        position: { x: 2.016, y: 0.071, z: -1.689 },
        rotation: { x: 0.081, y: 0.613, z: 0.063, w: -0.783 },
      },
      {
        id: 'rocket',
        position: { x: 3.299, y: -0.12, z: -1.814 },
        rotation: { x: 0, y: 0.851, z: 0, w: 0.526 },
      },
      {
        id: 'train',
        position: { x: -3.295, y: 0.006, z: -1.471 },
        rotation: { x: -0.009, y: 0.006, z: 0, w: -1 },
      },
      {
        id: 'rocket',
        position: { x: -1.795, y: -0.12, z: 1.993 },
        rotation: { x: 0, y: 0.519, z: 0, w: 0.855 },
      },
      {
        id: 'train',
        position: { x: -1.693, y: 0, z: -0.067 },
        rotation: { x: 0, y: 0.702, z: 0, w: 0.712 },
      },
      {
        id: 'plane',
        position: { x: 0.753, y: -0.167, z: -1.834 },
        rotation: { x: -0.105, y: 0.888, z: -0.099, w: -0.436 },
      },
      {
        id: 'firetruck',
        position: { x: 0.01, y: 0, z: -0.106 },
        rotation: { x: 0, y: 0.995, z: 0, w: -0.101 },
      },
      {
        id: 'bus',
        position: { x: -1.199, y: 0.024, z: -2.087 },
        rotation: { x: 0.018, y: 0.991, z: -0.005, w: -0.133 },
      },
    ],
  ],
  15: [
    [
      {
        id: 'plane',
        position: { x: -3.477, y: -0.26, z: -1.928 },
        rotation: { x: -0.018, y: 0.368, z: 0.007, w: 0.929 },
      },
      {
        id: 'train',
        position: { x: -1.189, y: 0.003, z: -0.038 },
        rotation: { x: 0.002, y: 0.771, z: 0.002, w: 0.637 },
      },
      {
        id: 'bus',
        position: { x: -0.089, y: 0, z: 1.757 },
        rotation: { x: 0, y: 0.869, z: 0, w: -0.495 },
      },
      {
        id: 'firetruck',
        position: { x: 3.273, y: 0, z: -1.759 },
        rotation: { x: 0, y: 0.375, z: 0, w: -0.927 },
      },
      {
        id: 'rocket',
        position: { x: 0.279, y: -0.054, z: 0.122 },
        rotation: { x: -0.059, y: 0.325, z: -0.022, w: -0.944 },
      },
      {
        id: 'firetruck',
        position: { x: -1.872, y: 0.013, z: 1.706 },
        rotation: { x: 0.017, y: 0.564, z: 0.012, w: -0.826 },
      },
      {
        id: 'train',
        position: { x: -3.2, y: 0, z: -0.019 },
        rotation: { x: 0, y: 0.135, z: 0, w: 0.991 },
      },
      {
        id: 'plane',
        position: { x: -1.556, y: -0.135, z: -1.97 },
        rotation: { x: -0.114, y: 0.889, z: -0.046, w: -0.441 },
      },
      {
        id: 'bus',
        position: { x: -0.036, y: 0.032, z: -1.863 },
        rotation: { x: 0.013, y: 0.996, z: -0.03, w: 0.082 },
      },
      {
        id: 'rocket',
        position: { x: 1.629, y: -0.118, z: -2.003 },
        rotation: { x: 0.002, y: 0.668, z: -0.002, w: 0.744 },
      },
      {
        id: 'bus',
        position: { x: -3.39, y: 0, z: 1.826 },
        rotation: { x: 0, y: 0.796, z: 0, w: -0.605 },
      },
      {
        id: 'rocket',
        position: { x: 1.794, y: 1.327, z: -2.041 },
        rotation: { x: 0.13, y: 0.832, z: 0.51, w: 0.172 },
      },
      {
        id: 'train',
        position: { x: 0.391, y: 1.452, z: -1.621 },
        rotation: { x: 0.492, y: 0.535, z: -0.007, w: 0.687 },
      },
      {
        id: 'plane',
        position: { x: -3.122, y: 1.075, z: 0.112 },
        rotation: { x: 0.247, y: 0.627, z: 0.056, w: -0.737 },
      },
      {
        id: 'firetruck',
        position: { x: -3.198, y: 0.759, z: -1.942 },
        rotation: { x: 0.034, y: 0.082, z: -0.073, w: 0.993 },
      },
    ],
    [
      {
        id: 'train',
        position: { x: -0.113, y: 0, z: -0.072 },
        rotation: { x: 0, y: 0.277, z: 0, w: 0.961 },
      },
      {
        id: 'firetruck',
        position: { x: 0.08, y: 0.027, z: 1.698 },
        rotation: { x: -0.008, y: 0.375, z: 0.02, w: -0.927 },
      },
      {
        id: 'rocket',
        position: { x: -1.885, y: -0.12, z: -1.999 },
        rotation: { x: 0, y: 0.667, z: 0, w: 0.745 },
      },
      {
        id: 'bus',
        position: { x: 3.388, y: 0, z: -1.813 },
        rotation: { x: 0, y: 0.826, z: 0, w: 0.564 },
      },
      {
        id: 'plane',
        position: { x: -3.513, y: -0.26, z: -1.976 },
        rotation: { x: 0.008, y: 0.935, z: -0.021, w: 0.353 },
      },
      {
        id: 'rocket',
        position: { x: -1.801, y: -0.12, z: -0.11 },
        rotation: { x: 0, y: 0.991, z: 0, w: -0.136 },
      },
      {
        id: 'bus',
        position: { x: 1.512, y: 0, z: -1.838 },
        rotation: { x: 0, y: 0.702, z: 0, w: -0.712 },
      },
      {
        id: 'train',
        position: { x: -1.648, y: 0.001, z: 1.738 },
        rotation: { x: 0.001, y: 0.94, z: -0.002, w: 0.342 },
      },
      {
        id: 'plane',
        position: { x: 0.006, y: -0.153, z: -2.067 },
        rotation: { x: 0.165, y: 0.287, z: 0.007, w: 0.944 },
      },
      {
        id: 'firetruck',
        position: { x: -3.345, y: 0, z: 1.757 },
        rotation: { x: -0.001, y: 0.405, z: 0, w: -0.914 },
      },
      {
        id: 'plane',
        position: { x: -3.438, y: -0.246, z: -0.139 },
        rotation: { x: -0.09, y: 0.45, z: 0.046, w: 0.887 },
      },
      {
        id: 'firetruck',
        position: { x: -1.535, y: 1.507, z: 1.747 },
        rotation: { x: -0.265, y: 0.22, z: 0.146, w: 0.927 },
      },
      {
        id: 'train',
        position: { x: -1.959, y: 1.106, z: -0.159 },
        rotation: { x: -0.375, y: 0.561, z: 0.346, w: 0.651 },
      },
      {
        id: 'rocket',
        position: { x: -3.529, y: 0.712, z: -1.977 },
        rotation: { x: -0.14, y: 0.014, z: -0.129, w: -0.982 },
      },
      {
        id: 'bus',
        position: { x: -0.018, y: 0.934, z: -1.747 },
        rotation: { x: -0.252, y: -0.053, z: 0.197, w: 0.946 },
      },
    ],
    [
      {
        id: 'bus',
        position: { x: 0.35, y: 0, z: 1.81 },
        rotation: { x: 0, y: 0.337, z: 0, w: 0.942 },
      },
      {
        id: 'plane',
        position: { x: -3.335, y: -0.096, z: 0.138 },
        rotation: { x: 0, y: 0.996, z: 0.033, w: 0.082 },
      },
      {
        id: 'firetruck',
        position: { x: 1.763, y: 0, z: -1.778 },
        rotation: { x: 0, y: 0.645, z: 0, w: -0.764 },
      },
      {
        id: 'rocket',
        position: { x: 3.196, y: -0.119, z: -1.769 },
        rotation: { x: -0.001, y: 0.724, z: 0, w: -0.69 },
      },
      {
        id: 'train',
        position: { x: -3.362, y: 0, z: -1.729 },
        rotation: { x: 0, y: 0.452, z: 0, w: -0.892 },
      },
      {
        id: 'rocket',
        position: { x: -1.688, y: -0.115, z: 1.731 },
        rotation: { x: 0.003, y: 0.722, z: -0.004, w: 0.692 },
      },
      {
        id: 'train',
        position: { x: -1.434, y: 0.027, z: -0.088 },
        rotation: { x: -0.019, y: 0.981, z: -0.004, w: 0.192 },
      },
      {
        id: 'plane',
        position: { x: 0.174, y: -0.26, z: -1.95 },
        rotation: { x: -0.002, y: 0.451, z: 0.001, w: 0.893 },
      },
      {
        id: 'firetruck',
        position: { x: 0.284, y: 0, z: -0.018 },
        rotation: { x: 0, y: 0.836, z: 0, w: -0.549 },
      },
      {
        id: 'bus',
        position: { x: -1.539, y: 0, z: -1.905 },
        rotation: { x: 0, y: 0.992, z: 0, w: 0.128 },
      },
      {
        id: 'train',
        position: { x: -3.42, y: 0, z: 1.841 },
        rotation: { x: 0, y: 0.911, z: 0, w: -0.413 },
      },
      {
        id: 'firetruck',
        position: { x: -1.688, y: 1.504, z: 1.824 },
        rotation: { x: -0.253, y: 0.829, z: -0.266, w: -0.421 },
      },
      {
        id: 'rocket',
        position: { x: 3.173, y: 1.363, z: -1.715 },
        rotation: { x: -0.254, y: 0.1, z: -0.332, w: 0.903 },
      },
      {
        id: 'bus',
        position: { x: -0.312, y: 1.469, z: -1.865 },
        rotation: { x: 0.403, y: 0.446, z: -0.356, w: 0.715 },
      },
      {
        id: 'plane',
        position: { x: -1.609, y: 1.353, z: 0.17 },
        rotation: { x: 0.071, y: 0.331, z: -0.243, w: -0.909 },
      },
    ],
  ],
};
