import { addMonths, formatISO, isValid, parseISO } from 'date-fns';
import { SCORE_POLICY as policy } from './policies.ts';

interface Account {
  birth: string;
  joined: string;
}

export interface ScoreInput extends Account {
  notice: string;
  married: string | null;
  sold: string | null;
  spouse: Account | null;
  parents: number;
  young: number;
  older: number;
}

function shift(date: string, months: number): string {
  return formatISO(addMonths(parseISO(date), months), {
    representation: 'date',
  });
}

function valid(date: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && isValid(parseISO(date));
}

// 미성년 기간 중 인정되지 않는 앞부분만 잘라 가입기간을 환산한다.
function effectiveStart({ birth, joined }: Account): string {
  const adult = shift(birth, policy.adultAge * 12);
  const priorEnd = adult < policy.minorChange ? adult : policy.minorChange;
  return [
    joined,
    shift(priorEnd, -12 * policy.priorMinorYears),
    shift(adult, -12 * policy.minorYears),
  ].sort()[2];
}

function steps(start: string, months: readonly number[], notice: string) {
  const dates = months.map(m => shift(start, m));
  return {
    points: dates.filter(day => day <= notice).length,
    next: dates.find(day => day > notice),
  };
}

export function calculateScore(input: ScoreInput) {
  const {
    notice,
    birth,
    joined,
    married,
    sold,
    parents,
    young,
    older,
    spouse,
  } = input;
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
  const accounts = spouse ? [input, spouse] : [input];
  if (
    accounts.some(
      a =>
        !valid(a.birth) ||
        !valid(a.joined) ||
        a.birth > a.joined ||
        a.joined > notice ||
        shift(a.birth, policy.adultAge * 12) > notice
    )
  ) {
    return {
      kind: 'unsupported',
      reason:
        '성인 가입자 기준이에요. 가입일은 출생일부터 모집공고일 사이여야 해요.',
    } as const;
  }
  if (
    (spouse && !married) ||
    [sold, married].some(
      day => day !== null && (!valid(day) || day < birth || day > notice)
    ) ||
    (married &&
      accounts.some(a => married < shift(a.birth, policy.marriageAge * 12))) ||
    ![parents, young, older].every(n => Number.isSafeInteger(n) && n >= 0)
  ) {
    return {
      kind: 'unsupported',
      reason:
        '혼인·처분 날짜와 부양가족 수를 확인하세요. 만 18세 전 혼인은 별도로 확인해 주세요.',
    } as const;
  }
  const thirty = shift(birth, policy.housingAge * 12);
  const baseline = married && married < thirty ? married : thirty;
  const start = sold && sold > baseline ? sold : baseline;
  const housingSteps = steps(
    start,
    Array.from(
      { length: policy.maxHousing / policy.housingPoints },
      (_, i) => i * 12
    ),
    notice
  );
  const dependents = parents + young + older + Number(Boolean(married));
  const family = Math.min(
    policy.maxFamily,
    (dependents + 1) * policy.familyPoints
  );
  const accountStart = effectiveStart({ birth, joined });
  const own = steps(accountStart, policy.accountMonths, notice);
  const partner = spouse
    ? steps(effectiveStart(spouse), policy.spouseMonths, notice)
    : null;
  const spousePoints = partner ? partner.points + 1 : 0;
  const ownPoints = own.points + 1;
  const account = Math.min(policy.maxAccount, ownPoints + spousePoints);
  const housing = housingSteps.points * policy.housingPoints;
  const next =
    [
      housingSteps.next,
      ...(account < policy.maxAccount ? [own.next, partner?.next] : []),
    ]
      .filter(Boolean)
      .sort()[0] ?? null;
  return {
    kind: 'scored',
    start,
    housing,
    dependents,
    family,
    accountStart,
    ownPoints,
    spousePoints,
    account,
    total: housing + family + account,
    next,
  } as const;
}

export type ScoreReport = ReturnType<typeof calculateScore>;
