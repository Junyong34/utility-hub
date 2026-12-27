import type { TransportUnit } from '../../domain/types.ts';

export type ShapeTone = 'main' | 'light' | 'dark';

/** 포장 외경을 1로 본 [가로, 깊이, 높이] 비율이다. 깊이 0이 앞면이다. */
export interface ShapePart {
  min: [number, number, number];
  max: [number, number, number];
  tone: ShapeTone;
}

/** 품목 기준 크기(mm). 놓인 방향과 상관없다. */
export interface ShapeSize {
  widthMm: number;
  depthMm: number;
  heightMm: number;
}

/** 두께가 크기에 따라 늘어나면 어색한 모양은 mm를 받는 함수로 정의한다. */
export type ShapeDefinition = ShapePart[] | ((size: ShapeSize) => ShapePart[]);

type Ratio = [number, number, number];

function part(min: Ratio, max: Ratio, tone: ShapeTone = 'main'): ShapePart {
  return { min, max, tone };
}

/** 좌우 한 쌍. 방향을 바꿔도 뒤집혀 보이지 않게 모든 모양은 좌우 대칭이다. */
function pair(min: Ratio, max: Ratio, tone: ShapeTone = 'main'): ShapePart[] {
  return [
    part(min, max, tone),
    part([1 - max[0], min[1], min[2]], [1 - min[0], max[1], max[2]], tone),
  ];
}

function legs(height: number, width: number, depth: number): ShapePart[] {
  return [
    ...pair([0, 0, 0], [width, depth, height], 'dark'),
    ...pair([0, 1 - depth, 0], [width, 1, height], 'dark'),
  ];
}

/** mm 두께를 비율로 바꾼다. 작은 짐에서는 축 길이의 1/3까지만 쓴다. */
function thickness(mm: number, axisMm: number): number {
  return Math.min(mm / axisMm, 1 / 3);
}

const SOFA_ARM_MM = 180;
const SOFA_BACK_MM = 200;
const SOFA_SEAT_MM = 650;
const CUSHION_GAP_MM = 12;

function sofa({ widthMm, depthMm, heightMm }: ShapeSize): ShapePart[] {
  const arm = thickness(SOFA_ARM_MM, widthMm);
  const back = 1 - thickness(SOFA_BACK_MM, depthMm);
  const backCushion = back - thickness(150, depthMm) * back;
  const seatMm = widthMm * (1 - arm * 2);
  const count = Math.min(Math.max(Math.round(seatMm / SOFA_SEAT_MM), 1), 4);
  const seat = (1 - arm * 2) / count;
  const gap = Math.min(CUSHION_GAP_MM / widthMm, seat * 0.1) / 2;
  const armTop = Math.min(620 / heightMm, 0.75);
  const seatTop = armTop * 0.7;
  const seatBottom = seatTop - Math.min(140 / heightMm, seatTop / 2);

  return [
    ...pair([0, 0, 0], [arm, back, armTop]),
    part([0, back, 0], [1, 1, 1]),
    part([arm, 0.02, 0], [1 - arm, back, seatBottom], 'dark'),
    ...Array.from({ length: count }, (_, index) => {
      const left = arm + seat * index + gap;
      const right = arm + seat * (index + 1) - gap;
      return [
        part([left, 0, seatBottom], [right, back, seatTop], 'light'),
        part([left, backCushion, seatTop], [right, back, 0.94], 'light'),
      ];
    }).flat(),
  ];
}

interface ModernSofa {
  armMm: number;
  armTopMm: number;
  legMm: number;
  /** 한 자리의 폭. 이 폭으로 나눠 방석 수를 정한다. */
  seatMm?: number;
  /** 등받이 위에 따로 솟은 머리받침이 있다. */
  headrest?: boolean;
}

/** 다리가 보이고 팔걸이가 넓은 요즘 소파. 머리받침이 있으면 등받이와 나눈다. */
function modernSofa({
  armMm,
  armTopMm,
  legMm,
  seatMm = 800,
  headrest,
}: ModernSofa) {
  return ({ widthMm, depthMm, heightMm }: ShapeSize): ShapePart[] => {
    const arm = thickness(armMm, widthMm);
    const back = 1 - thickness(170, depthMm);
    const cushionFront = back - thickness(170, depthMm) * back;
    const leg = Math.min(legMm / heightMm, 0.16);
    const seatTop = Math.min(430 / heightMm, 0.6);
    const seatBottom = seatTop - Math.min(170 / heightMm, (seatTop - leg) / 2);
    const armTop = Math.max(
      Math.min(armTopMm / heightMm, 0.88),
      seatTop + 0.04
    );
    const backTop = headrest ? 0.74 : 0.95;
    const span = 1 - arm * 2;
    const count = divide(span * widthMm, seatMm, 4);
    const seat = span / count;
    const gap = Math.min(CUSHION_GAP_MM / widthMm, seat * 0.1) / 2;
    const foot = thickness(45, widthMm);
    const footDepth = thickness(45, depthMm);
    return [
      ...pair(
        [arm * 0.3, 0.08, 0],
        [arm * 0.3 + foot, 0.08 + footDepth, leg],
        'dark'
      ),
      ...pair(
        [arm * 0.3, 0.92 - footDepth, 0],
        [arm * 0.3 + foot, 0.92, leg],
        'dark'
      ),
      ...pair([0, 0.03, leg], [arm, back, armTop]),
      part([0, back, leg], [1, 1, backTop]),
      part([arm, 0.05, leg], [1 - arm, back, seatBottom]),
      ...(headrest
        ? [part([arm, back + 0.02, backTop], [1 - arm, 0.97, 0.78], 'dark')]
        : []),
      ...Array.from({ length: count }, (_, index) => {
        const left = arm + seat * index + gap;
        const right = arm + seat * (index + 1) - gap;
        return [
          part([left, 0, seatBottom], [right, back, seatTop], 'light'),
          part(
            [left, cushionFront, seatTop],
            [right, back, headrest ? 0.72 : 1],
            'light'
          ),
          ...(headrest
            ? [
                part(
                  [left, cushionFront + 0.03, 0.77],
                  [right, 0.99, 1],
                  'light'
                ),
              ]
            : []),
        ];
      }).flat(),
    ];
  };
}

/** 뒷다리가 등받이 기둥으로 이어진다. */
function chair(legMm: number) {
  return ({ widthMm, depthMm, heightMm }: ShapeSize): ShapePart[] => {
    const legWidth = thickness(legMm, widthMm);
    const legDepth = thickness(legMm, depthMm);
    const seatTop = Math.min(460 / heightMm, 0.56);
    const seatBottom = seatTop - Math.min(45 / heightMm, seatTop / 3);
    return [
      ...pair([0, 0, 0], [legWidth, legDepth, seatBottom], 'dark'),
      ...pair([0, 1 - legDepth, 0], [legWidth, 1, 1], 'dark'),
      part([0, 0, seatBottom], [1, 1 - legDepth, seatTop]),
      part(
        [legWidth, 1 - legDepth * 0.8, seatTop + (1 - seatTop) * 0.35],
        [1 - legWidth, 1 - legDepth * 0.2, 0.98]
      ),
    ];
  };
}

function officeChair({ widthMm, depthMm, heightMm }: ShapeSize): ShapePart[] {
  const barWidth = thickness(70, widthMm) / 2;
  const barDepth = thickness(70, depthMm) / 2;
  const base = thickness(60, heightMm) / 2;
  const seatTop = Math.min(500 / heightMm, 0.5);
  const seatBottom = seatTop - Math.min(90 / heightMm, seatTop / 4);
  const back = 1 - thickness(80, depthMm);
  const armWidth = Math.min(55 / widthMm, 0.16) / 2;
  const armTop = seatTop + (1 - seatTop) * 0.36;
  const armBottom = armTop - Math.min(35 / heightMm, (1 - seatTop) * 0.1);
  return [
    part([0.04, 0.5 - barDepth, 0], [0.96, 0.5 + barDepth, base], 'dark'),
    part([0.5 - barWidth, 0.04, 0], [0.5 + barWidth, 0.96, base], 'dark'),
    part(
      [0.5 - barWidth, 0.5 - barDepth, base],
      [0.5 + barWidth, 0.5 + barDepth, seatBottom],
      'dark'
    ),
    part([0.1, 0, seatBottom], [0.9, back, seatTop]),
    part([0.42, back, seatBottom], [0.58, 1, seatTop + 0.1], 'dark'),
    part([0.12, back, seatTop + 0.1], [0.88, 1, 1]),
    ...pair([0, 0.2, armBottom], [armWidth * 2, 0.75, armTop], 'dark'),
    ...pair([0, 0.42, seatBottom], [armWidth, 0.55, armBottom], 'dark'),
    ...pair([armWidth, 0.42, seatBottom], [0.1, 0.55, seatTop], 'dark'),
  ];
}

function massageChair({ widthMm, heightMm }: ShapeSize): ShapePart[] {
  const side = thickness(150, widthMm);
  const sideTop = Math.min(680 / heightMm, 0.62);
  const seatTop = sideTop * 0.66;
  return [
    ...pair([0, 0.2, 0], [side, 0.92, sideTop]),
    part([side, 0.24, 0], [1 - side, 0.66, seatTop], 'light'),
    part([side * 0.5, 0.74, sideTop], [1 - side * 0.5, 1, 1]),
    part([side, 0.74, 0], [1 - side, 1, sideTop]),
    part([side, 0.64, seatTop], [1 - side, 0.74, 0.8], 'light'),
    part([side * 1.3, 0.66, 0.82], [1 - side * 1.3, 0.74, 0.96], 'light'),
    ...pair([side * 0.6, 0, 0.05], [side, 0.2, seatTop * 0.95]),
    part([0.47, 0, 0.05], [0.53, 0.2, seatTop * 0.95]),
    part([side, 0.05, 0.05], [0.47, 0.2, seatTop * 0.85], 'light'),
    part([0.53, 0.05, 0.05], [1 - side, 0.2, seatTop * 0.85], 'light'),
  ];
}

const HEADBOARD_MM = 60;

function bed({ widthMm, depthMm, heightMm }: ShapeSize): ShapePart[] {
  const head = 1 - thickness(HEADBOARD_MM, depthMm);
  const railWidth = thickness(40, widthMm);
  const railDepth = thickness(40, depthMm);
  const railTop = Math.min(380 / heightMm, 0.7);
  const railBottom = railTop * 0.35;
  const footWidth = thickness(80, widthMm);
  const footDepth = thickness(80, depthMm);
  return [
    part([0, head, 0], [1, 1, 1]),
    ...pair([0, 0, railBottom], [railWidth, head, railTop]),
    part([railWidth, 0, railBottom], [1 - railWidth, railDepth, railTop]),
    part(
      [railWidth, railDepth, railTop * 0.6],
      [1 - railWidth, head, railTop * 0.8],
      'light'
    ),
    ...pair([0, 0, 0], [footWidth, footDepth, railBottom], 'dark'),
  ];
}

function mattress({ widthMm, depthMm }: ShapeSize): ShapePart[] {
  const x = Math.min(12 / widthMm, 0.05);
  const y = Math.min(12 / depthMm, 0.05);
  return [
    part([x, y, 0], [1 - x, 1 - y, 0.44], 'light'),
    part([0, 0, 0.44], [1, 1, 0.56]),
    part([x, y, 0.56], [1 - x, 1 - y, 1], 'light'),
  ];
}

const SLAT_PITCH_MM = 100;
const SLAT_MM = 18;

/** 구간 안에 난간 살을 고르게 세운 [시작, 끝] 비율. */
function slats(from: number, to: number, axisMm: number): [number, number][] {
  const spanMm = (to - from) * axisMm;
  const count = Math.min(Math.max(Math.round(spanMm / SLAT_PITCH_MM), 1), 24);
  const pitch = (to - from) / count;
  const half = Math.min(SLAT_MM / axisMm, pitch / 3) / 2;
  return Array.from({ length: count - 1 }, (_, index) => {
    const center = from + pitch * (index + 1);
    return [center - half, center + half];
  });
}

function crib({ widthMm, depthMm, heightMm }: ShapeSize): ShapePart[] {
  const x = thickness(50, widthMm);
  const y = thickness(50, depthMm);
  const rail = Math.min(50 / heightMm, 0.1);
  const floor = Math.min(250 / heightMm, 0.3);
  const railTop = 0.96;
  const slatTop = railTop - rail;
  const cushionTop = floor + rail + Math.min(100 / heightMm, 0.12);
  const frontAndBack = [
    [0, y],
    [1 - y, 1],
  ];
  return [
    ...pair([0, 0, 0], [x, y, 1], 'dark'),
    ...pair([0, 1 - y, 0], [x, 1, 1], 'dark'),
    ...[floor, slatTop].flatMap(z => [
      ...frontAndBack.map(([near, far]) =>
        part([x, near, z], [1 - x, far, z + rail])
      ),
      ...pair([0, y, z], [x, 1 - y, z + rail]),
    ]),
    ...slats(x, 1 - x, widthMm).flatMap(([left, right]) =>
      frontAndBack.map(([near]) =>
        part(
          [left, near + y * 0.3, floor + rail],
          [right, near + y * 0.7, slatTop],
          'light'
        )
      )
    ),
    ...slats(y, 1 - y, depthMm).flatMap(([near, far]) =>
      pair([x * 0.3, near, floor + rail], [x * 0.7, far, slatTop], 'light')
    ),
    part([x, y, floor], [1 - x, 1 - y, cushionTop]),
  ];
}

const MAT_PANEL_MM = 600;

/**
 * 긴 쪽을 접는 칸으로 나눈다. 얇은 매트가 바닥에 묻혀 보이지 않게
 * 어두운 바탕을 테두리와 접는 선으로 드러낸다.
 */
function playMat({ widthMm, depthMm }: ShapeSize): ShapePart[] {
  const alongWidth = widthMm >= depthMm;
  const [lengthMm, crossMm] = alongWidth
    ? [widthMm, depthMm]
    : [depthMm, widthMm];
  const count = Math.min(Math.max(Math.round(lengthMm / MAT_PANEL_MM), 1), 6);
  const line = Math.min(40 / lengthMm, 0.05);
  const border = Math.min(40 / crossMm, 0.05);
  const panel = (1 - line * (count + 1)) / count;
  return [
    part([0, 0, 0], [1, 1, 0.9], 'dark'),
    ...Array.from({ length: count }, (_, index) => {
      const from = line + (panel + line) * index;
      const to = from + panel;
      return alongWidth
        ? part([from, border, 0.9], [to, 1 - border, 1], 'light')
        : part([border, from, 0.9], [1 - border, to, 1], 'light');
    }),
  ];
}

const TABLE_TOP_MM = 40;
const TABLE_LEG_MM = 60;
/** 이보다 낮으면 다리를 떼어 낸 상판으로 본다. */
const FLAT_TABLE_MM = 120;

function table({ widthMm, depthMm, heightMm }: ShapeSize): ShapePart[] {
  if (heightMm <= FLAT_TABLE_MM) return [part([0, 0, 0], [1, 1, 1])];
  const topBottom = 1 - thickness(TABLE_TOP_MM, heightMm);
  return [
    ...legs(
      topBottom,
      thickness(TABLE_LEG_MM, widthMm),
      thickness(TABLE_LEG_MM, depthMm)
    ),
    part([0, 0, topBottom], [1, 1, 1]),
  ];
}

/** 짐 크기에 맞춘 칸 수. */
function divide(lengthMm: number, pitchMm: number, max: number): number {
  return Math.min(Math.max(Math.round(lengthMm / pitchMm), 1), max);
}

/** 앞면에서 손잡이, 문짝, 몸체가 시작되는 깊이 비율. */
function frontDepths(depthMm: number) {
  const panel = Math.min(18 / depthMm, 0.05);
  return { panel, body: panel + Math.min(20 / depthMm, 0.08) };
}

interface FrontGrid {
  /** 앞판을 채울 구간 비율. */
  x: [number, number];
  z: [number, number];
  /** 앞판이 붙는 몸체의 앞면이 짐 앞면에서 물러난 깊이. */
  recess?: number;
  columns: number;
  rows: number;
  /** 서랍은 가로 손잡이, 문은 여닫는 쪽 세로 손잡이다. */
  kind: 'drawer' | 'door';
  /** 손잡이의 높이. 0이 앞판 아래, 1이 앞판 위다. */
  handleAt?: number;
}

/** 문이나 서랍 앞판을 격자로 붙인다. 여닫이는 두 짝씩 마주 보고 전체는 좌우 대칭이다. */
function frontGrid(
  { widthMm, depthMm, heightMm }: ShapeSize,
  { x, z, recess = 0, columns, rows, kind, handleAt }: FrontGrid
): ShapePart[] {
  const { panel, body } = frontDepths(depthMm);
  const backing = panel + (body - panel) * 0.6;
  const cellWidth = (x[1] - x[0]) / columns;
  const cellHeight = (z[1] - z[0]) / rows;
  const gapX = Math.min(5 / widthMm, cellWidth * 0.06);
  const gapZ = Math.min(5 / heightMm, cellHeight * 0.06);
  const width = cellWidth - gapX * 2;
  const height = cellHeight - gapZ * 2;
  /** 앞판 사이로 어두운 판이 보여 문틈이 된다. */
  const parts = [
    part([x[0], recess + backing, z[0]], [x[1], recess + body, z[1]], 'dark'),
  ];

  for (let column = 0; column < columns; column += 1) {
    const left = x[0] + cellWidth * column + gapX;
    const mirrored = columns - 1 - column;
    const order = Math.min(column, mirrored);
    const opensRight = (order % 2 === 0) === column < mirrored;
    for (let row = 0; row < rows; row += 1) {
      const bottom = z[0] + cellHeight * row + gapZ;
      parts.push(
        part(
          [left, recess + panel, bottom],
          [left + width, recess + backing, bottom + height],
          'light'
        )
      );
      const handleWidth =
        kind === 'drawer' ? width * 0.35 : Math.min(18 / widthMm, width * 0.15);
      const handleHeight =
        kind === 'drawer'
          ? Math.min(20 / heightMm, height * 0.2)
          : Math.min(300 / heightMm, height * 0.35);
      const margin = Math.min(30 / widthMm, width * 0.12);
      let handleLeft = left + (width - handleWidth) / 2;
      if (kind === 'door' && column !== mirrored) {
        handleLeft = opensRight
          ? left + width - margin - handleWidth
          : left + margin;
      }
      const handleBottom =
        bottom +
        (height - handleHeight) * (handleAt ?? (kind === 'drawer' ? 0.7 : 0.5));
      parts.push(
        part(
          [handleLeft, recess, handleBottom],
          [
            handleLeft + handleWidth,
            recess + panel,
            handleBottom + handleHeight,
          ],
          'dark'
        )
      );
    }
  }
  return parts;
}

/** 465mm로 나누면 등록된 장롱 규격의 실제 문 수와 맞는다. */
const DOOR_PITCH_MM = 465;
const DRAWER_PITCH_MM = 240;
/** 이보다 넓은 서랍장은 두 줄로 나눈다. */
const WIDE_DRAWERS_MM = 1000;

function wardrobe(size: ShapeSize): ShapePart[] {
  const { body } = frontDepths(size.depthMm);
  const base = Math.min(60 / size.heightMm, 0.1);
  return [
    part([0, body, 0], [1, 1, 1]),
    ...frontGrid(size, {
      x: [0, 1],
      z: [base, 0.99],
      columns: divide(size.widthMm, DOOR_PITCH_MM, 10),
      rows: 1,
      kind: 'door',
    }),
  ];
}

function drawers(size: ShapeSize): ShapePart[] {
  const { body } = frontDepths(size.depthMm);
  const top = 1 - Math.min(25 / size.heightMm, 0.1);
  return [
    part([0, body, 0], [1, 1, top]),
    part([0, 0, top], [1, 1, 1]),
    ...frontGrid(size, {
      x: [0.01, 0.99],
      z: [Math.min(40 / size.heightMm, 0.08), top],
      columns: size.widthMm >= WIDE_DRAWERS_MM ? 2 : 1,
      rows: divide(size.heightMm, DRAWER_PITCH_MM, 8),
      kind: 'drawer',
    }),
  ];
}

function nightstand(size: ShapeSize): ShapePart[] {
  const { body } = frontDepths(size.depthMm);
  const legWidth = thickness(35, size.widthMm);
  const legDepth = thickness(35, size.depthMm);
  const base = Math.min(130 / size.heightMm, 0.25);
  const top = 1 - Math.min(25 / size.heightMm, 0.1);
  return [
    ...legs(base, legWidth, legDepth),
    part([0.02, body, base], [0.98, 0.98, top]),
    part([0, 0, top], [1, 1, 1]),
    ...frontGrid(size, {
      x: [0.03, 0.97],
      z: [base, top],
      columns: 1,
      rows: divide(size.heightMm * (top - base), 200, 4),
      kind: 'drawer',
    }),
  ];
}

const VANITY_TOP_MM = 750;

/** 높이가 1m를 넘으면 상판 위에 거울이 달린 것으로 본다. */
function dressingTable(size: ShapeSize): ShapePart[] {
  const { widthMm, depthMm, heightMm } = size;
  const { body } = frontDepths(depthMm);
  const hasMirror = heightMm > 1000;
  const top = hasMirror ? Math.min(VANITY_TOP_MM / heightMm, 0.65) : 1;
  const board = top - Math.min(30 / heightMm, top * 0.1);
  const side = Math.min(320 / widthMm, 0.32);
  const rows = divide(heightMm * board, DRAWER_PITCH_MM, 4);
  const mirrorDepth = Math.min(30 / depthMm, 0.1);
  const frame = Math.min(25 / widthMm, 0.05);
  const frameZ = Math.min(25 / heightMm, 0.03);
  const columns: [number, number][] = [
    [0, side],
    [1 - side, 1],
  ];
  return [
    part([0, 0, board], [1, 1, top]),
    ...pair([0, body, 0], [side, 1, board]),
    ...columns.flatMap(x =>
      frontGrid(size, {
        x,
        z: [0, board],
        columns: 1,
        rows,
        kind: 'drawer',
      })
    ),
    part([side, 0.1, board - (board / rows) * 0.5], [1 - side, 0.9, board]),
    ...(hasMirror
      ? [
          part([0.15, 1 - mirrorDepth, top], [0.85, 1, 1], 'dark'),
          part(
            [0.15 + frame, 1 - mirrorDepth * 1.4, top + frameZ],
            [0.85 - frame, 1 - mirrorDepth, 1 - frameZ],
            'light'
          ),
        ]
      : []),
  ];
}

function tvStand(size: ShapeSize): ShapePart[] {
  const { body } = frontDepths(size.depthMm);
  const base = Math.min(80 / size.heightMm, 0.25);
  const top = 1 - Math.min(25 / size.heightMm, 0.1);
  return [
    ...legs(base, thickness(50, size.widthMm), thickness(50, size.depthMm)),
    part([0, body, base], [1, 1, top]),
    part([0, 0, top], [1, 1, 1]),
    ...frontGrid(size, {
      x: [0, 1],
      z: [base, top],
      columns: divide(size.widthMm, 600, 6),
      rows: 1,
      kind: 'drawer',
    }),
  ];
}

/** 높이가 1.4m를 넘으면 위쪽 장이 함께 있는 것으로 본다. */
function kitchenCabinet(size: ShapeSize): ShapePart[] {
  const { depthMm, heightMm } = size;
  const { body } = frontDepths(depthMm);
  const hasUpper = heightMm > 1400;
  const counter = hasUpper ? Math.min(850 / heightMm, 0.45) : 1;
  const lowerTop = counter - Math.min(40 / heightMm, counter * 0.1);
  const upperBottom = Math.min(1400 / heightMm, 0.68);
  const recess = 0.4;
  const columns = divide(size.widthMm, 600, 8);
  return [
    part([0, body, 0], [1, 1, lowerTop]),
    part([0, 0, lowerTop], [1, 1, counter], 'light'),
    ...frontGrid(size, {
      x: [0, 1],
      z: [Math.min(80 / heightMm, counter * 0.12), lowerTop],
      columns,
      rows: 1,
      kind: 'door',
      handleAt: 0.9,
    }),
    ...(hasUpper
      ? [
          part([0, 0.96, counter], [1, 1, upperBottom]),
          part([0, recess + body, upperBottom], [1, 1, 1]),
          ...frontGrid(size, {
            x: [0, 1],
            z: [upperBottom, 1],
            recess,
            columns,
            rows: 1,
            kind: 'door',
            handleAt: 0.1,
          }),
        ]
      : []),
  ];
}

const BOARD_MM = 20;

/** 옆판과 선반판. 책장은 뒤판이 있고 선반은 뒤가 트여 있다. */
function shelving(hasBack: boolean) {
  return ({ widthMm, depthMm, heightMm }: ShapeSize): ShapePart[] => {
    const levels = divide(heightMm, 350, 10);
    const side = Math.min(BOARD_MM / widthMm, 0.1);
    const board = Math.min(BOARD_MM / heightMm, 0.3 / levels);
    const back = hasBack ? 1 - Math.min(12 / depthMm, 0.1) : 1;
    return [
      ...pair([0, 0, 0], [side, 1, 1], hasBack ? 'main' : 'dark'),
      ...Array.from({ length: levels + 1 }, (_, index) => {
        const bottom = ((1 - board) * index) / levels;
        return part([side, 0, bottom], [1 - side, back, bottom + board]);
      }),
      ...(hasBack ? [part([side, back, 0], [1 - side, 1, 1], 'dark')] : []),
    ];
  };
}

function toyOrganizer({ widthMm, depthMm, heightMm }: ShapeSize): ShapePart[] {
  const columns = divide(widthMm, 350, 6);
  const rows = divide(heightMm, 300, 6);
  const wallX = Math.min(BOARD_MM / widthMm, 0.2 / columns);
  const wallZ = Math.min(BOARD_MM / heightMm, 0.2 / rows);
  const cellX = (1 - wallX) / columns;
  const cellZ = (1 - wallZ) / rows;
  const back = 1 - Math.min(12 / depthMm, 0.1);
  const grip = Math.min(12 / depthMm, 0.04);
  const range = (length: number) => Array.from({ length }, (_, index) => index);
  return [
    ...range(columns + 1).map(index =>
      part([cellX * index, grip, 0], [cellX * index + wallX, 1, 1])
    ),
    ...range(rows + 1).map(index =>
      part(
        [wallX, grip, cellZ * index],
        [1 - wallX, back, cellZ * index + wallZ]
      )
    ),
    part([wallX, back, 0], [1 - wallX, 1, 1]),
    ...range(columns).flatMap(column =>
      range(rows).flatMap(row => {
        const left = cellX * column + wallX * 1.3;
        const right = cellX * (column + 1) - wallX * 0.3;
        const bottom = cellZ * row + wallZ;
        const top = bottom + (cellZ - wallZ) * 0.72;
        const middle = (left + right) / 2;
        const half = (right - left) * 0.18;
        return [
          part([left, grip, bottom], [right, back, top], 'light'),
          part(
            [middle - half, 0, bottom + (top - bottom) * 0.62],
            [middle + half, grip, bottom + (top - bottom) * 0.8],
            'dark'
          ),
        ];
      })
    ),
  ];
}

function safe({ widthMm, depthMm, heightMm }: ShapeSize): ShapePart[] {
  const { panel, body } = frontDepths(depthMm);
  const borderX = thickness(35, widthMm) * 0.8;
  const borderZ = thickness(35, heightMm) * 0.8;
  const dialX = Math.min(55 / widthMm, 0.16);
  const dialZ = Math.min(55 / heightMm, 0.14);
  return [
    part([0, body, 0], [1, 1, 1], 'dark'),
    part([borderX, panel, borderZ], [1 - borderX, body, 1 - borderZ]),
    part(
      [0.5 - dialX, panel / 2, 0.62 - dialZ],
      [0.5 + dialX, panel, 0.62 + dialZ],
      'dark'
    ),
    part(
      [0.5 - dialX / 2, 0, 0.62 - dialZ / 2],
      [0.5 + dialX / 2, panel / 2, 0.62 + dialZ / 2],
      'light'
    ),
    part([0.3, 0, 0.3], [0.7, panel, 0.3 + dialZ / 2], 'dark'),
  ];
}

type Range = [number, number];

/** 문 하나하나의 자리와 손잡이 높이를 정해 냉장고 앞면을 만든다. */
function fridge(doors: Omit<FrontGrid, 'x' | 'rows'>[]) {
  return (size: ShapeSize): ShapePart[] => {
    const { body } = frontDepths(size.depthMm);
    return [
      part([0, body, 0], [1, 1, 1]),
      ...doors.flatMap(door =>
        frontGrid(size, { ...door, x: [0, 1], rows: 1 })
      ),
    ];
  };
}

/** 정면에서 본 원을 겹친 사각형 다섯 개로 흉내 낸다. radius는 mm다. */
function roundPlate(
  { widthMm, heightMm }: ShapeSize,
  centerZ: number,
  radiusMm: number,
  y: Range,
  tone: ShapeTone
): ShapePart[] {
  return [15, 30, 45, 60, 75].map(degree => {
    const angle = (degree * Math.PI) / 180;
    const halfX = (radiusMm * Math.cos(angle)) / widthMm;
    const halfZ = (radiusMm * Math.sin(angle)) / heightMm;
    return part(
      [0.5 - halfX, y[0], centerZ - halfZ],
      [0.5 + halfX, y[1], centerZ + halfZ],
      tone
    );
  });
}

/** 세탁기 문. 어두운 테두리 위에 유리를 겹친다. */
function drumDoor(size: ShapeSize, z: Range): ShapePart[] {
  const { panel, body } = frontDepths(size.depthMm);
  const center = (z[0] + z[1]) / 2;
  const radius =
    Math.min(size.widthMm * 0.78, (z[1] - z[0]) * size.heightMm * 0.88) / 2;
  return [
    ...roundPlate(size, center, radius, [panel, body], 'dark'),
    ...roundPlate(size, center, radius * 0.7, [panel * 0.3, panel], 'light'),
  ];
}

/** 앞면에 붙이는 얇은 판. */
function plate(
  { depthMm }: ShapeSize,
  x: Range,
  z: Range,
  tone: ShapeTone = 'dark'
): ShapePart {
  const { panel, body } = frontDepths(depthMm);
  return part([x[0], panel, z[0]], [x[1], body, z[1]], tone);
}

/** 앞면 판 위로 튀어나온 손잡이나 단추. */
function knob(
  { depthMm }: ShapeSize,
  x: Range,
  z: Range,
  tone: ShapeTone = 'dark'
): ShapePart {
  const { panel } = frontDepths(depthMm);
  return part([x[0], 0, z[0]], [x[1], panel, z[1]], tone);
}

function applianceBody({ depthMm }: ShapeSize, z: Range = [0, 1]): ShapePart {
  return part([0, frontDepths(depthMm).body, z[0]], [1, 1, z[1]]);
}

/** 조작부 양쪽의 같은 크기 칸은 세제함과 표시창이다. */
function washer(size: ShapeSize): ShapePart[] {
  return [
    applianceBody(size),
    ...drumDoor(size, [0.04, 0.82]),
    ...pair(
      [0.05, frontDepths(size.depthMm).panel, 0.86],
      [0.38, frontDepths(size.depthMm).body, 0.96],
      'dark'
    ),
    knob(size, [0.45, 0.55], [0.87, 0.95]),
  ];
}

function dryer(size: ShapeSize): ShapePart[] {
  return [
    applianceBody(size),
    ...drumDoor(size, [0.04, 0.84]),
    plate(size, [0, 1], [0.88, 0.98]),
  ];
}

function washerDryerTower(size: ShapeSize): ShapePart[] {
  return [
    applianceBody(size),
    ...drumDoor(size, [0.02, 0.45]),
    plate(size, [0, 1], [0.47, 0.54]),
    ...drumDoor(size, [0.56, 0.99]),
  ];
}

function dishwasher(size: ShapeSize): ShapePart[] {
  return [
    applianceBody(size),
    plate(size, [0.02, 0.98], [0, 0.1]),
    plate(size, [0.02, 0.98], [0.12, 0.86], 'light'),
    plate(size, [0.02, 0.98], [0.88, 0.98]),
    knob(size, [0.12, 0.88], [0.78, 0.82]),
  ];
}

function clothingCare(size: ShapeSize): ShapePart[] {
  const frameX = Math.min(30 / size.widthMm, 0.1);
  const frameZ = Math.min(30 / size.heightMm, 0.05);
  return [
    applianceBody(size),
    plate(size, [frameX, 1 - frameX], [0.2, 1 - frameZ]),
    plate(size, [frameX, 1 - frameX], [frameZ, 0.18], 'light'),
    knob(size, [0.35, 0.65], [0.22, 0.22 + frameZ], 'light'),
  ];
}

/** 옆에 있어야 할 조작부는 좌우 대칭을 지키려고 창 아래에 둔다. */
function microwave(size: ShapeSize): ShapePart[] {
  return [
    applianceBody(size),
    plate(size, [0.02, 0.98], [0.28, 0.96], 'light'),
    knob(size, [0.12, 0.88], [0.38, 0.86]),
    plate(size, [0.02, 0.98], [0.04, 0.24]),
    knob(size, [0.44, 0.56], [0.06, 0.22], 'light'),
  ];
}

function oven(size: ShapeSize): ShapePart[] {
  return [
    applianceBody(size),
    plate(size, [0.02, 0.98], [0.8, 0.96]),
    ...pair(
      [0.12, 0, 0.83],
      [0.2, frontDepths(size.depthMm).panel, 0.93],
      'light'
    ),
    plate(size, [0.02, 0.98], [0.04, 0.76], 'light'),
    knob(size, [0.1, 0.9], [0.66, 0.71]),
    knob(size, [0.14, 0.86], [0.14, 0.58]),
  ];
}

const TV_FRAME_MM = 15;

/** 규격이 ‘스탠드 제외’라 받침대가 없다. */
function tv({ widthMm, heightMm }: ShapeSize): ShapePart[] {
  const x = Math.min(TV_FRAME_MM / widthMm, 0.1);
  const z = Math.min(TV_FRAME_MM / heightMm, 0.1);
  return [
    part([0, 0.25, 0], [1, 1, 1]),
    part([x, 0, z], [1 - x, 0.25, 1 - z], 'dark'),
  ];
}

function monitor({ widthMm, heightMm, depthMm }: ShapeSize): ShapePart[] {
  const x = Math.min(TV_FRAME_MM / widthMm, 0.1);
  const z = Math.min(TV_FRAME_MM / heightMm, 0.05);
  const back = 0.35 + thickness(40, depthMm);
  const base = Math.min(20 / heightMm, 0.06);
  return [
    part([0.25, 0.1, 0], [0.75, 0.95, base]),
    part([0.44, back, base], [0.56, back + (0.95 - back) * 0.4, 0.6]),
    part([0, 0.35, 0.26], [1, back, 1]),
    part([x, 0.31, 0.26 + z], [1 - x, 0.35, 1 - z], 'dark'),
  ];
}

function airPurifier(size: ShapeSize): ShapePart[] {
  return [
    applianceBody(size, [0, 0.94]),
    part([0.1, 0.14, 0.94], [0.9, 0.9, 1], 'dark'),
    ...[0.1, 0.2, 0.3, 0.4].map(z => plate(size, [0.1, 0.9], [z, z + 0.05])),
    plate(size, [0.38, 0.62], [0.74, 0.82], 'light'),
  ];
}

function standingAircon(size: ShapeSize): ShapePart[] {
  const base = Math.min(60 / size.heightMm, 0.1);
  return [
    part([0, 0, 0], [1, 1, base], 'dark'),
    part([0.04, frontDepths(size.depthMm).body, base], [0.96, 0.96, 1]),
    ...pair(
      [0.14, frontDepths(size.depthMm).panel, 0.4],
      [0.36, frontDepths(size.depthMm).body, 0.92],
      'dark'
    ),
    plate(size, [0.42, 0.58], [0.78, 0.84], 'light'),
  ];
}

function outdoorUnit(size: ShapeSize): ShapePart[] {
  const { panel, body } = frontDepths(size.depthMm);
  const foot = Math.min(40 / size.heightMm, 0.1);
  const center = 0.52;
  const radius = Math.min(size.widthMm * 0.9, size.heightMm * 0.78) / 2;
  const barX = radius / size.widthMm;
  return [
    ...pair([0.1, 0, 0], [0.22, 1, foot], 'dark'),
    part([0, body, foot], [1, 1, 1]),
    ...roundPlate(size, center, radius, [panel, body], 'dark'),
    ...[-0.5, -0.25, 0.25, 0.5].map(offset => {
      const z = center + (offset * radius) / size.heightMm;
      const half = Math.min(5 / size.heightMm, 0.01);
      return knob(
        size,
        [0.5 - barX * 0.76, 0.5 + barX * 0.76],
        [z - half, z + half],
        'light'
      );
    }),
    ...roundPlate(size, center, radius * 0.22, [0, panel], 'light'),
  ];
}

function desktop(size: ShapeSize): ShapePart[] {
  return [
    applianceBody(size),
    plate(size, [0, 1], [0, 1]),
    knob(size, [0.44, 0.56], [0.08, 0.8], 'light'),
    knob(size, [0.4, 0.6], [0.86, 0.92], 'light'),
  ];
}

/** 긴 쪽을 앞뒤로 삼는다. 가로로 길게 입력하면 가로와 깊이를 바꿔 그린다. */
function lengthwise(definition: (size: ShapeSize) => ShapePart[]) {
  return (size: ShapeSize): ShapePart[] => {
    if (size.widthMm <= size.depthMm) return definition(size);
    const swap = ([x, y, z]: Ratio): Ratio => [y, x, z];
    return definition({
      ...size,
      widthMm: size.depthMm,
      depthMm: size.widthMm,
    }).map(({ min, max, tone }) => part(swap(min), swap(max), tone));
  };
}

/** 가운데에 놓인 폭 mm짜리 가로 구간. */
function middle(mm: number, widthMm: number): Range {
  const half = thickness(mm, widthMm) / 2;
  return [0.5 - half, 0.5 + half];
}

/** 구간을 좌우로 뒤집어 한 쌍을 만든다. */
function mirrored(parts: ShapePart[]): ShapePart[] {
  return parts.flatMap(({ min, max, tone }) => pair(min, max, tone));
}

/** 옆에서 본 비스듬한 막대를 잘게 나눈 상자로 흉내 낸다. 점은 [깊이, 높이]다. */
function slant(
  { depthMm, heightMm }: ShapeSize,
  x: Range,
  from: Range,
  to: Range,
  barMm: number,
  tone: ShapeTone = 'main'
): ShapePart[] {
  const alongY = Math.abs(to[0] - from[0]);
  const alongZ = Math.abs(to[1] - from[1]);
  const lengthMm = Math.max(alongY * depthMm, alongZ * heightMm);
  const steps = Math.min(Math.max(Math.ceil(lengthMm / (barMm * 0.5)), 3), 48);
  const halfY = Math.max(thickness(barMm, depthMm), alongY / steps) / 2;
  const halfZ = Math.max(thickness(barMm, heightMm), alongZ / steps) / 2;
  const clamp = (value: number, half: number) =>
    Math.min(Math.max(value, half), 1 - half);
  return Array.from({ length: steps + 1 }, (_, index) => {
    const t = index / steps;
    const y = clamp(from[0] + (to[0] - from[0]) * t, halfY);
    const z = clamp(from[1] + (to[1] - from[1]) * t, halfZ);
    return part(
      [x[0], y - halfY, z - halfZ],
      [x[1], y + halfY, z + halfZ],
      tone
    );
  });
}

/** 옆에서 본 바퀴. innerMm가 있으면 가운데가 뚫린다. */
function wheel(
  { depthMm, heightMm }: ShapeSize,
  x: Range,
  center: Range,
  radiusMm: number,
  innerMm = 0,
  tone: ShapeTone = 'dark'
): ShapePart[] {
  const rows = radiusMm > 150 ? 17 : 7;
  return Array.from({ length: rows }, (_, index) => {
    const middleMm = ((index + 0.5) / rows) * 2 * radiusMm - radiusMm;
    const outer = Math.sqrt(radiusMm ** 2 - middleMm ** 2) / depthMm;
    const inner =
      Math.sqrt(Math.max(innerMm ** 2 - middleMm ** 2, 0)) / depthMm;
    const bottom = center[1] - radiusMm / heightMm;
    const step = (2 * radiusMm) / heightMm / rows;
    const z: Range = [bottom + step * index, bottom + step * (index + 1)];
    const between = (from: number, to: number) =>
      part([x[0], center[0] + from, z[0]], [x[1], center[0] + to, z[1]], tone);
    return inner > 0
      ? [between(-outer, -inner), between(inner, outer)]
      : [between(-outer, outer)];
  }).flat();
}

const MIRROR_FRAME_MM = 30;

/** 두께가 150mm를 넘으면 세워 두는 거울로 보고 뒤 지지대를 단다. */
function mirror(size: ShapeSize): ShapePart[] {
  const { widthMm, depthMm, heightMm } = size;
  const stands = depthMm > 150;
  const back = stands ? thickness(40, depthMm) : 1;
  const x = thickness(MIRROR_FRAME_MM, widthMm);
  const z = thickness(MIRROR_FRAME_MM, heightMm);
  const legWidth = thickness(30, widthMm);
  return [
    part([0, back * 0.2, 0], [1, back, 1]),
    part([x, 0, z], [1 - x, back * 0.2, 1 - z], 'light'),
    ...(stands
      ? mirrored(
          slant(
            size,
            [x, x + legWidth],
            [back + 0.05, 0.75],
            [1, 0],
            25,
            'dark'
          )
        )
      : []),
  ];
}

function clothesRack({ widthMm, depthMm, heightMm }: ShapeSize): ShapePart[] {
  const post = thickness(35, widthMm);
  const halfDepth = thickness(35, depthMm) / 2;
  const foot = thickness(50, heightMm);
  const bar = thickness(35, heightMm);
  return [
    ...pair([0, 0, 0], [post * 1.2, 1, foot], 'dark'),
    ...pair([0, 0.5 - halfDepth, foot], [post, 0.5 + halfDepth, 1 - bar]),
    part([0, 0.5 - halfDepth, 1 - bar], [1, 0.5 + halfDepth, 1]),
    part(
      [post, 0.5 - halfDepth, foot + 0.08],
      [1 - post, 0.5 + halfDepth, foot + 0.08 + bar]
    ),
  ];
}

const DRYING_BAR_GAP_MM = 80;

/** X자로 엇갈린 다리 위에 가로 살을 편다. */
function dryingRack(size: ShapeSize): ShapePart[] {
  const { widthMm, depthMm, heightMm } = size;
  const rail = thickness(25, widthMm);
  const top = 1 - thickness(30, heightMm);
  const count = Math.min(
    Math.max(Math.round(depthMm / DRYING_BAR_GAP_MM) + 1, 2),
    16
  );
  const bar = Math.min(15 / depthMm, 0.3 / count);
  const step = (1 - bar) / (count - 1);
  return [
    ...pair([0, 0, top], [rail, 1, 1]),
    ...Array.from({ length: count }, (_, index) =>
      part(
        [rail, step * index, top + (1 - top) * 0.3],
        [1 - rail, step * index + bar, top + (1 - top) * 0.8],
        'light'
      )
    ),
    ...mirrored([
      ...slant(
        size,
        [rail * 0.1, rail * 0.9],
        [0.04, 0],
        [0.96, top - 0.04],
        28,
        'dark'
      ),
      ...slant(
        size,
        [rail, rail * 1.4],
        [0.96, 0],
        [0.04, top - 0.04],
        28,
        'dark'
      ),
    ]),
  ];
}

/** 아이가 앞을 보고 앉는다. 손잡이는 뒤에 있다. */
function stroller(size: ShapeSize): ShapePart[] {
  const { widthMm, depthMm, heightMm } = size;
  const radius = Math.min(heightMm * 0.11, depthMm * 0.13);
  const wheelX = thickness(45, widthMm) * 0.6;
  const y = radius / depthMm;
  const z = radius / heightMm;
  const bar: Range = [wheelX, wheelX + thickness(30, widthMm) * 0.4];
  const inside = bar[1];
  return [
    ...mirrored([
      ...wheel(size, [0, wheelX], [y, z], radius),
      ...wheel(size, [0, wheelX], [1 - y, z], radius),
      ...slant(size, bar, [y, z], [0.95, 0.96], 30, 'dark'),
      ...slant(size, bar, [1 - y, z], [0.42, 0.46], 30, 'dark'),
    ]),
    part([wheelX, 0.92, 0.95], [1 - wheelX, 1, 1], 'dark'),
    part([inside, 0.3, 0.14], [1 - inside, 0.8, 0.26], 'light'),
    part([inside, 0.16, 0.38], [1 - inside, 0.66, 0.48]),
    ...slant(size, [inside, 1 - inside], [0.62, 0.46], [0.78, 0.8], 60),
    ...slant(
      size,
      [inside * 0.9, 1 - inside * 0.9],
      [0.76, 0.86],
      [0.36, 0.92],
      60,
      'light'
    ),
    part([inside, 0.04, 0.24], [1 - inside, 0.18, 0.29], 'dark'),
  ];
}

function bicycle(size: ShapeSize): ShapePart[] {
  const { widthMm, depthMm, heightMm } = size;
  const radius = Math.min(heightMm * 0.33, depthMm * 0.21);
  const tire = Math.min(45, radius * 0.2);
  const tireX = middle(45, widthMm);
  const barX = middle(30, widthMm);
  const forkX = middle(70, widthMm);
  const y = radius / depthMm;
  const z = radius / heightMm;
  const front: Range = [y, z];
  const rear: Range = [1 - y, z];
  const head: Range = [y + 0.1, 0.8];
  const crank: Range = [0.53, z * 0.9];
  const seat: Range = [0.64, 0.8];
  const spokeX = middle(16, widthMm);
  const spokeY = Math.min(5 / depthMm, y * 0.1);
  const spokeZ = Math.min(5 / heightMm, z * 0.1);
  const spokes = (center: Range) => [
    part(
      [spokeX[0], center[0] - y * 0.92, z - spokeZ],
      [spokeX[1], center[0] + y * 0.92, z + spokeZ],
      'light'
    ),
    part(
      [spokeX[0], center[0] - spokeY, z * 0.08],
      [spokeX[1], center[0] + spokeY, z * 1.92],
      'light'
    ),
  ];
  return [
    ...wheel(size, tireX, front, radius, radius - tire),
    ...wheel(size, tireX, rear, radius, radius - tire),
    ...spokes(front),
    ...spokes(rear),
    ...slant(size, forkX, front, head, 32),
    ...slant(size, barX, head, crank, 38),
    ...slant(size, barX, [head[0], 0.76], seat, 32),
    ...slant(size, barX, crank, seat, 32),
    ...slant(size, forkX, crank, rear, 24),
    ...slant(size, forkX, [0.62, 0.74], rear, 24),
    ...wheel(size, middle(80, widthMm), crank, radius * 0.24, 0, 'light'),
    part([0.12, 0.5, z * 0.5], [0.88, 0.56, z * 0.5 + 0.02], 'dark'),
    part([barX[0], head[0], 0.8], [barX[1], head[0] + 0.02, 0.965]),
    part([0, head[0], 0.965], [1, head[0] + 0.025, 1], 'dark'),
    part(
      [middle(140, widthMm)[0], 0.57, 0.84],
      [middle(140, widthMm)[1], 0.73, 0.89],
      'dark'
    ),
  ];
}

function exerciseBike(size: ShapeSize): ShapePart[] {
  const { widthMm, depthMm, heightMm } = size;
  const foot = thickness(60, heightMm);
  const radius = Math.min(heightMm * 0.2, depthMm * 0.24);
  const center: Range = [
    radius / depthMm + 0.06,
    foot + radius / heightMm + 0.02,
  ];
  const post = middle(60, widthMm);
  return [
    part([0.05, 0, 0], [0.95, 0.1, foot], 'dark'),
    part([0.05, 0.9, 0], [0.95, 1, foot], 'dark'),
    part([post[0], 0.1, foot * 0.2], [post[1], 0.9, foot * 0.9]),
    ...wheel(size, middle(110, widthMm), center, radius),
    ...wheel(size, middle(130, widthMm), center, radius * 0.55, 0, 'light'),
    ...slant(size, post, [0.48, foot], [0.28, 0.84], 60),
    ...slant(size, post, [0.6, foot], [0.74, 0.66], 60),
    ...slant(size, post, [0.42, 0.34], [0.68, 0.36], 50),
    part([0.28, 0.6, 0.66], [0.72, 0.9, 0.72], 'dark'),
    part([0.05, 0.42, 0.21], [0.95, 0.52, 0.235], 'dark'),
    part([0, 0.24, 0.82], [1, 0.28, 0.85], 'dark'),
    ...pair([0, 0.28, 0.82], [0.08, 0.44, 0.85], 'dark'),
    part([0.24, 0.2, 0.86], [0.76, 0.26, 1]),
    part([0.3, 0.26, 0.885], [0.7, 0.275, 0.975], 'light'),
  ];
}

/** 앞에서 올라타고 계기판은 뒤에 있다. */
function treadmill(size: ShapeSize): ShapePart[] {
  const deck = Math.min(130 / size.heightMm, 0.2);
  const post = thickness(60, size.widthMm);
  const rail = Math.min(40 / size.heightMm, 0.05);
  return [
    part([0, 0, 0], [1, 0.98, deck * 0.85]),
    part([0.14, 0.02, deck * 0.85], [0.86, 0.78, deck], 'dark'),
    part([post, 0.78, deck * 0.85], [1 - post, 0.97, deck * 1.7], 'light'),
    ...pair([0, 0.86, deck * 0.85], [post, 0.94, 0.86], 'dark'),
    ...pair([0, 0.55, 0.68], [post, 0.86, 0.68 + rail], 'dark'),
    part([0, 0.86, 0.86], [1, 1, 1]),
    part([0.14, 0.845, 0.88], [0.86, 0.86, 0.98], 'dark'),
  ];
}

/** 업라이트 피아노. 검은 건반은 좌우 대칭을 지키려고 같은 간격으로 놓는다. */
function piano({ widthMm, depthMm, heightMm }: ShapeSize): ShapePart[] {
  const cheek = thickness(50, widthMm);
  const bodyY = 0.42;
  const keyBottom = Math.min(620 / heightMm, 0.6);
  const keyTop = keyBottom + Math.min(70 / heightMm, 0.08);
  const count = Math.min(Math.max(Math.round(widthMm / 55), 5), 28);
  const step = (1 - cheek * 2) / count;
  const legDepth = thickness(60, depthMm);
  return [
    part([0, bodyY, 0], [1, 1, 0.96]),
    part([0, bodyY - 0.04, 0.96], [1, 1, 1], 'dark'),
    part([0, 0.02, keyBottom], [1, bodyY, keyTop]),
    ...pair([0, 0, keyTop], [cheek, bodyY - 0.05, keyTop + 0.05], 'dark'),
    part(
      [cheek, 0.04, keyTop],
      [1 - cheek, bodyY - 0.06, keyTop + 0.012],
      'light'
    ),
    ...Array.from({ length: count - 1 }, (_, index) => {
      const x = cheek + step * (index + 1);
      return part(
        [x - step * 0.22, 0.17, keyTop + 0.012],
        [x + step * 0.22, bodyY - 0.06, keyTop + 0.024],
        'dark'
      );
    }),
    ...pair([0, 0.02, 0], [cheek, 0.02 + legDepth, keyBottom], 'dark'),
    part([0.12, bodyY - 0.03, keyTop + 0.1], [0.88, bodyY, 0.92], 'light'),
    part([0.44, bodyY - 0.12, 0.05], [0.56, bodyY, 0.07], 'light'),
  ];
}

/** [아래, 위, 반지름] 비율로 적은 잎 뭉치. 위아래로 갈수록 좁아진다. */
const FOLIAGE: [number, number, number][] = [
  [0.22, 0.36, 0.34],
  [0.36, 0.52, 0.45],
  [0.52, 0.7, 0.5],
  [0.7, 0.86, 0.42],
  [0.86, 1, 0.27],
];

/** 화분에 심은 둥근 나무. */
function flowerPot({ heightMm }: ShapeSize): ShapePart[] {
  const pot = Math.min(320 / heightMm, 0.4);
  const rim = pot * 0.18;
  const at = (z: number) => pot + (1 - pot) * z;
  return [
    ...disc(CENTER, [0.27, 0.27], [0, pot - rim], 'dark'),
    ...disc(CENTER, [0.33, 0.33], [pot - rim, pot], 'dark'),
    part([0.45, 0.45, pot], [0.55, 0.55, at(0.22)]),
    ...FOLIAGE.flatMap(([from, to, radius]) =>
      disc(CENTER, [radius, radius], [at(from), at(to)], 'light')
    ),
  ];
}

function suitcase({ widthMm, depthMm, heightMm }: ShapeSize): ShapePart[] {
  const foot = thickness(50, heightMm);
  const top = 1 - Math.min(110 / heightMm, 0.2);
  const wheelWidth = thickness(45, widthMm);
  const wheelDepth = thickness(45, depthMm);
  const rod = thickness(18, widthMm);
  return [
    ...pair(
      [0.04, 0.08, 0],
      [0.04 + wheelWidth, 0.08 + wheelDepth, foot],
      'dark'
    ),
    ...pair(
      [0.04, 0.92 - wheelDepth, 0],
      [0.04 + wheelWidth, 0.92, foot],
      'dark'
    ),
    part([0, 0.03, foot], [1, 0.97, top]),
    ...[0.17, 0.39, 0.61, 0.83].flatMap(x => [
      part([x - 0.045, 0, foot + 0.05], [x + 0.045, 0.03, top - 0.05], 'light'),
      part([x - 0.045, 0.97, foot + 0.05], [x + 0.045, 1, top - 0.05], 'light'),
    ]),
    ...pair([0.3, 0.72, top], [0.3 + rod, 0.8, 0.97], 'dark'),
    part([0.28, 0.7, 0.96], [0.72, 0.82, 1], 'dark'),
  ];
}

function campingBox(size: ShapeSize): ShapePart[] {
  const lid = 1 - thickness(60, size.heightMm);
  return [
    part([0.03, 0.05, 0], [0.97, 0.95, lid]),
    part([0, 0.03, lid], [1, 0.97, 1], 'light'),
    ...[0, 0.97].flatMap(y =>
      pair(
        [0.2, y, lid - 0.14],
        [0.28, y + 0.03, lid + (1 - lid) * 0.6],
        'dark'
      )
    ),
    ...[0.2, 0.4].map(z =>
      part([0.12, 0.035, z], [0.88, 0.05, z + 0.05], 'light')
    ),
  ];
}

/** 위에서 본 원기둥. 겹친 사각기둥 다섯 개로 흉내 내고 반지름은 비율이다. */
function disc(center: Range, radius: Range, z: Range, tone: ShapeTone) {
  return [15, 30, 45, 60, 75].map(degree => {
    const angle = (degree * Math.PI) / 180;
    const x = radius[0] * Math.cos(angle);
    const y = radius[1] * Math.sin(angle);
    return part(
      [center[0] - x, center[1] - y, z[0]],
      [center[0] + x, center[1] + y, z[1]],
      tone
    );
  });
}

const CENTER: Range = [0.5, 0.5];

function wallAircon(size: ShapeSize): ShapePart[] {
  return [
    applianceBody(size),
    plate(size, [0.01, 0.99], [0.3, 0.97], 'light'),
    plate(size, [0.05, 0.95], [0.07, 0.24]),
  ];
}

function windowAircon(size: ShapeSize): ShapePart[] {
  return [
    applianceBody(size),
    plate(size, [0.08, 0.92], [0.52, 0.95]),
    ...[0.6, 0.68, 0.76, 0.84].map(z =>
      knob(size, [0.12, 0.88], [z, z + 0.02], 'light')
    ),
    plate(size, [0.08, 0.92], [0.05, 0.42], 'light'),
    knob(size, [0.4, 0.6], [0.45, 0.48], 'light'),
  ];
}

/** 유리문. 유리 앞에 선반 선을 그려 안이 비쳐 보이게 한다. */
function glassFront(
  size: ShapeSize,
  columns: number,
  shelves: number,
  z: Range,
  glass: ShapeTone,
  shelf: ShapeTone
): ShapePart[] {
  const { panel } = frontDepths(size.depthMm);
  const width = 1 / columns;
  const frameX = Math.min(35 / size.widthMm, width * 0.15);
  const step = (z[1] - z[0]) / (shelves + 1);
  const line = Math.min(18 / size.heightMm, step * 0.2) / 2;
  return Array.from({ length: columns }, (_, column) => {
    const x: Range = [width * column + frameX, width * (column + 1) - frameX];
    return [
      part([x[0], panel * 0.5, z[0]], [x[1], panel, z[1]], glass),
      ...Array.from({ length: shelves }, (__, index) => {
        const at = z[0] + step * (index + 1);
        return part(
          [x[0], 0, at - line],
          [x[1], panel * 0.5, at + line],
          shelf
        );
      }),
    ];
  }).flat();
}

function wineCellar(size: ShapeSize): ShapePart[] {
  return [
    applianceBody(size),
    plate(size, [0, 1], [0.05, 1], 'light'),
    ...glassFront(
      size,
      1,
      divide(size.heightMm, 170, 8),
      [0.1, 0.95],
      'dark',
      'light'
    ),
  ];
}

function displayCabinet(size: ShapeSize): ShapePart[] {
  return [
    applianceBody(size),
    plate(size, [0, 1], [0.04, 0.98]),
    ...glassFront(
      size,
      divide(size.widthMm, 450, 6),
      divide(size.heightMm, 350, 6) - 1 || 1,
      [0.08, 0.95],
      'light',
      'main'
    ),
  ];
}

/** 위쪽 몸체 아래로 컵을 놓는 자리가 비어 있다. */
function waterPurifier(size: ShapeSize): ShapePart[] {
  const { body } = frontDepths(size.depthMm);
  return [
    part([0, body, 0.6], [1, 1, 1]),
    part([0, 0.42, 0.08], [1, 1, 0.6]),
    part([0, 0, 0], [1, 1, 0.08], 'dark'),
    part([0.36, 0.12, 0.5], [0.64, 0.26, 0.6], 'dark'),
    plate(size, [0.12, 0.88], [0.66, 0.94], 'light'),
    knob(size, [0.38, 0.62], [0.76, 0.84]),
  ];
}

const BURNER_MM = 95;

function gasRange(size: ShapeSize): ShapePart[] {
  const { widthMm, depthMm } = size;
  const radius: Range = [
    Math.min(BURNER_MM / widthMm, 0.2),
    Math.min(BURNER_MM / depthMm, 0.2),
  ];
  const burner = (center: Range) => [
    ...disc(center, radius, [0.76, 0.86], 'dark'),
    ...disc(center, [radius[0] * 0.45, radius[1] * 0.45], [0.86, 1], 'main'),
  ];
  return [
    part([0.02, 0.05, 0], [0.98, 0.98, 0.68]),
    part([0, 0.03, 0.68], [1, 1, 0.76], 'light'),
    ...burner([0.25, 0.36]),
    ...burner([0.75, 0.36]),
    ...burner([0.5, 0.74]),
    ...pair([0.16, 0, 0.26], [0.26, 0.05, 0.5], 'dark'),
    part([0.45, 0, 0.26], [0.55, 0.05, 0.5], 'dark'),
  ];
}

function electricFan(size: ShapeSize): ShapePart[] {
  const { widthMm, heightMm } = size;
  const radius = Math.min(widthMm, heightMm * 0.5) / 2;
  const center = 1 - radius / heightMm;
  const base = Math.min(35 / heightMm, 0.06);
  const pole = middle(40, widthMm);
  const blade = (radius * 0.8) / widthMm;
  const bladeZ = (radius * 0.8) / heightMm;
  return [
    ...disc(CENTER, [0.42, 0.45], [0, base], 'dark'),
    part([pole[0], 0.46, base * 3], [pole[1], 0.58, center]),
    part([0.4, 0.36, base], [0.6, 0.66, base * 3], 'light'),
    ...roundPlate(size, center, radius, [0.3, 0.38], 'dark'),
    ...roundPlate(size, center, radius * 0.88, [0.26, 0.42], 'light'),
    part(
      [0.5 - blade, 0.23, center - bladeZ * 0.14],
      [0.5 + blade, 0.26, center + bladeZ * 0.14]
    ),
    part(
      [0.5 - blade * 0.14, 0.23, center - bladeZ],
      [0.5 + blade * 0.14, 0.26, center + bladeZ]
    ),
    ...roundPlate(size, center, radius * 0.24, [0.18, 0.23], 'dark'),
    ...roundPlate(size, center, radius * 0.34, [0.42, 0.8], 'main'),
  ];
}

function dehumidifier(size: ShapeSize): ShapePart[] {
  return [
    ...pair([0.08, 0.15, 0], [0.2, 0.85, 0.05], 'dark'),
    applianceBody(size, [0.05, 0.96]),
    part([0.12, 0.2, 0.96], [0.88, 0.85, 1], 'dark'),
    plate(size, [0.08, 0.92], [0.09, 0.44], 'light'),
    knob(size, [0.36, 0.64], [0.36, 0.4]),
    ...[0.52, 0.6, 0.68, 0.76].map(z =>
      plate(size, [0.14, 0.86], [z, z + 0.04])
    ),
  ];
}

/** 스테이션 아래로 로봇이 반쯤 들어가 있다. */
function robotVacuum(size: ShapeSize): ShapePart[] {
  const { heightMm } = size;
  const robot = Math.min(Math.max(110 / heightMm, 0.1), 0.4);
  const lidar = Math.min(25 / heightMm, 0.08);
  const roof = robot + lidar + 0.08;
  return [
    part([0.03, 0.02, 0], [0.97, 1, 0.04], 'dark'),
    ...disc([0.5, 0.42], [0.44, 0.4], [0.04, robot], 'light'),
    ...disc([0.5, 0.42], [0.13, 0.12], [robot, robot + lidar], 'dark'),
    part([0, 0.86, 0.04], [1, 1, roof]),
    ...pair([0, 0.4, 0.04], [0.05, 0.86, roof]),
    part([0, 0.36, roof], [1, 1, 1]),
    part([0.08, 0.33, roof + 0.06], [0.92, 0.36, 0.95], 'light'),
  ];
}

function cordlessVacuum(size: ShapeSize): ShapePart[] {
  const pipe = middle(45, size.widthMm);
  return [
    part([0.04, 0.02, 0], [0.96, 1, 0.03], 'dark'),
    part([0.22, 0.6, 0.03], [0.78, 0.98, 0.7]),
    part([0, 0.04, 0.03], [1, 0.4, 0.09], 'light'),
    part([pipe[0], 0.24, 0.09], [pipe[1], 0.36, 0.66], 'dark'),
    part([0.32, 0.1, 0.64], [0.68, 0.6, 0.76], 'light'),
    part([0.38, 0.02, 0.67], [0.62, 0.1, 0.74], 'dark'),
    part([0.36, 0.3, 0.76], [0.64, 0.56, 0.96]),
    part([0.42, 0.56, 0.9], [0.58, 0.9, 0.96], 'dark'),
    part([0.42, 0.78, 0.7], [0.58, 0.9, 0.9], 'dark'),
    part([0.4, 0.32, 0.96], [0.6, 0.54, 1], 'dark'),
  ];
}

const BUNK_POST_MM = 60;

/** 사다리는 좌우 대칭을 지키려고 발치 가운데에 둔다. */
function bunkBed(size: ShapeSize): ShapePart[] {
  const { widthMm, depthMm, heightMm } = size;
  const x = thickness(BUNK_POST_MM, widthMm);
  const y = thickness(BUNK_POST_MM, depthMm);
  const deck = Math.min(110 / heightMm, 0.08);
  const rung = Math.min(35 / heightMm, 0.03);
  const levels = [0.18, 0.64];
  const rail = 0.32 + Math.min(x * 0.6, 0.05);
  return [
    ...pair([0, 0, 0], [x, y, 1], 'dark'),
    ...pair([0, 1 - y, 0], [x, 1, 1], 'dark'),
    ...levels.flatMap(z => [
      part([x * 0.2, y * 0.2, z], [1 - x * 0.2, 1 - y * 0.2, z + deck]),
      part([x, y, z + deck], [1 - x, 1 - y, z + deck + 0.07], 'light'),
      part([x, 1 - y * 0.8, z + deck], [1 - x, 1 - y * 0.3, z + deck + 0.16]),
    ]),
    ...pair([x * 0.3, y, 0.88], [x * 0.7, 1 - y, 0.95]),
    part([x, y * 0.3, 0.88], [1 - x, y * 0.7, 0.95]),
    ...pair([0.32, 0, 0], [rail, y * 0.2, 0.92], 'dark'),
    ...[0.12, 0.3, 0.46, 0.6, 0.78].map(z =>
      part([rail, y * 0.02, z], [1 - rail, y * 0.18, z + rung])
    ),
  ];
}

function stoneBed(size: ShapeSize): ShapePart[] {
  const { widthMm, depthMm, heightMm } = size;
  const head = 1 - thickness(120, depthMm);
  const top = Math.min(420 / heightMm, 0.7);
  const slab = top + Math.min(40 / heightMm, 0.1);
  const x = thickness(60, widthMm);
  const y = thickness(60, depthMm);
  const gap = Math.min(4 / widthMm, 0.02);
  return [
    part([0, head, 0], [1, 1, 1]),
    part(
      [0.1, 1 - (1 - head) * 1.2, top + (1 - top) * 0.3],
      [0.9, head, 0.92],
      'dark'
    ),
    part([x, y, 0], [1 - x, head, top * 0.25], 'dark'),
    part([0, 0, top * 0.25], [1, head, top]),
    ...pair([x, y, top], [0.5 - gap, head - y * 0.6, slab], 'light'),
  ];
}

/** 등받이를 세우고 발판을 접은 모습이다. */
function recliner({ widthMm, heightMm }: ShapeSize): ShapePart[] {
  const arm = thickness(190, widthMm);
  const armTop = Math.min(620 / heightMm, 0.64);
  const seatTop = armTop * 0.76;
  return [
    ...pair([0, 0.08, 0.03], [arm, 0.9, armTop]),
    ...pair(
      [arm * 0.12, 0.06, armTop],
      [arm * 0.9, 0.72, armTop + 0.04],
      'dark'
    ),
    part([arm, 0.08, 0], [1 - arm, 0.76, seatTop * 0.62], 'dark'),
    part([arm, 0, 0.1], [1 - arm, 0.08, seatTop * 0.94], 'light'),
    part([arm, 0.04, seatTop * 0.62], [1 - arm, 0.7, seatTop], 'light'),
    part([arm * 0.8, 0.76, 0.03], [1 - arm * 0.8, 1, 0.97]),
    part([arm * 1.05, 0.62, seatTop], [1 - arm * 1.05, 0.76, 0.76], 'light'),
    part([arm * 1.05, 0.58, 0.78], [1 - arm * 1.05, 0.8, 1], 'light'),
  ];
}

/** 바구니 세 칸과 바퀴. */
function trolley(size: ShapeSize): ShapePart[] {
  const { widthMm, depthMm, heightMm } = size;
  const x = thickness(22, widthMm);
  const y = thickness(22, depthMm);
  const wheelZ = thickness(65, heightMm);
  const wall = Math.min(110 / heightMm, 0.16);
  const floor = Math.min(12 / heightMm, 0.02);
  const step = (1 - wheelZ - wall) / 2;
  return [
    ...legs(wheelZ, x * 1.6, y * 1.6),
    ...pair([0, 0, wheelZ], [x, y, 1], 'dark'),
    ...pair([0, 1 - y, wheelZ], [x, 1, 1], 'dark'),
    ...[0, 1, 2].flatMap(level => {
      const z = wheelZ + step * level;
      const top = z + wall * 0.96;
      return [
        part([x, y, z], [1 - x, 1 - y, z + floor], 'light'),
        part([x, y * 0.2, z], [1 - x, y, top]),
        part([x, 1 - y, z], [1 - x, 1 - y * 0.2, top]),
        ...pair([x * 0.2, y, z], [x, 1 - y, top]),
      ];
    }),
  ];
}

/** 세 칸을 포개어 접은 모습이다. */
function foldingMattress(): ShapePart[] {
  const seam = 0.03;
  const layer = (1 - seam * 2) / 3;
  return [0, 1, 2].flatMap(index => {
    const bottom = (layer + seam) * index;
    return [
      part([0, 0, bottom], [1, 1, bottom + layer], 'light'),
      ...(index < 2
        ? [
            part(
              [0.02, 0.02, bottom + layer],
              [0.98, 0.98, bottom + layer + seam],
              'dark'
            ),
          ]
        : []),
    ];
  });
}

function floorLamp(size: ShapeSize): ShapePart[] {
  const { widthMm, depthMm, heightMm } = size;
  const base = Math.min(30 / heightMm, 0.05);
  const x = thickness(25, widthMm) / 2;
  const y = thickness(25, depthMm) / 2;
  const shade = 1 - Math.min(260 / heightMm, 0.3);
  return [
    ...disc(CENTER, [0.5, 0.5], [0, base], 'dark'),
    part([0.5 - x, 0.5 - y, base], [0.5 + x, 0.5 + y, shade]),
    ...disc(CENTER, [0.5, 0.5], [shade, shade + (1 - shade) * 0.45], 'light'),
    ...disc(CENTER, [0.4, 0.4], [shade + (1 - shade) * 0.45, 1], 'light'),
  ];
}

/** 돌돌 말아 끈으로 묶은 모습이다. */
function rug(size: ShapeSize): ShapePart[] {
  const radius = Math.min(size.widthMm, size.heightMm) / 2;
  const center = radius / size.heightMm;
  const strap = Math.min(45 / size.depthMm, 0.06);
  return [
    ...roundPlate(size, center, radius * 0.94, [0.012, 0.988], 'main'),
    ...[0.2, 0.8].flatMap(y =>
      roundPlate(size, center, radius, [y - strap / 2, y + strap / 2], 'dark')
    ),
    ...[
      [0.004, 0.012],
      [0.988, 0.996],
    ].flatMap(([from, to]) =>
      roundPlate(size, center, radius * 0.7, [from, to], 'light')
    ),
    ...[
      [0, 0.004],
      [0.996, 1],
    ].flatMap(([from, to]) =>
      roundPlate(size, center, radius * 0.3, [from, to], 'dark')
    ),
  ];
}

function catTower(size: ShapeSize): ShapePart[] {
  const { widthMm, depthMm, heightMm } = size;
  const board = Math.min(30 / heightMm, 0.04);
  const x = thickness(90, widthMm) / 2;
  const y = thickness(90, depthMm) / 2;
  const post = (centerX: number, centerY: number, z: Range) =>
    part(
      [centerX - x, centerY - y, z[0]],
      [centerX + x, centerY + y, z[1]],
      'light'
    );
  return [
    part([0, 0, 0], [1, 1, board]),
    ...mirrored([
      post(0.2, 0.3, [board, 0.3]),
      part([0, 0.06, 0.3], [0.4, 0.62, 0.3 + board]),
      post(0.22, 0.72, [board, 0.72]),
      part([0.04, 0.5, 0.72], [0.4, 1, 0.72 + board]),
    ]),
    part([0.3, 0.42, 0.42], [0.7, 1, 0.58]),
    part([0.4, 0.4, 0.44], [0.6, 0.42, 0.55], 'dark'),
    post(0.5, 0.74, [0.58, 0.95]),
    part([0.26, 0.46, 0.95], [0.74, 1, 0.95 + board * 0.6]),
    ...disc([0.5, 0.73], [0.24, 0.27], [0.95 + board * 0.6, 1], 'main'),
  ];
}

/** 층마다 반지름을 바꿔 배가 부른 항아리를 만든다. */
function crock(): ShapePart[] {
  const radii = [0.34, 0.4, 0.45, 0.48, 0.5, 0.5, 0.48, 0.44, 0.39, 0.34];
  const step = 0.88 / radii.length;
  return [
    ...radii.flatMap((radius, index) =>
      disc(CENTER, [radius, radius], [step * index, step * (index + 1)], 'main')
    ),
    ...disc(CENTER, [0.4, 0.4], [0.88, 0.94], 'dark'),
    ...disc(CENTER, [0.12, 0.12], [0.94, 1], 'dark'),
  ];
}

function golfBag(size: ShapeSize): ShapePart[] {
  const shaft = thickness(18, size.widthMm) / 2;
  const club = (x: number, y: number, top: number) => [
    part(
      [x - shaft, y - 0.03, 0.82],
      [x + shaft, y + 0.03, top - 0.05],
      'dark'
    ),
    part([x - 0.07, y - 0.08, top - 0.05], [x + 0.07, y + 0.08, top], 'light'),
  ];
  return [
    ...disc([0.5, 0.56], [0.48, 0.42], [0, 0.05], 'dark'),
    ...disc([0.5, 0.56], [0.44, 0.39], [0.05, 0.76], 'main'),
    ...disc([0.5, 0.56], [0.48, 0.42], [0.76, 0.82], 'dark'),
    part([0.24, 0.02, 0.1], [0.76, 0.3, 0.38], 'light'),
    part([0.3, 0.06, 0.44], [0.7, 0.3, 0.66], 'light'),
    part([0.34, 0, 0.28], [0.66, 0.02, 0.3], 'dark'),
    ...mirrored([...club(0.3, 0.42, 0.93), ...club(0.36, 0.72, 0.98)]),
    ...club(0.5, 0.56, 1),
  ];
}

function recyclingBin(): ShapePart[] {
  return [
    part([0.05, 0.08, 0], [0.95, 0.96, 0.66]),
    part([0, 0.03, 0.66], [1, 1, 0.72], 'dark'),
    part([0.02, 0.4, 0.72], [0.98, 1, 1]),
    part([0.04, 0.05, 0.72], [0.96, 0.4, 0.88], 'light'),
    part([0.36, 0, 0.74], [0.64, 0.05, 0.8], 'dark'),
    part([0.3, 0.06, 0.22], [0.7, 0.08, 0.46], 'light'),
  ];
}

/** 천으로 싸서 끈으로 묶은 이불. 위아래를 좁혀 부푼 모습을 낸다. */
function beddingBundle({ widthMm, depthMm }: ShapeSize): ShapePart[] {
  const strapX = thickness(45, widthMm) / 2;
  const strapY = thickness(45, depthMm) / 2;
  return [
    part([0.07, 0.07, 0.02], [0.93, 0.93, 0.16]),
    part([0.01, 0.01, 0.16], [0.99, 0.99, 0.68]),
    part([0.05, 0.05, 0.68], [0.95, 0.95, 0.82]),
    part([0.13, 0.13, 0.82], [0.87, 0.87, 0.88]),
    part([0.5 - strapX, 0, 0], [0.5 + strapX, 1, 0.7], 'dark'),
    part([0.5 - strapX, 0.04, 0.7], [0.5 + strapX, 0.96, 0.84], 'dark'),
    part([0.5 - strapX, 0.12, 0.84], [0.5 + strapX, 0.88, 0.9], 'dark'),
    part([0, 0.5 - strapY, 0.004], [1, 0.5 + strapY, 0.7], 'dark'),
    part([0.04, 0.5 - strapY, 0.7], [0.96, 0.5 + strapY, 0.84], 'dark'),
    part([0.12, 0.5 - strapY, 0.84], [0.88, 0.5 + strapY, 0.9], 'dark'),
    part([0.4, 0.42, 0.9], [0.6, 0.58, 1], 'light'),
  ];
}

/** 골판 플라스틱 상자. 모서리 보강대와 양옆 손잡이 구멍이 보인다. */
function danplaBox({ widthMm, depthMm, heightMm }: ShapeSize): ShapePart[] {
  const x = Math.min(28 / widthMm, 0.1);
  const y = Math.min(28 / depthMm, 0.1);
  const lid = 1 - Math.min(45 / heightMm, 0.15);
  const skin = 0.006;
  return [
    part([skin, skin, skin], [1 - skin, 1 - skin, lid - skin]),
    ...pair([0, 0, 0], [x, y, lid], 'dark'),
    ...pair([0, 1 - y, 0], [x, 1, lid], 'dark'),
    part([0, 0, lid], [1, 1, 1], 'light'),
    ...[0, 1 - skin].map(near =>
      part([0.38, near, lid * 0.72], [0.62, near + skin, lid * 0.84], 'dark')
    ),
    ...pair([0, 0.36, lid * 0.72], [skin, 0.64, lid * 0.84], 'dark'),
  ];
}

/** 위가 트인 바구니. 어두운 안쪽 바닥으로 깊이를 드러낸다. */
function plasticCrate({ widthMm, depthMm, heightMm }: ShapeSize): ShapePart[] {
  const x = Math.min(22 / widthMm, 0.1);
  const y = Math.min(22 / depthMm, 0.1);
  const rim = 1 - Math.min(35 / heightMm, 0.15);
  const inX = x * 0.4;
  const inY = y * 0.4;
  const ribs = [0.2, 0.4, 0.6, 0.8];
  const ribX = Math.min(9 / widthMm, 0.02);
  const ribY = Math.min(9 / depthMm, 0.02);
  return [
    part([x, y, 0], [1 - x, 1 - y, 0.12], 'dark'),
    ...pair([inX, inY, 0], [x, 1 - inY, rim]),
    part([x, inY, 0], [1 - x, y, rim]),
    part([x, 1 - y, 0], [1 - x, 1 - inY, rim]),
    ...pair([0, 0, rim], [x, 1, 1], 'light'),
    part([x, 0, rim], [1 - x, y, 1], 'light'),
    part([x, 1 - y, rim], [1 - x, 1, 1], 'light'),
    ...ribs.flatMap(at => [
      part([at - ribX, 0, 0.04], [at + ribX, inY, rim], 'light'),
      part([at - ribX, 1 - inY, 0.04], [at + ribX, 1, rim], 'light'),
      ...pair([0, at - ribY, 0.04], [inX, at + ribY, rim], 'light'),
    ]),
    ...pair([0, 0.42, rim * 0.74], [inX, 0.58, rim * 0.9], 'dark'),
    ...[0, 1 - inY].map(near =>
      part([0.44, near, rim * 0.74], [0.56, near + inY, rim * 0.9], 'dark')
    ),
  ];
}

/** 뚜껑과 양옆 잠금 고리가 있는 수납 상자. */
function livingBox({ heightMm }: ShapeSize): ShapePart[] {
  const lid = 1 - Math.min(45 / heightMm, 0.15);
  const base = lid * 0.08;
  return [
    part([0.05, 0.06, 0], [0.95, 0.94, base]),
    part([0.03, 0.04, base], [0.97, 0.96, lid], 'light'),
    part([0, 0.02, lid], [1, 0.98, 1]),
    ...[0, 0.98].map(near =>
      part(
        [0.4, near, lid - 0.1],
        [0.6, near + 0.02, lid + (1 - lid) * 0.6],
        'dark'
      )
    ),
    ...pair([0.005, 0.36, lid - 0.14], [0.03, 0.64, lid], 'dark'),
  ];
}

/** 뚜껑을 위로 여는 김치냉장고. 뚜껑 두 짝이 나란히 있다. */
function kimchiChest(size: ShapeSize): ShapePart[] {
  return [
    applianceBody(size, [0, 0.86]),
    part([0.02, 0.06, 0.86], [0.98, 0.98, 0.885], 'dark'),
    ...pair([0, 0.01, 0.885], [0.495, 1, 1], 'light'),
    plate(size, [0.32, 0.68], [0.74, 0.82]),
    plate(size, [0, 1], [0, 0.05]),
  ];
}

/** 위에서 빨래를 넣는 통돌이 세탁기. 조작부는 뒤쪽에 솟아 있다. */
function topLoadWasher(size: ShapeSize): ShapePart[] {
  return [
    applianceBody(size, [0, 0.88]),
    part([0, 0.76, 0.88], [1, 1, 1]),
    part([0.08, 0.74, 0.91], [0.92, 0.76, 0.98], 'dark'),
    part([0.03, 0.05, 0.88], [0.97, 0.72, 0.91], 'light'),
    part([0.14, 0.14, 0.91], [0.86, 0.64, 0.925], 'dark'),
    plate(size, [0, 1], [0, 0.05]),
  ];
}

/** 사방으로 빨아들이는 원통형 공기청정기. 단마다 흡입구와 토출구가 있다. */
function roundPurifier(tiers: number) {
  return (): ShapePart[] => {
    const headBottom = tiers > 1 ? 0.9 : 0.84;
    const tier = headBottom / tiers;
    return [
      ...Array.from({ length: tiers }, (_, index) => {
        const bottom = tier * index;
        return [
          ...disc(CENTER, [0.5, 0.5], [bottom, bottom + tier * 0.86], 'main'),
          ...disc(
            CENTER,
            [0.42, 0.42],
            [bottom + tier * 0.86, bottom + tier],
            'dark'
          ),
        ];
      }).flat(),
      ...disc(CENTER, [0.48, 0.48], [headBottom, 0.98], 'light'),
      ...disc(CENTER, [0.3, 0.3], [0.98, 1], 'dark'),
    ];
  };
}

/** 받침대에 세운 TV. */
function tvOnStand({ widthMm, depthMm, heightMm }: ShapeSize): ShapePart[] {
  const x = Math.min(TV_FRAME_MM / widthMm, 0.1);
  const z = Math.min(TV_FRAME_MM / heightMm, 0.05);
  const back = 0.42 + thickness(45, depthMm);
  const base = Math.min(20 / heightMm, 0.04);
  return [
    part([0.3, 0, 0], [0.7, 1, base]),
    part([0.42, back, base], [0.58, back + (1 - back) * 0.5, 0.3]),
    part([0, 0.42, 0.07], [1, back, 1]),
    part([x, 0.38, 0.07 + z], [1 - x, 0.42, 1 - z], 'dark'),
  ];
}

/** 바퀴 달린 받침대에 세워 옮겨 쓰는 화면. */
function tvOnWheels({ widthMm, heightMm }: ShapeSize): ShapePart[] {
  const x = Math.min(TV_FRAME_MM / widthMm, 0.1);
  const z = Math.min(TV_FRAME_MM / heightMm, 0.03);
  const pole = middle(45, widthMm);
  return [
    ...disc(CENTER, [0.32, 0.5], [0.02, 0.045], 'light'),
    ...disc(CENTER, [0.24, 0.38], [0, 0.02], 'dark'),
    part([pole[0], 0.46, 0.045], [pole[1], 0.56, 0.85], 'light'),
    part([0, 0.32, 0.7], [1, 0.44, 1]),
    part([x, 0.28, 0.7 + z], [1 - x, 0.32, 1 - z], 'dark'),
  ];
}

/** 책상 상판 뒤쪽 위로 책장이 이어진 책상세트. */
function deskWithShelf({ widthMm, depthMm, heightMm }: ShapeSize): ShapePart[] {
  const side = thickness(25, widthMm);
  const board = Math.min(25 / heightMm, 0.03);
  const deskTop = Math.min(735 / heightMm, 0.6);
  const shelfFront = 1 - Math.min(290 / depthMm, 0.5);
  const levels = divide((1 - deskTop) * heightMm, 340, 5);
  const step = (1 - deskTop) / levels;
  return [
    ...pair([0, 0.04, 0], [side, 1, deskTop - board]),
    part([0, 0, deskTop - board], [1, 1, deskTop], 'light'),
    part(
      [side, 0.9, deskTop * 0.45],
      [1 - side, 0.94, deskTop - board],
      'dark'
    ),
    ...pair([0, shelfFront, deskTop], [side, 1, 1]),
    part([side, 0.97, deskTop], [1 - side, 0.99, 1 - board], 'dark'),
    ...Array.from({ length: levels }, (_, index) => {
      const top = deskTop + step * (index + 1);
      return part(
        [side, shelfFront + 0.005, top - board],
        [1 - side, 0.97, top]
      );
    }),
  ];
}

const CUBE_MM = 390;

/** 칸이 정사각형에 가까운 책장. */
function cubeShelf({ widthMm, depthMm, heightMm }: ShapeSize): ShapePart[] {
  const columns = divide(widthMm, CUBE_MM, 6);
  const rows = divide(heightMm, CUBE_MM, 6);
  const wallX = Math.min(BOARD_MM / widthMm, 0.2 / columns);
  const wallZ = Math.min(BOARD_MM / heightMm, 0.2 / rows);
  const back = 1 - Math.min(12 / depthMm, 0.1);
  return [
    ...Array.from({ length: columns + 1 }, (_, index) => {
      const left = ((1 - wallX) * index) / columns;
      return part([left, 0, 0], [left + wallX, back, 1]);
    }),
    ...Array.from({ length: rows + 1 }, (_, index) => {
      const bottom = ((1 - wallZ) * index) / rows;
      return part([0, 0, bottom], [1, back, bottom + wallZ]);
    }),
    part([0, back, 0], [1, 1, 1], 'dark'),
  ];
}

/** 위는 여닫이 두 짝, 아래는 서랍인 옷장. */
function closetWithDrawers(rows: number) {
  return (size: ShapeSize): ShapePart[] => {
    const { body } = frontDepths(size.depthMm);
    const base = Math.min(60 / size.heightMm, 0.08);
    const split = base + Math.min((rows * 230) / size.heightMm, 0.5);
    return [
      part([0, body, 0], [1, 1, 1]),
      ...frontGrid(size, {
        x: [0, 1],
        z: [base, split],
        columns: 1,
        rows,
        kind: 'drawer',
      }),
      ...frontGrid(size, {
        x: [0, 1],
        z: [split, 0.99],
        columns: 2,
        rows: 1,
        kind: 'door',
        handleAt: 0.2,
      }),
    ];
  };
}

const HEADREST_FROM = 0.84;

/** 등받이 위에 머리받침이 따로 있는 사무용 의자. */
function headrestChair(size: ShapeSize): ShapePart[] {
  const scale = ([x, y, z]: Ratio): Ratio => [x, y, z * HEADREST_FROM];
  return [
    ...officeChair({
      ...size,
      heightMm: size.heightMm * HEADREST_FROM,
    }).map(({ min, max, tone }) => part(scale(min), scale(max), tone)),
    part([0.46, 0.93, HEADREST_FROM], [0.54, 0.98, 0.9], 'dark'),
    part([0.31, 0.84, 0.875], [0.69, 0.93, 1]),
  ];
}

/** 옆에서 보면 다리가 위로 갈수록 모이는 식탁. */
function slantLegTable(size: ShapeSize): ShapePart[] {
  const top = 1 - thickness(TABLE_TOP_MM, size.heightMm);
  const x: Range = [0.08, 0.08 + thickness(TABLE_LEG_MM, size.widthMm)];
  return [
    ...mirrored([
      ...slant(size, x, [0.06, 0], [0.34, top - 0.05], 55, 'dark'),
      ...slant(size, x, [0.94, 0], [0.66, top - 0.05], 55, 'dark'),
      part([x[0], 0.2, top - 0.07], [x[1], 0.8, top], 'dark'),
    ]),
    part([0, 0, top], [1, 1, 1]),
  ];
}

/** 머리판이 두툼하고 아래가 막힌 호텔식 침대. */
function hotelBed({ widthMm, depthMm, heightMm }: ShapeSize): ShapePart[] {
  const head = 1 - thickness(120, depthMm);
  const cushion = head - thickness(40, depthMm);
  const railWidth = thickness(50, widthMm);
  const railDepth = thickness(50, depthMm);
  const railTop = Math.min(330 / heightMm, 0.6);
  return [
    part([0, head, 0], [1, 1, 1]),
    ...pair([0.01, cushion, railTop], [0.495, head, 0.97], 'light'),
    part([0.02, 0.02, 0], [0.98, head, railTop * 0.2], 'dark'),
    ...pair([0, 0, railTop * 0.2], [railWidth, head, railTop]),
    part([railWidth, 0, railTop * 0.2], [1 - railWidth, railDepth, railTop]),
    part(
      [railWidth, railDepth, railTop * 0.6],
      [1 - railWidth, head, railTop * 0.85],
      'light'
    ),
  ];
}

/** 양옆은 서랍이고 가운데가 트인 낮은 거실장. */
function openTvStand(size: ShapeSize): ShapePart[] {
  const { body } = frontDepths(size.depthMm);
  const board = Math.min(25 / size.heightMm, 0.1);
  const base = Math.min(40 / size.heightMm, 0.15);
  const columns: Range[] = [
    [0, 0.34],
    [0.66, 1],
  ];
  return [
    part([0.03, 0.08, 0], [0.97, 0.94, base], 'dark'),
    part([0, 0, 1 - board], [1, 1, 1]),
    part([0.34, 0.02, base], [0.66, 0.96, base + board]),
    part([0.34, 0.96, base], [0.66, 0.99, 1 - board], 'dark'),
    ...pair([0, body, base], [0.34, 1, 1 - board]),
    ...columns.flatMap(x =>
      frontGrid(size, {
        x,
        z: [base, 1 - board],
        columns: 1,
        rows: 1,
        kind: 'drawer',
      })
    ),
  ];
}

/** 바퀴 위에 좁은 서랍을 쌓은 수납장. */
function slimCabinet(size: ShapeSize): ShapePart[] {
  const { body } = frontDepths(size.depthMm);
  const base = Math.min(50 / size.heightMm, 0.1);
  return [
    ...legs(base, thickness(35, size.widthMm), thickness(35, size.depthMm)),
    part([0, body, base], [1, 1, 1]),
    ...frontGrid(size, {
      x: [0, 1],
      z: [base, 1],
      columns: 1,
      rows: divide(size.heightMm, DRAWER_PITCH_MM, 8),
      kind: 'drawer',
    }),
  ];
}

/** 납작하면 떼어 낸 선반 판, 높이가 있으면 받침까지 붙은 선반으로 본다. */
function wallShelf(size: ShapeSize): ShapePart[] {
  if (size.heightMm <= FLAT_TABLE_MM) return [part([0, 0, 0], [1, 1, 1])];
  const board = 1 - thickness(35, size.heightMm);
  const bracket = thickness(30, size.widthMm);
  const back = 1 - thickness(20, size.depthMm);
  return [
    part([0, 0, board], [1, 1, 1]),
    part([0.03, back, 0.45], [0.97, 1, board]),
    ...pair([0.14, back - 0.04, 0], [0.14 + bracket, back, board], 'dark'),
    ...mirrored(
      slant(
        size,
        [0.14, 0.14 + bracket],
        [back - 0.08, 0.15],
        [0.15, board - 0.08],
        25,
        'dark'
      )
    ),
  ];
}

/** 방석 아래 칸이 문으로 닫힌 벤치. */
function storageBench(size: ShapeSize): ShapePart[] {
  const { body } = frontDepths(size.depthMm);
  const cushion = 1 - thickness(60, size.heightMm);
  const base = Math.min(40 / size.heightMm, 0.1);
  return [
    part([0.02, 0.08, 0], [0.98, 0.98, base], 'dark'),
    part([0, body, base], [1, 1, cushion]),
    part([0, 0, cushion], [1, 1, 1], 'light'),
    ...frontGrid(size, {
      x: [0.01, 0.99],
      z: [base, cushion],
      columns: divide(size.widthMm, 450, 6),
      rows: 1,
      kind: 'door',
      handleAt: 0.8,
    }),
  ];
}

/** 앉는 자리가 높고 발을 걸치는 살이 있다. */
function barStool({ widthMm, depthMm, heightMm }: ShapeSize): ShapePart[] {
  const x = thickness(32, widthMm);
  const y = thickness(32, depthMm);
  const seatTop = Math.min(650 / heightMm, 0.72);
  const seatBottom = seatTop - Math.min(50 / heightMm, 0.1);
  const rung = Math.min(28 / heightMm, 0.05);
  const rungs = [seatTop * 0.3, seatTop * 0.58];
  return [
    ...pair([0, 0, 0], [x, y, seatBottom], 'dark'),
    ...pair([0, 1 - y, 0], [x, 1, seatBottom], 'dark'),
    ...rungs.flatMap(z => [
      part([x, y * 0.2, z], [1 - x, y * 0.8, z + rung], 'dark'),
      ...pair([x * 0.2, y, z], [x * 0.8, 1 - y, z + rung], 'dark'),
    ]),
    part([0, 0, seatBottom], [1, 1, seatTop], 'light'),
    ...pair([x * 0.2, 1 - y * 0.8, seatTop], [x, 1 - y * 0.2, 0.98], 'dark'),
    part([0, 1 - y, seatTop + (1 - seatTop) * 0.45], [1, 1, 1], 'light'),
  ];
}

/** 세로 방열판이 나란히 선 라디에이터. */
function heater(size: ShapeSize): ShapePart[] {
  const foot = Math.min(60 / size.heightMm, 0.12);
  const count = divide(size.widthMm, 75, 14);
  const step = 1 / count;
  const gap = step * 0.14;
  const panel = Math.min(60 / size.heightMm, 0.1);
  return [
    ...pair([0.08, 0, 0], [0.2, 1, foot], 'dark'),
    part([0.02, 0.3, foot + 0.08], [0.98, 0.7, 0.9], 'dark'),
    ...Array.from({ length: count }, (_, index) =>
      part(
        [step * index + gap, 0.06, foot],
        [step * (index + 1) - gap, 0.94, 1 - panel],
        'light'
      )
    ),
    part([0.1, 0.12, 1 - panel], [0.9, 0.88, 1]),
  ];
}

/** 접으면 긴 통이고, 펼친 높이면 통 위로 화면이 올라온다. */
function projectorScreen(size: ShapeSize): ShapePart[] {
  const cap = thickness(40, size.widthMm);
  const opened = size.heightMm > 600;
  const top = opened ? Math.min(110 / size.heightMm, 0.2) : 1;
  const foot = top * 0.14;
  const z = Math.min(20 / size.heightMm, 0.03);
  return [
    ...pair([0.12, 0, 0], [0.12 + cap, 1, foot], 'dark'),
    ...pair([0, 0.1, foot], [cap, 0.9, top], 'dark'),
    part([cap, 0.14, foot], [1 - cap, 0.86, top * 0.96], 'light'),
    ...(opened
      ? [
          part([cap, 0.44, top * 0.96], [1 - cap, 0.56, 1], 'dark'),
          part(
            [Math.min(cap * 1.8, 0.4), 0.4, top + z],
            [1 - Math.min(cap * 1.8, 0.4), 0.44, 1 - z],
            'light'
          ),
        ]
      : []),
  ];
}

/** 위는 작은 소리통, 아래는 큰 소리통. */
function speaker(size: ShapeSize): ShapePart[] {
  const { widthMm, heightMm, depthMm } = size;
  const { panel, body } = frontDepths(depthMm);
  const woofer = Math.min(widthMm * 0.38, heightMm * 0.24);
  const tweeter = Math.min(widthMm * 0.2, heightMm * 0.12);
  return [
    applianceBody(size),
    ...roundPlate(size, 0.32, woofer, [panel, body], 'dark'),
    ...roundPlate(size, 0.32, woofer * 0.45, [0, panel], 'light'),
    ...roundPlate(size, 0.76, tweeter, [panel, body], 'dark'),
    ...roundPlate(size, 0.76, tweeter * 0.45, [0, panel], 'light'),
  ];
}

function printer(size: ShapeSize): ShapePart[] {
  const { body } = frontDepths(size.depthMm);
  return [
    part([0, 0.12, 0], [1, 1, 0.42]),
    part([0.04, 0.3, 0.42], [0.96, 1, 0.62], 'dark'),
    ...pair([0, 0.12, 0.42], [0.04, 1, 0.62]),
    part([0, 0.12, 0.62], [1, 1, 0.86]),
    part([0.04, 0.16, 0.86], [0.96, 0.96, 1], 'light'),
    part([0.14, 0.14, 0.42], [0.86, 0.3, 0.46], 'light'),
    part([0.1, 0.12 - body * 0.6, 0.08], [0.9, 0.12, 0.32], 'light'),
    part([0.3, 0, 0.66], [0.7, 0.12, 0.82], 'dark'),
  ];
}

/** 접힌 판이 앞뒤로 엇갈려 선다. */
function partition(size: ShapeSize): ShapePart[] {
  const count = divide(size.widthMm, 500, 9);
  const step = 1 / count;
  const frameX = Math.min(30 / size.widthMm, step * 0.12);
  const frameZ = thickness(40, size.heightMm);
  return Array.from({ length: count }, (_, index) => {
    const order = Math.min(index, count - 1 - index);
    const y = order % 2 === 0 ? 0 : 0.5;
    const x: Range = [step * index, step * (index + 1)];
    return [
      part([x[0], y + 0.12, 0], [x[1], y + 0.5, 1], 'dark'),
      part(
        [x[0] + frameX, y, frameZ],
        [x[1] - frameX, y + 0.12, 1 - frameZ],
        'light'
      ),
    ];
  }).flat();
}

/** 발판을 밟아 여는 휴지통. */
function trashBin(size: ShapeSize): ShapePart[] {
  const lid = 1 - Math.min(70 / size.heightMm, 0.2);
  return [
    part([0.04, 0.08, 0], [0.96, 0.98, 0.05], 'dark'),
    part([0.02, 0.07, 0.05], [0.98, 0.99, lid - 0.02]),
    part([0.04, 0.09, lid - 0.02], [0.96, 0.97, lid], 'dark'),
    part([0, 0.05, lid], [1, 1, 1], 'light'),
    part([0.34, 0, 0.02], [0.66, 0.08, 0.08], 'dark'),
  ];
}

/** 정면에서 본 타원을 겹친 사각형 다섯 개로 흉내 낸다. 중심과 반지름은 비율이다. */
function frontOval(
  centerZ: number,
  [radiusX, radiusZ]: Range,
  y: Range,
  tone: ShapeTone
): ShapePart[] {
  return [15, 30, 45, 60, 75].map(degree => {
    const angle = (degree * Math.PI) / 180;
    const x = radiusX * Math.cos(angle);
    const z = radiusZ * Math.sin(angle);
    return part(
      [0.5 - x, y[0], centerZ - z],
      [0.5 + x, y[1], centerZ + z],
      tone
    );
  });
}

/** 정면에서 본 기타 윤곽. 가장자리에서 inset만큼 안쪽으로 줄인다. */
function guitarOutline(y: Range, tone: ShapeTone, inset = 0): ShapePart[] {
  const insetZ = inset * 0.4;
  return [
    ...frontOval(0.2, [0.5 - inset, 0.2 - insetZ], y, tone),
    ...frontOval(0.45, [0.38 - inset, 0.15 - insetZ], y, tone),
    part([0.18 + inset, y[0], 0.24], [0.82 - inset, y[1], 0.42], tone),
    part([0.36 + inset / 2, y[0], 0.5], [0.64 - inset / 2, y[1], 0.86], tone),
    part(
      [0.31 + inset / 2, y[0], 0.83 + insetZ],
      [0.69 - inset / 2, y[1], 1 - insetZ],
      tone
    ),
  ];
}

/** 세워 둔 기타 케이스. 앞뒤 껍데기가 어두운 이음매에서 맞물리고 걸쇠로 잠근다. */
function instrumentCase(): ShapePart[] {
  return [
    ...guitarOutline([0.06, 0.5], 'main'),
    ...guitarOutline([0.5, 0.58], 'dark', 0.012),
    ...guitarOutline([0.58, 1], 'main'),
    ...guitarOutline([0, 0.06], 'light', 0.07),
    ...[0.18, 0.44].flatMap((z, index) =>
      pair(
        [index * 0.12, 0.42, z],
        [index * 0.12 + 0.04, 0.66, z + 0.04],
        'dark'
      )
    ),
  ];
}

const ROOF_STEPS = 10;

/** 앞에 드나드는 문이 뚫린 뾰족지붕 집. */
function petHouse({ depthMm }: ShapeSize): ShapePart[] {
  const eave = 0.58;
  const step = (1 - eave) / ROOF_STEPS;
  const door = 0.06 - Math.min(10 / depthMm, 0.02);
  return [
    part([0.07, 0.06, 0], [0.93, 0.95, eave]),
    ...[
      [0, 0.3, 0.2],
      [0.3, 0.36, 0.17],
      [0.36, 0.41, 0.12],
    ].map(([from, to, half]) =>
      part([0.5 - half, door, from], [0.5 + half, 0.06, to], 'dark')
    ),
    ...Array.from({ length: ROOF_STEPS }, (_, index) => {
      const inset = (0.46 / ROOF_STEPS) * index;
      return part(
        [inset, 0, eave + step * index],
        [1 - inset, 1, eave + step * (index + 1)],
        'light'
      );
    }),
  ];
}

export const ITEM_SHAPES = {
  crate: [part([0, 0, 0], [1, 1, 1])],
  carton: [
    part([0, 0, 0], [1, 1, 0.996]),
    part([0.43, 0, 0.996], [0.57, 1, 1], 'light'),
  ],
  sofa,
  chair: chair(40),
  kidsChair: chair(35),
  officeChair,
  massageChair,
  table,
  bed,
  mattress,
  crib,
  playMat,
  wardrobe,
  drawers,
  nightstand,
  dressingTable,
  tvStand,
  kitchenCabinet,
  bookshelf: shelving(true),
  openShelf: shelving(false),
  toyOrganizer,
  safe,
  /** 4도어. */
  fridge: fridge([
    { z: [0.02, 0.4], columns: 2, kind: 'door', handleAt: 0.92 },
    { z: [0.4, 1], columns: 2, kind: 'door', handleAt: 0.08 },
  ]),
  fridgeSideBySide: fridge([
    { z: [0.02, 1], columns: 2, kind: 'door', handleAt: 0.55 },
  ]),
  fridgeTwoDoor: fridge([
    { z: [0.02, 0.68], columns: 1, kind: 'drawer', handleAt: 0.94 },
    { z: [0.68, 1], columns: 1, kind: 'drawer', handleAt: 0.1 },
  ]),
  fridgeOneDoor: fridge([
    { z: [0.02, 1], columns: 1, kind: 'drawer', handleAt: 0.6 },
  ]),
  /** 위는 여닫이, 아래는 서랍 두 칸. */
  kimchiFridge: fridge([
    { z: [0.02, 0.25], columns: 1, kind: 'drawer', handleAt: 0.88 },
    { z: [0.25, 0.48], columns: 1, kind: 'drawer', handleAt: 0.88 },
    { z: [0.48, 1], columns: 2, kind: 'door', handleAt: 0.1 },
  ]),
  tv,
  monitor,
  washer,
  dryer,
  washerDryerTower,
  dishwasher,
  clothingCare,
  microwave,
  oven,
  airPurifier,
  standingAircon,
  outdoorUnit,
  desktop,
  mirror,
  clothesRack,
  dryingRack,
  stroller: lengthwise(stroller),
  bicycle: lengthwise(bicycle),
  exerciseBike: lengthwise(exerciseBike),
  treadmill: lengthwise(treadmill),
  piano,
  flowerPot,
  suitcase,
  campingBox,
  wallAircon,
  windowAircon,
  wineCellar,
  displayCabinet,
  waterPurifier,
  gasRange,
  electricFan,
  dehumidifier,
  robotVacuum,
  cordlessVacuum,
  bunkBed,
  stoneBed,
  recliner,
  trolley,
  foldingMattress,
  floorLamp,
  rug: lengthwise(rug),
  catTower,
  crock,
  golfBag,
  recyclingBin,
  beddingBundle,
  danplaBox,
  plasticCrate,
  livingBox,
  sofaLow: modernSofa({ armMm: 260, armTopMm: 560, legMm: 40, seatMm: 950 }),
  sofaHeadrest: modernSofa({
    armMm: 200,
    armTopMm: 610,
    legMm: 130,
    headrest: true,
  }),
  sofaSlimLeg: modernSofa({ armMm: 230, armTopMm: 540, legMm: 150 }),
  kimchiChest,
  topLoadWasher,
  purifierTower: roundPurifier(2),
  purifierRound: roundPurifier(1),
  tvOnStand,
  tvOnWheels,
  deskWithShelf,
  cubeShelf,
  closetTwoDrawers: closetWithDrawers(2),
  closetThreeDrawers: closetWithDrawers(3),
  headrestChair,
  slantLegTable,
  hotelBed,
  openTvStand,
  slimCabinet,
  wallShelf,
  storageBench,
  barStool,
  heater,
  projectorScreen,
  speaker,
  printer,
  partition,
  trashBin,
  instrumentCase,
  petHouse,
} satisfies Record<string, ShapeDefinition>;

export type ItemShape = keyof typeof ITEM_SHAPES;

export function resolveShapeParts(
  shape: ItemShape,
  size: ShapeSize
): ShapePart[] {
  const definition: ShapeDefinition = ITEM_SHAPES[shape];
  return typeof definition === 'function' ? definition(size) : definition;
}

/** 목록에서 고른 짐은 이름과 상관없이 품목 ID로 고른다. */
const SHAPE_BY_ITEM_ID: Record<string, ItemShape> = {
  sofa: 'sofa',
  'dining-chair': 'chair',
  'kids-chair': 'kidsChair',
  'office-chair': 'officeChair',
  'massage-chair': 'massageChair',
  'bed-frame': 'bed',
  mattress: 'mattress',
  crib: 'crib',
  'play-mat': 'playMat',
  wardrobe: 'wardrobe',
  closet: 'wardrobe',
  'drawer-chest': 'drawers',
  'dressing-table': 'dressingTable',
  nightstand: 'nightstand',
  'tv-stand': 'tvStand',
  'kitchen-cabinet': 'kitchenCabinet',
  bookcase: 'bookshelf',
  shelf: 'openShelf',
  'toy-organizer': 'toyOrganizer',
  safe: 'safe',
  refrigerator: 'fridge',
  'kimchi-refrigerator': 'fridge',
  tv: 'tv',
  monitor: 'monitor',
  'washing-machine': 'washer',
  dryer: 'dryer',
  'washer-dryer-tower': 'washerDryerTower',
  dishwasher: 'dishwasher',
  'clothing-care-machine': 'clothingCare',
  microwave: 'microwave',
  oven: 'oven',
  'air-purifier': 'airPurifier',
  'standing-air-conditioner': 'standingAircon',
  'outdoor-unit': 'outdoorUnit',
  'desktop-computer': 'desktop',
  'full-length-mirror': 'mirror',
  'clothes-rack': 'clothesRack',
  'drying-rack': 'dryingRack',
  stroller: 'stroller',
  bicycle: 'bicycle',
  'exercise-bike': 'exerciseBike',
  treadmill: 'treadmill',
  piano: 'piano',
  'flower-pot': 'flowerPot',
  suitcase: 'suitcase',
  'camping-box': 'campingBox',
  'coffee-table': 'table',
  desk: 'table',
  'kids-desk': 'table',
  'dining-table': 'table',
  'wall-air-conditioner': 'wallAircon',
  'window-air-conditioner': 'windowAircon',
  freezer: 'fridgeOneDoor',
  'wine-cellar': 'wineCellar',
  'water-purifier': 'waterPurifier',
  'gas-range': 'gasRange',
  'electric-fan': 'electricFan',
  dehumidifier: 'dehumidifier',
  'robot-vacuum': 'robotVacuum',
  'cordless-vacuum': 'cordlessVacuum',
  'shoe-cabinet': 'wardrobe',
  'display-cabinet': 'displayCabinet',
  'bunk-bed': 'bunkBed',
  'stone-bed': 'stoneBed',
  'dining-bench': 'table',
  recliner: 'recliner',
  'desk-drawer-unit': 'drawers',
  trolley: 'trolley',
  'folding-mattress': 'foldingMattress',
  'floor-lamp': 'floorLamp',
  rug: 'rug',
  'cat-tower': 'catTower',
  crock: 'crock',
  'golf-bag': 'golfBag',
  'recycling-bin': 'recyclingBin',
  'bedding-bundle': 'beddingBundle',
  'side-table': 'table',
  'kitchen-island': 'kitchenCabinet',
  'display-table': 'table',
  'console-table': 'table',
  'storage-cabinet': 'kitchenCabinet',
  'slim-cabinet': 'slimCabinet',
  'wall-shelf': 'wallShelf',
  'storage-bench': 'storageBench',
  'shop-counter': 'kitchenCabinet',
  'display-rack': 'openShelf',
  showcase: 'displayCabinet',
  'bar-stool': 'barStool',
  heater: 'heater',
  'projector-screen': 'projectorScreen',
  speaker: 'speaker',
  printer: 'printer',
  'picture-frame': 'mirror',
  'window-blind': 'rug',
  partition: 'partition',
  'trash-bin': 'trashBin',
  'instrument-case': 'instrumentCase',
  'pet-house': 'petHouse',
};

/** 모양이 같은 대표 품목. 이름으로 모양을 고른 짐의 재질을 정할 때 쓴다. */
export function findItemIdByShape(shape: ItemShape): string | undefined {
  return Object.keys(SHAPE_BY_ITEM_ID).find(
    itemId => SHAPE_BY_ITEM_ID[itemId] === shape
  );
}

/** 같은 품목이라도 규격마다 생김새가 다른 경우. 없으면 품목의 모양을 쓴다. */
const SHAPE_BY_VARIANT_ID: Record<string, ItemShape> = {
  'refrigerator-lg-832': 'fridgeSideBySide',
  'refrigerator-samsung-852': 'fridgeSideBySide',
  'refrigerator-lg-333': 'fridgeTwoDoor',
  'refrigerator-samsung-409': 'fridgeOneDoor',
  'refrigerator-smeg-270': 'fridgeOneDoor',
  'kimchi-refrigerator-stand': 'kimchiFridge',
  'sofa-jakomo-benny': 'sofaHeadrest',
  'sofa-jakomo-bros': 'sofaHeadrest',
  'sofa-jakomo-basto': 'sofaHeadrest',
  'sofa-jakomo-flex': 'sofaHeadrest',
  'sofa-hanssem-emma-4': 'sofaHeadrest',
  'sofa-hanssem-emma-3': 'sofaHeadrest',
  'sofa-livart-moreseat-4': 'sofaHeadrest',
  'sofa-livart-moreseat-3': 'sofaHeadrest',
  'sofa-essa-breathe': 'sofaSlimLeg',
  'sofa-essa-oahu': 'sofaSlimLeg',
  'sofa-essa-trium': 'sofaSlimLeg',
  'sofa-iloom-vancouver-4': 'sofaSlimLeg',
  'sofa-iloom-vancouver-3': 'sofaSlimLeg',
  'sofa-livart-arbe-3': 'sofaSlimLeg',
  'sofa-essa-bark': 'sofaLow',
  'sofa-essa-havana': 'sofaLow',
  'sofa-essa-cortina': 'sofaLow',
  'sofa-livart-pleats-4': 'sofaLow',
  'sofa-livart-camoa-4': 'sofaLow',
  'tv-65-lg-stand': 'tvOnStand',
  'tv-77-lg-stand': 'tvOnStand',
  'tv-27-samsung-moving': 'tvOnWheels',
  'tv-stand-iloom-rota': 'openTvStand',
  'air-purifier-lg-360-m7': 'purifierTower',
  'air-purifier-lg-360-hit': 'purifierRound',
  'bed-frame-hanssem-poem-qk': 'hotelBed',
  'bed-frame-hanssem-poem-ss': 'hotelBed',
  'desk-iloom-roy-set-5': 'deskWithShelf',
  'desk-iloom-roy-set-6': 'deskWithShelf',
  'desk-iloom-linkie-set-4': 'deskWithShelf',
  'desk-livart-rudi-set': 'deskWithShelf',
  'office-chair-sidiz-t50': 'headrestChair',
  'office-chair-sidiz-t80': 'headrestChair',
  'office-chair-sidiz-t20': 'headrestChair',
  'bookcase-hanssem-sam-5': 'cubeShelf',
  'closet-iloom-taylor-drawer-2': 'closetTwoDrawers',
  'closet-iloom-taylor-drawer-3': 'closetThreeDrawers',
  'refrigerator-samsung-rs84': 'fridgeSideBySide',
  'kimchi-refrigerator-lg-z386': 'kimchiFridge',
  'kimchi-refrigerator-lg-z330': 'kimchiFridge',
  'kimchi-refrigerator-dimchae-221': 'kimchiChest',
  'kimchi-refrigerator-dimchae-200': 'kimchiChest',
  'kimchi-refrigerator-dimchae-153': 'kimchiChest',
  'kimchi-refrigerator-dimchae-120': 'kimchiChest',
  'dining-table-iloom-morini': 'slantLegTable',
  'washing-machine-samsung-top-load': 'topLoadWasher',
  'box-small': 'carton',
  'box-medium': 'carton',
  'box-large': 'carton',
  'box-extra-large': 'carton',
  'danpla-small': 'danplaBox',
  'danpla-medium': 'danplaBox',
  'danpla-large': 'danplaBox',
  'danpla-clothes': 'danplaBox',
  'danpla-daiso': 'danplaBox',
  'crate-small': 'plasticCrate',
  'crate-medium': 'plasticCrate',
  'crate-large': 'plasticCrate',
  'crate-extra-large': 'plasticCrate',
  'living-box-65': 'livingBox',
  'living-box-130': 'livingBox',
};

/** 앞에 있는 규칙이 우선한다. ‘소파 테이블’은 소파가 아니라 테이블이다. */
const SHAPE_RULES: [ItemShape, RegExp][] = [
  ['chair', /의자|chair/i],
  ['drawers', /서랍|협탁|거실장|화장대|수납|drawer|nightstand|tv-stand/i],
  ['table', /테이블|식탁|책상|table|desk(?!top)/i],
  ['sofa', /소파|sofa/i],
  ['mattress', /매트리스|mattress/i],
  ['bed', /침대|\bbed\b/i],
  ['wardrobe', /장롱|옷장|의류관리기|wardrobe|closet/i],
  ['bookshelf', /책장|선반|bookshel|bookcase|\bshel/i],
  ['fridge', /냉장고|fridge|refrigerator/i],
  ['washer', /세탁|건조기|식기세척|washer|dryer/i],
  ['mirror', /거울|mirror/i],
  ['tv', /티비|텔레비전|모니터|\btv\b|monitor/i],
  ['clothesRack', /행거/],
  ['dryingRack', /건조대/],
  ['stroller', /유모차|stroller/i],
  ['exerciseBike', /실내\s*자전거/],
  ['bicycle', /자전거|bicycle/i],
  ['treadmill', /러닝\s*머신|treadmill/i],
  ['piano', /피아노|piano/i],
  ['flowerPot', /화분/],
  ['suitcase', /캐리어|suitcase/i],
  ['campingBox', /캠핑\s*박스/],
  ['carton', /박스|상자|\bbox\b/i],
];

/** 품목 모양을 고르는 유일한 곳. 나중에 모델로 바꿀 때도 여기서 고른다. */
export function pickItemShape(
  unit: Pick<TransportUnit, 'itemId' | 'variantId' | 'label'>
): ItemShape {
  const byId =
    (unit.variantId && SHAPE_BY_VARIANT_ID[unit.variantId]) ||
    (unit.itemId && SHAPE_BY_ITEM_ID[unit.itemId]);
  if (byId) return byId;
  const text = `${unit.itemId ?? ''} ${unit.label}`;
  return SHAPE_RULES.find(([, pattern]) => pattern.test(text))?.[0] ?? 'crate';
}
