'use client';

import type {
  ApartmentDetailResponse,
  ApartmentDistrictSalesResponse,
  ApartmentSearchResponse,
  ApartmentSectionKey,
  ApartmentSectionResponse,
} from '../domain/contract.ts';

export async function fetchApartmentSearch(
  params: { query?: string; districtCode?: string; preferSampleData?: boolean },
  signal?: AbortSignal
): Promise<ApartmentSearchResponse> {
  const response = await fetch('/api/apartments/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
    cache: 'no-store',
    signal,
  });

  if (!response.ok) {
    throw new Error('단지 검색 결과를 불러오지 못했습니다.');
  }

  return (await response.json()) as ApartmentSearchResponse;
}

export async function fetchApartmentDetail(
  complexId: string,
  options: {
    districtCode?: string;
    preferSampleData?: boolean;
    signal?: AbortSignal;
  } = {}
): Promise<ApartmentDetailResponse> {
  const response = await fetch('/api/apartments/detail', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      complexId,
      ...(options.districtCode ? { districtCode: options.districtCode } : {}),
      ...(options.preferSampleData ? { preferSampleData: true } : {}),
    }),
    cache: 'no-store',
    signal: options.signal,
  });

  if (!response.ok) {
    throw new Error('단지 상세 정보를 불러오지 못했습니다.');
  }

  return (await response.json()) as ApartmentDetailResponse;
}

const LIVE_DATA_ERROR =
  '공공데이터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.';

/** 서버가 만든 안내 문구를 그대로 보여줄 수 있는 조회 오류 */
export class LiveDataError extends Error {}

async function postLiveData<T>(
  path: string,
  body: unknown,
  signal?: AbortSignal
): Promise<T> {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
    signal,
  });
  if (!response.ok) {
    const failure = (await response.json().catch(() => null)) as {
      error?: unknown;
    } | null;
    throw new LiveDataError(
      typeof failure?.error === 'string' ? failure.error : LIVE_DATA_ERROR
    );
  }
  return (await response.json()) as T;
}

export function getLiveDataErrorMessage(error: unknown): string {
  return error instanceof LiveDataError ? error.message : LIVE_DATA_ERROR;
}

export function fetchApartmentSection(
  params: {
    districtCode: string;
    complexId: string;
    section: ApartmentSectionKey;
  },
  signal?: AbortSignal
): Promise<ApartmentSectionResponse> {
  return postLiveData('/api/apartments/section', params, signal);
}

export function fetchDistrictSales(
  districtCode: string,
  signal?: AbortSignal
): Promise<ApartmentDistrictSalesResponse> {
  return postLiveData(
    '/api/apartments/district-sales',
    { districtCode },
    signal
  );
}
