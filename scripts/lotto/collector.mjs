import { readFile, writeFile } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import { isDeepStrictEqual } from 'node:util';

import * as prettier from 'prettier';

import {
  getLatestDrawnRound,
  getLottoDrawDate,
} from '../../modules/tools/lotto/domain/rounds.ts';

const API_URL =
  'https://www.dhlottery.co.kr/lt645/selectPstLt645InfoNew.do?srchDir=center';
/** 추첨 뒤 이 시간이 지나도 결과가 없으면 수집 실패로 본다. */
const PUBLISH_GRACE_MS = 8 * 60 * 60 * 1000;

/** 요청한 회차와 가까운 회차를 함께 준다. 추첨 전 회차면 빈 배열이다. */
async function fetchRows(fetchImpl, round) {
  const response = await fetchImpl(`${API_URL}&srchLtEpsd=${round}`, {
    headers: {
      'User-Agent': 'Mozilla/5.0',
      Referer: 'https://www.dhlottery.co.kr/',
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`${round}회: HTTP ${response.status}`);
  const body = await response.json();
  if (!Array.isArray(body?.data?.list)) {
    throw new Error(`${round}회: 응답 형식이 다릅니다`);
  }
  return body.data.list;
}

const isLottoNumber = value =>
  Number.isInteger(value) && value >= 1 && value <= 45;
const isCount = value => Number.isInteger(value) && value >= 0;

function parseRow(row) {
  const round = row.ltEpsd;
  const numbers = [1, 2, 3, 4, 5, 6].map(index => row[`tm${index}WnNo`]);
  const drawn = [...numbers, row.bnsWnNo];
  const drawDate = getLottoDrawDate(round);

  if (!drawn.every(isLottoNumber) || new Set(drawn).size !== 7) {
    throw new Error(`${round}회: 당첨번호가 올바르지 않습니다 (${drawn})`);
  }
  if (row.ltRflYmd !== drawDate.replaceAll('-', '')) {
    throw new Error(
      `${round}회: 추첨일이 다릅니다 (${row.ltRflYmd}, 예상 ${drawDate})`
    );
  }
  if (!isCount(row.rnk1WnNope) || !isCount(row.rnk1WnAmt)) {
    throw new Error(`${round}회: 1등 당첨자 수나 당첨금이 올바르지 않습니다`);
  }

  return {
    draw: {
      round,
      numbers,
      bonus: row.bnsWnNo,
      drawYear: drawDate.slice(0, 4),
      source: '동행복권',
    },
    prize: {
      round,
      firstPrizeWinners: row.rnk1WnNope,
      firstPrizeAmount: row.rnk1WnAmt,
    },
  };
}

/** 저장된 회차와 값이 다르면 원천이나 저장 자료가 잘못된 것이므로 멈춘다. */
function addRecord(records, record) {
  const stored = records.get(record.round);
  if (stored && !isDeepStrictEqual(stored, record)) {
    throw new Error(`${record.round}회: 저장된 값과 응답이 다릅니다`);
  }
  records.set(record.round, record);
}

async function readRecords(filePath) {
  const records = JSON.parse(await readFile(filePath, 'utf8'));
  return new Map(records.map(record => [record.round, record]));
}

/** 자동 커밋이 format:check를 깨지 않도록 Prettier 형식으로 쓴다. */
async function writeRecords(filePath, records) {
  const sorted = [...records.values()].sort((a, b) => a.round - b.round);
  const json = JSON.stringify(sorted, null, 2);
  await writeFile(filePath, await prettier.format(json, { parser: 'json' }));
}

/**
 * 1회부터 최근 추첨 회차까지 저장되지 않은 회차를 모두 받아 채운다.
 * 받은 자료가 하나라도 어긋나면 파일을 바꾸지 않고 실패한다.
 */
export async function collectDraws({
  drawsPath,
  prizesPath,
  fetch: fetchImpl = fetch,
  now = new Date(),
  delayMs = 300,
  log = console.log,
}) {
  const draws = await readRecords(drawsPath);
  const prizes = await readRecords(prizesPath);
  const isStored = round => draws.has(round) && prizes.has(round);
  const latest = getLatestDrawnRound(now);
  const added = [];

  for (let round = latest; round >= 1; round -= 1) {
    if (isStored(round)) continue;

    const rows = await fetchRows(fetchImpl, round);
    if (!rows.some(row => row.ltEpsd === round)) {
      const drawnAt = new Date(`${getLottoDrawDate(round)}T20:35:00+09:00`);
      if (round === latest && now - drawnAt < PUBLISH_GRACE_MS) {
        log(`${round}회: 아직 결과가 없어 다음 실행에서 받습니다`);
        continue;
      }
      throw new Error(`${round}회: 결과를 찾지 못했습니다`);
    }

    for (const { draw, prize } of rows.map(parseRow)) {
      if (!isStored(draw.round)) added.push(draw.round);
      addRecord(draws, draw);
      addRecord(prizes, prize);
    }
    await sleep(delayMs);
  }

  if (added.length === 0) {
    log(
      `새로 받을 회차가 없습니다 (저장된 마지막 회차 ${Math.max(...draws.keys())}회)`
    );
    return;
  }

  await writeRecords(drawsPath, draws);
  await writeRecords(prizesPath, prizes);
  log(
    `${added.length}개 회차를 채웠습니다 (마지막 회차 ${Math.max(...draws.keys())}회)`
  );
}
