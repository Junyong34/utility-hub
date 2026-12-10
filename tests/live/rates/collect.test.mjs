/**
 * 실제 API로 수집한다. 저장소 파일은 건드리지 않고 임시 폴더에 쓴다.
 * 실행: LIVE_TEST=true node --env-file=.env --experimental-strip-types --test tests/live/rates/collect.test.mjs
 * ECOS_API_KEY가 없으면 한국은행이 공개한 시험용 키(`sample`)를 쓴다.
 */
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { collectRates } from '../../../scripts/rates/collector.mjs';

test(
  'real_apis_return_bank_disclosures_and_market_rates',
  { skip: process.env.LIVE_TEST !== 'true' },
  async t => {
    const outputDir = await mkdtemp(path.join(tmpdir(), 'rates-live-'));
    t.after(() => rm(outputDir, { recursive: true }));
    const read = async name =>
      JSON.parse(await readFile(path.join(outputDir, name), 'utf8'));

    const result = await collectRates({
      finlifeKey: process.env.HF_OPEN_API_KEY,
      ecosKey: process.env.ECOS_API_KEY || 'sample',
      outputDir,
    });

    assert.deepEqual(result, { failed: [] });
    const { mortgage, jeonse } = await read('bank-disclosures.json');
    const market = await read('market-series.json');
    assert.ok(mortgage.length > 10 && jeonse.length > 10);
    assert.deepEqual(Object.keys(market), [
      'CD(91일)',
      '산금채(1년)',
      '국고채(3년)',
      '국고채(5년)',
    ]);
    assert.ok(Object.values(market).every(rows => rows.length > 60));
  }
);
