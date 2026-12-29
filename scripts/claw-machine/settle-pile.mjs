/**
 * 인형을 떨어뜨려 가라앉힌 배치를 만들어 파일로 저장한다.
 *
 *   pnpm settle-claw-piles
 */
import { writeFileSync } from 'node:fs';

import { ClawSimulation } from '../../modules/tools/claw-machine-game/client/simulation/claw-simulation.ts';
import { loadRapier } from '../../modules/tools/claw-machine-game/client/simulation/load-rapier.ts';
import {
  DEFAULT_GRIP_POWER,
  DOLL_IDS,
  MEDIUM_MACHINE,
} from '../../modules/tools/claw-machine-game/public.ts';
import { createRandom } from './play.mjs';

const OUTPUT = new URL(
  '../../modules/tools/claw-machine-game/client/simulation/piles.ts',
  import.meta.url
);
const SETTLE_STEPS = 900;
const LAYOUTS_PER_LEVEL = 3;
/** 떨어뜨릴 자리 [x, y, z]. 오른쪽 앞의 출구와 가운데 매달린 집게를 피한다. */
const FLOOR = [
  [-2.5, 0.1, -1.6],
  [-2.5, 0.1, 1.5],
  [-0.5, 0.1, -1.6],
  [-0.6, 0.1, 1.5],
  [1.5, 0.1, -1.6],
  [-2.4, 0.1, 0],
  [2.7, 0.1, -1.6],
];
const SECOND = [
  [-2.1, 2.7, -0.9],
  [-2.2, 2.7, 1.1],
  [1.9, 2.7, -1.6],
  [-1.5, 5, 1.5],
  [-0.6, 5, -1.7],
];
const LEVELS = {
  easy: [0, 3, 4, 1].map(index => FLOOR[index]),
  normal: FLOOR,
  hard: [...FLOOR, ...SECOND],
};

const rapier = await loadRapier();
const round = value => Math.round(value * 1000) / 1000 || 0;

function shuffle(items, random) {
  return items
    .map(item => [random(), item])
    .sort(([a], [b]) => a - b)
    .map(([, item]) => item);
}

function settle(spots, seed) {
  const random = createRandom(seed);
  const ids = [
    ...shuffle(DOLL_IDS, random),
    ...shuffle(DOLL_IDS, random),
  ].slice(0, spots.length);
  const dolls = spots.map(([x, y, z], index) => {
    const angle = random() * Math.PI * 2;
    return {
      id: ids[index],
      position: {
        x: x + (random() - 0.5) * 0.3,
        y,
        z: z + (random() - 0.5) * 0.3,
      },
      rotation: { x: 0, y: Math.sin(angle / 2), z: 0, w: Math.cos(angle / 2) },
    };
  });
  const simulation = new ClawSimulation(rapier, {
    machine: MEDIUM_MACHINE,
    gripPower: DEFAULT_GRIP_POWER,
    dolls,
  });
  for (let step = 0; step < SETTLE_STEPS; step += 1) simulation.step();
  const before = simulation.snapshot().dolls;
  for (let step = 0; step < 120; step += 1) simulation.step();
  const after = simulation.snapshot().dolls;
  simulation.dispose();
  const isStill = after.every(
    ({ position }, index) =>
      Math.hypot(
        position.x - before[index].position.x,
        position.y - before[index].position.y,
        position.z - before[index].position.z
      ) < 0.02
  );
  const { chute } = MEDIUM_MACHINE;
  const isClear = after.every(
    ({ caught, position: { x, y, z } }) =>
      !caught &&
      y > -0.5 &&
      !(x > chute.x - chute.size / 2 && z > chute.z - chute.size / 2)
  );
  return isStill && isClear ? after : null;
}

/** 저장한 숫자 그대로 다시 놓아도 무너지지 않는지 본다. */
function staysStill(layout) {
  const simulation = new ClawSimulation(rapier, {
    machine: MEDIUM_MACHINE,
    gripPower: DEFAULT_GRIP_POWER,
    dolls: layout,
  });
  for (let step = 0; step < 900; step += 1) simulation.step();
  const { dolls } = simulation.snapshot();
  simulation.dispose();
  return dolls.every(
    ({ position }, index) =>
      Math.hypot(
        position.x - layout[index].position.x,
        position.y - layout[index].position.y,
        position.z - layout[index].position.z
      ) < 0.08
  );
}

const levels = Object.entries(LEVELS).map(([level, spots]) => {
  const layouts = [];
  for (let seed = 1; layouts.length < LAYOUTS_PER_LEVEL; seed += 1) {
    if (seed > 200) throw new Error(`${level}: 가만히 있는 배치를 못 찾음`);
    const layout = settle(spots, seed);
    if (layout && staysStill(layout)) layouts.push(layout);
  }
  return [level, layouts];
});

const body = levels
  .map(([level, layouts]) => {
    const rows = layouts.map(
      dolls =>
        `[${dolls
          .map(({ id, position: p, rotation: q }) =>
            JSON.stringify({
              id,
              position: { x: round(p.x), y: round(p.y), z: round(p.z) },
              rotation: {
                x: round(q.x),
                y: round(q.y),
                z: round(q.z),
                w: round(q.w),
              },
            })
          )
          .join(',')}]`
    );
    return `${level}: [${rows.join(',')}]`;
  })
  .join(',');

writeFileSync(
  OUTPUT,
  `// pnpm settle-claw-piles로 만든 파일. 직접 고치지 않는다.
import type { DifficultyId } from '../../domain/difficulty.ts';
import type { DollPlacement } from './claw-simulation.ts';

/** 난이도마다 물리로 가라앉혀 둔 인형 배치 */
export const PILES: Readonly<
  Record<DifficultyId, readonly (readonly DollPlacement[])[]>
> = {${body}};
`
);
for (const [level, layouts] of levels) {
  console.log(level, layouts.map(dolls => dolls.length).join(', '));
}
