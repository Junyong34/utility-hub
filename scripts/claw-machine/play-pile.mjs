import { ClawSimulation } from '../../modules/tools/claw-machine-game/client/simulation/claw-simulation.ts';
import { PILES } from '../../modules/tools/claw-machine-game/client/simulation/piles.ts';
import {
  DEFAULT_GRIP_POWER,
  DIFFICULTIES,
  MACHINES,
} from '../../modules/tools/claw-machine-game/public.ts';
import { aimAt, createRandom } from './play.mjs';

const MAX_STEPS = 2400;
/** 다른 인형이 이 거리 안에서 더 높이 있으면 집게가 바로 내려갈 수 없다고 본다. */
const COVER_RADIUS = 0.9;

function createPile(
  rapier,
  { machine = 'medium', dollCount, difficulty, layout, gripPower }
) {
  return new ClawSimulation(rapier, {
    machine: MACHINES[machine],
    dolls: PILES[machine][dollCount][layout],
    gripPower,
    sway: DIFFICULTIES[difficulty].sway,
  });
}

/** 위가 막히지 않아 사람이 노릴 만한 인형의 번호 */
export function reachableDolls(rapier, dollCount, layout, machine = 'medium') {
  const { dollScale } = MACHINES[machine];
  const simulation = createPile(rapier, {
    machine,
    dollCount,
    difficulty: 'easy',
    layout,
    gripPower: DEFAULT_GRIP_POWER,
  });
  const centers = PILES[machine][dollCount][layout].map((_, index) =>
    simulation.dollCenter(index)
  );
  simulation.dispose();
  return centers.flatMap((center, index) => {
    const isCovered = centers.some(
      other =>
        other.y > center.y + 0.5 * dollScale &&
        Math.hypot(other.x - center.x, other.z - center.z) <
          COVER_RADIUS * dollScale
    );
    return isCovered ? [] : [index];
  });
}

/** 쌓인 배치에서 인형 하나를 골라 중심에서 offset만큼 벗어나 한 판 한다. */
export function playPile(
  rapier,
  {
    machine = 'medium',
    dollCount,
    difficulty,
    layout,
    target,
    offset,
    gripPower,
    waitSteps,
    seed,
    turnSteps,
  }
) {
  const random = createRandom(seed * 101 + target * 13 + layout);
  const simulation = createPile(rapier, {
    machine,
    dollCount,
    difficulty,
    layout,
    gripPower,
  });
  try {
    simulation.insertCoin();
    while (simulation.step() === 'STARTING');
    const center = simulation.dollCenter(target);
    const direction = random() * Math.PI * 2;
    const randomTurn = Math.floor(random() * 8);
    simulation.step({ turnSteps: turnSteps ?? randomTurn });
    aimAt(simulation, {
      x: center.x + Math.cos(direction) * offset * MACHINES[machine].dollScale,
      z: center.z + Math.sin(direction) * offset * MACHINES[machine].dollScale,
    });
    for (let step = 0; step < waitSteps; step += 1) simulation.step();

    let deepest = 0;
    let phase = simulation.step({ drop: true });
    for (let step = 0; step < MAX_STEPS && phase !== 'RESULT'; step += 1) {
      phase = simulation.step();
      deepest = Math.max(deepest, simulation.fingerDepth());
    }
    const { dolls, caughtThisPlay, missReason } = simulation.snapshot();
    const { halfWidth, halfDepth, chute } = MACHINES[machine];
    return {
      phase,
      caught: caughtThisPlay.length,
      missReason,
      deepest,
      escaped: dolls.some(
        ({ position: { x, y, z } }) =>
          ![x, y, z].every(Number.isFinite) ||
          Math.abs(x) > halfWidth + 0.5 ||
          Math.abs(z) > halfDepth + 0.5 ||
          y < -chute.depth - 1
      ),
    };
  } finally {
    simulation.dispose();
  }
}
