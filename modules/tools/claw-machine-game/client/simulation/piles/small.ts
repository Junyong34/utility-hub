// pnpm settle-claw-piles로 만든 파일. 직접 고치지 않는다.
import type { DollPlacement } from '../claw-simulation.ts';

/** 인형 수마다 물리로 가라앉혀 둔 인형 배치 */
export const SMALL_PILES: Readonly<
  Record<number, readonly (readonly DollPlacement[])[]>
> = {
  12: [
    [
      {
        id: 'brachio',
        position: { x: 1.882, y: 0, z: -0.554 },
        rotation: { x: 0, y: 0.679, z: 0, w: 0.734 },
      },
      {
        id: 'otter',
        position: { x: -2.941, y: 0.016, z: -2.082 },
        rotation: { x: 0.062, y: 0.47, z: -0.002, w: -0.88 },
      },
      {
        id: 'raccoon',
        position: { x: -1.632, y: -0.013, z: -1.855 },
        rotation: { x: 0.049, y: 0.804, z: 0.067, w: -0.589 },
      },
      {
        id: 'hedgehog',
        position: { x: -0.572, y: -0.011, z: -1.847 },
        rotation: { x: 0.018, y: 0.991, z: 0.062, w: 0.118 },
      },
      {
        id: 'tri',
        position: { x: -0.529, y: 0, z: 0.64 },
        rotation: { x: 0, y: 0.955, z: 0, w: -0.295 },
      },
      {
        id: 'fox',
        position: { x: -1.632, y: -0.043, z: 1.844 },
        rotation: { x: -0.015, y: 0.998, z: -0.049, w: -0.045 },
      },
      {
        id: 'sheep',
        position: { x: 0.51, y: 0.015, z: -1.958 },
        rotation: { x: 0, y: 0.389, z: 0, w: -0.921 },
      },
      {
        id: 'trex',
        position: { x: -0.532, y: 0.001, z: 1.889 },
        rotation: { x: -0.028, y: 0.511, z: 0.016, w: 0.859 },
      },
      {
        id: 'hedgehog',
        position: { x: -1.818, y: -0.001, z: -0.634 },
        rotation: { x: -0.068, y: 0.995, z: 0.072, w: 0.015 },
      },
      {
        id: 'trex',
        position: { x: -2.981, y: -0.012, z: -0.697 },
        rotation: { x: 0.099, y: 0.488, z: 0.056, w: -0.866 },
      },
      {
        id: 'sheep',
        position: { x: -3.013, y: 0.016, z: 1.911 },
        rotation: { x: -0.002, y: 0.676, z: -0.002, w: -0.737 },
      },
      {
        id: 'otter',
        position: { x: 2.991, y: 0.406, z: -0.773 },
        rotation: { x: 0.676, y: 0.235, z: -0.22, w: -0.662 },
      },
    ],
    [
      {
        id: 'fox',
        position: { x: 1.77, y: -0.01, z: -1.804 },
        rotation: { x: 0.203, y: 0.244, z: -0.007, w: 0.948 },
      },
      {
        id: 'hedgehog',
        position: { x: 0.381, y: -0.015, z: 1.901 },
        rotation: { x: -0.05, y: -0.077, z: -0.002, w: 0.996 },
      },
      {
        id: 'brachio',
        position: { x: -0.708, y: 0, z: 1.824 },
        rotation: { x: 0, y: 0.844, z: 0, w: 0.537 },
      },
      {
        id: 'trex',
        position: { x: -2.019, y: 0, z: 1.854 },
        rotation: { x: 0.034, y: 0.587, z: 0.026, w: -0.808 },
      },
      {
        id: 'sheep',
        position: { x: 1.639, y: 0.023, z: -0.531 },
        rotation: { x: -0.014, y: 0.794, z: -0.019, w: -0.608 },
      },
      {
        id: 'tri',
        position: { x: 2.953, y: 0.028, z: -0.587 },
        rotation: { x: 0.018, y: 0.599, z: 0.013, w: -0.8 },
      },
      {
        id: 'otter',
        position: { x: -0.298, y: 0.403, z: -1.638 },
        rotation: { x: 0.575, y: 0.55, z: 0.418, w: -0.438 },
      },
      {
        id: 'raccoon',
        position: { x: -3.09, y: 0.062, z: 1.962 },
        rotation: { x: 0.055, y: 0.965, z: -0.023, w: -0.254 },
      },
      {
        id: 'otter',
        position: { x: -0.566, y: 0.017, z: 0.67 },
        rotation: { x: 0.023, y: 0.019, z: 0, w: -1 },
      },
      {
        id: 'sheep',
        position: { x: -2.951, y: 0.015, z: -1.788 },
        rotation: { x: 0, y: 0.318, z: 0, w: -0.948 },
      },
      {
        id: 'trex',
        position: { x: 0.521, y: -0.012, z: 0.508 },
        rotation: { x: 0.112, y: 0.128, z: 0.015, w: -0.985 },
      },
      {
        id: 'brachio',
        position: { x: -1.737, y: 0, z: -2.082 },
        rotation: { x: 0, y: 0.987, z: 0, w: 0.162 },
      },
    ],
    [
      {
        id: 'tri',
        position: { x: 1.671, y: 0, z: -1.839 },
        rotation: { x: 0, y: 0.25, z: 0, w: -0.968 },
      },
      {
        id: 'trex',
        position: { x: -0.491, y: -0.012, z: -1.82 },
        rotation: { x: -0.074, y: 0.751, z: 0.086, w: 0.651 },
      },
      {
        id: 'otter',
        position: { x: -3.155, y: 0.016, z: -0.705 },
        rotation: { x: 0.161, y: 0.185, z: -0.092, w: -0.965 },
      },
      {
        id: 'raccoon',
        position: { x: 1.987, y: 0.132, z: -0.643 },
        rotation: { x: -0.05, y: 0.104, z: 0.293, w: 0.949 },
      },
      {
        id: 'brachio',
        position: { x: 0.537, y: 0, z: 1.763 },
        rotation: { x: 0, y: 0.35, z: 0, w: -0.937 },
      },
      {
        id: 'fox',
        position: { x: 2.782, y: 0.335, z: -1.804 },
        rotation: { x: 0.637, y: 0.288, z: 0.216, w: 0.682 },
      },
      {
        id: 'sheep',
        position: { x: -0.644, y: 0.015, z: -0.769 },
        rotation: { x: 0, y: 0.936, z: 0, w: 0.353 },
      },
      {
        id: 'hedgehog',
        position: { x: -0.66, y: -0.015, z: 0.827 },
        rotation: { x: -0.049, y: 0.151, z: 0.009, w: 0.987 },
      },
      {
        id: 'sheep',
        position: { x: -2.959, y: 0.016, z: -1.875 },
        rotation: { x: 0, y: 0.997, z: -0.004, w: 0.079 },
      },
      {
        id: 'trex',
        position: { x: 0.691, y: -0.012, z: -1.69 },
        rotation: { x: -0.113, y: 0.06, z: 0.007, w: 0.992 },
      },
      {
        id: 'tri',
        position: { x: -1.924, y: 0, z: -0.584 },
        rotation: { x: 0, y: 0.491, z: 0, w: 0.871 },
      },
      {
        id: 'hedgehog',
        position: { x: 0.459, y: -0.015, z: -0.683 },
        rotation: { x: 0.049, y: 0.082, z: 0.004, w: -0.995 },
      },
    ],
  ],
  18: [
    [
      {
        id: 'brachio',
        position: { x: 1.807, y: 0, z: -0.574 },
        rotation: { x: 0, y: 0.387, z: 0, w: -0.922 },
      },
      {
        id: 'otter',
        position: { x: -3.022, y: 0.015, z: -1.903 },
        rotation: { x: 0.131, y: 0.275, z: -0.055, w: -0.951 },
      },
      {
        id: 'raccoon',
        position: { x: -1.843, y: -0.001, z: -1.871 },
        rotation: { x: 0.047, y: 0.957, z: 0.169, w: 0.23 },
      },
      {
        id: 'hedgehog',
        position: { x: -0.541, y: -0.005, z: -2.01 },
        rotation: { x: -0.025, y: 0.583, z: 0.081, w: 0.808 },
      },
      {
        id: 'tri',
        position: { x: -0.697, y: 0.001, z: 0.722 },
        rotation: { x: -0.001, y: 0.999, z: 0, w: 0.039 },
      },
      {
        id: 'fox',
        position: { x: -1.807, y: -0.019, z: 1.935 },
        rotation: { x: 0.126, y: 0.734, z: -0.123, w: 0.656 },
      },
      {
        id: 'sheep',
        position: { x: 0.7, y: 0.015, z: -1.902 },
        rotation: { x: 0, y: 0.998, z: 0, w: 0.059 },
      },
      {
        id: 'trex',
        position: { x: -0.567, y: -0.012, z: 1.966 },
        rotation: { x: -0.053, y: 0.878, z: 0.1, w: 0.465 },
      },
      {
        id: 'hedgehog',
        position: { x: -1.664, y: -0.007, z: -0.749 },
        rotation: { x: 0.008, y: 0.878, z: 0.078, w: 0.472 },
      },
      {
        id: 'trex',
        position: { x: -3.03, y: -0.012, z: -0.623 },
        rotation: { x: 0.097, y: 0.506, z: 0.058, w: -0.855 },
      },
      {
        id: 'sheep',
        position: { x: -2.924, y: 0.023, z: 1.889 },
        rotation: { x: -0.022, y: 0.492, z: -0.012, w: -0.87 },
      },
      {
        id: 'otter',
        position: { x: 2.959, y: 0.015, z: -0.642 },
        rotation: { x: -0.018, y: 0.683, z: 0.146, w: 0.715 },
      },
      {
        id: 'tri',
        position: { x: 2.999, y: 0.025, z: -2.085 },
        rotation: { x: -0.023, y: 0.755, z: 0.02, w: -0.655 },
      },
      {
        id: 'brachio',
        position: { x: -1.801, y: 0.008, z: 0.506 },
        rotation: { x: 0.007, y: 0.928, z: 0.002, w: -0.371 },
      },
      {
        id: 'raccoon',
        position: { x: -0.483, y: -0.015, z: -0.71 },
        rotation: { x: -0.012, y: 0.989, z: 0.111, w: -0.097 },
      },
      {
        id: 'fox',
        position: { x: -3.059, y: -0.028, z: 0.631 },
        rotation: { x: -0.021, y: 0.263, z: -0.028, w: 0.964 },
      },
      {
        id: 'hedgehog',
        position: { x: 0.531, y: -0.015, z: 1.809 },
        rotation: { x: -0.026, y: 0.836, z: 0.042, w: 0.546 },
      },
      {
        id: 'trex',
        position: { x: 0.787, y: 0.002, z: -0.712 },
        rotation: { x: 0.001, y: 0.999, z: 0.025, w: -0.039 },
      },
    ],
    [
      {
        id: 'hedgehog',
        position: { x: -0.457, y: -0.015, z: -1.835 },
        rotation: { x: -0.05, y: 0.065, z: 0.002, w: 0.997 },
      },
      {
        id: 'trex',
        position: { x: 2.86, y: -0.012, z: -1.875 },
        rotation: { x: 0.032, y: 0.952, z: 0.109, w: -0.283 },
      },
      {
        id: 'otter',
        position: { x: -0.554, y: 0.017, z: -0.502 },
        rotation: { x: 0.005, y: 0.754, z: 0.208, w: 0.624 },
      },
      {
        id: 'tri',
        position: { x: -2.888, y: 0, z: 0.648 },
        rotation: { x: 0, y: 1, z: 0, w: 0.031 },
      },
      {
        id: 'raccoon',
        position: { x: -1.908, y: 0.024, z: -1.87 },
        rotation: { x: 0.154, y: 0.494, z: 0.194, w: -0.833 },
      },
      {
        id: 'sheep',
        position: { x: 1.777, y: 0.015, z: -1.826 },
        rotation: { x: 0, y: 0.332, z: 0, w: -0.943 },
      },
      {
        id: 'fox',
        position: { x: -0.769, y: -0.028, z: 1.892 },
        rotation: { x: 0.143, y: 0.179, z: -0.014, w: 0.973 },
      },
      {
        id: 'brachio',
        position: { x: -2.93, y: 0, z: 2.004 },
        rotation: { x: 0, y: 0.917, z: 0, w: 0.399 },
      },
      {
        id: 'hedgehog',
        position: { x: 1.724, y: -0.009, z: -0.526 },
        rotation: { x: -0.069, y: 0.206, z: -0.023, w: 0.976 },
      },
      {
        id: 'raccoon',
        position: { x: -1.986, y: 0.182, z: 1.877 },
        rotation: { x: 0.477, y: 0.56, z: 0.147, w: -0.662 },
      },
      {
        id: 'trex',
        position: { x: 0.684, y: 0.011, z: -0.535 },
        rotation: { x: 0.132, y: 0.109, z: -0.023, w: -0.985 },
      },
      {
        id: 'fox',
        position: { x: 0.749, y: -0.009, z: 0.554 },
        rotation: { x: -0.018, y: 0.927, z: -0.206, w: -0.313 },
      },
      {
        id: 'brachio',
        position: { x: -0.628, y: 0, z: 0.803 },
        rotation: { x: 0, y: 0.91, z: 0, w: 0.414 },
      },
      {
        id: 'tri',
        position: { x: 0.631, y: 0, z: 1.811 },
        rotation: { x: 0, y: 0.245, z: 0, w: 0.97 },
      },
      {
        id: 'otter',
        position: { x: -3.03, y: 0.016, z: -1.937 },
        rotation: { x: 0.131, y: -0.032, z: -0.119, w: -0.984 },
      },
      {
        id: 'sheep',
        position: { x: 2.999, y: 0.015, z: -0.666 },
        rotation: { x: 0, y: 0.629, z: 0, w: 0.777 },
      },
      {
        id: 'otter',
        position: { x: -3.094, y: 0.017, z: -0.535 },
        rotation: { x: 0.01, y: 0.984, z: 0.027, w: -0.176 },
      },
      {
        id: 'sheep',
        position: { x: -1.725, y: 0.015, z: -0.665 },
        rotation: { x: 0, y: 0.975, z: 0, w: -0.22 },
      },
    ],
    [
      {
        id: 'brachio',
        position: { x: -1.943, y: 0, z: 1.897 },
        rotation: { x: 0, y: 0.268, z: 0, w: -0.963 },
      },
      {
        id: 'otter',
        position: { x: -3.048, y: 0.015, z: -0.609 },
        rotation: { x: -0.071, y: 0.294, z: 0.102, w: 0.948 },
      },
      {
        id: 'hedgehog',
        position: { x: -0.715, y: 0, z: 0.606 },
        rotation: { x: -0.023, y: 0.846, z: 0.101, w: -0.523 },
      },
      {
        id: 'fox',
        position: { x: -3.108, y: -0.045, z: 1.9 },
        rotation: { x: -0.016, y: 0.662, z: -0.006, w: 0.749 },
      },
      {
        id: 'raccoon',
        position: { x: -1.813, y: 0.006, z: 0.566 },
        rotation: { x: 0.033, y: 0.687, z: 0.192, w: -0.7 },
      },
      {
        id: 'tri',
        position: { x: -0.515, y: 0.013, z: 1.882 },
        rotation: { x: 0.009, y: 0.516, z: 0.005, w: -0.857 },
      },
      {
        id: 'trex',
        position: { x: 1.774, y: -0.012, z: -1.864 },
        rotation: { x: -0.022, y: 0.974, z: 0.109, w: 0.199 },
      },
      {
        id: 'sheep',
        position: { x: -1.905, y: 0.015, z: -0.49 },
        rotation: { x: 0, y: 0.139, z: 0, w: -0.99 },
      },
      {
        id: 'trex',
        position: { x: -2.935, y: -0.012, z: -1.925 },
        rotation: { x: -0.102, y: 0.427, z: 0.049, w: 0.897 },
      },
      {
        id: 'tri',
        position: { x: 0.579, y: 0.029, z: -0.605 },
        rotation: { x: 0.013, y: 0.835, z: 0.019, w: -0.549 },
      },
      {
        id: 'fox',
        position: { x: -3.05, y: -0.045, z: 0.632 },
        rotation: { x: -0.018, y: 0.426, z: 0.009, w: -0.905 },
      },
      {
        id: 'hedgehog',
        position: { x: 0.744, y: 0.006, z: 1.917 },
        rotation: { x: 0.005, y: 0.926, z: 0.013, w: -0.377 },
      },
      {
        id: 'otter',
        position: { x: 1.761, y: 0.017, z: -0.502 },
        rotation: { x: 0.199, y: 0.403, z: -0.06, w: -0.891 },
      },
      {
        id: 'raccoon',
        position: { x: 2.885, y: 0.046, z: -1.861 },
        rotation: { x: -0.097, y: 0.811, z: 0.282, w: 0.503 },
      },
      {
        id: 'sheep',
        position: { x: 3.018, y: 0.015, z: -0.546 },
        rotation: { x: 0, y: 0.933, z: 0, w: -0.361 },
      },
      {
        id: 'brachio',
        position: { x: -0.585, y: 0.005, z: -0.656 },
        rotation: { x: -0.004, y: 0.483, z: -0.005, w: -0.876 },
      },
      {
        id: 'raccoon',
        position: { x: 0.52, y: -0.018, z: 0.736 },
        rotation: { x: -0.076, y: 0.635, z: 0.058, w: 0.767 },
      },
      {
        id: 'tri',
        position: { x: -0.499, y: 0.005, z: -1.826 },
        rotation: { x: 0, y: 0.388, z: 0.005, w: 0.922 },
      },
    ],
  ],
  24: [
    [
      {
        id: 'fox',
        position: { x: 1.884, y: -0.016, z: -1.905 },
        rotation: { x: -0.088, y: 0.8, z: -0.163, w: -0.571 },
      },
      {
        id: 'hedgehog',
        position: { x: 0.654, y: -0.015, z: 1.967 },
        rotation: { x: 0.032, y: 0.714, z: 0.04, w: -0.699 },
      },
      {
        id: 'brachio',
        position: { x: -0.516, y: 0.121, z: 2.101 },
        rotation: { x: -0.073, y: 0.572, z: -0.053, w: 0.815 },
      },
      {
        id: 'trex',
        position: { x: -1.743, y: -0.012, z: 1.77 },
        rotation: { x: -0.029, y: 0.961, z: 0.11, w: 0.252 },
      },
      {
        id: 'sheep',
        position: { x: 1.688, y: 0.034, z: -0.471 },
        rotation: { x: -0.038, y: 0.739, z: -0.042, w: -0.671 },
      },
      {
        id: 'tri',
        position: { x: 2.862, y: 0.003, z: -0.726 },
        rotation: { x: 0.004, y: 0.798, z: -0.005, w: 0.603 },
      },
      {
        id: 'otter',
        position: { x: -0.715, y: 0.016, z: -1.812 },
        rotation: { x: 0.029, y: 0.905, z: 0.028, w: -0.423 },
      },
      {
        id: 'raccoon',
        position: { x: -3.059, y: 0.021, z: 1.935 },
        rotation: { x: -0.238, y: 0.258, z: 0.045, w: 0.935 },
      },
      {
        id: 'otter',
        position: { x: -0.565, y: 0.015, z: 0.707 },
        rotation: { x: 0.06, y: 0.948, z: 0.048, w: -0.308 },
      },
      {
        id: 'sheep',
        position: { x: -2.904, y: 0.029, z: -2.086 },
        rotation: { x: 0.019, y: 0.607, z: 0.025, w: 0.794 },
      },
      {
        id: 'trex',
        position: { x: 0.699, y: -0.012, z: 0.62 },
        rotation: { x: -0.108, y: 0.298, z: 0.034, w: 0.948 },
      },
      {
        id: 'brachio',
        position: { x: -1.849, y: 0.011, z: -1.972 },
        rotation: { x: 0.016, y: 0.292, z: 0.005, w: -0.956 },
      },
      {
        id: 'fox',
        position: { x: 3.033, y: -0.033, z: -1.986 },
        rotation: { x: -0.043, y: 0.943, z: -0.11, w: -0.311 },
      },
      {
        id: 'raccoon',
        position: { x: -0.463, y: 0.117, z: -0.705 },
        rotation: { x: -0.097, y: 0.729, z: 0.404, w: 0.544 },
      },
      {
        id: 'tri',
        position: { x: -1.864, y: 0.005, z: -0.623 },
        rotation: { x: 0, y: 0.06, z: -0.007, w: -0.998 },
      },
      {
        id: 'hedgehog',
        position: { x: -1.697, y: -0.011, z: 0.708 },
        rotation: { x: 0.031, y: 0.613, z: 0.056, w: -0.788 },
      },
      {
        id: 'hedgehog',
        position: { x: 0.541, y: -0.015, z: -0.807 },
        rotation: { x: -0.017, y: 0.969, z: 0.048, w: 0.24 },
      },
      {
        id: 'sheep',
        position: { x: -3.109, y: 0.049, z: 0.675 },
        rotation: { x: -0.016, y: 0.982, z: -0.097, w: -0.163 },
      },
      {
        id: 'fox',
        position: { x: -3.098, y: -0.028, z: -0.745 },
        rotation: { x: 0.145, y: 0.3, z: -0.012, w: 0.943 },
      },
      {
        id: 'trex',
        position: { x: 0.53, y: 0.003, z: -2.002 },
        rotation: { x: -0.014, y: 0.694, z: 0.014, w: 0.72 },
      },
      {
        id: 'raccoon',
        position: { x: 3.114, y: 1.395, z: -2.125 },
        rotation: { x: 0.103, y: 0.835, z: 0.527, w: 0.12 },
      },
      {
        id: 'brachio',
        position: { x: -3.064, y: 1.32, z: 0.406 },
        rotation: { x: 0.436, y: 0.592, z: 0.178, w: -0.654 },
      },
      {
        id: 'tri',
        position: { x: -2.796, y: 1.384, z: -0.781 },
        rotation: { x: -0.426, y: 0.695, z: -0.197, w: 0.545 },
      },
      {
        id: 'hedgehog',
        position: { x: 1.304, y: 1.425, z: -1.889 },
        rotation: { x: -0.189, y: -0.09, z: 0.38, w: -0.901 },
      },
    ],
    [
      {
        id: 'tri',
        position: { x: 0.602, y: 0, z: 0.596 },
        rotation: { x: 0, y: 0.874, z: 0, w: -0.487 },
      },
      {
        id: 'brachio',
        position: { x: 0.488, y: 0.044, z: 1.995 },
        rotation: { x: -0.051, y: 0.364, z: 0.01, w: 0.93 },
      },
      {
        id: 'hedgehog',
        position: { x: -2.956, y: -0.012, z: -1.821 },
        rotation: { x: -0.057, y: 0.528, z: 0.014, w: 0.847 },
      },
      {
        id: 'otter',
        position: { x: -1.668, y: 0.065, z: 0.527 },
        rotation: { x: -0.172, y: 0.362, z: 0.305, w: 0.864 },
      },
      {
        id: 'trex',
        position: { x: -1.697, y: 0.032, z: -0.592 },
        rotation: { x: 0.032, y: 0.942, z: -0.096, w: 0.32 },
      },
      {
        id: 'raccoon',
        position: { x: 1.866, y: 0.107, z: -1.862 },
        rotation: { x: -0.144, y: 0.787, z: 0.376, w: 0.467 },
      },
      {
        id: 'fox',
        position: { x: -3.263, y: -0.044, z: 0.556 },
        rotation: { x: 0.023, y: 0.452, z: -0.027, w: 0.891 },
      },
      {
        id: 'sheep',
        position: { x: -3.084, y: 0.015, z: -0.632 },
        rotation: { x: 0, y: 0.079, z: 0, w: 0.997 },
      },
      {
        id: 'brachio',
        position: { x: -1.693, y: 0.003, z: 1.894 },
        rotation: { x: 0.005, y: 0.267, z: 0.002, w: -0.964 },
      },
      {
        id: 'trex',
        position: { x: -1.777, y: -0.012, z: -1.811 },
        rotation: { x: -0.108, y: 0.304, z: 0.035, w: 0.946 },
      },
      {
        id: 'otter',
        position: { x: 1.701, y: 0.034, z: -0.576 },
        rotation: { x: 0.05, y: 0.266, z: -0.041, w: -0.962 },
      },
      {
        id: 'fox',
        position: { x: 2.78, y: 0.059, z: -0.548 },
        rotation: { x: 0.351, y: 0.553, z: -0.025, w: 0.755 },
      },
      {
        id: 'tri',
        position: { x: 0.678, y: 0, z: -0.716 },
        rotation: { x: 0, y: 0.243, z: 0, w: 0.97 },
      },
      {
        id: 'raccoon',
        position: { x: 0.518, y: 0.061, z: -1.991 },
        rotation: { x: -0.101, y: 0.812, z: 0.311, w: 0.484 },
      },
      {
        id: 'hedgehog',
        position: { x: -0.878, y: 0.002, z: 0.657 },
        rotation: { x: 0.096, y: 0.407, z: 0.004, w: -0.908 },
      },
      {
        id: 'sheep',
        position: { x: -3.004, y: 0.067, z: 1.837 },
        rotation: { x: -0.033, y: 0.965, z: -0.146, w: -0.214 },
      },
      {
        id: 'brachio',
        position: { x: -0.488, y: 0.008, z: 1.784 },
        rotation: { x: 0.002, y: 0.976, z: -0.011, w: 0.219 },
      },
      {
        id: 'sheep',
        position: { x: 2.885, y: 0.044, z: -1.811 },
        rotation: { x: -0.027, y: 0.57, z: -0.052, w: 0.82 },
      },
      {
        id: 'trex',
        position: { x: -0.688, y: -0.012, z: -1.687 },
        rotation: { x: -0.113, y: -0.045, z: -0.005, w: 0.993 },
      },
      {
        id: 'otter',
        position: { x: -0.562, y: 0.015, z: -0.594 },
        rotation: { x: -0.008, y: 0.741, z: 0.134, w: 0.658 },
      },
      {
        id: 'tri',
        position: { x: 2.028, y: 1.221, z: -0.774 },
        rotation: { x: -0.143, y: 0.065, z: -0.675, w: 0.721 },
      },
      {
        id: 'hedgehog',
        position: { x: 3.074, y: 1.215, z: -1.886 },
        rotation: { x: 0.003, y: 0.857, z: -0.174, w: -0.485 },
      },
      {
        id: 'raccoon',
        position: { x: -3.089, y: 1.275, z: 1.476 },
        rotation: { x: -0.018, y: 0.813, z: 0.396, w: -0.426 },
      },
      {
        id: 'fox',
        position: { x: -1.96, y: 0.885, z: -0.776 },
        rotation: { x: -0.328, y: 0.168, z: -0.274, w: -0.888 },
      },
    ],
    [
      {
        id: 'sheep',
        position: { x: 0.972, y: 0.293, z: -2.163 },
        rotation: { x: -0.386, y: 0.867, z: 0.192, w: 0.25 },
      },
      {
        id: 'otter',
        position: { x: 0.605, y: 0.018, z: 0.75 },
        rotation: { x: -0.023, y: 0.084, z: 0, w: 0.996 },
      },
      {
        id: 'fox',
        position: { x: -2.797, y: 0.086, z: -0.701 },
        rotation: { x: -0.034, y: 0.918, z: 0.393, w: -0.029 },
      },
      {
        id: 'raccoon',
        position: { x: -2.897, y: 0.021, z: 1.986 },
        rotation: { x: 0.182, y: 0.458, z: 0.157, w: -0.855 },
      },
      {
        id: 'tri',
        position: { x: 0.687, y: 0.006, z: 1.996 },
        rotation: { x: -0.003, y: 0.803, z: 0.004, w: 0.596 },
      },
      {
        id: 'hedgehog',
        position: { x: 3.001, y: 0.009, z: -1.931 },
        rotation: { x: -0.003, y: 0.593, z: 0.129, w: 0.795 },
      },
      {
        id: 'brachio',
        position: { x: 0.573, y: 0, z: -0.538 },
        rotation: { x: 0, y: 0.614, z: 0, w: 0.79 },
      },
      {
        id: 'trex',
        position: { x: -0.471, y: -0.004, z: -0.689 },
        rotation: { x: -0.014, y: 0.966, z: 0.119, w: 0.231 },
      },
      {
        id: 'fox',
        position: { x: -0.727, y: -0.002, z: 0.601 },
        rotation: { x: 0.146, y: 0.944, z: 0.173, w: -0.241 },
      },
      {
        id: 'trex',
        position: { x: -1.836, y: -0.004, z: 1.807 },
        rotation: { x: 0.053, y: 0.932, z: 0.107, w: -0.342 },
      },
      {
        id: 'brachio',
        position: { x: 3.065, y: 0, z: -0.773 },
        rotation: { x: 0, y: 0.816, z: 0, w: -0.578 },
      },
      {
        id: 'otter',
        position: { x: -2.043, y: 0.016, z: 0.776 },
        rotation: { x: -0.019, y: 0.68, z: 0.168, w: 0.714 },
      },
      {
        id: 'raccoon',
        position: { x: -0.692, y: 0.035, z: 2.128 },
        rotation: { x: 0.273, y: 0.546, z: 0.017, w: -0.792 },
      },
      {
        id: 'hedgehog',
        position: { x: 1.861, y: 0.055, z: -1.923 },
        rotation: { x: -0.195, y: 0.972, z: 0.098, w: 0.084 },
      },
      {
        id: 'tri',
        position: { x: -1.796, y: 0, z: -1.783 },
        rotation: { x: 0, y: 0.855, z: 0, w: -0.518 },
      },
      {
        id: 'sheep',
        position: { x: -0.612, y: 0.05, z: -2.052 },
        rotation: { x: 0.062, y: 0.939, z: -0.011, w: 0.338 },
      },
      {
        id: 'hedgehog',
        position: { x: 1.71, y: 0.006, z: -0.68 },
        rotation: { x: 0.016, y: 0.731, z: 0.109, w: -0.673 },
      },
      {
        id: 'sheep',
        position: { x: -3.072, y: 0.062, z: 0.982 },
        rotation: { x: -0.045, y: 0.177, z: 0.058, w: 0.982 },
      },
      {
        id: 'otter',
        position: { x: -1.912, y: 0.065, z: -0.7 },
        rotation: { x: 0.331, y: 0.828, z: 0.111, w: -0.438 },
      },
      {
        id: 'brachio',
        position: { x: -3.06, y: 0, z: -1.539 },
        rotation: { x: 0, y: 0.842, z: 0, w: 0.539 },
      },
      {
        id: 'tri',
        position: { x: 2.81, y: 1.087, z: -0.555 },
        rotation: { x: 0.023, y: 0.701, z: -0.01, w: 0.713 },
      },
      {
        id: 'trex',
        position: { x: 1.578, y: 1.039, z: -1.871 },
        rotation: { x: 0.21, y: 0.784, z: 0.013, w: -0.584 },
      },
      {
        id: 'raccoon',
        position: { x: 0.304, y: 1.618, z: 2.213 },
        rotation: { x: -0.733, y: 0.671, z: 0.074, w: 0.084 },
      },
      {
        id: 'fox',
        position: { x: -2.023, y: 1.22, z: 0.826 },
        rotation: { x: 0.139, y: 0.262, z: -0.624, w: 0.723 },
      },
    ],
  ],
};
