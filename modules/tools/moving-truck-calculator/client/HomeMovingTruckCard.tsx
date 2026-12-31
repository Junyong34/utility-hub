'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRightIcon,
  BoxIcon,
  HandIcon,
  Loader2Icon,
  MinusIcon,
  PlusIcon,
  RotateCcwIcon,
  TruckIcon,
} from 'lucide-react';
import {
  readCalculatorSession,
  updateCalculatorSession,
} from '@/modules/calculator-session/client';
import {
  commitToolField,
  getDraftKey,
  type CalculatorToolId,
} from '@/modules/calculator-session/public';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';
import { MOVING_DATA } from '../domain/data.ts';
import {
  parseInventoryDraft,
  serializeInventoryDraft,
} from '../domain/inventory-draft.ts';
import { normalizeInventory } from '../domain/inventory.ts';
import type {
  EstimateResult,
  InventoryDraft,
  ItemDefinition,
} from '../domain/types.ts';
import { MAX_VEHICLES } from '../domain/vehicles.ts';
import {
  collectPlanCombinations,
  describeRecommendation,
  describeRecommendationReason,
  resolveShownCombination,
} from '../ui/calculator/result-view.ts';
import type { EstimateRunner } from './contracts.ts';
import { createEstimateRunner } from './estimate-runner.ts';
import { AssetImage } from './form/AssetImage.tsx';
import {
  countPieces,
  createEmptyDraft,
  createRowId,
  createVariantRow,
} from './form/draft-editing.ts';
import { SceneHost } from './form/SceneHost.tsx';

const TOOL_ID: CalculatorToolId = 'moving-truck-calculator';
const DRAFT_KEY = getDraftKey(TOOL_ID);
const FIELD_NAME = 'inventoryJson';
const ALGORITHM_VERSION = '2';
const CHECK_BUDGET = 500_000;

const HOME_PICK_ITEM_IDS = [
  'sofa',
  'tv-stand',
  'drawer-chest',
  'refrigerator',
  'washing-machine',
] as const;

type HomePickItemId = (typeof HOME_PICK_ITEM_IDS)[number];

interface SelectionEntry {
  variantId: string;
  quantity: number;
}

type HomeSelections = Partial<Record<HomePickItemId, SelectionEntry>>;

function buildDraftFromSelections(
  items: readonly ItemDefinition[],
  selections: HomeSelections
): InventoryDraft {
  let draft = createEmptyDraft(MOVING_DATA.version);
  for (const item of items) {
    const entry = selections[item.id as HomePickItemId];
    if (!entry || entry.quantity <= 0) continue;
    const variant = item.variants.find(v => v.id === entry.variantId);
    if (!variant) continue;
    const row = createVariantRow(
      createRowId(draft.rows, draft.unmeasured),
      'item',
      variant,
      { itemId: item.id, name: item.name, spaceId: item.spaceId }
    );
    draft = {
      ...draft,
      rows: [...draft.rows, { ...row, quantity: entry.quantity }],
    };
  }
  return draft;
}

function readSavedTruckDraft(): {
  raw: string;
  draft: InventoryDraft;
} | null {
  try {
    const state = readCalculatorSession();
    const raw = state.drafts[DRAFT_KEY]?.values[FIELD_NAME];
    if (typeof raw !== 'string' || raw.trim() === '') return null;
    const parsed = parseInventoryDraft(raw);
    if (!parsed.ok) return null;
    if (
      parsed.draft.rows.length === 0 &&
      parsed.draft.unmeasured.length === 0
    ) {
      return null;
    }
    return { raw, draft: parsed.draft };
  } catch {
    return null;
  }
}

export function HomeMovingTruckCard() {
  const router = useRouter();
  const quickItems = useMemo(
    () =>
      HOME_PICK_ITEM_IDS.flatMap(id => {
        const found = MOVING_DATA.items.find(
          item => item.id === id && item.variants.length > 0
        );
        return found ? [found] : [];
      }),
    []
  );

  const [selections, setSelections] = useState<HomeSelections>({});
  const [loadedDraftOverride, setLoadedDraftOverride] =
    useState<InventoryDraft | null>(null);
  const [savedDraftSummary, setSavedDraftSummary] = useState<{
    items: number;
    boxes: number;
  } | null>(null);
  const [estimateStatus, setEstimateStatus] = useState<
    'idle' | 'calculating' | 'done' | 'error'
  >('idle');
  const [estimateResult, setEstimateResult] = useState<EstimateResult | null>(
    null
  );
  const [show3D, setShow3D] = useState(false);
  const [sceneUnavailable, setSceneUnavailable] = useState(false);
  const [sceneInteractive, setSceneInteractive] = useState(false);
  const [pendingOverwrite, setPendingOverwrite] = useState<{
    existingCount: number;
    nextCount: number;
    nextSerialized: string;
  } | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const runnerRef = useRef<EstimateRunner | null>(null);
  const requestIdRef = useRef(0);

  // 저장된 짐 존재 여부는 마운트 후에만 확인한다(SSR 불일치 방지).
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const saved = readSavedTruckDraft();
      if (saved) {
        setSavedDraftSummary(countPieces(saved.draft));
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    return () => {
      runnerRef.current?.cancel();
    };
  }, []);

  const workingDraft = useMemo(() => {
    if (loadedDraftOverride) return loadedDraftOverride;
    return buildDraftFromSelections(quickItems, selections);
  }, [loadedDraftOverride, quickItems, selections]);

  const normalized = useMemo(
    () => normalizeInventory(workingDraft, MOVING_DATA, 'original'),
    [workingDraft]
  );

  const totalCount = useMemo(() => {
    const counts = countPieces(workingDraft);
    return counts.items + counts.boxes;
  }, [workingDraft]);

  // 실제 짐이 담겼을 때만 Worker를 지연 생성해 계산한다.
  useEffect(() => {
    if (!normalized.ok || normalized.units.length === 0) {
      runnerRef.current?.cancel();
      const frame = requestAnimationFrame(() => {
        setEstimateStatus('idle');
        setEstimateResult(null);
      });
      return () => cancelAnimationFrame(frame);
    }

    let active = true;
    const requestId = (requestIdRef.current += 1);
    const timer = setTimeout(() => {
      setEstimateStatus('calculating');
      runnerRef.current ??= createEstimateRunner();
      runnerRef.current
        .run({
          requestId,
          dataVersion: MOVING_DATA.version,
          algorithmVersion: ALGORITHM_VERSION,
          plans: [
            {
              id: 'original',
              units: normalized.units,
              bundleWeightFloors: normalized.bundleWeightFloors,
              boxesUnknown: normalized.boxesUnknown,
            },
          ],
          vehicles: MOVING_DATA.vehicles,
          combinations: MOVING_DATA.combinations,
          maxVehicles: MAX_VEHICLES,
          checkBudget: CHECK_BUDGET,
        })
        .then(result => {
          if (!active || !result || result.requestId !== requestId) return;
          setEstimateResult(result);
          setEstimateStatus('done');
        })
        .catch(() => {
          if (!active) return;
          setEstimateStatus('error');
        });
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
      runnerRef.current?.cancel();
    };
  }, [normalized]);

  const originalPlan = useMemo(
    () => estimateResult?.plans.find(p => p.id === 'original') ?? null,
    [estimateResult]
  );

  const allCombinations = useMemo(
    () =>
      originalPlan
        ? collectPlanCombinations(MOVING_DATA.combinations, originalPlan)
        : MOVING_DATA.combinations,
    [originalPlan]
  );

  const recommendationView = useMemo(
    () =>
      originalPlan
        ? describeRecommendation(originalPlan, allCombinations)
        : null,
    [originalPlan, allCombinations]
  );

  const shownCombination = useMemo(
    () => (originalPlan ? resolveShownCombination(originalPlan, null) : null),
    [originalPlan]
  );

  const recommendationReason = useMemo(() => {
    if (!originalPlan || !normalized.ok) return null;
    return describeRecommendationReason(
      originalPlan,
      normalized.units,
      MOVING_DATA.vehicles,
      allCombinations
    );
  }, [originalPlan, normalized, allCombinations]);

  const isMultiVehicle = useMemo(() => {
    if (!recommendationView?.combinationId) return false;
    const combo = allCombinations.find(
      item => item.id === recommendationView.combinationId
    );
    return (combo?.vehicleIds.length ?? 0) > 1;
  }, [recommendationView, allCombinations]);

  const hasWeightUnknown = Boolean(
    originalPlan?.warnings.includes('weight-unknown')
  );

  const handleLoadSaved = () => {
    const saved = readSavedTruckDraft();
    if (!saved) return;
    setLoadedDraftOverride(saved.draft);
    setPendingOverwrite(null);
    setSaveError(null);
  };

  const handleClearSelections = () => {
    setLoadedDraftOverride(null);
    setSelections({});
    setShow3D(false);
    setSceneUnavailable(false);
    setSceneInteractive(false);
    setPendingOverwrite(null);
    setSaveError(null);
  };

  const handleVariantChange = (item: ItemDefinition, variantId: string) => {
    setLoadedDraftOverride(null);
    setSaveError(null);
    setPendingOverwrite(null);
    setSelections(prev => {
      const current = prev[item.id as HomePickItemId];
      return {
        ...prev,
        [item.id as HomePickItemId]: {
          variantId,
          quantity: current?.quantity ?? 1,
        },
      };
    });
  };

  const handleQuantityChange = (item: ItemDefinition, delta: number) => {
    setLoadedDraftOverride(null);
    setSaveError(null);
    setPendingOverwrite(null);
    const id = item.id as HomePickItemId;
    setSelections(prev => {
      const current = prev[id];
      const nextQty = Math.min(
        20,
        Math.max(0, (current?.quantity ?? 0) + delta)
      );
      if (nextQty === 0) {
        const next = { ...prev };
        delete next[id];
        return next;
      }
      return {
        ...prev,
        [id]: {
          variantId: current?.variantId ?? item.variants[0].id,
          quantity: nextQty,
        },
      };
    });
  };

  const commitDraftAndNavigate = (serialized: string) => {
    const result = updateCalculatorSession(state =>
      commitToolField(state, {
        toolId: TOOL_ID,
        fieldName: FIELD_NAME,
        value: serialized,
      })
    );
    if (!result.persisted) {
      setSaveError(
        '브라우저 저장소에 짐을 저장하지 못했어요. 저장 공간이나 차단 설정을 확인해 주세요.'
      );
      return;
    }
    setPendingOverwrite(null);
    setSaveError(null);
    router.push('/tools/moving-truck-calculator');
  };

  const handleContinueWithDraft = () => {
    if (totalCount === 0) return;
    setSaveError(null);
    const nextSerialized = serializeInventoryDraft(workingDraft);
    const existing = readSavedTruckDraft();
    if (!existing) {
      commitDraftAndNavigate(nextSerialized);
      return;
    }
    const existingCounts = countPieces(existing.draft);
    const existingTotal = existingCounts.items + existingCounts.boxes;
    const isSameRows =
      existing.draft.rows.length === workingDraft.rows.length &&
      existing.draft.rows.every((row, index) => {
        const nextRow = workingDraft.rows[index];
        return (
          nextRow &&
          row.itemId === nextRow.itemId &&
          row.variantId === nextRow.variantId &&
          row.quantity === nextRow.quantity
        );
      });
    if (isSameRows) {
      router.push('/tools/moving-truck-calculator');
      return;
    }
    setPendingOverwrite({
      existingCount: existingTotal,
      nextCount: totalCount,
      nextSerialized,
    });
  };

  return (
    <div
      data-testid="home-moving-truck-card"
      className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-12"
    >
      {/* 왼쪽(PC) / 상단(모바일): 설명 + 링크 */}
      <div className="space-y-4">
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-text">
          <TruckIcon aria-hidden="true" className="size-3.5" />
          입주·이사
        </p>
        <h2
          id="home-moving-title"
          className="text-2xl leading-tight font-bold tracking-tight break-keep text-foreground sm:text-3xl lg:text-4xl"
        >
          우리 집 짐은 몇 톤 트럭에 실릴까요?
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground break-keep sm:text-base">
          대표 가구와 가전을 골라 트럭 후보를 비교해 보세요. 원하면 적재 모습을
          3D로 확인하고 전체 계산기에서 나머지 짐도 더할 수 있어요.
        </p>
        <div className="hidden flex-wrap items-center gap-3 pt-1 lg:flex">
          <Button asChild variant="dark" size="lg" className="rounded-full">
            <Link href="/tools/moving-truck-calculator">
              이삿짐 톤수 계산하기
              <ArrowRightIcon aria-hidden="true" className="size-4" />
            </Link>
          </Button>
          <Link
            href="/moving"
            className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-primary-text underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
          >
            입주·이사 준비 보기
            <ArrowRightIcon aria-hidden="true" className="size-3.5" />
          </Link>
        </div>
      </div>

      {/* 오른쪽(PC) / 중단(모바일): 품목 선택 + 결과 + 지연 3D */}
      <div className="min-w-0 space-y-4">
        <div className="space-y-4 rounded-2xl border border-hairline bg-canvas p-4 shadow-card sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-foreground sm:text-sm">
              대표 짐 고르기 (실제 규격)
            </span>
            <div className="flex items-center gap-1.5">
              {savedDraftSummary ? (
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={handleLoadSaved}
                >
                  내 짐 불러오기 (
                  {savedDraftSummary.items + savedDraftSummary.boxes}개)
                </Button>
              ) : null}
              {totalCount > 0 ? (
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  onClick={handleClearSelections}
                  className="gap-1 px-2 text-muted-foreground"
                >
                  <RotateCcwIcon aria-hidden="true" className="size-3" />
                  비우기
                </Button>
              ) : null}
            </div>
          </div>

          {loadedDraftOverride ? (
            <div className="rounded-xl bg-cream-soft px-3 py-2 text-xs text-foreground">
              저장해 둔 내 짐 <strong>{totalCount}개</strong>를 불러와 계산하고
              있어요. 아래 품목을 누르면 새로 고르기 모드로 바뀝니다.
            </div>
          ) : null}

          <ul className="grid gap-2 sm:grid-cols-2">
            {quickItems.map(item => {
              const id = item.id as HomePickItemId;
              const entry = loadedDraftOverride ? undefined : selections[id];
              const activeVariantId =
                entry?.variantId ?? item.variants[0]?.id ?? '';
              const qty = entry?.quantity ?? 0;

              return (
                <li
                  key={item.id}
                  className={cn(
                    'flex items-center gap-2.5 rounded-xl border p-2.5 transition-colors',
                    qty > 0
                      ? 'border-primary/50 bg-cream-soft/60'
                      : 'border-hairline-soft bg-surface/50'
                  )}
                >
                  <AssetImage
                    itemId={item.id}
                    variantId={activeVariantId}
                    className="size-12 shrink-0 rounded-lg bg-asset-tile object-contain p-0.5"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="truncate text-xs font-bold text-foreground">
                      {item.name}
                    </p>
                    <select
                      aria-label={`${item.name} 규격 선택`}
                      value={activeVariantId}
                      onChange={event =>
                        handleVariantChange(item, event.target.value)
                      }
                      className="h-7 w-full rounded-md border border-hairline bg-canvas px-1.5 text-[11px] text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                    >
                      {item.variants.slice(0, 6).map(variant => (
                        <option key={variant.id} value={variant.id}>
                          {variant.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="outline"
                      aria-label={`${item.name} 수량 줄이기`}
                      disabled={qty === 0}
                      onClick={() => handleQuantityChange(item, -1)}
                    >
                      <MinusIcon aria-hidden="true" className="size-3" />
                    </Button>
                    <span
                      className="w-4 text-center text-xs font-bold text-foreground tabular-nums"
                      aria-label={`${item.name} ${qty}개`}
                    >
                      {qty}
                    </span>
                    <Button
                      type="button"
                      size="icon-xs"
                      variant={qty > 0 ? 'default' : 'outline'}
                      aria-label={`${item.name} 추가`}
                      onClick={() => handleQuantityChange(item, 1)}
                    >
                      <PlusIcon aria-hidden="true" className="size-3" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>

          {/* 계산 결과 영역 */}
          {estimateStatus === 'calculating' ? (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl bg-surface px-4 py-3 text-xs text-muted-foreground"
            >
              <Loader2Icon
                aria-hidden="true"
                className="size-4 animate-spin text-primary-text"
              />
              고른 짐을 차량별로 배치해 보고 있어요...
            </div>
          ) : estimateStatus === 'error' ? (
            <div
              role="status"
              className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-xs text-foreground"
            >
              적재 계산에 실패했어요. 전체 계산기에서 다시 시도해 주세요.
            </div>
          ) : estimateStatus === 'done' &&
            originalPlan &&
            recommendationView ? (
            <div
              data-testid="home-truck-result"
              className="space-y-3 rounded-xl border border-beige-deep/80 bg-cream-soft/65 p-4 dark:border-hairline dark:bg-cream/20"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge
                  variant={
                    recommendationView.tone === 'ok' ? 'cream' : 'outline'
                  }
                >
                  {recommendationView.badge}
                </Badge>
                {hasWeightUnknown ? (
                  <Badge variant="outline">무게 미확인</Badge>
                ) : null}
                {isMultiVehicle ? (
                  <Badge variant="outline">여러 대 필요</Badge>
                ) : null}
              </div>

              <div className="space-y-1">
                <p className="text-base font-bold text-foreground sm:text-lg">
                  {recommendationView.title}
                </p>
                {recommendationReason ? (
                  <p className="text-xs text-muted-foreground">
                    {recommendationReason.text}
                  </p>
                ) : recommendationView.details[0] ? (
                  <p className="text-xs text-muted-foreground">
                    {recommendationView.details[0]}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {shownCombination && normalized.ok ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setShow3D(prev => !prev);
                      setSceneUnavailable(false);
                      setSceneInteractive(false);
                    }}
                    className="bg-canvas"
                  >
                    <BoxIcon aria-hidden="true" className="size-3.5" />
                    {show3D ? '3D 닫기' : '3D로 보기'}
                  </Button>
                ) : null}
                <Button
                  type="button"
                  size="sm"
                  onClick={handleContinueWithDraft}
                >
                  이 짐으로 계속하기
                  <ArrowRightIcon aria-hidden="true" className="size-4" />
                </Button>
              </div>

              {pendingOverwrite ? (
                <div
                  role="region"
                  aria-label="기존 짐 덮어쓰기 확인"
                  data-testid="home-truck-overwrite-confirm"
                  className="space-y-2 rounded-xl border border-beige-deep bg-canvas p-3 text-xs"
                >
                  <p className="font-bold text-foreground">
                    저장해 둔 기존 짐({pendingOverwrite.existingCount}개)과
                    다릅니다.
                  </p>
                  <p className="text-muted-foreground">
                    지금 고른 짐({pendingOverwrite.nextCount}개)으로 바꿔서
                    이동할까요?
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="xs"
                      onClick={() =>
                        commitDraftAndNavigate(pendingOverwrite.nextSerialized)
                      }
                    >
                      새 짐으로 저장하고 이동
                    </Button>
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={() => setPendingOverwrite(null)}
                    >
                      기존 짐 유지
                    </Button>
                  </div>
                </div>
              ) : null}

              {saveError ? (
                <p
                  role="status"
                  className="text-xs font-medium text-destructive"
                >
                  {saveError}
                </p>
              ) : null}

              {/* 사용자가 '3D로 보기'를 눌렀을 때만 SceneHost를 마운트한다. */}
              {show3D && normalized.ok ? (
                <div className="relative overflow-hidden rounded-xl border border-hairline bg-canvas">
                  {sceneUnavailable ? (
                    <p
                      role="status"
                      className="p-4 text-xs text-muted-foreground"
                    >
                      이 환경에서는 3D 화면을 열 수 없어요. 위 짐 목록과 추천
                      결과는 그대로 이용할 수 있습니다.
                    </p>
                  ) : (
                    <>
                      <SceneHost
                        units={normalized.units}
                        vehicles={MOVING_DATA.vehicles}
                        plan={originalPlan}
                        combinationId={shownCombination?.combinationId ?? null}
                        activeSlot={0}
                        selectedUnitId={null}
                        stale={false}
                        onSelectUnit={() => {}}
                        onShowList={() => {}}
                        onUnavailable={() => setSceneUnavailable(true)}
                      />
                      {!sceneInteractive ? (
                        <div className="pointer-events-auto absolute inset-0 z-10 flex items-end justify-end p-2.5 touch-pan-y lg:hidden">
                          <Button
                            type="button"
                            size="xs"
                            variant="onCream"
                            onClick={() => setSceneInteractive(true)}
                            className="shadow-card"
                          >
                            <HandIcon aria-hidden="true" className="size-3.5" />
                            3D 회전 켜기
                          </Button>
                        </div>
                      ) : (
                        <div className="absolute top-2.5 right-2.5 z-10 lg:hidden">
                          <Button
                            type="button"
                            size="xs"
                            variant="dark"
                            onClick={() => setSceneInteractive(false)}
                            className="shadow-card"
                          >
                            3D 회전 끄기
                          </Button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              ) : null}
            </div>
          ) : (
            <div
              data-testid="home-truck-empty"
              className="rounded-xl border border-dashed border-hairline-strong bg-surface/60 px-4 py-4 text-xs leading-relaxed text-muted-foreground"
            >
              가구나 가전을 1개 이상 추가하면 실제 규격으로 적재 가능한 트럭을
              비교합니다. 여기서 고른 짐은 &lsquo;이 짐으로 계속하기&rsquo;를
              눌러야 저장됩니다.
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2 lg:hidden">
          <Button
            asChild
            variant="dark"
            size="lg"
            className="w-full rounded-full"
          >
            <Link href="/tools/moving-truck-calculator">
              이삿짐 톤수 계산하기
              <ArrowRightIcon aria-hidden="true" className="size-4" />
            </Link>
          </Button>
          <Link
            href="/moving"
            className="inline-flex min-h-9 items-center justify-center gap-1 text-sm font-semibold text-primary-text underline-offset-4 hover:underline"
          >
            입주·이사 준비 보기
            <ArrowRightIcon aria-hidden="true" className="size-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
