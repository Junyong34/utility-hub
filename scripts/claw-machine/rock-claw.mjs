/**
 * 막대를 좌우나 앞뒤로 흔들다 내린 판과 똑바로 내린 판을 견준다.
 * 똑바로 내려서 잘 안 뽑히는 인형에서 흔들기가 도움이 되는지 따로 센다.
 *
 *   pnpm simulate-claw-rock -- --count=18 --layout=0
 */
import { ClawSimulation } from '../../modules/tools/claw-machine-game/client/simulation/claw-simulation.ts';
import { loadRapier } from '../../modules/tools/claw-machine-game/client/simulation/load-rapier.ts';
import { PILES } from '../../modules/tools/claw-machine-game/client/simulation/piles.ts';
import {
  DEFAULT_GRIP_POWER,
  MEDIUM_MACHINE,
} from '../../modules/tools/claw-machine-game/public.ts';
import { reachableDolls } from './play-pile.mjs';
import { aimAt, createRandom } from './play.mjs';

const options = Object.fromEntries(
  process.argv
    .slice(2)
    .filter(argument => argument.includes('='))
    .map(argument => argument.replace('--', '').split('='))
);
const count = Number(options.count ?? 18);
const layout = Number(options.layout ?? 0);
/** 한쪽으로 미는 시간(단계). 집게가 가장 크게 흔들리는 박자다. */
const HALF_BEAT = 28;
const ROCK_STEPS = HALF_BEAT * 6;
const TURNS = [0, 2, 4, 6];
const TEST_SEEDS = [1, 2, 3, 4, 5, 6];
/** 사람이 맞추지 못하고 남기는 위치 오차와 누르는 시점 오차(단계) */
const AIM_ERROR = 0.15;
const TIMING_ERROR = 5;

const rapier = await loadRapier();

function open(dolls) {
  const simulation = new ClawSimulation(rapier, {
    machine: MEDIUM_MACHINE,
    gripPower: DEFAULT_GRIP_POWER,
    dolls,
  });
  simulation.insertCoin();
  while (simulation.step() !== 'AIMING');
  return simulation;
}

/** 제자리에서 반 박자만 먼저 밀어 가운데를 중심으로 흔든다. */
function rock(simulation, axis, steps) {
  for (let step = 0; step < steps; step += 1) {
    const isBack = Math.floor((step + HALF_BEAT / 2) / HALF_BEAT) % 2 === 1;
    simulation.step({ [axis]: isBack ? -1 : 1 });
  }
}

/** 빈 기계에서 흔들다 내리며 높이마다 집게가 어디 있는지 적는다. */
function trace(axis, steps) {
  const simulation = open([]);
  aimAt(simulation, { x: 0, z: 0 });
  rock(simulation, axis, steps);
  const path = [];
  while (simulation.step({ drop: path.length === 0 }) === 'DESCENDING') {
    const { hub, rail } = simulation.snapshot();
    const { x, y, z } = hub.position;
    path.push({ x, y, z, lean: x - rail.x + z - rail.z });
  }
  simulation.dispose();
  return { axis, steps, path };
}

/** 똑바로 내렸을 때 집게가 멈추는 높이 */
function touchHeight(target) {
  const simulation = open(PILES.medium[count][layout]);
  aimAt(simulation, simulation.dollCenter(target));
  let phase = simulation.step({ drop: true });
  while (phase === 'DESCENDING') phase = simulation.step();
  const { y } = simulation.snapshot().hub.position;
  simulation.dispose();
  return y;
}

/** 인형에 닿을 때 양쪽으로 가장 크게 기우는 박자를 고른다. */
function swingsFor(target) {
  const height = touchHeight(target);
  return ['moveX', 'moveZ'].flatMap(axis => {
    const landings = traces
      .filter(item => item.axis === axis)
      .map(({ steps, path }) => ({
        axis,
        steps,
        ...(path.find(({ y }) => y <= height) ?? path[path.length - 1]),
      }))
      .sort((a, b) => a.lean - b.lean);
    return [landings[0], landings[landings.length - 1]];
  });
}

function play(target, { turn, swing }, seed) {
  const random = createRandom(seed * 101 + target * 13 + layout);
  const simulation = open(PILES.medium[count][layout]);
  const { x, z } = simulation.dollCenter(target);
  const angle = random() * Math.PI * 2;
  const error = seed ? AIM_ERROR : 0;
  simulation.step({ turnSteps: turn });
  aimAt(simulation, {
    x: x - (swing?.x ?? 0) + Math.cos(angle) * error,
    z: z - (swing?.z ?? 0) + Math.sin(angle) * error,
  });
  if (swing) {
    const late = seed ? Math.round((random() - 0.5) * 2 * TIMING_ERROR) : 0;
    rock(simulation, swing.axis, swing.steps + late);
  }
  let phase = simulation.step({ drop: true });
  while (phase !== 'RESULT') phase = simulation.step();
  const { caught } = simulation.snapshot().dolls[target];
  simulation.dispose();
  return caught;
}

const wins = (target, choice) =>
  TEST_SEEDS.filter(seed => play(target, choice, seed)).length;

/** 오차 없이 해 본 판 가운데 성공한 방법을 골라, 오차를 넣고 다시 잰다. */
function best(target, choices) {
  const working = choices.filter(choice => play(target, choice, 0)).slice(0, 3);
  return Math.max(0, ...working.map(choice => wins(target, choice)));
}

const traces = ['moveX', 'moveZ'].flatMap(axis =>
  Array.from({ length: HALF_BEAT / 2 }, (_, index) =>
    trace(axis, ROCK_STEPS + index * 4)
  )
);
const straight = TURNS.map(turn => ({ turn }));
const rows = reachableDolls(rapier, count, layout).map(target => {
  const rocked = swingsFor(target).flatMap(swing =>
    TURNS.map(turn => ({ turn, swing }))
  );
  return [
    PILES.medium[count][layout][target].id,
    best(target, straight),
    best(target, rocked),
  ].join(' ');
});
console.log(`인형 ${count}개, 배치 ${layout}: [인형 똑바로 흔들기], 6판 중`);
console.log(rows.join(' / '));
