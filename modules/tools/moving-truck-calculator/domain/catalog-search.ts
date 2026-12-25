import type { ItemDefinition, ItemVariant, MovingDataSet } from './types.ts';

export interface VariantMatch {
  /** 박스면 null. */
  item: ItemDefinition | null;
  variant: ItemVariant;
}

export interface CatalogSearchResult {
  /** 이름이나 별칭이 맞는 품목. 규격이 없어도 나온다. */
  items: ItemDefinition[];
  variants: VariantMatch[];
  /** 직접 일치하지 않지만 참고할 만한 대안 품목. 자동으로 담지 않는다. */
  alternatives: ItemDefinition[];
}

/** 같은 뜻으로 쓰는 말. 자료에 적은 표기로 바꾼다. */
const SYNONYMS: readonly [RegExp, string][] = [
  [/엘지/g, 'lg'],
  [/samsung/g, '삼성'],
  [/이케아/g, 'ikea'],
  [/smeg/g, '스메그'],
  [/에쎄|에사(?=$|\s|소파)|essa(?![a-z])/g, '에싸'],
  [/jakomo/g, '자코모'],
  [/hanssem/g, '한샘'],
  [/iloom/g, '일룸'],
  [/livart/g, '리바트'],
  [/sidiz/g, '시디즈'],
  [/dimchae/g, '딤채'],
  [/(\d)\s*(?:인치|inch|["”″])/g, '$1형 '],
  [/리터/g, 'l'],
  [/킬로(?:그램)?/g, 'kg'],
  [/티비|텔레비전/g, 'tv'],
];

function toWords(text: string): string[] {
  const normalized = SYNONYMS.reduce(
    (current, [pattern, replacement]) => current.replace(pattern, replacement),
    text.normalize('NFC').toLowerCase()
  );
  return normalized.split(/[\s,()·:/]+/).filter(Boolean);
}

/** 2는 단어 전체, 1은 단어의 일부, 0은 붙여 쓴 복합어, null은 없음. */
function matchToken(token: string, words: string[]): 0 | 1 | 2 | null {
  if (words.includes(token)) return 2;
  // SS·Q·LG 같은 짧은 약어는 모델명 속 글자와 섞이지 않게 단어로만 찾는다.
  if (!/^[a-z]{1,2}$/.test(token)) {
    // ‘4인’이 ‘14인용’에 걸리지 않게 하고, 서로 다른 단어를 이어 붙이지 않는다.
    const found = /^\d/.test(token)
      ? words.some(word =>
          word
            .split(token)
            .slice(0, -1)
            .some(before => !/\d$/.test(before))
        )
      : words.some(word => word.includes(token));
    if (found) return 1;
  }
  // ‘삼성냉장고’처럼 붙여 쓴 말은 2글자 이상 앞 단어를 떼고 남은 말도 2글자 이상일 때만 다시 찾는다.
  return words.some(
    word =>
      word.length >= 2 &&
      token.length - word.length >= 2 &&
      token.startsWith(word) &&
      matchToken(token.slice(word.length), words) !== null
  )
    ? 0
    : null;
}

/** 모든 검색어가 있으면 점수(exact 여부 포함), 하나라도 없으면 null. */
function scoreWords(
  tokens: string[],
  words: string[]
): { score: number; usedCompound: boolean } | null {
  let score = 0;
  let usedCompound = false;
  for (const token of tokens) {
    const match = matchToken(token, words);
    if (match === null) return null;
    if (match === 0) usedCompound = true;
    score += match;
  }
  return { score, usedCompound };
}

const ALTERNATIVE_QUERIES: Record<string, readonly string[]> = {
  게이밍의자: ['office-chair'],
};

function normalizeCompact(text: string): string {
  return toWords(text).join('');
}

/** 품목 이름, 브랜드, 모델, 용량, 크기 이름으로 찾는다. */
export function searchCatalog(
  data: Pick<MovingDataSet, 'items' | 'boxPresets'>,
  query: string
): CatalogSearchResult {
  const tokens = toWords(query);
  if (tokens.length === 0) return { items: [], variants: [], alternatives: [] };

  const compactQuery = tokens.join('');
  const itemWords = (item: ItemDefinition) =>
    toWords([item.name, ...(item.keywords ?? [])].join(' '));
  const variantWords = ({ label, keywords = [] }: ItemVariant) =>
    toWords([label, ...keywords].join(' '));

  const isExactItem = (item: ItemDefinition) =>
    [item.name, ...(item.keywords ?? [])].some(
      label => normalizeCompact(label) === compactQuery
    );

  const items = data.items.filter(
    item => scoreWords(tokens, itemWords(item)) !== null
  );
  const exactItemIds = new Set(items.filter(isExactItem).map(item => item.id));

  const candidates: VariantMatch[] = [
    ...data.items.flatMap(item =>
      item.variants.map(variant => ({ item, variant }))
    ),
    ...data.boxPresets.map(variant => ({ item: null, variant })),
  ];
  const variants = candidates
    .flatMap(match => {
      const result = scoreWords(tokens, [
        ...(match.item ? itemWords(match.item) : []),
        ...variantWords(match.variant),
      ]);
      if (result === null) return [];
      const inExactItem =
        match.item !== null && exactItemIds.has(match.item.id);
      if (exactItemIds.size > 0 && !inExactItem && result.usedCompound) {
        return [];
      }
      return [{ match, inExactItem, score: result.score }];
    })
    .sort(
      (left, right) =>
        Number(right.inExactItem) - Number(left.inExactItem) ||
        right.score - left.score
    )
    .map(({ match }) => match);

  const matchedIds = new Set(items.map(item => item.id));
  const alternativeIds = ALTERNATIVE_QUERIES[compactQuery] ?? [];
  const alternatives = data.items.filter(
    item => alternativeIds.includes(item.id) && !matchedIds.has(item.id)
  );

  return { items, variants, alternatives };
}

/**
 * 목록에 카드를 두지 않은 짐.
 * installed: 집에 두거나 설치 업체가 옮기는 가전. boxed: 박스에 담는 짐.
 */
export type PackingHint = 'installed' | 'boxed';

const INSTALLED = /빌트인|인덕션|전기레인지|하이라이트|비데/;
const BOXED =
  /옷박스|밥솥|토스터|믹서|커피머신|커피포트|주전자|에어프라이어|가습기|음식물처리기|냄비|그릇|책$|옷$/;

export function findPackingHint(query: string): PackingHint | null {
  const text = query.normalize('NFC').replaceAll(' ', '');
  if (INSTALLED.test(text)) return 'installed';
  return BOXED.test(text) ? 'boxed' : null;
}
