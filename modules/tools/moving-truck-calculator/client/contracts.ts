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
  /** 보여 줄 배치가 없으면 null. 차량 없이 짐만 바닥에 늘어놓는다. */
  plan: PlanResult | null;
  combinationId: string | null;
  activeSlot: number;
  selectedUnitId: string | null;
  onSelectUnit: (unitId: string | null) => void;
  onEditUnit: (unitId: string) => void;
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
