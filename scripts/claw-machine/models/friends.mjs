import { Model, V, cone, ell, norm, tiltedEll } from './sdf.mjs';

export const EYE = '#2a1a14';
export const BLUSH = '#f3a08f';
const inEllipse = (x, y, [a, b], [w, h]) =>
  ((x - a) / w) ** 2 + ((y - b) / h) ** 2 < 1;

/** 얼굴 앞쪽 표면 위의 점. 눈과 입을 표면에 붙일 때 쓴다. */
export const onFace = (model, x, y, lift = 0) => {
  const step = 0.004;
  let z = 1.4;
  while (z > 0 && model.f(x, y, z) > 0) z -= step;
  return [x, y, z + lift];
};

/** 반짝이는 동그란 눈 한 쌍 */
export function addEyes(model, x, y, size, center = 0) {
  for (const side of [1, -1]) {
    const point = onFace(model, center + side * x, y, -size * 0.12);
    const normal = model.n(...point);
    model.balls.push([
      point,
      [size, size * 1.22, size * 0.62],
      Math.atan2(normal[0], normal[2]),
    ]);
  }
}

/** 볼 터치. 칠하면 삼각형이 적을 때 각져 보여서 얇은 원반을 얹는다. */
export function addBlush(model, x, y, size, center = 0) {
  for (const side of [1, -1]) {
    const point = onFace(model, center + side * x, y, -size * 0.12);
    const normal = model.n(...point);
    model.blushes.push([
      point,
      [size, size * 0.72, size * 0.24],
      Math.atan2(normal[0], normal[2]),
    ]);
  }
}

/** 표면을 따라 그린 가는 선. 감은 눈과 입에 쓴다. */
export function addCurve(model, points, radius, color) {
  model.lines.push([
    points.map(([x, y]) => onFace(model, x, y, 0.004)),
    radius,
    color,
  ]);
}

/** 코에서 양쪽으로 갈라지는 입 */
export function addMouth(model, y, width, color, radius = 0.013, center = 0) {
  for (const side of [1, -1])
    addCurve(
      model,
      Array.from({ length: 9 }, (_, index) => {
        const t = index / 8;
        return [
          center + side * t * width,
          y - Math.sin(t * Math.PI) * width * 0.42,
        ];
      }),
      radius,
      color
    );
}

/** 꼬리를 앞으로 끌어안은 여우 */
function fox() {
  const [CREAM, DARK, INK] = [1, 2, 4];
  const m = new Model();
  m.u(ell([0, 0.56, 0], [0.5, 0.56, 0.45]), 0.12);
  m.u(ell([0, 1.34, 0.02], [0.66, 0.5, 0.52]), 0.12);
  m.m(s => m.u(ell([s * 0.4, 1.2, 0.18], [0.32, 0.27, 0.32]), 0.14));
  m.u(ell([0, 1.2, 0.5], [0.18, 0.13, 0.21]), 0.1);
  m.m(s =>
    m.u(tiltedEll([s * 0.45, 1.82, 0], [0.23, 0.37, 0.13], -s * 0.3), 0.09)
  );
  m.m(s => m.u(ell([s * 0.28, 0.12, 0.32], [0.2, 0.14, 0.27]), 0.05, DARK));
  m.chain(
    [
      [0.1, 0.3, -0.4, 0.13],
      [0.62, 0.3, -0.38, 0.22],
      [0.95, 0.4, -0.02, 0.32],
      [0.83, 0.5, 0.42, 0.35],
      [0.45, 0.6, 0.62, 0.31],
    ],
    0.05
  );
  m.chain(
    [
      [0.45, 0.6, 0.62, 0.31],
      [0.2, 0.68, 0.68, 0.25],
      [-0.06, 0.78, 0.66, 0.12],
    ],
    0.05,
    CREAM
  );
  m.m(s =>
    m.u(
      cone([s * 0.44, 0.94, 0.24], [s * 0.26, 0.86, 0.78], 0.13, 0.11),
      0.05,
      DARK
    )
  );
  m.u(ell([0, 1.28, 0.7], [0.078, 0.058, 0.05]), 0.02, INK);
  m.paint = (x, y, z, n) => {
    const ax = Math.abs(x);
    if (y > 1.62) {
      if (y > 2.0 + (ax - 0.5) * 0.3) return DARK;
      const u = ax - 0.45 - (y - 1.82) * 0.3;
      if (n[2] > 0.35 && inEllipse(u, y, [0, 1.84], [0.115, 0.22]))
        return CREAM;
      return 0;
    }
    if (y > 0.95 && z > 0.05) {
      if (
        y <
        1.27 +
          0.42 * (ax - 0.12) * (ax > 0.12 ? 1 : 0) -
          0.55 * Math.max(0, ax - 0.45)
      )
        return CREAM;
      return 0;
    }
    return y > 0.3 && z > 0.15 && inEllipse(x, y, [0, 0.66], [0.33, 0.42])
      ? CREAM
      : 0;
  };
  for (const s of [1, -1])
    addCurve(
      m,
      Array.from({ length: 11 }, (_, i) => {
        const a = Math.PI * (i / 10);
        return [s * 0.27 + Math.cos(a) * 0.105, 1.46 - Math.sin(a) * 0.085];
      }),
      0.021,
      INK
    );
  addBlush(m, 0.5, 1.2, 0.1);
  addMouth(m, 1.19, 0.085, INK);
  return {
    model: m,
    palette: ['#c95a30', '#fff0d6', '#5a3026', BLUSH, EYE],
    min: [-1, -0.08, -0.85],
    max: [1.4, 2.35, 1.1],
  };
}

/** 조개를 안은 수달 */
function otter() {
  const [CREAM, SHELL, RIDGE, INK, DARK] = [1, 2, 3, 5, 6];
  const m = new Model();
  m.u(ell([0, 0.6, 0], [0.55, 0.62, 0.48]), 0.12);
  m.u(ell([0, 1.45, 0.02], [0.61, 0.51, 0.52]), 0.12);
  m.m(s => m.u(ell([s * 0.17, 1.33, 0.44], [0.21, 0.15, 0.16]), 0.08));
  m.m(s => m.u(ell([s * 0.49, 1.82, 0], [0.14, 0.14, 0.09]), 0.05));
  m.m(s => m.u(ell([s * 0.29, 0.11, 0.36], [0.2, 0.13, 0.27]), 0.05, DARK));
  m.chain(
    [
      [0.1, 0.3, -0.35, 0.24],
      [0.42, 0.2, -0.6, 0.2],
      [0.62, 0.17, -0.66, 0.15],
      [0.78, 0.2, -0.64, 0.08],
    ],
    0.08
  );
  m.u(ell([0, 0.8, 0.56], [0.27, 0.24, 0.1]), 0.03, SHELL);
  for (const i of [-2, -1, 0, 1, 2])
    m.u(
      cone(
        [i * 0.02, 0.62, 0.63],
        [i * 0.1, 0.97 - Math.abs(i) * 0.05, 0.615],
        0.014,
        0.028
      ),
      0.015,
      RIDGE
    );
  m.m(s =>
    m.u(cone([s * 0.48, 0.95, 0.18], [s * 0.27, 0.76, 0.62], 0.14, 0.105), 0.05)
  );
  m.u(ell([0, 1.43, 0.59], [0.095, 0.065, 0.055]), 0.02, INK);
  m.paint = (x, y, z, n) => {
    const ax = Math.abs(x);
    if (y > 1.02) {
      if (ax > 0.4 && y > 1.72)
        return n[2] > 0.4 && Math.hypot(ax - 0.49, y - 1.83) < 0.08 ? CREAM : 0;
      return z > 0.1 && inEllipse(x, y, [0, 1.24], [0.5, 0.27]) ? CREAM : 0;
    }
    return z > 0.1 &&
      z < 0.56 - ax * 0.35 &&
      inEllipse(x, y, [0, 0.58], [0.38, 0.47])
      ? CREAM
      : 0;
  };
  addEyes(m, 0.27, 1.56, 0.075);
  addBlush(m, 0.42, 1.34, 0.095);
  addMouth(m, 1.35, 0.1, INK);
  return {
    model: m,
    palette: [
      '#8a5e45',
      '#f3dcc0',
      '#f7b9a0',
      '#ee9378',
      BLUSH,
      EYE,
      '#6f4936',
    ],
    min: [-0.95, -0.08, -1.05],
    max: [1.15, 2.15, 1],
  };
}

/** 밤송이처럼 둥근 고슴도치 */
function hedgehog() {
  const [SPINE, SPINE_DARK, PINK, INK] = [1, 2, 3, 4];
  const m = new Model();
  const center = [0, 0.8, -0.2];
  const size = [0.76, 0.74, 0.6];
  m.u(ell([0, 0.64, 0.12], [0.6, 0.6, 0.5]), 0.08);
  m.u(ell(center, size), 0.03, SPINE);
  m.u(ell([0, 0.75, 0.52], [0.24, 0.19, 0.24]), 0.12);
  m.m(s => m.u(ell([s * 0.47, 1.14, 0.2], [0.15, 0.15, 0.08]), 0.04));
  m.m(s => m.u(ell([s * 0.47, 0.45, 0.42], [0.13, 0.11, 0.16]), 0.05));
  m.m(s => m.u(ell([s * 0.27, 0.1, 0.42], [0.17, 0.11, 0.22]), 0.05));
  m.u(ell([0, 0.82, 0.74], [0.085, 0.07, 0.055]), 0.02, INK);
  m.paint = (x, y, z, n) => {
    const ax = Math.abs(x);
    if (n[2] > 0.4 && Math.hypot(ax - 0.47, y - 1.15) < 0.085) return PINK;
    return 0;
  };
  // 가시는 황금각으로 돌려 고르게 심고, 얼굴 쪽은 비워 둔다.
  for (let i = 0; i < 74; i += 1) {
    const y = 1 - ((i + 0.5) / 74) * 1.6;
    const ring = Math.sqrt(1 - y * y);
    const turn = i * 2.39996;
    const v = [Math.cos(turn) * ring, y, Math.sin(turn) * ring];
    if (v[2] > 0.5 || (v[2] > 0.2 && v[1] < 0.5)) continue;
    const base = center.map((c, axis) => c + v[axis] * size[axis] * 0.95);
    const outward = norm(v.map((value, axis) => value / size[axis]));
    const tip = V.add(base, V.mul(norm(V.add(outward, [0, 0.12, -0.2])), 0.3));
    m.cones.push([base, tip, 0.135, i % 3 ? SPINE : SPINE_DARK]);
  }
  addEyes(m, 0.23, 0.97, 0.07);
  addBlush(m, 0.4, 0.8, 0.095);
  addMouth(m, 0.71, 0.08, INK);
  return {
    model: m,
    palette: ['#f6d9b4', '#a0714d', '#7e5439', BLUSH, EYE],
    min: [-1, -0.08, -1],
    max: [1, 1.7, 1.1],
  };
}

/** 줄무늬 꼬리 너구리 */
function raccoon() {
  const [CREAM, DARK, INK] = [1, 2, 4];
  const m = new Model();
  m.u(ell([0, 0.58, 0], [0.55, 0.6, 0.48]), 0.12);
  m.u(ell([0, 1.42, 0.02], [0.65, 0.51, 0.52]), 0.12);
  m.m(s => m.u(ell([s * 0.4, 1.28, 0.16], [0.3, 0.25, 0.32]), 0.12));
  m.u(ell([0, 1.27, 0.48], [0.2, 0.14, 0.17]), 0.09);
  m.m(s =>
    m.u(tiltedEll([s * 0.44, 1.86, 0], [0.19, 0.22, 0.1], -s * 0.2), 0.06)
  );
  m.m(s => m.u(ell([s * 0.29, 0.11, 0.35], [0.2, 0.13, 0.26]), 0.05, DARK));
  m.m(s =>
    m.u(
      cone([s * 0.5, 0.92, 0.12], [s * 0.42, 0.56, 0.42], 0.15, 0.12),
      0.05,
      DARK
    )
  );
  const tail = [
    [0.28, 0.3, -0.32, 0.17],
    [0.55, 0.36, -0.42, 0.24],
    [0.78, 0.58, -0.42, 0.27],
    [0.95, 0.86, -0.34, 0.25],
    [1.05, 1.1, -0.24, 0.14],
  ];
  m.chain(tail, 0.05);
  m.u(ell([0, 1.34, 0.63], [0.08, 0.058, 0.05]), 0.02, INK);
  m.paint = (x, y, z, n) => {
    const ax = Math.abs(x);
    if (x > 0.42 && z < -0.02 && y < 1.3) {
      const along = (x - 0.4) * 0.62 + (y - 0.3) * 0.78;
      return along > 0.18 && ((along + 0.02) / 0.3) % 1 > 0.5 ? DARK : 0;
    }
    if (y > 1.68)
      return y > 1.77 &&
        n[2] > 0.35 &&
        inEllipse(ax, y, [0.45, 1.86], [0.1, 0.13])
        ? DARK
        : 0;
    if (y > 1 && z > 0.05) {
      const u = ax - 0.3;
      const v = y - 1.45 + u * 0.42;
      if ((u / 0.27) ** 2 + (v / 0.155) ** 2 < 1) return DARK;
      if ((u / 0.36) ** 2 + ((v - 0.02) / 0.235) ** 2 < 1 || y < 1.36)
        return CREAM;
      return 0;
    }
    return z > 0.12 && inEllipse(x, y, [0, 0.55], [0.36, 0.44]) ? CREAM : 0;
  };
  addEyes(m, 0.26, 1.47, 0.07);
  addBlush(m, 0.49, 1.2, 0.09);
  addMouth(m, 1.26, 0.09, INK);
  return {
    model: m,
    palette: ['#9c9ba3', '#f7f0e6', '#4a4650', BLUSH, EYE],
    min: [-0.95, -0.08, -0.95],
    max: [1.4, 2.25, 0.95],
  };
}

/** 구름처럼 몽실몽실한 양 */
function sheep() {
  const [SKIN, SKIN_DARK, INK] = [1, 2, 4];
  const m = new Model();
  m.u(ell([0, 0.78, -0.05], [0.62, 0.54, 0.54]), 0.05);
  const puffs = 34;
  for (let i = 0; i < puffs; i += 1) {
    const y = 1 - ((i + 0.5) / puffs) * 1.8;
    const ring = Math.sqrt(1 - y * y);
    const turn = i * 2.39996;
    const at = [
      Math.cos(turn) * ring * 0.58,
      0.79 + y * 0.5,
      -0.05 + Math.sin(turn) * ring * 0.5,
    ];
    if (at[2] > 0.3 && at[1] > 0.95 && Math.abs(at[0]) < 0.35) continue;
    m.u(ell(at, [0.215, 0.205, 0.215]), 0.045);
  }
  m.u(ell([0, 1.2, 0.42], [0.4, 0.37, 0.34]), 0.03, SKIN);
  m.u(ell([0, 1.1, 0.66], [0.2, 0.15, 0.13]), 0.1, SKIN);
  m.m(s =>
    m.u(
      tiltedEll([s * 0.52, 1.23, 0.34], [0.23, 0.1, 0.12], -s * 0.4),
      0.05,
      SKIN
    )
  );
  for (const [x, y, z, r] of [
    [0, 1.62, 0.38, 0.23],
    [-0.25, 1.55, 0.34, 0.19],
    [0.25, 1.55, 0.34, 0.19],
    [-0.12, 1.68, 0.2, 0.2],
    [0.14, 1.68, 0.2, 0.2],
  ])
    m.u(ell([x, y, z], [r, r * 0.86, r]), 0.04);
  for (const s of [1, -1])
    for (const z of [0.22, -0.32]) {
      m.u(
        cone([s * 0.3, 0.32, z], [s * 0.3, 0.12, z], 0.135, 0.13),
        0.03,
        SKIN
      );
      m.u(
        ell([s * 0.3, 0.07, z + 0.02], [0.145, 0.08, 0.155]),
        0.02,
        SKIN_DARK
      );
    }
  m.u(ell([0, 1.15, 0.785], [0.055, 0.038, 0.035]), 0.02, INK);
  addEyes(m, 0.18, 1.26, 0.062);
  addBlush(m, 0.28, 1.11, 0.08);
  addMouth(m, 1.08, 0.07, INK);
  return {
    model: m,
    palette: ['#fff4e2', '#d3a583', '#a87c5f', BLUSH, EYE],
    min: [-1, -0.08, -0.95],
    max: [1, 2.05, 1.05],
  };
}

export const friends = { fox, otter, hedgehog, raccoon, sheep };
