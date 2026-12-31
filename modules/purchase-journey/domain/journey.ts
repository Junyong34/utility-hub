/**
 * 아파트 매수 과정 여섯 단계의 문구, 계산기, 비용.
 * 비용을 나누는 기준은 주택 구입 비용 계산기의 단계 구분과 같다. 잔금과 등기는 한 단계로 묶는다.
 */
import type { ToolId } from '../../tools/catalog/public.ts';

export type JourneyStageId =
  | 'budget'
  | 'loan'
  | 'contract'
  | 'closing'
  | 'move'
  | 'after';

export interface JourneyTool {
  toolId: ToolId;
  label: string;
  /** 버튼으로 쓸 때의 문구 */
  actionLabel: string;
  /** 해당하는 사람만 볼 계산기일 때 붙이는 조건 */
  note?: string;
}

export interface JourneyCost {
  label: string;
  note?: string;
  isMain?: boolean;
}

export interface JourneyStage {
  id: JourneyStageId;
  name: string;
  moment: string;
  /** 화면에서 두 줄로 나눠 보여줄 질문 */
  question: readonly [string, string];
  description: string;
  /** 첫 번째가 이 단계의 대표 계산기다. */
  tools: readonly [JourneyTool, ...JourneyTool[]];
  /** 비어 있으면 이 단계에서 나가는 돈이 없다는 뜻이다. */
  costs: readonly JourneyCost[];
}

const REQUIRED_CASH: JourneyTool = {
  toolId: 'home-buying-funds-calculator',
  label: '필요한 현금',
  actionLabel: '필요한 현금 계산하기',
};

export const JOURNEY_STAGES: readonly JourneyStage[] = [
  {
    id: 'budget',
    name: '예산',
    moment: '집을 보기 전',
    question: ['내 예산으로', '살 수 있는 집은?'],
    description:
      '보유 현금과 매달 갚을 수 있는 금액으로 매매가 범위를 먼저 좁혀 보세요.',
    tools: [
      {
        toolId: 'affordable-home-price-calculator',
        label: '살 수 있는 집값',
        actionLabel: '살 수 있는 집값 계산하기',
      },
      REQUIRED_CASH,
      {
        toolId: 'gift-tax-calculator',
        label: '증여세',
        actionLabel: '증여세 계산하기',
        note: '증여받은 돈이 있다면',
      },
    ],
    costs: [],
  },
  {
    id: 'loan',
    name: '대출',
    moment: '대출을 알아볼 때',
    question: ['은행에서 얼마나', '빌릴 수 있을까요?'],
    description:
      '예상 한도와 매달 갚을 금액을 함께 보세요. 대출 심사 결과는 달라질 수 있어요.',
    tools: [
      {
        toolId: 'mortgage-limit-calculator',
        label: '주담대 한도',
        actionLabel: '주담대 한도 계산하기',
      },
      {
        toolId: 'loan-calculator',
        label: '월 상환액',
        actionLabel: '월 상환액 계산하기',
      },
      {
        toolId: 'dsr-calculator',
        label: 'DSR',
        actionLabel: 'DSR 계산하기',
      },
    ],
    costs: [{ label: '대출 약정 인지세', note: '대출받을 때만' }],
  },
  {
    id: 'contract',
    name: '계약',
    moment: '계약을 앞두고',
    question: ['계약금 말고', '뭘 더 준비하죠?'],
    description:
      '매도인에게 줄 계약금과 중개사에게 낼 중개보수를 구분해 보세요.',
    tools: [
      {
        toolId: 'brokerage-fee-calculator',
        label: '중개보수',
        actionLabel: '중개보수 계산하기',
      },
      REQUIRED_CASH,
    ],
    costs: [
      { label: '계약금', isMain: true },
      { label: '중개보수', note: '내는 날은 중개사와 협의' },
      { label: '매매계약 인지세' },
    ],
  },
  {
    id: 'closing',
    name: '잔금·등기',
    moment: '잔금일을 앞두고',
    question: ['잔금을 치르고도', '돈이 더 드나요?'],
    description:
      '매도인에게 줄 잔금 외에 취득세와 등기 관련 비용까지 넣어 필요한 현금을 확인하세요.',
    tools: [
      REQUIRED_CASH,
      {
        toolId: 'acquisition-tax-calculator',
        label: '취득세',
        actionLabel: '취득세 계산하기',
      },
      {
        toolId: 'capital-gains-tax-calculator',
        label: '양도소득세',
        actionLabel: '양도소득세 계산하기',
        note: '기존 집을 판다면',
      },
    ],
    costs: [
      { label: '잔금', note: '대출금을 뺀 나머지', isMain: true },
      { label: '취득세 · 지방교육세' },
      { label: '법무사 보수 · 등기 수수료' },
      { label: '국민주택채권 할인 비용' },
    ],
  },
  {
    id: 'move',
    name: '이사',
    moment: '입주를 준비할 때',
    question: ['우리 집 짐은', '몇 톤일까요?'],
    description:
      '가구와 가전을 골라 필요한 차량 크기를 가늠하세요. 이사비 견적은 따로 받아 예산에 넣으세요.',
    tools: [
      {
        toolId: 'moving-truck-calculator',
        label: '이삿짐 톤수',
        actionLabel: '이삿짐 톤수 계산하기',
      },
      { ...REQUIRED_CASH, note: '견적을 예산에 넣기' },
    ],
    costs: [
      { label: '이사 · 입주청소' },
      { label: '도배 · 수리' },
      { label: '관리비예치금' },
      { label: '가전 · 가구', note: '별도 예산으로' },
    ],
  },
  {
    id: 'after',
    name: '보유·대환',
    moment: '집을 산 뒤',
    question: ['대출을 바꾸면', '얼마나 아낄까요?'],
    description:
      '기존 주담대가 있다면 갈아타는 비용을 언제 회수할지 비교하세요. 보유세는 따로 확인할 수 있어요.',
    tools: [
      {
        toolId: 'mortgage-refinance-calculator',
        label: '갈아타기 비용',
        actionLabel: '갈아타기 비용 비교하기',
      },
      {
        toolId: 'holding-tax-calculator',
        label: '보유세',
        actionLabel: '보유세 계산하기',
      },
    ],
    costs: [
      { label: '매달 원리금', note: '대출이 있을 때만', isMain: true },
      { label: '보유세' },
      { label: '갈아타기 비용', note: '대출을 바꿀 때만' },
    ],
  },
];

export interface JourneyLink {
  href: string;
  label: string;
}

/** 계산기는 아니지만 그 단계에서 바로 찾는 화면 */
const STAGE_PAGES: Partial<Record<JourneyStageId, JourneyLink>> = {
  loan: { href: '/mortgage-rates', label: '은행별 공시 금리' },
  move: { href: '/moving', label: '이사 준비' },
};

/**
 * 축약판에서 대표 계산기 옆에 둘 링크.
 * 조건이 붙은 계산기는 설명과 함께 봐야 하므로 전체 과정에만 둔다.
 */
export function selectQuickStartLinks(stage: JourneyStage): JourneyLink[] {
  const tool = stage.tools.slice(1).find(({ note }) => !note);
  const page = STAGE_PAGES[stage.id];
  return [
    ...(tool ? [{ href: `/tools/${tool.toolId}`, label: tool.label }] : []),
    ...(page ? [page] : []),
  ];
}

/** 전체 지도에서 처음 고르는 단계. 보통 가장 큰돈이 나가는 잔금·등기다. */
export const DEFAULT_STAGE_INDEX = JOURNEY_STAGES.findIndex(
  stage => stage.id === 'closing'
);

/** 주소의 `#closing` 같은 앵커를 단계 순서로 바꾼다. 모르는 값이면 null. */
export function findStageIndexByHash(hash: string): number | null {
  const index = JOURNEY_STAGES.findIndex(stage => `#${stage.id}` === hash);
  return index === -1 ? null : index;
}

/** 현재 단계에서 `delta`만큼 이동한 순환 인덱스를 반환한다. */
export function stepJourneyStageIndex(
  currentIndex: number,
  delta: number,
  total: number = JOURNEY_STAGES.length
): number {
  if (total <= 0) return 0;
  return (((currentIndex + delta) % total) + total) % total;
}
