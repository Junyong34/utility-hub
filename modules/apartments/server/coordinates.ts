import { readFileSync, renameSync, writeFileSync, rmSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import type { CollectedApartmentsDataset } from '../domain/normalize.ts';
import {
  findAddresses,
  getBuildingCoordinates,
  type JusoOptions,
} from '../../public-data/server.ts';
import type { ApartmentSummary } from '../domain/contract.ts';

const missing = { coordinates: null, coordinateStatus: 'missing' } as const;
function normalizeRoadAddress(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/^서울시? /, '서울특별시 ');
}

export function complexRoadAddress({
  roadAddress,
  legalDong,
}: Pick<ApartmentSummary, 'roadAddress' | 'legalDong'>): string {
  const road = normalizeRoadAddress(roadAddress);
  // K-apt의 '서울특별시 용산구 한강로1가 한강대로 211'에서 법정동만 분리한다.
  const parts = road.split(' ');
  if (
    parts.length === 5 &&
    parts[0] === '서울특별시' &&
    parts[1].endsWith('구') &&
    parts[2] === legalDong &&
    /[로길]$/.test(parts[3]) &&
    /^\d+(-\d+)?$/.test(parts[4])
  ) {
    return `${parts[0]} ${parts[1]} ${parts[3]} ${parts[4]}`;
  }
  return road;
}

// K-apt and J1 disagree on the legal dong for these six addresses (reviewed 2026-12-16).
// Never generalize this to other buildings in 방화동.
const reviewedLots: Record<string, readonly [number, number]> = {
  'kapt-A10025641': [883, 1252],
  'kapt-A15722001': [857, 1478],
  'kapt-A15722106': [876, 1467],
  'kapt-A15722104': [859, 1181],
  'kapt-A15722004': [890, 1525],
  'kapt-A15784601': [863, 1171],
};
type CoordinateTarget = Pick<
  ApartmentSummary,
  'id' | 'name' | 'jibunAddress' | 'roadAddress' | 'legalDong' | 'districtCode'
>;
function matchesReviewedLot(
  complex: CoordinateTarget,
  address: { dong: string; buildingName: string; jibun: string }
) {
  const lots = reviewedLots[complex.id];
  return (
    lots &&
    complex.legalDong === '방화동' &&
    address.dong === '마곡동' &&
    complex.jibunAddress.startsWith(
      '서울특별시 강서구 방화동 ' + lots[0] + ' '
    ) &&
    address.jibun.startsWith('서울특별시 강서구 마곡동 ' + lots[1] + ' ') &&
    complex.name.replace(/아파트$/, '') ===
      address.buildingName.replace(/아파트$/, '')
  );
}
export async function resolveApartmentCoordinates(
  complex: CoordinateTarget,
  options: JusoOptions = {}
) {
  if (!complex.roadAddress) return missing;
  const road = complexRoadAddress(complex);
  const addresses = await findAddresses(road, options);
  if (!addresses.ok) return { ...missing, error: addresses.reason };
  const matches = addresses.data.filter(
    a =>
      normalizeRoadAddress(a.road) === road &&
      (a.dong === complex.legalDong || matchesReviewedLot(complex, a)) &&
      a.query.admCd.startsWith(complex.districtCode)
  );
  if (!matches.length) return missing;
  const buildingIds = new Set(matches.map(a => a.buildingId));
  if (
    matches.some(
      a => JSON.stringify(a.query) !== JSON.stringify(matches[0].query)
    )
  )
    return missing;
  const [address] = matches;
  const points = await getBuildingCoordinates(address.query, options);
  if (!points.ok) return { ...missing, error: points.reason };
  const [first] = points.data;
  // One physical entrance can be recorded for multiple building IDs with sub-metre offsets.
  if (new Set(points.data.map(p => p.buildingId)).size !== buildingIds.size)
    return missing;
  if (
    !first ||
    points.data.some(
      p =>
        !buildingIds.has(p.buildingId) ||
        points.data.some(
          other => Math.hypot(p.x - other.x, p.y - other.y) > 0.5
        )
    )
  )
    return missing;
  return {
    coordinateStatus: 'verified',
    coordinates: {
      lat: Number(first.lat.toFixed(6)),
      lng: Number(first.lng.toFixed(6)),
      sourceLabel:
        address.dong === complex.legalDong
          ? '행정안전부 도로명주소 출입구'
          : '행정안전부 도로명주소 출입구 (현행 마곡동 · K-apt 방화동)',
    },
  } as const;
}

export async function refreshApartmentCoordinates(
  outputPath: string,
  options: JusoOptions & { onlyMissing?: boolean } = {}
) {
  const original = readFileSync(outputPath, 'utf8');
  const data = JSON.parse(original) as CollectedApartmentsDataset;
  if (data.schemaVersion !== 1 || !data.complexes.length)
    throw new Error('Invalid apartment dataset');
  const roads = data.complexes.map(complexRoadAddress);
  let verified = 0;
  for (const [index, complex] of data.complexes.entries()) {
    const road = roads[index];
    if (
      options.onlyMissing &&
      complex.coordinateStatus === 'verified' &&
      complex.coordinates &&
      roads.indexOf(road) === roads.lastIndexOf(road)
    ) {
      verified++;
      continue;
    }
    let result =
      roads.indexOf(road) !== roads.lastIndexOf(road)
        ? missing
        : await resolveApartmentCoordinates(complex, options);
    if ('error' in result && result.error === 'quota' && !options.fetchImpl) {
      await delay(30000);
      result = await resolveApartmentCoordinates(complex, options);
    }
    if ('error' in result) return { ok: false, reason: result.error } as const;
    if (result.coordinates) verified++;
    Object.assign(complex, result);
    if (!options.fetchImpl) await delay(1200);
  }
  const temp = outputPath + '.' + process.pid + '.tmp';
  try {
    writeFileSync(temp, JSON.stringify(data, null, 2) + '\n', 'utf8');
    const saved = JSON.parse(
      readFileSync(temp, 'utf8')
    ) as CollectedApartmentsDataset;
    if (
      saved.complexes.length !== roads.length ||
      readFileSync(outputPath, 'utf8') !== original
    )
      throw new Error('Apartment dataset changed');
    renameSync(temp, outputPath);
  } finally {
    rmSync(temp, { force: true });
  }
  return { ok: true, verified, missing: roads.length - verified } as const;
}
