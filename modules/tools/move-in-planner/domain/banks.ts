/** 납부 계좌에서 고를 수 있는 금융기관. 저장값은 이 이름 그대로인 문자열이다. */
export const PLANNER_BANK_OPTIONS: readonly string[] = [
  'KB국민은행',
  '신한은행',
  '하나은행',
  '우리은행',
  'NH농협은행',
  '지역농협·축협',
  'IBK기업은행',
  'SC제일은행',
  '한국씨티은행',
  'iM뱅크',
  '카카오뱅크',
  '케이뱅크',
  '토스뱅크',
  '부산은행',
  '경남은행',
  '광주은행',
  '전북은행',
  '제주은행',
  '수협은행',
  'KDB산업은행',
  '우체국',
  '새마을금고',
  '신협',
  '저축은행',
];

/**
 * `public/images/banks/<코드>.png` 심볼 이미지가 있는 금융기관 매핑.
 * 매핑이 없는 기관은 UI에서 기본 은행 아이콘으로 표시한다.
 */
const BANK_SYMBOL_CODES: Readonly<Record<string, string>> = {
  KB국민은행: '0010927',
  신한은행: '0011625',
  하나은행: '0013909',
  우리은행: '0010001',
  NH농협은행: '0013175',
  '지역농협·축협': '0013175',
  IBK기업은행: '0010026',
  SC제일은행: '0010002',
  iM뱅크: '0010016',
  카카오뱅크: '0015130',
  케이뱅크: '0014674',
  토스뱅크: '0017801',
  부산은행: '0010017',
  경남은행: '0010024',
  광주은행: '0010019',
  전북은행: '0010022',
  수협은행: '0014807',
  KDB산업은행: '0010030',
};

/** 검색 편의를 위한 별칭·약칭 */
const BANK_SEARCH_ALIASES: Readonly<Record<string, readonly string[]>> = {
  KB국민은행: ['국민', 'kb'],
  NH농협은행: ['농협', 'nh'],
  '지역농협·축협': ['농협', '축협', '단위농협'],
  IBK기업은행: ['기업', 'ibk'],
  SC제일은행: ['제일', '스탠다드차타드', 'sc'],
  한국씨티은행: ['씨티', 'citi'],
  iM뱅크: ['대구은행', 'dgb', 'im'],
  카카오뱅크: ['카뱅', 'kakao'],
  케이뱅크: ['케뱅', 'kbank'],
  토스뱅크: ['토뱅', 'toss'],
  KDB산업은행: ['산업', 'kdb'],
  새마을금고: ['mg', '새마을'],
  신협: ['신용협동조합'],
};

export type BankChoice = 'empty' | 'listed' | 'custom';

/** 목록에 없는 이름(`농협`, `국민` 등)은 바꾸지 않고 직접 입력한 값으로 본다. */
export function getBankChoice(bank: string): BankChoice {
  if (bank === '') return 'empty';
  return PLANNER_BANK_OPTIONS.includes(bank) ? 'listed' : 'custom';
}

export function getBankSymbolCode(bank: string): string | null {
  return BANK_SYMBOL_CODES[bank] ?? null;
}

function normalizeQuery(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, '');
}

/** 은행 이름 또는 별칭(예: 카뱅, 대구은행, 국민)으로 목록을 걸러낸다. */
export function filterPlannerBanks(query: string): readonly string[] {
  const normalized = normalizeQuery(query);
  if (!normalized) return PLANNER_BANK_OPTIONS;

  return PLANNER_BANK_OPTIONS.filter(bank => {
    if (normalizeQuery(bank).includes(normalized)) return true;
    const aliases = BANK_SEARCH_ALIASES[bank];
    return aliases
      ? aliases.some(alias => normalizeQuery(alias).includes(normalized))
      : false;
  });
}
