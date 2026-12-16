import type {
  ApartmentDetail,
  ApartmentDistrictSalesResponse,
  ApartmentSectionPayload,
  ApartmentSummary,
} from './contract.ts';

/** 펼쳐서 조회한 구역을 단지 상세에 채운다. */
export function mergeSectionPayload(
  detail: ApartmentDetail,
  payload: ApartmentSectionPayload
): ApartmentDetail {
  switch (payload.section) {
    case 'sales':
      return { ...detail, sales: payload.sales };
    case 'managementFee':
      return { ...detail, managementFee: payload.managementFee };
    case 'facilities':
      return {
        ...detail,
        facilities: payload.facilities,
        ...(payload.parkingInfo ? { parkingInfo: payload.parkingInfo } : {}),
      };
  }
}

/** 시군구 실거래 요약을 검색 결과에 채운다. 요약이 없는 단지는 그대로 둔다. */
export function mergeDistrictSales(
  complexes: readonly ApartmentSummary[],
  sales: ApartmentDistrictSalesResponse | null
): readonly ApartmentSummary[] {
  if (!sales) return complexes;
  return complexes.map(complex => {
    const summary = sales.salesById[complex.id];
    return summary ? { ...complex, ...summary } : complex;
  });
}
