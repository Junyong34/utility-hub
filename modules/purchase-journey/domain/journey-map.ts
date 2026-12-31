/** 가로형 전체 지도에서 단계별 띠와 건물이 놓이는 자리. 가로 위치는 아래 목록의 열과 맞는다. */

export const MAP_WIDTH = 1072;
export const MAP_HEIGHT = 330;

/** 단계별 열 너비 비율. 그림 아래 목록도 같은 비율을 쓴다. */
const STAGE_WEIGHTS = [1, 1, 1.12, 1.5, 1, 1] as const;
const WEIGHT_SUM = STAGE_WEIGHTS.reduce((sum, weight) => sum + weight, 0);

/** 단계별 열의 가로 범위 */
export const STAGE_COLUMNS = STAGE_WEIGHTS.map((weight, index) => ({
  x:
    (STAGE_WEIGHTS.slice(0, index).reduce((sum, value) => sum + value, 0) /
      WEIGHT_SUM) *
    MAP_WIDTH,
  width: (weight / WEIGHT_SUM) * MAP_WIDTH,
}));
const STAGE_CENTERS = STAGE_COLUMNS.map(({ x, width }) => x + width / 2);

export const BAND_Y = 196;
const BAND_TIP_X = MAP_WIDTH - 24;
/** 단계별 띠 굵기의 절반. 나가는 돈의 크기를 단순하게 그린 예시다. */
const BAND_HALF_HEIGHTS = [8, 10, 27, 88, 31, 14] as const;
const BAND_HEAD_HALF_HEIGHT = 25;

export type MapPropKind =
  | 'calculator'
  | 'bank'
  | 'seller'
  | 'broker'
  | 'handover'
  | 'tax'
  | 'registration'
  | 'truck'
  | 'home';

export interface MapProp {
  id: string;
  kind: MapPropKind;
  label: string;
  stageIndex: number;
  x: number;
  y: number;
  size: number;
  labelY: number;
}

function mapProp(
  kind: MapPropKind,
  label: string,
  stageIndex: number,
  offsetX: number,
  labelOffset: number,
  size: number
): MapProp {
  return {
    id: `${kind}-${stageIndex}`,
    kind,
    label,
    stageIndex,
    x: STAGE_CENTERS[stageIndex] + offsetX,
    // 아이콘 아래쪽을 이름표 위에 맞춰 그림 크기가 달라도 간격을 유지한다.
    y: BAND_Y + labelOffset - 15 - size,
    size,
    labelY: BAND_Y + labelOffset,
  };
}

export const MAP_PROPS: readonly MapProp[] = [
  mapProp('calculator', '내 예산', 0, 0, 34, 116),
  mapProp('bank', '은행', 1, 0, 34, 110),
  mapProp('seller', '매도인', 2, -43, 20, 94),
  mapProp('broker', '중개사', 2, 44, 42, 91),
  mapProp('handover', '매도인', 3, -72, 15, 96),
  mapProp('tax', '세금', 3, 72, 10, 96),
  mapProp('registration', '등기', 3, 0, 66, 81),
  mapProp('truck', '이사업체', 4, 0, 31, 119),
  mapProp('home', '우리 집', 5, -6, 38, 142),
];

/** 은행에서 잔금으로, 보유에서 은행으로 잇는 점선과 그 설명의 위치 */
export const LOAN_ARC = {
  path: `M${STAGE_CENTERS[1] + 8} 104C${STAGE_CENTERS[1] + 30} 26 ${STAGE_CENTERS[3] - 160} 16 ${STAGE_CENTERS[3] - 20} 100`,
  noteX: STAGE_CENTERS[2] - 8,
  noteY: 20,
} as const;
export const RETURN_ARC = {
  path: `M${STAGE_CENTERS[5] - 6} 268C${STAGE_CENTERS[5] - 50} 338 ${STAGE_CENTERS[1] + 60} 338 ${STAGE_CENTERS[1]} 262`,
  noteX: STAGE_CENTERS[4] + 4,
  noteY: 281,
} as const;

function buildBandEdge(side: 1 | -1) {
  const points = [
    { x: 0, half: BAND_HALF_HEIGHTS[0] },
    ...STAGE_CENTERS.map((x, index) => ({ x, half: BAND_HALF_HEIGHTS[index] })),
    { x: BAND_TIP_X, half: BAND_HALF_HEIGHTS[BAND_HALF_HEIGHTS.length - 1] },
  ].map(({ x, half }) => ({ x: Math.round(x), y: BAND_Y + side * half }));
  if (side === 1) points.reverse();

  return points
    .map(({ x, y }, index) => {
      if (index === 0) return `${side === 1 ? 'L' : 'M'}${x} ${y}`;
      const previous = points[index - 1];
      const middle = (previous.x + x) / 2;
      return `C${middle} ${previous.y} ${middle} ${y} ${x} ${y}`;
    })
    .join('');
}

/** 예산에서 보유·대환까지 이어지는 화살표 모양 띠 */
export const BAND_PATH = [
  buildBandEdge(-1),
  `L${BAND_TIP_X} ${BAND_Y - BAND_HEAD_HALF_HEIGHT}`,
  `L${MAP_WIDTH} ${BAND_Y}`,
  `L${BAND_TIP_X} ${BAND_Y + BAND_HEAD_HALF_HEIGHT}`,
  buildBandEdge(1),
  'Z',
].join('');
