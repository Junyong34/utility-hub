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

/** `SceneHost`가 지연 로드해 넘긴다. 함수는 렌더할 때마다 바뀌지 않아야 한다. */
export interface TruckSceneProps {
  units: TransportUnit[];
  vehicles: VehicleSpec[];
  /** 보여 줄 배치가 없으면 null. 차량 없이 짐만 바닥에 늘어놓는다. */
  plan: PlanResult | null;
  combinationId: string | null;
  activeSlot: number | 'all';
  selectedUnitId: string | null;
  /** 새 결과를 기다리며 직전 배치를 보여 주는 중이다. 짐 꺼내 보기를 잠근다. */
  stale: boolean;
  /** 화면 밖이면 false. 그리기를 멈추고, 돌아오면 바뀐 내용을 그린다. */
  visible: boolean;
  onSelectUnit: (unitId: string | null) => void;
  /** 이 차에 실은 짐을 목록으로 연다. */
  onShowList: (slot: number) => void;
  /** WebGL 미지원, 컨텍스트 손실, 장면 오류 때 부른다. 받은 쪽은 장면을 내린다. */
  onUnavailable: () => void;
}

/** 04의 최상위 컴포넌트. 07이 실제 구현을 연결한다. */
export interface MovingTruckFormProps {
  expanded: boolean;
  data: MovingDataSet;
  algorithmVersion: string;
  checkBudget: number;
  maxVehicles?: number;
  normalizeInventory: NormalizeInventory;
  parseDraft: ParseInventoryDraft;
  serializeDraft: SerializeInventoryDraft;
  runner: EstimateRunner;
}
