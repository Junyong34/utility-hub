// pnpm settle-claw-piles로 만든 파일. 직접 고치지 않는다.
import type { DollPlacement } from '../claw-simulation.ts';

/** 인형 수마다 물리로 가라앉혀 둔 인형 배치 */
export const SMALL_DINO_PILES: Readonly<
  Record<number, readonly (readonly DollPlacement[])[]>
> = {
  12: [
    [
      {
        id: 'brachio',
        position: { x: 1.657, y: 0, z: -0.57 },
        rotation: { x: 0, y: 0.998, z: 0, w: 0.059 },
      },
      {
        id: 'tri',
        position: { x: -2.973, y: 0, z: -1.957 },
        rotation: { x: 0, y: 0.605, z: 0, w: 0.797 },
      },
      {
        id: 'trex',
        position: { x: -1.699, y: -0.012, z: -1.886 },
        rotation: { x: 0.096, y: 0.531, z: 0.061, w: -0.84 },
      },
      {
        id: 'brachio',
        position: { x: -0.525, y: 0.003, z: -1.789 },
        rotation: { x: 0.001, y: 0.258, z: 0.004, w: 0.966 },
      },
      {
        id: 'tri',
        position: { x: -0.622, y: 0, z: 0.736 },
        rotation: { x: 0, y: 0.488, z: 0, w: -0.873 },
      },
      {
        id: 'trex',
        position: { x: -1.785, y: -0.012, z: 2.01 },
        rotation: { x: 0.11, y: 0.238, z: 0.027, w: -0.965 },
      },
      {
        id: 'tri',
        position: { x: 0.616, y: 0.011, z: -1.784 },
        rotation: { x: -0.001, y: 0.991, z: 0.009, w: 0.132 },
      },
      {
        id: 'trex',
        position: { x: -0.456, y: -0.012, z: 1.872 },
        rotation: { x: -0.1, y: 0.46, z: 0.052, w: 0.881 },
      },
      {
        id: 'brachio',
        position: { x: -1.849, y: 0, z: -0.593 },
        rotation: { x: 0, y: 1, z: 0, w: 0.026 },
      },
      {
        id: 'brachio',
        position: { x: -2.968, y: 0.063, z: -0.573 },
        rotation: { x: 0.007, y: 0.86, z: -0.011, w: 0.51 },
      },
      {
        id: 'trex',
        position: { x: -2.92, y: -0.012, z: 1.694 },
        rotation: { x: -0.009, y: 0.99, z: 0.113, w: 0.083 },
      },
      {
        id: 'tri',
        position: { x: 2.991, y: 0.008, z: -0.689 },
        rotation: { x: -0.009, y: 0.915, z: -0.004, w: 0.403 },
      },
    ],
    [
      {
        id: 'brachio',
        position: { x: 1.884, y: 0, z: -1.997 },
        rotation: { x: 0, y: 0.205, z: 0, w: 0.979 },
      },
      {
        id: 'trex',
        position: { x: 0.476, y: -0.009, z: 1.931 },
        rotation: { x: -0.084, y: 0.452, z: 0.043, w: 0.887 },
      },
      {
        id: 'tri',
        position: { x: -0.737, y: 0.042, z: 1.806 },
        rotation: { x: 0.033, y: 0.033, z: 0.001, w: -0.999 },
      },
      {
        id: 'trex',
        position: { x: -1.855, y: -0.012, z: 1.813 },
        rotation: { x: -0.113, y: 0.03, z: 0.003, w: 0.993 },
      },
      {
        id: 'tri',
        position: { x: 1.897, y: 0, z: -0.784 },
        rotation: { x: 0, y: 0.393, z: 0, w: 0.92 },
      },
      {
        id: 'brachio',
        position: { x: 3.015, y: 0, z: -0.774 },
        rotation: { x: 0, y: 0.502, z: 0, w: 0.865 },
      },
      {
        id: 'tri',
        position: { x: -0.506, y: 0.007, z: -1.838 },
        rotation: { x: 0.001, y: 0.254, z: 0.005, w: -0.967 },
      },
      {
        id: 'brachio',
        position: { x: -2.918, y: 0.115, z: 1.683 },
        rotation: { x: 0.108, y: 0.776, z: -0.086, w: -0.615 },
      },
      {
        id: 'trex',
        position: { x: -0.593, y: -0.008, z: 0.572 },
        rotation: { x: 0.072, y: 0.546, z: 0.047, w: -0.833 },
      },
      {
        id: 'trex',
        position: { x: -2.833, y: -0.012, z: -1.813 },
        rotation: { x: 0.107, y: 0.336, z: 0.038, w: -0.935 },
      },
      {
        id: 'tri',
        position: { x: 0.674, y: 0, z: 0.706 },
        rotation: { x: 0, y: 0.926, z: 0, w: -0.378 },
      },
      {
        id: 'brachio',
        position: { x: -1.658, y: 0.003, z: -2.018 },
        rotation: { x: -0.002, y: 0.437, z: 0.002, w: -0.899 },
      },
    ],
    [
      {
        id: 'tri',
        position: { x: 1.659, y: 0.005, z: -1.811 },
        rotation: { x: 0.003, y: 0.902, z: 0.004, w: -0.431 },
      },
      {
        id: 'trex',
        position: { x: -0.476, y: -0.012, z: -1.958 },
        rotation: { x: -0.101, y: 0.453, z: 0.052, w: 0.884 },
      },
      {
        id: 'brachio',
        position: { x: -3.101, y: 0.043, z: -0.554 },
        rotation: { x: -0.055, y: 0.531, z: 0.035, w: 0.845 },
      },
      {
        id: 'brachio',
        position: { x: 1.898, y: 0.001, z: -0.733 },
        rotation: { x: -0.001, y: 0.165, z: 0, w: -0.986 },
      },
      {
        id: 'trex',
        position: { x: 0.506, y: -0.012, z: 1.85 },
        rotation: { x: -0.04, y: 0.931, z: 0.106, w: 0.347 },
      },
      {
        id: 'tri',
        position: { x: 3.064, y: 0.188, z: -2.135 },
        rotation: { x: -0.062, y: 0.779, z: 0.114, w: 0.613 },
      },
      {
        id: 'tri',
        position: { x: -0.602, y: 0.023, z: -0.665 },
        rotation: { x: -0.007, y: 0.924, z: 0.017, w: 0.383 },
      },
      {
        id: 'trex',
        position: { x: -0.632, y: -0.012, z: 0.606 },
        rotation: { x: -0.06, y: 0.843, z: 0.096, w: 0.526 },
      },
      {
        id: 'brachio',
        position: { x: -3.126, y: 0.003, z: -1.881 },
        rotation: { x: 0.004, y: 0.338, z: -0.001, w: 0.941 },
      },
      {
        id: 'brachio',
        position: { x: 0.593, y: 0.046, z: -1.953 },
        rotation: { x: -0.03, y: 0.942, z: 0.018, w: -0.334 },
      },
      {
        id: 'tri',
        position: { x: -2.019, y: 0.048, z: -0.533 },
        rotation: { x: -0.008, y: 0.666, z: 0.035, w: -0.745 },
      },
      {
        id: 'trex',
        position: { x: 0.512, y: -0.012, z: -0.782 },
        rotation: { x: -0.045, y: 0.913, z: 0.104, w: 0.392 },
      },
    ],
  ],
  18: [
    [
      {
        id: 'brachio',
        position: { x: 1.703, y: 0.018, z: -0.431 },
        rotation: { x: 0.005, y: 0.214, z: 0.021, w: 0.977 },
      },
      {
        id: 'tri',
        position: { x: -3.008, y: 0.085, z: -1.864 },
        rotation: { x: 0.059, y: 0.49, z: 0.033, w: -0.869 },
      },
      {
        id: 'trex',
        position: { x: -1.762, y: 0.012, z: -1.863 },
        rotation: { x: -0.017, y: 0.306, z: -0.007, w: -0.952 },
      },
      {
        id: 'brachio',
        position: { x: -0.586, y: 0, z: -1.792 },
        rotation: { x: 0, y: 0.984, z: 0, w: 0.178 },
      },
      {
        id: 'tri',
        position: { x: -0.512, y: 0, z: 0.562 },
        rotation: { x: 0, y: 0.481, z: 0, w: 0.877 },
      },
      {
        id: 'trex',
        position: { x: -1.854, y: -0.012, z: 1.696 },
        rotation: { x: 0.01, y: 0.989, z: 0.113, w: -0.091 },
      },
      {
        id: 'tri',
        position: { x: 0.607, y: 0, z: -2.002 },
        rotation: { x: 0, y: 0.828, z: 0, w: 0.561 },
      },
      {
        id: 'trex',
        position: { x: -0.52, y: -0.012, z: 1.694 },
        rotation: { x: -0.009, y: 0.99, z: 0.113, w: 0.082 },
      },
      {
        id: 'brachio',
        position: { x: -1.719, y: 0, z: -0.645 },
        rotation: { x: 0, y: 0.879, z: 0, w: 0.476 },
      },
      {
        id: 'brachio',
        position: { x: -2.862, y: 0, z: -0.673 },
        rotation: { x: 0, y: 0.917, z: 0, w: 0.399 },
      },
      {
        id: 'trex',
        position: { x: -2.896, y: -0.012, z: 1.884 },
        rotation: { x: 0.105, y: 0.37, z: 0.042, w: -0.922 },
      },
      {
        id: 'tri',
        position: { x: 2.942, y: 0.029, z: -0.382 },
        rotation: { x: -0.039, y: 0.427, z: -0.006, w: -0.904 },
      },
      {
        id: 'brachio',
        position: { x: 2.836, y: 0.059, z: -1.554 },
        rotation: { x: 0.051, y: 0.718, z: 0.049, w: 0.693 },
      },
      {
        id: 'trex',
        position: { x: -1.854, y: -0.012, z: 0.598 },
        rotation: { x: 0.063, y: 0.828, z: 0.094, w: -0.548 },
      },
      {
        id: 'tri',
        position: { x: -0.69, y: 0.001, z: -0.775 },
        rotation: { x: 0.001, y: 0.948, z: 0, w: -0.32 },
      },
      {
        id: 'trex',
        position: { x: -2.984, y: -0.012, z: 0.56 },
        rotation: { x: -0.007, y: 0.991, z: 0.113, w: 0.065 },
      },
      {
        id: 'brachio',
        position: { x: 0.69, y: 0, z: 1.889 },
        rotation: { x: 0, y: 0.124, z: 0, w: 0.992 },
      },
      {
        id: 'tri',
        position: { x: 0.561, y: 0.007, z: -0.87 },
        rotation: { x: 0.006, y: 0.876, z: -0.012, w: 0.481 },
      },
    ],
    [
      {
        id: 'brachio',
        position: { x: 1.725, y: 0.014, z: -2.064 },
        rotation: { x: 0.015, y: 0.053, z: -0.005, w: 0.998 },
      },
      {
        id: 'trex',
        position: { x: 0.694, y: -0.012, z: 1.808 },
        rotation: { x: -0.103, y: 0.407, z: 0.046, w: 0.906 },
      },
      {
        id: 'tri',
        position: { x: -0.515, y: 0, z: 1.817 },
        rotation: { x: 0, y: 0.256, z: 0, w: 0.967 },
      },
      {
        id: 'trex',
        position: { x: -1.734, y: -0.012, z: 2.04 },
        rotation: { x: 0.11, y: 0.232, z: 0.026, w: -0.966 },
      },
      {
        id: 'tri',
        position: { x: 1.861, y: 0, z: -0.596 },
        rotation: { x: 0, y: 0.747, z: 0, w: -0.665 },
      },
      {
        id: 'brachio',
        position: { x: 3.037, y: 0, z: -0.76 },
        rotation: { x: 0, y: 0.557, z: 0, w: -0.831 },
      },
      {
        id: 'tri',
        position: { x: -0.475, y: 0.109, z: -1.837 },
        rotation: { x: 0.048, y: 0.127, z: -0.066, w: -0.989 },
      },
      {
        id: 'brachio',
        position: { x: -2.787, y: 0.035, z: 1.915 },
        rotation: { x: 0.039, y: 0.943, z: -0.014, w: -0.331 },
      },
      {
        id: 'trex',
        position: { x: -0.54, y: 0.001, z: 0.629 },
        rotation: { x: 0.029, y: 0.368, z: 0.012, w: -0.929 },
      },
      {
        id: 'trex',
        position: { x: -3.029, y: -0.012, z: -1.756 },
        rotation: { x: -0.11, y: 0.227, z: 0.026, w: 0.967 },
      },
      {
        id: 'tri',
        position: { x: 0.723, y: 0, z: 0.495 },
        rotation: { x: 0, y: 0.188, z: 0, w: 0.982 },
      },
      {
        id: 'brachio',
        position: { x: -1.879, y: 0, z: -1.909 },
        rotation: { x: 0, y: 0.319, z: 0, w: 0.948 },
      },
      {
        id: 'trex',
        position: { x: 3.213, y: -0.012, z: -2.073 },
        rotation: { x: 0.016, y: 0.983, z: 0.112, w: -0.144 },
      },
      {
        id: 'tri',
        position: { x: -0.77, y: 0.011, z: -0.56 },
        rotation: { x: -0.021, y: 0.395, z: -0.009, w: -0.918 },
      },
      {
        id: 'brachio',
        position: { x: -1.891, y: 0.046, z: -0.573 },
        rotation: { x: -0.009, y: 0.751, z: 0.033, w: -0.659 },
      },
      {
        id: 'brachio',
        position: { x: -1.775, y: 0.023, z: 0.664 },
        rotation: { x: 0.015, y: 0.913, z: 0.017, w: 0.406 },
      },
      {
        id: 'trex',
        position: { x: 0.597, y: 0.009, z: -0.726 },
        rotation: { x: -0.001, y: 0.911, z: 0.013, w: -0.413 },
      },
      {
        id: 'tri',
        position: { x: -3.108, y: 0.018, z: 0.8 },
        rotation: { x: -0.006, y: 0.279, z: 0.021, w: -0.96 },
      },
    ],
    [
      {
        id: 'tri',
        position: { x: 1.786, y: 0.003, z: -1.872 },
        rotation: { x: 0.002, y: 0.136, z: 0, w: -0.991 },
      },
      {
        id: 'trex',
        position: { x: -0.655, y: -0.012, z: -2.104 },
        rotation: { x: -0.026, y: 0.967, z: 0.11, w: 0.229 },
      },
      {
        id: 'brachio',
        position: { x: -2.877, y: 0.013, z: -0.459 },
        rotation: { x: 0.016, y: 0.587, z: -0.011, w: 0.809 },
      },
      {
        id: 'brachio',
        position: { x: 1.681, y: 0.03, z: -0.554 },
        rotation: { x: -0.017, y: 0.928, z: 0.042, w: 0.369 },
      },
      {
        id: 'trex',
        position: { x: 0.569, y: -0.012, z: 1.908 },
        rotation: { x: -0.06, y: 0.843, z: 0.096, w: 0.527 },
      },
      {
        id: 'tri',
        position: { x: 2.976, y: 0.036, z: -1.789 },
        rotation: { x: 0.015, y: 0.467, z: 0.036, w: 0.884 },
      },
      {
        id: 'tri',
        position: { x: -0.516, y: 0.032, z: -0.654 },
        rotation: { x: 0.005, y: 0.982, z: 0.025, w: -0.188 },
      },
      {
        id: 'trex',
        position: { x: -0.811, y: -0.012, z: 0.627 },
        rotation: { x: 0.067, y: 0.804, z: 0.092, w: -0.583 },
      },
      {
        id: 'brachio',
        position: { x: -2.887, y: 0.083, z: -1.904 },
        rotation: { x: 0.095, y: 0.948, z: 0.03, w: 0.304 },
      },
      {
        id: 'brachio',
        position: { x: 0.744, y: 0.108, z: -2.081 },
        rotation: { x: -0.073, y: 0.806, z: 0.053, w: -0.585 },
      },
      {
        id: 'tri',
        position: { x: -1.73, y: 0.012, z: -0.622 },
        rotation: { x: -0.004, y: 0.919, z: 0.009, w: 0.394 },
      },
      {
        id: 'trex',
        position: { x: 0.559, y: 0.014, z: -0.566 },
        rotation: { x: 0.007, y: 0.969, z: -0.025, w: 0.245 },
      },
      {
        id: 'brachio',
        position: { x: -1.807, y: 0, z: -1.836 },
        rotation: { x: 0, y: 0.291, z: 0, w: -0.957 },
      },
      {
        id: 'trex',
        position: { x: -0.631, y: 0.005, z: 1.831 },
        rotation: { x: -0.012, y: 0.231, z: 0.003, w: 0.973 },
      },
      {
        id: 'tri',
        position: { x: 2.94, y: 0.002, z: -0.599 },
        rotation: { x: -0.004, y: 0.512, z: -0.003, w: -0.859 },
      },
      {
        id: 'trex',
        position: { x: -1.577, y: -0.005, z: 0.864 },
        rotation: { x: -0.075, y: 0.825, z: 0.092, w: 0.552 },
      },
      {
        id: 'tri',
        position: { x: 0.517, y: 0, z: 0.551 },
        rotation: { x: 0, y: 0.419, z: 0, w: 0.908 },
      },
      {
        id: 'brachio',
        position: { x: -1.968, y: 0.023, z: 2.023 },
        rotation: { x: 0.027, y: 0.956, z: 0.008, w: 0.294 },
      },
    ],
  ],
};
