import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { collectRates } from '../../../scripts/rates/collector.mjs';

const NOW = new Date('2026-12-10T03:00:00Z');

/** 두 공급처의 HTTP 응답을 흉내 낸다. */
function createApi({ finlifeError = false, marketRate = '3.700' } = {}) {
  return async url => {
    const json = body => new Response(JSON.stringify(body));

    if (url.includes('finlife')) {
      if (finlifeError) {
        return json({ result: { err_cd: '010', err_msg: '미등록 인증키' } });
      }
      const page = Number(new URL(url).searchParams.get('pageNo'));
      return json({
        result: {
          err_cd: '000',
          max_page_no: 2,
          baseList: [{ fin_co_no: `${page}`, kor_co_nm: `은행${page}` }],
          optionList: ['D', 'S'].map(rpay_type => ({
            dcls_month: '202611',
            fin_co_no: `${page}`,
            mrtg_type: 'A',
            rpay_type,
            lend_rate_type: 'F',
            lend_rate_min: 4,
            lend_rate_max: 5,
          })),
        },
      });
    }

    return json({
      StatisticSearch: {
        list_total_count: 1,
        row: [{ TIME: '20261209', DATA_VALUE: marketRate }],
      },
    });
  };
}

async function setup(t) {
  const outputDir = await mkdtemp(path.join(tmpdir(), 'rates-'));
  t.after(() => rm(outputDir, { recursive: true }));
  const logs = [];

  return {
    logs,
    read: async name =>
      JSON.parse(await readFile(path.join(outputDir, name), 'utf8')),
    collect: options =>
      collectRates({
        finlifeKey: 'finlife-secret',
        ecosKey: 'ecos-secret',
        outputDir,
        now: NOW,
        log: line => logs.push(line),
        ...options,
      }),
  };
}

test('collection_saves_every_page_of_banks_and_each_market_indicator', async t => {
  const { collect, read } = await setup(t);

  assert.deepEqual(await collect({ fetch: createApi() }), { failed: [] });

  const { mortgage, jeonse } = await read('bank-disclosures.json');
  assert.deepEqual(
    [mortgage, jeonse].map(rows =>
      rows.map(row => `${row.bankName} ${row.repaymentType}`)
    ),
    Array(2).fill([
      '은행1 bullet',
      '은행1 installment',
      '은행2 bullet',
      '은행2 installment',
    ])
  );
  assert.deepEqual(await read('market-series.json'), {
    'CD(91일)': [{ date: '2026-12-09', value: 3.7 }],
    '산금채(1년)': [{ date: '2026-12-09', value: 3.7 }],
    '국고채(3년)': [{ date: '2026-12-09', value: 3.7 }],
    '국고채(5년)': [{ date: '2026-12-09', value: 3.7 }],
  });
});

test('bank_rates_are_saved_and_market_rates_are_skipped_when_ecos_key_is_absent', async t => {
  const { collect, read, logs } = await setup(t);

  assert.deepEqual(await collect({ ecosKey: undefined, fetch: createApi() }), {
    failed: [],
  });

  assert.equal((await read('bank-disclosures.json')).mortgage.length, 4);
  assert.deepEqual(await read('market-series.json'), {});
  assert.match(logs.join('\n'), /ECOS_API_KEY가 없어 건너뜁니다/);
});

test('failed_source_keeps_previous_file_while_the_other_source_updates', async t => {
  const { collect, read, logs } = await setup(t);
  await collect({ fetch: createApi() });
  const previous = await read('bank-disclosures.json');

  const result = await collect({
    fetch: createApi({ finlifeError: true, marketRate: '3.800' }),
  });

  assert.deepEqual(result, { failed: ['은행 공시'] });
  assert.deepEqual(await read('bank-disclosures.json'), previous);
  assert.equal((await read('market-series.json'))['국고채(5년)'][0].value, 3.8);
  assert.doesNotMatch(logs.join('\n'), /finlife-secret|ecos-secret/);
});
