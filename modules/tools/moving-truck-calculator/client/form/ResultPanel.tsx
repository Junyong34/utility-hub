import type { ReactNode, RefObject } from 'react';
import Link from 'next/link';
import { Button } from '@/shared/ui/button';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import { StatusBadge } from '@/shared/ui/status-badge';
import type {
  CombinationResult,
  InventoryDraft,
  InventoryIssue,
  MovingDataSet,
  PlanId,
  PlanResult,
  TransportUnit,
} from '../../domain/types.ts';
import {
  AllRejectedIssues,
  CombinationIssues,
} from '../../ui/calculator/CombinationIssues.tsx';
import { CombinationTable } from '../../ui/calculator/CombinationTable.tsx';
import { ComparisonTable } from '../../ui/calculator/ComparisonTable.tsx';
import { ConditionList } from '../../ui/calculator/ConditionList.tsx';
import { Disclosure } from '../../ui/calculator/Disclosure.tsx';
import {
  LoadUsage,
  VehicleSpecList,
} from '../../ui/calculator/LoadDetails.tsx';
import { RecommendationCard } from '../../ui/calculator/RecommendationCard.tsx';
import {
  buildMoverQuestions,
  comparePlans,
  describeRecommendation,
  describeStatus,
  getCombinationLabel,
  listConditions,
} from '../../ui/calculator/result-view.ts';
import { getRowLabel } from '../../ui/calculator/spaces.ts';
import { hasExclusions } from './draft-editing.ts';
import { ReduceSection } from './ReduceSection.tsx';
import type { EstimateState } from './use-estimate.ts';
import type { Stage } from './use-stage.ts';

const CHECKLIST_PATH = '/tools/move-in-planner/todo';
const PLAN_OPTIONS = [
  { value: 'original', label: '원래 목록' },
  { value: 'reduced', label: '줄인 목록' },
] as const;

interface ResultPanelProps {
  data: MovingDataSet;
  draft: InventoryDraft;
  estimate: EstimateState;
  stage: Stage;
  headingRef: RefObject<HTMLHeadingElement | null>;
  reduceNotice: string | null;
  onPin: (combinationId: string | null) => void;
  onEditRow: (rowId: string) => void;
  onEnterBoxes: () => void;
  onExclude: (rowId: string, quantity: number) => void;
  onRestoreExclusions: () => void;
  onApplyExclusions: () => void;
}

export function ResultPanel(props: ResultPanelProps) {
  const { data, draft, estimate, headingRef } = props;
  const { input, status, result } = estimate;
  const original = result?.plans.find(plan => plan.id === 'original');
  const reduced = result?.plans.find(plan => plan.id === 'reduced');

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="scroll-mt-24 text-xl font-semibold outline-none"
      >
        적재 결과
      </h2>

      <p role="status" className="sr-only">
        {original ? announce(original, reduced, data) : ''}
        {status === 'error' ? '계산을 마치지 못했어요.' : ''}
      </p>

      {input.kind === 'empty' ? (
        <EmptyResult
          allSeparate={input.reason === 'all-separate'}
          boxesUnknown={input.boxesUnknown}
        />
      ) : null}
      {input.kind === 'invalid' ? (
        <InvalidResult issues={input.issues} {...props} />
      ) : null}
      {status === 'calculating' ? (
        <Message
          title="차량을 비교하고 있어요"
          text="담은 짐을 차량마다 배치해 보는 중이에요."
        />
      ) : null}
      {status === 'error' ? (
        <Message
          title="계산을 마치지 못했어요"
          text="담은 짐은 그대로 있어요. 차량이 부족하다는 뜻은 아니에요."
        >
          <Button
            type="button"
            size="lg"
            variant="cream"
            onClick={estimate.retry}
          >
            다시 계산
          </Button>
        </Message>
      ) : null}
      {input.kind === 'ready' && original ? (
        <PlanDetails
          {...props}
          original={original}
          reduced={reduced ?? null}
          unitsByPlan={
            new Map(input.plans.map(plan => [plan.id, plan.units] as const))
          }
        />
      ) : null}

      {input.kind === 'ready' ? (
        <ReduceSection
          draft={draft}
          notice={props.reduceNotice}
          comparison={
            original && reduced ? (
              <ComparisonTable
                comparison={comparePlans(
                  original,
                  reduced,
                  data.combinations,
                  draft.pinnedCombinationId
                )}
              />
            ) : hasExclusions(draft) && status === 'calculating' ? (
              <p className="text-sm text-muted-foreground">
                줄인 목록을 다시 계산하고 있어요.
              </p>
            ) : null
          }
          onExclude={props.onExclude}
          onRestore={props.onRestoreExclusions}
          onApply={props.onApplyExclusions}
        />
      ) : null}

      {input.kind === 'ready' && original ? (
        <section
          aria-labelledby="moving-truck-questions"
          className="flex flex-col gap-3"
        >
          <h3 id="moving-truck-questions" className="text-lg font-semibold">
            견적받기 전 확인할 내용
          </h3>
          <ul className="flex list-disc flex-col gap-2 pl-5 text-sm leading-relaxed break-keep">
            {buildMoverQuestions(
              original,
              input.plans[0].units,
              draft.rows
            ).map(question => (
              <li key={question}>{question}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <Link
        href={CHECKLIST_PATH}
        className="inline-flex min-h-11 items-center self-start text-sm font-medium underline underline-offset-4"
      >
        이사 체크리스트로
      </Link>
    </div>
  );
}

/** 결과가 나올 때 한 번 읽을 짧은 요약. */
function announce(
  original: PlanResult,
  reduced: PlanResult | undefined,
  { combinations }: MovingDataSet
): string {
  if (reduced)
    return `비교 결과. ${comparePlans(original, reduced, combinations, null).summary}.`;
  const view = describeRecommendation(original, combinations);
  const label = view.combinationId
    ? ` ${getCombinationLabel(view.combinationId, combinations)}.`
    : '';
  return `계산 결과. ${view.title}.${label}`;
}

function Message({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex min-h-48 flex-col items-start justify-center gap-3 rounded-lg border border-beige-deep bg-cream-soft p-5">
      <h3 className="text-xl font-semibold break-keep">{title}</h3>
      <p className="text-sm leading-relaxed break-keep">{text}</p>
      {children}
    </div>
  );
}

function EmptyResult({
  allSeparate,
  boxesUnknown,
}: {
  allSeparate: boolean;
  boxesUnknown: boolean;
}) {
  return allSeparate ? (
    <Message
      title="담은 짐이 모두 별도 운송이에요"
      text={`차량에 실을 짐이 없어 추천하지 않아요.${boxesUnknown ? ' 잔짐 박스는 아직 확인하지 않았어요.' : ''}`}
    />
  ) : (
    <Message
      title="가구나 박스를 추가해 주세요"
      text="짐을 담으면 부피와 들어갈 만한 차량, 더 확인할 짐을 여기에 정리해 드려요."
    />
  );
}

function InvalidResult({
  issues,
  draft,
  onEditRow,
}: { issues: InventoryIssue[] } & Pick<
  ResultPanelProps,
  'draft' | 'onEditRow'
>) {
  const overLimit = issues.some(({ reason }) => reason === 'quantity-limit');
  const rowIds = new Set(issues.map(({ rowId }) => rowId));
  const rows = draft.rows.filter(row => rowIds.has(row.id));
  return (
    <Message
      title="확인이 필요한 짐이 있어요"
      text={
        overLimit
          ? '분해한 부품까지 더해 500개를 넘었어요. 수량을 줄이면 다시 계산해요.'
          : '값을 고치면 바로 다시 계산해요. 그 전에는 차량을 추천하지 않아요.'
      }
    >
      <div className="flex flex-wrap gap-2">
        {rows.map(row => (
          <Button
            key={row.id}
            type="button"
            variant="onCream"
            className="h-auto min-h-11 max-w-full py-2 whitespace-normal"
            onClick={() => onEditRow(row.id)}
          >
            {getRowLabel(row)} 확인
          </Button>
        ))}
      </div>
    </Message>
  );
}

function PlanDetails({
  data,
  draft,
  estimate,
  stage,
  original,
  reduced,
  unitsByPlan,
  onPin,
  onEditRow,
  onEnterBoxes,
}: ResultPanelProps & {
  original: PlanResult;
  reduced: PlanResult | null;
  unitsByPlan: Map<PlanId, TransportUnit[]>;
}) {
  const plan = (stage.planId === 'reduced' && reduced) || original;
  const units = unitsByPlan.get(plan.id) ?? [];
  const { shown } = stage;
  const failed = plan.combinations.some(({ status }) => status === 'error');
  const isEmpty =
    plan.recommendation.kind === 'none' &&
    plan.recommendation.reason === 'empty';

  return (
    <div className="flex min-w-0 flex-col gap-5">
      {reduced ? (
        <SegmentedControl
          label="볼 목록"
          value={plan.id}
          options={PLAN_OPTIONS}
          onChange={stage.selectPlan}
        />
      ) : null}
      <RecommendationCard
        plan={plan}
        combinations={data.combinations}
        vehicles={data.vehicles}
      />
      <ConditionList
        conditions={listConditions(plan, units, draft.rows)}
        rows={draft.rows}
        onEditRow={onEditRow}
        onEnterBoxes={onEnterBoxes}
      />
      {failed ? (
        <Button
          type="button"
          size="lg"
          variant="cream"
          className="self-start"
          onClick={estimate.retry}
        >
          다시 계산
        </Button>
      ) : null}
      {shown && !isEmpty ? (
        <CombinationDetails
          data={data}
          units={units}
          result={shown.result}
          source={shown.source}
          stage={stage}
        />
      ) : null}
      {!shown && !isEmpty ? (
        <AllRejectedIssues
          plan={plan}
          units={units}
          vehicles={data.vehicles}
          combinations={data.combinations}
        />
      ) : null}
      <div className="border-b border-hairline-soft">
        {isEmpty ? null : (
          <Disclosure title="차량 조합별 결과">
            <CombinationTable
              plan={plan}
              combinations={data.combinations}
              shownCombinationId={shown?.combinationId ?? null}
              onSelect={onPin}
            />
          </Disclosure>
        )}
        <Disclosure title="차량 규격 보기">
          <VehicleSpecList vehicles={data.vehicles} />
        </Disclosure>
        <Disclosure title="어떻게 계산했나요?">
          <p className="text-sm leading-relaxed break-keep">
            짐을 포장한 크기의 상자로 보고 정해진 순서로 배치해 봐요. 아래 짐
            하나가 바닥 전체를 받칠 때만 쌓아서 실제보다 차량이 크게 나올 수
            있어요. 계단, 승강기, 고정 작업은 계산하지 않아요.
          </p>
        </Disclosure>
      </div>
    </div>
  );
}

const SOURCE_LABELS = {
  pinned: '직접 고른 차량',
  recommended: '추천 차량의 배치',
  closest: '남은 짐 확인용 배치',
} as const;

function CombinationDetails({
  data,
  units,
  result,
  source,
  stage,
}: {
  data: MovingDataSet;
  units: TransportUnit[];
  result: CombinationResult;
  source: keyof typeof SOURCE_LABELS;
  stage: Stage;
}) {
  const status = describeStatus(result);

  return (
    <section
      aria-labelledby="moving-truck-shown"
      data-testid="shown-combination"
      className="flex min-w-0 flex-col gap-4 rounded-lg border border-hairline bg-card p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 id="moving-truck-shown" className="flex flex-col">
          <span className="text-sm text-muted-foreground">
            {SOURCE_LABELS[source]}
          </span>
          <span className="text-lg font-semibold">
            {getCombinationLabel(result.combinationId, data.combinations)}
          </span>
        </h3>
        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
      </div>
      <CombinationIssues
        result={result}
        units={units}
        vehicles={data.vehicles}
        selectedUnitId={stage.selectedUnitId}
        onSelectUnit={stage.selectUnit}
      />
      {result.loads.length > 0 ? (
        <LoadUsage loads={result.loads} vehicles={data.vehicles} />
      ) : (
        <p className="text-sm leading-relaxed text-muted-foreground break-keep">
          배치하기 전에 멈춰 보여드릴 배치 그림이 없어요.
        </p>
      )}
    </section>
  );
}
