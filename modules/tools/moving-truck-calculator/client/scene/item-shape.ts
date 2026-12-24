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

/** 잎 한 장. 가운데에서 솟았다가 바깥으로 휘어 내려온다. */
function leaf(size: ShapeSize, base: number, rise: number, reach: number) {
  const at = (z: number) => base + (1 - base) * z;
  const half = 0.09;
  const x: Range = [0.5 - half, 0.5 + half];
  const bend: Range = [0.5 - reach * 0.55, at(rise)];
  return [
    ...slant(size, x, [0.38, at(0)], bend, 28),
    ...slant(size, x, bend, [0.5 - reach, at(rise * 0.62)], 28),
  ];
}

/** 화분에서 잎이 네 방향으로 두 겹 휘어 나온다. */
function flowerPot(size: ShapeSize): ShapePart[] {
  const { widthMm, depthMm, heightMm } = size;
  const pot = Math.min(320 / heightMm, 0.4);
  const rim = pot * 0.18;
  const turned = { ...size, widthMm: depthMm, depthMm: widthMm };
  const bothWays = (parts: ShapePart[]) =>
    parts.flatMap(({ min, max, tone }) => [
      part(min, max, tone),
      part([min[0], 1 - max[1], min[2]], [max[0], 1 - min[1], max[2]], tone),
    ]);
  const swap = ([x, y, z]: Ratio): Ratio => [y, x, z];
  return [
    part([0.24, 0.24, 0], [0.76, 0.76, pot - rim], 'dark'),
    part([0.18, 0.18, pot - rim], [0.82, 0.82, pot], 'dark'),
    ...bothWays(leaf(size, pot, 0.88, 0.5)),
    ...bothWays(leaf(turned, pot, 0.62, 0.5)).map(({ min, max }) =>
      part(swap(min), swap(max), 'light')
    ),
    part([0.42, 0.42, pot], [0.58, 0.58, 1]),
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
};

/** 같은 품목이라도 규격마다 생김새가 다른 경우. 없으면 품목의 모양을 쓴다. */
const SHAPE_BY_VARIANT_ID: Record<string, ItemShape> = {
  'refrigerator-lg-832': 'fridgeSideBySide',
  'refrigerator-samsung-852': 'fridgeSideBySide',
  'refrigerator-lg-333': 'fridgeTwoDoor',
  'refrigerator-samsung-409': 'fridgeOneDoor',
  'refrigerator-smeg-270': 'fridgeOneDoor',
  'kimchi-refrigerator-stand': 'kimchiFridge',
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
