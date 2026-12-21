import path from 'node:path';
import type { Page } from '@playwright/test';
import {
  getApartmentDetail,
  searchApartments,
} from '../../../modules/apartments/server';

const FIXTURE = {
  allowSampleData: false,
  datasetPath: path.join(process.cwd(), 'data/apartments/magok-complexes.json'),
};

/**
 * 버튼을 눌렀을 때의 공공데이터 응답을 이미 수집한 마곡권 자료로 대신한다.
 * 어떤 조회가 일어났는지 순서대로 돌려준다.
 * 마곡권 밖 단지는 `stand-in`으로 준 마곡권 단지의 응답을 대신 쓴다.
 */
export async function mockApartmentLiveData(
  page: Page,
  {
    standInComplexId,
    partialSalesResponses = 0,
  }: {
    standInComplexId?: string;
    /** 처음 몇 번의 지역 실거래가 응답을 일부 달이 빠진 자료로 돌려줄지 */
    partialSalesResponses?: number;
  } = {}
): Promise<string[]> {
  const requests: string[] = [];

  await page.route('**/api/apartments/district-sales', async route => {
    const { districtCode } = route.request().postDataJSON() as {
      districtCode: string;
    };
    requests.push(`district-sales:${districtCode}`);
    const partial =
      requests.filter(item => item.startsWith('district-sales:')).length <=
      partialSalesResponses;
    const { asOfDate, complexes } = await searchApartments(FIXTURE);
    const salesById = Object.fromEntries(
      complexes.map(complex => [
        complex.id,
        {
          recentSaleSummary: complex.recentSaleSummary,
          saleStatus: complex.saleStatus,
          salesCoverageState: complex.salesCoverageState,
          salesHasCompleteBaseline: complex.salesHasCompleteBaseline,
          salesAsOfDate: complex.salesAsOfDate,
          areaGroupSummaries: complex.areaGroupSummaries,
          quickBandSummaries: complex.quickBandSummaries,
          ...(partial
            ? {
                saleStatus: 'partial',
                salesCoverageState: 'partial',
                salesHasCompleteBaseline: false,
              }
            : {}),
        },
      ])
    );
    await route.fulfill({ json: { districtCode, asOfDate, salesById } });
  });

  await page.route('**/api/apartments/section', async route => {
    const { complexId, section } = route.request().postDataJSON() as {
      complexId: string;
      section: 'sales' | 'managementFee' | 'facilities';
    };
    requests.push(`${section}:${complexId}`);
    const detail =
      (await getApartmentDetail(complexId, FIXTURE)) ??
      (standInComplexId
        ? await getApartmentDetail(standInComplexId, FIXTURE)
        : null);
    if (!detail) {
      await route.fulfill({
        status: 503,
        json: { error: '공공데이터를 불러오지 못했어요.' },
      });
      return;
    }
    await route.fulfill({
      json: {
        payload: {
          section,
          [section]: detail.complex[section],
          ...(section === 'facilities'
            ? { parkingInfo: detail.complex.parkingInfo }
            : {}),
        },
        cacheable: true,
      },
    });
  });

  return requests;
}

type SectionButton = '실거래가' | '관리비' | '주변시설';

const SECTION_BUTTON_NAMES: Record<SectionButton, RegExp> = {
  실거래가: /최근 12개월 실거래가 보기/,
  관리비: /^관리비 보기/,
  주변시설: /주변시설·주차 보기/,
};

export async function openSection(page: Page, section: SectionButton) {
  const button = page.getByRole('button', {
    name: SECTION_BUTTON_NAMES[section],
  });
  await button.click();
  await button.waitFor({ state: 'detached' });
}

/** 수집한 시군구 파일 기준의 단지 수와 좌표가 있는 단지 수 */
export async function readDistrictCounts(districtCode: string) {
  const { complexes } = await searchApartments({
    allowSampleData: false,
    districtCode,
  });
  return {
    total: complexes.length,
    located: complexes.filter(item => item.coordinates).length,
  };
}

/** 수집한 시군구 파일 기준으로 한 법정동의 단지 수와 좌표가 있는 단지 수 */
export async function readDongCounts(districtCode: string, dong: string) {
  const { complexes } = await searchApartments({
    allowSampleData: false,
    districtCode,
  });
  const inDong = complexes.filter(item => item.legalDong === dong);
  return {
    total: inDong.length,
    located: inDong.filter(item => item.coordinates).length,
  };
}
