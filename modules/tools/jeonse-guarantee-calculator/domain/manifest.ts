import type { ToolManifest } from '../../../../shared/contracts/tool-manifest.ts';
import { HUG_POLICY } from './policies.ts';

export const JEONSE_GUARANTEE_CALCULATOR_MANIFEST = {
  id: 'jeonse-guarantee-calculator',
  name: '전세보증보험 계산기',
  seoTitle: '전세보증보험 계산기 – HUG 전세보증금반환보증 보증료·가입조건 확인',
  description:
    'HUG 주택도시보증공사 전세보증금반환보증 가입 가능 보증금 한도(수도권 7억·지방 5억), 주택 유형·부채비율별 예상 보증료와 할인, 신청 기한을 계산하세요.',
  publishedAt: '2026-12-11',
  updatedAt: HUG_POLICY.checkedAt,
  category: 'calculator',
  icon: 'Home',
  keywords: [
    '전세보증보험 계산기',
    'HUG 전세보증금반환보증',
    'HUG 보증료 계산',
    '전세보증보험 가입 조건',
    '전세보증보험 신청 기한',
    '전세가율 90% 부채비율',
    '공시가격 126% 기준',
    '수도권 전세보증보험 한도',
    '반전세 전세보증보험',
    '청년 신혼부부 보증료 할인',
    '전세금 반환보증 보증료율',
    '선순위채권 보증 한도',
  ],
  features: [
    'HUG 보증금 한도와 선순위채권 확인',
    '보증료와 신청 기한 추정',
    '이사 플래너 일정 추가',
  ],
  applicationCategory: 'FinanceApplication',
  estimatedTime: 'PT1M',
  faq: [
    {
      question: '주택가격이 1억 원이면 최대 보증금은 얼마인가요?',
      answer:
        '선순위채권과 월세가 없다면 금액 한도는 9,000만 원입니다. 실제 가입 여부는 주택·계약·서류 요건을 함께 심사합니다.',
    },
    {
      question: '반전세도 HUG 보증을 신청할 수 있나요?',
      answer:
        '월세가 있는 계약은 연 월세를 HUG 전월세전환율로 나눠 보증금에 더한 뒤 소재지 상한을 확인합니다. 2026년 7월 1일 이후 신규 및 보증금 증액 갱신 신청의 전환율은 6.5%입니다.',
    },
    {
      question: '신청 기한은 언제인가요?',
      answer:
        '신규 계약은 잔금지급일과 전입신고일 중 늦은 날, 갱신 계약은 갱신 기간의 시작일부터 계약 기간의 절반이 지나기 전에 신청합니다. 일부 주택은 안심전세앱에서 계약 체결 후 시작일 14일 전까지 사전심사를 신청할 수 있습니다.',
    },
    {
      question: '전세보증보험 보증료 할인은 어떤 조건에서 받을 수 있나요?',
      answer:
        '저소득 청년, 신혼부부, 다자녀 가구, 한부모·장애인 가구, 전자계약 체결 또는 모범납세자 등에 해당하는 경우 요건 충족 시 일정 비율의 보증료 우대 할인이 적용됩니다.',
    },
  ],
  howTo: [
    {
      name: '주택과 보증금 입력',
      text: '지역·주택 유형과 보증금, 월세, 주택가격 및 선순위채권을 입력합니다.',
    },
    {
      name: '계약 정보 확인',
      text: '계약 기간과 신청 예정일, 신규 계약이면 잔금일과 전입신고일을 입력합니다.',
    },
    {
      name: '예상 한도·기한 확인',
      text: '가입 조건별 결과와 예상 보증료를 보고, 신청 일정을 이사 플래너에 추가합니다.',
    },
  ],
  relatedTools: [
    'jeonse-policy-loan-eligibility',
    'rent-conversion-calculator',
    'brokerage-fee-calculator',
  ],
} satisfies ToolManifest;
