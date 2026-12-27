import { ESTIMATES, withEstimatedPoses } from './estimates.ts';
import { BOX_PRESETS, ITEMS } from './items.ts';
import type { MovingDataSet } from './types.ts';
import { VEHICLE_COMBINATIONS, VEHICLES } from './vehicles.ts';

export const MOVING_DATA: MovingDataSet = {
  version: '2026-12-25.2',
  items: withEstimatedPoses(ITEMS),
  boxPresets: BOX_PRESETS,
  estimates: ESTIMATES,
  vehicles: VEHICLES,
  combinations: VEHICLE_COMBINATIONS,
};
