import { unstable_cache } from 'next/cache';
import {
  createLiveSectionReader,
  type SharedCache,
} from '@/modules/apartments/server';

// 만료 후 재조회에 실패하면 Next.js 데이터 캐시가 직전 정상 값을 계속 돌려준다.
const sharedCache: SharedCache = (key, revalidate, load) =>
  unstable_cache(load, [key], { revalidate })();

export const liveSectionReader = createLiveSectionReader({
  cache: sharedCache,
});
