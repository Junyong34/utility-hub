import { NextResponse } from 'next/server';
import { DISTRICT_CODE_PATTERN } from '@/modules/apartments/public';
import { getApartmentDetail } from '@/modules/apartments/server';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      complexId?: unknown;
      districtCode?: unknown;
      preferSampleData?: unknown;
    };

    const complexId =
      typeof body.complexId === 'string' ? body.complexId.trim() : '';
    const districtCode =
      typeof body.districtCode === 'string' &&
      DISTRICT_CODE_PATTERN.test(body.districtCode)
        ? body.districtCode
        : undefined;
    const preferSampleData = body.preferSampleData === true;

    if (!complexId) {
      return NextResponse.json(
        { error: '단지 ID가 필요합니다.' },
        {
          status: 400,
          headers: {
            'Cache-Control': 'no-store',
          },
        }
      );
    }

    const result = await getApartmentDetail(complexId, {
      districtCode,
      preferSampleData,
    });
    if (!result) {
      return NextResponse.json(
        { error: '해당 단지를 찾을 수 없습니다.' },
        {
          status: 404,
          headers: {
            'Cache-Control': 'no-store',
          },
        }
      );
    }

    return NextResponse.json(result, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return NextResponse.json(
      { error: '단지 상세 정보를 불러오지 못했습니다.' },
      {
        status: 500,
        headers: {
          'Cache-Control': 'no-store',
        },
      }
    );
  }
}
