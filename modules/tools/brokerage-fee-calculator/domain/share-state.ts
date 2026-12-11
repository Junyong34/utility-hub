import type { BrokerageDealType, BrokerageTaxType } from './calculation.ts';

/** URL 공유 상태. 키를 바꾸면 이미 공유된 링크가 깨진다. */
export interface BrokerageFeeQuery {
  dealType: BrokerageDealType;
  amount: string;
  deposit: string;
  monthlyRent: string;
  taxType: BrokerageTaxType;
}

export const DEFAULT_BROKERAGE_FEE_QUERY: BrokerageFeeQuery = {
  dealType: 'sale',
  amount: '500000000',
  deposit: '50000000',
  monthlyRent: '500000',
  taxType: 'general',
};
