import type { PlayPhase } from './play-state.ts';

/** 처음 온 사람에게 주는 동전. 한 판에 하나를 쓴다. */
export const STARTING_COINS = 10;

/** 한 번에 넣을 수 있는 동전 수. 넣은 만큼 이어서 한다. */
export const COIN_AMOUNTS = [1, 3, 5] as const;

/** 동전을 넣은 뒤 남는 개수. 그만큼 없으면 null */
export function spendCoins(coins: number, amount: number): number | null {
  return coins >= amount ? coins - amount : null;
}

/** 고른 수만큼 동전이 없으면 넣을 수 있는 가장 큰 수로 낮춘다. */
export function affordableAmount(coins: number, amount: number): number {
  return Math.max(
    1,
    ...COIN_AMOUNTS.filter(option => option <= Math.min(coins, amount))
  );
}

/** 미션 보상이 생기기 전까지 시험용으로만 쓴다. 다 쓰면 처음 개수로 채운다. */
export function refillForTrial(coins: number): number {
  return coins > 0 ? coins : STARTING_COINS;
}

/**
 * 게임을 떠날 때 남는 동전. 넣어 두고 아직 안 한 판의 동전은 모두 돌려준다.
 * 하던 판의 동전은 스스로 나가면 내리기 전까지만,
 * 오류로 멈추면 결과가 나오기 전까지 돌려준다.
 */
export function refundOnLeave(
  coins: number,
  phase: PlayPhase,
  reason: 'exit' | 'failure',
  playsLeft = 0
): number {
  const isRefunded =
    reason === 'exit'
      ? phase === 'STARTING' || phase === 'AIMING'
      : phase !== 'READY' && phase !== 'RESULT';
  return coins + playsLeft + (isRefunded ? 1 : 0);
}
