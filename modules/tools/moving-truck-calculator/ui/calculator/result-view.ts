import type {
  CombinationResult,
  InventoryRow,
  ItemSize,
  Orientation,
  PlanResult,
  PlanWarning,
  Recommendation,
  Rejection,
  TransportUnit,
  UnplacedUnit,
  VehicleCombination,
  VehicleLoad,
  VehicleSpec,
} from '../../domain/types.ts';
import { getUnitWarnings } from '../../domain/unit-warnings.ts';
import {
  formatDimension,
  formatExcess,
  formatKg,
  formatVolume,
  formatVolumeDifference,
  formatWeight,
  withParticle,
} from './format.ts';

export type Tone = 'ok' | 'warning' | 'missing' | 'neutral';

export interface RecommendationView {
  tone: Tone;
  badge: string;
  title: string;
  /** 추천이 없으면 null. */
  combinationId: string | null;
  details: string[];
}

export interface ShownCombination {
  combinationId: string;
  source: 'pinned' | 'recommended' | 'closest';
}

export interface ConditionView {
  key: string;
  text: string;
  /** 추천을 바꿀 수 있는 미확인 항목이면 true. */
  important: boolean;
  /** 고치면 풀리는 행. */
  rowIds: string[];
}

export interface PlacementGroup {
  key: string;
  label: string;
  pose: string;
  size: ItemSize;
  unitIds: string[];
}

export interface UnplacedGroup {
  key: string;
  label: string;
  size: ItemSize | null;
  reason: UnplacedUnit['reason'];
  unitIds: string[];
}

export interface PlanComparison {
  summary: string;
  volumeRange: string;
  rows: { label: string; original: string; reduced: string }[];
}

export interface MobileSummaryView {
  tone: Tone;
  badge: string;
  headline: string;
  boxLine: string | null;
  conservativeLine: string | null;
  unmeasuredLine: string | null;
}

export interface PinnedStageBannerView {
  recommendedText: string;
  statusLabel: string;
  statusTone: Tone;
  summary: string;
  showReasonLink: boolean;
}

export type UnitLocation =
  | { kind: 'placed'; slot: number; lying: boolean }
  | { kind: 'unplaced'; reason: UnplacedUnit['reason'] };

export interface SelectedUnitView {
  unitId: string;
  rowId: string;
  label: string;
  sizeText: string;
  locationText: string | null;
}

/** 선택한 짐이 지금 보는 차량에 없어도 어디 있는지 알려 준다. */
export function locateUnit(
  plan: PlanResult,
  combinationId: string,
  unitId: string
): UnitLocation | null {
  const result = plan.combinations.find(
    combination => combination.combinationId === combinationId
  );
  if (!result || result.status === 'error') return null;
  for (const load of result.loads) {
    const placement = load.placements.find(item => item.unitId === unitId);
    if (placement) {
      return {
        kind: 'placed',
        slot: load.slot,
        lying: placement.orientation[2] !== 'h',
      };
    }
  }
  const unplaced = result.unplaced.find(item => item.unitId === unitId);
  return unplaced ? { kind: 'unplaced', reason: unplaced.reason } : null;
}

export function describeSelectedUnit(
  unit: TransportUnit,
  plan: PlanResult | null,
  combinationId: string | null,
  activeSlot: number | 'all' | null
): SelectedUnitView {
  const { widthMm, depthMm, heightMm } = unit.packedSize;
  const size = [widthMm, depthMm, heightMm]
    .map(value => value.toLocaleString('ko-KR'))
    .join(' × ');
  let locationText: string | null = null;
  if (plan && combinationId) {
    const location = locateUnit(plan, combinationId, unit.id);
    if (location) {
      if (location.kind === 'unplaced') {
        locationText =
          location.reason === 'rejected'
            ? '배치 전 검사에서 제외'
            : '차량 밖에 남음';
      } else {
        const pose = location.lying ? '자세를 바꿔 실음' : '기본 자세로 실음';
        locationText =
          activeSlot !== null &&
          activeSlot !== 'all' &&
          activeSlot === location.slot
            ? pose
            : `${location.slot + 1}번째 차량에 ${pose}`;
      }
    }
  }
  return {
    unitId: unit.id,
    rowId: unit.rowId,
    label: unit.label,
    sizeText: `가로 × 깊이 × 높이 ${size}mm`,
    locationText,
  };
}

const POSES: Record<Orientation, string> = {
  wdh: '기본 자세로',
  dwh: '기본 자세로 90° 돌려',
  whd: '뒷면을 바닥에 대고',
  hwd: '뒷면을 바닥에 대고',
  dhw: '옆면을 바닥에 대고',
  hdw: '옆면을 바닥에 대고',
};

const WARNING_LABELS: Record<PlanWarning, string> = {
  'boxes-unknown': '잔짐 미확인',
  'weight-unknown': '무게 미확인',
  'weight-estimated': '무게 추정',
  'stacking-estimated': '쌓는 단수 추정',
  'stacking-unknown': '쌓기 미확인',
  'padding-estimated': '포장 여유 추정',
  'padding-missing': '포장 여유 미반영',
  'orientation-estimated': '싣는 자세 추정',
  'specialist-required': '전문 운송 확인',
};

export function getCombinationLabel(
  combinationId: string,
  combinations: VehicleCombination[]
): string {
  return (
    combinations.find(({ id }) => id === combinationId)?.label ??
    '확인할 수 없는 차량'
  );
}

/** 기본 조합에 계산 중 동적으로 생성된 추가 조합을 중복 없이 합친다. */
export function collectPlanCombinations(
  base: VehicleCombination[],
  ...plans: Pick<PlanResult, 'extraCombinations'>[]
): VehicleCombination[] {
  const seen = new Set(base.map(combo => combo.id));
  const merged = [...base];
  for (const plan of plans) {
    for (const extra of plan.extraCombinations ?? []) {
      if (seen.has(extra.id)) continue;
      seen.add(extra.id);
      merged.push(extra);
    }
  }
  return merged;
}

export function describeRecommendation(
  plan: PlanResult,
  combinations: VehicleCombination[]
): RecommendationView {
  const { recommendation } = plan;
  if (recommendation.kind === 'none')
    return describeMissingRecommendation(recommendation);

  const label = getCombinationLabel(recommendation.combinationId, combinations);
  const { singleVehicleAlternativeId: alternativeId } = recommendation;
  const details = [
    ...(recommendation.smallerCombinationsChecked
      ? []
      : [
          '더 작은 일부 차량은 끝까지 확인하지 못했어요. 더 작은 차량으로 될 수도 있어요.',
        ]),
    ...(alternativeId
      ? [
          `한 대로 옮기는 대안은 ${withParticle(getCombinationLabel(alternativeId, combinations), '이에요', '예요')}.`,
        ]
      : []),
  ];
  const view = { combinationId: recommendation.combinationId, details };

  if (recommendation.confidence === 'space-only')
    return {
      ...view,
      tone: 'warning',
      badge: '미확인 조건 있음',
      title: '공간 기준 후보예요',
    };
  if (recommendation.confidence === 'estimated')
    return {
      ...view,
      tone: 'warning',
      badge: '추정값 사용',
      title: '추정값으로 계산한 추천이에요',
    };
  if (!recommendation.smallerCombinationsChecked)
    return {
      ...view,
      tone: 'warning',
      badge: '일부 차량 미확인',
      title: '확인된 배치 예시예요',
    };
  return {
    ...view,
    tone: 'ok',
    badge: '입력한 조건으로 확인',
    title: `${label}에 배치해 봤어요`,
  };
}

function describeMissingRecommendation(
  recommendation: Extract<Recommendation, { kind: 'none' }>
): RecommendationView {
  const view = { combinationId: null, tone: 'missing' as const };
  switch (recommendation.reason) {
    case 'empty':
      return {
        ...view,
        badge: '짐 없음',
        title: '옮길 짐이 없어요',
        details: ['가구나 박스를 추가하면 차량을 비교해 드려요.'],
      };
    case 'no-vehicle':
      return {
        ...view,
        badge: '차량 자료 없음',
        title: '비교할 수 있는 차량 규격이 없어요',
        details: ['규격을 확인한 차량이 없어 짐 목록과 부피만 보여드려요.'],
      };
    case 'incomplete':
      return {
        ...view,
        badge: '확인 미완료',
        title: '일부 차량을 확인하지 못했어요',
        details: [
          '계산을 끝내지 못한 차량이 있어요. 차량이 부족하다는 뜻은 아니에요.',
        ],
      };
    case 'no-fit':
      return {
        ...view,
        badge: '추천 없음',
        title: '모든 짐을 배치한 차량을 찾지 못했어요',
        details: [
          '정해진 순서로 배치해 본 결과예요. 싣는 순서나 방향을 바꾸면 들어갈 수도 있어요.',
        ],
      };
  }
}

/** 직접 고른 차량이 있으면 추천이 달라도 바꾸지 않는다. */
export function resolveShownCombination(
  plan: PlanResult,
  pinnedCombinationId: string | null
): ShownCombination | null {
  if (
    pinnedCombinationId !== null &&
    plan.combinations.some(
      ({ combinationId }) => combinationId === pinnedCombinationId
    )
  )
    return { combinationId: pinnedCombinationId, source: 'pinned' };
  const { recommendation } = plan;
  if (recommendation.kind === 'recommended')
    return {
      combinationId: recommendation.combinationId,
      source: 'recommended',
    };
  return recommendation.closestCombinationId === null
    ? null
    : {
        combinationId: recommendation.closestCombinationId,
        source: 'closest',
      };
}

/** 추정한 포장만 있으면 바꿔 본 조건이 없으므로 null이다. */
export function describeConservative(
  plan: PlanResult,
  combinations: VehicleCombination[]
): { changed: boolean; text: string } | null {
  const { conservative, recommendation, warnings } = plan;
  if (!conservative || recommendation.kind !== 'recommended') return null;
  const conditions = [
    warnings.includes('weight-estimated') ? '추정한 무게를 더 무겁게 잡고' : '',
    warnings.includes('stacking-estimated')
      ? '단수를 추정한 박스는 쌓지 않고'
      : '',
    warnings.includes('orientation-estimated')
      ? '자세를 추정한 짐은 기본 자세로만 싣고'
      : '',
  ].filter(Boolean);
  if (conditions.length === 0) return null;
  const condition = `${conditions.join(', ')} 다시 계산`;

  const other = conservative.recommendation;
  if (other.kind === 'recommended') {
    return other.combinationId === recommendation.combinationId
      ? { changed: false, text: `${condition}해도 같은 차량이에요.` }
      : {
          changed: true,
          text: `${condition}하면 ${withParticle(getCombinationLabel(other.combinationId, combinations), '이에요', '예요')}. 추정한 값을 실제 값으로 바꿔 확인해 보세요.`,
        };
  }
  return {
    changed: true,
    text:
      other.reason === 'incomplete'
        ? `${condition}한 결과는 끝까지 확인하지 못했어요. 추정한 값을 실제 값으로 바꿔 확인해 보세요.`
        : `${condition}하면 모든 짐을 배치한 차량을 찾지 못했어요. 추정한 값을 실제 값으로 바꿔 확인해 보세요.`,
  };
}

export function describeMobileSummary(
  plan: PlanResult,
  combinations: VehicleCombination[],
  unmeasuredCount = 0
): MobileSummaryView {
  const view = describeRecommendation(plan, combinations);
  const conservative = describeConservative(plan, combinations);
  const { recommendation, weight, warnings } = plan;
  const unmeasuredLine =
    unmeasuredCount > 0
      ? `미측정 ${unmeasuredCount}개는 계산에서 빠졌어요`
      : null;

  let headline = view.title;
  if (recommendation.kind === 'recommended') {
    const label = getCombinationLabel(
      recommendation.combinationId,
      combinations
    );
    if (recommendation.confidence === 'space-only') {
      const notes = [
        weight.unknownCount > 0 ? `무게 미확인 ${weight.unknownCount}개` : '',
        warnings.includes('padding-missing') ? '포장 여유 미반영' : '',
        warnings.includes('specialist-required') ? '전문 운송 확인' : '',
      ].filter(Boolean);
      headline =
        notes.length > 0 ? `${label} 후보 · ${notes[0]}` : `${label} 후보`;
    } else if (recommendation.confidence === 'estimated') {
      headline = `${label} 추천 · 추정값 사용`;
    } else if (!recommendation.smallerCombinationsChecked) {
      headline = `${label} 배치 예시 · 일부 차량 미확인`;
    } else {
      headline = `${label} 추천`;
    }
  } else if (recommendation.reason === 'incomplete') {
    headline = '일부 차량을 확인하지 못했어요';
  }

  let conservativeLine: string | null = null;
  if (conservative?.changed && plan.conservative) {
    const other = plan.conservative.recommendation;
    if (other.kind === 'recommended') {
      conservativeLine = `보수적으로 계산하면 ${getCombinationLabel(other.combinationId, combinations)}`;
    } else if (other.reason === 'incomplete') {
      conservativeLine = '보수적으로 계산한 결과는 확인 미완료';
    } else {
      conservativeLine = '보수적으로 계산하면 맞는 차량 없음';
    }
  }

  return {
    tone: view.tone,
    badge: view.badge,
    headline,
    boxLine: warnings.includes('boxes-unknown')
      ? '박스 수를 몰라 큰 짐만 계산했어요.'
      : null,
    conservativeLine,
    unmeasuredLine,
  };
}

export function describePinnedStageBanner(
  plan: PlanResult,
  shown: ShownCombination & { result: CombinationResult },
  units: TransportUnit[],
  vehicles: VehicleSpec[],
  combinations: VehicleCombination[]
): PinnedStageBannerView | null {
  if (shown.source !== 'pinned') return null;

  const rec = describeRecommendation(plan, combinations);
  const status = describeStatus(shown.result);
  const pinnedLabel = getCombinationLabel(shown.combinationId, combinations);
  const recommendedText = rec.combinationId
    ? `자동 추천 ${getCombinationLabel(rec.combinationId, combinations)}`
    : plan.recommendation.kind === 'none' &&
        plan.recommendation.reason === 'incomplete'
      ? '자동 추천 확인 미완료'
      : '자동 추천 없음';

  const { result } = shown;
  let summary = '';
  let showReasonLink = true;

  if (result.status === 'fit') {
    summary = `선택한 ${pinnedLabel}에 모두 배치했어요.`;
    showReasonLink = false;
  } else if (result.status === 'search-limit' || result.status === 'error') {
    summary = `선택한 ${withParticle(pinnedLabel, '은', '는')} 계산을 끝내지 못했어요. 들어가지 않는다는 뜻은 아니에요.`;
  } else if (result.status === 'not-fit') {
    summary = `선택한 ${pinnedLabel}에 짐 ${result.unplaced.length}개가 남았어요. 싣는 순서나 방향을 바꾸면 달라질 수 있어요.`;
  } else {
    const primary =
      result.rejections.find(r => r.kind === 'door' || r.kind === 'inner') ??
      result.rejections[0];
    if (!primary) {
      summary = `선택한 ${withParticle(pinnedLabel, '은', '는')} 상세 사유를 확인하지 못했어요.`;
    } else if (primary.kind === 'door' || primary.kind === 'inner') {
      const unitLabel =
        units.find(({ id }) => id === primary.unitId)?.label ?? '짐';
      const target = primary.kind === 'door' ? '후문' : '적재함';
      const excess = formatExcess(primary.actualMm - primary.limitMm);
      const comparison =
        primary.side === 'height'
          ? `${target}보다 ${excess} 높음`
          : primary.side === 'width'
            ? `${target} 폭보다 ${excess} 넓음`
            : `${target} 길이보다 ${excess} 김`;
      const particle = comparison.endsWith('높음')
        ? '높아요'
        : comparison.endsWith('넓음')
          ? '넓어요'
          : '길어요';
      const spoken = comparison.replace(/(?:높음|넓음|김)$/, particle);
      summary = `선택한 ${withParticle(pinnedLabel, '은', '는')} ${withParticle(unitLabel, '이', '가')} ${spoken}`;
    } else {
      const rejected = describeRejection(primary, units, vehicles);
      summary = `선택한 ${withParticle(pinnedLabel, '은', '는')} ${rejected.title}`;
    }
  }

  return {
    recommendedText,
    statusLabel: status.label,
    statusTone: status.tone,
    summary,
    showReasonLink,
  };
}
export function describeStatus(result: CombinationResult): {
  label: string;
  tone: Tone;
} {
  switch (result.status) {
    case 'fit':
      return { label: '모두 배치', tone: 'ok' };
    case 'not-fit':
      return { label: `${result.unplaced.length}개 남음`, tone: 'warning' };
    case 'search-limit':
      return { label: '탐색 미완료', tone: 'missing' };
    case 'error':
      return { label: '계산 오류', tone: 'missing' };
    case 'rejected':
      return result.rejections.some(({ kind }) => kind === 'missing-vehicle')
        ? { label: '차량 규격 미확인', tone: 'missing' }
        : { label: '배치 전 검사 탈락', tone: 'warning' };
  }
}

const SIDE_LABELS = { length: '길이', width: '폭', height: '높이' } as const;

export function describeRejection(
  rejection: Rejection,
  units: TransportUnit[],
  vehicles: VehicleSpec[]
): { title: string; detail: string } {
  switch (rejection.kind) {
    case 'missing-vehicle': {
      const label = vehicles.find(
        ({ id }) => id === rejection.vehicleId
      )?.label;
      return {
        title: '차량 규격을 확인하지 못해 비교에서 뺐어요',
        detail: label ?? '근거가 있는 적재함 치수가 필요해요.',
      };
    }
    case 'door':
    case 'inner': {
      const label =
        units.find(({ id }) => id === rejection.unitId)?.label ?? '짐';
      const isDoor = rejection.kind === 'door';
      return {
        title: `${withParticle(label, '이', '가')} ${isDoor ? '이 차량의 문을 통과하지 못해요' : '적재함 안쪽보다 커요'}`,
        detail: [
          `${isDoor ? '문' : '안쪽'} ${SIDE_LABELS[rejection.side]} ${formatDimension(rejection.limitMm)}`,
          `짐 ${formatDimension(rejection.actualMm)}`,
          `${formatExcess(rejection.actualMm - rejection.limitMm)} 초과`,
        ].join(' · '),
      };
    }
    case 'volume':
      return {
        title: '짐 부피가 적재함 부피보다 커요',
        detail: `적재함 ${formatVolume(rejection.limitMm3)} · 짐 ${formatVolume(rejection.actualMm3)}`,
      };
    case 'weight':
      return {
        title: rejection.causedByEstimate
          ? '추정한 무게까지 더하면 차량 한도를 넘어요'
          : '확인된 중량만으로 이 차량 한도를 넘어요',
        detail: `한도 ${formatKg(rejection.limitGrams)} · 짐 ${formatKg(rejection.actualGrams)}${rejection.causedByEstimate ? ' (추정 포함)' : ''}`,
      };
  }
}

/** 같은 짐 여러 개가 같은 이유로 탈락하면 한 번만 쓴다. */
export function listRejections(
  result: CombinationResult,
  units: TransportUnit[],
  vehicles: VehicleSpec[]
): { title: string; detail: string }[] {
  const views = result.rejections.map(rejection =>
    describeRejection(rejection, units, vehicles)
  );
  return views.filter(
    (view, index) =>
      views.findIndex(
        other => other.title === view.title && other.detail === view.detail
      ) === index
  );
}

/** 모든 조합이 탈락했을 때 공통 이유를, 없으면 조합마다 첫 이유를 고른다. */
export function summarizeRejections(
  plan: PlanResult,
  units: TransportUnit[],
  vehicles: VehicleSpec[],
  combinations: VehicleCombination[]
): { common: boolean; reasons: { title: string; detail: string }[] } {
  const excess = (rejection: Rejection) => {
    switch (rejection.kind) {
      case 'missing-vehicle':
        return 0;
      case 'door':
      case 'inner':
        return rejection.actualMm - rejection.limitMm;
      case 'volume':
        return rejection.actualMm3 - rejection.limitMm3;
      case 'weight':
        return rejection.actualGrams - rejection.limitGrams;
    }
  };
  const byCombination = plan.combinations
    .filter(({ rejections }) => rejections.length > 0)
    .map(({ combinationId, rejections }) => ({
      combinationId,
      reasons: rejections
        .map(rejection => ({
          ...describeRejection(rejection, units, vehicles),
          excess: excess(rejection),
        }))
        .sort((left, right) => left.excess - right.excess),
    }));

  const titles = new Set(
    byCombination.flatMap(({ reasons }) => reasons.map(({ title }) => title))
  );
  const common = [...titles].flatMap(title => {
    const matches = byCombination.flatMap(
      ({ reasons }) => reasons.find(reason => reason.title === title) ?? []
    );
    if (matches.length < byCombination.length) return [];
    const [closest] = matches.sort((a, b) => a.excess - b.excess);
    return [{ title, detail: closest.detail }];
  });
  if (common.length > 0) return { common: true, reasons: common };
  return {
    common: false,
    reasons: byCombination.map(({ combinationId, reasons: [first] }) => ({
      title: `${getCombinationLabel(combinationId, combinations)}: ${first.title}`,
      detail: first.detail,
    })),
  };
}

export function groupPlacements(
  load: VehicleLoad,
  units: TransportUnit[]
): PlacementGroup[] {
  const unitById = new Map(units.map(unit => [unit.id, unit]));
  const groups = new Map<string, PlacementGroup>();
  for (const { unitId, orientation } of load.placements) {
    const unit = unitById.get(unitId);
    if (!unit) continue;
    const key = `${unit.rowId}/${unit.partId ?? ''}/${orientation}`;
    const group = groups.get(key);
    if (group) group.unitIds.push(unitId);
    else
      groups.set(key, {
        key,
        label: unit.label,
        pose: POSES[orientation],
        size: unit.packedSize,
        unitIds: [unitId],
      });
  }
  return [...groups.values()];
}

export function groupUnplaced(
  unplaced: UnplacedUnit[],
  units: TransportUnit[]
): UnplacedGroup[] {
  const unitById = new Map(units.map(unit => [unit.id, unit]));
  const groups = new Map<string, UnplacedGroup>();
  for (const { unitId, reason } of unplaced) {
    const unit = unitById.get(unitId);
    const key = `${unit?.rowId ?? unitId}/${unit?.partId ?? ''}/${reason}`;
    const group = groups.get(key);
    if (group) group.unitIds.push(unitId);
    else
      groups.set(key, {
        key,
        label: unit?.label ?? '이름을 확인하지 못한 짐',
        size: unit?.packedSize ?? null,
        reason,
        unitIds: [unitId],
      });
  }
  return [...groups.values()];
}

/** 추천을 바꿀 수 있는 미확인 항목을 앞에 둔다. */
export function listConditions(
  plan: PlanResult,
  units: TransportUnit[],
  rows: InventoryRow[]
): ConditionView[] {
  const has = (warning: PlanWarning) => plan.warnings.includes(warning);
  const boxRowIds = new Set(
    rows.filter(row => row.kind === 'box').map(row => row.id)
  );
  const rowIdsByWarning = new Map<PlanWarning, Set<string>>();
  for (const unit of units) {
    for (const warning of getUnitWarnings(unit)) {
      const rowIds = rowIdsByWarning.get(warning) ?? new Set();
      rowIdsByWarning.set(warning, rowIds.add(unit.rowId));
    }
  }
  const rowIdsOf = (warning: PlanWarning) => [
    ...(rowIdsByWarning.get(warning) ?? []),
  ];
  const conditions: ConditionView[] = [];
  const add = (
    key: string,
    important: boolean,
    text: string,
    rowIds: string[] = []
  ) => conditions.push({ key, important, text, rowIds });

  if (has('boxes-unknown'))
    add(
      'boxes-unknown',
      true,
      '큰 짐만 계산했어요. 박스를 넣으면 차량이 달라질 수 있어요.'
    );
  if (has('stacking-unknown')) {
    const rowIds = rowIdsOf('stacking-unknown');
    const boxes = rowIds.filter(id => boxRowIds.has(id));
    const others = rowIds.filter(id => !boxRowIds.has(id));
    if (boxes.length > 0)
      add(
        'stacking-unknown-box',
        true,
        '박스를 한 층으로만 계산해 차량이 크게 나올 수 있어요.',
        boxes
      );
    if (others.length > 0)
      add(
        'stacking-unknown',
        false,
        '위에 올릴 수 있는 무게를 모르는 짐 위에는 아무것도 쌓지 않았어요.',
        others
      );
  }
  if (has('weight-unknown'))
    add(
      'weight-unknown',
      true,
      `짐 ${plan.weight.unknownCount}개의 무게를 몰라 차량 한도를 끝까지 확인하지 못했어요.`,
      rowIdsOf('weight-unknown')
    );
  if (has('padding-missing'))
    add(
      'padding-missing',
      true,
      '포장 여유를 반영하지 못한 짐이 있어요. 포장하면 더 커질 수 있어요.',
      rowIdsOf('padding-missing')
    );
  if (has('specialist-required'))
    add(
      'specialist-required',
      true,
      '전문 운송이 필요한지 업체에 확인할 짐이 있어요.',
      rowIdsOf('specialist-required')
    );

  const weightRowIds = has('weight-estimated')
    ? rowIdsOf('weight-estimated')
    : [];
  const stackingRowIds = has('stacking-estimated')
    ? rowIdsOf('stacking-estimated')
    : [];
  const boxWeightRowIds = weightRowIds.filter(id =>
    stackingRowIds.includes(id)
  );
  const otherWeightRowIds = weightRowIds.filter(
    id => !stackingRowIds.includes(id)
  );
  const stackingOnlyRowIds = stackingRowIds.filter(
    id => !weightRowIds.includes(id)
  );
  if (boxWeightRowIds.length > 0)
    add(
      'box-estimated',
      false,
      '박스 무게와 쌓는 단수는 추정했어요.',
      boxWeightRowIds
    );
  if (otherWeightRowIds.length > 0)
    add(
      'weight-estimated',
      false,
      '무게를 입력하지 않은 짐은 추정한 무게로 계산했어요.',
      otherWeightRowIds
    );
  if (stackingOnlyRowIds.length > 0)
    add(
      'stacking-estimated',
      false,
      '박스를 쌓는 단수는 추정했어요.',
      stackingOnlyRowIds
    );
  if (has('padding-estimated'))
    add(
      'padding-estimated',
      false,
      '포장 여유는 추정했어요. 실제로 포장한 크기를 재면 결과가 달라질 수 있어요.',
      rowIdsOf('padding-estimated')
    );
  if (has('orientation-estimated'))
    add(
      'orientation-estimated',
      false,
      '옆으로 세우거나 눕혀 싣는 자세는 추정했어요. 메모리폼 매트리스처럼 자세를 바꾸면 안 되는 짐은 끄고 다시 계산해 보세요.',
      rowIdsOf('orientation-estimated')
    );

  return conditions.sort(
    (left, right) => Number(right.important) - Number(left.important)
  );
}

export function comparePlans(
  original: PlanResult,
  reduced: PlanResult,
  combinations: VehicleCombination[],
  pinnedCombinationId: string | null
): PlanComparison {
  const suggestion = ({ recommendation }: PlanResult) =>
    recommendation.kind === 'recommended'
      ? getCombinationLabel(recommendation.combinationId, combinations)
      : recommendation.reason === 'empty'
        ? '옮길 짐 없음'
        : recommendation.reason === 'incomplete'
          ? '확인 미완료'
          : recommendation.reason === 'no-vehicle'
            ? '차량 자료 없음'
            : '추천 없음';
  const row = (label: string, read: (plan: PlanResult) => string) => ({
    label,
    original: read(original),
    reduced: read(reduced),
  });
  const pinnedStatus = (plan: PlanResult) => {
    const result = plan.combinations.find(
      ({ combinationId }) => combinationId === pinnedCombinationId
    );
    return result &&
      plan.recommendation.kind === 'none' &&
      plan.recommendation.reason === 'empty'
      ? '옮길 짐 없음'
      : result
        ? describeStatus(result).label
        : '결과 없음';
  };

  const before = suggestion(original);
  const after = suggestion(reduced);
  const vehicleChange =
    before !== after
      ? `${before} → ${after}`
      : original.recommendation.kind === 'recommended'
        ? `두 경우 모두 ${withParticle(before, '이에요', '예요')}`
        : original.recommendation.kind === 'none' &&
            original.recommendation.reason === 'incomplete'
          ? '두 목록 모두 확인 미완료예요'
          : '두 목록 모두 추천 차량이 없어요';
  const volumeRange = `${formatVolume(original.totalVolumeMm3)} → ${formatVolume(reduced.totalVolumeMm3)}`;
  return {
    summary: `${vehicleChange} · 부피 ${formatVolumeDifference(original.totalVolumeMm3, reduced.totalVolumeMm3)}`,
    volumeRange,
    rows: [
      row('자동 추천', suggestion),
      ...(pinnedCombinationId === null
        ? []
        : [
            row(
              `직접 고른 ${getCombinationLabel(pinnedCombinationId, combinations)}`,
              pinnedStatus
            ),
          ]),
      row('포장 부피', plan => formatVolume(plan.totalVolumeMm3)),
      row('무게', plan => formatWeight(plan.weight)),
      row(
        '확인할 조건',
        plan =>
          plan.warnings.map(warning => WARNING_LABELS[warning]).join(', ') ||
          '없음'
      ),
    ],
  };
}

export function buildMoverQuestions(
  plan: PlanResult,
  units: TransportUnit[],
  rows: InventoryRow[]
): string[] {
  const has = (warning: PlanWarning) => plan.warnings.includes(warning);
  const names = (matches: (row: InventoryRow) => boolean) => {
    const found = [...new Set(rows.filter(matches).map(row => row.name))];
    return found.length > 2
      ? `${found.slice(0, 2).join(', ')} 등 ${found.length}가지`
      : found.join(', ');
  };
  const specialistRowIds = new Set(
    units.filter(unit => unit.requiresSpecialist).map(unit => unit.rowId)
  );
  const oversizedRowIds = new Set(
    plan.combinations.flatMap(({ rejections }) =>
      rejections.flatMap(rejection =>
        rejection.kind === 'door' || rejection.kind === 'inner'
          ? units
              .filter(unit => unit.id === rejection.unitId)
              .map(unit => unit.rowId)
          : []
      )
    )
  );
  const oversized = names(
    row => oversizedRowIds.has(row.id) && row.parts === null
  );
  const specialist = names(row => specialistRowIds.has(row.id));
  const separate = names(row => row.separateTransport);
  const disassembled = names(
    row => row.parts !== null && !row.separateTransport
  );

  return [
    '차량 적재함 안쪽 길이·폭·높이와 문 높이는 얼마인가요?',
    ...(has('boxes-unknown')
      ? ['박스가 몇 개까지 늘어도 같은 차량과 견적으로 옮길 수 있나요?']
      : []),
    ...(oversized ? [`${oversized}: 분해해서 옮기나요?`] : []),
    ...(has('orientation-estimated')
      ? ['매트리스, 장롱, 책장은 어떤 자세로 싣나요?']
      : []),
    ...(disassembled
      ? [`${disassembled}: 분해와 조립 비용이 견적에 들어 있나요?`]
      : []),
    ...(specialist
      ? [`${specialist}: 전문 운송이 필요한가요? 비용이 따로 드나요?`]
      : []),
    ...(separate
      ? [`${separate}: 이전 설치 업체가 따로 옮기는 짐으로 빼고 견적을 냈나요?`]
      : []),
    ...(rows.some(row => row.kind === 'box' && !row.separateTransport)
      ? ['책처럼 무거운 박스까지 포함한 견적인가요?']
      : []),
    ...(has('weight-unknown') || has('weight-estimated')
      ? ['짐 무게를 직접 확인하나요? 차량 적재 한도는 얼마인가요?']
      : []),
    '차량이 집 앞까지 들어갈 수 있나요? 사다리차나 승강기 사용료는 따로인가요?',
  ];
}
