import type { CoinGrant, CoinWallet } from './coin-wallet.ts';

/** 버튼 한 번에 채워 주는 동전 */
export const TOP_UP_COINS = 5;

/** 동전이 떨어졌을 때 화면이 보여 줄 말과, 버튼을 누르면 받을 동전 */
export interface CoinOffer {
  message: string;
  action: string;
  grant: CoinGrant;
  /** 몇 번째로 다시 채우는지. 1부터 센다. */
  round: number;
}

/**
 * 동전을 다 썼을 때 다시 채우는 방법을 고른다. 아직 할 판이 있으면 null이다.
 * 지금은 조건 없이 5개를 준다. 미션으로 바꿀 때 이 함수만 고치면 된다.
 * 미션 진행도를 인자로 더 받아, 끝낸 미션의 보상을 grant에 담아 돌려준다.
 */
export function findCoinOffer(wallet: CoinWallet): CoinOffer | null {
  if (wallet.coins > 0 || wallet.playsLeft > 0) return null;
  const round =
    wallet.receivedIds.filter(id => id.startsWith('top-up-')).length + 1;
  return {
    message: '동전을 다 썼어요',
    action: `동전 ${TOP_UP_COINS}개 추가하기`,
    // 버튼이 두 번 눌려도 같은 id라서 한 번만 들어온다.
    grant: { id: `top-up-${round}`, coins: TOP_UP_COINS },
    round,
  };
}
