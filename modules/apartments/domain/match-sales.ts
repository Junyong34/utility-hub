import type { PublicApartmentSaleItem } from '../../public-data/public.ts';
import type {
  ApartmentSaleRecord,
  ApartmentSalesCoverage,
} from './contract.ts';
import type { CollectedApartmentRecord } from './normalize.ts';

const SALES_SOURCE_LABEL = '국토교통부 아파트 매매 실거래가 자료';

export interface AttachSalesToComplexesInput {
  complexes: readonly CollectedApartmentRecord[];
  sales: readonly PublicApartmentSaleItem[];
  asOfDate: string;
  salesCollectionSucceeded?: boolean;
  requestedMonths?: readonly string[];
  succeededMonths?: readonly string[];
  failedMonths?: readonly string[];
}

export interface AttachSalesToComplexesResult {
  complexes: CollectedApartmentRecord[];
  salesCoverage: ApartmentSalesCoverage;
  matchedRows: number;
  unmatchedRows: number;
  cancelledRows: number;
  complexesWithSales: number;
  unmatchedSamples: Array<{
    legalDongName: string;
    aptName: string;
    roadAddress: string | null;
    jibun: string | null;
    count: number;
  }>;
}

export function buildRecentContractMonths(
  now: Date = new Date(),
  months = 12
): string[] {
  const kstDate = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const currentYear = kstDate.getUTCFullYear();
  const currentMonth = kstDate.getUTCMonth(); // 0-based
  const result: string[] = [];

  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const d = new Date(Date.UTC(currentYear, currentMonth - offset, 1));
    const yyyy = String(d.getUTCFullYear());
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    result.push(`${yyyy}${mm}`);
  }

  return result;
}

function normalizeToken(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, '');
}

function extractPhaseNumbers(name: string): string[] {
  const matches = [...name.matchAll(/(\d+)\s*차/g)].map(match =>
    String(Number.parseInt(match[1], 10))
  );
  return [...new Set(matches)].sort();
}

function extractComplexNumbers(name: string): {
  hyphenTokens: string[];
  danjiTokens: string[];
} {
  const hyphenTokens = [
    ...new Set(
      [...name.matchAll(/(\d+)-(\d+)/g)].map(
        match =>
          `${Number.parseInt(match[1], 10)}-${Number.parseInt(match[2], 10)}`
      )
    ),
  ].sort();

  const danjiTokens = [
    ...new Set(
      // `1,2단지`처럼 묶어 적은 이름은 단지 번호를 모두 꺼낸다.
      [
        ...name.matchAll(/(\d+(?:-\d+)?(?:\s*[,·]\s*\d+(?:-\d+)?)*)\s*단지/g),
      ].flatMap(match =>
        match[1].split(/[,·]/).map(token =>
          token
            .split('-')
            .map(part => String(Number.parseInt(part, 10)))
            .join('-')
        )
      )
    ),
  ].sort();

  return { hyphenTokens, danjiTokens };
}

function sameStringArray(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((val, index) => val === b[index]);
}

/** 한쪽이 여러 단지를 묶은 이름이면 다른 쪽 번호가 그 안에 모두 들어 있는지 본다. */
function isDanjiSubset(a: readonly string[], b: readonly string[]): boolean {
  return (
    a.every(token => b.includes(token)) || b.every(token => a.includes(token))
  );
}

function hasExplicitQualifierConflict(
  complexName: string,
  saleAptName: string
): boolean {
  const leftPhases = extractPhaseNumbers(complexName);
  const rightPhases = extractPhaseNumbers(saleAptName);
  if (
    leftPhases.length > 0 &&
    rightPhases.length > 0 &&
    !sameStringArray(leftPhases, rightPhases)
  ) {
    return true;
  }

  const leftNum = extractComplexNumbers(complexName);
  const rightNum = extractComplexNumbers(saleAptName);

  if (
    leftNum.hyphenTokens.length > 0 &&
    rightNum.hyphenTokens.length > 0 &&
    !sameStringArray(leftNum.hyphenTokens, rightNum.hyphenTokens)
  ) {
    return true;
  }

  if (leftNum.danjiTokens.length > 0 && rightNum.danjiTokens.length > 0) {
    if (!isDanjiSubset(leftNum.danjiTokens, rightNum.danjiTokens)) {
      return true;
    }
  }

  if (
    (leftNum.hyphenTokens.length > 0 && rightNum.danjiTokens.length > 0) ||
    (rightNum.hyphenTokens.length > 0 && leftNum.danjiTokens.length > 0)
  ) {
    const leftFlat =
      leftNum.hyphenTokens.length > 0
        ? leftNum.hyphenTokens
        : leftNum.danjiTokens;
    const rightFlat =
      rightNum.hyphenTokens.length > 0
        ? rightNum.hyphenTokens
        : rightNum.danjiTokens;
    if (!sameStringArray(leftFlat, rightFlat)) {
      return true;
    }
  }

  return false;
}

function hasStrictQualifierConflict(
  complexName: string,
  saleAptName: string
): boolean {
  if (hasExplicitQualifierConflict(complexName, saleAptName)) {
    return true;
  }

  const leftPhases = extractPhaseNumbers(complexName);
  const rightPhases = extractPhaseNumbers(saleAptName);
  if (!sameStringArray(leftPhases, rightPhases)) {
    return true;
  }

  const leftNum = extractComplexNumbers(complexName);
  const rightNum = extractComplexNumbers(saleAptName);

  if (!sameStringArray(leftNum.hyphenTokens, rightNum.hyphenTokens)) {
    return true;
  }

  if (leftNum.danjiTokens.length > 0 || rightNum.danjiTokens.length > 0) {
    if (!sameStringArray(leftNum.danjiTokens, rightNum.danjiTokens)) {
      return true;
    }
  }

  return false;
}

function hasBuildYearConflict(
  complex: CollectedApartmentRecord,
  sale: PublicApartmentSaleItem
): boolean {
  if (complex.approvalYear === undefined || sale.buildYear === null) {
    return false;
  }
  return Math.abs(complex.approvalYear - sale.buildYear) > 2;
}

function extractRoadKeys(addressList: readonly string[]): string[] {
  const keys = new Set<string>();
  for (const addr of addressList) {
    const match = addr.match(
      /([가-힣A-Za-z0-9]+(?:대로|로|길))\s+(\d+(?:-\d+)?)/
    );
    if (match) {
      keys.add(`${normalizeToken(match[1])}|${match[2]}`);
    }
  }
  return [...keys];
}

function buildSaleRoadKey(sale: PublicApartmentSaleItem): string | null {
  if (!sale.roadName || !sale.roadBuildingNumber) {
    return null;
  }
  return `${normalizeToken(sale.roadName)}|${sale.roadBuildingNumber}`;
}

function normalizeJibunNumber(raw: string): string | null {
  const cleaned = raw.trim().replace(/-$/, '');
  const match = cleaned.match(/^(\d+)(?:-(\d+))?$/);
  if (!match) {
    return null;
  }
  const main = String(Number.parseInt(match[1], 10));
  const sub = match[2] ? Number.parseInt(match[2], 10) : 0;
  return sub > 0 ? `${main}-${sub}` : main;
}

/** 읍·면의 번지는 리마다 따로 매기므로 리가 있으면 키에 함께 넣는다. */
function toJibunKey(ri: string | null, jibun: string): string {
  return ri ? `${ri}|${jibun}` : jibun;
}

function extractJibunKeys(
  legalDong: string,
  addressList: readonly string[]
): string[] {
  const keys = new Set<string>();
  const escapedDong = legalDong.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(
    `${escapedDong}\\s+(?:([가-힣0-9]+리)\\s+)?(\\d+(?:-\\d+)?)`
  );
  for (const addr of addressList) {
    const match = addr.match(pattern);
    if (match) {
      const normalized = normalizeJibunNumber(match[2]);
      if (normalized) {
        keys.add(toJibunKey(match[1] ?? null, normalized));
      }
    }
  }
  return [...keys];
}

/** 실거래는 읍·면 지역의 동 이름을 `통진읍 마송리`처럼 리까지 붙여 준다. */
function splitSaleLegalDong(legalDongName: string): {
  dong: string;
  ri: string | null;
} {
  const match = legalDongName.trim().match(/^(\S+[읍면])\s+(\S+리)$/);
  return match
    ? { dong: match[1], ri: match[2] }
    : { dong: legalDongName.trim(), ri: null };
}

function buildSaleJibunNumber(sale: PublicApartmentSaleItem): string | null {
  if (sale.bonbun) {
    const mainNum = Number.parseInt(sale.bonbun, 10);
    if (Number.isFinite(mainNum) && mainNum > 0) {
      const subNum = sale.bubun ? Number.parseInt(sale.bubun, 10) : 0;
      return subNum > 0 ? `${mainNum}-${subNum}` : String(mainNum);
    }
  }
  if (sale.jibun) {
    return normalizeJibunNumber(sale.jibun);
  }
  return null;
}

function buildSaleJibunKey(sale: PublicApartmentSaleItem): string | null {
  const jibun = buildSaleJibunNumber(sale);
  return jibun
    ? toJibunKey(splitSaleLegalDong(sale.legalDongName).ri, jibun)
    : null;
}

function buildNameVariants(rawName: string, legalDong: string): string[] {
  const variants = new Set<string>();
  const candidates = [
    rawName,
    rawName.replace(/\([^)]*\)/g, ' '),
    rawName.replace(/[()]/g, ' '),
  ];

  for (const base of candidates) {
    const trimmed = base.trim();
    const withoutDongPrefix = trimmed.startsWith(legalDong)
      ? trimmed.slice(legalDong.length).trim()
      : trimmed;

    for (const item of [trimmed, withoutDongPrefix]) {
      const compact = normalizeToken(item);
      if (compact) {
        variants.add(compact);
      }
      const withoutSuffix = normalizeToken(
        item.replace(/(?:주상복합|공동주택|아파트)\s*$/g, '')
      );
      if (withoutSuffix) {
        variants.add(withoutSuffix);
      }
    }
  }

  return [...variants];
}

interface IndexedComplex {
  record: CollectedApartmentRecord;
  roadKeys: Set<string>;
  jibunKeys: Set<string>;
  nameVariants: Set<string>;
}

function isAddressCompatibleCandidate(
  complex: CollectedApartmentRecord,
  sale: PublicApartmentSaleItem
): boolean {
  if (hasBuildYearConflict(complex, sale)) {
    return false;
  }
  return !hasExplicitQualifierConflict(complex.name, sale.aptName);
}

function isNameCompatibleCandidate(
  complex: CollectedApartmentRecord,
  sale: PublicApartmentSaleItem
): boolean {
  if (hasBuildYearConflict(complex, sale)) {
    return false;
  }
  return !hasStrictQualifierConflict(complex.name, sale.aptName);
}

/**
 * 같은 주소의 후보 중 거래를 연결할 단지를 고른다.
 * 후보가 여럿이면 거래명이 `1,2단지`처럼 그 단지들을 함께 적은 경우에만 모두 연결한다.
 */
function resolveAddressMatches(
  sale: PublicApartmentSaleItem,
  matches: readonly IndexedComplex[]
): readonly IndexedComplex[] {
  if (matches.length <= 1) {
    return matches;
  }
  // 같은 도로명주소에 여러 단지가 있으면 지번이 같은 단지로 좁힌다.
  const saleJibunKey = buildSaleJibunKey(sale);
  const sameJibun = saleJibunKey
    ? matches.filter(match => match.jibunKeys.has(saleJibunKey))
    : [];
  if (sameJibun.length > 0 && sameJibun.length < matches.length) {
    return resolveAddressMatches(sale, sameJibun);
  }
  const saleDanji = extractComplexNumbers(sale.aptName).danjiTokens;
  const matchDanji = matches.map(
    match => extractComplexNumbers(match.record.name).danjiTokens
  );
  const isCombinedSale =
    saleDanji.length > 1 &&
    matchDanji.every(tokens => tokens.length === 1) &&
    new Set(matchDanji.flat()).size === matches.length;
  return isCombinedSale ? matches : resolveByBuilderName(sale, matches);
}

interface BracketName {
  name: string;
  /** `주공4`처럼 이름 뒤에 붙은 단지 번호 */
  number: string | null;
}

/** `장미마을(동부)`, `덕유마을(주공4)`처럼 괄호에 적힌 이름과 단지 번호를 꺼낸다. */
function extractBracketNames(saleAptName: string): BracketName[] {
  return [...saleAptName.matchAll(/\(([^)]*)\)/g)]
    .flatMap(match => match[1].split(/[,·\s]+/))
    .map(token => {
      const numbered = token.match(/^([^\d-]{2,})(\d{1,2})$/);
      if (numbered) {
        return {
          name: numbered[1],
          number: String(Number.parseInt(numbered[2], 10)),
        };
      }
      return {
        name: token.replace(/\d+(?:-\d+)?\s*단지|[\d-]+|동$/g, ''),
        number: null,
      };
    })
    .filter(token => token.name.length >= 2);
}

/** 단지 이름이 그 번호의 단지(`주공4단지`, `2차`, `충무1`)인지 본다. */
function hasComplexNumber(complexName: string, bracket: BracketName): boolean {
  if (bracket.number === null) {
    return true;
  }
  const numbers = new Set([
    ...extractComplexNumbers(complexName).danjiTokens,
    ...extractPhaseNumbers(complexName),
  ]);
  const trailing = complexName.match(/(\d{1,2})(?!\d)(?!\s*[차단])/g) ?? [];
  trailing.forEach(value => numbers.add(String(Number.parseInt(value, 10))));
  return numbers.has(bracket.number);
}

/**
 * 같은 주소의 단지들을 괄호 속 시공사 이름(과 단지 번호)으로 가른다.
 * 이름마다 그 이름을 가진 단지가 하나뿐일 때만 연결하고, 여럿이면 연결하지 않는다.
 */
function resolveByBuilderName(
  sale: PublicApartmentSaleItem,
  matches: readonly IndexedComplex[]
): readonly IndexedComplex[] {
  const brackets = extractBracketNames(sale.aptName);
  if (brackets.length === 0) {
    return [];
  }
  const picked = new Set<IndexedComplex>();
  for (const bracket of brackets) {
    const owners = matches.filter(
      match =>
        match.record.name.includes(bracket.name) &&
        hasComplexNumber(match.record.name, bracket)
    );
    if (owners.length > 1) {
      return [];
    }
    owners.forEach(owner => picked.add(owner));
  }
  return [...picked];
}

function matchSaleToComplexes(
  sale: PublicApartmentSaleItem,
  dongCandidates: readonly IndexedComplex[],
  districtRoadCandidates: readonly IndexedComplex[]
): readonly IndexedComplex[] {
  const addressCompatible = dongCandidates.filter(candidate =>
    isAddressCompatibleCandidate(candidate.record, sale)
  );
  const saleRoadKey = buildSaleRoadKey(sale);
  if (saleRoadKey) {
    const roadMatches = addressCompatible.filter(candidate =>
      candidate.roadKeys.has(saleRoadKey)
    );
    if (roadMatches.length > 0) {
      return resolveAddressMatches(sale, roadMatches);
    }
  }

  const saleJibunKey = buildSaleJibunKey(sale);
  if (saleJibunKey) {
    const jibunMatches = addressCompatible.filter(candidate =>
      candidate.jibunKeys.has(saleJibunKey)
    );
    if (jibunMatches.length > 0) {
      return resolveAddressMatches(sale, jibunMatches);
    }
  }

  const saleVariants = buildNameVariants(
    sale.aptName,
    splitSaleLegalDong(sale.legalDongName).dong
  );
  const nameMatches = dongCandidates.filter(
    candidate =>
      isNameCompatibleCandidate(candidate.record, sale) &&
      saleVariants.some(variant => candidate.nameVariants.has(variant))
  );
  if (nameMatches.length > 0) {
    return nameMatches.length === 1 ? nameMatches : [];
  }

  // K-apt와 실거래 자료의 법정동이 다른 단지가 있다. 도로명주소는 시군구 안에서
  // 유일하므로, 준공연도까지 확인되면 법정동이 달라도 연결한다.
  return resolveAddressMatches(
    sale,
    districtRoadCandidates.filter(
      candidate =>
        candidate.record.approvalYear !== undefined &&
        sale.buildYear !== null &&
        isAddressCompatibleCandidate(candidate.record, sale)
    )
  );
}

function resolvePriorCompleteDate(
  complex: CollectedApartmentRecord
): string | null {
  if (complex.sales.coverage?.lastCompleteAsOfDate) {
    return complex.sales.coverage.lastCompleteAsOfDate;
  }
  if (complex.sales.coverage?.state === 'complete') {
    return complex.sales.asOfDate;
  }
  // 수집 범위 메타 도입 이전의 정상 수집본 호환: 유효 거래가 있거나 이전 정상 상태면 기준일을 보존한다.
  if (
    complex.sales.coverage === undefined &&
    (complex.sales.records.length > 0 ||
      complex.sales.status === 'fresh' ||
      complex.sales.status === 'delayed')
  ) {
    return complex.sales.asOfDate;
  }
  return null;
}

export function attachSalesToComplexes({
  complexes,
  sales,
  asOfDate,
  salesCollectionSucceeded,
  requestedMonths,
  succeededMonths,
  failedMonths,
}: AttachSalesToComplexesInput): AttachSalesToComplexesResult {
  const normalizedRequested = requestedMonths ? [...requestedMonths] : [];
  const normalizedSucceeded = succeededMonths ? [...succeededMonths] : [];
  const normalizedFailed = failedMonths ? [...failedMonths] : [];

  const hasExplicitMonths = requestedMonths !== undefined;
  const isCompleteSuccess = hasExplicitMonths
    ? normalizedRequested.length > 0 &&
      normalizedFailed.length === 0 &&
      normalizedSucceeded.length === normalizedRequested.length
    : salesCollectionSucceeded === true;
  const isFullFailure = hasExplicitMonths
    ? normalizedSucceeded.length === 0
    : salesCollectionSucceeded === false;
  const isPartialSuccess = !isCompleteSuccess && !isFullFailure;

  if (isFullFailure) {
    const failedComplexes = complexes.map(complex => {
      const priorCompleteDate = resolvePriorCompleteDate(complex);
      const hasPriorBaseline = priorCompleteDate !== null;
      const coverage: ApartmentSalesCoverage = {
        state: 'failed',
        requestedMonths: normalizedRequested,
        succeededMonths: [],
        failedMonths: normalizedFailed,
        lastCompleteAsOfDate: priorCompleteDate,
      };
      if (hasPriorBaseline) {
        return {
          ...complex,
          sales: {
            ...complex.sales,
            status:
              complex.sales.records.length > 0
                ? ('delayed' as const)
                : ('empty' as const),
            asOfDate: priorCompleteDate,
            coverage,
          },
        };
      }
      return {
        ...complex,
        sales: {
          ...complex.sales,
          status: 'missing' as const,
          asOfDate,
          coverage,
          exclusiveAreasM2: [],
          records: [],
          excludedCancelledCount: 0,
        },
      };
    });

    const datasetCompleteDate =
      failedComplexes.find(c => c.sales.coverage?.lastCompleteAsOfDate)?.sales
        .coverage?.lastCompleteAsOfDate ?? null;

    return {
      complexes: failedComplexes,
      salesCoverage: {
        state: 'failed',
        requestedMonths: normalizedRequested,
        succeededMonths: [],
        failedMonths: normalizedFailed,
        lastCompleteAsOfDate: datasetCompleteDate,
      },
      matchedRows: 0,
      unmatchedRows: 0,
      cancelledRows: 0,
      complexesWithSales: failedComplexes.filter(
        c => c.sales.records.length > 0
      ).length,
      unmatchedSamples: [],
    };
  }

  const byDongKey = new Map<string, IndexedComplex[]>();
  const byRoadKey = new Map<string, IndexedComplex[]>();
  const indexedList: IndexedComplex[] = [];

  for (const record of complexes) {
    const addresses = [
      record.roadAddress,
      record.jibunAddress,
      ...record.previousAddresses,
    ];
    const indexed: IndexedComplex = {
      record,
      roadKeys: new Set(extractRoadKeys(addresses)),
      jibunKeys: new Set(extractJibunKeys(record.legalDong, addresses)),
      nameVariants: new Set(buildNameVariants(record.name, record.legalDong)),
    };
    indexedList.push(indexed);
    const key = `${record.districtCode}|${record.legalDong}`;
    const bucket = byDongKey.get(key) ?? [];
    bucket.push(indexed);
    byDongKey.set(key, bucket);
    for (const roadKey of indexed.roadKeys) {
      const districtRoadKey = `${record.districtCode}|${roadKey}`;
      const roadBucket = byRoadKey.get(districtRoadKey) ?? [];
      roadBucket.push(indexed);
      byRoadKey.set(districtRoadKey, roadBucket);
    }
  }

  const activeByComplexId = new Map<string, ApartmentSaleRecord[]>();
  const cancelledCountByComplexId = new Map<string, number>();
  const unmatchedMap = new Map<
    string,
    {
      legalDongName: string;
      aptName: string;
      roadAddress: string | null;
      jibun: string | null;
      count: number;
    }
  >();

  let matchedRows = 0;
  let unmatchedRows = 0;
  let cancelledRows = 0;

  for (const sale of sales) {
    const key = `${sale.districtCode}|${splitSaleLegalDong(sale.legalDongName).dong}`;
    const dongCandidates = byDongKey.get(key) ?? [];
    const matches = matchSaleToComplexes(
      sale,
      dongCandidates,
      byRoadKey.get(`${sale.districtCode}|${buildSaleRoadKey(sale)}`) ?? []
    );

    if (matches.length === 0) {
      unmatchedRows += 1;
      const sampleKey = `${sale.legalDongName}|${sale.aptName}`;
      const existingSample = unmatchedMap.get(sampleKey);
      if (existingSample) {
        existingSample.count += 1;
      } else {
        unmatchedMap.set(sampleKey, {
          legalDongName: sale.legalDongName,
          aptName: sale.aptName,
          roadAddress:
            sale.roadName && sale.roadBuildingNumber
              ? `${sale.roadName} ${sale.roadBuildingNumber}`
              : null,
          jibun: sale.jibun,
          count: 1,
        });
      }
      continue;
    }

    matchedRows += 1;
    if (sale.status === 'cancelled') {
      cancelledRows += 1;
      for (const { record } of matches) {
        cancelledCountByComplexId.set(
          record.id,
          (cancelledCountByComplexId.get(record.id) ?? 0) + 1
        );
      }
      continue;
    }

    const saleRecord: ApartmentSaleRecord = {
      id: sale.sourceRecordKey,
      contractDate: sale.contractDate,
      exclusiveAreaM2: sale.exclusiveAreaM2,
      floor: sale.floor,
      priceWon: sale.priceWon,
      status: 'active',
      ...(sale.dealingType ? { dealingType: sale.dealingType } : {}),
      ...(sale.aptDong ? { aptDong: sale.aptDong } : {}),
      ...(sale.registrationDate
        ? { registrationDate: sale.registrationDate }
        : {}),
      ...(sale.landLeasehold === true ? { landLeasehold: true } : {}),
    };
    for (const { record } of matches) {
      const bucket = activeByComplexId.get(record.id) ?? [];
      bucket.push(saleRecord);
      activeByComplexId.set(record.id, bucket);
    }
  }

  let complexesWithSales = 0;
  const datasetCoverageState = isCompleteSuccess
    ? ('complete' as const)
    : ('partial' as const);

  const updatedComplexes = indexedList.map(({ record }) => {
    const priorCompleteDate = resolvePriorCompleteDate(record);

    if (isPartialSuccess && priorCompleteDate !== null) {
      if (record.sales.records.length > 0) {
        complexesWithSales += 1;
      }
      return {
        ...record,
        sales: {
          ...record.sales,
          status:
            record.sales.records.length > 0
              ? ('delayed' as const)
              : ('empty' as const),
          asOfDate: priorCompleteDate,
          coverage: {
            state: 'partial' as const,
            requestedMonths: normalizedRequested,
            succeededMonths: normalizedSucceeded,
            failedMonths: normalizedFailed,
            lastCompleteAsOfDate: priorCompleteDate,
          },
        },
      };
    }

    const records = [...(activeByComplexId.get(record.id) ?? [])].sort(
      (left, right) =>
        right.contractDate.localeCompare(left.contractDate) ||
        right.priceWon - left.priceWon ||
        left.id.localeCompare(right.id)
    );
    const exclusiveAreasM2 = [
      ...new Set(records.map(item => item.exclusiveAreaM2)),
    ].sort((a, b) => a - b);
    const excludedCancelledCount =
      cancelledCountByComplexId.get(record.id) ?? 0;

    if (records.length > 0) {
      complexesWithSales += 1;
    }

    const nextCompleteDate = isCompleteSuccess ? asOfDate : null;

    return {
      ...record,
      sales: {
        status: isPartialSuccess
          ? ('partial' as const)
          : records.length > 0
            ? ('fresh' as const)
            : ('empty' as const),
        asOfDate,
        sourceLabel: SALES_SOURCE_LABEL,
        coverage: {
          state: datasetCoverageState,
          requestedMonths: normalizedRequested,
          succeededMonths: normalizedSucceeded,
          failedMonths: normalizedFailed,
          lastCompleteAsOfDate: nextCompleteDate,
        },
        exclusiveAreasM2,
        records,
        excludedCancelledCount,
      },
    };
  });

  const unmatchedSamples = [...unmatchedMap.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 20);

  const datasetCompleteDate = isCompleteSuccess
    ? asOfDate
    : (updatedComplexes.find(c => c.sales.coverage?.lastCompleteAsOfDate)?.sales
        .coverage?.lastCompleteAsOfDate ?? null);

  return {
    complexes: updatedComplexes,
    salesCoverage: {
      state: datasetCoverageState,
      requestedMonths: normalizedRequested,
      succeededMonths: normalizedSucceeded,
      failedMonths: normalizedFailed,
      lastCompleteAsOfDate: datasetCompleteDate,
    },
    matchedRows,
    unmatchedRows,
    cancelledRows,
    complexesWithSales,
    unmatchedSamples,
  };
}
