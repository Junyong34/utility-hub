import type { GaEventName, GaEventParams } from '@/shared/client/analytics';

import type { CoinOffer } from '../../domain/coin-offer.ts';
import type { MachineId } from '../../domain/machines.ts';

/**
 * 동전을 얼마나 다시 채우는지 세는 데 필요한 행동만 보낸다.
 * 페이지를 연 동안 시작은 한 번, 동전이 떨어진 것과 채운 것은 차례마다 한 번이다.
 */
export function createPlayTracker(
  send: (name: GaEventName, params: GaEventParams) => boolean
) {
  const sent = new Set<string>();
  const sendOnce = (key: string, name: GaEventName, params: GaEventParams) => {
    if (!sent.has(key) && send(name, params)) sent.add(key);
  };
  return {
    start: (machine: MachineId) =>
      sendOnce('start', 'claw_game_start', { machine }),
    coinsEmpty: ({ grant, round }: CoinOffer) =>
      sendOnce(`empty-${grant.id}`, 'claw_coin_empty', { round }),
    refill: ({ grant, round }: CoinOffer) =>
      sendOnce(`refill-${grant.id}`, 'claw_coin_refill', { round }),
  };
}
