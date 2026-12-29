import { ACQUISITION_TAX_CALCULATOR_MANIFEST } from '../../acquisition-tax-calculator/public.ts';
import { AFFORDABLE_HOME_PRICE_CALCULATOR_MANIFEST } from '../../affordable-home-price-calculator/public.ts';
import { BROKERAGE_FEE_CALCULATOR_MANIFEST } from '../../brokerage-fee-calculator/public.ts';
import { CAPITAL_GAINS_TAX_CALCULATOR_MANIFEST } from '../../capital-gains-tax-calculator/public.ts';
import { CLAW_MACHINE_GAME_MANIFEST } from '../../claw-machine-game/public.ts';
import { DSR_CALCULATOR_MANIFEST } from '../../dsr-calculator/public.ts';
import { GIFT_TAX_CALCULATOR_MANIFEST } from '../../gift-tax-calculator/public.ts';
import { HOLDING_TAX_CALCULATOR_MANIFEST } from '../../holding-tax-calculator/public.ts';
import { HOME_BUYING_FUNDS_CALCULATOR_MANIFEST } from '../../home-buying-funds-calculator/public.ts';
import { INHERITANCE_TAX_CALCULATOR_MANIFEST } from '../../inheritance-tax-calculator/public.ts';
import { JEONSE_GUARANTEE_CALCULATOR_MANIFEST } from '../../jeonse-guarantee-calculator/public.ts';
import { JEONSE_POLICY_LOAN_ELIGIBILITY_MANIFEST } from '../../jeonse-policy-loan-eligibility/public.ts';
import { JEONSE_VS_PURCHASE_CALCULATOR_MANIFEST } from '../../jeonse-vs-purchase-calculator/public.ts';
import { LAST_DIGIT_GAME_MANIFEST } from '../../last-digit-game/public.ts';
import { LOAN_CALCULATOR_MANIFEST } from '../../loan-calculator/public.ts';
import { LOTTO_MANIFEST } from '../../lotto/public.ts';
import { MORTGAGE_LIMIT_CALCULATOR_MANIFEST } from '../../mortgage-limit-calculator/public.ts';
import { MORTGAGE_REFINANCE_CALCULATOR_MANIFEST } from '../../mortgage-refinance-calculator/public.ts';
import { MOVING_TRUCK_CALCULATOR_MANIFEST } from '../../moving-truck-calculator/public.ts';
import { PURCHASE_POLICY_LOAN_ELIGIBILITY_MANIFEST } from '../../purchase-policy-loan-eligibility/public.ts';
import { PYEONG_CALCULATOR_MANIFEST } from '../../pyeong-calculator/public.ts';
import { RENT_CONVERSION_CALCULATOR_MANIFEST } from '../../rent-conversion-calculator/public.ts';
import { RENTAL_YIELD_CALCULATOR_MANIFEST } from '../../rental-yield-calculator/public.ts';
import { RENT_TAX_CREDIT_CALCULATOR_MANIFEST } from '../../rent-tax-credit-calculator/public.ts';
import { SAVINGS_CALCULATOR_MANIFEST } from '../../savings-calculator/public.ts';
import { SUBSCRIPTION_SCORE_CALCULATOR_MANIFEST } from '../../subscription-score-calculator/public.ts';
import { SUBSCRIPTION_PRIORITY_CHECKER_MANIFEST } from '../../subscription-priority-checker/public.ts';
import type {
  ToolListItem,
  ToolManifest,
  ToolNavigationItem,
} from '../../../../shared/contracts/tool-manifest.ts';

/**
 * Registration order is part of the public product contract.
 * Add new tools deliberately rather than discovering the filesystem.
 */
export const TOOL_MANIFESTS = [
  LOAN_CALCULATOR_MANIFEST,
  DSR_CALCULATOR_MANIFEST,
  SAVINGS_CALCULATOR_MANIFEST,
  LOTTO_MANIFEST,
  LAST_DIGIT_GAME_MANIFEST,
  HOME_BUYING_FUNDS_CALCULATOR_MANIFEST,
  PYEONG_CALCULATOR_MANIFEST,
  RENT_CONVERSION_CALCULATOR_MANIFEST,
  MORTGAGE_LIMIT_CALCULATOR_MANIFEST,
  ACQUISITION_TAX_CALCULATOR_MANIFEST,
  BROKERAGE_FEE_CALCULATOR_MANIFEST,
  RENT_TAX_CREDIT_CALCULATOR_MANIFEST,
  JEONSE_GUARANTEE_CALCULATOR_MANIFEST,
  RENTAL_YIELD_CALCULATOR_MANIFEST,
  PURCHASE_POLICY_LOAN_ELIGIBILITY_MANIFEST,
  JEONSE_POLICY_LOAN_ELIGIBILITY_MANIFEST,
  SUBSCRIPTION_SCORE_CALCULATOR_MANIFEST,
  SUBSCRIPTION_PRIORITY_CHECKER_MANIFEST,
  GIFT_TAX_CALCULATOR_MANIFEST,
  INHERITANCE_TAX_CALCULATOR_MANIFEST,
  CAPITAL_GAINS_TAX_CALCULATOR_MANIFEST,
  HOLDING_TAX_CALCULATOR_MANIFEST,
  AFFORDABLE_HOME_PRICE_CALCULATOR_MANIFEST,
  MOVING_TRUCK_CALCULATOR_MANIFEST,
  JEONSE_VS_PURCHASE_CALCULATOR_MANIFEST,
  MORTGAGE_REFINANCE_CALCULATOR_MANIFEST,
] as const satisfies readonly ToolManifest[];

export type ToolId = (typeof TOOL_MANIFESTS)[number]['id'];

export const TOOL_CONFIGS: Record<string, ToolManifest> = {
  [LOAN_CALCULATOR_MANIFEST.id]: LOAN_CALCULATOR_MANIFEST,
  [DSR_CALCULATOR_MANIFEST.id]: DSR_CALCULATOR_MANIFEST,
  [SAVINGS_CALCULATOR_MANIFEST.id]: SAVINGS_CALCULATOR_MANIFEST,
  [LOTTO_MANIFEST.id]: LOTTO_MANIFEST,
  [LAST_DIGIT_GAME_MANIFEST.id]: LAST_DIGIT_GAME_MANIFEST,
  [HOME_BUYING_FUNDS_CALCULATOR_MANIFEST.id]:
    HOME_BUYING_FUNDS_CALCULATOR_MANIFEST,
  [PYEONG_CALCULATOR_MANIFEST.id]: PYEONG_CALCULATOR_MANIFEST,
  [RENT_CONVERSION_CALCULATOR_MANIFEST.id]: RENT_CONVERSION_CALCULATOR_MANIFEST,
  [MORTGAGE_LIMIT_CALCULATOR_MANIFEST.id]: MORTGAGE_LIMIT_CALCULATOR_MANIFEST,
  [ACQUISITION_TAX_CALCULATOR_MANIFEST.id]: ACQUISITION_TAX_CALCULATOR_MANIFEST,
  [BROKERAGE_FEE_CALCULATOR_MANIFEST.id]: BROKERAGE_FEE_CALCULATOR_MANIFEST,
  [RENT_TAX_CREDIT_CALCULATOR_MANIFEST.id]: RENT_TAX_CREDIT_CALCULATOR_MANIFEST,
  [JEONSE_GUARANTEE_CALCULATOR_MANIFEST.id]:
    JEONSE_GUARANTEE_CALCULATOR_MANIFEST,
  [RENTAL_YIELD_CALCULATOR_MANIFEST.id]: RENTAL_YIELD_CALCULATOR_MANIFEST,
  [PURCHASE_POLICY_LOAN_ELIGIBILITY_MANIFEST.id]:
    PURCHASE_POLICY_LOAN_ELIGIBILITY_MANIFEST,
  [JEONSE_POLICY_LOAN_ELIGIBILITY_MANIFEST.id]:
    JEONSE_POLICY_LOAN_ELIGIBILITY_MANIFEST,
  [SUBSCRIPTION_SCORE_CALCULATOR_MANIFEST.id]:
    SUBSCRIPTION_SCORE_CALCULATOR_MANIFEST,
  [SUBSCRIPTION_PRIORITY_CHECKER_MANIFEST.id]:
    SUBSCRIPTION_PRIORITY_CHECKER_MANIFEST,
  [GIFT_TAX_CALCULATOR_MANIFEST.id]: GIFT_TAX_CALCULATOR_MANIFEST,
  [INHERITANCE_TAX_CALCULATOR_MANIFEST.id]: INHERITANCE_TAX_CALCULATOR_MANIFEST,
  [CAPITAL_GAINS_TAX_CALCULATOR_MANIFEST.id]:
    CAPITAL_GAINS_TAX_CALCULATOR_MANIFEST,
  [HOLDING_TAX_CALCULATOR_MANIFEST.id]: HOLDING_TAX_CALCULATOR_MANIFEST,
  [AFFORDABLE_HOME_PRICE_CALCULATOR_MANIFEST.id]:
    AFFORDABLE_HOME_PRICE_CALCULATOR_MANIFEST,
  [MOVING_TRUCK_CALCULATOR_MANIFEST.id]: MOVING_TRUCK_CALCULATOR_MANIFEST,
  [JEONSE_VS_PURCHASE_CALCULATOR_MANIFEST.id]:
    JEONSE_VS_PURCHASE_CALCULATOR_MANIFEST,
  [MORTGAGE_REFINANCE_CALCULATOR_MANIFEST.id]:
    MORTGAGE_REFINANCE_CALCULATOR_MANIFEST,
};

export type ToolSectionId = 'real-estate' | 'living';

export type ToolGroupId =
  | 'purchase-costs'
  | 'loans-rates'
  | 'closing-moving'
  | 'renting'
  | 'subscription'
  | 'taxes'
  | 'living';

export interface ToolGroup {
  id: ToolGroupId;
  section: ToolSectionId;
  name: string;
  description: string;
  toolIds: readonly ToolId[];
}

export interface ToolGroupWithTools extends Omit<ToolGroup, 'toolIds'> {
  tools: ToolListItem[];
}

export const TOOL_SECTIONS: Readonly<Record<ToolSectionId, { name: string }>> =
  {
    'real-estate': { name: '부동산 계산기' },
    living: { name: '생활 도구' },
  };

/**
 * 노출 순서대로 둔다. 새 도구는 자기 그룹 `toolIds` 끝에 한 줄만 추가한다.
 * prettier-ignore는 병합 충돌을 줄이는 한 줄 한 도구 형태를 유지한다.
 */
// prettier-ignore
export const TOOL_GROUPS: readonly ToolGroup[] = [
  {
    id: 'purchase-costs',
    section: 'real-estate',
    name: '매매 비용',
    description: '집 크기와 집값 외에 드는 비용을 확인해요.',
    toolIds: [
      'affordable-home-price-calculator',
      'pyeong-calculator',
      'home-buying-funds-calculator',
      'acquisition-tax-calculator',
      'brokerage-fee-calculator',
      'rental-yield-calculator',
      'jeonse-vs-purchase-calculator',
    ],
  },
  {
    id: 'loans-rates',
    section: 'real-estate',
    name: '대출·금리',
    description: '대출 한도와 매달 갚을 금액을 계산해요.',
    toolIds: [
      'mortgage-limit-calculator',
      'dsr-calculator',
      'loan-calculator',
      'mortgage-refinance-calculator',
      'purchase-policy-loan-eligibility',
    ],
  },
  {
    id: 'closing-moving',
    section: 'real-estate',
    name: '잔금·이사',
    description: '잔금과 이사에 필요한 돈과 일정을 준비해요.',
    toolIds: [
      'moving-truck-calculator',
    ],
  },
  {
    id: 'renting',
    section: 'real-estate',
    name: '전세·월세',
    description: '전세와 월세에 드는 비용과 계약 조건을 확인해요.',
    toolIds: [
      'rent-conversion-calculator',
      'rent-tax-credit-calculator',
      'jeonse-guarantee-calculator',
      'jeonse-policy-loan-eligibility',
    ],
  },
  {
    id: 'subscription',
    section: 'real-estate',
    name: '청약',
    description: '청약 가점과 신청 자격을 확인해요.',
    toolIds: [
      'subscription-score-calculator',
      'subscription-priority-checker',
    ],
  },
  {
    id: 'taxes',
    section: 'real-estate',
    name: '세금',
    description: '증여와 상속, 주택 보유와 매도에 따른 세금과 납기를 확인해요.',
    toolIds: [
      'gift-tax-calculator',
      'inheritance-tax-calculator',
      'capital-gains-tax-calculator',
      'holding-tax-calculator',
    ],
  },
  {
    id: 'living',
    section: 'living',
    name: '생활 도구',
    description: '저축 계산기와 로또 번호 추천, 가볍게 즐기는 게임을 모았어요.',
    toolIds: [
      'savings-calculator',
      'lotto',
      'last-digit-game',
    ],
  },
];

export function isValidToolId(toolId: string): toolId is ToolId {
  return Object.hasOwn(TOOL_CONFIGS, toolId);
}

export function getToolConfig(toolId: string): ToolManifest | null {
  return isValidToolId(toolId) ? (TOOL_CONFIGS[toolId] ?? null) : null;
}

export function getAllToolConfigs(): ToolManifest[] {
  return [...TOOL_MANIFESTS];
}

export function getToolsByCategory(category: string): ToolManifest[] {
  return TOOL_MANIFESTS.filter(manifest => manifest.category === category);
}

export function getToolCount(): number {
  return TOOL_MANIFESTS.length;
}

export function getToolTitle(toolId: string): string {
  const tool = getToolConfig(toolId);
  return tool ? (tool.shortName ?? tool.name) : 'Tool';
}

export function getToolShareText(toolId: string): string {
  const tool = getToolConfig(toolId);
  return tool ? `${tool.name} - ${tool.description}` : '';
}

export function listToolNavigationItems(): ToolNavigationItem[] {
  return TOOL_MANIFESTS.map((manifest: ToolManifest) => ({
    id: manifest.id,
    name: manifest.name,
    shortName: manifest.shortName ?? manifest.name,
    category: manifest.category,
    href: `/tools/${manifest.id}`,
  }));
}

function toToolListItem(manifest: ToolManifest): ToolListItem {
  return {
    id: manifest.id,
    name: manifest.name,
    description: manifest.description,
    iconName: manifest.icon ?? 'Wrench',
    href: `/tools/${manifest.id}`,
    badge: manifest.badge,
    color: manifest.color ?? 'from-primary to-sunshine-900',
    category: manifest.category,
    ...(manifest.searchAliases
      ? { searchAliases: manifest.searchAliases }
      : {}),
  };
}

export function listToolItems(): ToolListItem[] {
  return TOOL_MANIFESTS.map(toToolListItem);
}

/** 그룹 순서대로 도구 목록을 돌려준다. 등록된 도구가 없는 그룹은 뺀다. */
export function listToolsByGroup(): ToolGroupWithTools[] {
  const items = listToolItems();

  return TOOL_GROUPS.map(({ toolIds, ...group }) => ({
    ...group,
    tools: toolIds.flatMap(toolId => items.filter(item => item.id === toolId)),
  })).filter(group => group.tools.length > 0);
}

/** 정식 등록 전에는 /tools 목록과 목록 내 검색에서만 인형뽑기를 보여 준다. */
export function listToolsPageGroups(): ToolGroupWithTools[] {
  const groups = listToolsByGroup();
  const living = groups.find(group => group.id === 'living');
  if (living) {
    const lottoIndex = living.tools.findIndex(
      tool => tool.id === LOTTO_MANIFEST.id
    );
    living.tools.splice(lottoIndex + 1, 0, {
      ...toToolListItem(CLAW_MACHINE_GAME_MANIFEST),
      description: '집게를 옮기고 돌려서 원하는 인형을 뽑아 보세요.',
      badge: '베타',
    });
  }
  return groups;
}
