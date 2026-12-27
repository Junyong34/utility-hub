/**
 * 동행복권 로또 6/45 결과를 받아 빠진 회차와 새 회차를 채운다.
 *
 * 실행: pnpm update-lotto
 * 출력
 * - lib/lotto/lotto_draws.json: 회차별 당첨번호. 브라우저의 번호 추천에도 쓴다.
 * - data/lotto/first-prizes.json: 회차별 1등 당첨자 수와 1인당 당첨금. 서버에서만 쓴다.
 */
import { fileURLToPath } from 'node:url';

import { collectDraws } from './collector.mjs';

const fromRoot = path =>
  fileURLToPath(new URL(`../../${path}`, import.meta.url));

await collectDraws({
  drawsPath: fromRoot('lib/lotto/lotto_draws.json'),
  prizesPath: fromRoot('data/lotto/first-prizes.json'),
});
