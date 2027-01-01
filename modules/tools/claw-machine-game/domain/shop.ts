import {
  BEANS,
  DINOS,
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

/** 진열장에는 같은 인형을 여러 번 뽑아도 한 자리만 채운다. */
export function collectKinds(dollIds: readonly DollId[]): ReadonlySet<DollId> {
  return new Set(dollIds);
}

export const COLLECTIONS: readonly {
  name: string;
  dollIds: readonly DollId[];
}[] = [
  { name: '공룡과 동물', dollIds: [...DINOS, ...FOREST_FRIENDS] },
  { name: '말랑콩', dollIds: BEANS },
  { name: '간식', dollIds: SNACKS },
  { name: '탈것', dollIds: VEHICLES },
  { name: '알파벳', dollIds: LETTERS },
  { name: '가나다', dollIds: SYLLABLES },
  { name: '블록 숫자', dollIds: NUMBERS },
  { name: '곰돌이 숫자', dollIds: PLUSH_NUMBERS },
];

/** 묶음마다 몇 종을 모았는지 */
export function countCollections(collected: ReadonlySet<DollId>) {
  return COLLECTIONS.map(({ name, dollIds }) => ({
    name,
    count: dollIds.filter(id => collected.has(id)).length,
    total: dollIds.length,
  }));
}
