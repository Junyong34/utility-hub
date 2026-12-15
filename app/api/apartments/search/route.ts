import { NextResponse } from 'next/server';
import { searchApartments } from '@/modules/apartments/server';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      query?: unknown;
      districtCode?: unknown;
      preferSampleData?: unknown;
    };

    const query = typeof body.query === 'string' ? body.query.slice(0, 80) : '';
    const districtCode =
      typeof body.districtCode === 'string' && /^\d{5}$/.test(body.districtCode)
        ? body.districtCode
        : undefined;
    const preferSampleData = body.preferSampleData === true;

    const result = await searchApartments({
      query,
      districtCode,
      preferSampleData,
    });

    return NextResponse.json(result, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return NextResponse.json(
      { error: '단지 검색을 처리하지 못했습니다.' },
      {
        status: 500,
        headers: {
          'Cache-Control': 'no-store',
        },
      }
    );
  }
}
