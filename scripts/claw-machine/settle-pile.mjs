/**
 * 인형을 떨어뜨려 가라앉힌 배치를 만들어 파일로 저장한다.
 *
 *   pnpm settle-claw-piles -- --machine=small
 */
import { writeFileSync } from 'node:fs';

import { format, resolveConfig } from 'prettier';

import { ClawSimulation } from '../../modules/tools/claw-machine-game/client/simulation/claw-simulation.ts';
import { loadRapier } from '../../modules/tools/claw-machine-game/client/simulation/load-rapier.ts';
import {
  DEFAULT_GRIP_POWER,
  MACHINES,
} from '../../modules/tools/claw-machine-game/public.ts';
import { createRandom } from './play.mjs';

const id = process.argv.at(-1).split('--machine=')[1] ?? 'medium';
const MACHINE = MACHINES[id];
const OUTPUT = new URL(
  `../../modules/tools/claw-machine-game/client/simulation/piles/${id}.ts`,
  import.meta.url
);
/** 크기가 같은 기계끼리 쏟는 자리를 함께 쓴다. */
const SIZE = id.split('-')[0];
const SETTLE_STEPS = 900;
const LAYOUTS_PER_COUNT = 3;
/** 쏟다가 출구로 굴러떨어지는 몫만큼 더 넣는다. */
const SPARE_FROM = { small: 18, medium: 18, large: 6 }[SIZE];
/** 글자는 한 개씩만 넣는다. 더 넣었다 빼면 빠지는 글자가 생긴다. */
const IS_ONE_EACH = MACHINE.dollIds.length === MACHINE.defaultDollCount;
const SPARE = IS_ONE_EACH ? 0 : 3;
/** 가득 채운 기계의 인형은 작고 둥글어서 더 촘촘히 떨어뜨린다. */
const IS_FULL = MACHINE.defaultDollCount > 30;
const { chute, dollScale } = MACHINE;
/** 인형을 떨어뜨릴 칸 */
const { columns: COLUMNS, rows: ROWS } = {
  small: {
    columns: [-3, -1.8, -0.6, 0.6, 1.8, 3],
    rows: [-1.95, -0.65, 0.65, 1.95],
  },
  medium: { columns: [-3.4, -1.75, 0, 1.6, 3.3], rows: [-1.9, 0, 1.8] },
  large: { columns: [-3.6, -1.1, 1.4, 3.6], rows: [-2.1, 0.1, 2.1] },
  full: {
    columns: [-3.6, -2.15, -0.7, 0.75, 2.2, 3.6],
    rows: [-2.1, -0.7, 0.7, 2.1],
  },
}[IS_FULL ? 'full' : SIZE];
const LAYER_HEIGHTS = (
  IS_FULL ? [0.1, 1.9, 3.7, 5.5, 7.3] : [0.1, 2.7, 5, 7.2]
).map(y => y * dollScale);
const CELLS = COLUMNS.flatMap(x => ROWS.map(z => [x, z])).filter(
  ([x, z]) =>
    !(
      x > chute.x - chute.size / 2 - 0.7 * dollScale &&
      z > chute.z - chute.size / 2 - 0.7 * dollScale
    )
);

/** 아래층부터 채운다. 위층은 가운데 매달린 집게를 피한다. */
function pickSpots(count, random) {
  return LAYER_HEIGHTS.flatMap((y, layer) =>
    shuffle(CELLS, random)
      .filter(([x, z]) => layer === 0 || Math.hypot(x, z) > 1.5 * dollScale)
      .map(([x, z]) => [x, y, z])
  ).slice(0, count >= SPARE_FROM ? count + SPARE : count);
}

const rapier = await loadRapier();
const round = value => Math.round(value * 1000) / 1000 || 0;

function shuffle(items, random) {
  return items
    .map(item => [random(), item])
    .sort(([a], [b]) => a - b)
    .map(([, item]) => item);
}

function settle(count, seed) {
  const random = createRandom(seed);
  const spots = pickSpots(count, random);
  const rounds = Math.max(2, Math.ceil(spots.length / MACHINE.dollIds.length));
  const ids = Array.from({ length: rounds }, () =>
    shuffle(MACHINE.dollIds, random)
  ).flat();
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
    machine: MACHINE,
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
  const inside = after.filter(({ caught }) => !caught);
  const isClear = inside.every(
    ({ position: { x, y, z } }) =>
      y > -0.5 &&
      !(x > chute.x - chute.size / 2 && z > chute.z - chute.size / 2)
  );
  return isStill && isClear && inside.length >= count
    ? inside.slice(0, count).map(({ id, position: p, rotation: q }) => ({
        id,
        position: { x: round(p.x), y: round(p.y), z: round(p.z) },
        rotation: {
          x: round(q.x),
          y: round(q.y),
          z: round(q.z),
          w: round(q.w),
        },
      }))
    : null;
}

/** 저장한 숫자 그대로 다시 놓아도 무너지지 않는지 본다. */
function staysStill(layout) {
  const simulation = new ClawSimulation(rapier, {
    machine: MACHINE,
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

const piles = MACHINE.dollCounts.map(count => {
  const layouts = [];
  for (let seed = 1; layouts.length < LAYOUTS_PER_COUNT; seed += 1) {
    if (seed > 200) throw new Error(`${count}개: 가만히 있는 배치를 못 찾음`);
    const layout = settle(count, seed);
    if (layout && staysStill(layout)) layouts.push(layout);
  }
  return [count, layouts];
});

const body = piles
  .map(([count, layouts]) => {
    const rows = layouts.map(dolls => JSON.stringify(dolls));
    return `${count}: [${rows.join(',')}]`;
  })
  .join(',');

const source = `// pnpm settle-claw-piles로 만든 파일. 직접 고치지 않는다.
import type { DollPlacement } from '../claw-simulation.ts';

/** 인형 수마다 물리로 가라앉혀 둔 인형 배치 */
export const ${id.replaceAll('-', '_').toUpperCase()}_PILES: Readonly<
  Record<number, readonly (readonly DollPlacement[])[]>
> = {${body}};
`;
writeFileSync(
  OUTPUT,
  await format(source, {
    ...(await resolveConfig(OUTPUT)),
    filepath: OUTPUT.pathname,
  })
);
for (const [count, layouts] of piles) {
  console.log(`인형 ${count}개: 배치 ${layouts.length}개`);
}
