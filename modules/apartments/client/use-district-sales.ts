'use client';

import * as React from 'react';
import type { ApartmentDistrictSalesResponse } from '../public.ts';
import { fetchDistrictSales, getLiveDataErrorMessage } from './api.ts';
import {
  districtSalesCacheKey,
  readApartmentCache,
  writeApartmentCache,
} from './apartment-cache.ts';

export type DistrictSalesStatus = 'idle' | 'loading' | 'ready' | 'error';

interface DistrictSalesState {
  status: DistrictSalesStatus;
  sales: ApartmentDistrictSalesResponse | null;
  error: string | null;
}

const IDLE: DistrictSalesState = { status: 'idle', sales: null, error: null };

function isComplete(sales: ApartmentDistrictSalesResponse): boolean {
  return Object.values(sales.salesById).every(
    item => item.salesCoverageState === 'complete'
  );
}

/**
 * 선택한 시군구의 실거래 요약. 사용자가 요청했을 때만 서버에 조회한다.
 * 다시 조회하다 실패하면 먼저 받은 거래를 그대로 둔다.
 */
export function useDistrictSales() {
  const [state, setState] = React.useState<DistrictSalesState>(IDLE);
  const abortRef = React.useRef<AbortController | null>(null);

  React.useEffect(() => () => abortRef.current?.abort(), []);

  /** 브라우저에 남은 자료만 확인한다. 네트워크 요청은 보내지 않는다. */
  const restoreFromBrowser = React.useCallback((districtCode: string) => {
    abortRef.current?.abort();
    abortRef.current = null;
    const sales = readApartmentCache<ApartmentDistrictSalesResponse>(
      districtSalesCacheKey(districtCode)
    );
    setState(sales ? { status: 'ready', sales, error: null } : IDLE);
    return sales;
  }, []);

  const load = React.useCallback(
    async (districtCode: string, { refresh = false } = {}) => {
      if (!refresh) {
        const cached = restoreFromBrowser(districtCode);
        if (cached) return cached;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setState(prev => ({
        status: 'loading',
        sales: refresh ? prev.sales : null,
        error: null,
      }));

      try {
        const sales = await fetchDistrictSales(districtCode, controller.signal);
        if (controller.signal.aborted) return null;
        if (isComplete(sales)) {
          writeApartmentCache(districtSalesCacheKey(districtCode), sales);
        }
        setState({ status: 'ready', sales, error: null });
        return sales;
      } catch (error) {
        if (!controller.signal.aborted) {
          setState(prev => ({
            status: 'error',
            sales: prev.sales,
            error: getLiveDataErrorMessage(error),
          }));
        }
        return null;
      }
    },
    [restoreFromBrowser]
  );

  const reset = React.useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setState(IDLE);
  }, []);

  return {
    ...state,
    /** 일부 계약월을 받지 못해 빠진 거래가 있을 수 있는 상태 */
    incomplete: state.sales !== null && !isComplete(state.sales),
    load,
    restoreFromBrowser,
    reset,
  };
}
