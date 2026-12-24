/**
 * 상세 스펙 7절의 가상 자료다. 실제 차량·품목 규격이 아니다.
 * 테스트와 커밋하지 않는 확인용 화면에서만 import한다.
 *
 * 결과의 `checksUsed`는 탐색 구현에 따라 달라지는 예시값이다.
 * 계산 결과와 비교할 때는 이 필드를 제외한다.
 */
import type {
  EstimateRequest,
  EstimateResult,
  InventoryDraft,
  ItemSize,
  MovingDataSet,
  Orientation,
  Placement,
  SourceRef,
  TransportUnit,
  VehicleCombination,
  VehicleSpec,
} from './types.ts';

const DATA_VERSION = 'fixture-1';
const ALGORITHM_VERSION = 'fixture-1';
const CHECK_BUDGET = 500_000;

const FIXTURE_SOURCE: SourceRef = {
  kind: 'operational',
  title: '상세 스펙 7절의 가상 자료',
  checkedOn: '2026-12-24',
};

const UPRIGHT: Orientation[] = ['wdh', 'dwh'];
const CUBE_SIZE: ItemSize = { widthMm: 1000, depthMm: 1000, heightMm: 1000 };
const BOX_SIZE: ItemSize = { widthMm: 1000, depthMm: 1000, heightMm: 500 };

export const FIXTURE_VEHICLE_A: VehicleSpec = {
  id: 'fixture-a',
  label: '가상 차량 A',
  classRank: 1,
  innerMm: { length: 2000, width: 1000, height: 1000 },
  doorMm: { width: 1000, height: 1000 },
  payloadGrams: 500_000,
  sources: [FIXTURE_SOURCE],
};

export const FIXTURE_VEHICLE_B: VehicleSpec = {
  id: 'fixture-b',
  label: '가상 차량 B',
  classRank: 2.5,
  innerMm: { length: 3000, width: 1000, height: 1000 },
  doorMm: { width: 1000, height: 1000 },
  payloadGrams: 800_000,
  sources: [FIXTURE_SOURCE],
};

export const FIXTURE_COMBINATION_A: VehicleCombination = {
  id: 'a',
  label: 'A 1대',
  vehicleIds: ['fixture-a'],
};

export const FIXTURE_COMBINATION_B: VehicleCombination = {
  id: 'b',
  label: 'B 1대',
  vehicleIds: ['fixture-b'],
};

/** T04에서 사용한다. */
export const FIXTURE_COMBINATION_AA: VehicleCombination = {
  id: 'a-a',
  label: 'A 2대',
  vehicleIds: ['fixture-a', 'fixture-a'],
};

/** T15와 두 대 결과에서 사용한다. */
export const FIXTURE_COMBINATION_AB: VehicleCombination = {
  id: 'a-b',
  label: 'A 1대 + B 1대',
  vehicleIds: ['fixture-a', 'fixture-b'],
};

export const FIXTURE_DATA: MovingDataSet = {
  version: DATA_VERSION,
  items: [
    {
      id: 'fixture-cube',
      name: '가상 정육면체',
      spaceId: 'living',
      requiresSpecialist: false,
      variants: [
        {
          id: 'fixture-cube-1000',
          label: '1,000mm',
          size: CUBE_SIZE,
          sizeBasis: 'packed',
          paddingMm: null,
          weightGrams: null,
          topLoad: { kind: 'unspecified' },
          orientations: UPRIGHT,
          parts: null,
          sources: [FIXTURE_SOURCE],
        },
      ],
    },
    {
      id: 'fixture-custom-only',
      name: '규격 미확인 품목',
      spaceId: 'etc',
      requiresSpecialist: false,
      variants: [],
    },
  ],
  boxPresets: [
    {
      id: 'fixture-box',
      label: '가상 대표 박스',
      size: BOX_SIZE,
      sizeBasis: 'packed',
      paddingMm: null,
      weightGrams: null,
      topLoad: { kind: 'unspecified' },
      orientations: UPRIGHT,
      parts: null,
      sources: [FIXTURE_SOURCE],
    },
  ],
  estimates: [
    {
      variantId: 'fixture-box',
      weight: { defaultGrams: 50_000, conservativeGrams: 60_000 },
      stacking: { maxLayers: 2, maxUnitWeightGrams: 60_000 },
      paddingMm: null,
      sources: [FIXTURE_SOURCE],
    },
  ],
  vehicles: [FIXTURE_VEHICLE_A, FIXTURE_VEHICLE_B],
  combinations: [FIXTURE_COMBINATION_A, FIXTURE_COMBINATION_B],
};

// ---- T01: 정육면체 세 개, 첫 행에서 한 개 제외 ----

export const T01_DRAFT: InventoryDraft = {
  version: 2,
  dataVersion: DATA_VERSION,
  rows: [
    {
      id: 'row-1',
      kind: 'item',
      spaceId: 'living',
      itemId: 'fixture-cube',
      variantId: 'fixture-cube-1000',
      name: '가상 정육면체',
      size: CUBE_SIZE,
      sizeBasis: 'packed',
      paddingMm: null,
      quantity: 2,
      weightGrams: 150_000,
      topLoad: { kind: 'forbidden' },
      orientations: UPRIGHT,
      separateTransport: false,
      parts: null,
    },
    {
      id: 'row-2',
      kind: 'item',
      spaceId: 'main-bedroom',
      itemId: 'fixture-cube',
      variantId: 'fixture-cube-1000',
      name: '가상 정육면체',
      size: CUBE_SIZE,
      sizeBasis: 'packed',
      paddingMm: null,
      quantity: 1,
      weightGrams: 150_000,
      topLoad: { kind: 'forbidden' },
      orientations: UPRIGHT,
      separateTransport: false,
      parts: null,
    },
  ],
  boxState: 'none',
  unmeasured: [],
  excludedByRowId: { 'row-1': 1 },
  pinnedCombinationId: null,
};

function cubeUnit(id: string, rowId: string): TransportUnit {
  return {
    id,
    rowId,
    partId: null,
    itemId: 'fixture-cube',
    variantId: 'fixture-cube-1000',
    label: '가상 정육면체',
    packedSize: CUBE_SIZE,
    padding: 'included',
    weight: { kind: 'known', grams: 150_000 },
    stacking: { kind: 'forbidden' },
    orientations: UPRIGHT,
    requiresSpecialist: false,
  };
}

export const T01_ORIGINAL_UNITS: TransportUnit[] = [
  cubeUnit('row-1:0:0', 'row-1'),
  cubeUnit('row-1:1:0', 'row-1'),
  cubeUnit('row-2:0:0', 'row-2'),
];

/** 제외할 때는 앞 순번을 남기고 뒤 순번부터 뺀다. */
export const T01_REDUCED_UNITS: TransportUnit[] = [
  cubeUnit('row-1:0:0', 'row-1'),
  cubeUnit('row-2:0:0', 'row-2'),
];

export const T01_REQUEST: EstimateRequest = {
  requestId: 1,
  dataVersion: DATA_VERSION,
  algorithmVersion: ALGORITHM_VERSION,
  plans: [
    {
      id: 'original',
      units: T01_ORIGINAL_UNITS,
      bundleWeightFloors: [],
      boxesUnknown: false,
    },
    {
      id: 'reduced',
      units: T01_REDUCED_UNITS,
      bundleWeightFloors: [],
      boxesUnknown: false,
    },
  ],
  vehicles: FIXTURE_DATA.vehicles,
  combinations: FIXTURE_DATA.combinations,
  checkBudget: CHECK_BUDGET,
};

function cubePlacement(unitId: string, xMm: number): Placement {
  return {
    unitId,
    xMm,
    yMm: 0,
    zMm: 0,
    orientation: 'wdh',
    extentMm: { x: 1000, y: 1000, z: 1000 },
  };
}

/** 원본은 B, 비교안은 A를 추천한다. */
export const T01_RESULT: EstimateResult = {
  requestId: 1,
  dataVersion: DATA_VERSION,
  algorithmVersion: ALGORITHM_VERSION,
  plans: [
    {
      id: 'original',
      totalVolumeMm3: 3_000_000_000,
      weight: { knownGrams: 450_000, estimatedGrams: 0, unknownCount: 0 },
      recommendation: {
        kind: 'recommended',
        combinationId: 'b',
        confidence: 'confirmed',
        smallerCombinationsChecked: true,
        singleVehicleAlternativeId: null,
      },
      combinations: [
        {
          combinationId: 'a',
          status: 'rejected',
          loads: [],
          unplaced: [
            { unitId: 'row-1:0:0', reason: 'rejected' },
            { unitId: 'row-1:1:0', reason: 'rejected' },
            { unitId: 'row-2:0:0', reason: 'rejected' },
          ],
          rejections: [
            {
              kind: 'volume',
              actualMm3: 3_000_000_000,
              limitMm3: 2_000_000_000,
            },
          ],
          checksUsed: 0,
        },
        {
          combinationId: 'b',
          status: 'fit',
          loads: [
            {
              slot: 0,
              vehicleId: 'fixture-b',
              placements: [
                cubePlacement('row-1:0:0', 0),
                cubePlacement('row-1:1:0', 1000),
                cubePlacement('row-2:0:0', 2000),
              ],
              usedVolumeMm3: 3_000_000_000,
              weight: {
                knownGrams: 450_000,
                estimatedGrams: 0,
                unknownCount: 0,
              },
            },
          ],
          unplaced: [],
          rejections: [],
          checksUsed: 3,
        },
      ],
      conservative: null,
      estimatedRowIds: [],
      warnings: [],
    },
    {
      id: 'reduced',
      totalVolumeMm3: 2_000_000_000,
      weight: { knownGrams: 300_000, estimatedGrams: 0, unknownCount: 0 },
      recommendation: {
        kind: 'recommended',
        combinationId: 'a',
        confidence: 'confirmed',
        smallerCombinationsChecked: true,
        singleVehicleAlternativeId: null,
      },
      combinations: [
        {
          combinationId: 'a',
          status: 'fit',
          loads: [
            {
              slot: 0,
              vehicleId: 'fixture-a',
              placements: [
                cubePlacement('row-1:0:0', 0),
                cubePlacement('row-2:0:0', 1000),
              ],
              usedVolumeMm3: 2_000_000_000,
              weight: {
                knownGrams: 300_000,
                estimatedGrams: 0,
                unknownCount: 0,
              },
            },
          ],
          unplaced: [],
          rejections: [],
          checksUsed: 2,
        },
        {
          combinationId: 'b',
          status: 'fit',
          loads: [
            {
              slot: 0,
              vehicleId: 'fixture-b',
              placements: [
                cubePlacement('row-1:0:0', 0),
                cubePlacement('row-2:0:0', 1000),
              ],
              usedVolumeMm3: 2_000_000_000,
              weight: {
                knownGrams: 300_000,
                estimatedGrams: 0,
                unknownCount: 0,
              },
            },
          ],
          unplaced: [],
          rejections: [],
          checksUsed: 2,
        },
      ],
      conservative: null,
      estimatedRowIds: [],
      warnings: [],
    },
  ],
};

// ---- T13: 추정값을 쓰는 대표 박스 세 개 ----

export const T13_DRAFT: InventoryDraft = {
  version: 2,
  dataVersion: DATA_VERSION,
  rows: [
    {
      id: 'box-1',
      kind: 'box',
      spaceId: 'etc',
      itemId: null,
      variantId: 'fixture-box',
      name: '가상 대표 박스',
      size: BOX_SIZE,
      sizeBasis: 'packed',
      paddingMm: null,
      quantity: 3,
      weightGrams: null,
      topLoad: { kind: 'unspecified' },
      orientations: UPRIGHT,
      separateTransport: false,
      parts: null,
    },
  ],
  boxState: 'entered',
  unmeasured: [],
  excludedByRowId: {},
  pinnedCombinationId: null,
};

export const T13_UNITS: TransportUnit[] = [0, 1, 2].map(index => ({
  id: `box-1:${index}:0`,
  rowId: 'box-1',
  partId: null,
  itemId: null,
  variantId: 'fixture-box',
  label: '가상 대표 박스',
  packedSize: BOX_SIZE,
  padding: 'included',
  weight: { kind: 'estimated', grams: 50_000, conservativeGrams: 60_000 },
  stacking: {
    kind: 'estimated-layers',
    groupId: 'fixture-box',
    maxLayers: 2,
    maxUnitWeightGrams: 60_000,
  },
  orientations: UPRIGHT,
  requiresSpecialist: false,
}));

export const T13_REQUEST: EstimateRequest = {
  requestId: 13,
  dataVersion: DATA_VERSION,
  algorithmVersion: ALGORITHM_VERSION,
  plans: [
    {
      id: 'original',
      units: T13_UNITS,
      bundleWeightFloors: [],
      boxesUnknown: false,
    },
  ],
  vehicles: FIXTURE_DATA.vehicles,
  combinations: FIXTURE_DATA.combinations,
  checkBudget: CHECK_BUDGET,
};

// ---- 두 대: 눕힌 수납장과 미배치 상자가 있는 결과 ----

const SMALL_CUBE_SIZE: ItemSize = {
  widthMm: 900,
  depthMm: 900,
  heightMm: 900,
};

/** 높이 1,800mm여서 눕혀야만 문을 지난다. */
const CABINET_UNIT: TransportUnit = {
  id: 'cabinet:0:0',
  rowId: 'cabinet',
  partId: null,
  itemId: null,
  label: '가상 수납장',
  packedSize: { widthMm: 900, depthMm: 800, heightMm: 1800 },
  padding: 'included',
  weight: { kind: 'known', grams: 60_000 },
  stacking: { kind: 'forbidden' },
  orientations: ['hwd'],
  requiresSpecialist: false,
};

export const TWO_VEHICLE_UNITS: TransportUnit[] = [
  CABINET_UNIT,
  ...[0, 1, 2, 3].map(
    (index): TransportUnit => ({
      id: `crate:${index}:0`,
      rowId: 'crate',
      partId: null,
      itemId: null,
      label: '가상 상자',
      packedSize: SMALL_CUBE_SIZE,
      padding: 'included',
      weight: { kind: 'known', grams: 150_000 },
      stacking: { kind: 'forbidden' },
      orientations: UPRIGHT,
      requiresSpecialist: false,
    })
  ),
];

export const TWO_VEHICLE_REQUEST: EstimateRequest = {
  requestId: 2,
  dataVersion: DATA_VERSION,
  algorithmVersion: ALGORITHM_VERSION,
  plans: [
    {
      id: 'original',
      units: TWO_VEHICLE_UNITS,
      bundleWeightFloors: [],
      boxesUnknown: false,
    },
  ],
  vehicles: FIXTURE_DATA.vehicles,
  combinations: [
    FIXTURE_COMBINATION_A,
    FIXTURE_COMBINATION_B,
    FIXTURE_COMBINATION_AB,
  ],
  checkBudget: CHECK_BUDGET,
};

const ALL_TWO_VEHICLE_UNITS_REJECTED = TWO_VEHICLE_UNITS.map(unit => ({
  unitId: unit.id,
  reason: 'rejected' as const,
}));

function cratePlacement(unitId: string, xMm: number): Placement {
  return {
    unitId,
    xMm,
    yMm: 0,
    zMm: 0,
    orientation: 'wdh',
    extentMm: { x: 900, y: 900, z: 900 },
  };
}

/** 추천은 없고 A+B를 남은 짐 확인용으로 보여준다. */
export const TWO_VEHICLE_RESULT: EstimateResult = {
  requestId: 2,
  dataVersion: DATA_VERSION,
  algorithmVersion: ALGORITHM_VERSION,
  plans: [
    {
      id: 'original',
      totalVolumeMm3: 4_212_000_000,
      weight: { knownGrams: 660_000, estimatedGrams: 0, unknownCount: 0 },
      recommendation: {
        kind: 'none',
        reason: 'no-fit',
        closestCombinationId: 'a-b',
      },
      combinations: [
        {
          combinationId: 'a',
          status: 'rejected',
          loads: [],
          unplaced: ALL_TWO_VEHICLE_UNITS_REJECTED,
          rejections: [
            {
              kind: 'volume',
              actualMm3: 4_212_000_000,
              limitMm3: 2_000_000_000,
            },
            {
              kind: 'weight',
              actualGrams: 660_000,
              limitGrams: 500_000,
              causedByEstimate: false,
            },
          ],
          checksUsed: 0,
        },
        {
          combinationId: 'b',
          status: 'rejected',
          loads: [],
          unplaced: ALL_TWO_VEHICLE_UNITS_REJECTED,
          rejections: [
            {
              kind: 'volume',
              actualMm3: 4_212_000_000,
              limitMm3: 3_000_000_000,
            },
          ],
          checksUsed: 0,
        },
        {
          combinationId: 'a-b',
          status: 'not-fit',
          loads: [
            {
              slot: 0,
              vehicleId: 'fixture-a',
              placements: [
                cratePlacement('crate:1:0', 0),
                cratePlacement('crate:2:0', 900),
              ],
              usedVolumeMm3: 1_458_000_000,
              weight: {
                knownGrams: 300_000,
                estimatedGrams: 0,
                unknownCount: 0,
              },
            },
            {
              slot: 1,
              vehicleId: 'fixture-b',
              placements: [
                {
                  unitId: 'cabinet:0:0',
                  xMm: 0,
                  yMm: 0,
                  zMm: 0,
                  orientation: 'hwd',
                  extentMm: { x: 1800, y: 900, z: 800 },
                },
                cratePlacement('crate:0:0', 1800),
              ],
              usedVolumeMm3: 2_025_000_000,
              weight: {
                knownGrams: 210_000,
                estimatedGrams: 0,
                unknownCount: 0,
              },
            },
          ],
          unplaced: [{ unitId: 'crate:3:0', reason: 'not-placed' }],
          rejections: [],
          checksUsed: 24,
        },
      ],
      conservative: null,
      estimatedRowIds: [],
      warnings: [],
    },
  ],
};
