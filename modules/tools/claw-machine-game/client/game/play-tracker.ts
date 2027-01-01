import type { GaEventName, GaEventParams } from '@/shared/client/analytics';

import type { MachineId } from '../../domain/machines.ts';
import type { Reward } from '../../domain/progress.ts';

/**
 * 동전을 얼마나 다시 채우고 퀘스트를 얼마나 하는지 세는 데 필요한 행동만 보낸다.
 * 페이지를 연 동안 시작과 퀘스트 펼치기는 한 번, 동전이 떨어진 것과 채운 것은 차례마다 한 번이다.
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
    /** round는 몇 번째로 떨어졌는지. 1부터 센다. */
    coinsEmpty: (round: number) =>
      sendOnce(`empty-${round}`, 'claw_coin_empty', { round }),
    refill: (round: number) =>
      sendOnce(`refill-${round}`, 'claw_coin_refill', { round }),
    questOpen: () => sendOnce('quest-open', 'claw_quest_open', {}),
    rewards: (rewards: readonly Reward[]) => {
      for (const reward of rewards)
        if (reward.kind === 'quest')
          send('claw_quest_complete', { row: reward.row + 1 });
        else if (reward.kind === 'shelf')
          send('claw_shelf_complete', { round: reward.completions });
    },
  };
}
