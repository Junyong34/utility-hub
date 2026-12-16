import { DISTRICT_CODE_PATTERN } from '@/modules/apartments/public';
import { liveSectionReader } from '../_lib/live-reader';
import { badRequest, respondWithLiveData } from '../_lib/respond';

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    districtCode?: unknown;
  } | null;
  const districtCode = body?.districtCode;

  if (
    typeof districtCode !== 'string' ||
    !DISTRICT_CODE_PATTERN.test(districtCode)
  ) {
    return badRequest('지역을 확인해 주세요.');
  }

  return respondWithLiveData(() =>
    liveSectionReader.readDistrictSales(districtCode)
  );
}
