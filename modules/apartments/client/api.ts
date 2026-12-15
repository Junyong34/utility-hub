'use client';

import type {
  ApartmentDetailResponse,
  ApartmentSearchResponse,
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
  options: { preferSampleData?: boolean; signal?: AbortSignal } = {}
): Promise<ApartmentDetailResponse> {
  const response = await fetch('/api/apartments/detail', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      complexId,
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
