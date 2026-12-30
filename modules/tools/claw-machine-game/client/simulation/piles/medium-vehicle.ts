// pnpm settle-claw-piles로 만든 파일. 직접 고치지 않는다.
import type { DollPlacement } from '../claw-simulation.ts';

/** 인형 수마다 물리로 가라앉혀 둔 인형 배치 */
export const MEDIUM_VEHICLE_PILES: Readonly<
  Record<number, readonly (readonly DollPlacement[])[]>
> = {
  10: [
    [
      {
        id: 'bulldozer',
        position: { x: -3.309, y: -0.03, z: -1.92 },
        rotation: { x: 0, y: 0.584, z: 0, w: -0.812 },
      },
      {
        id: 'train',
        position: { x: -1.732, y: 0, z: -0.031 },
        rotation: { x: 0, y: 0.695, z: 0, w: 0.719 },
      },
      {
        id: 'plane',
        position: { x: 0.216, y: -0.178, z: 1.861 },
        rotation: { x: 0.042, y: 0.046, z: 0.06, w: -0.996 },
      },
      {
        id: 'excavator',
        position: { x: 3.154, y: -0.03, z: -1.812 },
        rotation: { x: 0, y: 0.034, z: -0.001, w: -0.999 },
      },
      {
        id: 'firetruck',
        position: { x: -0.12, y: 0, z: 0.039 },
        rotation: { x: 0, y: 0.014, z: 0, w: 1 },
      },
      {
        id: 'ambulance',
        position: { x: -1.888, y: 0, z: 1.713 },
        rotation: { x: 0, y: 0.052, z: 0, w: -0.999 },
      },
      {
        id: 'bus',
        position: { x: -3.416, y: 0, z: 0.179 },
        rotation: { x: 0, y: 1, z: 0, w: 0.003 },
      },
      {
        id: 'rocket',
        position: { x: -1.732, y: -0.12, z: -1.862 },
        rotation: { x: 0, y: 0.966, z: 0, w: 0.26 },
      },
      {
        id: 'police',
        position: { x: -0.359, y: 0.024, z: -1.773 },
        rotation: { x: 0.007, y: 0.45, z: 0.016, w: 0.893 },
      },
      {
        id: 'mixer',
        position: { x: 1.032, y: 0.054, z: -1.806 },
        rotation: { x: 0.023, y: 0.231, z: -0.022, w: -0.973 },
      },
    ],
    [
      {
        id: 'rocket',
        position: { x: -0.005, y: -0.12, z: -0.196 },
        rotation: { x: 0, y: 0.474, z: 0, w: 0.881 },
      },
      {
        id: 'ambulance',
        position: { x: 0.059, y: 0, z: 1.785 },
        rotation: { x: 0, y: 0.753, z: 0, w: 0.658 },
      },
      {
        id: 'police',
        position: { x: -1.817, y: 0.081, z: -1.901 },
        rotation: { x: 0.058, y: 0.994, z: 0.006, w: 0.093 },
      },
      {
        id: 'excavator',
        position: { x: 3.295, y: 0.062, z: -1.8 },
        rotation: { x: 0.047, y: 0.788, z: 0.036, w: 0.613 },
      },
      {
        id: 'train',
        position: { x: -3.491, y: 0.064, z: -1.76 },
        rotation: { x: 0.044, y: 0.562, z: 0.012, w: 0.826 },
      },
      {
        id: 'mixer',
        position: { x: -1.797, y: 0.034, z: -0.225 },
        rotation: { x: -0.035, y: 0.728, z: -0.037, w: -0.683 },
      },
      {
        id: 'bus',
        position: { x: 1.465, y: 0, z: -1.8 },
        rotation: { x: 0, y: 0.712, z: 0, w: -0.702 },
      },
      {
        id: 'firetruck',
        position: { x: -1.576, y: 0.033, z: 1.839 },
        rotation: { x: -0.033, y: 0.386, z: 0.021, w: 0.922 },
      },
      {
        id: 'plane',
        position: { x: 0.113, y: -0.243, z: -1.846 },
        rotation: { x: -0.098, y: 0.483, z: 0.055, w: 0.869 },
      },
      {
        id: 'bulldozer',
        position: { x: -3.529, y: -0.03, z: 1.884 },
        rotation: { x: 0, y: 0.7, z: 0, w: 0.714 },
      },
    ],
    [
      {
        id: 'bus',
        position: { x: 0.126, y: 0.027, z: 1.943 },
        rotation: { x: 0.023, y: 0.997, z: 0.002, w: 0.073 },
      },
      {
        id: 'firetruck',
        position: { x: -3.367, y: 0.008, z: 0.124 },
        rotation: { x: 0.006, y: 0.894, z: -0.012, w: 0.449 },
      },
      {
        id: 'rocket',
        position: { x: 1.853, y: 0.001, z: -2.015 },
        rotation: { x: 0.027, y: 0.235, z: -0.11, w: -0.965 },
      },
      {
        id: 'police',
        position: { x: 3.196, y: 0, z: -1.812 },
        rotation: { x: 0, y: 0.975, z: 0, w: -0.224 },
      },
      {
        id: 'train',
        position: { x: -3.448, y: 0.017, z: -1.802 },
        rotation: { x: -0.012, y: 0.89, z: 0.023, w: 0.455 },
      },
      {
        id: 'mixer',
        position: { x: -1.917, y: 0, z: 1.777 },
        rotation: { x: 0, y: 0.989, z: 0, w: -0.148 },
      },
      {
        id: 'plane',
        position: { x: -1.732, y: -0.141, z: -0.065 },
        rotation: { x: -0.055, y: 0.247, z: -0.072, w: 0.965 },
      },
      {
        id: 'ambulance',
        position: { x: 0.416, y: 0.066, z: -1.767 },
        rotation: { x: -0.025, y: 0.445, z: -0.044, w: -0.894 },
      },
      {
        id: 'bulldozer',
        position: { x: 0.04, y: 0.021, z: -0.052 },
        rotation: { x: 0.041, y: 0.384, z: -0.017, w: 0.922 },
      },
      {
        id: 'excavator',
        position: { x: -1.609, y: 0.032, z: -1.903 },
        rotation: { x: 0.039, y: 0.986, z: -0.007, w: -0.163 },
      },
    ],
  ],
  15: [
    [
      {
        id: 'bulldozer',
        position: { x: -3.308, y: -0.03, z: -1.919 },
        rotation: { x: 0, y: 0.585, z: 0, w: -0.811 },
      },
      {
        id: 'train',
        position: { x: -1.724, y: 0.001, z: -0.037 },
        rotation: { x: 0, y: 0.704, z: 0.002, w: 0.71 },
      },
      {
        id: 'plane',
        position: { x: 0.239, y: -0.164, z: 1.84 },
        rotation: { x: 0.022, y: 0.055, z: 0.07, w: -0.996 },
      },
      {
        id: 'excavator',
        position: { x: 3.154, y: -0.029, z: -1.818 },
        rotation: { x: -0.001, y: 0.034, z: 0, w: -0.999 },
      },
      {
        id: 'firetruck',
        position: { x: -0.119, y: 0, z: 0.038 },
        rotation: { x: 0, y: 0.013, z: 0, w: 1 },
      },
      {
        id: 'ambulance',
        position: { x: -1.849, y: 0.004, z: 1.692 },
        rotation: { x: 0.004, y: 0.055, z: 0.001, w: -0.998 },
      },
      {
        id: 'bus',
        position: { x: -3.411, y: 0, z: 0.178 },
        rotation: { x: 0, y: 1, z: 0, w: -0.01 },
      },
      {
        id: 'rocket',
        position: { x: -1.735, y: -0.12, z: -1.856 },
        rotation: { x: 0, y: 0.968, z: 0, w: 0.25 },
      },
      {
        id: 'police',
        position: { x: -0.401, y: 0.038, z: -1.778 },
        rotation: { x: 0.028, y: 0.454, z: 0.006, w: 0.89 },
      },
      {
        id: 'mixer',
        position: { x: 1.019, y: 0.021, z: -1.825 },
        rotation: { x: 0.017, y: 0.228, z: -0.004, w: -0.973 },
      },
      {
        id: 'excavator',
        position: { x: -3.557, y: 0.012, z: 1.708 },
        rotation: { x: 0.019, y: 0.683, z: -0.02, w: -0.73 },
      },
      {
        id: 'train',
        position: { x: 1.713, y: 1.185, z: -1.551 },
        rotation: { x: 0.138, y: 0.69, z: 0.041, w: -0.709 },
      },
      {
        id: 'plane',
        position: { x: -0.029, y: 1.288, z: -1.785 },
        rotation: { x: -0.174, y: 0.801, z: -0.103, w: -0.564 },
      },
      {
        id: 'bulldozer',
        position: { x: -3.274, y: 1.511, z: -0.027 },
        rotation: { x: 0.005, y: 0.012, z: -0.04, w: -0.999 },
      },
      {
        id: 'bus',
        position: { x: -3.319, y: 1.523, z: -1.992 },
        rotation: { x: -0.162, y: 0.688, z: 0.168, w: -0.687 },
      },
    ],
    [
      {
        id: 'rocket',
        position: { x: 0.331, y: -0.106, z: -0.032 },
        rotation: { x: -0.004, y: 0.309, z: -0.013, w: 0.951 },
      },
      {
        id: 'ambulance',
        position: { x: 0.044, y: 0, z: 1.838 },
        rotation: { x: 0, y: 0.706, z: 0, w: 0.708 },
      },
      {
        id: 'police',
        position: { x: -0.64, y: 0.191, z: -1.546 },
        rotation: { x: 0.129, y: 0.972, z: 0.03, w: 0.193 },
      },
      {
        id: 'excavator',
        position: { x: 3.74, y: 0.006, z: -1.702 },
        rotation: { x: 0.017, y: 0.743, z: 0.016, w: 0.669 },
      },
      {
        id: 'train',
        position: { x: -2.265, y: 0.198, z: -1.705 },
        rotation: { x: -0.226, y: 0.278, z: 0.047, w: 0.932 },
      },
      {
        id: 'mixer',
        position: { x: -1.786, y: 0.019, z: -0.245 },
        rotation: { x: -0.02, y: 0.711, z: -0.021, w: -0.702 },
      },
      {
        id: 'bus',
        position: { x: 2.501, y: 0.046, z: -1.805 },
        rotation: { x: 0.051, y: 0.656, z: 0.045, w: -0.752 },
      },
      {
        id: 'firetruck',
        position: { x: -1.536, y: 0.023, z: 1.822 },
        rotation: { x: -0.018, y: 0.382, z: 0.015, w: 0.924 },
      },
      {
        id: 'plane',
        position: { x: 1.263, y: -0.226, z: -1.598 },
        rotation: { x: -0.092, y: 0.585, z: 0.081, w: 0.801 },
      },
      {
        id: 'bulldozer',
        position: { x: -3.692, y: 0, z: 1.943 },
        rotation: { x: -0.009, y: 0.653, z: 0.016, w: 0.757 },
      },
      {
        id: 'bulldozer',
        position: { x: -3.291, y: 0.182, z: -0.21 },
        rotation: { x: 0.11, y: 0.765, z: 0.001, w: 0.635 },
      },
      {
        id: 'excavator',
        position: { x: -1.571, y: 1.385, z: 1.762 },
        rotation: { x: -0.027, y: 0.982, z: 0.001, w: 0.187 },
      },
      {
        id: 'train',
        position: { x: -1.562, y: 1.927, z: -0.054 },
        rotation: { x: 0.464, y: 0.546, z: -0.446, w: 0.537 },
      },
      {
        id: 'firetruck',
        position: { x: -3.338, y: 1.861, z: -2.286 },
        rotation: { x: -0.048, y: 0, z: 0.001, w: 0.999 },
      },
      {
        id: 'police',
        position: { x: -0.235, y: 1.396, z: -1.597 },
        rotation: { x: -0.4, y: 0.059, z: -0.133, w: 0.905 },
      },
    ],
    [
      {
        id: 'bus',
        position: { x: 0.42, y: 0, z: 1.868 },
        rotation: { x: 0, y: 0.994, z: 0, w: 0.112 },
      },
      {
        id: 'firetruck',
        position: { x: -3.288, y: 0.001, z: -0.013 },
        rotation: { x: -0.002, y: 0.911, z: 0.003, w: 0.412 },
      },
      {
        id: 'rocket',
        position: { x: 1.838, y: -0.023, z: -2.023 },
        rotation: { x: 0.023, y: 0.246, z: -0.089, w: -0.965 },
      },
      {
        id: 'police',
        position: { x: 3.206, y: 0, z: -1.802 },
        rotation: { x: 0, y: 0.973, z: 0, w: -0.23 },
      },
      {
        id: 'train',
        position: { x: -3.451, y: 0.097, z: -1.925 },
        rotation: { x: 0.027, y: 0.897, z: 0.062, w: 0.436 },
      },
      {
        id: 'mixer',
        position: { x: -1.661, y: 0.178, z: 1.617 },
        rotation: { x: 0.055, y: 0.978, z: -0.104, w: -0.174 },
      },
      {
        id: 'plane',
        position: { x: -1.531, y: -0.216, z: -0.451 },
        rotation: { x: 0.116, y: 0.227, z: -0.046, w: 0.966 },
      },
      {
        id: 'ambulance',
        position: { x: 0.52, y: 0.079, z: -1.704 },
        rotation: { x: -0.017, y: 0.466, z: -0.054, w: -0.883 },
      },
      {
        id: 'bulldozer',
        position: { x: 0.043, y: 0.031, z: -0.015 },
        rotation: { x: 0.041, y: 0.356, z: -0.021, w: 0.933 },
      },
      {
        id: 'excavator',
        position: { x: -1.556, y: 0.009, z: -1.982 },
        rotation: { x: 0.025, y: 0.99, z: -0.004, w: -0.142 },
      },
      {
        id: 'ambulance',
        position: { x: -3.459, y: 0.212, z: 1.798 },
        rotation: { x: 0.088, y: 0.5, z: -0.051, w: -0.86 },
      },
      {
        id: 'police',
        position: { x: -2.036, y: 1.587, z: 1.768 },
        rotation: { x: 0.155, y: 0.229, z: -0.03, w: 0.961 },
      },
      {
        id: 'excavator',
        position: { x: 3.405, y: 1.348, z: -1.735 },
        rotation: { x: 0, y: 0.433, z: 0, w: -0.902 },
      },
      {
        id: 'rocket',
        position: { x: 0.016, y: 1.153, z: -1.45 },
        rotation: { x: 0.305, y: -0.114, z: 0.373, w: 0.869 },
      },
      {
        id: 'mixer',
        position: { x: -1.638, y: 0.969, z: -0.013 },
        rotation: { x: -0.234, y: 0.701, z: -0.064, w: 0.671 },
      },
    ],
  ],
  20: [
    [
      {
        id: 'rocket',
        position: { x: 0.023, y: -0.12, z: -0.174 },
        rotation: { x: 0, y: 0.998, z: 0, w: -0.07 },
      },
      {
        id: 'ambulance',
        position: { x: -0.142, y: 0, z: 1.72 },
        rotation: { x: 0, y: 0.763, z: 0.001, w: -0.647 },
      },
      {
        id: 'police',
        position: { x: -1.928, y: 0.063, z: -1.93 },
        rotation: { x: 0.042, y: 0.959, z: -0.01, w: 0.279 },
      },
      {
        id: 'excavator',
        position: { x: 3.425, y: 0.007, z: -1.934 },
        rotation: { x: 0.027, y: 0.412, z: -0.014, w: 0.911 },
      },
      {
        id: 'train',
        position: { x: -3.252, y: 0.058, z: -1.695 },
        rotation: { x: 0.031, y: 0.342, z: -0.01, w: -0.939 },
      },
      {
        id: 'mixer',
        position: { x: -1.919, y: 0.33, z: -0.27 },
        rotation: { x: 0.185, y: 0.523, z: 0.029, w: 0.832 },
      },
      {
        id: 'bus',
        position: { x: 1.528, y: 0.014, z: -1.498 },
        rotation: { x: 0.009, y: 0.061, z: -0.009, w: 0.998 },
      },
      {
        id: 'firetruck',
        position: { x: -1.657, y: 0.141, z: 1.746 },
        rotation: { x: 0.074, y: 0.566, z: -0.107, w: 0.814 },
      },
      {
        id: 'plane',
        position: { x: -0.444, y: -0.199, z: -2.001 },
        rotation: { x: 0.018, y: 0.349, z: 0.054, w: -0.936 },
      },
      {
        id: 'bulldozer',
        position: { x: -3.193, y: 0.184, z: 1.893 },
        rotation: { x: -0.129, y: 0.18, z: 0.06, w: 0.973 },
      },
      {
        id: 'bulldozer',
        position: { x: -3.352, y: 0.103, z: 0.083 },
        rotation: { x: 0.027, y: 0.445, z: 0.075, w: 0.892 },
      },
      {
        id: 'excavator',
        position: { x: -0.888, y: 1.535, z: 1.606 },
        rotation: { x: 0.035, y: 0.435, z: -0.018, w: 0.9 },
      },
      {
        id: 'train',
        position: { x: -1.051, y: 1.807, z: -0.15 },
        rotation: { x: -0.253, y: 0.007, z: 0.099, w: -0.962 },
      },
      {
        id: 'firetruck',
        position: { x: -3.798, y: 1.692, z: -1.421 },
        rotation: { x: -0.05, y: 0.706, z: 0.019, w: -0.706 },
      },
      {
        id: 'police',
        position: { x: 0.293, y: 1.2, z: -1.5 },
        rotation: { x: 0.075, y: 0.635, z: -0.215, w: -0.738 },
      },
      {
        id: 'ambulance',
        position: { x: 3.444, y: 1.4, z: -1.557 },
        rotation: { x: -0.122, y: 0.789, z: 0.248, w: -0.549 },
      },
      {
        id: 'plane',
        position: { x: -1.721, y: 1.171, z: -1.815 },
        rotation: { x: 0.058, y: 0.402, z: 0.059, w: -0.912 },
      },
      {
        id: 'mixer',
        position: { x: -3.446, y: 1.585, z: 2.019 },
        rotation: { x: 0.159, y: -0.015, z: -0.159, w: 0.974 },
      },
      {
        id: 'bus',
        position: { x: 1.996, y: 1.448, z: -1.867 },
        rotation: { x: -0.051, y: 0.223, z: -0.058, w: 0.972 },
      },
      {
        id: 'ambulance',
        position: { x: -3.341, y: 1.545, z: 0.606 },
        rotation: { x: 0.04, y: 0.545, z: -0.176, w: 0.819 },
      },
    ],
    [
      {
        id: 'bus',
        position: { x: 0.178, y: 0.086, z: 1.696 },
        rotation: { x: 0.057, y: 0.749, z: 0.03, w: 0.66 },
      },
      {
        id: 'firetruck',
        position: { x: -3.199, y: 0, z: -0.011 },
        rotation: { x: 0, y: 0.982, z: 0, w: 0.19 },
      },
      {
        id: 'rocket',
        position: { x: 2.184, y: -0.002, z: -1.705 },
        rotation: { x: 0.098, y: 0.45, z: -0.05, w: 0.886 },
      },
      {
        id: 'police',
        position: { x: 3.471, y: 0.011, z: -1.663 },
        rotation: { x: 0.01, y: 0.836, z: 0.016, w: -0.548 },
      },
      {
        id: 'train',
        position: { x: -3.101, y: 0.094, z: -2.207 },
        rotation: { x: -0.023, y: 0.983, z: 0.121, w: 0.14 },
      },
      {
        id: 'mixer',
        position: { x: -1.412, y: 0, z: 1.661 },
        rotation: { x: 0, y: 0.876, z: 0, w: -0.482 },
      },
      {
        id: 'plane',
        position: { x: -1.359, y: -0.165, z: 0.169 },
        rotation: { x: 0.024, y: 0.906, z: -0.1, w: -0.411 },
      },
      {
        id: 'ambulance',
        position: { x: 0.858, y: 0.063, z: -2.032 },
        rotation: { x: 0.019, y: 0.207, z: -0.04, w: 0.977 },
      },
      {
        id: 'bulldozer',
        position: { x: 0.243, y: -0.005, z: -0.06 },
        rotation: { x: 0.021, y: 0.302, z: -0.008, w: 0.953 },
      },
      {
        id: 'excavator',
        position: { x: -1.08, y: 0.164, z: -2.049 },
        rotation: { x: -0.167, y: 0.153, z: -0.026, w: -0.974 },
      },
      {
        id: 'ambulance',
        position: { x: -3.205, y: 0.058, z: 1.503 },
        rotation: { x: 0.021, y: 0.967, z: -0.082, w: 0.24 },
      },
      {
        id: 'police',
        position: { x: -1.39, y: 1.532, z: 1.764 },
        rotation: { x: -0.122, y: 0.692, z: 0.141, w: 0.697 },
      },
      {
        id: 'excavator',
        position: { x: 3.442, y: 1.385, z: -1.928 },
        rotation: { x: 0.018, y: 0.907, z: 0.014, w: 0.421 },
      },
      {
        id: 'rocket',
        position: { x: -0.175, y: 1.941, z: -1.861 },
        rotation: { x: 0.207, y: 0.597, z: -0.543, w: 0.552 },
      },
      {
        id: 'mixer',
        position: { x: -1.623, y: 1.441, z: 0.057 },
        rotation: { x: 0.034, y: 0.213, z: 0.043, w: 0.976 },
      },
      {
        id: 'train',
        position: { x: 1.677, y: 1.64, z: -1.735 },
        rotation: { x: -0.037, y: 0.944, z: -0.044, w: -0.326 },
      },
      {
        id: 'plane',
        position: { x: -3.533, y: 1.243, z: 0.613 },
        rotation: { x: -0.007, y: 0.445, z: -0.042, w: -0.895 },
      },
      {
        id: 'bus',
        position: { x: -2.937, y: 1.35, z: 2.138 },
        rotation: { x: -0.179, y: 0.979, z: 0.097, w: -0.018 },
      },
      {
        id: 'bulldozer',
        position: { x: -3.372, y: 1.673, z: -1.897 },
        rotation: { x: -0.146, y: 0.708, z: -0.015, w: -0.691 },
      },
      {
        id: 'excavator',
        position: { x: -1.781, y: 1.777, z: -1.462 },
        rotation: { x: 0.029, y: 0.969, z: 0.206, w: -0.133 },
      },
    ],
    [
      {
        id: 'ambulance',
        position: { x: -3.285, y: 0.116, z: 1.976 },
        rotation: { x: -0.014, y: -0.002, z: -0.018, w: -1 },
      },
      {
        id: 'plane',
        position: { x: 0.105, y: -0.255, z: 1.726 },
        rotation: { x: 0.058, y: 0.426, z: -0.027, w: 0.902 },
      },
      {
        id: 'bus',
        position: { x: 1.436, y: 0.06, z: -1.821 },
        rotation: { x: -0.026, y: 0.503, z: 0.042, w: -0.863 },
      },
      {
        id: 'mixer',
        position: { x: -1.622, y: 0.002, z: -1.73 },
        rotation: { x: 0.004, y: 0.715, z: -0.003, w: 0.699 },
      },
      {
        id: 'train',
        position: { x: -3.181, y: 0, z: -0.162 },
        rotation: { x: 0, y: 0.32, z: 0, w: 0.947 },
      },
      {
        id: 'police',
        position: { x: 3.331, y: 0, z: -1.792 },
        rotation: { x: 0, y: 0.405, z: 0, w: 0.914 },
      },
      {
        id: 'rocket',
        position: { x: -0.12, y: -0.12, z: 0.063 },
        rotation: { x: 0, y: 0.716, z: 0, w: 0.698 },
      },
      {
        id: 'firetruck',
        position: { x: -3.309, y: 0.003, z: -1.694 },
        rotation: { x: 0.005, y: 0.038, z: -0.001, w: 0.999 },
      },
      {
        id: 'excavator',
        position: { x: -1.641, y: -0.031, z: 1.906 },
        rotation: { x: 0, y: 0.828, z: 0, w: 0.56 },
      },
      {
        id: 'bulldozer',
        position: { x: -0.224, y: -0.027, z: -1.911 },
        rotation: { x: 0.002, y: 0.478, z: -0.002, w: -0.878 },
      },
      {
        id: 'plane',
        position: { x: -1.464, y: 0.068, z: 0.056 },
        rotation: { x: 0.017, y: 0.817, z: 0.049, w: -0.575 },
      },
      {
        id: 'bus',
        position: { x: 3.359, y: 1.289, z: -1.314 },
        rotation: { x: 0.145, y: 0.758, z: 0.574, w: 0.274 },
      },
      {
        id: 'ambulance',
        position: { x: -1.453, y: 2.142, z: 1.671 },
        rotation: { x: 0.316, y: 0.431, z: 0.44, w: -0.722 },
      },
      {
        id: 'excavator',
        position: { x: -1.872, y: 1.529, z: -1.958 },
        rotation: { x: 0.049, y: 0.208, z: -0.084, w: -0.973 },
      },
      {
        id: 'firetruck',
        position: { x: -2.946, y: 1.697, z: -0.474 },
        rotation: { x: 0.033, y: 0.99, z: 0.077, w: 0.116 },
      },
      {
        id: 'bulldozer',
        position: { x: -0.376, y: 1.527, z: -1.47 },
        rotation: { x: 0.275, y: 0.736, z: 0.084, w: 0.613 },
      },
      {
        id: 'train',
        position: { x: 1.307, y: 1.512, z: -1.409 },
        rotation: { x: -0.036, y: 0.44, z: 0.036, w: -0.897 },
      },
      {
        id: 'police',
        position: { x: 0.249, y: 0.467, z: 1.788 },
        rotation: { x: -0.033, y: 0.316, z: 0.089, w: -0.944 },
      },
      {
        id: 'mixer',
        position: { x: -3.275, y: 1.39, z: -1.699 },
        rotation: { x: -0.002, y: 0.91, z: -0.003, w: 0.415 },
      },
      {
        id: 'rocket',
        position: { x: -1.488, y: 1.246, z: -0.355 },
        rotation: { x: 0.192, y: 0.887, z: 0.221, w: -0.358 },
      },
    ],
  ],
};
