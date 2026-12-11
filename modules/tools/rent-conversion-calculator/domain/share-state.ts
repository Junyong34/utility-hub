import type { ConversionMode, DepositChange } from './conversion.ts';
import { LEGAL_CAP_PERCENT } from './policies.ts';

/** URL 공유 상태. 키를 바꾸면 이미 공유된 링크가 깨진다. */
export interface RentConversionQuery {
  mode: ConversionMode;
  jeonse: string;
  keep: string;
  deposit: string;
  rent: string;
  change: DepositChange;
  amount: string;
  rate: string;
}

export const DEFAULT_RENT_CONVERSION_QUERY: RentConversionQuery = {
  mode: 'to-rent',
  jeonse: '300000000',
  keep: '100000000',
  deposit: '100000000',
  rent: '500000',
  change: 'up',
  amount: '50000000',
  rate: String(LEGAL_CAP_PERCENT),
};
