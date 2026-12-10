import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import {
  ECOS_MARKET_INDICATORS,
  ECOS_MARKET_RATE_TABLE,
  normalizeEcosObservations,
} from '../../modules/mortgage-rates/domain/ecos.ts';
import { normalizeFinlifeDisclosures } from '../../modules/mortgage-rates/domain/finlife.ts';
import { toKstIsoDate } from '../../modules/mortgage-rates/domain/freshness.ts';
import { upsertObservations } from '../../modules/mortgage-rates/domain/observations.ts';

const FINLIFE_BASE = 'https://finlife.fss.or.kr/finlifeapi';
const ECOS_BASE = 'https://ecos.bok.or.kr/api';
const BANK_GROUP = '020000';
/** 실행을 몇 주 걸러도 빈 구간이 채워지도록 매번 넉넉히 다시 받는다. */
const MARKET_WINDOW_DAYS = 120;
const DAY_MS = 24 * 60 * 60 * 1000;
/** ECOS 공개 시험용 키(`sample`)는 한 번에 10행까지만 준다. */
const ecosPageSize = key => (key === 'sample' ? 10 : 100);

async function getJson(fetchImpl, url, label) {
  const response = await fetchImpl(url, {
    signal: AbortSignal.timeout(20_000),
  });
  // URL에 인증키가 들어 있으므로 오류에는 label만 남긴다.
  if (!response.ok) throw new Error(`${label}: HTTP ${response.status}`);
  return response.json();
}

async function fetchDisclosures(fetchImpl, key, service, kind) {
  const result = { baseList: [], optionList: [] };
  let lastPage = 1;

  for (let page = 1; page <= lastPage; page += 1) {
    const query = new URLSearchParams({
      auth: key,
      topFinGrpNo: BANK_GROUP,
      pageNo: String(page),
    });
    const { result: body } = await getJson(
      fetchImpl,
      `${FINLIFE_BASE}/${service}.json?${query}`,
      service
    );
    if (body?.err_cd !== '000') {
      throw new Error(`${service}: ${body?.err_cd} ${body?.err_msg}`);
    }
    result.baseList.push(...body.baseList);
    result.optionList.push(...body.optionList);
    lastPage = Number(body.max_page_no);
  }

  const rows = normalizeFinlifeDisclosures(result, kind);
  if (rows.length === 0) throw new Error(`${service}: 공시 금리가 없습니다`);
  return rows;
}

async function fetchObservations(fetchImpl, key, { itemCode, name }, now) {
  const toEcosDate = date => toKstIsoDate(date).replaceAll('-', '');
  const start = toEcosDate(
    new Date(now.getTime() - MARKET_WINDOW_DAYS * DAY_MS)
  );
  const end = toEcosDate(now);
  const pageSize = ecosPageSize(key);
  const rows = [];
  let total = 1;

  for (let first = 1; first <= total; first += pageSize) {
    const { StatisticSearch: body, RESULT: error } = await getJson(
      fetchImpl,
      `${ECOS_BASE}/StatisticSearch/${encodeURIComponent(key)}/json/kr/${first}/${first + pageSize - 1}/${ECOS_MARKET_RATE_TABLE}/D/${start}/${end}/${itemCode}`,
      name
    );
    if (!body) throw new Error(`${name}: ${error?.CODE} ${error?.MESSAGE}`);
    rows.push(...body.row);
    total = body.list_total_count;
  }

  return normalizeEcosObservations(rows);
}

async function readJson(filePath, fallback) {
  try {
    return JSON.parse(await readFile(filePath, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return fallback;
    throw error;
  }
}

const writeJson = (filePath, value) =>
  writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`);

/**
 * 은행 공시와 시장 지표를 각각 수집한다. 한쪽이 실패해도 다른 쪽은 저장하고,
 * 실패한 쪽의 파일은 이전 값 그대로 둔다.
 *
 * @returns {Promise<{ failed: string[] }>} 실패한 자료 이름
 */
export async function collectRates({
  finlifeKey,
  ecosKey,
  outputDir,
  fetch: fetchImpl = fetch,
  now = new Date(),
  log = console.log,
}) {
  await mkdir(outputDir, { recursive: true });
  const failed = [];

  async function run(name, task) {
    try {
      log(`${name}: ${await task()}`);
    } catch (error) {
      failed.push(name);
      log(`${name}: 실패, 이전 값을 유지합니다 (${error.message})`);
    }
  }

  await run('은행 공시', async () => {
    if (!finlifeKey) throw new Error('HF_OPEN_API_KEY가 없습니다');
    const mortgage = await fetchDisclosures(
      fetchImpl,
      finlifeKey,
      'mortgageLoanProductsSearch',
      'mortgage'
    );
    const jeonse = await fetchDisclosures(
      fetchImpl,
      finlifeKey,
      'rentHouseLoanProductsSearch',
      'jeonse'
    );
    await writeJson(path.join(outputDir, 'bank-disclosures.json'), {
      mortgage,
      jeonse,
    });
    return `주택담보대출 ${mortgage.length}건, 전세자금대출 ${jeonse.length}건`;
  });

  await run('시장 지표', async () => {
    const filePath = path.join(outputDir, 'market-series.json');
    const stored = await readJson(filePath, {});
    if (!ecosKey) {
      // 화면이 이 파일을 import하므로 값이 없어도 파일은 있어야 한다.
      await writeJson(filePath, stored);
      return 'ECOS_API_KEY가 없어 건너뜁니다';
    }

    const merged = {};
    for (const indicator of ECOS_MARKET_INDICATORS) {
      merged[indicator.name] = upsertObservations(
        stored[indicator.name] ?? [],
        await fetchObservations(fetchImpl, ecosKey, indicator, now)
      );
    }
    await writeJson(filePath, merged);
    return Object.entries(merged)
      .map(([name, observations]) => `${name} ${observations.length}일`)
      .join(', ');
  });

  return { failed };
}
