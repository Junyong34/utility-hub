/**
 * 여러 판을 이어 하며 출구 턱에 걸린 인형을 모으고, 한 번 눌러 뽑히는지 센다.
 *
 *   pnpm simulate-claw-press
 */
import { ClawSimulation } from '../../modules/tools/claw-machine-game/client/simulation/claw-simulation.ts';
import { loadRapier } from '../../modules/tools/claw-machine-game/client/simulation/load-rapier.ts';
import { PILES } from '../../modules/tools/claw-machine-game/client/simulation/piles.ts';
import {
  DEFAULT_GRIP_POWER,
  MEDIUM_MACHINE,
} from '../../modules/tools/claw-machine-game/public.ts';
import { aimAt, createRandom } from './play.mjs';

const GAMES = 45;
const PLAYS_PER_GAME = 14;
const DOLL_COUNT = 18;
const { chute } = MEDIUM_MACHINE;
const LEFT = chute.x - chute.size / 2;
const BACK = chute.z - chute.size / 2;
/** 무게중심이 출구에서 이만큼 안에 있고 바닥보다 높으면 걸린 것으로 본다. */
const NEAR = 0.4;
const HUNG_HEIGHT = 0.6;
/** 턱에서 이만큼 안쪽을 누른다. */
const INSET = 0.45;

const rapier = await loadRapier();

function open(dolls) {
  return new ClawSimulation(rapier, {
    machine: MEDIUM_MACHINE,
    gripPower: DEFAULT_GRIP_POWER,
    dolls,
  });
}

function play(simulation, pickTarget) {
  simulation.insertCoin();
  while (simulation.step() !== 'AIMING');
  aimAt(simulation, pickTarget());
  let phase = simulation.step({ drop: true });
  while (phase !== 'RESULT') phase = simulation.step();
}

function canPress(dolls, index) {
  const simulation = open(dolls);
  play(simulation, () => {
    const { x, z } = simulation.dollCenter(index);
    return { x: Math.max(x, LEFT + INSET), z: Math.max(z, BACK + INSET) };
  });
  const { caught } = simulation.snapshot().dolls[index];
  simulation.dispose();
  return caught;
}

let hung = 0;
let pressed = 0;
for (let game = 0; game < GAMES; game += 1) {
  const random = createRandom(game + 1);
  const layouts = PILES.medium[DOLL_COUNT];
  const simulation = open(layouts[game % layouts.length]);
  const counted = new Set();
  for (let turn = 0; turn < PLAYS_PER_GAME; turn += 1) {
    play(simulation, () => {
      const { dolls } = simulation.snapshot();
      const centers = dolls
        .map((doll, index) => ({ doll, center: simulation.dollCenter(index) }))
        .filter(({ doll }) => !doll.caught)
        .map(({ center }) => center)
        .sort((a, b) => b.y - a.y);
      const { x, z } = centers[Math.floor(random() * 4)];
      return { x: x + (random() - 0.5) / 2, z: z + (random() - 0.5) / 2 };
    });
    simulation.nextPlay();
    for (let step = 0; step < 90; step += 1) simulation.step();

    const { dolls } = simulation.snapshot();
    const left = dolls.filter(doll => !doll.caught);
    dolls.forEach((doll, index) => {
      const { x, y, z } = simulation.dollCenter(index);
      const isHung =
        !doll.caught && y > HUNG_HEIGHT && x > LEFT - NEAR && z > BACK - NEAR;
      if (!isHung || counted.has(index)) return;
      counted.add(index);
      hung += 1;
      if (canPress(left, left.indexOf(doll))) pressed += 1;
    });
  }
  simulation.dispose();
}
console.log(`출구에 걸린 인형 ${hung}개 중 ${pressed}개를 한 번 눌러 뽑음`);
