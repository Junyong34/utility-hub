import type { ItemSize, ItemVariant, Orientation } from './types.ts';

/** 눕혀도 된다는 근거를 찾은 규격이 없어 모두 세운 자세만 허용한다. */
export const UPRIGHT: Orientation[] = ['wdh', 'dwh'];

/**
 * 제조사 제품 페이지에서 확인한 모델 하나의 본체 외경이다.
 * 포장 여유와 포장 포함 중량은 확인하지 못해 비운다.
 */
export function modelExample(example: {
  id: string;
  label: string;
  /** 첫 단어가 브랜드다. */
  model: string;
  size: ItemSize;
  url: string;
  /** 크기를 확인한 날. YYYY-MM-DD */
  checkedOn: string;
  note?: string;
  keywords?: string[];
}): ItemVariant {
  return {
    id: example.id,
    label: `${example.label} (예시: ${example.model})`,
    brand: example.model.split(' ')[0],
    size: example.size,
    sizeBasis: 'body',
    paddingMm: null,
    weightGrams: null,
    topLoad: { kind: 'unspecified' },
    orientations: [...UPRIGHT],
    parts: null,
    sources: [
      {
        kind: 'manufacturer',
        title: `${example.model} 제품 페이지`,
        url: example.url,
        checkedOn: example.checkedOn,
        ...(example.note ? { note: example.note } : {}),
      },
    ],
    ...(example.keywords ? { keywords: example.keywords } : {}),
  };
}
