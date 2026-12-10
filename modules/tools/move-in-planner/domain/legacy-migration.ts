import { MOVING_BUDGET_TEMPLATE_ITEMS } from './templates.ts';
import type { MovingBudgetState } from './types.ts';
import {
  parseAssetsFromQuery,
  parseChecklistProgressFromQuery,
  parseCustomItemsFromQuery,
  parseTemplateItemsFromQuery,
} from './url-state.ts';
import { createDefaultMovingBudgetState } from './templates.ts';
import type { CostItem, PlannerState } from './planner-types.ts';

/** 기존 `/tools/home-check`가 쓰던 URL 파라미터 */
export const LEGACY_QUERY_KEYS = ['mba', 'mbt', 'mbc', 'mbx'] as const;

export type LegacyQuery = Partial<
  Record<(typeof LEGACY_QUERY_KEYS)[number], string | null>
>;

export function hasLegacyQuery(query: LegacyQuery): boolean {
  return LEGACY_QUERY_KEYS.some(key => Boolean(query[key]));
}

/** 기존 URL 파라미터를 예전 상태 객체로 읽는다. 값이 없거나 깨진 키는 기본값을 쓴다. */
export function readLegacyQuery(query: LegacyQuery): MovingBudgetState {
  const defaults = createDefaultMovingBudgetState();

  return {
    assets: query.mba ? parseAssetsFromQuery(query.mba) : defaults.assets,
    templateItems: query.mbt
      ? parseTemplateItemsFromQuery(query.mbt)
      : defaults.templateItems,
    checklistProgress: query.mbc
      ? parseChecklistProgressFromQuery(query.mbc)
      : defaults.checklistProgress,
    customItems: query.mbx
      ? parseCustomItemsFromQuery(query.mbx)
      : defaults.customItems,
  };
}

/** 아파트 가격은 잔금 계산 ①에, 계획 대출은 ④에 넣는다. */
const PRICE_TEMPLATE_ID = 'apartmentPrice';

/**
 * 예전 이사 예산 체크리스트 상태를 플래너 상태로 옮긴다.
 * - 아파트 가격 → 잔금 ① 첫 항목, 대출 예정액 → 잔금 ④ 첫 항목
 * - 나머지 비용 항목·직접 추가 항목 → 부대비용 (예전 체크 = 완료)
 * - 보유 자산(현금·주식·예금·적금)은 플래너에 대응 항목이 없어 옮기지 않는다.
 */
export function migrateLegacyBudgetState(
  legacy: MovingBudgetState,
  base: PlannerState,
  importedAt: string
): PlannerState {
  const completed = new Set(legacy.checklistProgress);
  const templateCosts: CostItem[] = MOVING_BUDGET_TEMPLATE_ITEMS.filter(
    item => item.id !== PRICE_TEMPLATE_ID
  )
    .map(item => ({
      item,
      amount: legacy.templateItems[item.id]?.amount ?? 0,
    }))
    .filter(({ item, amount }) => amount > 0 || completed.has(item.id))
    .map(({ item, amount }) => ({
      id: `legacy-${item.id}`,
      label: item.label,
      estimated: amount,
      actual: 0,
      done: completed.has(item.id),
      memo: '',
    }));
  const customCosts: CostItem[] = legacy.customItems.map(item => ({
    id: `legacy-${item.id}`,
    label: item.label,
    estimated: item.amount,
    actual: 0,
    done: completed.has(item.id),
    memo: '',
  }));

  const price = legacy.templateItems[PRICE_TEMPLATE_ID]?.amount ?? 0;
  const [firstTotal, ...restTotal] = base.balance.groups.total;
  const [firstLoan, ...restLoan] = base.balance.groups.loan;

  return {
    ...base,
    balance: {
      ...base.balance,
      groups: {
        ...base.balance.groups,
        total:
          price > 0 && firstTotal
            ? [{ ...firstTotal, amount: price }, ...restTotal]
            : base.balance.groups.total,
        loan:
          legacy.assets.loan > 0 && firstLoan
            ? [{ ...firstLoan, amount: legacy.assets.loan }, ...restLoan]
            : base.balance.groups.loan,
      },
    },
    costs: [...base.costs, ...templateCosts, ...customCosts],
    meta: { ...base.meta, legacyImportedAt: importedAt },
  };
}
