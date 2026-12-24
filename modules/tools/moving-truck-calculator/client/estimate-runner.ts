import { estimateInSteps } from '../domain/estimate.ts';
import type { EstimateRequest, EstimateResult } from '../domain/types.ts';
import type { EstimateRunner } from './contracts.ts';

type WorkerPort = Pick<
  Worker,
  'onmessage' | 'onerror' | 'onmessageerror' | 'postMessage' | 'terminate'
>;

function createPackingWorker(): WorkerPort {
  return new Worker(new URL('./packing.worker.ts', import.meta.url), {
    type: 'module',
  });
}

/** Worker를 쓸 수 없을 때 조합마다 화면에 차례를 넘기며 계산한다. */
async function runInSteps(
  request: EstimateRequest,
  signal: AbortSignal
): Promise<EstimateResult | null> {
  const steps = estimateInSteps(request);
  while (true) {
    await new Promise(resolve => setTimeout(resolve, 0));
    if (signal.aborted) return null;
    const step = steps.next();
    if (step.done) return step.value;
  }
}

/**
 * 요청마다 새 Worker를 쓰고 끝나면 종료한다. 이전 요청의 결과가 섞이지 않고
 * 페이지를 떠난 뒤에 남는 Worker도 없다.
 */
export function createEstimateRunner(
  createWorker: () => WorkerPort = createPackingWorker
): EstimateRunner {
  let controller: AbortController | null = null;

  const runInWorker = (request: EstimateRequest, signal: AbortSignal) =>
    new Promise<EstimateResult | null>((resolve, reject) => {
      const worker = createWorker();
      const stop = () => {
        signal.removeEventListener('abort', handleAbort);
        worker.terminate();
      };
      const handleAbort = () => {
        stop();
        resolve(null);
      };
      const handleFailure = () => {
        stop();
        reject(new Error('Packing worker failed'));
      };
      signal.addEventListener('abort', handleAbort);
      worker.onmessage = event => {
        stop();
        resolve(event.data);
      };
      worker.onerror = event => {
        event.preventDefault();
        handleFailure();
      };
      worker.onmessageerror = handleFailure;
      worker.postMessage(request);
    });

  const cancel = () => {
    controller?.abort();
    controller = null;
  };

  return {
    async run(request) {
      cancel();
      controller = new AbortController();
      const { signal } = controller;
      try {
        return await runInWorker(request, signal);
      } catch {
        return runInSteps(request, signal);
      }
    },
    cancel,
  };
}
