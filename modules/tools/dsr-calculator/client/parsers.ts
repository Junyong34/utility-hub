import {
  createParser,
  parseAsBoolean,
  parseAsInteger,
  parseAsStringLiteral,
} from 'nuqs';
import {
  getDsrPolicyFor,
  getDsrPolicyVersions,
  getKstIsoDate,
  type DsrLoanInput,
  type DsrPolicyVersion,
} from '../public.ts';
import {
  areLoanListsEqual,
  areLoansEqual,
  createDefaultExistingLoan,
  createDefaultNewLoan,
  normalizeNewLoan,
  parseExistingLoansFromQuery,
  parseNewLoanFromQuery,
  reindexExistingLoans,
  serializeExistingLoansForQuery,
  serializeNewLoanForQuery,
} from '../domain/url-state.ts';

const POLICY_VERSIONS = getDsrPolicyVersions();

const newLoanParser = createParser({
  parse: parseNewLoanFromQuery,
  serialize: serializeNewLoanForQuery,
  eq: areLoansEqual,
});

const existingLoansParser = createParser({
  parse: parseExistingLoansFromQuery,
  serialize: serializeExistingLoansForQuery,
  eq: areLoanListsEqual,
});

export function createDsrQueryParsers(date: string = getKstIsoDate()) {
  const defaultPolicyVersion = getDsrPolicyFor(date).preset.version;

  return {
    income: parseAsInteger.withDefault(0),
    policy:
      parseAsStringLiteral(POLICY_VERSIONS).withDefault(defaultPolicyVersion),
    calculated: parseAsBoolean.withDefault(false),
    newLoan: newLoanParser.withDefault(createDefaultNewLoan()),
    existingLoans: existingLoansParser.withDefault([]),
  } as const;
}

export const DSR_QUERY_PARSERS = createDsrQueryParsers();

export interface DsrQueryState {
  income: number | null;
  policy: DsrPolicyVersion;
  calculated: boolean;
  newLoan: DsrLoanInput;
  existingLoans: DsrLoanInput[];
}

export interface DsrShareUrlState {
  income: number;
  policy: DsrPolicyVersion;
  calculated: boolean;
  newLoan: DsrLoanInput;
  existingLoans: DsrLoanInput[];
}

const RELATIVE_PLACEHOLDER_ORIGIN = 'https://zento.invalid';

export const DSR_SHARE_QUERY_KEYS = [
  'share',
  'income',
  'existingLoans',
  'newLoan',
  'calculated',
] as const;

export function buildDsrShareUrl(
  originAndPath: string,
  state: DsrShareUrlState
): string {
  const isRootRelative =
    originAndPath.startsWith('/') && !originAndPath.startsWith('//');
  const url = isRootRelative
    ? new URL(originAndPath, RELATIVE_PLACEHOLDER_ORIGIN)
    : new URL(originAndPath);

  const normalizedIncome = Number.isFinite(state.income)
    ? Math.max(0, Math.round(state.income))
    : 0;

  url.searchParams.set('share', '1');
  url.searchParams.set(
    'income',
    DSR_QUERY_PARSERS.income.serialize(normalizedIncome)
  );
  url.searchParams.set(
    'policy',
    DSR_QUERY_PARSERS.policy.serialize(state.policy)
  );
  url.searchParams.set(
    'calculated',
    DSR_QUERY_PARSERS.calculated.serialize(state.calculated)
  );
  url.searchParams.set(
    'newLoan',
    DSR_QUERY_PARSERS.newLoan.serialize(normalizeNewLoan(state.newLoan))
  );
  url.searchParams.set(
    'existingLoans',
    DSR_QUERY_PARSERS.existingLoans.serialize(
      reindexExistingLoans(state.existingLoans)
    )
  );

  return isRootRelative
    ? `${url.pathname}${url.search}${url.hash}`
    : url.toString();
}

export {
  createDefaultExistingLoan,
  createDefaultNewLoan,
  normalizeNewLoan,
  parseExistingLoansFromQuery,
  parseNewLoanFromQuery,
  reindexExistingLoans,
  serializeExistingLoansForQuery,
  serializeNewLoanForQuery,
};
