'use client';

import { useState } from 'react';
import { MOVING_DATA } from '../domain/data.ts';
import {
  parseInventoryDraft,
  serializeInventoryDraft,
} from '../domain/inventory-draft.ts';
import { normalizeInventory } from '../domain/inventory.ts';
import { MAX_VEHICLES } from '../domain/vehicles.ts';
import { createEstimateRunner } from './estimate-runner.ts';
import { LazyTruckScene } from './LazyTruckScene.tsx';
import { MovingTruckForm } from './MovingTruckForm.tsx';

/** 배치나 추천 순서가 달라지는 변경마다 올린다. */
const ALGORITHM_VERSION = '2';
/** 조합 하나를 평가할 때 허용하는 배치 검사 횟수. */
const CHECK_BUDGET = 500_000;

export function MovingTruckCalculator() {
  const [runner] = useState(() => createEstimateRunner());

  return (
    <MovingTruckForm
      data={MOVING_DATA}
      algorithmVersion={ALGORITHM_VERSION}
      checkBudget={CHECK_BUDGET}
      maxVehicles={MAX_VEHICLES}
      normalizeInventory={normalizeInventory}
      parseDraft={parseInventoryDraft}
      serializeDraft={serializeInventoryDraft}
      runner={runner}
      Scene={LazyTruckScene}
    />
  );
}
