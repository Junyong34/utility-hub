import { addMonths, formatISO, isValid, parseISO } from 'date-fns';
import {
  depositRegion,
  subscriptionRegion,
  type SubscriptionDesignation,
} from '../../../housing-region/public.ts';
import type {
  EligibilityCheck,
  EligibilityStatus,
} from '../../../../shared/contracts/eligibility.ts';
import { PRIORITY_POLICY as policy } from './policies.ts';

export interface PriorityInput {
  notice: string;
  joined: string;
  account: 'combined' | 'savings' | 'deposit' | 'installment';
  district: string;
  address: string;
  designation: SubscriptionDesignation;
  area: number | null;
  head: boolean | null;
  homes: number | null;
  won: boolean | null;
  deposit: number | null;
  payments: number | null;
  nextPayment: string | null;
  installment?: { month: string; amount: number } | null;
}
interface Condition extends EligibilityCheck {
  id: string;
  label: string;
}

export function recognizedPayment(month: string, amount: number): number {
  return Math.min(
    amount,
    month < policy.capChange ? policy.oldCap : policy.cap
  );
}

function valid(day: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && isValid(parseISO(day));
}
function later(day: string, months: number): string {
  return formatISO(addMonths(parseISO(day), months), {
    representation: 'date',
  });
}
function check(
  id: string,
  label: string,
  ok: boolean | null,
  reason: string
): Condition {
  return {
    id,
    label,
    status: ok === null ? 'needs-review' : ok ? 'met' : 'unmet',
    reason,
  };
}

function summarize(
  checks: Condition[],
  notice: string,
  anniversary: string,
  completion: string | null
) {
  const status: EligibilityStatus = checks.some(c => c.status === 'unmet')
    ? 'unmet'
    : checks.some(c => c.status === 'needs-review')
      ? 'needs-review'
      : 'met';
  const blocked = checks.some(
    c => c.status !== 'met' && c.id !== 'term' && c.id !== 'payments'
  );
  const expected =
    blocked || !completion ? null : [notice, anniversary, completion].sort()[2];
  return { status, checks, expected };
}

export function checkPriority(input: PriorityInput) {
  const {
    notice,
    joined,
    account,
    district,
    address,
    designation,
    area,
    head,
    homes,
    won,
    deposit,
    payments,
    nextPayment,
    installment,
  } = input;
  const location = subscriptionRegion(district, designation);
  if (!valid(notice) || notice < policy.from || notice > policy.through) {
    return {
      kind: 'unsupported',
      reason:
        '아직 지원하지 않는 기간이에요. ' +
        policy.from +
        ' ~ ' +
        policy.through +
        ' 공고를 입력하세요.',
    } as const;
  }
  if (
    !location ||
    !valid(joined) ||
    joined > notice ||
    (nextPayment && (!valid(nextPayment) || nextPayment <= notice)) ||
    [deposit, payments, homes].some(
      n => n !== null && (!Number.isSafeInteger(n) || n < 0)
    ) ||
    (area !== null && (!Number.isFinite(area) || area <= 0)) ||
    (installment &&
      (!valid(installment.month + '-01') ||
        installment.month < joined.slice(0, 7) ||
        installment.month > notice.slice(0, 7) ||
        !Number.isSafeInteger(installment.amount) ||
        installment.amount < policy.minPayment))
  ) {
    return {
      kind: 'unsupported',
      reason:
        '단지와 입력값을 확인하세요. 가입일은 공고일 이전 또는 당일, 다음 인정일은 공고일 이후여야 해요. 회차는 가입월부터 공고월까지 입력하세요.',
    } as const;
  }
  const zone = policy.zones[location.zone];
  const anniversary = later(joined, zone.months);
  const regulated = location.zone === 'regulated';
  const common = [
    check(
      'term',
      '가입 기간',
      anniversary <= notice,
      zone.months + '개월 기준 · ' + anniversary + ' 도달'
    ),
  ];
  if (regulated) {
    common.push(
      check('head', '세대주', head, '신청자가 세대주여야 해요.'),
      check(
        'history',
        '당첨 이력',
        won === null ? null : !won,
        '세대원 모두 최근 5년 이내 다른 주택 당첨 이력이 없어야 해요.'
      )
    );
  }

  const national = [
    check(
      'account',
      '통장 종류',
      account === 'combined' || account === 'savings',
      '주택청약종합저축 또는 청약저축'
    ),
    ...common,
    check(
      'homes',
      '무주택 세대',
      homes === null ? null : homes === 0,
      '세대원 모두 무주택이어야 해요.'
    ),
    check(
      'size',
      '국민주택규모',
      area === null
        ? null
        : area <= 85
          ? true
          : !location.capital && area <= 100
            ? null
            : false,
      '전용 85㎡ 이하예요. 비수도권 비도시 읍·면은 100㎡ 이하인지 확인하세요.'
    ),
  ];
  const missing =
    payments === null ? null : Math.max(0, zone.payments - payments);
  let completion: string | null = notice;
  if (zone.payments) {
    national.push(
      check(
        'payments',
        '납입 인정 횟수',
        missing === null ? null : missing === 0,
        zone.payments +
          '회 이상' +
          (missing === null
            ? ' · 은행에서 인정 횟수를 확인하세요.'
            : missing
              ? ' · ' + missing + '회 부족'
              : ' · ' + payments + '회 인정')
      )
    );
    if (missing === null) completion = null;
    else if (missing)
      completion = nextPayment ? later(nextPayment, missing - 1) : null;
  }
  const eligible =
    account === 'savings'
      ? false
      : account === 'installment'
        ? area === null
          ? null
          : area <= 85
        : true;
  const privateChecks = [
    check(
      'account',
      '통장 종류',
      eligible,
      '주택청약종합저축 또는 청약예금, 청약부금은 85㎡ 이하'
    ),
    ...common,
  ];
  if (regulated) {
    privateChecks.push(
      check(
        'homes',
        '세대 주택 수',
        homes === null ? null : homes < 2,
        '일반 민영분양은 세대 전체 1주택까지예요.'
      )
    );
  } else if (location.zone === 'capital' && (homes === null || homes >= 2)) {
    privateChecks.push(
      check(
        'homes',
        '공공주택지구 제한',
        null,
        '개발제한구역 해제 면적이 50% 이상인 수도권 공공주택지구는 2주택 이상 세대를 제외해요.'
      )
    );
  }
  const band = depositRegion(address);
  const row =
    area === null ? null : policy.deposits.find(r => area <= r.through);
  const required = band && row && eligible ? row[band] * 10000 : null;
  const shortage =
    required !== null && deposit !== null
      ? Math.max(0, required - deposit)
      : null;
  if (eligible !== false) {
    privateChecks.push(
      check(
        'deposit',
        '주소지별 예치금',
        shortage === null ? null : shortage === 0,
        required === null
          ? '주소지와 전용면적을 확인하세요.'
          : required.toLocaleString('ko-KR') +
              '원 이상' +
              (deposit === null ? ' · 잔액 확인 필요' : '')
      )
    );
  }
  return {
    kind: 'evaluated',
    notice,
    zone: zone.name,
    estimatedZone: designation === 'auto',
    months: zone.months,
    asOf: location.asOf,
    required,
    shortage,
    recognized:
      installment && account !== 'deposit' && account !== 'installment'
        ? recognizedPayment(installment.month, installment.amount)
        : null,
    national: summarize(national, notice, anniversary, completion),
    privateHousing: summarize(privateChecks, notice, anniversary, notice),
  } as const;
}
export type PriorityReport = ReturnType<typeof checkPriority>;
