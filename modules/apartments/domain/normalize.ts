import type {
  PublicComplexFacilities,
  PublicComplexListItem,
  PublicComplexProfile,
} from '../../public-data/public.ts';
import type {
  ApartmentDetail,
  ApartmentFacilityItem,
  ApartmentSalesCoverage,
} from './contract.ts';

export interface CollectedApartmentRecord extends ApartmentDetail {
  kaptCode: string;
  previousAddresses: string[];
}

export interface CollectedApartmentsDataset {
  schemaVersion: 1;
  regionLabel: string;
  districtCode: string;
  legalDongs: string[];
  collectedAt: string;
  asOfDate: string;
  sourceLabel: string;
  salesCoverage?: ApartmentSalesCoverage;
  complexes: CollectedApartmentRecord[];
}

export interface ExistingCollectedAddressRecord {
  kaptCode: string;
  id: string;
  roadAddress: string;
  jibunAddress: string;
  previousAddresses?: string[];
}

export interface NormalizeCollectedComplexesInput {
  listItems: readonly PublicComplexListItem[];
  profilesByCode: ReadonlyMap<string, PublicComplexProfile>;
  facilitiesByCode: ReadonlyMap<string, PublicComplexFacilities>;
  existingByCode?: ReadonlyMap<string, ExistingCollectedAddressRecord>;
  asOfDate: string;
}

export function sanitizePublicLabel(text: string): string {
  return text
    .replace(/\((?:A06\s*연동\s*전)\)/g, '(자료 없음)')
    .replace(
      /\s*\((?:A\d{2}(?:\s*(?:검증용|테스트용|연동\s*전|네이버\s*지도\s*SDK\s*연동\s*예정))?|D\d(?:[~·\-]D?\d)*(?:\s*연동\s*전)?)\)/g,
      ''
    )
    .replace(/\(\s*D[1-6]\s*·\s*/g, '(')
    .replace(/\bD[1-6]\s*[·~-]\s*D?[1-6]\b/g, '')
    .replace(/\((?:D[1-6])\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s*·\s*$/g, '')
    .trim();
}

function extractPhaseLabel(name: string): string | undefined {
  const match = name.match(/(?:\s|^)(\d+(?:차|단지))(?:\s|$|\()/);
  return match ? match[1] : undefined;
}

export function formatParkingInfo(
  facilities: PublicComplexFacilities | undefined
): string | undefined {
  if (!facilities) {
    return undefined;
  }

  const ground = facilities.parkingGround;
  const underground = facilities.parkingUnderground;
  if (ground === null && underground === null) {
    return undefined;
  }

  const total = (ground ?? 0) + (underground ?? 0);
  if (ground !== null && underground !== null) {
    return `총 ${total.toLocaleString('ko-KR')}대 (지상 ${ground.toLocaleString('ko-KR')}대 · 지하 ${underground.toLocaleString('ko-KR')}대)`;
  }

  return `총 ${total.toLocaleString('ko-KR')}대`;
}

export function buildFacilityItems(
  facilities: PublicComplexFacilities | undefined
): ApartmentFacilityItem[] {
  if (!facilities) {
    return [];
  }

  const items: ApartmentFacilityItem[] = [];

  if (facilities.subwayStation || facilities.subwayLine) {
    const stationLabel = [facilities.subwayLine, facilities.subwayStation]
      .filter(Boolean)
      .join(' ');
    items.push({
      category: 'subway',
      name: stationLabel || '인근 지하철역',
      distanceType: 'registered',
      distanceLabel: facilities.subwayWalkTime
        ? `도보 ${facilities.subwayWalkTime} (K-apt 등록 기준)`
        : '인근 역 등록됨',
    });
  }

  if (facilities.busWalkTime) {
    items.push({
      category: 'bus',
      name: '인근 버스정류장',
      distanceType: 'registered',
      distanceLabel: `도보 ${facilities.busWalkTime} (K-apt 등록 기준)`,
    });
  }

  if (facilities.educationFacility) {
    items.push({
      category: 'school',
      name: facilities.educationFacility,
      distanceType: 'registered',
      distanceLabel: '단지 인근 교육시설 등록',
      note: '인근 학교 정보이며 실제 배정 학군은 교육청 확인이 필요합니다.',
    });
  }

  if (facilities.convenientFacility) {
    items.push({
      category: 'convenience',
      name: facilities.convenientFacility,
      distanceType: 'registered',
      distanceLabel: '단지 인근 편의시설 등록',
    });
  }

  return items;
}

function buildPreviousAddresses({
  existing,
  roadAddress,
  jibunAddress,
}: {
  existing: ExistingCollectedAddressRecord | undefined;
  roadAddress: string;
  jibunAddress: string;
}): string[] {
  if (!existing) {
    return [];
  }

  const history = new Set(existing.previousAddresses ?? []);
  if (existing.roadAddress && existing.roadAddress !== roadAddress) {
    history.add(existing.roadAddress);
  }
  if (
    existing.jibunAddress &&
    existing.jibunAddress !== jibunAddress &&
    existing.jibunAddress !== existing.roadAddress
  ) {
    history.add(existing.jibunAddress);
  }

  return [...history];
}

export function normalizeCollectedComplexes({
  listItems,
  profilesByCode,
  facilitiesByCode,
  existingByCode,
  asOfDate,
}: NormalizeCollectedComplexesInput): CollectedApartmentRecord[] {
  const nameCounts = new Map<string, number>();
  for (const item of listItems) {
    const key = item.kaptName.trim();
    nameCounts.set(key, (nameCounts.get(key) ?? 0) + 1);
  }

  const records: CollectedApartmentRecord[] = [];

  for (const item of listItems) {
    const profile = profilesByCode.get(item.kaptCode);
    const facilities = facilitiesByCode.get(item.kaptCode);
    const existing = existingByCode?.get(item.kaptCode);

    const baseLocation = [
      item.sidoName,
      item.sigunguName,
      item.legalDongName,
      item.riName,
    ]
      .filter(Boolean)
      .join(' ');

    const jibunAddress = profile?.jibunAddress ?? baseLocation;
    const roadAddress = profile?.roadAddress ?? jibunAddress;
    const displayName = profile?.kaptName ?? item.kaptName;
    const phaseLabel = extractPhaseLabel(displayName);
    const isDuplicateName = (nameCounts.get(item.kaptName.trim()) ?? 0) > 1;
    const parkingInfo = formatParkingInfo(facilities);
    const facilityItems = buildFacilityItems(facilities);

    const disambiguationNote = isDuplicateName
      ? `${item.legalDongName} · ${roadAddress}${profile?.approvalYear ? ` (${profile.approvalYear}년)` : ''}`
      : undefined;

    records.push({
      id: `kapt-${item.kaptCode}`,
      kaptCode: item.kaptCode,
      name: displayName,
      ...(phaseLabel ? { phaseLabel } : {}),
      districtCode: item.bjdCode.slice(0, 5),
      sidoName: item.sidoName,
      districtName: item.sigunguName,
      legalDong: item.legalDongName,
      roadAddress,
      jibunAddress,
      ...(profile?.approvalYear !== null && profile?.approvalYear !== undefined
        ? { approvalYear: profile.approvalYear }
        : {}),
      ...(profile?.households !== null && profile?.households !== undefined
        ? { households: profile.households }
        : {}),
      ...(profile?.buildingsCount !== null &&
      profile?.buildingsCount !== undefined
        ? { buildingsCount: profile.buildingsCount }
        : {}),
      ...(profile?.heatingType ? { heatingType: profile.heatingType } : {}),
      ...(parkingInfo ? { parkingInfo } : {}),
      coordinates: null,
      coordinateStatus: 'missing',
      ...(disambiguationNote ? { disambiguationNote } : {}),
      isSampleData: false,
      previousAddresses: buildPreviousAddresses({
        existing,
        roadAddress,
        jibunAddress,
      }),
      sales: {
        status: 'empty',
        asOfDate,
        sourceLabel: '실거래 확인 예정',
        exclusiveAreasM2: [],
        records: [],
        excludedCancelledCount: 0,
      },
      managementFee: {
        status: 'missing',
        referenceMonth: null,
        sourceLabel: '관리비 자료 없음',
        unitLabel: '미집계 (고지서 기준 직접 입력)',
        items: [],
        includedItems: [],
        excludedItems: ['공용관리비·개별사용료(자료 없음)'],
        monthlyEstimatePerHouseholdWon: null,
        canAutoConvert: false,
        note: '관리비 참고 자료가 없으므로 리포트에서 고지서 금액을 직접 입력할 수 있습니다.',
      },
      facilities: {
        status: facilityItems.length > 0 ? 'fresh' : 'missing',
        asOfDate,
        sourceLabel: '국토교통부 K-apt 공동주택 기본정보',
        items: facilityItems,
      },
    });
  }

  return records.sort(
    (left, right) =>
      left.legalDong.localeCompare(right.legalDong, 'ko') ||
      left.name.localeCompare(right.name, 'ko') ||
      left.kaptCode.localeCompare(right.kaptCode)
  );
}
