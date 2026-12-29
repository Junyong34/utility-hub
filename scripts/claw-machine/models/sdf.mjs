/**
 * 인형 조형 도구. 거리 함수로 부품을 이어 붙인 뒤 표면 그물로 바꾼다.
 * 겹친 구를 따로 그리면 이음매가 보여서 한 덩어리로 만든다.
 */
export const V = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  len: a => Math.hypot(a[0], a[1], a[2]),
};
export const norm = a => V.mul(a, 1 / (V.len(a) || 1)),
  cl = (x, a, b) => Math.min(b, Math.max(a, x));
export const ell = (c, r) => (x, y, z) => {
  const a = (x - c[0]) / r[0],
    b = (y - c[1]) / r[1],
    d = (z - c[2]) / r[2],
    k0 = Math.hypot(a, b, d),
    k1 = Math.hypot(a / r[0], b / r[1], d / r[2]);
  return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
};
export const cone = (a, b, ra, rb) => {
  const ba = V.sub(b, a),
    l2 = V.dot(ba, ba);
  return (x, y, z) => {
    const p = [x - a[0], y - a[1], z - a[2]],
      h = cl(V.dot(p, ba) / l2, 0, 1);
    return (
      Math.hypot(p[0] - ba[0] * h, p[1] - ba[1] * h, p[2] - ba[2] * h) -
      (ra + (rb - ra) * h)
    );
  };
};
export const rbox = (c, h, r, tilt = 0) => {
  const C = Math.cos(tilt),
    S = Math.sin(tilt);
  return (x, y, z) => {
    const X = x - c[0],
      Y0 = y - c[1],
      Z0 = z - c[2],
      Y = Y0 * C - Z0 * S,
      Z = Y0 * S + Z0 * C;
    const qx = Math.abs(X) - h[0] + r,
      qy = Math.abs(Y) - h[1] + r,
      qz = Math.abs(Z) - h[2] + r;
    return (
      Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) +
      Math.min(Math.max(qx, qy, qz), 0) -
      r
    );
  };
};
const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
export class Model {
  constructor() {
    this.p = [];
    this.cuts = [];
    this.disp = null;
    this.paint = null;
    this.cones = [];
    this.balls = [];
    this.lines = [];
    this.blushes = [];
  }
  u(f, k = 0.12, c = 0) {
    this.p.push([f, k, c]);
    return this;
  }
  m(fn, k, c) {
    fn(1);
    fn(-1);
    return this;
  }
  chain(p0, k, c) {
    const q = i => p0[cl(i, 0, p0.length - 1)],
      pts = [];
    for (let i = 0; i < p0.length - 1; i++)
      for (let j = 0; j < 4; j++) {
        const t = j / 4,
          a = q(i - 1),
          b = q(i),
          d = q(i + 1),
          e = q(i + 2);
        pts.push(
          [0, 1, 2, 3].map(
            w =>
              0.5 *
              (2 * b[w] +
                (d[w] - a[w]) * t +
                (2 * a[w] - 5 * b[w] + 4 * d[w] - e[w]) * t * t +
                (3 * b[w] - a[w] - 3 * d[w] + e[w]) * t * t * t)
          )
        );
      }
    pts.push(q(p0.length - 1));
    for (let i = 0; i < pts.length - 1; i++)
      this.u(
        cone(
          pts[i].slice(0, 3),
          pts[i + 1].slice(0, 3),
          pts[i][3],
          pts[i + 1][3]
        ),
        k,
        c
      );
  }
  cut(f, k = 0.03, c = -1) {
    this.cuts.push([f, k, c]);
  }
  f(x, y, z) {
    let d = 9;
    for (const [f, k] of this.p) d = smin(d, f(x, y, z), k);
    for (const [f, k] of this.cuts) d = -smin(-d, f(x, y, z), k);
    if (this.disp) d += this.disp(x, y, z);
    return d;
  }
  n(x, y, z, e = 0.004) {
    return norm([
      this.f(x + e, y, z) - this.f(x - e, y, z),
      this.f(x, y + e, z) - this.f(x, y - e, z),
      this.f(x, y, z + e) - this.f(x, y, z - e),
    ]);
  }
  col(x, y, z, n) {
    for (const [f, , c] of this.cuts)
      if (c >= 0 && f(x, y, z) < 0.012) return c;
    let b = 9,
      c = 0;
    for (const [f, , i] of this.p) {
      const d = f(x, y, z) - (i ? 0.012 : 0);
      if (d < b) {
        b = d;
        c = i;
      }
    }
    return c ? c : this.paint ? this.paint(x, y, z, n) : 0;
  }
  surf(o, d) {
    d = norm(d);
    let t = 3;
    let p = V.add(o, V.mul(d, t));
    for (let i = 0; i < 120; i++) {
      const q = this.f(...p);
      if (q < 0.001) break;
      t -= q * 0.7;
      p = V.add(o, V.mul(d, t));
    }
    return p;
  }
  mesh(lo, hi, h) {
    const N = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1),
      [a, b, c] = N,
      F = new Float32Array(a * b * c),
      I = (i, j, k) => i + a * (j + b * k);
    for (let k = 0; k < c; k++)
      for (let j = 0; j < b; j++)
        for (let i = 0; i < a; i++)
          F[I(i, j, k)] = this.f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
    const id = new Int32Array(a * b * c).fill(-1),
      P = [],
      T = [];
    const E = [
      [0, 1],
      [2, 3],
      [4, 5],
      [6, 7],
      [0, 2],
      [1, 3],
      [4, 6],
      [5, 7],
      [0, 4],
      [1, 5],
      [2, 6],
      [3, 7],
    ];
    for (let k = 0; k < c - 1; k++)
      for (let j = 0; j < b - 1; j++)
        for (let i = 0; i < a - 1; i++) {
          const v = [];
          let m = 0;
          for (let q = 0; q < 8; q++) {
            v[q] = F[I(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))];
            if (v[q] < 0) m++;
          }
          if (!m || m === 8) continue;
          let s = [0, 0, 0],
            n = 0;
          for (const [p, q] of E)
            if (v[p] < 0 !== v[q] < 0) {
              const t = v[p] / (v[p] - v[q]);
              for (let w = 0; w < 3; w++)
                s[w] += ((p >> w) & 1) + (((q >> w) & 1) - ((p >> w) & 1)) * t;
              n++;
            }
          let x = [
            lo[0] + (i + s[0] / n) * h,
            lo[1] + (j + s[1] / n) * h,
            lo[2] + (k + s[2] / n) * h,
          ];
          for (let r = 0; r < 2; r++) {
            const d = this.f(...x),
              g = this.n(...x);
            x = V.sub(x, V.mul(g, cl(d, -h * 0.5, h * 0.5)));
          }
          id[I(i, j, k)] = P.length;
          P.push(x);
        }
    for (let k = 1; k < c - 1; k++)
      for (let j = 1; j < b - 1; j++)
        for (let i = 1; i < a - 1; i++) {
          const s = F[I(i, j, k)] < 0;
          const q = (A, B, C, D, f) => {
            if (f) T.push(A, B, C, A, C, D);
            else T.push(A, C, B, A, D, C);
          };
          if (s !== F[I(i + 1, j, k)] < 0)
            q(
              id[I(i, j - 1, k - 1)],
              id[I(i, j, k - 1)],
              id[I(i, j, k)],
              id[I(i, j - 1, k)],
              s
            );
          if (s !== F[I(i, j + 1, k)] < 0)
            q(
              id[I(i - 1, j, k - 1)],
              id[I(i - 1, j, k)],
              id[I(i, j, k)],
              id[I(i, j, k - 1)],
              s
            );
          if (s !== F[I(i, j, k + 1)] < 0)
            q(
              id[I(i - 1, j - 1, k)],
              id[I(i, j - 1, k)],
              id[I(i, j, k)],
              id[I(i - 1, j, k)],
              s
            );
        }
    return { P, T };
  }
}

/** z축으로 기울인 타원체 */
export const tiltedEll = (c, r, angle) => {
  const f = ell([0, 0, 0], r),
    C = Math.cos(-angle),
    S = Math.sin(-angle);
  return (x, y, z) => {
    const X = x - c[0],
      Y = y - c[1];
    return f(X * C - Y * S, X * S + Y * C, z - c[2]);
  };
};
