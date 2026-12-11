export interface AcquisitionTaxRateTableRow {
  housesAfter: string;
  areaCondition: string;
  acquisitionRate: string;
  localEducationRate: string;
  ruralSpecialRate: string;
}

export interface AcquisitionTaxSource {
  label: string;
  url: string;
}

export const ACQUISITION_TAX_POLICY = {
  checkedAt: '2026-12-11',
  outOfScopeNotice:
    '분양권·입주권·상속·증여 취득, 법인 취득은 범위 밖입니다. 개인의 주택 유상승계취득(매매) 기준으로 계산합니다.',
  area85Guide:
    '전용 85㎡ 이하(국민주택규모)는 농어촌특별세가 비과세입니다. 수도권 밖 도시지역이 아닌 읍·면은 전용 100㎡ 이하까지 비과세이므로 85㎡ 이하를 선택하세요.',
  rateTableRows: [
    {
      housesAfter: '취득 후 1주택 (무주택자)',
      areaCondition: '지역 무관',
      acquisitionRate: '6억 이하 1% · 6~9억 1.01~2.99% · 9억 초과 3%',
      localEducationRate: '0.1~0.3% (산출세액의 10%)',
      ruralSpecialRate: '85㎡ 이하 0% · 초과 0.2%',
    },
    {
      housesAfter: '취득 후 2주택',
      areaCondition: '비조정지역 · 일시적 2주택',
      acquisitionRate: '표준세율 1~3%',
      localEducationRate: '0.1~0.3% (산출세액의 10%)',
      ruralSpecialRate: '85㎡ 이하 0% · 초과 0.2%',
    },
    {
      housesAfter: '취득 후 2주택',
      areaCondition: '조정대상지역',
      acquisitionRate: '8%',
      localEducationRate: '0.4%',
      ruralSpecialRate: '85㎡ 이하 0% · 초과 0.6%',
    },
    {
      housesAfter: '취득 후 3주택',
      areaCondition: '비조정지역',
      acquisitionRate: '8%',
      localEducationRate: '0.4%',
      ruralSpecialRate: '85㎡ 이하 0% · 초과 0.6%',
    },
    {
      housesAfter: '취득 후 3주택',
      areaCondition: '조정대상지역',
      acquisitionRate: '12%',
      localEducationRate: '0.4%',
      ruralSpecialRate: '85㎡ 이하 0% · 초과 1.0%',
    },
    {
      housesAfter: '취득 후 4주택 이상',
      areaCondition: '지역 무관',
      acquisitionRate: '12%',
      localEducationRate: '0.4%',
      ruralSpecialRate: '85㎡ 이하 0% · 초과 1.0%',
    },
  ] satisfies readonly AcquisitionTaxRateTableRow[],
  sources: [
    {
      label: '지방세법 제11조·제13조의2·제20조·제151조 (국가법령정보센터)',
      url: 'https://www.law.go.kr/법령/지방세법',
    },
    {
      label: '지방세특례제한법 제36조의3 생애최초 감면 (국가법령정보센터)',
      url: 'https://www.law.go.kr/법령/지방세특례제한법',
    },
    {
      label: '농어촌특별세법 제4조·제5조 (국가법령정보센터)',
      url: 'https://www.law.go.kr/법령/농어촌특별세법',
    },
  ] satisfies readonly AcquisitionTaxSource[],
} as const;
