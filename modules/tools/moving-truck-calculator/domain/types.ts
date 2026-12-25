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
  /** `orientations` 중 추정으로 허용한 자세. 없으면 생략한다. */
  estimatedOrientations?: Orientation[];
}

export interface ItemVariant {
  id: string;
  label: string;
  /** 실제 제품을 예로 든 규격의 브랜드. */
  brand?: string;
  size: ItemSize;
  sizeBasis: 'body' | 'packed';
  paddingMm: ItemSize | null;
  weightGrams: number | null;
  topLoad: TopLoad;
  orientations: Orientation[];
  /** `orientations` 중 추정으로 허용한 자세. 보수적인 조건에서는 뺀다. */
  estimatedOrientations?: Orientation[];
  /** 검증된 분해 묶음. 없으면 null. */
  parts: ItemPart[] | null;
  /** 통째로 옮기지 않아 처음부터 `parts`로 나눠 담는다. */
  movesInParts?: boolean;
  sources: SourceRef[];
  /** 표시명에 없지만 검색할 때 쓰는 말. 화면에는 보이지 않는다. */
  keywords?: string[];
}

export interface ItemDefinition {
  id: string;
  name: string;
  /** 이름 대신 부르는 말. 검색에만 쓴다. */
  keywords?: string[];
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
  /** 특정 차량이 아니라 여러 자료의 평균이면 true. 화면에 안내를 붙인다. */
  isAverage?: boolean;
  sources: SourceRef[];
  note?: string;
}

export interface VehicleCombination {
  id: string;
  label: string;
  /** 한 대 이상. 같은 차량 여러 대면 같은 ID를 반복한다. */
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
  /** 목록에 없는 짐이면 null. 규격이 없는 품목을 직접 입력해도 남긴다. */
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
  /** 담은 규격에서 옮겨 온 추정 자세. 크기를 고쳐 규격과 끊겨도 남긴다. */
  estimatedOrientations?: Orientation[];
  separateTransport: boolean;
  /** true일 때만 기록한다. `separateTransport`와 동시에 true가 될 수 없다. */
  disposalPlanned?: boolean;
  /** null이면 분해하지 않는다. */
  parts: ItemPart[] | null;
}

/** 아직 크기를 재지 못해 계산에서 빼고 보관하는 짐. */
export interface UnmeasuredItem {
  id: string;
  spaceId: SpaceId;
  /** 목록에 없는 직접 입력 짐이면 null. */
  itemId: string | null;
  name: string;
  quantity: number;
}

export interface InventoryDraft {
  version: 2;
  dataVersion: string;
  rows: InventoryRow[];
  /** 크기 미측정 보관 목록. 계산·부피·무게·줄이기에서 제외한다. */
  unmeasured: UnmeasuredItem[];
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
  /** 3D 모양을 고르는 표시용 값. 계산은 읽지 않는다. 직접 입력에는 없다. */
  variantId?: string;
  label: string;
  /** 포장 증가분을 반영한 크기. */
  packedSize: ItemSize;
  padding: 'included' | 'estimated' | 'missing';
  weight: UnitWeight;
  stacking: UnitStacking;
  orientations: Orientation[];
  /** `orientations` 중 추정으로 허용한 자세. 없으면 생략한다. */
  estimatedOrientations?: Orientation[];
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
  /** 기본 조합으로 부족할 때 자동으로 늘려 볼 최대 차량 대수. */
  maxVehicles?: number;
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
  | 'orientation-estimated'
  | 'specialist-required';

export interface PlanResult {
  id: PlanId;
  totalVolumeMm3: number;
  weight: WeightSummary;
  recommendation: Recommendation;
  /** 요청의 조합 순서와 같다. */
  combinations: CombinationResult[];
  /** 기본 조합을 넘어 동적으로 생성·평가한 추가 조합. */
  extraCombinations?: VehicleCombination[];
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
