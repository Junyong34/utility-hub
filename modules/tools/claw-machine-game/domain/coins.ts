import type { PlayPhase } from './play-state.ts';

/** 처음 온 사람에게 주는 동전. 한 판에 하나를 쓴다. */
export const STARTING_COINS = 10;

/** 동전 하나를 넣은 뒤 남는 개수. 넣을 동전이 없으면 null */
export function spendCoin(coins: number): number | null {
  return coins >= 1 ? coins - 1 : null;
}

/** 미션 보상이 생기기 전까지 시험용으로만 쓴다. 다 쓰면 처음 개수로 채운다. */
export function refillForTrial(coins: number): number {
  return coins > 0 ? coins : STARTING_COINS;
}

/**
 * 판이 끝나기 전에 게임을 떠날 때 남는 동전. 스스로 나가면 내리기 전까지만,
 * 오류로 멈추면 결과가 나오기 전까지 돌려준다.
 */
export function refundOnLeave(
  coins: number,
  phase: PlayPhase,
  reason: 'exit' | 'failure'
): number {
  const isRefunded =
    reason === 'exit'
      ? phase === 'STARTING' || phase === 'AIMING'
      : phase !== 'READY' && phase !== 'RESULT';
  return isRefunded ? coins + 1 : coins;
}
