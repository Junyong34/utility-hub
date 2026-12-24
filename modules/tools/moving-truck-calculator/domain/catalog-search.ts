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
}

/** 같은 뜻으로 쓰는 말. 자료에 적은 표기로 바꾼다. */
const SYNONYMS: readonly [RegExp, string][] = [
  [/엘지/g, 'lg'],
  [/samsung/g, '삼성'],
  [/이케아/g, 'ikea'],
  [/smeg/g, '스메그'],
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

/** 1은 단어 전체, 0은 단어의 일부, null은 없음. */
function matchToken(token: string, words: string[]): 0 | 1 | null {
  if (words.includes(token)) return 1;
  // SS·Q·LG 같은 짧은 약어는 모델명 속 글자와 섞이지 않게 단어로만 찾는다.
  if (!/^[a-z]{1,2}$/.test(token)) {
    // ‘4인’이 ‘14인용’에 걸리지 않게 한다.
    const found = /^\d/.test(token)
      ? words.some(word =>
          word
            .split(token)
            .slice(0, -1)
            .some(before => !/\d$/.test(before))
        )
      : words.join('').includes(token);
    if (found) return 0;
  }
  // ‘삼성냉장고’처럼 붙여 쓴 말은 앞 단어를 떼고 다시 찾는다.
  return words.some(
    word =>
      token.startsWith(word) &&
      matchToken(token.slice(word.length), words) !== null
  )
    ? 0
    : null;
}

/** 모든 검색어가 있으면 딱 맞는 단어 수, 하나라도 없으면 null. */
function scoreWords(tokens: string[], words: string[]): number | null {
  let score = 0;
  for (const token of tokens) {
    const match = matchToken(token, words);
    if (match === null) return null;
    score += match;
  }
  return score;
}

/** 품목 이름, 브랜드, 모델, 용량, 크기 이름으로 찾는다. */
export function searchCatalog(
  data: Pick<MovingDataSet, 'items' | 'boxPresets'>,
  query: string
): CatalogSearchResult {
  const tokens = toWords(query);
  if (tokens.length === 0) return { items: [], variants: [] };

  const itemWords = (item: ItemDefinition) =>
    toWords([item.name, ...(item.keywords ?? [])].join(' '));
  const variantWords = ({ label, keywords = [] }: ItemVariant) =>
    toWords([label, ...keywords].join(' '));

  const candidates: VariantMatch[] = [
    ...data.items.flatMap(item =>
      item.variants.map(variant => ({ item, variant }))
    ),
    ...data.boxPresets.map(variant => ({ item: null, variant })),
  ];
  return {
    items: data.items.filter(
      item => scoreWords(tokens, itemWords(item)) !== null
    ),
    variants: candidates
      .flatMap(match => {
        const score = scoreWords(tokens, [
          ...(match.item ? itemWords(match.item) : []),
          ...variantWords(match.variant),
        ]);
        return score === null ? [] : [{ match, score }];
      })
      .sort((left, right) => right.score - left.score)
      .map(({ match }) => match),
  };
}

/**
 * 목록에 카드를 두지 않은 짐.
 * installed: 집에 두거나 설치 업체가 옮기는 가전. boxed: 박스에 담는 짐.
 */
export type PackingHint = 'installed' | 'boxed';

const INSTALLED = /빌트인|인덕션|가스레인지|전기레인지|하이라이트|정수기|비데/;
const BOXED =
  /밥솥|토스터|청소기|믹서|커피머신|커피포트|주전자|에어프라이어|가습기|선풍기|음식물처리기|냄비|그릇|책$|옷$|이불/;

export function findPackingHint(query: string): PackingHint | null {
  const text = query.normalize('NFC').replaceAll(' ', '');
  if (INSTALLED.test(text)) return 'installed';
  return BOXED.test(text) ? 'boxed' : null;
}
