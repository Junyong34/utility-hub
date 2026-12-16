import { canBeChoseong, getChoseong } from 'es-hangul';
import type {
  ApartmentCoordinates,
  ApartmentSaleRecord,
  ApartmentSummary,
} from './contract.ts';

const PYEONG_SQM = 3.3058;

export function normalizeSearchText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, '');
}

/**
 * 공백·대소문자를 정규화한 문자열에서 부분 문자열 또는 한글 자음(초성)·혼합 질의를 매칭한다.
 */
export function matchesHangulQuery(
  normalizedField: string,
  normalizedQuery: string
): boolean {
  if (!normalizedQuery) {
    return true;
  }

  if (normalizedField.includes(normalizedQuery)) {
    return true;
  }

  const queryChars = Array.from(normalizedQuery);
  const queryChoseongFlags = queryChars.map(char => canBeChoseong(char));
  if (!queryChoseongFlags.some(Boolean)) {
    return false;
  }

  const fieldChars = Array.from(normalizedField);
  if (fieldChars.length < queryChars.length) {
    return false;
  }

  const fieldChoseongs = fieldChars.map(char => getChoseong(char));
  const maxStart = fieldChars.length - queryChars.length;

  for (let start = 0; start <= maxStart; start += 1) {
    let matched = true;
    for (let offset = 0; offset < queryChars.length; offset += 1) {
      const fChar = fieldChars[start + offset];
      const qChar = queryChars[offset];

      if (queryChoseongFlags[offset]) {
        if (fChar !== qChar && fieldChoseongs[start + offset] !== qChar) {
          matched = false;
          break;
        }
      } else if (fChar !== qChar) {
        matched = false;
        break;
      }
    }

    if (matched) {
      return true;
    }
  }

  return false;
}

export function matchesApartmentQuery(
  complex: Pick<
    ApartmentSummary,
    | 'name'
    | 'phaseLabel'
    | 'sidoName'
    | 'districtName'
    | 'legalDong'
    | 'roadAddress'
    | 'jibunAddress'
  >,
  query: string
): boolean {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) {
    return true;
  }

  const haystacks = [
    complex.name,
    complex.phaseLabel ?? '',
    `${complex.name}${complex.phaseLabel ?? ''}`,
    complex.sidoName,
    complex.districtName,
    complex.legalDong,
    complex.roadAddress,
    complex.jibunAddress,
  ];

  return haystacks.some(field =>
    matchesHangulQuery(normalizeSearchText(field), normalizedQuery)
  );
}

export function filterActiveSales(records: readonly ApartmentSaleRecord[]): {
  activeRecords: ApartmentSaleRecord[];
  excludedCancelledCount: number;
} {
  const activeRecords: ApartmentSaleRecord[] = [];
  let excludedCancelledCount = 0;

  for (const record of records) {
    if (record.status === 'cancelled') {
      excludedCancelledCount += 1;
      continue;
    }
    activeRecords.push(record);
  }

  activeRecords.sort(
    (a, b) =>
      b.contractDate.localeCompare(a.contractDate) ||
      b.priceWon - a.priceWon ||
      a.id.localeCompare(b.id)
  );

  return {
    activeRecords,
    excludedCancelledCount,
  };
}

export interface ProjectedMarker {
  id: string;
  name: string;
  lat: number;
  lng: number;
  xPct: number;
  yPct: number;
}

export interface CoordinateBoundsResult {
  hasMarkers: boolean;
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
  projectedMarkers: ProjectedMarker[];
}

export function computeCoordinateBounds(
  complexes: ReadonlyArray<{
    id: string;
    name: string;
    coordinates: ApartmentCoordinates | null;
  }>
): CoordinateBoundsResult {
  const valid = complexes.filter(
    (
      item
    ): item is {
      id: string;
      name: string;
      coordinates: ApartmentCoordinates;
    } => item.coordinates !== null
  );

  if (valid.length === 0) {
    return {
      hasMarkers: false,
      minLat: 0,
      maxLat: 0,
      minLng: 0,
      maxLng: 0,
      projectedMarkers: [],
    };
  }

  const lats = valid.map(item => item.coordinates.lat);
  const lngs = valid.map(item => item.coordinates.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  const latSpan = Math.max(0.005, maxLat - minLat);
  const lngSpan = Math.max(0.005, maxLng - minLng);

  const projectedMarkers = valid.map(item => {
    const xRatio =
      maxLng === minLng ? 0.5 : (item.coordinates.lng - minLng) / lngSpan;
    const yRatio =
      maxLat === minLat ? 0.5 : (maxLat - item.coordinates.lat) / latSpan;

    return {
      id: item.id,
      name: item.name,
      lat: item.coordinates.lat,
      lng: item.coordinates.lng,
      xPct: Math.round((14 + xRatio * 72) * 10) / 10,
      yPct: Math.round((16 + yRatio * 68) * 10) / 10,
    };
  });

  return {
    hasMarkers: true,
    minLat,
    maxLat,
    minLng,
    maxLng,
    projectedMarkers,
  };
}

export function formatAreaWithPyeong(areaM2: number): string {
  const pyeong = Math.round((areaM2 / PYEONG_SQM) * 10) / 10;
  return `전용 ${areaM2}㎡ (약 ${pyeong.toFixed(1)}평)`;
}
