import { useState, type ReactNode, type Ref, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import Link from 'next/link';
import { Copy } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import { StatusBadge } from '@/shared/ui/status-badge';
import { MAX_TOTAL_UNITS } from '../../domain/limits.ts';
import type {
  CombinationResult,
  InventoryDraft,
  InventoryIssue,
  MovingDataSet,
  PlanResult,
  TransportUnit,
  UnmeasuredItem,
} from '../../domain/types.ts';
import {
  AllRejectedIssues,
  CombinationIssues,
} from '../../ui/calculator/CombinationIssues.tsx';
import { CombinationTable } from '../../ui/calculator/CombinationTable.tsx';
import { ComparisonTable } from '../../ui/calculator/ComparisonTable.tsx';
import {
  AssumptionList,
  ConditionList,
} from '../../ui/calculator/ConditionList.tsx';
import { Disclosure } from '../../ui/calculator/Disclosure.tsx';
import {
  LoadUsage,
  VehicleSpecList,
} from '../../ui/calculator/LoadDetails.tsx';
import { buildQuoteInquiryText } from '../../ui/calculator/quote-text.ts';
import { RecommendationCard } from '../../ui/calculator/RecommendationCard.tsx';
import {
  buildMoverQuestions,
  comparePlans,
  describeRecommendation,
  describeStatus,
  getCombinationLabel,
  listConditions,
  type SelectedUnitView,
} from '../../ui/calculator/result-view.ts';
import {
  focusTarget,
  selectFocusTarget,
  type FocusTarget,
} from '../../ui/calculator/screen-targets.ts';
import { SelectionCard } from '../../ui/calculator/SelectionCard.tsx';
import { getRowLabel, getSpaceLabel } from '../../ui/calculator/spaces.ts';
import { countUnmeasured } from './draft-editing.ts';
import { QuoteCopyDialog } from './QuoteCopyDialog.tsx';
import { ReduceSection } from './ReduceSection.tsx';
import type { EstimateState } from './use-estimate.ts';
import { useInView } from './use-in-view.ts';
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
  selection: SelectedUnitView | null;
  scrollContainerRef: RefObject<HTMLElement | null>;
  headingRef: RefObject<HTMLHeadingElement | null>;
  reduceNotice: string | null;
  compact: boolean;
  onPin: (combinationId: string | null) => void;
  onEditRow: (rowId: string) => void;
  onMeasureUnmeasured: (id: string) => void;
  onEnterBoxes: () => void;
  onExclude: (rowId: string, quantity: number) => void;
  /** 원래 목록은 두고 이 짐들을 모두 뺀 비교안을 만든다. */
  onExcludeRows: (rowIds: string[]) => void;
  onExcludeDisposal: () => void;
  onIncludeSeparate: (rowId: string) => void;
  onRestoreExclusions: () => void;
  onApplyExclusions: () => void;
}

export function ResultPanel(props: ResultPanelProps) {
  const { data, draft, estimate, headingRef, selection, scrollContainerRef } =
    props;
  const [quoteOpen, setQuoteOpen] = useState(false);
  // 다시 계산하는 동안 결과가 사라져도 펼친 상태를 지킨다.
  const [rowsOpen, setRowsOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [card, setCard] = useState<HTMLElement | null>(null);
  const [selectionBox, setSelectionBox] = useState<HTMLElement | null>(null);
  const cardVisible = useInView(card, scrollContainerRef);
  const selectionVisible = useInView(selectionBox, scrollContainerRef);
  const { input, status, result } = estimate;
  const unmeasuredCount = countUnmeasured(draft);
  const original = result?.plans.find(plan => plan.id === 'original');
  const reduced = result?.plans.find(plan => plan.id === 'reduced');
  const activePlan =
    props.stage.planId === 'reduced' && reduced ? reduced : original;
  const selectionInPlan =
    input.kind === 'ready' &&
    activePlan !== undefined &&
    !isEmptyPlan(activePlan);

  const goTo = (target: FocusTarget) => {
    const heading = scrollContainerRef.current?.querySelector<HTMLElement>(
      selectFocusTarget(target)
    );
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: 'start' });
  };

  const scrollToSelection = () => {
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    selectionBox?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'nearest',
    });
    selectionBox?.focus({ preventScroll: true });
  };

  const selectionNode = selection ? (
    <div
      ref={setSelectionBox}
      tabIndex={-1}
      className="scroll-mt-16 outline-none"
    >
      <SelectionCard
        selection={selection}
        onEdit={() => props.onEditRow(selection.rowId)}
      />
    </div>
  ) : null;
  const activeUnits =
    input.kind === 'ready' && activePlan
      ? (input.plans.find(plan => plan.id === activePlan.id)?.units ?? [])
      : [];
  const conditions = activePlan
    ? listConditions(activePlan, activeUnits, draft.rows).filter(
        condition => !props.compact || condition.key !== 'boxes-unknown'
      )
    : [];
  const showsSelectionBar = selection !== null && !selectionVisible;
  // 좁은 화면은 아래쪽 요약 막대가 같은 일을 한다.
  const showsSummaryBar = !props.compact && activePlan && !cardVisible;
  const canCopyQuote =
    input.kind === 'ready' &&
    activePlan !== undefined &&
    status === 'done' &&
    !props.stage.stale;
  const quoteText =
    quoteOpen && activePlan
      ? buildQuoteInquiryText({
          draft,
          data,
          planId: activePlan.id,
          plan: activePlan,
          units: activeUnits,
        })
      : '';
  const comparisonData =
    original && reduced
      ? comparePlans(
          original,
          reduced,
          data.combinations,
          draft.pinnedCombinationId
        )
      : null;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="scroll-mt-24 text-heading-5 font-semibold outline-none max-lg:hidden lg:flex lg:min-h-11 lg:items-center"
      >
        적재 결과
      </h2>

      {showsSelectionBar || showsSummaryBar ? (
        // 높이를 차지하지 않아 나타날 때 아래 내용이 밀리지 않는다.
        <div className="sticky top-0 z-10 -mb-4 h-0">
          <div className="divide-y divide-hairline-soft rounded-lg border border-hairline-strong bg-card/95 px-3 shadow-card backdrop-blur-sm">
            {showsSummaryBar ? (
              <PinnedLine
                testId="result-summary-bar"
                text={summarizeInOneLine(
                  activePlan,
                  data,
                  conditions.filter(({ important }) => important).length
                )}
                action="추천 보기"
                onAction={() => goTo('recommendation')}
              />
            ) : null}
            {showsSelectionBar ? (
              <PinnedLine
                text={`선택한 짐: ${selection.label}`}
                action="선택한 짐 보기"
                onAction={scrollToSelection}
              />
            ) : null}
          </div>
        </div>
      ) : null}

      <p role="status" className="sr-only">
        {original ? announce(original, reduced, data) : ''}
        {status === 'error' ? '계산을 마치지 못했어요.' : ''}
      </p>

      {!selectionInPlan ? selectionNode : null}

      {input.kind === 'empty' && input.reason === 'all-separate' ? (
        <Message
          title="담은 짐이 모두 별도 운송이에요"
          text="트럭에 실을 짐은 목록에서 별도 운송을 해제해 주세요."
        />
      ) : null}
      {unmeasuredCount > 0 ? (
        <UnmeasuredNotice
          unmeasured={draft.unmeasured}
          count={unmeasuredCount}
          onMeasureUnmeasured={props.onMeasureUnmeasured}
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
      {status === 'error' && !props.compact ? (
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
      {input.kind === 'ready' && activePlan ? (
        <PlanSummary
          {...props}
          cardRef={setCard}
          plan={activePlan}
          units={activeUnits}
          comparing={reduced !== undefined}
          conditionList={
            <ConditionList
              conditions={conditions}
              rows={draft.rows}
              rowsOpen={rowsOpen}
              onRowsOpenChange={setRowsOpen}
              onEditRow={props.onEditRow}
              onEnterBoxes={props.onEnterBoxes}
            />
          }
          quoteButton={
            <Button
              type="button"
              variant="cream"
              className="h-11 self-start px-3"
              disabled={!canCopyQuote}
              onClick={() => setQuoteOpen(true)}
            >
              <Copy aria-hidden="true" />
              견적 문의용 목록 복사
            </Button>
          }
          selectionNode={selectionInPlan ? selectionNode : null}
          onCompareWithout={rowIds => {
            // 비교 결과가 제목 아래에 나온 뒤에 옮긴다.
            flushSync(() => props.onExcludeRows(rowIds));
            goTo('reduce');
          }}
        />
      ) : null}

      {input.kind === 'ready' ? (
        <ReduceSection
          draft={draft}
          notice={props.reduceNotice}
          activePlanId={props.stage.planId}
          comparisonData={comparisonData}
          isCalculating={status === 'calculating'}
          comparison={
            comparisonData ? (
              <ComparisonTable comparison={comparisonData} />
            ) : null
          }
          onSelectPlan={props.stage.selectPlan}
          onExclude={props.onExclude}
          onExcludeDisposal={props.onExcludeDisposal}
          onIncludeSeparate={props.onIncludeSeparate}
          onRestore={props.onRestoreExclusions}
          onApply={props.onApplyExclusions}
        />
      ) : null}

      {input.kind === 'ready' && activePlan ? (
        <PlanCalculation
          data={data}
          stage={props.stage}
          plan={activePlan}
          units={activeUnits}
          assumptions={
            <AssumptionList
              conditions={conditions}
              rows={draft.rows}
              onEditRow={props.onEditRow}
            />
          }
          open={detailsOpen}
          onOpenChange={setDetailsOpen}
          onPin={props.onPin}
        />
      ) : null}

      {input.kind === 'ready' && original ? (
        <section
          aria-labelledby="moving-truck-questions"
          className="flex flex-col gap-2"
        >
          <h3 id="moving-truck-questions" className="text-base font-semibold">
            견적받기 전 확인할 내용
          </h3>
          <ul className="flex list-disc flex-col gap-2 pl-5 text-sm leading-relaxed break-keep">
            {buildMoverQuestions(
              activePlan ?? original,
              activeUnits,
              draft.rows
            ).map(question => (
              <li key={question}>{question}</li>
            ))}
          </ul>
          <QuoteCopyDialog
            open={quoteOpen && canCopyQuote}
            planId={activePlan?.id ?? 'original'}
            text={quoteText}
            onOpenChange={setQuoteOpen}
          />
        </section>
      ) : null}

      {original ? (
        <Link
          href={CHECKLIST_PATH}
          className="inline-flex min-h-11 items-center self-start text-sm font-medium underline underline-offset-4"
        >
          이사 체크리스트 보기
        </Link>
      ) : null}
    </div>
  );
}

/** 추천 카드가 화면 밖일 때 보여 줄 한 줄. */
function summarizeInOneLine(
  plan: PlanResult,
  { combinations }: MovingDataSet,
  conditionCount: number
): string {
  const { combinationId, title } = describeRecommendation(plan, combinations);
  return [
    combinationId ? getCombinationLabel(combinationId, combinations) : title,
    conditionCount > 0 ? `확인할 것 ${conditionCount}가지` : null,
  ]
    .filter(text => text !== null)
    .join(' · ');
}

function PinnedLine({
  testId,
  text,
  action,
  onAction,
}: {
  testId?: string;
  text: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <div
      data-testid={testId}
      className="flex items-center justify-between gap-2 py-1"
    >
      <p className="min-w-0 truncate text-sm font-semibold tabular-nums">
        {text}
      </p>
      <Button
        type="button"
        variant="ghost"
        className="h-11 shrink-0 px-2"
        onClick={onAction}
      >
        {action}
      </Button>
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
    <div className="flex min-h-48 flex-col items-start justify-center gap-3 rounded-lg border border-beige-deep bg-cream-soft p-4">
      <h3 className="text-heading-5 font-semibold break-keep">{title}</h3>
      <p className="text-sm leading-relaxed break-keep">{text}</p>
      {children}
    </div>
  );
}

function UnmeasuredNotice({
  unmeasured,
  count,
  onMeasureUnmeasured,
}: {
  unmeasured: UnmeasuredItem[];
  count: number;
  onMeasureUnmeasured: (id: string) => void;
}) {
  return (
    <div
      data-testid="unmeasured-notice"
      className="flex flex-col gap-2 rounded-lg border border-hairline-strong bg-surface p-4 text-sm"
    >
      <p className="font-semibold break-keep">
        미측정 {count}개는 계산에서 빠졌어요
      </p>
      <p className="text-muted-foreground break-keep">
        크기를 재서 입력하면 부피와 차량 추천에 반영돼요.
      </p>
      <div className="flex flex-wrap gap-2">
        {unmeasured.map(item => (
          <Button
            key={item.id}
            type="button"
            variant="onCream"
            className="h-auto min-h-11 max-w-full py-2 whitespace-normal wrap-anywhere"
            onClick={() => onMeasureUnmeasured(item.id)}
          >
            {getSpaceLabel(item.spaceId)} {item.name} 크기 입력
          </Button>
        ))}
      </div>
    </div>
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
          ? `분해한 부품까지 더해 ${MAX_TOTAL_UNITS}개를 넘었어요. 수량을 줄이면 다시 계산해요.`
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

/** 추천과 이유, 확인할 것, 다음 행동을 이 순서로 보여준다. */
function PlanSummary({
  data,
  estimate,
  stage,
  cardRef,
  plan,
  units,
  comparing,
  conditionList,
  quoteButton,
  selectionNode,
  onEditRow,
  onCompareWithout,
}: ResultPanelProps & {
  cardRef: Ref<HTMLDivElement>;
  plan: PlanResult;
  units: TransportUnit[];
  /** 줄인 목록이 있어 두 결과를 오갈 수 있다. */
  comparing: boolean;
  conditionList: ReactNode;
  quoteButton: ReactNode;
  selectionNode: ReactNode;
  onCompareWithout: (rowIds: string[]) => void;
}) {
  const { shown } = stage;
  const failed = plan.combinations.some(({ status }) => status === 'error');

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {comparing ? (
        <SegmentedControl
          label="볼 목록"
          value={plan.id}
          options={PLAN_OPTIONS}
          onChange={stage.selectPlan}
        />
      ) : null}
      <RecommendationCard
        ref={cardRef}
        plan={plan}
        units={units}
        combinations={data.combinations}
        vehicles={data.vehicles}
        onEditRow={onEditRow}
        onCompareWithout={onCompareWithout}
      />
      {conditionList}
      {quoteButton}
      {selectionNode}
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
      {/* 싣지 못한 이유와 남은 짐은 접지 않는다. */}
      {shown && !isEmptyPlan(plan) && shown.result.status !== 'fit' ? (
        <CombinationDetails
          data={data}
          units={units}
          result={shown.result}
          source={shown.source}
          stage={stage}
        />
      ) : null}
      {!shown && !isEmptyPlan(plan) ? (
        <AllRejectedIssues
          plan={plan}
          units={units}
          vehicles={data.vehicles}
          combinations={data.combinations}
        />
      ) : null}
    </div>
  );
}

/** 추천을 이해하는 데 꼭 필요하지 않은 계산 과정. */
function PlanCalculation({
  data,
  stage,
  plan,
  units,
  assumptions,
  open,
  onOpenChange,
  onPin,
}: Pick<ResultPanelProps, 'data' | 'stage' | 'onPin'> & {
  plan: PlanResult;
  units: TransportUnit[];
  assumptions: ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { shown } = stage;
  return (
    <Disclosure
      title="자세한 계산"
      open={open}
      onOpenChange={onOpenChange}
      className="border-b"
    >
      <div className="flex flex-col gap-4">
        {isEmptyPlan(plan) ? null : (
          <>
            {shown?.result.status === 'fit' ? (
              <CombinationDetails
                data={data}
                units={units}
                result={shown.result}
                source={shown.source}
                stage={stage}
              />
            ) : null}
            <section aria-labelledby="moving-truck-combinations">
              <h3
                id="moving-truck-combinations"
                className="text-sm font-semibold"
              >
                차량 조합별 결과
              </h3>
              <CombinationTable
                plan={plan}
                combinations={data.combinations}
                shownCombinationId={shown?.combinationId ?? null}
                onSelect={onPin}
              />
            </section>
          </>
        )}
        {assumptions}
        <div>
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
    </Disclosure>
  );
}

function isEmptyPlan({ recommendation }: PlanResult): boolean {
  return recommendation.kind === 'none' && recommendation.reason === 'empty';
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
      className="flex min-w-0 flex-col gap-3 rounded-lg border border-hairline bg-card p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3
          id="moving-truck-shown"
          {...focusTarget('shown-combination')}
          tabIndex={-1}
          className="flex scroll-mt-24 flex-col outline-none"
        >
          <span className="text-sm text-muted-foreground">
            {SOURCE_LABELS[source]}
          </span>
          <span className="text-base font-semibold">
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
