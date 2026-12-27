import type { VehicleSpec } from '../../domain/types.ts';

export type TruckTone =
  | 'body'
  | 'accent'
  | 'chassis'
  | 'dark'
  | 'glass'
  | 'metal'
  | 'lamp'
  | 'amber'
  | 'red'
  | 'tire';

type Point = readonly [number, number];
/** 세 번째 값은 모서리를 둥글리는 반지름이다. */
type ProfilePoint = readonly [number, number, number?];
type Range = readonly [number, number];

/** 옆모습 (x, z)를 폭 방향 y로 늘린 입체. 적재함 좌표(mm)를 쓴다. */
export interface TruckPart {
  tone: TruckTone;
  profile: Point[];
  y: Range;
  /** 양옆 모서리를 폭 방향 `depth`, 안쪽 `inset`만큼 깎는다. */
  bevel?: { depth: number; inset: number };
}

export interface TruckWheel {
  x: number;
  y: number;
  z: number;
  radius: number;
  width: number;
}

export interface TruckShape {
  /** 적재함 바닥에서 지면까지의 높이. */
  bedMm: number;
  /** 범퍼 앞면부터 캡 뒷면까지. 지붕 위 스포일러를 포함한다. */
  cab: { x: Range; y: Range; z: Range };
  wheels: TruckWheel[];
  /** 캡, 차대, 등화류. 벽을 숨겨도 보인다. */
  body: TruckPart[];
  /** 적재함 바깥의 기둥과 레일. 벽을 숨기면 함께 숨긴다. */
  shell: TruckPart[];
}

interface CabContext {
  /** 캡 폭. y는 캡 왼쪽 면이 0이다. */
  width: number;
  design: TruckDesign;
}

/**
 * 치수는 mm다. 캡 좌표는 범퍼 앞면에서 뒤로 u, 지면에서 위로 h를 쓴다.
 * 제원과 사진 출처는 `docs/specs/tools/moving-truck-data-sources.md`에 있다.
 */
interface TruckDesign {
  inner: { length: number; width: number };
  bed: number;
  cabWidth: number;
  cabLength: number;
  cabGap: number;
  sill: number;
  frontAxle: number;
  wheelbase: number;
  archRadius: number;
  front: { radius: number; width: number };
  rear: { radius: number; width: number };
  /** 벽과 레일 두께. */
  wall: number;
  /** 아래에서 위로 이어지는 앞면. 앞유리와 그릴이 이 선을 따라 붙는다. */
  face: ProfilePoint[];
  /** 지붕 앞에서 캡 뒤 아래까지. */
  roof: ProfilePoint[];
  spoiler: ProfilePoint[];
  spoilerInset: number;
  details: (context: CabContext) => TruckPart[];
  chassisDetails: (context: ChassisContext) => TruckPart[];
}

interface ChassisContext {
  length: number;
  width: number;
  bed: number;
  /** 앞바퀴 뒤와 뒷바퀴 앞 사이. */
  between: Range;
  rearAxle: number;
  rearRadius: number;
}

const CORNER_STEPS = 5;
const ARCH_STEPS = 14;
const SWEEP_STEPS = 12;

function roundCorners(points: readonly ProfilePoint[]): Point[] {
  return points.flatMap(([x, z, radius = 0], index) => {
    if (radius === 0) return [[x, z] as const];
    const toward = (other: ProfilePoint): Point => {
      const length = Math.hypot(other[0] - x, other[1] - z);
      const ratio = Math.min(radius, length * 0.48) / length;
      return [x + (other[0] - x) * ratio, z + (other[1] - z) * ratio];
    };
    const start = toward(points[(index + points.length - 1) % points.length]);
    const end = toward(points[(index + 1) % points.length]);
    return Array.from({ length: CORNER_STEPS + 1 }, (_, step): Point => {
      const t = step / CORNER_STEPS;
      const blend = (a: number, b: number, c: number) =>
        (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t ** 2 * c;
      return [blend(start[0], x, end[0]), blend(start[1], z, end[1])];
    });
  });
}

function arc(
  center: Point,
  radius: number,
  bottom: number,
  direction: 1 | -1 = 1
): Point[] {
  const start = Math.asin(Math.max((bottom - center[1]) / radius, -1));
  const points = Array.from({ length: ARCH_STEPS + 1 }, (_, step): Point => {
    const angle = start + ((Math.PI - 2 * start) * step) / ARCH_STEPS;
    return [
      center[0] + Math.cos(angle) * radius,
      center[1] + Math.sin(angle) * radius,
    ];
  });
  return direction === 1 ? points : points.reverse();
}

function box(
  tone: TruckTone,
  x: Range,
  y: Range,
  z: Range,
  bevel?: number
): TruckPart {
  return {
    tone,
    y,
    profile: roundCorners([
      [x[0], z[0], bevel],
      [x[0], z[1], bevel],
      [x[1], z[1], bevel],
      [x[1], z[0], bevel],
    ]),
    ...(bevel && { bevel: { depth: bevel * 0.6, inset: bevel * 0.4 } }),
  };
}

/** 폭의 가운데를 기준으로 좌우에 하나씩 만든다. */
function mirrored(part: TruckPart, width: number): TruckPart[] {
  return [part, { ...part, y: [width - part.y[1], width - part.y[0]] }];
}

function mirroredAll(parts: TruckPart[], width: number): TruckPart[] {
  return parts.flatMap(part => mirrored(part, width));
}

/** 캡 양옆에 얇게 붙는 창문, 띠, 문틈. */
function sidePlate(
  { width }: CabContext,
  tone: TruckTone,
  profile: readonly ProfilePoint[],
  out = 8
): TruckPart[] {
  return mirrored(
    { tone, profile: roundCorners(profile), y: [-out, 20] },
    width
  );
}

function faceAt(face: readonly ProfilePoint[], h: number): number {
  const index = face.findIndex((point, i) => i > 0 && point[1] >= h);
  const [u1, h1] = face[index < 0 ? face.length - 1 : index];
  const [u0, h0] = face[index < 0 ? face.length - 2 : index - 1];
  return u0 + ((u1 - u0) * (h - h0)) / (h1 - h0);
}

/** 앞면의 기울기를 따라 붙는 앞유리, 그릴, 전조등. */
function facePlate(
  { design: { face } }: CabContext,
  tone: TruckTone,
  [bottom, top]: Range,
  y: Range,
  out = 12
): TruckPart {
  const heights = [
    bottom,
    ...face.map(point => point[1]).filter(h => h > bottom && h < top),
    top,
  ];
  const at = (h: number, offset: number): Point => [
    faceAt(face, h) + offset,
    h,
  ];
  return {
    tone,
    y,
    profile: [
      ...heights.map(h => at(h, -out)),
      ...heights.reverse().map(h => at(h, 45)),
    ],
  };
}

/** 바깥쪽이 위로 치켜 올라간 전조등. 좁은 띠를 이어 비스듬한 윗선을 만든다. */
function sweptPlate(
  context: CabContext,
  tone: TruckTone,
  [bottom, innerTop, outerTop]: readonly [number, number, number],
  [outer, inner]: Range,
  out: number
): TruckPart[] {
  const step = (inner - outer) / SWEEP_STEPS;
  return Array.from({ length: SWEEP_STEPS }, (_, index) => {
    const ratio = (index + 0.5) / SWEEP_STEPS;
    const top = outerTop + (innerTop - outerTop) * ratio;
    const start = outer + step * index;
    return facePlate(context, tone, [bottom, top], [start, start + step], out);
  });
}

function mirrorArm(
  { width }: CabContext,
  u: number,
  [bottom, top]: Range,
  reach: number,
  glass: { depth: number; width: number; ranges: Range[] }
): TruckPart[] {
  return [
    box('dark', [u, u + 28], [-reach, 10], [top - 28, top]),
    box('dark', [u, u + 28], [-reach, 10], [bottom, bottom + 28]),
    box('dark', [u, u + 28], [-reach, -reach + 28], [bottom, top]),
    ...glass.ranges.map(z =>
      box(
        'dark',
        [u + 20, u + 20 + glass.depth],
        [-reach - glass.width * 0.5, -reach + glass.width * 0.5],
        z,
        40
      )
    ),
  ].flatMap(part => mirrored(part, width));
}

/** 현대 포터Ⅱ 내장탑차: 앞유리가 크게 누운 짧은 코와 작은 뒷바퀴. */
const LIGHT_TRUCK: TruckDesign = {
  inner: { length: 2790, width: 1610 },
  bed: 790,
  cabWidth: 1700,
  cabLength: 2150,
  cabGap: 90,
  sill: 400,
  frontAxle: 850,
  wheelbase: 2640,
  archRadius: 390,
  front: { radius: 327, width: 195 },
  rear: { radius: 281, width: 145 },
  wall: 35,
  face: [
    [70, 330, 40],
    [0, 420, 70],
    [10, 640, 80],
    [110, 920, 160],
    [330, 1120, 120],
    [860, 1850, 160],
  ],
  roof: [
    [1120, 1955, 160],
    [2000, 1970, 60],
    [2150, 1880, 90],
    [2150, 400],
  ],
  spoiler: [
    [960, 1880],
    [1130, 2080, 160],
    [1560, 2380, 260],
    [2150, 2440, 50],
    [2150, 1880],
  ],
  spoilerInset: 70,
  details: context => {
    const { width } = context;
    return [
      facePlate(context, 'glass', [1165, 1800], [95, width - 95]),
      ...sidePlate(context, 'glass', [
        [560, 1190, 30],
        [985, 1790, 60],
        [1430, 1800, 40],
        [1430, 1170, 40],
      ]),
      ...sidePlate(context, 'glass', [
        [1540, 1200, 40],
        [1540, 1790, 50],
        [1930, 1770, 90],
        [1990, 1240, 60],
      ]),
      ...sidePlate(
        context,
        'dark',
        [
          [1478, 470],
          [1478, 1850],
          [1490, 1850],
          [1490, 470],
        ],
        3
      ),
      ...sidePlate(
        context,
        'dark',
        [
          [1290, 1020, 15],
          [1290, 1075, 15],
          [1430, 1075, 15],
          [1430, 1020, 15],
        ],
        18
      ),
      ...sidePlate(
        context,
        'accent',
        [
          [1140, 760],
          [1230, 880],
          [2140, 880],
          [2140, 760],
        ],
        4
      ),
      // 코 끝의 얇은 그릴과 위로 치켜 올라간 전조등.
      facePlate(context, 'dark', [690, 800], [430, width - 430]),
      facePlate(context, 'metal', [735, 755], [450, width - 450], 20),
      ...mirroredAll(
        sweptPlate(context, 'dark', [655, 800, 960], [70, 440], 9),
        width
      ),
      ...mirroredAll(
        sweptPlate(context, 'lamp', [680, 770, 925], [105, 405], 18),
        width
      ),
      ...mirroredAll(
        sweptPlate(context, 'amber', [840, 905, 935], [78, 105], 18),
        width
      ),
      box('dark', [30, 460], [40, width - 40], [300, 370], 30),
      facePlate(context, 'dark', [410, 540], [330, width - 330], 10),
      ...mirrored(
        facePlate(context, 'lamp', [440, 510], [160, 280], 12),
        width
      ),
      ...mirrored(box('dark', [610, 660], [-70, 10], [1190, 1240]), width),
      ...mirrored(
        box('dark', [570, 670], [-200, -45], [1200, 1420], 40),
        width
      ),
    ];
  },
  chassisDetails: ({ width, bed, between }) => [
    // 연료탱크와 뒤쪽 발판.
    box(
      'dark',
      [between[0] + 60, between[0] + 560],
      [90, 380],
      [-bed + 260, -190],
      50
    ),
    ...mirrored(
      box(
        'amber',
        [between[0] + 250, between[0] + 330],
        [-40, 0],
        [-150, -115]
      ),
      width
    ),
  ],
};

/** 현대 마이티 내장탑차: 곧게 선 앞면, 검은 그릴 판, 팔이 달린 거울. */
const MEDIUM_TRUCK: TruckDesign = {
  inner: { length: 4300, width: 1850 },
  bed: 1030,
  cabWidth: 1960,
  cabLength: 2030,
  cabGap: 110,
  sill: 560,
  frontAxle: 1090,
  wheelbase: 3600,
  archRadius: 470,
  front: { radius: 376, width: 205 },
  rear: { radius: 376, width: 205 },
  wall: 45,
  face: [
    [30, 560],
    [25, 700],
    [40, 1130, 60],
    [85, 1250, 60],
    [330, 2110, 140],
  ],
  roof: [
    [520, 2300, 180],
    [1900, 2345, 60],
    [2030, 2240, 90],
    [2030, 560],
  ],
  spoiler: [
    [560, 2240],
    [650, 2480, 200],
    [1130, 2900, 380],
    [2030, 3050, 60],
    [2030, 2240],
  ],
  spoilerInset: 60,
  details: context => {
    const { width } = context;
    return [
      facePlate(context, 'glass', [1290, 2150], [85, width - 85]),
      // 앞유리 아래부터 전조등 사이까지 내려오는 검은 판과 크롬 줄.
      facePlate(context, 'dark', [820, 1235], [330, width - 330]),
      facePlate(context, 'dark', [1090, 1235], [110, width - 110]),
      ...[850, 930, 1010].map(h =>
        facePlate(context, 'metal', [h, h + 22], [350, width - 350], 24)
      ),
      ...mirrored(facePlate(context, 'dark', [740, 1090], [60, 325], 9), width),
      ...mirrored(
        facePlate(context, 'lamp', [860, 1050], [95, 290], 20),
        width
      ),
      ...mirrored(
        facePlate(context, 'amber', [765, 830], [95, 290], 20),
        width
      ),
      box('body', [-25, 330], [-10, width + 10], [400, 720], 70),
      box('dark', [-40, 40], [430, width - 430], [470, 610]),
      ...mirrored(box('lamp', [-38, 40], [170, 340], [510, 590]), width),
      ...sidePlate(context, 'glass', [
        [330, 1330, 40],
        [510, 2080, 80],
        [1180, 2090, 50],
        [1180, 1450, 60],
        [720, 1370, 120],
      ]),
      // 슈퍼캡 뒤쪽은 창 없이 눌린 판이다.
      ...sidePlate(
        context,
        'metal',
        [
          [1400, 1420, 50],
          [1400, 2090, 50],
          [1850, 2090, 50],
          [1850, 1420, 50],
        ],
        4
      ),
      ...sidePlate(
        context,
        'body',
        [
          [1418, 1438, 45],
          [1418, 2072, 45],
          [1832, 2072, 45],
          [1832, 1438, 45],
        ],
        7
      ),
      ...sidePlate(
        context,
        'dark',
        [
          [1262, 900],
          [1262, 2200],
          [1275, 2200],
          [1275, 900],
        ],
        3
      ),
      ...sidePlate(
        context,
        'dark',
        [
          [1050, 1180, 15],
          [1050, 1260, 15],
          [1210, 1260, 15],
          [1210, 1180, 15],
        ],
        18
      ),
      // 문을 비스듬히 가로지르는 세 줄 띠.
      ...[0, 170, 290].flatMap((start, index) =>
        sidePlate(
          context,
          'accent',
          [
            [430 + start, 1060],
            [640 + start, 1270],
            [640 + start + [120, 70, 40][index], 1270],
            [430 + start + [120, 70, 40][index], 1060],
          ],
          5
        )
      ),
      ...sidePlate(
        context,
        'amber',
        [
          [330, 890, 12],
          [330, 950, 12],
          [470, 950, 12],
          [470, 890, 12],
        ],
        16
      ),
      ...sidePlate(
        context,
        'dark',
        [
          [330, 400],
          [330, 560],
          [600, 560],
          [600, 400],
        ],
        4
      ),
      ...mirrorArm(context, 190, [1360, 2080], 190, {
        depth: 70,
        width: 190,
        ranges: [
          [1690, 2030],
          [1420, 1630],
        ],
      }),
    ];
  },
  chassisDetails: ({ width, bed, between }) => [
    box(
      'dark',
      [between[0] + 80, between[0] + 900],
      [60, 480],
      [-bed + 330, -210],
      70
    ),
    box(
      'metal',
      [between[0] + 80, between[0] + 620],
      [width - 480, width - 60],
      [-bed + 360, -230],
      110
    ),
    ...[0.22, 0.5, 0.78].flatMap(ratio => {
      const x = between[0] + (between[1] - between[0]) * ratio;
      return mirrored(box('amber', [x, x + 90], [-50, 0], [-175, -135]), width);
    }),
  ],
};

/** 현대 메가트럭: 높고 평평한 넓은 캡, 검은 차양, 발판과 측면 보호대. */
const HEAVY_TRUCK: TruckDesign = {
  inner: { length: 6200, width: 2240 },
  bed: 1150,
  cabWidth: 2340,
  cabLength: 2150,
  cabGap: 150,
  sill: 760,
  frontAxle: 1370,
  wheelbase: 4900,
  archRadius: 545,
  front: { radius: 419, width: 245 },
  rear: { radius: 419, width: 245 },
  wall: 55,
  face: [
    [30, 760],
    [20, 1000],
    [30, 1480, 60],
    [70, 1600, 60],
    [190, 2480, 120],
  ],
  roof: [
    [330, 2700, 170],
    [2030, 2760, 60],
    [2150, 2660, 80],
    [2150, 760],
  ],
  spoiler: [
    [1150, 2680],
    [1230, 2850, 120],
    [1620, 3300, 260],
    [2150, 3420, 50],
    [2150, 2680],
  ],
  spoilerInset: 330,
  details: context => {
    const { width, design } = context;
    const arch: Point = [design.frontAxle, design.front.radius];
    return [
      facePlate(context, 'glass', [1640, 2470], [90, width - 90]),
      // 지붕 앞으로 튀어나온 차양과 표시등.
      {
        tone: 'dark',
        y: [40, width - 40],
        bevel: { depth: 60, inset: 25 },
        profile: roundCorners([
          [60, 2490, 25],
          [130, 2690, 60],
          [420, 2770, 25],
          [420, 2670],
          [240, 2560],
        ]),
      },
      ...[0.12, 0.88].map(ratio =>
        box(
          'amber',
          [330, 420],
          [width * ratio - 70, width * ratio + 70],
          [2740, 2795]
        )
      ),
      // 크롬 테를 두른 위아래 두 칸 그릴.
      facePlate(context, 'metal', [1290, 1450], [560, width - 560]),
      facePlate(context, 'dark', [1312, 1428], [585, width - 585], 20),
      facePlate(context, 'metal', [860, 1230], [560, width - 560]),
      ...[885, 970, 1055, 1140].map(h =>
        facePlate(context, 'dark', [h, h + 66], [585, width - 585], 20)
      ),
      ...mirrored(
        facePlate(context, 'metal', [830, 1150], [90, 520], 10),
        width
      ),
      ...mirrored(
        facePlate(context, 'lamp', [855, 1125], [190, 495], 22),
        width
      ),
      ...mirrored(
        facePlate(context, 'amber', [855, 1125], [105, 180], 22),
        width
      ),
      box('body', [-30, 420], [-15, width + 15], [430, 830], 80),
      box('dark', [-45, 40], [560, width - 560], [540, 690]),
      ...mirrored(box('lamp', [-42, 40], [190, 420], [560, 660]), width),
      ...sidePlate(context, 'glass', [
        [270, 1660, 40],
        [380, 2440, 60],
        [1190, 2470, 50],
        [1190, 1700, 60],
        [760, 1660, 80],
      ]),
      ...sidePlate(context, 'glass', [
        [1470, 1780, 50],
        [1470, 2470, 50],
        [1760, 2470, 50],
        [1760, 1780, 50],
      ]),
      ...[250, 1330].flatMap(u =>
        sidePlate(
          context,
          'dark',
          [
            [u, u === 250 ? 900 : 1010],
            [u, 2560],
            [u + 13, 2560],
            [u + 13, u === 250 ? 900 : 1010],
          ],
          3
        )
      ),
      ...sidePlate(
        context,
        'dark',
        [
          [1090, 1430, 15],
          [1090, 1530, 15],
          [1270, 1530, 15],
          [1270, 1430, 15],
        ],
        18
      ),
      ...sidePlate(
        context,
        'accent',
        [
          [330, 1180],
          [480, 1360],
          [2140, 1360],
          [2140, 1250],
          [900, 1250],
          [840, 1180],
        ],
        5
      ),
      // 검은 바퀴 덮개와 앞바퀴 앞의 두 단 발판.
      ...mirrored(
        {
          tone: 'dark',
          y: [-35, 160],
          profile: [
            ...arc(arch, design.archRadius + 70, 640),
            ...arc(arch, design.archRadius - 10, 640, -1),
          ],
        },
        width
      ),
      ...mirrored(box('dark', [420, 780], [0, 260], [430, 780]), width),
      ...[470, 650].flatMap(h =>
        mirrored(box('metal', [430, 770], [-25, 200], [h, h + 40]), width)
      ),
      ...mirrorArm(context, 90, [1700, 2540], 230, {
        depth: 90,
        width: 250,
        ranges: [
          [2070, 2500],
          [1760, 2010],
        ],
      }),
    ];
  },
  chassisDetails: ({ width, bed, between, rearAxle, rearRadius }) => [
    box(
      'metal',
      [between[0] + 60, between[0] + 1000],
      [130, 620],
      [-bed + 380, -240],
      130
    ),
    box(
      'dark',
      [between[0] + 60, between[0] + 800],
      [width - 600, width - 130],
      [-bed + 400, -240],
      50
    ),
    // 바퀴 사이로 사람이 빨려 들어가지 않게 막는 두 줄 보호대.
    ...[-bed + 430, -bed + 640].flatMap(z =>
      mirrored(
        box('metal', [between[0], between[1]], [0, 35], [z, z + 110]),
        width
      )
    ),
    ...[0.08, 0.5, 0.92].flatMap(ratio => {
      const x = between[0] + (between[1] - between[0]) * ratio;
      return mirrored(
        box('dark', [x, x + 50], [35, 75], [-bed + 430, -150]),
        width
      );
    }),
    ...[0.1, 0.37, 0.64, 0.9].flatMap(ratio => {
      const x = between[0] + (between[1] - between[0]) * ratio;
      return mirrored(
        box('amber', [x, x + 100], [-55, 0], [-190, -145]),
        width
      );
    }),
    // 뒷바퀴 위 흙받이.
    ...mirrored(
      {
        tone: 'dark',
        y: [10, 520],
        profile: [
          ...arc([rearAxle, -bed + rearRadius], rearRadius + 75, -bed + 560),
          ...arc(
            [rearAxle, -bed + rearRadius],
            rearRadius + 50,
            -bed + 560,
            -1
          ),
        ],
      } satisfies TruckPart,
      width
    ),
  ],
};

const DESIGNS: Record<string, TruckDesign> = {
  'box-truck-1t': LIGHT_TRUCK,
  'box-truck-2-5t': MEDIUM_TRUCK,
  'box-truck-5t': HEAVY_TRUCK,
};

/** 등록하지 않은 차량은 적재함 폭이 가까운 등급의 모습으로 그린다. */
function pickDesign(vehicle: VehicleSpec): TruckDesign {
  const byWidth = Object.values(DESIGNS).sort(
    (a, b) =>
      Math.abs(a.inner.width - vehicle.innerMm.width) -
      Math.abs(b.inner.width - vehicle.innerMm.width)
  );
  return DESIGNS[vehicle.id] ?? byWidth[0];
}

function buildCab(design: TruckDesign, width: number): TruckPart[] {
  const arch: Point = [design.frontAxle, design.front.radius];
  const inner = width * 0.2;
  return [
    {
      tone: 'body',
      y: [0, width],
      bevel: { depth: width * 0.07, inset: 38 },
      profile: [
        ...roundCorners([...design.face, ...design.roof]),
        ...arc(arch, design.archRadius, design.sill),
      ],
    },
    {
      tone: 'body',
      y: [design.spoilerInset, width - design.spoilerInset],
      bevel: { depth: width * 0.09, inset: 70 },
      profile: roundCorners(design.spoiler),
    },
    // 바퀴집 안쪽을 막아 캡 아래로 반대편이 비치지 않게 한다.
    box(
      'dark',
      [180, design.cabLength - 40],
      [inner, width - inner],
      [design.front.radius, design.front.radius + design.archRadius + 40]
    ),
    ...design.details({ width, design }),
  ];
}

function buildChassis(design: TruckDesign, context: ChassisContext) {
  const { length, width, bed, rearAxle, rearRadius } = context;
  const railWidth = width * 0.05;
  const lampY: Range = [width * 0.03, width * 0.2];
  const end = length + design.wall;
  return [
    ...mirrored(
      box(
        'chassis',
        [-design.cabLength * 0.6, end - 60],
        [width * 0.28, width * 0.28 + railWidth],
        [-bed * 0.36, -95]
      ),
      width
    ),
    ...[0.04, 0.35, 0.7, 0.97].map(ratio =>
      box(
        'chassis',
        [length * ratio - 40, length * ratio + 40],
        [width * 0.04, width * 0.96],
        [-170, -95]
      )
    ),
    // 차축과 뒷바퀴 뒤 흙받이.
    box(
      'chassis',
      [rearAxle - 60, rearAxle + 60],
      [width * 0.2, width * 0.8],
      [-bed + rearRadius - 60, -bed + rearRadius + 60]
    ),
    ...mirrored(
      box(
        'dark',
        [rearAxle + rearRadius + 90, rearAxle + rearRadius + 105],
        [width * 0.02, width * 0.24],
        [-bed + 170, -100]
      ),
      width
    ),
    // 후미등과 충돌 방지 범퍼.
    box(
      'dark',
      [end - 110, end - 20],
      [width * 0.02, width * 0.98],
      [-bed * 0.6, -bed * 0.6 + 110]
    ),
    ...mirrored(
      box(
        'chassis',
        [end - 100, end - 60],
        [width * 0.28, width * 0.28 + railWidth],
        [-bed * 0.6, -95]
      ),
      width
    ),
    ...mirrored(
      box(
        'chassis',
        [end - 65, end - 40],
        [lampY[0] + 40, lampY[0] + 80],
        [-bed * 0.36, -60]
      ),
      width
    ),
    ...mirrored(
      box('dark', [end - 70, end - 5], lampY, [-bed * 0.36, -bed * 0.36 + 120]),
      width
    ),
    ...mirrored(
      box(
        'red',
        [end - 60, end + 6],
        [lampY[0] + 10, (lampY[0] + lampY[1]) / 2 + 40],
        [-bed * 0.36 + 12, -bed * 0.36 + 108]
      ),
      width
    ),
    ...mirrored(
      box(
        'amber',
        [end - 60, end + 6],
        [(lampY[0] + lampY[1]) / 2 + 50, lampY[1] - 10],
        [-bed * 0.36 + 12, -bed * 0.36 + 108]
      ),
      width
    ),
    ...design.chassisDetails(context),
  ];
}

/** 적재함 안쪽 치수를 침범하지 않게 모두 바깥에 둔다. */
function buildShell(vehicle: VehicleSpec, wall: number): TruckPart[] {
  const { length, width, height } = vehicle.innerMm;
  const post = wall * 1.6;
  const doorSide = (width - vehicle.doorMm.width) / 2;
  const top = height + wall;
  const outerX: Range = [-wall, length + wall];
  return [
    // 지붕 테두리와 앞쪽 기둥.
    ...mirrored(
      box('metal', outerX, [-wall, 0], [height - post * 0.5, top]),
      width
    ),
    box('metal', [-wall, 0], [0, width], [height - post * 0.5, top]),
    ...mirrored(
      box('metal', [-wall, post - wall], [-wall, 0], [0, height]),
      width
    ),
    // 뒷문틀.
    ...mirrored(
      box('metal', [length, length + wall], [-wall, doorSide], [0, height]),
      width
    ),
    box(
      'metal',
      [length, length + wall],
      [0, width],
      [vehicle.doorMm.height, top]
    ),
    ...[0.08, 0.5, 0.92].map(ratio =>
      box(
        'red',
        [length + wall, length + wall + 14],
        [width * ratio - 45, width * ratio + 45],
        [height - 20, height + 12]
      )
    ),
  ];
}

/** 적재함 아래를 두르는 색 띠. 벽을 숨겨도 남는다. */
function buildSkirt(vehicle: VehicleSpec, wall: number): TruckPart[] {
  const { length, width } = vehicle.innerMm;
  const z: Range = [-95, 0];
  return [
    ...mirrored(box('accent', [-wall, length + wall], [-wall, 0], z), width),
    box('accent', [-wall, 0], [0, width], z),
    box('accent', [length, length + wall], [0, width], z),
  ];
}

export function buildTruckShape(vehicle: VehicleSpec): TruckShape {
  const design = pickDesign(vehicle);
  const { length, width } = vehicle.innerMm;
  const { bed, wall, front, rear } = design;
  const cabWidth = (design.cabWidth * width) / design.inner.width;
  const cabY = (width - cabWidth) / 2;
  const cabFront = -(design.cabGap + design.cabLength);
  const frontAxle = cabFront + design.frontAxle;
  const rearAxle =
    ((frontAxle + design.wheelbase) * length) / design.inner.length;

  const place = (part: TruckPart): TruckPart => ({
    ...part,
    profile: part.profile.map(([u, h]) => [u + cabFront, h - bed]),
    y: [part.y[0] + cabY, part.y[1] + cabY],
  });
  const wheel = (
    x: number,
    outer: number,
    size: { radius: number; width: number }
  ): TruckWheel[] =>
    [outer + size.width / 2, width - outer - size.width / 2].map(y => ({
      x,
      y,
      z: -bed + size.radius,
      ...size,
    }));

  return {
    bedMm: bed,
    cab: {
      x: [cabFront, cabFront + design.cabLength],
      y: [cabY, cabY + cabWidth],
      z: [
        front.radius - bed,
        Math.max(...design.spoiler.map(point => point[1])) - bed,
      ],
    },
    wheels: [
      ...wheel(frontAxle, Math.max(cabY, 0) + 25, front),
      // 뒷바퀴는 세 등급 모두 한쪽에 두 개씩 겹친다.
      ...wheel(rearAxle, 15, rear),
      ...wheel(rearAxle, 15 + rear.width + 25, rear),
    ],
    body: [
      ...buildCab(design, cabWidth).map(place),
      ...buildSkirt(vehicle, wall),
      ...buildChassis(design, {
        length,
        width,
        bed,
        between: [
          Math.max(frontAxle + design.archRadius, 0) + 60,
          rearAxle - rear.radius - 110,
        ],
        rearAxle,
        rearRadius: rear.radius,
      }),
    ],
    shell: buildShell(vehicle, wall),
  };
}
