import {
  DEFAULT_GRIP_POWER,
  MACHINES,
  type MachineId,
  type MachineSpec,
} from '../../domain/machines.ts';
import {
  ClawSimulation,
  type ClawSnapshot,
  type DollPlacement,
  type RapierModule,
} from '../simulation/claw-simulation.ts';
import { PILES } from '../simulation/piles.ts';

/** 기계 겉모습을 그리는 데 필요한 것. 하고 있는 판과 가게의 진열용 기계가 함께 쓴다. */
export interface MachineLook {
  readonly machine: MachineSpec;
  readonly previous: ClawSnapshot;
  readonly current: ClawSnapshot;
  readonly progress: number;
  /** 기계 불의 밝기(0~1) */
  readonly power: number;
  readonly hasCalmLights: boolean;
  readonly view: { readonly tilt: number };
  readonly push: { readonly moveX: number; readonly moveZ: number };
}

const STANDING_VIEW = { tilt: 0 };
const NO_PUSH = { moveX: 0, moveZ: 0 };

/** 가게에 세워 둔 기계. 물리를 돌리지 않아 여러 대를 함께 그려도 가볍다. */
export class MachineDisplay implements MachineLook {
  readonly machine: MachineSpec;
  readonly current: ClawSnapshot;
  readonly progress = 1;
  readonly hasCalmLights: boolean;
  readonly view = STANDING_VIEW;
  readonly push = NO_PUSH;
  readonly power = 1;

  constructor(
    rapier: RapierModule,
    id: MachineId,
    hasCalmLights: boolean,
    /** 하다가 남긴 인형. 없으면 새로 채운 모습이다. */
    leftDolls?: readonly DollPlacement[]
  ) {
    this.machine = MACHINES[id];
    this.hasCalmLights = hasCalmLights;
    const simulation = new ClawSimulation(rapier, {
      machine: this.machine,
      dolls: leftDolls ?? PILES[id][this.machine.defaultDollCount][0],
      gripPower: DEFAULT_GRIP_POWER,
    });
    this.current = simulation.snapshot();
    simulation.dispose();
  }

  get previous(): ClawSnapshot {
    return this.current;
  }
}
