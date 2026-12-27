# 00 공통 기반

[병렬 작업 안내](./README.md) · 선행 작업 · 다른 작업보다 먼저 끝낸다.

## 목표

01~06이 서로를 기다리지 않도록 **공통 타입, 가상 자료, 화면 연결 규칙**을 만든다. 계산이나 화면은 구현하지 않는다.

## 할 일

- [ ] 아래 두 코드 블록을 `domain/types.ts`와 `client/contracts.ts`로 옮긴다.
- [ ] `domain/test-fixtures.ts`에 스펙 7절의 가상 차량 A·B와 T01의 짐을 `MovingDataSet`, `InventoryDraft`, `EstimateRequest`로 만든다. T13의 대표 박스와 추정값도 넣는다.
- [ ] 같은 파일에 손으로 계산한 `EstimateResult` 두 개를 둔다. T01 원본·비교안 결과, 그리고 A+B 두 대에 미배치 짐과 눕힌 짐이 있는 결과다. 04와 05가 그대로 사용한다. 두 번째 결과의 수량·좌표·합계도 서로 맞아야 한다.
- [ ] `modules/calculator-session/domain/schema.ts`의 `CALCULATOR_TOOL_IDS`와 `CALCULATOR_TOOL_LABELS`에 `moving-truck-calculator`와 ‘3D 이삿짐 톤수 계산기’를 추가한다. 다른 동작은 바꾸지 않는다.
- [ ] 타입만을 위한 테스트는 만들지 않는다. 컴파일과 기존 세션 테스트로 확인한다.

## `domain/types.ts`

```ts
/** 길이는 정수 mm, 중량은 정수 g, 부피는 정수 mm³다. */
export type SpaceId =
  | 'living'
  | 'main-bedroom'
  | 'small-bedroom'
  | 'kids-room'
  | 'kitchen'
  | 'laundry'
  | 'balcony'
  | 'etc';

/** 사용자가 보는 가로·깊이·높이. */
export interface ItemSize {
  widthMm: number;
  depthMm: number;
  heightMm: number;
}

/**
 * 차량의 x(길이)·y(폭)·z(높이)에 놓이는 품목 축의 순서.
 * w=가로, d=깊이, h=높이. 처음 두 값이 세운 자세다.
 * 허용 방향 배열은 이 선언 순서를 따른다.
 */
export type Orientation = 'wdh' | 'dwh' | 'whd' | 'hwd' | 'dhw' | 'hdw';

export interface SourceRef {
  kind: 'measured' | 'manufacturer' | 'operational';
  title: string;
  url?: string;
  /** YYYY-MM-DD */
  checkedOn: string;
  note?: string;
}

// ---- 기준 데이터: 01이 채우고 02·03·04가 읽는다 ----

export type TopLoad =
  | { kind: 'unspecified' }
  | { kind: 'forbidden' }
  | { kind: 'max'; grams: number };

export interface ItemPart {
  id: string;
  label: string;
  size: ItemSize;
  sizeBasis: 'body' | 'packed';
  /** 축별 양쪽 합계. 모르면 null. */
  paddingMm: ItemSize | null;
  quantity: number;
  /** 포장 포함 한 개의 중량. 모르면 null. */
  weightGrams: number | null;
  topLoad: TopLoad;
  orientations: Orientation[];
}

export interface ItemVariant {
  id: string;
  label: string;
  size: ItemSize;
  sizeBasis: 'body' | 'packed';
  paddingMm: ItemSize | null;
  weightGrams: number | null;
  topLoad: TopLoad;
  orientations: Orientation[];
  /** 검증된 분해 묶음. 없으면 null. */
  parts: ItemPart[] | null;
  sources: SourceRef[];
}

export interface ItemDefinition {
  id: string;
  name: string;
  spaceId: SpaceId;
  requiresSpecialist: boolean;
  /** 비어 있으면 직접 입력으로 연다. */
  variants: ItemVariant[];
}

export interface EstimateRule {
  variantId: string;
  weight: { defaultGrams: number; conservativeGrams: number } | null;
  /** 대표 박스에만 쓴다. */
  stacking: { maxLayers: number; maxUnitWeightGrams: number } | null;
  paddingMm: ItemSize | null;
  sources: SourceRef[];
}

export interface VehicleSpec {
  id: string;
  label: string;
  /** 정렬에만 쓰는 등급 숫자. 예: 2.5 */
  classRank: number;
  innerMm: { length: number; width: number; height: number };
  doorMm: { width: number; height: number };
  payloadGrams: number;
  sources: SourceRef[];
  note?: string;
}

export interface VehicleCombination {
  id: string;
  label: string;
  /** 한 대 또는 두 대. 같은 차량 두 대면 같은 ID를 두 번 쓴다. */
  vehicleIds: string[];
}

export interface MovingDataSet {
  version: string;
  items: ItemDefinition[];
  boxPresets: ItemVariant[];
  estimates: EstimateRule[];
  vehicles: VehicleSpec[];
  /** 근거가 없는 차량을 쓰는 조합도 남긴다. 계산에서 평가 제외로 알린다. */
  combinations: VehicleCombination[];
}

// ---- 저장하는 입력: 04가 편집하고 02가 읽는다 ----

export interface InventoryRow {
  id: string;
  kind: 'item' | 'box';
  spaceId: SpaceId;
  /** 직접 입력이면 null. */
  itemId: string | null;
  /** 직접 입력이면 null. 추정값을 찾는 기준이다. */
  variantId: string | null;
  name: string;
  size: ItemSize;
  sizeBasis: 'body' | 'packed';
  paddingMm: ItemSize | null;
  quantity: number;
  /** 사용자가 입력한 포장 포함 한 개의 중량. 비었으면 null. */
  weightGrams: number | null;
  topLoad: TopLoad;
  orientations: Orientation[];
  separateTransport: boolean;
  /** null이면 분해하지 않는다. */
  parts: ItemPart[] | null;
}

export interface InventoryDraft {
  version: 1;
  dataVersion: string;
  rows: InventoryRow[];
  boxState: 'unknown' | 'none' | 'entered';
  /** 비교안에서 행별로 뺄 수량. */
  excludedByRowId: Record<string, number>;
  /** null이면 자동 추천. */
  pinnedCombinationId: string | null;
}

// ---- 운송 단위: 02가 만들고 03·04·05가 읽는다 ----

export type UnitWeight =
  | { kind: 'known'; grams: number }
  | { kind: 'estimated'; grams: number; conservativeGrams: number }
  | { kind: 'unknown' };

export type UnitStacking =
  | { kind: 'unknown' }
  | { kind: 'forbidden' }
  | { kind: 'max-load'; grams: number }
  | {
      kind: 'estimated-layers';
      /** 같은 값끼리만 쌓는다. */
      groupId: string;
      maxLayers: number;
      maxUnitWeightGrams: number;
    };

export interface TransportUnit {
  /** `${rowId}:${개체 순번}:${부품 순번 또는 0}` */
  id: string;
  rowId: string;
  /** 분해하지 않았으면 null. */
  partId: string | null;
  itemId: string | null;
  label: string;
  /** 포장 증가분을 반영한 크기. */
  packedSize: ItemSize;
  padding: 'included' | 'estimated' | 'missing';
  weight: UnitWeight;
  stacking: UnitStacking;
  orientations: Orientation[];
  requiresSpecialist: boolean;
}

export interface InventoryIssue {
  rowId: string;
  field: string;
  reason:
    | 'required'
    | 'invalid-number'
    | 'out-of-range'
    | 'quantity-limit'
    | 'duplicate-id';
}

/** 부품별 중량은 모르지만 묶음 총중량은 아는 경우의 전체 중량 하한. */
export interface BundleWeightFloor {
  unitIds: string[];
  grams: number;
}

export type InventoryResult =
  | {
      ok: true;
      units: TransportUnit[];
      bundleWeightFloors: BundleWeightFloor[];
      separateRowIds: string[];
      boxesUnknown: boolean;
    }
  | { ok: false; issues: InventoryIssue[] };

export type DraftParseResult =
  | { ok: true; draft: InventoryDraft }
  | { ok: false; reason: 'corrupt' | 'unsupported-version' };

// ---- 계산 요청과 결과: 03이 만들고 04·05가 읽는다 ----

export type PlanId = 'original' | 'reduced';

export interface PlanInput {
  id: PlanId;
  units: TransportUnit[];
  bundleWeightFloors: BundleWeightFloor[];
  boxesUnknown: boolean;
}

export interface EstimateRequest {
  requestId: number;
  dataVersion: string;
  algorithmVersion: string;
  /** 비교안이 없으면 original 하나다. */
  plans: PlanInput[];
  vehicles: VehicleSpec[];
  combinations: VehicleCombination[];
  /** 조합을 한 번 평가할 때 모든 시도를 합친 검사 횟수. */
  checkBudget: number;
}

export interface WeightSummary {
  knownGrams: number;
  estimatedGrams: number;
  unknownCount: number;
}

export interface Placement {
  unitId: string;
  /** 적재함 앞·왼쪽 바닥이 원점인 최소 모서리. */
  xMm: number;
  yMm: number;
  zMm: number;
  orientation: Orientation;
  /** orientation을 적용한 x·y·z 길이. */
  extentMm: { x: number; y: number; z: number };
}

export interface VehicleLoad {
  /** 조합의 vehicleIds 순번. 같은 차량 두 대도 구분한다. */
  slot: number;
  vehicleId: string;
  placements: Placement[];
  usedVolumeMm3: number;
  weight: WeightSummary;
}

export type Rejection =
  | { kind: 'missing-vehicle'; vehicleId: string }
  | {
      kind: 'door' | 'inner';
      unitId: string;
      side: 'length' | 'width' | 'height';
      actualMm: number;
      limitMm: number;
    }
  | { kind: 'volume'; actualMm3: number; limitMm3: number }
  | {
      kind: 'weight';
      actualGrams: number;
      limitGrams: number;
      /** 추정 중량을 빼면 한도 안이면 true. */
      causedByEstimate: boolean;
    };

export interface UnplacedUnit {
  unitId: string;
  reason: 'not-placed' | 'rejected';
}

export interface CombinationResult {
  combinationId: string;
  status: 'fit' | 'not-fit' | 'rejected' | 'search-limit' | 'error';
  /** 배치를 시작하지 않았으면 빈 배열. */
  loads: VehicleLoad[];
  unplaced: UnplacedUnit[];
  rejections: Rejection[];
  checksUsed: number;
}

export type Recommendation =
  | {
      kind: 'recommended';
      combinationId: string;
      confidence: 'confirmed' | 'estimated' | 'space-only';
      /** 더 작은 조합 중 하나라도 탐색 미완료·오류면 false. */
      smallerCombinationsChecked: boolean;
      singleVehicleAlternativeId: string | null;
    }
  | {
      kind: 'none';
      reason: 'empty' | 'no-fit' | 'incomplete' | 'no-vehicle';
      closestCombinationId: string | null;
    };

export type PlanWarning =
  | 'boxes-unknown'
  | 'weight-unknown'
  | 'weight-estimated'
  | 'stacking-estimated'
  | 'stacking-unknown'
  | 'padding-estimated'
  | 'padding-missing'
  | 'specialist-required';

export interface PlanResult {
  id: PlanId;
  totalVolumeMm3: number;
  weight: WeightSummary;
  recommendation: Recommendation;
  /** 요청의 조합 순서와 같다. */
  combinations: CombinationResult[];
  /** 추정값을 쓰지 않았거나 추천이 없으면 null. */
  conservative: {
    recommendation: Recommendation;
    combinations: CombinationResult[];
  } | null;
  estimatedRowIds: string[];
  warnings: PlanWarning[];
}

export interface EstimateResult {
  requestId: number;
  dataVersion: string;
  algorithmVersion: string;
  plans: PlanResult[];
}

// ---- 구현할 함수 ----

/** 02 `domain/inventory.ts` */
export type NormalizeInventory = (
  draft: InventoryDraft,
  data: MovingDataSet,
  planId: PlanId
) => InventoryResult;

/** 02 `domain/inventory-draft.ts` */
export type ParseInventoryDraft = (raw: string) => DraftParseResult;
export type SerializeInventoryDraft = (draft: InventoryDraft) => string;

/** 03 `domain/estimate.ts` */
export type EstimateMovingTruck = (request: EstimateRequest) => EstimateResult;
```

## `client/contracts.ts`

```ts
import type { ComponentType } from 'react';
import type {
  EstimateRequest,
  EstimateResult,
  MovingDataSet,
  NormalizeInventory,
  ParseInventoryDraft,
  PlanResult,
  SerializeInventoryDraft,
  TransportUnit,
  VehicleSpec,
} from '../domain/types.ts';

/** 07이 Worker로 구현하고 04가 사용한다. */
export interface EstimateRunner {
  /** 새 요청은 이전 요청을 취소한다. 취소되면 null, 실행 실패면 reject. */
  run: (request: EstimateRequest) => Promise<EstimateResult | null>;
  cancel: () => void;
}

/** 05가 구현하고 07이 지연 로드해 04에 넘긴다. */
export interface TruckSceneProps {
  units: TransportUnit[];
  vehicles: VehicleSpec[];
  plan: PlanResult;
  combinationId: string;
  activeSlot: number;
  selectedUnitId: string | null;
  onSelectUnit: (unitId: string | null) => void;
  /** WebGL 미지원, 컨텍스트 손실, 장면 오류 때 한 번 호출한다. */
  onUnavailable: () => void;
}

/** 04의 최상위 컴포넌트. 07이 실제 구현을 연결한다. */
export interface MovingTruckFormProps {
  data: MovingDataSet;
  algorithmVersion: string;
  checkBudget: number;
  normalizeInventory: NormalizeInventory;
  parseDraft: ParseInventoryDraft;
  serializeDraft: SerializeInventoryDraft;
  runner: EstimateRunner;
  Scene: ComponentType<TruckSceneProps>;
}
```

## 정해 둔 해석

- 값은 **사용자 입력 → 확인된 자료 → 추정값 → 미상** 순으로 채운다. 02가 이 순서를 적용하며 03은 결과만 읽는다.
- 사용자가 대표 규격의 크기를 바꾸면 `variantId`를 `null`로 바꾼다. 다른 크기의 중량과 추정값을 잘못 쓰지 않기 위해서다.
- 사용자가 고른 차량은 계산 요청에 넣지 않는다. 03은 모든 조합의 결과를 돌려주고 04가 표시할 조합을 고른다.
- 결과 배열은 입력 순서를 유지한다. `Map`, 함수, 클래스는 Worker 요청과 결과에 넣지 않는다.

## 완료 기준

- `pnpm type-check`, `pnpm lint:check`, `pnpm test:architecture`가 통과한다.
- `node --experimental-strip-types --test modules/calculator-session/domain/*.test.mjs`가 통과한다.
- 가상 자료가 운영 진입점에서 import되지 않는다.
- 기준 브랜치에 커밋하고 그 커밋 ID를 01~06에 전달한다.
