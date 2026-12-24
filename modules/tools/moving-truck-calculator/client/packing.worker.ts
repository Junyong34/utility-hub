import { estimateMovingTruck } from '../domain/estimate.ts';
import type { EstimateRequest } from '../domain/types.ts';

self.onmessage = (event: MessageEvent<EstimateRequest>) => {
  self.postMessage(estimateMovingTruck(event.data));
};
