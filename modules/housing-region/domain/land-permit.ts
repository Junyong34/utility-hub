import { SIDO_RECORDS } from './administrative-districts.ts';

// 국토교통부 2026-12-18 발표 및 기존 지정 공고.
// https://www.korea.kr/briefing/pressReleaseView.do?newsId=156794486
const EXTENDED_DISTRICTS: ReadonlySet<string> = new Set([
  '41111', // 수원 장안
  '41115', // 수원 팔달
  '41117', // 수원 영통
  '41131', // 성남 수정
  '41133', // 성남 중원
  '41135', // 성남 분당
  '41173', // 안양 동안
  '41465', // 용인 수지
  '41290', // 과천
  '41210', // 광명
  '41430', // 의왕
  '41450', // 하남
]);

const SEPARATE_DISTRICTS: ReadonlySet<string> = new Set([
  '41597', // 화성 동탄
  '41463', // 용인 기흥
  '41310', // 구리
]);

const DISTRICT_CODES = new Set(
  SIDO_RECORDS.flatMap(({ districts }) => districts.map(([code]) => code))
);
const ANNOUNCED_ON = '2026-12-18';
const EXTENDED_START = '2025-10-20';
const ORIGINAL_END = '2026-12-31';
const RENEWAL_START = '2027-01-01';
const EXTENDED_END = '2027-06-30';
const SEPARATE_START = '2026-07-05';
const SEPARATE_END = '2027-12-31';

export interface LandPermitResolution {
  status: 'designated' | 'review' | 'outside' | 'unknown';
  /** 현재 지정 종료일 또는 마지막으로 확인한 종료일 */
  endDate: string | null;
  message: string;
}

function isCalendarDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith('0000')) {
    return false;
  }
  const parsed = new Date(date);
  return (
    Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
  );
}

/** 시·군·구 단위의 공고 범위와 기간을 확인한다. 개별 거래는 별도 확인이 필요하다. */
export function resolveLandPermit(
  code: string,
  date: string
): LandPermitResolution {
  if (!DISTRICT_CODES.has(code) || !isCalendarDate(date)) {
    return {
      status: 'unknown',
      endDate: null,
      message: '지역 코드와 기준일을 확인해 주세요.',
    };
  }

  const isExtended = code.startsWith('11') || EXTENDED_DISTRICTS.has(code);
  if (!isExtended && !SEPARATE_DISTRICTS.has(code)) {
    return {
      status: 'outside',
      endDate: null,
      message: `국토교통부 ${ANNOUNCED_ON} 발표의 서울·경기 아파트 지정 목록 밖입니다. 별도 지정 여부를 확인해 주세요.`,
    };
  }

  const startDate = isExtended ? EXTENDED_START : SEPARATE_START;
  const latestEndDate = isExtended ? EXTENDED_END : SEPARATE_END;
  const parcelNotice =
    code === '11170'
      ? ' 용산정비창 일대는 2026-12-18 발표에서 별도 지정 구역을 1년 연장하기로 했습니다. 기준일에 해당 필지가 포함되는지는 별도 공고에서 확인해 주세요.'
      : '';
  if (date < startDate) {
    return {
      status: 'review',
      endDate: null,
      message: `확인된 지정 시작일은 ${startDate}입니다. 기준일에 적용된 공고를 확인해 주세요.${parcelNotice}`,
    };
  }
  if (date > latestEndDate) {
    return {
      status: 'review',
      endDate: latestEndDate,
      message: `시·군·구 단위로 확인된 지정 기간은 ${latestEndDate}까지입니다. 기준일에 적용되는 후속 공고를 확인해 주세요.${parcelNotice}`,
    };
  }
  if (isExtended && date <= ORIGINAL_END) {
    return {
      status: 'designated',
      endDate: ORIGINAL_END,
      message: `${startDate}부터 ${ORIGINAL_END}까지 지정된 지역입니다. 국토교통부 ${ANNOUNCED_ON} 발표에 따라 ${RENEWAL_START}부터 ${EXTENDED_END}까지 연장됩니다.${parcelNotice}`,
    };
  }
  return {
    status: 'designated',
    endDate: latestEndDate,
    message: `국토교통부 ${ANNOUNCED_ON} 발표 기준 ${isExtended ? RENEWAL_START : SEPARATE_START}부터 ${latestEndDate}까지 지정된 지역입니다.${parcelNotice}`,
  };
}
