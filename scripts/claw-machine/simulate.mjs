/**
 * 인형뽑기 자동 시험. 인형과 조준 오차를 바꿔 여러 판을 하고 표로 보여 준다.
 *
 *   pnpm simulate-claw -- --plays=24 --power=80 --dolls=fox,sheep
 */
import { loadRapier } from '../../modules/tools/claw-machine-game/client/simulation/load-rapier.ts';
import {
  DOLL_IDS,
  DEFAULT_GRIP_POWER,
  MEDIUM_MACHINE,
} from '../../modules/tools/claw-machine-game/public.ts';
import { playOnce } from './play.mjs';

const options = Object.fromEntries(
  process.argv
    .slice(2)
    .filter(argument => argument.startsWith('--') && argument.includes('='))
    .map(argument => argument.slice(2).split('='))
);
const plays = Number(options.plays ?? 24);
const gripPower = Number(options.power ?? DEFAULT_GRIP_POWER);
const dollIds = options.dolls?.split(',') ?? DOLL_IDS;
const offsets = [0, 0.35, 0.7];

const rapier = await loadRapier();
const percent = (part, whole) => `${Math.round((part / whole) * 100)}%`;
const totals = offsets.map(() => []);
const rows = {};

for (const dollId of dollIds) {
  rows[dollId] = {};
  offsets.forEach((offset, index) => {
    const results = Array.from({ length: plays }, (_, play) =>
      playOnce(rapier, {
        machine: MEDIUM_MACHINE,
        dollId,
        offset,
        gripPower,
        seed: play + 1,
      })
    );
    totals[index].push(...results);
    const caught = results.filter(result => result.caught).length;
    rows[dollId][`오차 ${offset}`] = percent(caught, plays);
  });
}
console.table(rows);

const summary = {};
offsets.forEach((offset, index) => {
  const results = totals[index];
  const count = test => percent(results.filter(test).length, results.length);
  summary[`오차 ${offset}`] = {
    판: results.length,
    성공: count(result => result.caught),
    들어올림: count(result => result.lifted),
    '0.15 초과 파고듦': count(result => result.deepest > 0.15),
    '0.3 초과 파고듦': count(result => result.deepest > 0.3),
    '최대 깊이': Number(
      Math.max(...results.map(result => result.deepest)).toFixed(3)
    ),
    이탈: results.filter(result => result.escaped).length,
  };
});
console.table(summary);
if (options.debug) {
  const byPhase = {};
  for (const result of totals.flat())
    for (const [phase, depth] of Object.entries(result.deepestByPhase))
      if (depth > 0.15) byPhase[phase] = (byPhase[phase] ?? 0) + 1;
  console.log(byPhase);
}
