'use client';

import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type RefObject,
} from 'react';
import { flushSync } from 'react-dom';
import { CalculatorResetMenu } from '@/modules/calculator-session/client';
import { CALCULATOR_TOOL_LABELS } from '@/modules/calculator-session/public';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import { StatusBadge } from '@/shared/ui/status-badge';
import type {
  InventoryDraft,
  InventoryRow,
  ItemDefinition,
  ItemVariant,
  UnmeasuredItem,
} from '../domain/types.ts';
import { withParticle } from '../ui/calculator/format.ts';
import { describeMobileSummary } from '../ui/calculator/result-view.ts';
import type { MovingTruckFormProps } from './contracts.ts';
import {
  addRow,
  addUnmeasured,
  addVariantRow,
  applyExclusions,
  chooseBoxState,
  clearExclusions,
  countPieces,
  countUnmeasured,
  createCustomRow,
  createVariantRow,
  listExclusionChanges,
  promoteUnmeasuredToRow,
  removeRow,
  removeUnmeasured,
  replaceRow,
  restoreRows,
  restoreUnmeasured,
  setExcluded,
  setQuantity,
  setUnmeasuredQuantity,
  type RemovedRows,
  type RemovedUnmeasured,
} from './form/draft-editing.ts';
import { TOOL_ID } from './form/draft-persistence.ts';
import {
  InventoryPanel,
  type BoxChoice,
  type BrowseState,
  type ListNotice,
} from './form/InventoryPanel.tsx';
import { ResultPanel } from './form/ResultPanel.tsx';
import {
  RowEditorDialog,
  type RowEditorTarget,
} from './form/RowEditorDialog.tsx';
import { StagePanel } from './form/StagePanel.tsx';
import { useEstimate } from './form/use-estimate.ts';
import {
  useInventoryDraft,
  type RestoreNotice,
} from './form/use-inventory-draft.ts';
import { useStage } from './form/use-stage.ts';

type View = 'input' | 'result';

const VIEW_OPTIONS = [
  { value: 'input', label: '짐 선택' },
  { value: 'result', label: '적재 결과' },
] as const;
/** PC에서는 캔버스를 그대로 둔 채 좌우 메뉴만 스크롤한다. */
const PANEL_CLASS =
  'lg:rounded-xl lg:border lg:border-hairline lg:bg-card lg:p-4 xl:overflow-y-auto xl:overscroll-contain';
const INITIAL_BROWSE: BrowseState = {
  spaceId: 'living',
  query: '',
  itemId: null,
};
const LIMIT_MESSAGE =
  '분해한 부품까지 더해 500개까지 계산할 수 있어요. 수량을 줄여 주세요.';

function createRowId(
  rows: InventoryRow[],
  unmeasured: UnmeasuredItem[]
): string {
  const base = `row-${Date.now().toString(36)}`;
  const isUsed = (id: string) =>
    rows.some(row => row.id === id) || unmeasured.some(item => item.id === id);
  let id = base;
  for (let index = 2; isUsed(id); index += 1) id = `${base}-${index}`;
  return id;
}

export function MovingTruckForm(props: MovingTruckFormProps) {
  const { data, normalizeInventory, runner, Scene } = props;
  const [view, setView] = useState<View>('input');
  const [browse, setBrowse] = useState(INITIAL_BROWSE);
  const [enteringBoxes, setEnteringBoxes] = useState(false);
  const [editor, setEditor] = useState<RowEditorTarget | null>(null);
  const [listNotice, setListNotice] = useState<
    | (Omit<ListNotice, 'onUndo'> & {
        removed?: RemovedRows;
        removedUnmeasured?: RemovedUnmeasured;
      })
    | null
  >(null);
  const [reduceNotice, setReduceNotice] = useState<string | null>(null);
  const [holdStickyHidden, setHoldStickyHidden] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const stickyBarRef = useRef<HTMLDivElement>(null);
  const holdingStickyRef = useRef(false);
  const resultRef = useRef<HTMLElement>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const mobileResultHeadingRef = useRef<HTMLHeadingElement>(null);
  const undoRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  /** 결과를 보고 돌아올 때 복구할 입력 화면의 위치. */
  const inputPlaceRef = useRef<{ focus: HTMLElement | null; scrollY: number }>({
    focus: null,
    scrollY: 0,
  });

  const {
    ready,
    epoch,
    draft,
    restoreNotice,
    saveFailed,
    updateDraft,
    dismissRestoreNotice,
    resetCurrent,
  } = useInventoryDraft({
    ...props,
    onReset: () => {
      runner.cancel();
      setBrowse(INITIAL_BROWSE);
      setEnteringBoxes(false);
      setEditor(null);
      setListNotice(null);
      setReduceNotice(null);
      setView('input');
      holdingStickyRef.current = false;
      setHoldStickyHidden(false);
      inputPlaceRef.current = { focus: null, scrollY: 0 };
    },
  });

  useEffect(() => {
    if (!holdStickyHidden) return;
    let rafId: number | null = null;
    const release = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      holdingStickyRef.current = false;
      setHoldStickyHidden(false);
    };
    const releaseNextFrame = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(release);
    };
    window.addEventListener('click', release);
    window.addEventListener('mouseup', releaseNextFrame);
    window.addEventListener('pointercancel', release);
    window.addEventListener('touchcancel', release);
    window.addEventListener('scroll', release, {
      passive: true,
      capture: true,
    });
    window.addEventListener('keydown', release);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('click', release);
      window.removeEventListener('mouseup', releaseNextFrame);
      window.removeEventListener('pointercancel', release);
      window.removeEventListener('touchcancel', release);
      window.removeEventListener('scroll', release, { capture: true });
      window.removeEventListener('keydown', release);
    };
  }, [holdStickyHidden]);

  const holdStickyForTap = (eventTarget: EventTarget | null) => {
    if (holdingStickyRef.current) return;
    const active = document.activeElement;
    if (
      active instanceof HTMLInputElement &&
      rootRef.current?.contains(active) &&
      eventTarget !== active &&
      !(
        eventTarget instanceof Node &&
        stickyBarRef.current?.contains(eventTarget)
      )
    ) {
      holdingStickyRef.current = true;
      flushSync(() => setHoldStickyHidden(true));
    }
  };
  const estimate = useEstimate(draft, props);
  const { items: itemCount, boxes: boxCount } = countPieces(draft);
  const unmeasuredCount = countUnmeasured(draft);
  const issues = estimate.input.kind === 'invalid' ? estimate.input.issues : [];

  // ---- 목록 변경 ----

  /** 유효한 목록만 확정하고 저장한다. 거절하면 이유를 돌려준다. */
  const commit = (next: InventoryDraft): string | null => {
    const checked = normalizeInventory(next, data, 'original');
    // 이미 고칠 값이 있는 목록은 문제를 늘리지 않는 수정만 받는다.
    if (!checked.ok && checked.issues.length > issues.length)
      return checked.issues.some(({ reason }) => reason === 'quantity-limit')
        ? LIMIT_MESSAGE
        : '확인이 필요한 값이 있어 담지 못했어요. 입력한 값을 확인해 주세요.';
    updateDraft(next, checked.ok);
    if (restoreNotice) dismissRestoreNotice();
    return null;
  };

  const commitRows = (
    next: InventoryDraft,
    text: string | null,
    removed?: RemovedRows,
    removedUnmeasured?: RemovedUnmeasured
  ): string | null => {
    const error = commit(next);
    if (error) {
      setListNotice({ text: error, tone: 'error' });
      return error;
    }
    const changes = listExclusionChanges(draft, next);
    const changeText =
      changes.length > 0
        ? `짐 줄여 보기의 제외 수량도 맞췄어요: ${changes
            .map(({ name, from, to }) => `${name} ${from}개 → ${to}개`)
            .join(', ')}`
        : null;
    const message = [text, changeText].filter(Boolean).join(' ');
    setListNotice(
      message
        ? { text: message, tone: 'info', removed, removedUnmeasured }
        : null
    );
    setReduceNotice(changeText);
    return null;
  };

  const addVariant = (item: ItemDefinition, variant: ItemVariant) => {
    const added = addVariantRow(
      draft,
      item,
      variant,
      createRowId(draft.rows, draft.unmeasured)
    );
    commitRows(added.draft, `${withParticle(item.name, '을', '를')} 담았어요.`);
  };

  const addOwnSize = (item: ItemDefinition) =>
    openEditor({
      mode: 'add',
      row: createCustomRow(createRowId(draft.rows, draft.unmeasured), 'item', {
        itemId: item.id,
        name: item.name,
        spaceId: item.spaceId,
      }),
    });

  const addCustom = () =>
    openEditor({
      mode: 'add',
      row: createCustomRow(createRowId(draft.rows, draft.unmeasured), 'item', {
        itemId: null,
        name: '',
        spaceId: browse.spaceId,
      }),
    });

  const addFromQuery = (query: string) =>
    openEditor({
      mode: 'add',
      clearSearchOnSave: true,
      row: createCustomRow(createRowId(draft.rows, draft.unmeasured), 'item', {
        itemId: null,
        name: query,
        spaceId: browse.spaceId,
      }),
    });

  const addBox = (preset: ItemVariant | null) => {
    const id = createRowId(draft.rows, draft.unmeasured);
    const owner = {
      itemId: null,
      name: '기타 박스',
      spaceId: 'etc',
    } as const;
    openEditor({
      mode: 'add',
      row: preset
        ? createVariantRow(id, 'box', preset, owner)
        : { ...createCustomRow(id, 'box', owner), sizeBasis: 'packed' },
    });
  };

  const saveRow = (row: InventoryRow): string | null => {
    if (!editor) return null;
    const isMeasure =
      editor.mode === 'measure' && editor.unmeasuredId !== undefined;
    const adding = editor.mode === 'add';
    const nextDraft = isMeasure
      ? promoteUnmeasuredToRow(draft, editor.unmeasuredId!, row)
      : adding
        ? addRow(draft, row)
        : replaceRow(draft, row);
    const message = isMeasure
      ? `${withParticle(row.name, '을', '를')} 계산 목록에 옮겼어요.`
      : adding
        ? `${withParticle(row.name, '을', '를')} 담았어요.`
        : `${withParticle(row.name, '을', '를')} 고쳤어요.`;
    const error = commitRows(nextDraft, message);
    if (error) return error;
    const shouldClearSearch = editor.clearSearchOnSave === true;
    const focusAfterSave =
      shouldClearSearch || isMeasure ? `[data-edit-row="${row.id}"]` : null;
    if (shouldClearSearch) {
      setBrowse(current => ({ ...current, query: '', itemId: null }));
    }
    flushSync(() => setEditor(null));
    if (focusAfterSave) {
      const target =
        rootRef.current?.querySelector<HTMLElement>(focusAfterSave);
      if (target) {
        openerRef.current = target;
        target.scrollIntoView({ block: 'center' });
        target.focus({ preventScroll: true });
      }
    } else if (resultRef.current?.contains(openerRef.current)) {
      // 결과의 확인 버튼은 다시 계산하면 사라지므로 제목으로 초점을 옮긴다.
      openerRef.current = resultHeadingRef.current;
    }
    return null;
  };

  const deferRow = (item: UnmeasuredItem) => {
    if (!editor) return;
    const next = addUnmeasured(draft, item);
    const shouldClearSearch = editor.clearSearchOnSave === true;
    commitRows(
      next,
      `${withParticle(item.name, '을', '를')} 나중에 측정으로 보관했어요.`
    );
    if (shouldClearSearch) {
      setBrowse(current => ({ ...current, query: '', itemId: null }));
    }
    flushSync(() => setEditor(null));
    const target = rootRef.current?.querySelector<HTMLElement>(
      `[data-unmeasured-row="${item.id}"]`
    );
    if (target) {
      openerRef.current = target;
      target.scrollIntoView({ block: 'center' });
      target.focus({ preventScroll: true });
    }
  };

  const measureUnmeasured = (id: string) => {
    const item = draft.unmeasured.find(entry => entry.id === id);
    if (!item) return;
    openEditor({
      mode: 'measure',
      unmeasuredId: item.id,
      row: {
        ...createCustomRow(createRowId(draft.rows, draft.unmeasured), 'item', {
          itemId: item.itemId,
          name: item.name,
          spaceId: item.spaceId,
        }),
        quantity: item.quantity,
      },
    });
  };

  const removeOneUnmeasured = (id: string) => {
    const result = removeUnmeasured(draft, id);
    if (!result.removed) return;
    flushSync(() => {
      commitRows(
        result.draft,
        `${withParticle(result.removed!.item.name, '을', '를')} 미측정 목록에서 지웠어요.`,
        undefined,
        result.removed!
      );
    });
    undoRef.current?.focus();
  };

  const undoUnmeasuredRemoval = (removed: RemovedUnmeasured) => {
    flushSync(() => {
      commitRows(
        restoreUnmeasured(draft, removed),
        '지운 미측정 짐을 되돌렸어요.'
      );
    });
    rootRef.current
      ?.querySelector<HTMLElement>(`[data-unmeasured-row="${removed.item.id}"]`)
      ?.focus();
  };

  const removeRows = (
    { draft: next, removed }: ReturnType<typeof removeRow>,
    text: string
  ) => {
    flushSync(() => {
      commitRows(next, text, removed);
    });
    undoRef.current?.focus();
  };

  const removeOne = (rowId: string) => {
    const row = draft.rows.find(current => current.id === rowId);
    if (!row) return;
    if (row.kind === 'box') setEnteringBoxes(true);
    removeRows(
      removeRow(draft, rowId),
      `${withParticle(row.name, '을', '를')} 지웠어요.`
    );
  };

  const undoRemoval = (removed: RemovedRows) => {
    flushSync(() => {
      commitRows(restoreRows(draft, removed), '지운 짐을 되돌렸어요.');
    });
    rootRef.current
      ?.querySelector<HTMLElement>(
        `[data-edit-row="${removed.entries[0]?.row.id}"]`
      )
      ?.focus();
  };

  const chooseBoxes = (choice: BoxChoice) => {
    setEnteringBoxes(choice === 'entered');
    if (choice === 'entered') {
      // 박스를 담기 전까지는 ‘없음’으로 계산하지 않는다.
      if (draft.boxState === 'none')
        commitRows({ ...draft, boxState: 'unknown' }, null);
      return;
    }
    const result = chooseBoxState(draft, choice);
    if (result.removed.entries.length > 0)
      removeRows(
        result,
        `담은 박스 ${result.removed.entries.length}종을 목록에서 뺐어요.`
      );
    else commitRows(result.draft, null);
  };

  const changeExclusions = (next: InventoryDraft, notice: string | null) =>
    setReduceNotice(commit(next) ?? notice);

  // ---- 화면 전환과 초점 ----

  const openEditor = (target: RowEditorTarget) => {
    openerRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setEditor(target);
  };

  const editRow = (rowId: string) => {
    const row = draft.rows.find(current => current.id === rowId);
    if (row) openEditor({ mode: 'edit', row });
  };

  const showResult = () => {
    inputPlaceRef.current.scrollY = window.scrollY;
    flushSync(() => setView('result'));
    const heading =
      mobileResultHeadingRef.current &&
      mobileResultHeadingRef.current.offsetParent !== null
        ? mobileResultHeadingRef.current
        : resultHeadingRef.current;
    heading?.focus({ preventScroll: true });
    rootRef.current?.scrollIntoView({ block: 'start' });
  };

  const viewConditions = () => {
    const target =
      resultRef.current?.querySelector<HTMLElement>(
        '[data-testid="recommendation"]'
      ) ?? resultRef.current;
    target?.scrollIntoView({ block: 'start' });
    resultRef.current
      ?.querySelector<HTMLElement>('#moving-truck-shown, h3, button')
      ?.focus({ preventScroll: true });
  };

  const viewShownReason = () => {
    const target =
      resultRef.current?.querySelector<HTMLElement>('#moving-truck-shown') ??
      resultRef.current;
    target?.scrollIntoView({ block: 'start' });
    target?.focus({ preventScroll: true });
  };

  const showInput = () => {
    flushSync(() => setView('input'));
    const { focus, scrollY } = inputPlaceRef.current;
    if (focus?.isConnected) focus.focus({ preventScroll: true });
    window.scrollTo({ top: scrollY });
  };

  /** 결과의 안내에서 입력 화면의 특정 위치로 바로 간다. */
  const goToInput = (selector: string) => {
    flushSync(() => setView('input'));
    const target = rootRef.current?.querySelector<HTMLElement>(selector);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: 'center' });
  };

  const editorVariants = !editor
    ? []
    : editor.row.kind === 'box'
      ? data.boxPresets
      : (data.items.find(({ id }) => id === editor.row.itemId)?.variants ?? []);

  return (
    <div
      ref={rootRef}
      data-ready={ready}
      onTouchStartCapture={event => holdStickyForTap(event.target)}
      onPointerDownCapture={event => {
        if (event.pointerType === 'touch') holdStickyForTap(event.target);
      }}
      className="group/form flex min-w-0 scroll-mt-20 flex-col gap-6"
    >
      <SegmentedControl
        label="화면 전환"
        value={view}
        options={VIEW_OPTIONS}
        onChange={next => (next === 'result' ? showResult() : showInput())}
        className="lg:hidden"
      />
      {saveFailed ? (
        <p
          role="status"
          className="rounded-lg border border-hairline-strong bg-surface p-4 text-sm leading-relaxed break-keep"
        >
          이 브라우저에 입력을 저장하지 못했어요. 지금 화면에서는 계속 계산할 수
          있지만 새로고침하면 사라질 수 있어요.
        </p>
      ) : null}
      {restoreNotice ? (
        <RestoreMessage
          notice={restoreNotice}
          rows={draft.rows}
          onDismiss={dismissRestoreNotice}
        />
      ) : null}

      <div className="grid min-w-0 gap-4 lg:grid-cols-[21rem_minmax(0,1fr)] xl:h-[calc(100dvh-18rem)] xl:min-h-[36rem] xl:grid-cols-[21rem_minmax(0,1fr)_21rem] xl:grid-rows-[minmax(0,1fr)]">
        <fieldset
          aria-label="우리 집 짐"
          disabled={!ready}
          onFocus={event => {
            inputPlaceRef.current.focus = event.target;
          }}
          className={cn(
            'flex min-w-0 flex-col gap-6 lg:row-span-2 xl:row-span-1',
            PANEL_CLASS,
            view === 'result' && 'max-lg:hidden'
          )}
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">우리 집 짐</h2>
            <CalculatorResetMenu
              scopeLabel={CALCULATOR_TOOL_LABELS[TOOL_ID]}
              disabled={!ready}
              triggerClassName="min-h-11"
              onResetCurrent={resetCurrent}
            />
          </div>
          <InventoryPanel
            key={epoch}
            data={data}
            draft={draft}
            issues={issues}
            browse={browse}
            onBrowse={setBrowse}
            boxChoice={enteringBoxes ? 'entered' : draft.boxState}
            onBoxChoice={chooseBoxes}
            notice={
              listNotice && {
                ...listNotice,
                onUndo: listNotice.removed
                  ? () => undoRemoval(listNotice.removed!)
                  : listNotice.removedUnmeasured
                    ? () => undoUnmeasuredRemoval(listNotice.removedUnmeasured!)
                    : undefined,
              }
            }
            undoRef={undoRef}
            onAddVariant={addVariant}
            onAddOwnSize={addOwnSize}
            onAddCustom={addCustom}
            onAddFromQuery={addFromQuery}
            onAddBox={addBox}
            onEnterBoxes={() => {
              setEnteringBoxes(true);
              goToInput('[data-focus="boxes"]');
            }}
            onEditRow={editRow}
            onRemoveRow={removeOne}
            onQuantity={(rowId, quantity) =>
              commitRows(setQuantity(draft, rowId, quantity), null)
            }
            onMeasureUnmeasured={measureUnmeasured}
            onRemoveUnmeasured={removeOneUnmeasured}
            onUnmeasuredQuantity={(id, quantity) =>
              commitRows(setUnmeasuredQuantity(draft, id, quantity), null)
            }
          />
        </fieldset>

        <Workspace
          key={epoch}
          hidden={view === 'input'}
          sectionRef={resultRef}
          Scene={Scene}
          data={data}
          draft={draft}
          estimate={estimate}
          headingRef={resultHeadingRef}
          mobileHeadingRef={mobileResultHeadingRef}
          reduceNotice={reduceNotice}
          onPin={pinnedCombinationId =>
            commit({ ...draft, pinnedCombinationId })
          }
          onEditRow={editRow}
          onMeasureUnmeasured={measureUnmeasured}
          onViewConditions={viewConditions}
          onViewReason={viewShownReason}
          onEnterBoxes={() => {
            setEnteringBoxes(true);
            goToInput('[data-focus="boxes"]');
          }}
          onAddLiving={() => {
            setBrowse(INITIAL_BROWSE);
            goToInput('[data-space="living"]');
          }}
          onAddCustom={addCustom}
          onExclude={(rowId, quantity) =>
            changeExclusions(setExcluded(draft, rowId, quantity), null)
          }
          onRestoreExclusions={() =>
            changeExclusions(
              clearExclusions(draft),
              '원래 목록으로 돌아왔어요.'
            )
          }
          onApplyExclusions={() =>
            changeExclusions(
              applyExclusions(draft),
              '제외한 짐을 목록에서 뺐어요.'
            )
          }
        />
      </div>

      {/* 흐름 안에 두어 마지막 항목을 덮지 않고, 글자를 입력하거나 누르는 동안 숨긴다. */}
      <div
        ref={stickyBarRef}
        className={cn(
          'sticky bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-30 group-has-[input:focus]/form:pointer-coarse:hidden md:bottom-4 lg:hidden',
          holdStickyHidden && 'hidden'
        )}
      >
        <Button
          type="button"
          variant="dark"
          disabled={!ready}
          className="h-auto min-h-12 w-full px-4 py-2 whitespace-normal shadow-lg"
          onClick={view === 'input' ? showResult : showInput}
        >
          {view === 'input'
            ? `가구 ${itemCount}개 · 박스 ${boxCount}개${unmeasuredCount > 0 ? ` · 미측정 ${unmeasuredCount}개` : ''} · 결과 보기`
            : '짐 선택으로 돌아가기'}
        </Button>
      </div>

      {editor ? (
        <RowEditorDialog
          key={editor.row.id}
          target={editor}
          variants={editorVariants}
          hasEstimate={variantId =>
            data.estimates.some(
              rule => rule.variantId === variantId && rule.weight !== null
            )
          }
          onSave={saveRow}
          onDefer={deferRow}
          onClose={() => setEditor(null)}
          onRestoreFocus={() =>
            (openerRef.current?.isConnected
              ? openerRef.current
              : resultHeadingRef.current
            )?.focus()
          }
        />
      ) : null}
    </div>
  );
}

type WorkspaceProps = Omit<ComponentProps<typeof ResultPanel>, 'stage'> &
  Omit<ComponentProps<typeof StagePanel>, 'stage'> & {
    /** 휴대폰에서 짐을 고르는 동안 숨긴다. */
    hidden: boolean;
    sectionRef: RefObject<HTMLElement | null>;
    mobileHeadingRef: RefObject<HTMLHeadingElement | null>;
    onViewConditions: () => void;
  };

/** 캔버스와 결과 메뉴. 고른 짐과 보는 차량을 함께 쓴다. */
function Workspace({
  hidden,
  sectionRef,
  mobileHeadingRef,
  onViewConditions,
  ...props
}: WorkspaceProps) {
  const stage = useStage(props.estimate, props.draft);
  const { input, status } = props.estimate;
  const activePlan = stage.shown?.plan ?? null;
  const unmeasuredCount = countUnmeasured(props.draft);
  const summary =
    activePlan !== null
      ? describeMobileSummary(
          activePlan,
          props.data.combinations,
          unmeasuredCount
        )
      : null;

  return (
    <>
      <div
        data-testid="mobile-result-summary"
        className={cn(
          'flex min-w-0 flex-col gap-3 lg:hidden',
          hidden && 'max-lg:hidden'
        )}
      >
        <h2
          ref={mobileHeadingRef}
          tabIndex={-1}
          className="scroll-mt-24 text-xl font-semibold outline-none"
        >
          적재 결과
        </h2>
        <div className="flex flex-col gap-2 rounded-lg border border-beige-deep bg-cream-soft p-4">
          {summary ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusBadge tone={summary.tone}>{summary.badge}</StatusBadge>
                {stage.stale ? (
                  <span className="text-xs font-medium text-muted-foreground">
                    직전 계산 결과예요
                  </span>
                ) : null}
              </div>
              <p className="text-lg font-semibold leading-snug break-keep">
                {summary.headline}
              </p>
              {summary.conservativeLine ? (
                <p className="text-sm font-medium break-keep">
                  {summary.conservativeLine}
                </p>
              ) : null}
              {summary.unmeasuredLine ? (
                <p className="text-sm text-muted-foreground break-keep">
                  {summary.unmeasuredLine}
                </p>
              ) : null}
              <Button
                type="button"
                variant="onCream"
                className="mt-1 h-11 self-start"
                onClick={onViewConditions}
              >
                조건 보기
              </Button>
            </>
          ) : status === 'calculating' ? (
            <p className="text-sm font-medium break-keep">
              차량을 비교하고 있어요. 잠시만 기다려 주세요.
            </p>
          ) : status === 'error' ? (
            <p className="text-sm font-medium break-keep">
              계산을 마치지 못했어요. 담은 짐은 그대로 있어요.
            </p>
          ) : input.kind === 'invalid' ? (
            <p className="text-sm font-medium break-keep">
              확인이 필요한 짐이 있어요. 값을 고치면 다시 계산해요.
            </p>
          ) : unmeasuredCount > 0 ? (
            <p className="text-sm font-medium break-keep">
              미측정 {unmeasuredCount}개는 계산에서 빠졌어요. 크기를 입력하면
              차량을 비교해 드려요.
            </p>
          ) : (
            <p className="text-sm font-medium break-keep">
              가구나 박스를 추가하면 차량을 비교해 드려요.
            </p>
          )}
        </div>
      </div>
      <section
        aria-label="적재함 보기"
        data-testid="stage"
        className={cn(
          'h-[34rem] max-h-[80dvh] min-w-0 overflow-hidden rounded-xl border border-hairline bg-cream-soft lg:max-h-none xl:h-full',
          hidden && 'max-lg:hidden'
        )}
      >
        <StagePanel {...props} stage={stage} />
      </section>
      <section
        ref={sectionRef}
        aria-label="적재 결과"
        className={cn('min-w-0', PANEL_CLASS, hidden && 'max-lg:hidden')}
      >
        <ResultPanel {...props} stage={stage} />
      </section>
    </>
  );
}

function RestoreMessage({
  notice,
  rows,
  onDismiss,
}: {
  notice: RestoreNotice;
  rows: InventoryRow[];
  onDismiss: () => void;
}) {
  const names =
    notice.kind === 'data-changed'
      ? rows
          .filter(row => notice.rowIds.includes(row.id))
          .map(row => row.name)
          .join(', ')
      : '';
  const text = {
    corrupt:
      '이 탭에 저장한 짐 목록을 읽지 못해 빈 목록으로 시작했어요. 다른 계산기 입력은 그대로예요.',
    'unsupported-version':
      '저장한 짐 목록의 형식이 달라 불러오지 못했어요. 다른 계산기 입력은 그대로예요.',
    'data-changed': `예시 규격이 바뀌었어요. 저장한 크기는 그대로 두었으니 확인해 주세요: ${names}`,
  }[notice.kind];
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-hairline-strong bg-surface px-4 py-3 text-sm"
    >
      <p className="min-w-0 flex-1 basis-60 leading-relaxed break-keep">
        {text}
      </p>
      <Button
        type="button"
        variant="ghost"
        className="h-11"
        onClick={onDismiss}
      >
        확인했어요
      </Button>
    </div>
  );
}
