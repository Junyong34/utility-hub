import type { ToolManifest } from '../../../../shared/contracts/tool-manifest.ts';
import { HUG_POLICY } from './policies.ts';

export const JEONSE_GUARANTEE_CALCULATOR_MANIFEST = {
  id: 'jeonse-guarantee-calculator',
  name: '전세보증보험 계산기',
  description:
    'HUG 전세보증금반환보증의 보증금 한도, 예상 보증료와 신청 기한을 확인하세요.',
  publishedAt: '2026-12-11',
  updatedAt: HUG_POLICY.checkedAt,
  category: 'calculator',
  icon: 'Home',
  keywords: [
    '전세보증보험 계산기',
    'HUG 보증료 계산',
    '전세보증금반환보증 가입 조건',
    '전세보증보험 신청 기한',
  ],
  features: [
    'HUG 보증금 한도와 선순위채권 확인',
    '보증료와 신청 기한 추정',
    '이사 플래너 일정 추가',
  ],
  applicationCategory: 'FinanceApplication',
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
  relatedTools: ['rent-conversion-calculator', 'rent-tax-credit-calculator'],
} satisfies ToolManifest;
