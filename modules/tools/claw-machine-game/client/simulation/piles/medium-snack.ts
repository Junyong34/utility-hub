// pnpm settle-claw-piles로 만든 파일. 직접 고치지 않는다.
import type { DollPlacement } from '../claw-simulation.ts';

/** 인형 수마다 물리로 가라앉혀 둔 인형 배치 */
export const MEDIUM_SNACK_PILES: Readonly<
  Record<number, readonly (readonly DollPlacement[])[]>
> = {
  12: [
    [
      {
        id: 'strawberry',
        position: { x: -3.483, y: 0.012, z: -1.933 },
        rotation: { x: -0.206, y: 0.112, z: 0.139, w: 0.962 },
      },
      {
        id: 'cupcake',
        position: { x: -1.854, y: 0.37, z: 0.127 },
        rotation: { x: -0.113, y: 0.717, z: 0.6, w: 0.338 },
      },
      {
        id: 'donut',
        position: { x: -0.128, y: -0.02, z: 1.719 },
        rotation: { x: 0, y: 0.894, z: 0, w: -0.449 },
      },
      {
        id: 'icecream',
        position: { x: 3.275, y: -0.01, z: -1.758 },
        rotation: { x: 0, y: 0.377, z: 0, w: -0.926 },
      },
      {
        id: 'pudding',
        position: { x: 0.061, y: -0.02, z: 0.188 },
        rotation: { x: 0, y: 0.233, z: 0, w: -0.972 },
      },
      {
        id: 'icecream',
        position: { x: -1.85, y: 0.099, z: 1.718 },
        rotation: { x: -0.539, y: 0.603, z: -0.111, w: -0.577 },
      },
      {
        id: 'cupcake',
        position: { x: -3.419, y: 0.37, z: -0.012 },
        rotation: { x: -0.61, y: 0.298, z: -0.003, w: 0.734 },
      },
      {
        id: 'strawberry',
        position: { x: -1.795, y: 0.096, z: -2.082 },
        rotation: { x: -0.077, y: 0.356, z: -0.467, w: -0.806 },
      },
      {
        id: 'donut',
        position: { x: -0.271, y: 0.33, z: -1.729 },
        rotation: { x: -0.26, y: 0.658, z: 0.658, w: 0.26 },
      },
      {
        id: 'pudding',
        position: { x: 1.635, y: -0.02, z: -2.003 },
        rotation: { x: 0, y: 0.686, z: 0, w: 0.727 },
      },
      {
        id: 'donut',
        position: { x: -3.384, y: 0.024, z: 1.966 },
        rotation: { x: -0.236, y: 0.785, z: -0.09, w: -0.566 },
      },
      {
        id: 'pudding',
        position: { x: 1.699, y: 0.565, z: -0.965 },
        rotation: { x: 0.156, y: 0.423, z: 0.522, w: 0.724 },
      },
    ],
    [
      {
        id: 'cupcake',
        position: { x: 0.862, y: 0.37, z: 0.376 },
        rotation: { x: -0.072, y: 0.73, z: -0.606, w: 0.307 },
      },
      {
        id: 'icecream',
        position: { x: 0.032, y: 0.076, z: 1.745 },
        rotation: { x: -0.244, y: 0.056, z: 0.427, w: -0.869 },
      },
      {
        id: 'pudding',
        position: { x: -1.89, y: -0.02, z: -1.974 },
        rotation: { x: 0, y: 0.634, z: 0, w: 0.773 },
      },
      {
        id: 'donut',
        position: { x: 3.426, y: 0.027, z: -1.868 },
        rotation: { x: 0.107, y: 0.729, z: -0.238, w: 0.633 },
      },
      {
        id: 'strawberry',
        position: { x: -3.508, y: 0.003, z: -1.991 },
        rotation: { x: -0.161, y: 0.972, z: -0.14, w: 0.098 },
      },
      {
        id: 'pudding',
        position: { x: -1.746, y: -0.02, z: -0.096 },
        rotation: { x: 0, y: 0.99, z: 0, w: -0.14 },
      },
      {
        id: 'donut',
        position: { x: 1.753, y: 0.401, z: -1.686 },
        rotation: { x: 0.42, y: 0.151, z: 0.435, w: -0.782 },
      },
      {
        id: 'cupcake',
        position: { x: -1.236, y: 0.37, z: 2.071 },
        rotation: { x: 0.317, y: 0.789, z: -0.521, w: -0.07 },
      },
      {
        id: 'strawberry',
        position: { x: 0.121, y: 0.097, z: -2.278 },
        rotation: { x: 0.247, y: 0.396, z: -0.405, w: 0.786 },
      },
      {
        id: 'icecream',
        position: { x: -4.053, y: 0.866, z: 1.197 },
        rotation: { x: 0.801, y: 0.153, z: -0.063, w: -0.575 },
      },
      {
        id: 'strawberry',
        position: { x: -2.764, y: 0.192, z: 0.042 },
        rotation: { x: -0.337, y: 0.735, z: -0.401, w: 0.43 },
      },
      {
        id: 'icecream',
        position: { x: -2.951, y: 0.866, z: 0.362 },
        rotation: { x: 0.009, y: 0.442, z: 0.803, w: -0.399 },
      },
    ],
    [
      {
        id: 'donut',
        position: { x: 0.117, y: 0.159, z: 2.074 },
        rotation: { x: 0.217, y: 0.673, z: -0.458, w: 0.539 },
      },
      {
        id: 'strawberry',
        position: { x: -2.813, y: 0.097, z: 0.183 },
        rotation: { x: 0.319, y: 0.829, z: -0.351, w: -0.297 },
      },
      {
        id: 'icecream',
        position: { x: 1.74, y: -0.01, z: -1.949 },
        rotation: { x: 0, y: 0.608, z: 0, w: -0.794 },
      },
      {
        id: 'pudding',
        position: { x: 3.201, y: -0.02, z: -1.777 },
        rotation: { x: 0, y: 0.712, z: 0, w: -0.702 },
      },
      {
        id: 'cupcake',
        position: { x: -3.241, y: 0.089, z: -2.066 },
        rotation: { x: 0.215, y: -0.356, z: -0.225, w: -0.881 },
      },
      {
        id: 'pudding',
        position: { x: -1.677, y: -0.02, z: 1.768 },
        rotation: { x: 0, y: 0.75, z: 0, w: 0.662 },
      },
      {
        id: 'cupcake',
        position: { x: -0.702, y: 0.37, z: -0.291 },
        rotation: { x: 0.609, y: 0.345, z: 0.032, w: 0.713 },
      },
      {
        id: 'strawberry',
        position: { x: -0.001, y: 0.097, z: -2.718 },
        rotation: { x: 0.164, y: 0.668, z: 0.445, w: 0.574 },
      },
      {
        id: 'icecream',
        position: { x: -0.048, y: 0.866, z: -0.119 },
        rotation: { x: 0.601, y: 0.559, z: -0.533, w: -0.206 },
      },
      {
        id: 'donut',
        position: { x: -1.7, y: 0.077, z: -2.018 },
        rotation: { x: -0.223, y: 0.911, z: 0.298, w: 0.179 },
      },
      {
        id: 'cupcake',
        position: { x: -3.987, y: 0.33, z: 1.565 },
        rotation: { x: 0.362, y: 0.735, z: -0.451, w: -0.355 },
      },
      {
        id: 'icecream',
        position: { x: -2.278, y: 0.866, z: 2.678 },
        rotation: { x: -0.064, y: -0.132, z: 0.801, w: 0.58 },
      },
    ],
  ],
  18: [
    [
      {
        id: 'cupcake',
        position: { x: -3.3, y: 0.076, z: -2.019 },
        rotation: { x: -0.283, y: 0.926, z: -0.07, w: 0.24 },
      },
      {
        id: 'strawberry',
        position: { x: -0.02, y: 0.106, z: -1.973 },
        rotation: { x: 0.268, y: 0.32, z: 0.398, w: -0.817 },
      },
      {
        id: 'donut',
        position: { x: -1.649, y: 0.009, z: 1.775 },
        rotation: { x: 0.086, y: 0.898, z: -0.185, w: 0.39 },
      },
      {
        id: 'pudding',
        position: { x: -3.286, y: -0.02, z: 1.747 },
        rotation: { x: 0, y: 0.389, z: 0.001, w: -0.921 },
      },
      {
        id: 'icecream',
        position: { x: -3.533, y: 0.047, z: -0.025 },
        rotation: { x: 0.323, y: 0.21, z: 0.24, w: 0.891 },
      },
      {
        id: 'donut',
        position: { x: -0.087, y: 0.021, z: -0.072 },
        rotation: { x: 0.136, y: 0.286, z: -0.202, w: 0.927 },
      },
      {
        id: 'strawberry',
        position: { x: -2.138, y: 0.488, z: -0.194 },
        rotation: { x: 0.479, y: 0.43, z: -0.449, w: -0.62 },
      },
      {
        id: 'cupcake',
        position: { x: 3.317, y: 0.087, z: -1.937 },
        rotation: { x: 0.289, y: 0.915, z: -0.109, w: -0.26 },
      },
      {
        id: 'icecream',
        position: { x: -1.578, y: 0.548, z: -1.632 },
        rotation: { x: -0.122, y: 0.491, z: 0.699, w: -0.505 },
      },
      {
        id: 'pudding',
        position: { x: -0.071, y: -0.02, z: 1.861 },
        rotation: { x: 0, y: 0.982, z: 0, w: 0.19 },
      },
      {
        id: 'donut',
        position: { x: 1.713, y: 0.138, z: -2.005 },
        rotation: { x: 0.267, y: 0.431, z: 0.348, w: -0.788 },
      },
      {
        id: 'strawberry',
        position: { x: -0.765, y: 0.096, z: -1.522 },
        rotation: { x: 0.195, y: -0.663, z: 0.432, w: -0.579 },
      },
      {
        id: 'cupcake',
        position: { x: -1.114, y: 0.108, z: 0.141 },
        rotation: { x: -0.337, y: 0.94, z: 0.041, w: 0.016 },
      },
      {
        id: 'pudding',
        position: { x: -1.662, y: 1.339, z: 1.947 },
        rotation: { x: 0.339, y: 0.047, z: 0.733, w: 0.587 },
      },
      {
        id: 'icecream',
        position: { x: 0.221, y: 1.273, z: -0.08 },
        rotation: { x: -0.33, y: 0.459, z: -0.815, w: 0.127 },
      },
      {
        id: 'strawberry',
        position: { x: 0.397, y: 1.006, z: 1.466 },
        rotation: { x: 0.801, y: 0.148, z: 0.248, w: -0.524 },
      },
      {
        id: 'pudding',
        position: { x: -3.472, y: 1.563, z: 1.837 },
        rotation: { x: -0.286, y: 0.908, z: 0.248, w: -0.179 },
      },
      {
        id: 'donut',
        position: { x: -3.986, y: 1.179, z: 0.148 },
        rotation: { x: 0.817, y: 0.42, z: -0.218, w: -0.33 },
      },
    ],
    [
      {
        id: 'donut',
        position: { x: 3.351, y: 0.014, z: -2.305 },
        rotation: { x: 0.098, y: -0.047, z: -0.197, w: -0.974 },
      },
      {
        id: 'icecream',
        position: { x: -1.622, y: 0.103, z: 0.069 },
        rotation: { x: 0.171, y: 0.155, z: 0.525, w: -0.819 },
      },
      {
        id: 'strawberry',
        position: { x: 0.114, y: 0.097, z: -2.026 },
        rotation: { x: 0.283, y: 0.757, z: 0.38, w: 0.449 },
      },
      {
        id: 'pudding',
        position: { x: 1.522, y: -0.02, z: -2.044 },
        rotation: { x: 0, y: 0.873, z: 0, w: -0.488 },
      },
      {
        id: 'cupcake',
        position: { x: -1.922, y: 0.177, z: -1.389 },
        rotation: { x: -0.313, y: 0.119, z: 0.294, w: -0.895 },
      },
      {
        id: 'donut',
        position: { x: -0.125, y: 0.295, z: 0.415 },
        rotation: { x: 0.32, y: 0.578, z: 0.54, w: -0.52 },
      },
      {
        id: 'icecream',
        position: { x: -3.58, y: 0.014, z: 1.811 },
        rotation: { x: 0.046, y: 0.736, z: 0.254, w: 0.626 },
      },
      {
        id: 'cupcake',
        position: { x: -1.393, y: 0.37, z: 1.59 },
        rotation: { x: 0.165, y: 0.553, z: 0.588, w: -0.567 },
      },
      {
        id: 'pudding',
        position: { x: -3.276, y: -0.021, z: -1.851 },
        rotation: { x: 0, y: 0.638, z: 0, w: -0.77 },
      },
      {
        id: 'strawberry',
        position: { x: 1.379, y: 0.12, z: 1.425 },
        rotation: { x: -0.25, y: 0.87, z: 0.417, w: 0.082 },
      },
      {
        id: 'icecream',
        position: { x: -3.367, y: 0.057, z: 0.025 },
        rotation: { x: 0.01, y: 0.766, z: -0.434, w: -0.473 },
      },
      {
        id: 'cupcake',
        position: { x: -3.266, y: 1.302, z: 0.057 },
        rotation: { x: -0.592, y: -0.406, z: 0.69, w: -0.088 },
      },
      {
        id: 'strawberry',
        position: { x: -4.193, y: 1.318, z: -0.618 },
        rotation: { x: -0.394, y: 0.267, z: 0.416, w: -0.775 },
      },
      {
        id: 'donut',
        position: { x: 3.752, y: 0.977, z: -2.15 },
        rotation: { x: -0.308, y: 0.551, z: 0.759, w: -0.161 },
      },
      {
        id: 'pudding',
        position: { x: -4.164, y: 0.957, z: 1.203 },
        rotation: { x: -0.578, y: -0.306, z: -0.635, w: 0.412 },
      },
      {
        id: 'cupcake',
        position: { x: -2.885, y: 1.334, z: 0.805 },
        rotation: { x: -0.486, y: -0.208, z: -0.776, w: 0.344 },
      },
      {
        id: 'strawberry',
        position: { x: -0.692, y: 0.097, z: -1.857 },
        rotation: { x: 0.184, y: -0.014, z: -0.437, w: -0.88 },
      },
      {
        id: 'donut',
        position: { x: 0.603, y: 1.466, z: 0.142 },
        rotation: { x: -0.806, y: 0.248, z: -0.22, w: -0.491 },
      },
    ],
    [
      {
        id: 'pudding',
        position: { x: -0.15, y: -0.02, z: -1.805 },
        rotation: { x: 0, y: 0.266, z: 0, w: 0.964 },
      },
      {
        id: 'donut',
        position: { x: -3.997, y: 0.389, z: 0.19 },
        rotation: { x: 0.333, y: 0.778, z: 0.388, w: 0.366 },
      },
      {
        id: 'strawberry',
        position: { x: 3.258, y: 0.03, z: -2.066 },
        rotation: { x: 0.272, y: 0.942, z: -0.155, w: 0.124 },
      },
      {
        id: 'icecream',
        position: { x: -3.331, y: 0.145, z: 1.887 },
        rotation: { x: 0.48, y: 0.814, z: 0.305, w: -0.118 },
      },
      {
        id: 'cupcake',
        position: { x: 0.024, y: 0.124, z: 1.698 },
        rotation: { x: 0.269, y: 0.256, z: -0.242, w: -0.896 },
      },
      {
        id: 'icecream',
        position: { x: -1.597, y: 0.429, z: -1.752 },
        rotation: { x: 0.436, y: 0.404, z: 0.51, w: 0.622 },
      },
      {
        id: 'cupcake',
        position: { x: -1.73, y: 0.084, z: 1.768 },
        rotation: { x: -0.132, y: 0.841, z: -0.274, w: 0.448 },
      },
      {
        id: 'pudding',
        position: { x: 0.166, y: -0.02, z: -0.133 },
        rotation: { x: 0, y: 0.961, z: 0, w: -0.275 },
      },
      {
        id: 'donut',
        position: { x: 1.998, y: 0.209, z: -0.589 },
        rotation: { x: 0.179, y: -0.389, z: 0.4, w: 0.81 },
      },
      {
        id: 'strawberry',
        position: { x: -1.674, y: 0.054, z: -0.097 },
        rotation: { x: -0.006, y: 0.337, z: 0.379, w: -0.862 },
      },
      {
        id: 'icecream',
        position: { x: -3.343, y: 0.294, z: -2.011 },
        rotation: { x: 0.076, y: 0.333, z: -0.62, w: 0.706 },
      },
      {
        id: 'donut',
        position: { x: -1.055, y: 1.594, z: -1.609 },
        rotation: { x: 0.667, y: -0.221, z: 0.696, w: -0.151 },
      },
      {
        id: 'strawberry',
        position: { x: -3.144, y: 1.109, z: 2.803 },
        rotation: { x: -0.032, y: -0.303, z: 0.87, w: 0.389 },
      },
      {
        id: 'cupcake',
        position: { x: 0.398, y: 1.069, z: -2.367 },
        rotation: { x: -0.762, y: -0.486, z: -0.384, w: 0.187 },
      },
      {
        id: 'pudding',
        position: { x: -3.3, y: -0.02, z: -1.071 },
        rotation: { x: 0, y: 0.505, z: 0, w: -0.863 },
      },
      {
        id: 'icecream',
        position: { x: -3.839, y: 2.586, z: 0.603 },
        rotation: { x: -0.095, y: 0.269, z: -0.958, w: 0.017 },
      },
      {
        id: 'strawberry',
        position: { x: 1.314, y: 1.453, z: 2.473 },
        rotation: { x: 0.599, y: -0.222, z: 0.761, w: 0.112 },
      },
      {
        id: 'cupcake',
        position: { x: -2.168, y: 0.725, z: 0.767 },
        rotation: { x: -0.133, y: -0.274, z: 0.704, w: 0.641 },
      },
    ],
  ],
};
