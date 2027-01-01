import type { PlayPhase } from './play-state.ts';

/** 처음 온 사람에게 주는 동전. 한 판에 하나를 쓴다. */
export const STARTING_COINS = 15;

/** 한 번에 넣을 수 있는 동전 수. 넣은 만큼 이어서 한다. */
export const COIN_AMOUNTS = [1, 3, 5] as const;

/**
 * 동전을 주는 한 건. 어디서 주든 이 모양으로 만들어 receiveCoins에 넘긴다.
 * id가 같으면 한 번만 받는다. 미션은 미션마다 정해진 id를 쓴다.
 */
export interface CoinGrant {
  id: string;
  coins: number;
}

/** 동전은 이 파일의 함수로만 늘고 준다. */
export interface CoinWallet {
  /** 접시에 있는 동전 */
  coins: number;
  /** 이미 넣어 두어 동전 없이 이어서 할 수 있는 판 수 */
  playsLeft: number;
  /** 지금까지 받은 동전의 id */
  receivedIds: readonly string[];
}

export function createWallet(coins = STARTING_COINS): CoinWallet {
  return { coins, playsLeft: 0, receivedIds: [] };
}

export function receiveCoins(
  wallet: CoinWallet,
  { id, coins }: CoinGrant
): CoinWallet {
  if (wallet.receivedIds.includes(id)) return wallet;
  return {
    ...wallet,
    coins: wallet.coins + coins,
    receivedIds: [...wallet.receivedIds, id],
  };
}

/** 접시에도 기계에도 동전이 없는지 */
export function isBroke({ coins, playsLeft }: CoinWallet): boolean {
  return coins === 0 && playsLeft === 0;
}

/** 고른 수만큼 동전이 없으면 넣을 수 있는 가장 큰 수로 낮춘다. */
export function affordableAmount(coins: number, amount: number): number {
  return Math.max(
    1,
    ...COIN_AMOUNTS.filter(option => option <= Math.min(coins, amount))
  );
}

/** 동전을 넣고 첫 판을 시작한다. 그만큼 없으면 null */
export function insertCoins(
  wallet: CoinWallet,
  amount: number
): CoinWallet | null {
  if (wallet.coins < amount) return null;
  return {
    ...wallet,
    coins: wallet.coins - amount,
    playsLeft: wallet.playsLeft + amount - 1,
  };
}

/** 미리 넣어 둔 동전으로 다음 판을 시작한다. 없으면 null */
export function startLoadedPlay(wallet: CoinWallet): CoinWallet | null {
  if (wallet.playsLeft < 1) return null;
  return { ...wallet, playsLeft: wallet.playsLeft - 1 };
}

/**
 * 게임을 떠날 때 남는 동전. 넣어 두고 아직 안 한 판의 동전은 모두 돌려준다.
 * 하던 판의 동전은 스스로 나가면 내리기 전까지만,
 * 오류로 멈추면 결과가 나오기 전까지 돌려준다.
 */
export function refundOnLeave(
  wallet: CoinWallet,
  phase: PlayPhase,
  reason: 'exit' | 'failure'
): CoinWallet {
  const isRefunded =
    reason === 'exit'
      ? phase === 'STARTING' || phase === 'AIMING'
      : phase !== 'READY' && phase !== 'RESULT';
  return {
    ...wallet,
    coins: wallet.coins + wallet.playsLeft + (isRefunded ? 1 : 0),
    playsLeft: 0,
  };
}
