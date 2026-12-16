import { NextResponse } from 'next/server';
import { LiveSectionError } from '@/modules/apartments/server';

const NO_STORE = { 'Cache-Control': 'no-store' };

export function badRequest(message: string) {
  return NextResponse.json(
    { error: message },
    { status: 400, headers: NO_STORE }
  );
}

export async function respondWithLiveData<T>(load: () => Promise<T>) {
  try {
    return NextResponse.json(await load(), { headers: NO_STORE });
  } catch (error) {
    if (error instanceof LiveSectionError && error.reason === 'not-found') {
      return NextResponse.json(
        { error: '해당 단지를 찾을 수 없습니다.' },
        { status: 404, headers: NO_STORE }
      );
    }
    const isQuota =
      error instanceof LiveSectionError && error.reason === 'quota';
    return NextResponse.json(
      {
        error: isQuota
          ? '조회량이 많아 잠시 쉬고 있어요. 잠시 후 다시 시도해 주세요.'
          : '공공데이터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.',
      },
      { status: 503, headers: NO_STORE }
    );
  }
}
