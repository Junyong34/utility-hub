import assert from 'node:assert/strict';
import test from 'node:test';

import { estimateMovingTruck } from '../domain/estimate.ts';
import { T01_REQUEST } from '../domain/test-fixtures.ts';
import { createEstimateRunner } from './estimate-runner.ts';

/** 프로세스 경계인 Worker만 대신한다. 계산은 실제 함수로 한다. */
function createWorkerHost({ autoReply = true } = {}) {
  const workers = [];
  const createWorker = () => {
    const worker = {
      terminated: false,
      request: null,
      onmessage: null,
      onerror: null,
      onmessageerror: null,
      postMessage(request) {
        worker.request = structuredClone(request);
        if (autoReply) queueMicrotask(() => worker.reply());
      },
      reply() {
        if (worker.terminated) return;
        worker.onmessage?.({ data: estimateMovingTruck(worker.request) });
      },
      terminate() {
        worker.terminated = true;
      },
    };
    workers.push(worker);
    return worker;
  };
  return { workers, createWorker };
}

const EXPECTED = estimateMovingTruck(T01_REQUEST);

test('Worker가 계산한 결과를 돌려준다', async () => {
  const runner = createEstimateRunner(createWorkerHost().createWorker);

  assert.deepEqual(await runner.run(T01_REQUEST), EXPECTED);
});

test('새 요청이 오면 이전 요청은 null로 끝나고 이전 Worker는 종료된다', async () => {
  const { workers, createWorker } = createWorkerHost({ autoReply: false });
  const runner = createEstimateRunner(createWorker);

  const first = runner.run({ ...T01_REQUEST, requestId: 1 });
  const second = runner.run({ ...T01_REQUEST, requestId: 2 });
  workers[1].reply();

  assert.equal(await first, null);
  assert.equal((await second).requestId, 2);
  assert.equal(workers[0].terminated, true);
});

test('취소하면 계산 중인 요청이 null로 끝나고 Worker가 남지 않는다', async () => {
  const { workers, createWorker } = createWorkerHost({ autoReply: false });
  const runner = createEstimateRunner(createWorker);

  const pending = runner.run(T01_REQUEST);
  runner.cancel();

  assert.equal(await pending, null);
  assert.equal(
    workers.every(worker => worker.terminated),
    true
  );
});

test('Worker를 만들 수 없으면 나눠 계산해 같은 결과를 돌려준다', async () => {
  const runner = createEstimateRunner(() => {
    throw new Error('Worker unavailable');
  });

  assert.deepEqual(await runner.run(T01_REQUEST), EXPECTED);
});

test('Worker 실행이 실패하면 나눠 계산해 같은 결과를 돌려준다', async () => {
  const { workers, createWorker } = createWorkerHost({ autoReply: false });
  const runner = createEstimateRunner(createWorker);

  const pending = runner.run(T01_REQUEST);
  workers[0].onerror({ preventDefault() {} });

  assert.deepEqual(await pending, EXPECTED);
  assert.equal(workers[0].terminated, true);
});

test('나눠 계산하는 도중에도 취소할 수 있다', async () => {
  const runner = createEstimateRunner(() => {
    throw new Error('Worker unavailable');
  });

  const pending = runner.run(T01_REQUEST);
  runner.cancel();

  assert.equal(await pending, null);
});

test('계산 자체가 실패하면 요청을 거부한다', async () => {
  const runner = createEstimateRunner(() => {
    throw new Error('Worker unavailable');
  });

  await assert.rejects(runner.run({ ...T01_REQUEST, plans: null }));
});
