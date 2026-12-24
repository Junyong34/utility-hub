import type { ItemShape } from './item-shape.ts';

export interface BoxColor {
  id: string;
  name: string;
  /** 판매처는 색 이름만 적는다. 화면용으로 정한 값이다. */
  hex: `#${string}`;
}

type BoxShape = Extract<
  ItemShape,
  'carton' | 'danplaBox' | 'plasticCrate' | 'livingBox'
>;

/** 종이 상자의 갈색을 뺀 색 이름은 판매처에서 확인했다. 첫 색이 기본값이다. */
export const BOX_COLORS: Record<BoxShape, readonly BoxColor[]> = {
  carton: [{ id: 'brown', name: '갈색', hex: '#c99b62' }],
  danplaBox: [
    { id: 'gray', name: '회색', hex: '#9aa3ab' },
    { id: 'jute', name: '쥬트색', hex: '#c8b184' },
    { id: 'purple', name: '퍼플', hex: '#8a6fb0' },
    { id: 'green', name: '녹색', hex: '#4f9a68' },
    { id: 'black', name: '검정', hex: '#4a4d52' },
  ],
  plasticCrate: [
    { id: 'green', name: '녹색', hex: '#3f9a5f' },
    { id: 'blue', name: '청색', hex: '#3b74c4' },
    { id: 'yellow', name: '황색', hex: '#e2b233' },
    { id: 'red', name: '적색', hex: '#c9463d' },
    { id: 'gray', name: '회색', hex: '#8d959c' },
    { id: 'lavender', name: '라벤더', hex: '#a99ad0' },
  ],
  livingBox: [
    { id: 'clear', name: '투명', hex: '#b9cdd6' },
    { id: 'white', name: '화이트', hex: '#d9d9d4' },
    { id: 'gray', name: '그레이', hex: '#92989d' },
  ],
};
