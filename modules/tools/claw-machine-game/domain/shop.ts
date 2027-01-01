import {
  BEANS,
  DINOS,
  DOLL_IDS,
  FOREST_FRIENDS,
  LETTERS,
  NUMBERS,
  PLUSH_NUMBERS,
  SNACKS,
  SYLLABLES,
  VEHICLES,
  type DollId,
} from './dolls.ts';
import { MACHINE_IDS, type MachineId } from './machines.ts';

export const SHOP_NAME = '젠토뽑기';

/** 가게 안에서 앞에 설 수 있는 곳. 왼쪽부터 놓인 순서다. */
export const SHOP_STOPS = ['shelf', ...MACHINE_IDS, 'coins'] as const;

export type ShopStop = (typeof SHOP_STOPS)[number];

/** 문을 열고 들어오면 바로 보이는 기계. 인형이 가득해 문 밖에서도 눈에 띈다. */
export const FIRST_STOP: ShopStop = 'medium-beans';

export function isMachine(stop: ShopStop): stop is MachineId {
  return stop !== 'shelf' && stop !== 'coins';
}

/** 끝에서는 더 가지 않는다. */
export function neighborStop(stop: ShopStop, step: -1 | 1): ShopStop {
  return SHOP_STOPS[SHOP_STOPS.indexOf(stop) + step] ?? stop;
}

export interface Collection {
  /** 저장해 두는 값이라 바꾸지 않는다. */
  id: string;
  name: string;
  dollIds: readonly DollId[];
}

export const COLLECTIONS: readonly Collection[] = [
  {
    id: 'animals',
    name: '공룡과 동물',
    dollIds: [...DINOS, ...FOREST_FRIENDS],
  },
  { id: 'beans', name: '말랑콩', dollIds: BEANS },
  { id: 'snacks', name: '간식', dollIds: SNACKS },
  { id: 'vehicles', name: '탈것', dollIds: VEHICLES },
  { id: 'letters', name: '알파벳', dollIds: LETTERS },
  { id: 'syllables', name: '가나다', dollIds: SYLLABLES },
  { id: 'numbers', name: '블록 숫자', dollIds: NUMBERS },
  { id: 'plush-numbers', name: '곰돌이 숫자', dollIds: PLUSH_NUMBERS },
];

/** 진열장에서 골라 볼 수 있는 것. 모든 인형과 묶음 여덟 개다. */
export const SHELF_VIEWS: readonly Collection[] = [
  { id: 'all', name: '전체', dollIds: DOLL_IDS },
  ...COLLECTIONS,
];

/** 전체는 인형이 너무 작게 보여 첫 묶음부터 보여 준다. */
export const FIRST_SHELF_VIEW = SHELF_VIEWS[1];

/** 그중에서 모은 종류의 수 */
export function countCollected(
  { dollIds }: Collection,
  collected: ReadonlySet<DollId>
): number {
  return dollIds.filter(id => collected.has(id)).length;
}
