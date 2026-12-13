import type { ToolManifest } from '../../../../shared/contracts/tool-manifest.ts';

export const RENTAL_YIELD_CALCULATOR_MANIFEST = {
  id: 'rental-yield-calculator',
  name: '임대수익률 계산기',
  seoTitle: '임대수익률 계산기 – 월세 총수익률·순수익률·자기자본 수익률 계산',
  description:
    '매매가·보증금·월세는 물론 취득세·중개보수·공실률·운영비·대출 이자까지 반영해 부동산 총수익률, 순수익률, 레버리지 자기자본수익률을 한눈에 비교하세요.',
  publishedAt: '2026-12-11',
  category: 'calculator',
  icon: 'Calculator',
  keywords: [
    '임대수익률 계산기',
    '월세 수익률 계산',
    '부동산 순수익률',
    '자기자본수익률 ROE',
    '상가 오피스텔 수익률 계산',
    '아파트 월세 수익률',
    '레버리지 임대수익률',
    '공실률 반영 수익률',
    '취득세 포함 임대수익률',
    '연간 임대 현금흐름',
    '보증금 월세 투자 수익률',
    '부동산 투자 수익률 계산기',
  ],
  features: [
    '총수익률·순수익률·자기자본수익률 비교',
    '공실과 대출 이자를 반영한 연 현금흐름',
    '주택 구입 비용 계산 결과 가져오기',
  ],
  applicationCategory: 'FinanceApplication',
  estimatedTime: 'PT2M',
  faq: [
    {
      question: '총수익률과 순수익률은 무엇이 다른가요?',
      answer:
        '총수익률은 1년 치 계약 월세를 매매가로 나눕니다. 순수익률은 공실과 운영비를 반영한 연 순수익을 매매가와 취득 비용의 합으로 나눕니다.',
    },
    {
      question: '공실일 때 운영비는 어떻게 계산하나요?',
      answer:
        '운영비는 공실인 달에도 나가는 것으로 계산합니다. 공실률은 월세 수입에만 적용합니다.',
    },
    {
      question: '자기자본수익률은 어떻게 구하나요?',
      answer:
        '연 순수익에서 대출 이자를 뺀 뒤, 총 매입비에서 보증금과 대출 원금을 뺀 금액으로 나눕니다. 자기자본이 0원 이하일 때는 수익률을 계산하지 않습니다.',
    },
    {
      question: '대출 이자가 커지면 자기자본수익률이 오히려 낮아질 수 있나요?',
      answer:
        '네. 총자본 순수익률보다 대출 금리가 높으면 레버리지가 역효과를 내 자기자본수익률이 순수익률보다 낮아지거나 마이너스가 될 수 있습니다.',
    },
  ],
  howTo: [
    {
      name: '매매가와 취득 비용 입력',
      text: '직접 입력하거나 주택 구입 비용 계산 결과에서 가져옵니다.',
    },
    {
      name: '임대와 대출 조건 입력',
      text: '보증금, 월세, 운영비, 공실률과 대출 조건을 입력합니다.',
    },
    {
      name: '수익률과 연 현금흐름 비교',
      text: '수익률별로 반영하는 비용과 연 현금흐름을 확인합니다.',
    },
  ],
  relatedTools: [
    'home-buying-funds-calculator',
    'acquisition-tax-calculator',
    'rent-conversion-calculator',
  ],
} satisfies ToolManifest;
