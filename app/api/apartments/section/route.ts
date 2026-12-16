import type { ApartmentSectionKey } from '@/modules/apartments/public';
import { DISTRICT_CODE_PATTERN } from '@/modules/apartments/public';
import { liveSectionReader } from '../_lib/live-reader';
import { badRequest, respondWithLiveData } from '../_lib/respond';

const SECTIONS: readonly ApartmentSectionKey[] = [
  'sales',
  'managementFee',
  'facilities',
];

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    districtCode?: unknown;
    complexId?: unknown;
    section?: unknown;
  } | null;
  const section = SECTIONS.find(item => item === body?.section);
  const { districtCode, complexId } = body ?? {};

  if (
    !section ||
    typeof complexId !== 'string' ||
    typeof districtCode !== 'string' ||
    !DISTRICT_CODE_PATTERN.test(districtCode)
  ) {
    return badRequest('지역, 단지, 조회 항목을 확인해 주세요.');
  }

  return respondWithLiveData(() =>
    liveSectionReader.readSection({ districtCode, complexId, section })
  );
}
