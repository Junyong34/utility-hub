// pnpm settle-claw-piles로 만든 파일. 직접 고치지 않는다.
import type { DollCount } from '../../domain/play-settings.ts';
import type { DollPlacement } from './claw-simulation.ts';

/** 인형 수마다 물리로 가라앉혀 둔 인형 배치 */
export const PILES: Readonly<
  Record<DollCount, readonly (readonly DollPlacement[])[]>
> = {
  6: [
    [
      {
        id: 'raccoon',
        position: { x: -3.323, y: 0.539, z: -1.537 },
        rotation: { x: 0.472, y: 0.414, z: 0.515, w: 0.583 },
      },
      {
        id: 'sheep',
        position: { x: -1.66, y: 0.02, z: 0.052 },
        rotation: { x: 0, y: 0.022, z: 0, w: -1 },
      },
      {
        id: 'hedgehog',
        position: { x: -0.17, y: -0.02, z: 1.961 },
        rotation: { x: -0.049, y: 0.101, z: 0.006, w: 0.994 },
      },
      {
        id: 'fox',
        position: { x: 3.469, y: -0.023, z: -1.721 },
        rotation: { x: 0.053, y: 0.967, z: -0.175, w: 0.18 },
      },
      {
        id: 'tri',
        position: { x: 0.141, y: 0, z: 0.095 },
        rotation: { x: 0, y: 0.574, z: 0, w: -0.819 },
      },
      {
        id: 'trex',
        position: { x: -1.894, y: -0.016, z: 1.667 },
        rotation: { x: -0.069, y: 0.786, z: 0.09, w: 0.608 },
      },
    ],
    [
      {
        id: 'tri',
        position: { x: -0.057, y: 0, z: 0.071 },
        rotation: { x: 0, y: 0.066, z: 0, w: 0.998 },
      },
      {
        id: 'brachio',
        position: { x: -0.062, y: 0.04, z: 1.702 },
        rotation: { x: -0.022, y: 0.9, z: 0.011, w: -0.436 },
      },
      {
        id: 'hedgehog',
        position: { x: -1.822, y: 0.001, z: -1.925 },
        rotation: { x: -0.023, y: 0.08, z: 0.002, w: 0.997 },
      },
      {
        id: 'sheep',
        position: { x: 3.279, y: 0.02, z: -1.938 },
        rotation: { x: 0, y: 0.6, z: 0, w: -0.8 },
      },
      {
        id: 'otter',
        position: { x: -3.5, y: 0.021, z: -1.901 },
        rotation: { x: -0.12, y: 0.079, z: 0.118, w: 0.983 },
      },
      {
        id: 'trex',
        position: { x: -1.852, y: -0.016, z: 0.074 },
        rotation: { x: 0.005, y: 0.993, z: 0.113, w: -0.042 },
      },
    ],
    [
      {
        id: 'trex',
        position: { x: -0.016, y: -0.016, z: 1.797 },
        rotation: { x: 0.078, y: 0.717, z: 0.082, w: -0.687 },
      },
      {
        id: 'fox',
        position: { x: -3.329, y: -0.015, z: 0.177 },
        rotation: { x: 0.125, y: 0.881, z: -0.159, w: 0.427 },
      },
      {
        id: 'brachio',
        position: { x: 1.519, y: 0, z: -1.842 },
        rotation: { x: 0, y: 0.168, z: 0, w: -0.986 },
      },
      {
        id: 'sheep',
        position: { x: 3.473, y: 0.031, z: -1.845 },
        rotation: { x: 0.022, y: 0.49, z: -0.013, w: 0.871 },
      },
      {
        id: 'otter',
        position: { x: -3.49, y: 0.108, z: -1.902 },
        rotation: { x: 0.09, y: 0.744, z: 0.362, w: 0.554 },
      },
      {
        id: 'tri',
        position: { x: -1.795, y: 0, z: 1.787 },
        rotation: { x: 0, y: 0.738, z: 0, w: -0.675 },
      },
    ],
  ],
  12: [
    [
      {
        id: 'raccoon',
        position: { x: -3.479, y: 0.153, z: -1.826 },
        rotation: { x: 0.137, y: 0.695, z: 0.378, w: 0.596 },
      },
      {
        id: 'sheep',
        position: { x: -1.66, y: 0.02, z: 0.052 },
        rotation: { x: 0, y: 0.022, z: 0, w: -1 },
      },
      {
        id: 'hedgehog',
        position: { x: -0.17, y: -0.02, z: 1.961 },
        rotation: { x: -0.049, y: 0.101, z: 0.006, w: 0.994 },
      },
      {
        id: 'fox',
        position: { x: 3.476, y: -0.02, z: -1.687 },
        rotation: { x: 0.054, y: 0.972, z: -0.18, w: 0.142 },
      },
      {
        id: 'tri',
        position: { x: 0.141, y: 0, z: 0.095 },
        rotation: { x: 0, y: 0.574, z: 0, w: -0.819 },
      },
      {
        id: 'trex',
        position: { x: -1.916, y: 0.016, z: 1.695 },
        rotation: { x: 0.014, y: 0.776, z: -0.018, w: 0.63 },
      },
      {
        id: 'brachio',
        position: { x: -3.255, y: 0, z: 0.03 },
        rotation: { x: 0, y: 0.908, z: 0, w: -0.42 },
      },
      {
        id: 'otter',
        position: { x: -1.859, y: 0.155, z: -1.948 },
        rotation: { x: 0.035, y: 0.524, z: 0.419, w: 0.741 },
      },
      {
        id: 'sheep',
        position: { x: -0.025, y: 0.02, z: -1.974 },
        rotation: { x: 0, y: 0.659, z: 0, w: 0.752 },
      },
      {
        id: 'trex',
        position: { x: 1.525, y: -0.016, z: -1.938 },
        rotation: { x: 0.039, y: 0.933, z: 0.106, w: -0.34 },
      },
      {
        id: 'tri',
        position: { x: -3.295, y: 0.03, z: 1.8 },
        rotation: { x: -0.012, y: 0.948, z: 0.012, w: -0.317 },
      },
      {
        id: 'raccoon',
        position: { x: 3.421, y: 0.52, z: -0.707 },
        rotation: { x: 0.086, y: -0.025, z: 0.632, w: 0.77 },
      },
    ],
    [
      {
        id: 'tri',
        position: { x: -0.062, y: 0.003, z: 0.079 },
        rotation: { x: -0.001, y: 0.071, z: -0.003, w: 0.997 },
      },
      {
        id: 'brachio',
        position: { x: -0.063, y: 0.038, z: 1.704 },
        rotation: { x: -0.013, y: 0.9, z: 0.017, w: -0.435 },
      },
      {
        id: 'hedgehog',
        position: { x: -1.822, y: 0.001, z: -1.925 },
        rotation: { x: -0.023, y: 0.08, z: 0.002, w: 0.997 },
      },
      {
        id: 'sheep',
        position: { x: 3.244, y: 0.069, z: -1.763 },
        rotation: { x: 0.072, y: 0.432, z: 0.035, w: -0.898 },
      },
      {
        id: 'otter',
        position: { x: -3.5, y: 0.021, z: -1.901 },
        rotation: { x: -0.12, y: 0.079, z: 0.118, w: 0.983 },
      },
      {
        id: 'trex',
        position: { x: -1.861, y: 0.002, z: 0.057 },
        rotation: { x: 0.001, y: 0.999, z: 0.029, w: -0.02 },
      },
      {
        id: 'fox',
        position: { x: 1.596, y: 0.224, z: -1.746 },
        rotation: { x: 0.492, y: 0.386, z: 0.106, w: 0.773 },
      },
      {
        id: 'raccoon',
        position: { x: -1.7, y: 0.024, z: 1.732 },
        rotation: { x: -0.151, y: 0.825, z: 0.179, w: 0.514 },
      },
      {
        id: 'brachio',
        position: { x: -0.098, y: 0.008, z: -1.79 },
        rotation: { x: 0.004, y: 0.471, z: -0.006, w: -0.882 },
      },
      {
        id: 'sheep',
        position: { x: -3.506, y: 0.023, z: 1.702 },
        rotation: { x: -0.004, y: 0.851, z: -0.006, w: -0.525 },
      },
      {
        id: 'hedgehog',
        position: { x: -3.389, y: -0.02, z: -0.068 },
        rotation: { x: -0.023, y: 0.879, z: 0.044, w: 0.473 },
      },
      {
        id: 'fox',
        position: { x: -1.988, y: 1.929, z: 1.854 },
        rotation: { x: 0.399, y: 0.299, z: 0.6, w: -0.626 },
      },
    ],
    [
      {
        id: 'trex',
        position: { x: 0.012, y: -0.016, z: 1.833 },
        rotation: { x: 0.076, y: 0.734, z: 0.084, w: -0.67 },
      },
      {
        id: 'fox',
        position: { x: -3.346, y: -0.014, z: 0.162 },
        rotation: { x: 0.129, y: 0.871, z: -0.156, w: 0.448 },
      },
      {
        id: 'brachio',
        position: { x: 1.518, y: 0, z: -1.841 },
        rotation: { x: 0, y: 0.168, z: 0, w: -0.986 },
      },
      {
        id: 'sheep',
        position: { x: 3.475, y: 0.03, z: -1.844 },
        rotation: { x: 0.02, y: 0.49, z: -0.011, w: 0.871 },
      },
      {
        id: 'otter',
        position: { x: -3.481, y: 0.11, z: -1.918 },
        rotation: { x: 0.091, y: 0.738, z: 0.364, w: 0.562 },
      },
      {
        id: 'tri',
        position: { x: -1.762, y: 0.003, z: 1.781 },
        rotation: { x: 0, y: 0.755, z: 0.002, w: -0.655 },
      },
      {
        id: 'raccoon',
        position: { x: -1.683, y: 0.028, z: -0.125 },
        rotation: { x: 0.06, y: 0.97, z: 0.234, w: 0.021 },
      },
      {
        id: 'hedgehog',
        position: { x: -0.098, y: -0.021, z: -1.81 },
        rotation: { x: 0.001, y: 0.999, z: 0.049, w: -0.013 },
      },
      {
        id: 'otter',
        position: { x: 0.175, y: 0.105, z: 0.024 },
        rotation: { x: 0.231, y: 0.897, z: 0.287, w: 0.243 },
      },
      {
        id: 'fox',
        position: { x: -1.845, y: -0.049, z: -1.859 },
        rotation: { x: -0.071, y: 0.764, z: -0.074, w: -0.637 },
      },
      {
        id: 'sheep',
        position: { x: -3.466, y: 0.047, z: 1.888 },
        rotation: { x: -0.037, y: 0.537, z: 0.024, w: 0.842 },
      },
      {
        id: 'brachio',
        position: { x: -1.609, y: 1.865, z: 1.645 },
        rotation: { x: -0.007, y: 0.997, z: 0.001, w: -0.076 },
      },
    ],
  ],
  18: [
    [
      {
        id: 'hedgehog',
        position: { x: -3.393, y: 0.096, z: 1.875 },
        rotation: { x: -0.208, y: 0.169, z: -0.058, w: 0.962 },
      },
      {
        id: 'raccoon',
        position: { x: -1.541, y: 0.127, z: 0.045 },
        rotation: { x: -0.132, y: 0.812, z: 0.361, w: 0.439 },
      },
      {
        id: 'tri',
        position: { x: 1.282, y: 0.074, z: -1.89 },
        rotation: { x: 0.043, y: 0.938, z: 0.004, w: -0.343 },
      },
      {
        id: 'fox',
        position: { x: -0.19, y: 0.103, z: -0.071 },
        rotation: { x: 0.338, y: 0.814, z: -0.179, w: 0.437 },
      },
      {
        id: 'trex',
        position: { x: -1.898, y: 0.013, z: 1.719 },
        rotation: { x: -0.053, y: 0.981, z: 0.121, w: 0.145 },
      },
      {
        id: 'sheep',
        position: { x: -3.416, y: 0.023, z: -2.184 },
        rotation: { x: -0.004, y: 0.906, z: -0.002, w: -0.422 },
      },
      {
        id: 'otter',
        position: { x: -1.495, y: 0.035, z: -2.236 },
        rotation: { x: 0.262, y: 0.848, z: 0.094, w: -0.451 },
      },
      {
        id: 'brachio',
        position: { x: -0.098, y: 0.053, z: 1.923 },
        rotation: { x: -0.021, y: 0.637, z: -0.026, w: 0.77 },
      },
      {
        id: 'otter',
        position: { x: -0.242, y: 0.177, z: -1.985 },
        rotation: { x: 0.197, y: 0.929, z: 0.298, w: -0.097 },
      },
      {
        id: 'fox',
        position: { x: 3.499, y: -0.028, z: -1.769 },
        rotation: { x: 0.078, y: 0.903, z: -0.151, w: -0.394 },
      },
      {
        id: 'raccoon',
        position: { x: -3.713, y: 0.031, z: -0.048 },
        rotation: { x: 0.178, y: 0.416, z: 0.17, w: -0.876 },
      },
      {
        id: 'brachio',
        position: { x: -3.641, y: 1.291, z: -1.639 },
        rotation: { x: 0.162, y: 0.57, z: 0.234, w: 0.771 },
      },
      {
        id: 'tri',
        position: { x: 3.525, y: 1.537, z: -1.752 },
        rotation: { x: -0.143, y: 0.821, z: 0.524, w: -0.175 },
      },
      {
        id: 'trex',
        position: { x: 2.174, y: 0.583, z: -0.864 },
        rotation: { x: -0.301, y: 0.008, z: 0.486, w: -0.82 },
      },
      {
        id: 'sheep',
        position: { x: -3.428, y: 1.397, z: 1.764 },
        rotation: { x: -0.191, y: 0.688, z: 0.201, w: -0.671 },
      },
      {
        id: 'hedgehog',
        position: { x: -2.941, y: 2.059, z: 0.069 },
        rotation: { x: 0.459, y: 0.182, z: 0.524, w: 0.694 },
      },
      {
        id: 'raccoon',
        position: { x: -1.595, y: 1.086, z: 2.352 },
        rotation: { x: -0.1, y: 0.253, z: -0.437, w: 0.857 },
      },
      {
        id: 'brachio',
        position: { x: -1.036, y: 1.386, z: 0.764 },
        rotation: { x: 0.208, y: 0.542, z: -0.652, w: 0.487 },
      },
    ],
    [
      {
        id: 'otter',
        position: { x: -1.393, y: 0.185, z: -0.263 },
        rotation: { x: 0.364, y: 0.89, z: 0.266, w: 0.062 },
      },
      {
        id: 'trex',
        position: { x: 1.669, y: 0.073, z: -1.573 },
        rotation: { x: 0.179, y: 0.014, z: -0.003, w: 0.984 },
      },
      {
        id: 'fox',
        position: { x: 0.115, y: 0.113, z: 1.858 },
        rotation: { x: 0.324, y: 0.859, z: -0.223, w: 0.328 },
      },
      {
        id: 'brachio',
        position: { x: -1.678, y: 0, z: 1.698 },
        rotation: { x: 0, y: 0.395, z: 0, w: -0.919 },
      },
      {
        id: 'sheep',
        position: { x: 0.078, y: 0.02, z: -1.829 },
        rotation: { x: 0, y: 0.714, z: 0, w: 0.7 },
      },
      {
        id: 'tri',
        position: { x: -3.464, y: 0, z: -1.906 },
        rotation: { x: 0, y: 0.742, z: 0, w: 0.671 },
      },
      {
        id: 'raccoon',
        position: { x: 3.36, y: 0.021, z: -1.939 },
        rotation: { x: 0.22, y: 0.582, z: 0.056, w: -0.781 },
      },
      {
        id: 'hedgehog',
        position: { x: 0.166, y: 0.185, z: -0.052 },
        rotation: { x: -0.059, y: 0.312, z: 0.35, w: -0.881 },
      },
      {
        id: 'hedgehog',
        position: { x: -3.519, y: 0, z: -0.169 },
        rotation: { x: -0.091, y: 0.303, z: -0.046, w: 0.948 },
      },
      {
        id: 'fox',
        position: { x: -3.701, y: -0.004, z: 1.739 },
        rotation: { x: 0.219, y: 0.146, z: 0.05, w: 0.963 },
      },
      {
        id: 'brachio',
        position: { x: -1.834, y: 0.031, z: -1.429 },
        rotation: { x: 0.021, y: 0.745, z: 0.012, w: 0.666 },
      },
      {
        id: 'raccoon',
        position: { x: -1.071, y: 1.969, z: -1.233 },
        rotation: { x: 0.033, y: 0.526, z: -0.711, w: -0.466 },
      },
      {
        id: 'sheep',
        position: { x: 1.727, y: 1.887, z: -1.386 },
        rotation: { x: 0.546, y: 0.285, z: -0.477, w: -0.627 },
      },
      {
        id: 'tri',
        position: { x: -1.578, y: 1.495, z: 1.793 },
        rotation: { x: -0.069, y: 0.854, z: 0.21, w: 0.47 },
      },
      {
        id: 'otter',
        position: { x: 3.312, y: 0.159, z: -1.132 },
        rotation: { x: -0.032, y: 0.668, z: 0.428, w: 0.608 },
      },
      {
        id: 'trex',
        position: { x: 0.562, y: 0.999, z: 1.892 },
        rotation: { x: -0.272, y: 0.548, z: -0.159, w: -0.775 },
      },
      {
        id: 'hedgehog',
        position: { x: -0.034, y: 1.457, z: -1.92 },
        rotation: { x: -0.003, y: 0.505, z: -0.152, w: -0.85 },
      },
      {
        id: 'tri',
        position: { x: -0.845, y: 1.581, z: 0.757 },
        rotation: { x: -0.269, y: 0.4, z: 0.259, w: 0.837 },
      },
    ],
    [
      {
        id: 'trex',
        position: { x: -3.516, y: -0.013, z: 1.914 },
        rotation: { x: -0.115, y: 0.021, z: 0.006, w: 0.993 },
      },
      {
        id: 'sheep',
        position: { x: 0.015, y: 0.041, z: 1.758 },
        rotation: { x: 0.006, y: 0.998, z: 0.03, w: -0.055 },
      },
      {
        id: 'fox',
        position: { x: -3.448, y: -0.045, z: -0.257 },
        rotation: { x: 0.117, y: 0.207, z: -0.004, w: 0.971 },
      },
      {
        id: 'brachio',
        position: { x: -1.825, y: 0.002, z: 0.054 },
        rotation: { x: 0.002, y: 0.984, z: 0, w: -0.18 },
      },
      {
        id: 'raccoon',
        position: { x: -1.586, y: 0.035, z: 1.68 },
        rotation: { x: 0.248, y: -0.109, z: 0.056, w: -0.961 },
      },
      {
        id: 'hedgehog',
        position: { x: 0.029, y: 0.074, z: -1.687 },
        rotation: { x: -0.046, y: 0.267, z: 0.031, w: -0.962 },
      },
      {
        id: 'otter',
        position: { x: 0.016, y: 0.022, z: -0.063 },
        rotation: { x: 0.063, y: 0.916, z: 0.178, w: 0.353 },
      },
      {
        id: 'tri',
        position: { x: -1.52, y: 0, z: -1.777 },
        rotation: { x: 0, y: 0.907, z: 0, w: 0.421 },
      },
      {
        id: 'tri',
        position: { x: -3.288, y: 0.001, z: -2.067 },
        rotation: { x: -0.002, y: 0.81, z: -0.002, w: -0.586 },
      },
      {
        id: 'trex',
        position: { x: 3.33, y: 0.179, z: -1.277 },
        rotation: { x: -0.353, y: 0.407, z: -0.175, w: -0.824 },
      },
      {
        id: 'brachio',
        position: { x: 1.76, y: 0, z: -1.808 },
        rotation: { x: 0, y: 0.962, z: 0, w: 0.274 },
      },
      {
        id: 'sheep',
        position: { x: -1.812, y: 1.683, z: -0.047 },
        rotation: { x: -0.391, y: 0.851, z: 0.173, w: -0.305 },
      },
      {
        id: 'hedgehog',
        position: { x: 0.005, y: 1.553, z: 1.959 },
        rotation: { x: 0.095, y: 0.285, z: 0.325, w: 0.897 },
      },
      {
        id: 'fox',
        position: { x: 2.932, y: 2.401, z: -1.287 },
        rotation: { x: -0.262, y: 0.317, z: -0.764, w: 0.498 },
      },
      {
        id: 'raccoon',
        position: { x: -1.608, y: 1.408, z: 1.612 },
        rotation: { x: 0.44, y: -0.367, z: 0.252, w: 0.78 },
      },
      {
        id: 'otter',
        position: { x: -3.409, y: 1.694, z: -0.204 },
        rotation: { x: -0.196, y: 0.935, z: -0.282, w: 0.092 },
      },
      {
        id: 'sheep',
        position: { x: -1.741, y: 1.918, z: -1.948 },
        rotation: { x: 0.419, y: 0.152, z: 0.219, w: 0.868 },
      },
      {
        id: 'brachio',
        position: { x: -3.469, y: 1.909, z: -2.169 },
        rotation: { x: 0.04, y: 0.561, z: 0.138, w: -0.815 },
      },
    ],
  ],
  24: [
    [
      {
        id: 'tri',
        position: { x: -3.408, y: 0.01, z: -1.788 },
        rotation: { x: -0.014, y: 0.396, z: -0.007, w: -0.918 },
      },
      {
        id: 'hedgehog',
        position: { x: 0.066, y: 0.013, z: -1.758 },
        rotation: { x: 0.09, y: 0.016, z: 0.081, w: -0.992 },
      },
      {
        id: 'fox',
        position: { x: -1.855, y: 0.022, z: 1.714 },
        rotation: { x: 0.21, y: -0.24, z: 0.17, w: 0.932 },
      },
      {
        id: 'sheep',
        position: { x: -3.418, y: 0.133, z: 1.918 },
        rotation: { x: 0.038, y: 0.249, z: 0.17, w: 0.953 },
      },
      {
        id: 'trex',
        position: { x: -3.455, y: 0.019, z: 0.107 },
        rotation: { x: -0.107, y: 0.357, z: 0.087, w: 0.924 },
      },
      {
        id: 'raccoon',
        position: { x: 0.14, y: 0.23, z: 0.057 },
        rotation: { x: 0.401, y: 0.867, z: 0.265, w: 0.133 },
      },
      {
        id: 'otter',
        position: { x: -1.23, y: 0.087, z: 0.068 },
        rotation: { x: 0.326, y: 0.803, z: 0.128, w: -0.481 },
      },
      {
        id: 'brachio',
        position: { x: 3.277, y: 0, z: -1.76 },
        rotation: { x: 0, y: 0.41, z: 0, w: 0.912 },
      },
      {
        id: 'trex',
        position: { x: -1.518, y: 0.176, z: -1.791 },
        rotation: { x: 0.259, y: 0.915, z: 0.123, w: -0.283 },
      },
      {
        id: 'sheep',
        position: { x: 0.057, y: 0.036, z: 1.71 },
        rotation: { x: 0.032, y: 0.42, z: -0.015, w: 0.907 },
      },
      {
        id: 'tri',
        position: { x: 1.704, y: 0.002, z: -1.938 },
        rotation: { x: -0.004, y: 0.123, z: 0, w: -0.992 },
      },
      {
        id: 'hedgehog',
        position: { x: -0.142, y: 2.55, z: -1.611 },
        rotation: { x: -0.324, y: 0.231, z: 0.2, w: 0.895 },
      },
      {
        id: 'otter',
        position: { x: -1.388, y: 0.858, z: -0.311 },
        rotation: { x: -0.219, y: 0.251, z: -0.532, w: -0.779 },
      },
      {
        id: 'raccoon',
        position: { x: -2.543, y: 1.877, z: 1.886 },
        rotation: { x: -0.333, y: -0.463, z: -0.415, w: 0.709 },
      },
      {
        id: 'brachio',
        position: { x: 0.397, y: 1.112, z: -1.36 },
        rotation: { x: 0.392, y: 0.639, z: 0.211, w: 0.627 },
      },
      {
        id: 'fox',
        position: { x: 0.163, y: 1.676, z: 1.986 },
        rotation: { x: -0.403, y: 0.207, z: -0.202, w: 0.868 },
      },
      {
        id: 'tri',
        position: { x: -3.832, y: 1.926, z: 2.025 },
        rotation: { x: 0.224, y: 0.794, z: -0.514, w: 0.234 },
      },
      {
        id: 'fox',
        position: { x: -3.712, y: 2.419, z: -0.36 },
        rotation: { x: 0.219, y: 0.546, z: -0.63, w: 0.506 },
      },
      {
        id: 'sheep',
        position: { x: 3.352, y: 1.422, z: -2.012 },
        rotation: { x: -0.213, y: 0.803, z: -0.002, w: 0.556 },
      },
      {
        id: 'otter',
        position: { x: 1.63, y: 1.812, z: -1.788 },
        rotation: { x: 0.22, y: -0.045, z: 0.099, w: 0.969 },
      },
      {
        id: 'hedgehog',
        position: { x: -2.892, y: 1.741, z: -2.158 },
        rotation: { x: 0.612, y: 0.597, z: 0.352, w: -0.38 },
      },
      {
        id: 'brachio',
        position: { x: -2.73, y: 3.416, z: -0.981 },
        rotation: { x: -0.457, y: 0.807, z: -0.078, w: 0.366 },
      },
      {
        id: 'raccoon',
        position: { x: -2.574, y: 2.316, z: -2.189 },
        rotation: { x: 0.088, y: 0.67, z: 0.021, w: -0.737 },
      },
      {
        id: 'trex',
        position: { x: -0.825, y: 2.93, z: 1.773 },
        rotation: { x: 0.668, y: 0.672, z: 0.314, w: -0.06 },
      },
    ],
    [
      {
        id: 'otter',
        position: { x: -0.105, y: 0.052, z: -1.98 },
        rotation: { x: -0.184, y: 0.146, z: 0.242, w: 0.941 },
      },
      {
        id: 'tri',
        position: { x: -0.082, y: 0.004, z: -0.266 },
        rotation: { x: -0.001, y: 0.808, z: 0.003, w: -0.59 },
      },
      {
        id: 'fox',
        position: { x: -3.53, y: -0.052, z: -1.785 },
        rotation: { x: 0.031, y: 0.893, z: -0.082, w: 0.442 },
      },
      {
        id: 'sheep',
        position: { x: -1.326, y: 0.241, z: 1.699 },
        rotation: { x: -0.286, y: 0.789, z: 0.19, w: -0.509 },
      },
      {
        id: 'raccoon',
        position: { x: -3.459, y: -0.012, z: 1.91 },
        rotation: { x: -0.11, y: 0.546, z: 0.092, w: 0.826 },
      },
      {
        id: 'trex',
        position: { x: -1.698, y: 0.014, z: -1.831 },
        rotation: { x: -0.015, y: 0.296, z: -0.005, w: -0.955 },
      },
      {
        id: 'hedgehog',
        position: { x: -1.726, y: 0.096, z: -0.038 },
        rotation: { x: -0.225, y: 0.54, z: -0.067, w: 0.809 },
      },
      {
        id: 'brachio',
        position: { x: -3.297, y: 0, z: -0.136 },
        rotation: { x: 0, y: 0.579, z: 0, w: -0.815 },
      },
      {
        id: 'tri',
        position: { x: 1.653, y: 0.004, z: -1.927 },
        rotation: { x: -0.002, y: 0.485, z: 0.002, w: 0.874 },
      },
      {
        id: 'brachio',
        position: { x: 0.319, y: 0.039, z: 1.998 },
        rotation: { x: -0.019, y: 0.793, z: -0.015, w: 0.609 },
      },
      {
        id: 'raccoon',
        position: { x: 3.364, y: 0.021, z: -1.726 },
        rotation: { x: -0.026, y: 0.574, z: 0.063, w: 0.816 },
      },
      {
        id: 'sheep',
        position: { x: 0.834, y: 1.845, z: 1.434 },
        rotation: { x: 0.852, y: 0.333, z: -0.302, w: -0.268 },
      },
      {
        id: 'fox',
        position: { x: -1.005, y: 1.775, z: -0.014 },
        rotation: { x: -0.055, y: 0.352, z: 0.926, w: 0.124 },
      },
      {
        id: 'otter',
        position: { x: -3.652, y: 1.359, z: 0.245 },
        rotation: { x: -0.389, y: 0.339, z: 0.076, w: -0.853 },
      },
      {
        id: 'hedgehog',
        position: { x: -1.042, y: 1.787, z: 2.722 },
        rotation: { x: 0.573, y: 0.604, z: -0.169, w: -0.528 },
      },
      {
        id: 'trex',
        position: { x: -1.59, y: 2.268, z: -1.69 },
        rotation: { x: -0.183, y: 0.284, z: -0.07, w: 0.939 },
      },
      {
        id: 'hedgehog',
        position: { x: -0.753, y: 1.692, z: -2.059 },
        rotation: { x: 0.123, y: 0.754, z: 0.405, w: -0.503 },
      },
      {
        id: 'sheep',
        position: { x: -3.106, y: 1.354, z: 1.612 },
        rotation: { x: -0.239, y: 0.099, z: -0.628, w: 0.734 },
      },
      {
        id: 'trex',
        position: { x: 1.33, y: 1.395, z: -2.067 },
        rotation: { x: -0.125, y: 0.815, z: -0.165, w: -0.541 },
      },
      {
        id: 'raccoon',
        position: { x: -3.452, y: 1.861, z: -2.047 },
        rotation: { x: 0.299, y: 0.945, z: -0.061, w: -0.117 },
      },
      {
        id: 'tri',
        position: { x: 3.173, y: 1.983, z: -1.823 },
        rotation: { x: -0.117, y: 0.452, z: -0.101, w: 0.879 },
      },
      {
        id: 'otter',
        position: { x: -0.569, y: 2.805, z: -1.701 },
        rotation: { x: 0.194, y: 0.767, z: -0.143, w: -0.594 },
      },
      {
        id: 'brachio',
        position: { x: -2.895, y: 3.215, z: 0.678 },
        rotation: { x: -0.407, y: 0, z: 0.711, w: -0.574 },
      },
      {
        id: 'otter',
        position: { x: -2.981, y: 2.978, z: -1.436 },
        rotation: { x: 0.699, y: 0.231, z: 0.654, w: 0.175 },
      },
    ],
    [
      {
        id: 'raccoon',
        position: { x: -3.341, y: 0.002, z: -0.214 },
        rotation: { x: 0.082, y: 0.498, z: 0.163, w: -0.848 },
      },
      {
        id: 'trex',
        position: { x: -1.756, y: 0.074, z: -1.723 },
        rotation: { x: 0.178, y: 0.263, z: -0.059, w: -0.946 },
      },
      {
        id: 'tri',
        position: { x: 1.55, y: 0, z: -1.925 },
        rotation: { x: 0, y: 0.933, z: 0, w: -0.359 },
      },
      {
        id: 'otter',
        position: { x: 3.36, y: 0.02, z: -2.11 },
        rotation: { x: 0.129, y: 0.673, z: 0.011, w: -0.728 },
      },
      {
        id: 'brachio',
        position: { x: -0.061, y: 0.011, z: 0.021 },
        rotation: { x: 0.011, y: 0.558, z: -0.007, w: 0.83 },
      },
      {
        id: 'hedgehog',
        position: { x: 0.073, y: 0.023, z: -2.029 },
        rotation: { x: -0.062, y: 0.719, z: 0.107, w: 0.684 },
      },
      {
        id: 'sheep',
        position: { x: -1.699, y: 0.126, z: -0.002 },
        rotation: { x: 0.015, y: 0.973, z: -0.222, w: 0.066 },
      },
      {
        id: 'fox',
        position: { x: 0.047, y: 0.182, z: 1.519 },
        rotation: { x: 0.457, y: 0.662, z: -0.088, w: 0.588 },
      },
      {
        id: 'brachio',
        position: { x: -3.184, y: 0.015, z: 1.873 },
        rotation: { x: -0.006, y: 0.95, z: 0.017, w: 0.313 },
      },
      {
        id: 'raccoon',
        position: { x: -1.723, y: -0.012, z: 1.569 },
        rotation: { x: -0.095, y: 0.943, z: 0.108, w: 0.301 },
      },
      {
        id: 'tri',
        position: { x: -3.366, y: 0.009, z: -1.839 },
        rotation: { x: 0.012, y: 0.389, z: -0.005, w: 0.921 },
      },
      {
        id: 'trex',
        position: { x: -3.265, y: 1.668, z: -0.043 },
        rotation: { x: -0.235, y: 0.888, z: -0.097, w: 0.384 },
      },
      {
        id: 'otter',
        position: { x: -1.376, y: 2.043, z: -2.251 },
        rotation: { x: 0.575, y: 0.646, z: 0.303, w: -0.4 },
      },
      {
        id: 'sheep',
        position: { x: -1.952, y: 1.514, z: -0.756 },
        rotation: { x: 0.125, y: 0.159, z: 0.085, w: 0.976 },
      },
      {
        id: 'hedgehog',
        position: { x: 3.405, y: 1.277, z: -1.543 },
        rotation: { x: 0.007, y: 0.514, z: 0.847, w: -0.135 },
      },
      {
        id: 'fox',
        position: { x: -3.394, y: 1.444, z: 1.654 },
        rotation: { x: -0.24, y: 0.506, z: -0.047, w: -0.827 },
      },
      {
        id: 'tri',
        position: { x: -3.331, y: 1.837, z: -1.922 },
        rotation: { x: -0.121, y: 0.582, z: 0.022, w: 0.804 },
      },
      {
        id: 'brachio',
        position: { x: -0.578, y: 0.179, z: 2.196 },
        rotation: { x: 0.113, y: 0.842, z: -0.13, w: 0.512 },
      },
      {
        id: 'hedgehog',
        position: { x: 1.935, y: 1.938, z: -0.938 },
        rotation: { x: 0.495, y: 0.419, z: 0.76, w: -0.044 },
      },
      {
        id: 'trex',
        position: { x: -0.193, y: 1.786, z: -1.881 },
        rotation: { x: 0.469, y: 0.767, z: 0.435, w: -0.048 },
      },
      {
        id: 'raccoon',
        position: { x: -1.506, y: 2.664, z: -0.418 },
        rotation: { x: 0.365, y: 0.68, z: 0.5, w: -0.394 },
      },
      {
        id: 'fox',
        position: { x: -0.731, y: 2.846, z: -1.781 },
        rotation: { x: -0.585, y: 0.699, z: -0.147, w: -0.385 },
      },
      {
        id: 'otter',
        position: { x: 0.674, y: 2.192, z: -0.208 },
        rotation: { x: -0.669, y: 0.461, z: -0.447, w: -0.374 },
      },
      {
        id: 'raccoon',
        position: { x: -2.573, y: 2.372, z: 1.916 },
        rotation: { x: 0.061, y: -0.786, z: 0.614, w: 0.037 },
      },
    ],
  ],
};
