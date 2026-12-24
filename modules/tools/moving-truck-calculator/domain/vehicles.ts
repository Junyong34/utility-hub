import type { VehicleCombination, VehicleSpec } from './types.ts';

/** 근거를 찾은 뒤에도 바뀌지 않는 등급별 ID다. 모델명은 `VehicleSpec.label`에 적는다. */
const TRUCK_1T = 'box-truck-1t';
const TRUCK_2_5T = 'box-truck-2-5t';
const TRUCK_5T = 'box-truck-5t';

/**
 * 한 차량의 내경, 후문 유효 폭·높이, 적재 허용 중량을 모두 확인해야 등록한다.
 * 2026-12-24 기준으로 세 등급 모두 후문 치수를 찾지 못해 비어 있다.
 * 후보와 빠진 값은 `docs/specs/tools/moving-truck-data-sources.md`에 있다.
 */
export const VEHICLES: VehicleSpec[] = [];

export const VEHICLE_COMBINATIONS: VehicleCombination[] = [
  { id: '1t', label: '1톤', vehicleIds: [TRUCK_1T] },
  { id: '1t-x2', label: '1톤 2대', vehicleIds: [TRUCK_1T, TRUCK_1T] },
  { id: '2-5t', label: '2.5톤', vehicleIds: [TRUCK_2_5T] },
  {
    id: '2-5t-1t',
    label: '2.5톤+1톤',
    vehicleIds: [TRUCK_2_5T, TRUCK_1T],
  },
  { id: '5t', label: '5톤', vehicleIds: [TRUCK_5T] },
  { id: '5t-1t', label: '5톤+1톤', vehicleIds: [TRUCK_5T, TRUCK_1T] },
  { id: '5t-2-5t', label: '5톤+2.5톤', vehicleIds: [TRUCK_5T, TRUCK_2_5T] },
  { id: '5t-x2', label: '5톤 2대', vehicleIds: [TRUCK_5T, TRUCK_5T] },
];
