import { isBroke, type CoinWallet } from './coin-wallet.ts';

export const REFILL_COINS = 3;
export const REFILL_WAIT_MS = 2 * 60 * 1000;

/** 동전이 떨어졌을 때 무료로 채워 주는 일의 진행 */
export interface Refill {
  /** 지금까지 받은 횟수. 처음 한 번은 기다리지 않는다. */
  taken: number;
  /** 다음 동전이 나오는 시각(ms). 기다리는 중이 아니면 null */
  readyAt: number | null;
}

export interface Purse {
  wallet: CoinWallet;
  refill: Refill;
}

export const NEW_REFILL: Refill = { taken: 0, readyAt: null };

/** 기다리지 않고 받을 수 있는지. 처음 떨어졌을 때 한 번만 그렇다. */
export function canRefillNow({ wallet, refill }: Purse): boolean {
  return isBroke(wallet) && refill.taken === 0;
}

function takeRefill<T extends Purse>(purse: T): T {
  return {
    ...purse,
    wallet: { ...purse.wallet, coins: purse.wallet.coins + REFILL_COINS },
    refill: { taken: purse.refill.taken + 1, readyAt: null },
  };
}

/** 버튼을 눌러 첫 충전을 받는다. 받을 수 없으면 그대로다. */
export function takeFirstRefill<T extends Purse>(purse: T): T {
  return canRefillNow(purse) ? takeRefill(purse) : purse;
}

/**
 * 시각에 맞춰 충전을 진행한다. 바뀐 것이 없으면 받은 값을 그대로 돌려준다.
 * 오래 비웠다 와도 한 번만 준다.
 */
export function advanceRefill<T extends Purse>(purse: T, now: number): T {
  const { wallet, refill } = purse;
  const wait = (readyAt: number | null): T => ({
    ...purse,
    refill: { ...refill, readyAt },
  });
  if (!isBroke(wallet) || refill.taken === 0)
    return refill.readyAt === null ? purse : wait(null);
  if (refill.readyAt !== null && refill.readyAt <= now)
    return takeRefill(purse);
  const latest = now + REFILL_WAIT_MS;
  // 기기 시계를 뒤로 돌려도 정한 시간보다 오래 기다리지 않는다.
  return refill.readyAt === null || refill.readyAt > latest
    ? wait(latest)
    : purse;
}

/** 남은 시간을 분과 초로 적는다. */
export function formatWait(readyAt: number, now: number): string {
  const seconds = Math.max(
    0,
    Math.ceil(Math.min(REFILL_WAIT_MS, readyAt - now) / 1000)
  );
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
