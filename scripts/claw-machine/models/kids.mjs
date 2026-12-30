import {
  BLUSH,
  EYE,
  addBlush,
  addCurve,
  addEyes,
  addMouth,
} from './friends.mjs';
import { Model, cone, ell, rbox, tiltedEll } from './sdf.mjs';

const inEllipse = (x, y, [a, b], [w, h]) =>
  ((x - a) / w) ** 2 + ((y - b) / h) ** 2 < 1;

/** 활짝 웃는 입 */
function addSmile(model, y, width, color, radius = 0.017) {
  addCurve(
    model,
    Array.from({ length: 9 }, (_, index) => {
      const t = index / 4 - 1;
      return [t * width, y - (1 - t * t) * width * 0.6];
    }),
    radius,
    color
  );
}

/** 말랑콩: 콩처럼 동그란 몸에 귀와 발만 다르다. 많이 쌓으므로 삼각형을 아낀다. */
function bean(palette, build) {
  const m = new Model();
  m.u(ell([0, 0.7, 0], [0.78, 0.69, 0.72]), 0.1);
  build(m);
  return {
    model: m,
    palette,
    min: [-1.05, -0.08, -0.95],
    max: [1.05, 2.15, 1.1],
    triangles: 2200,
  };
}
const SOFT = [BLUSH, EYE];

const chick = () =>
  bean(['#ffd34a', '#f58a2c', ...SOFT], m => {
    m.u(ell([0, 0.72, 0.73], [0.15, 0.085, 0.13]), 0.02, 1);
    m.m(s => m.u(ell([s * 0.25, 0.05, 0.42], [0.16, 0.07, 0.2]), 0.03, 1));
    m.m(s =>
      m.u(tiltedEll([s * 0.78, 0.62, 0], [0.11, 0.27, 0.2], s * 0.5), 0.08)
    );
    m.u(cone([0, 1.34, 0], [0.02, 1.56, -0.04], 0.09, 0.05), 0.06);
    m.u(cone([0.05, 1.34, 0], [0.2, 1.48, -0.02], 0.07, 0.04), 0.05);
    addEyes(m, 0.3, 0.88, 0.07);
    addBlush(m, 0.47, 0.7, 0.09);
  });

const frog = () =>
  bean(['#7ac74f', '#dff2b4', ...SOFT], m => {
    m.m(s => m.u(ell([s * 0.38, 1.3, 0.22], [0.24, 0.24, 0.22]), 0.08));
    m.m(s => m.u(ell([s * 0.42, 0.07, 0.45], [0.23, 0.09, 0.22]), 0.05));
    m.paint = (x, y, z) =>
      z > 0.1 && inEllipse(x, y, [0, 0.36], [0.46, 0.34]) ? 1 : 0;
    addEyes(m, 0.39, 1.35, 0.085);
    addBlush(m, 0.52, 0.86, 0.09);
    addSmile(m, 0.86, 0.24, 3);
  });

const bunny = () =>
  bean(['#fff3ee', '#ffb3bf', ...SOFT], m => {
    m.m(s =>
      m.u(
        tiltedEll([s * 0.28, 1.62, -0.02], [0.17, 0.46, 0.12], -s * 0.14),
        0.08
      )
    );
    m.m(s => m.u(ell([s * 0.3, 0.07, 0.46], [0.19, 0.1, 0.24]), 0.05));
    m.u(ell([0, 0.45, -0.74], [0.18, 0.18, 0.16]), 0.04);
    m.u(ell([0, 0.78, 0.7], [0.06, 0.045, 0.04]), 0.01, 1);
    m.paint = (x, y, z, n) =>
      n[2] > 0.4 &&
      inEllipse(Math.abs(x) - (y - 1.62) * 0.14, y, [0.28, 1.64], [0.085, 0.33])
        ? 1
        : 0;
    addEyes(m, 0.28, 0.9, 0.07);
    addBlush(m, 0.46, 0.72, 0.1);
    addMouth(m, 0.72, 0.08, 3);
  });

const cat = () =>
  bean(['#f6a95c', '#fff4e2', ...SOFT, '#d97f34'], m => {
    m.m(s =>
      m.u(cone([s * 0.44, 1.18, 0.02], [s * 0.56, 1.58, 0], 0.25, 0.05), 0.07)
    );
    m.m(s => m.u(ell([s * 0.3, 0.07, 0.46], [0.19, 0.1, 0.22]), 0.05, 1));
    m.chain(
      [
        [0.2, 0.3, -0.6, 0.13],
        [0.6, 0.35, -0.72, 0.12],
        [0.82, 0.62, -0.55, 0.11],
      ],
      0.06
    );
    m.u(ell([0, 0.78, 0.7], [0.055, 0.04, 0.04]), 0.01, 3);
    m.paint = (x, y, z) => {
      if (z > 0.1 && inEllipse(x, y, [0, 0.55], [0.36, 0.3])) return 1;
      const ax = Math.abs(x);
      if (y > 1.12 && (ax < 0.055 || Math.abs(ax - 0.2) < 0.045) && z > -0.3)
        return 4;
      return Math.abs(ax - 0.76) < 0.2 &&
        Math.abs(((y - 0.4) % 0.26) - 0.1) < 0.045 &&
        y > 0.4 &&
        y < 0.95
        ? 4
        : 0;
    };
    addEyes(m, 0.29, 0.92, 0.07);
    addBlush(m, 0.48, 0.74, 0.09);
    addMouth(m, 0.72, 0.08, 3);
  });

const panda = () =>
  bean(['#fbf7f0', '#3b3440', ...SOFT], m => {
    m.m(s => m.u(ell([s * 0.5, 1.28, 0], [0.22, 0.21, 0.14]), 0.04, 1));
    m.m(s =>
      m.u(
        tiltedEll([s * 0.72, 0.52, 0.22], [0.16, 0.27, 0.2], s * 0.5),
        0.05,
        1
      )
    );
    m.m(s => m.u(ell([s * 0.34, 0.09, 0.44], [0.22, 0.13, 0.24]), 0.05, 1));
    m.m(s =>
      m.u(
        tiltedEll([s * 0.29, 0.9, 0.62], [0.14, 0.18, 0.06], s * 0.4),
        0.02,
        1
      )
    );
    m.u(ell([0, 0.76, 0.71], [0.07, 0.045, 0.04]), 0.01, 1);
    for (const s of [1, -1])
      m.balls.push([[s * 0.27, 0.92, 0.675], [0.055, 0.065, 0.035], s * 0.4]);
    addBlush(m, 0.5, 0.68, 0.085);
    addMouth(m, 0.7, 0.08, 1);
  });

const octopus = () =>
  bean(['#b88cf0', '#e3cffc', ...SOFT], m => {
    for (let i = 0; i < 8; i += 1) {
      const angle = ((i + 0.5) * Math.PI) / 4;
      const [x, z] = [Math.cos(angle), Math.sin(angle)];
      m.u(
        cone([x * 0.5, 0.3, z * 0.5], [x * 0.84, 0.14, z * 0.8], 0.2, 0.15),
        0.06
      );
    }
    m.u(ell([0, 0.98, 0], [0.7, 0.58, 0.66]), 0.12);
    addEyes(m, 0.27, 0.98, 0.08);
    addBlush(m, 0.45, 0.8, 0.09);
    addSmile(m, 0.8, 0.08, 3);
  });

/** 탈것은 옆모습이 정면을 보게 눕힌다. 바퀴는 앞뒤 양쪽에 있다. */
function addWheels(m, xs, radius, [tire, hub]) {
  for (const x of xs)
    for (const s of [1, -1]) {
      m.u(ell([x, radius, s * 0.44], [radius, radius, 0.17]), 0.01, tire);
      m.u(
        ell([x, radius, s * 0.58], [radius * 0.5, radius * 0.5, 0.06]),
        0.01,
        hub
      );
    }
}
const vehicle = (palette, max, build) => {
  const m = new Model();
  build(m);
  return { model: m, palette, min: [-1.3, -0.08, -1.25], max, triangles: 2500 };
};
const TIRE = '#3a3440';
const HUB = '#f3efe6';
const WINDOW = '#a9e0f7';

const bus = () =>
  vehicle(
    ['#ffc53a', TIRE, HUB, WINDOW, '#f0503c', '#fff6dc'],
    [1.3, 1.75, 0.85],
    m => {
      m.u(rbox([0, 0.88, 0], [1.08, 0.66, 0.52], 0.24), 0.02);
      m.u(rbox([0, 0.42, 0], [1.13, 0.1, 0.56], 0.08), 0.02, 4);
      addWheels(m, [-0.6, 0.6], 0.27, [1, 2]);
      m.m(s => m.u(ell([1.08, 0.6, s * 0.3], [0.06, 0.09, 0.09]), 0.01, 5));
      m.paint = (x, y, z, n) => {
        if (y < 0.86 || y > 1.3) return 0;
        if (Math.abs(n[0]) > 0.75) return Math.abs(z) < 0.36 ? 3 : 0;
        if (Math.abs(n[2]) < 0.6) return 0;
        return [-0.7, -0.24, 0.22, 0.68].some(c => Math.abs(x - c) < 0.18)
          ? 3
          : 0;
      };
    }
  );

const firetruck = () =>
  vehicle(
    ['#ea4335', TIRE, HUB, WINDOW, '#fff6dc', '#3f9ff0', '#ffd34a'],
    [1.3, 1.85, 0.85],
    m => {
      m.u(rbox([-0.3, 0.78, 0], [0.8, 0.42, 0.5], 0.16), 0.02);
      m.u(rbox([0.72, 0.86, 0], [0.42, 0.56, 0.52], 0.2), 0.04);
      addWheels(m, [-0.65, 0.62], 0.27, [1, 2]);
      m.m(s =>
        m.u(rbox([0.72, 1.46, s * 0.2], [0.13, 0.1, 0.16], 0.08), 0.01, 5)
      );
      m.m(s => m.u(ell([1.13, 0.62, s * 0.32], [0.05, 0.09, 0.1]), 0.01, 6));
      m.u(rbox([1.08, 0.42, 0], [0.1, 0.09, 0.5], 0.07), 0.01, 4);
      for (const z of [-0.2, 0.2])
        m.u(cone([-1.08, 1.3, z], [0.2, 1.44, z], 0.06, 0.06), 0.01, 4);
      for (const x of [-0.85, -0.52, -0.19, 0.12]) {
        const y = 1.42 + x * 0.11;
        m.u(cone([x, y, -0.2], [x, y, 0.2], 0.045, 0.045), 0.01, 4);
      }
      m.paint = (x, y, z, n) => {
        if (y > 0.88 && y < 1.2) {
          if (n[0] > 0.7 && x > 1) return Math.abs(z) < 0.36 ? 3 : 0;
          if (Math.abs(n[2]) > 0.6 && Math.abs(x - 0.76) < 0.2) return 3;
        }
        return Math.abs(n[2]) > 0.6 && x < 0.28 && Math.abs(y - 0.72) < 0.06
          ? 4
          : 0;
      };
    }
  );

const YELLOW = '#ffbe2e';

const police = () =>
  vehicle(
    ['#fbfaf5', TIRE, HUB, WINDOW, '#2f62d8', '#ea4335', '#ffd34a'],
    [1.3, 1.6, 0.85],
    m => {
      m.u(rbox([0, 0.58, 0], [1.16, 0.32, 0.54], 0.22), 0.02);
      m.u(rbox([-0.1, 1, 0], [0.66, 0.34, 0.46], 0.22), 0.1);
      addWheels(m, [-0.68, 0.68], 0.28, [1, 2]);
      m.u(rbox([-0.1, 1.4, 0.19], [0.13, 0.1, 0.17], 0.08), 0.01, 5);
      m.u(rbox([-0.1, 1.4, -0.19], [0.13, 0.1, 0.17], 0.08), 0.01, 4);
      m.m(s => m.u(ell([1.12, 0.66, s * 0.34], [0.06, 0.09, 0.1]), 0.01, 6));
      m.paint = (x, y, z, n) => {
        if (y > 0.95 && y < 1.24) {
          if (Math.abs(n[0]) > 0.6) return Math.abs(z) < 0.34 ? 3 : 0;
          if (Math.abs(n[2]) < 0.6) return 0;
          return Math.abs(x + 0.38) < 0.2 || Math.abs(x - 0.14) < 0.2 ? 3 : 0;
        }
        if (Math.abs(n[2]) < 0.6) return y > 0.8 && x > 0.62 ? 4 : 0;
        if (Math.abs(y - 0.8) < 0.035) return 6;
        return Math.abs(y - 0.62) < 0.12 ? 4 : 0;
      };
    }
  );

/** 빨간 십자는 적십자 표장이라 쓰지 않고 초록 십자를 단다. */
const ambulance = () =>
  vehicle(
    ['#fbfaf5', TIRE, HUB, WINDOW, '#f0503c', '#2fa866', '#ffd34a'],
    [1.3, 1.85, 0.85],
    m => {
      m.u(rbox([-0.28, 0.92, 0], [0.84, 0.62, 0.54], 0.16), 0.02);
      m.u(rbox([0.76, 0.7, 0], [0.42, 0.4, 0.5], 0.2), 0.06);
      addWheels(m, [-0.66, 0.64], 0.28, [1, 2]);
      m.m(s =>
        m.u(rbox([0.36, 1.58, s * 0.3], [0.13, 0.1, 0.15], 0.08), 0.01, 4)
      );
      m.m(s => m.u(ell([1.16, 0.6, s * 0.32], [0.05, 0.09, 0.1]), 0.01, 6));
      m.paint = (x, y, z, n) => {
        if (x > 0.62 && y > 0.74 && y < 1.02) {
          if (n[0] > 0.6) return Math.abs(z) < 0.36 ? 3 : 0;
          if (Math.abs(n[2]) > 0.6 && x < 1.02) return 3;
        }
        if (Math.abs(n[2]) < 0.6) return 0;
        const [across, up] = [Math.abs(x + 0.3), Math.abs(y - 1.1)];
        if (Math.min(across, up) < 0.08 && Math.max(across, up) < 0.23)
          return 5;
        return Math.abs(y - 0.6) < 0.08 ? 4 : 0;
      };
    }
  );

const mixer = () =>
  vehicle(
    ['#fff3dc', TIRE, HUB, WINDOW, '#f58a2c', '#6d6577', '#ffd34a'],
    [1.35, 2, 0.85],
    m => {
      m.u(rbox([-0.1, 0.42, 0], [1.1, 0.12, 0.44], 0.1), 0.02, 5);
      m.u(rbox([0.82, 0.88, 0], [0.38, 0.52, 0.52], 0.18), 0.02, 4);
      m.u(cone([0.08, 1.02, 0], [-0.42, 1.18, 0], 0.4, 0.52), 0.06);
      m.u(cone([-0.42, 1.18, 0], [-0.98, 1.42, 0], 0.52, 0.24), 0.06);
      m.u(cone([-1.04, 1.36, 0], [-1.14, 0.84, 0], 0.13, 0.1), 0.02, 5);
      addWheels(m, [-0.78, -0.2, 0.72], 0.27, [1, 2]);
      m.m(s => m.u(ell([1.2, 0.6, s * 0.32], [0.05, 0.08, 0.09]), 0.01, 6));
      m.m(s =>
        m.u(rbox([0.86, 1.08, s * 0.5], [0.2, 0.17, 0.05], 0.04), 0.005, 3)
      );
      m.u(rbox([1.18, 1.08, 0], [0.05, 0.17, 0.36], 0.04), 0.005, 3);
      // 통을 감아 도는 줄무늬
      m.paint = (x, y, z) => {
        const along = -x * 0.93 + (y - 1.18) * 0.37;
        const around = Math.atan2(z, y - 1.18 + (x + 0.42) * 0.4);
        const turn = along * 1.7 + around / (Math.PI * 2);
        return turn - Math.floor(turn) < 0.36 ? 4 : 0;
      };
    }
  );

/** 양쪽 무한궤도 */
function addTracks(m, reach, [track, hub]) {
  m.m(s => {
    m.u(rbox([0, 0.29, s * 0.46], [reach, 0.29, 0.19], 0.18), 0.01, track);
    for (const x of [-reach + 0.3, 0, reach - 0.3])
      m.u(ell([x, 0.29, s * 0.64], [0.15, 0.15, 0.06]), 0.01, hub);
  });
}

const excavator = () =>
  vehicle([YELLOW, TIRE, HUB, WINDOW, '#6d6577'], [1.35, 2.25, 0.85], m => {
    addTracks(m, 0.88, [1, 2]);
    m.u(cone([-0.1, 0.5, 0], [-0.1, 0.66, 0], 0.3, 0.3), 0.02, 4);
    m.u(rbox([-0.32, 0.92, 0], [0.62, 0.28, 0.52], 0.16), 0.02);
    m.u(rbox([-0.3, 1.36, 0.1], [0.36, 0.42, 0.36], 0.14), 0.03);
    m.chain(
      [
        [0.16, 0.98, 0, 0.17],
        [0.42, 1.62, 0, 0.16],
        [0.78, 1.98, 0, 0.15],
      ],
      0.03
    );
    m.u(cone([0.78, 1.98, 0], [1.08, 1.2, 0], 0.14, 0.11), 0.02);
    m.u(ell([0.78, 1.98, 0], [0.12, 0.12, 0.2]), 0.01, 4);
    m.u(rbox([0.98, 0.94, 0], [0.24, 0.24, 0.32], 0.12), 0.02, 4);
    m.cut(ell([0.76, 0.98, 0], [0.24, 0.17, 0.24]), 0.03, 4);
    for (const z of [-0.2, 0, 0.2])
      m.u(cone([0.86, 0.72, z], [0.7, 0.64, z], 0.07, 0.04), 0.02, 2);
    m.paint = (x, y, z, n) => {
      if (y < 1.22 || y > 1.64 || x > 0.12) return 0;
      if (Math.abs(n[0]) > 0.7) return Math.abs(z - 0.1) < 0.24 ? 3 : 0;
      return Math.abs(n[2]) > 0.6 && Math.abs(x + 0.3) < 0.24 ? 3 : 0;
    };
  });

/** 앞으로 오목하게 휜 삽날 */
const blade = (x, y, z) => {
  const middle = 1.08 + (y - 0.58) ** 2 * 0.7;
  return rbox([middle, 0.58, 0], [0.1, 0.5, 0.86], 0.09)(x, y, z) * 0.8;
};

const bulldozer = () =>
  vehicle(
    [YELLOW, TIRE, HUB, WINDOW, '#6d6577', '#f58a2c'],
    [1.35, 2, 0.95],
    m => {
      m.u(rbox([-0.1, 0.8, 0], [0.86, 0.34, 0.42], 0.16), 0.02);
      m.u(rbox([-0.42, 1.34, 0], [0.42, 0.42, 0.42], 0.14), 0.03);
      m.u(rbox([-0.42, 1.78, 0], [0.5, 0.08, 0.5], 0.07), 0.01, 5);
      m.u(cone([0.4, 1.1, 0.16], [0.4, 1.5, 0.16], 0.08, 0.08), 0.01, 4);
      m.u(blade, 0.01, 5);
      addTracks(m, 0.84, [1, 2]);
      m.m(s =>
        m.u(
          cone([0.3, 0.4, s * 0.7], [1.0, 0.36, s * 0.7], 0.08, 0.08),
          0.01,
          4
        )
      );
      m.paint = (x, y, z, n) => {
        if (n[0] > 0.7 && x > 0.6 && x < 0.9 && y > 0.6)
          return Math.abs(z) < 0.28 && Math.abs(y - 0.82) < 0.14 ? 4 : 0;
        if (y < 1.2 || y > 1.62) return 0;
        if (Math.abs(n[0]) > 0.7) return Math.abs(z) < 0.28 ? 3 : 0;
        return Math.abs(n[2]) > 0.6 && Math.abs(x + 0.42) < 0.27 ? 3 : 0;
      };
    }
  );

const train = () =>
  vehicle(
    ['#3aa57a', TIRE, '#ffd34a', WINDOW, '#ea5a46'],
    [1.35, 1.95, 0.85],
    m => {
      m.u(cone([-0.1, 0.8, 0], [0.86, 0.8, 0], 0.44, 0.42), 0.02);
      m.u(rbox([-0.62, 0.98, 0], [0.46, 0.66, 0.5], 0.14), 0.02);
      m.u(rbox([-0.62, 1.64, 0], [0.58, 0.1, 0.6], 0.09), 0.02, 4);
      m.u(cone([0.68, 1.1, 0], [0.68, 1.5, 0], 0.13, 0.2), 0.02, 4);
      m.u(ell([0.16, 1.26, 0], [0.17, 0.16, 0.17]), 0.02, 2);
      m.u(ell([1.24, 0.84, 0], [0.1, 0.15, 0.15]), 0.01, 2);
      m.u(rbox([0.05, 0.36, 0], [1.1, 0.1, 0.44], 0.08), 0.02, 4);
      addWheels(m, [-0.65, 0.05, 0.7], 0.26, [1, 2]);
      m.paint = (x, y, z, n) =>
        Math.abs(n[2]) > 0.6 && y > 1 && y < 1.4 && Math.abs(x + 0.62) < 0.26
          ? 3
          : 0;
    }
  );

const plane = () =>
  vehicle(
    ['#fdfaf3', '#3f9ff0', '#f0503c', WINDOW, EYE],
    [1.35, 1.85, 1.25],
    m => {
      m.u(ell([0, 0.68, 0], [1.16, 0.46, 0.46]), 0.04);
      m.u(ell([0.1, 0.62, 0], [0.32, 0.1, 1.16]), 0.06, 1);
      m.u(tiltedEll([-0.98, 1.16, 0], [0.2, 0.42, 0.09], 0.4), 0.06, 1);
      m.u(ell([-0.98, 0.84, 0], [0.18, 0.07, 0.5]), 0.04, 1);
      m.u(ell([1.16, 0.68, 0], [0.13, 0.14, 0.14]), 0.02, 2);
      m.m(s =>
        m.u(
          cone([-0.05, 0.42, s * 0.55], [0.4, 0.42, s * 0.55], 0.14, 0.13),
          0.02,
          2
        )
      );
      m.paint = (x, y, z, n) => {
        if (x > 0.62 && y > 0.78) return 3;
        return Math.abs(n[2]) > 0.4 &&
          [-0.55, -0.28, 0, 0.28].some(c => Math.hypot(x - c, y - 0.86) < 0.085)
          ? 3
          : 0;
      };
    }
  );

const rocket = () => {
  const m = new Model();
  m.u(ell([0, 1.08, 0], [0.54, 0.98, 0.54]), 0.04);
  m.u(cone([0, 0.12, 0], [0, 0.34, 0], 0.3, 0.38), 0.03, 3);
  for (let i = 0; i < 4; i += 1) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const [x, z] = [Math.cos(angle), Math.sin(angle)];
    m.u(
      cone([x * 0.42, 0.72, z * 0.42], [x * 0.82, 0.14, z * 0.82], 0.15, 0.13),
      0.05,
      1
    );
  }
  m.u(ell([0, 1.24, 0.46], [0.25, 0.25, 0.12]), 0.01, 3);
  m.u(ell([0, 1.24, 0.53], [0.18, 0.18, 0.1]), 0.01, 2);
  m.paint = (x, y) => (y > 1.62 || Math.abs(y - 0.66) < 0.07 ? 1 : 0);
  return {
    model: m,
    palette: ['#fdfaf3', '#f0503c', WINDOW, '#5b6fd6'],
    min: [-1, -0.08, -1],
    max: [1, 2.15, 1],
    triangles: 2500,
  };
};

const snack = (palette, build, max = [1, 2.1, 1]) => {
  const m = new Model();
  build(m);
  return { model: m, palette, min: [-1, -0.08, -1], max, triangles: 3000 };
};
const SPRINKLES = ['#fff6dc', '#ffd34a', '#5cc4e8', '#7ccf6a'];

const donut = () =>
  snack(['#e2a45f', '#f783a8', BLUSH, EYE, ...SPRINKLES], m => {
    const ring = (x, y, z) =>
      Math.hypot(Math.hypot(x, y - 0.88) - 0.53, z) - 0.35;
    m.u(ring, 0.02);
    m.disp = (x, y, z) => (z > 0.02 && isIced(x, y, z) ? -0.03 : 0);
    const isIced = (x, y, z) => {
      const angle = Math.atan2(y - 0.88, x);
      const out = Math.hypot(x, y - 0.88);
      return z > 0.04 + (out > 0.53 ? 0.07 * Math.sin(angle * 9) : 0);
    };
    m.paint = (x, y, z) => (isIced(x, y, z) ? 1 : 0);
    for (let i = 0; i < 14; i += 1) {
      const angle = (i * Math.PI * 2) / 14 + 0.2;
      const out = 0.53 + (i % 2 ? 0.14 : -0.12);
      if (Math.sin(angle) < -0.25) continue;
      const [x, y] = [Math.cos(angle) * out, 0.88 + Math.sin(angle) * out];
      const z = Math.sqrt(0.38 ** 2 - (out - 0.53) ** 2);
      const lean = i * 1.7;
      m.u(
        cone(
          [x - Math.cos(lean) * 0.06, y - Math.sin(lean) * 0.06, z],
          [x + Math.cos(lean) * 0.06, y + Math.sin(lean) * 0.06, z],
          0.032,
          0.032
        ),
        0.005,
        4 + (i % 4)
      );
    }
    addEyes(m, 0.23, 0.42, 0.055);
    addSmile(m, 0.36, 0.07, 3, 0.014);
  });

const icecream = () =>
  snack(
    ['#e8b06a', '#ffb0c4', '#fff0c9', '#c98440', '#e8384f', BLUSH, EYE],
    m => {
      m.u(cone([0, 0.12, 0], [0, 0.92, 0], 0.1, 0.44), 0.02);
      m.u(ell([0, 1.18, 0], [0.56, 0.42, 0.56]), 0.02, 1);
      for (let i = 0; i < 9; i += 1) {
        const angle = (i * Math.PI * 2) / 9;
        m.u(
          ell(
            [Math.cos(angle) * 0.47, 0.98, Math.sin(angle) * 0.47],
            [0.15, 0.13, 0.15]
          ),
          0.04,
          1
        );
      }
      m.u(ell([0, 1.6, 0], [0.42, 0.34, 0.42]), 0.03, 2);
      m.u(ell([0.04, 1.96, 0], [0.14, 0.14, 0.14]), 0.01, 4);
      m.paint = (x, y, z) => {
        const angle = Math.atan2(z, x);
        const wave = t => Math.abs((((t % 1) + 1) % 1) - 0.5);
        return wave(angle * 1.6 + y * 3) < 0.07 ||
          wave(angle * 1.6 - y * 3) < 0.07
          ? 3
          : 0;
      };
      addEyes(m, 0.2, 1.2, 0.055);
      addBlush(m, 0.34, 1.1, 0.07);
      addSmile(m, 1.1, 0.07, 6, 0.014);
    }
  );

const cupcake = () =>
  snack(
    ['#6fc7c0', '#fff4e2', '#e8384f', '#4fa8a1', BLUSH, EYE, ...SPRINKLES],
    m => {
      m.u(cone([0, 0.3, 0], [0, 0.62, 0], 0.46, 0.58), 0.02);
      m.cut((x, y) => y - 0.02, 0.1);
      m.u(ell([0, 0.96, 0], [0.74, 0.28, 0.74]), 0.03, 1);
      m.u(ell([0.02, 1.28, 0], [0.54, 0.24, 0.54]), 0.03, 1);
      m.u(ell([0, 1.54, 0], [0.32, 0.2, 0.32]), 0.03, 1);
      m.u(ell([0, 1.8, 0], [0.16, 0.16, 0.16]), 0.01, 2);
      m.paint = (x, y, z) => (Math.sin(Math.atan2(z, x) * 16) > 0.25 ? 3 : 0);
      for (let i = 0; i < 12; i += 1) {
        const angle = i * 2.4;
        const y = i % 2 ? 1.36 : 1.06;
        const out = i % 2 ? 0.5 : 0.69;
        m.u(
          ell(
            [Math.cos(angle) * out, y, Math.sin(angle) * out],
            [0.045, 0.045, 0.045]
          ),
          0.005,
          6 + (i % 4)
        );
      }
      addEyes(m, 0.22, 0.52, 0.055);
      addSmile(m, 0.44, 0.07, 5, 0.014);
    }
  );

const strawberry = () =>
  snack(['#ee3f52', '#55b04a', '#ffe08a', BLUSH, EYE], m => {
    m.u(ell([0, 1.0, 0], [0.7, 0.55, 0.64]), 0.05);
    m.u(cone([0, 0.24, 0], [0, 0.85, 0], 0.22, 0.58), 0.2);
    for (let i = 0; i < 6; i += 1) {
      const angle = (i * Math.PI) / 3;
      const [x, z] = [Math.cos(angle), Math.sin(angle)];
      m.u(
        cone([x * 0.1, 1.54, z * 0.1], [x * 0.52, 1.44, z * 0.5], 0.1, 0.045),
        0.05,
        1
      );
    }
    m.u(cone([0, 1.52, 0], [0.05, 1.8, 0], 0.06, 0.05), 0.04, 1);
    for (let row = 0; row < 5; row += 1)
      for (let i = 0; i < 9; i += 1) {
        const angle = ((i + (row % 2) / 2) * Math.PI * 2) / 9;
        const d = [Math.cos(angle), 0, Math.sin(angle)];
        const y = 0.35 + row * 0.24;
        // 얼굴 자리는 비운다.
        if (d[2] > 0.6 && y > 0.6 && y < 1.2) continue;
        m.seeds = [...(m.seeds ?? []), [y, d]];
      }
    const spots = m.seeds.map(([y, d]) => m.surf([0, y, 0], d));
    for (const at of spots) m.u(ell(at, [0.035, 0.055, 0.035]), 0.005, 2);
    addEyes(m, 0.25, 1.0, 0.065);
    addBlush(m, 0.4, 0.84, 0.08);
    addSmile(m, 0.88, 0.09, 4);
  });

const pudding = () =>
  snack(['#ffd873', '#a8592a', '#fff8ea', '#e8384f', BLUSH, EYE], m => {
    m.u(cone([0, 0.3, 0], [0, 1.0, 0], 0.76, 0.56), 0.02);
    m.cut((x, y) => y - 0.02, 0.12);
    m.cut((x, y) => 1.32 - y, 0.12);
    m.u(ell([0, 1.4, 0], [0.3, 0.16, 0.3]), 0.04, 2);
    m.u(ell([0, 1.62, 0], [0.15, 0.15, 0.15]), 0.01, 3);
    m.paint = (x, y, z) =>
      y > 1.08 + 0.09 * Math.sin(Math.atan2(z, x) * 7) ? 1 : 0;
    addEyes(m, 0.27, 0.72, 0.065);
    addBlush(m, 0.44, 0.56, 0.08);
    addSmile(m, 0.6, 0.09, 5);
  });

export const kids = {
  chick,
  frog,
  bunny,
  cat,
  panda,
  octopus,
  donut,
  icecream,
  cupcake,
  strawberry,
  pudding,
  bus,
  police,
  ambulance,
  firetruck,
  mixer,
  excavator,
  bulldozer,
  train,
  plane,
  rocket,
};
