/**
 * 쌓인 인형 자동 시험. 위치, 각도, 기다림을 맞춘 판과 대충 한 판을 견준다.
 * 잘 맞는 각도는 다른 판으로 먼저 고른 뒤, 고를 때 쓰지 않은 판으로 잰다.
 *
 *   pnpm simulate-claw-piles -- --machine=medium --power=80 --counts=7,12 --levels=normal,hard
 */
import { loadRapier } from '../../modules/tools/claw-machine-game/client/simulation/load-rapier.ts';
import {
  DEFAULT_GRIP_POWER,
  DIFFICULTY_IDS,
  MACHINES,
} from '../../modules/tools/claw-machine-game/public.ts';
import { playPile, reachableDolls } from './play-pile.mjs';

const options = Object.fromEntries(
  process.argv
    .slice(2)
    .filter(argument => argument.startsWith('--') && argument.includes('='))
    .map(argument => argument.slice(2).split('='))
);
const gripPower = Number(options.power ?? DEFAULT_GRIP_POWER);
const TURNS = [0, 1, 2, 3, 4, 5, 6, 7];
const CHOOSING_SEEDS = [1, 2, 3];
const TEST_SEEDS = [4, 5, 6, 7];
/** 사람이 눈으로 맞출 때 남는 오차 */
const CAREFUL = { offset: 0.15, waitSteps: 90 };
const STYLES = {
  '모두 맞춤': { ...CAREFUL, usesBestTurn: true },
  '각도만 아무렇게나': CAREFUL,
  '위치만 0.7 빗나감': { ...CAREFUL, offset: 0.7, usesBestTurn: true },
  '안 기다림': { ...CAREFUL, waitSteps: 0, usesBestTurn: true },
  '모두 대충': { offset: 0.7, waitSteps: 0 },
};
const rapier = await loadRapier();
const percent = (part, whole) => `${Math.round((part / whole) * 100)}%`;
const rows = [];

const machine = options.machine ?? 'medium';
const counts =
  options.counts?.split(',').map(Number) ?? MACHINES[machine].dollCounts;
const levels = options.levels?.split(',') ?? DIFFICULTY_IDS;
const settings = counts.flatMap(dollCount =>
  levels.map(difficulty => ({ dollCount, difficulty }))
);

for (const { dollCount, difficulty } of settings) {
  const targets = [0, 1, 2].flatMap(layout =>
    reachableDolls(rapier, dollCount, layout, machine).map(target => {
      const base = {
        machine,
        dollCount,
        difficulty,
        layout,
        target,
        gripPower,
      };
      const countCaught = turnSteps =>
        CHOOSING_SEEDS.filter(
          seed =>
            playPile(rapier, { ...base, ...CAREFUL, seed, turnSteps }).caught
        ).length;
      const wins = TURNS.map(countCaught);
      return { base, bestTurn: wins.indexOf(Math.max(...wins)) };
    })
  );
  for (const [name, { usesBestTurn, ...style }] of Object.entries(STYLES)) {
    const results = targets.flatMap(({ base, bestTurn }) =>
      TEST_SEEDS.map(seed =>
        playPile(rapier, {
          ...base,
          ...style,
          seed,
          turnSteps: usesBestTurn ? bestTurn : undefined,
        })
      )
    );
    const reasons = {};
    for (const { missReason } of results)
      if (missReason) reasons[missReason] = (reasons[missReason] ?? 0) + 1;
    rows.push({
      인형: dollCount,
      난이도: difficulty,
      방법: name,
      판: results.length,
      성공: percent(
        results.filter(result => result.caught > 0).length,
        results.length
      ),
      '0.3 초과 파고듦': results.filter(result => result.deepest > 0.3).length,
      '최대 깊이': Math.max(...results.map(result => result.deepest)).toFixed(
        2
      ),
      이탈: results.filter(result => result.escaped).length,
      ...reasons,
    });
  }
}
console.table(rows);
