'use client';

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ComponentProps,
  type RefObject,
} from 'react';
import { flushSync } from 'react-dom';
import { CalculatorResetMenu } from '@/modules/calculator-session/client';
import { CALCULATOR_TOOL_LABELS } from '@/modules/calculator-session/public';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';
import { getSizePresets } from '../domain/size-presets.ts';
import type {
  InventoryDraft,
  InventoryRow,
  SpaceId,
  UnmeasuredItem,
} from '../domain/types.ts';
import { withParticle } from '../ui/calculator/format.ts';
import {
  collectPlanCombinations,
  describeMobileSummary,
  describeSelectedUnit,
} from '../ui/calculator/result-view.ts';
import {
  FIRST_ASSET,
  selectAsset,
  selectEditRow,
  selectFocusTarget,
  selectUnmeasuredRow,
} from '../ui/calculator/screen-targets.ts';
import type { MovingTruckFormProps } from './contracts.ts';
import {
  addOrMergeRow,
  addRow,
  addUnmeasured,
  applyExclusions,
  chooseBoxState,
  clearExclusions,
  countUnmeasured,
  createBoxRow,
  createCustomRow,
  createRowId,
  excludeDisposalPlanned,
  excludeRows,
  promoteUnmeasuredToRow,
  removeRow,
  removeUnmeasured,
  replaceRow,
  restoreRows,
  restoreUnmeasured,
  setDisposalPlanned,
  setExcluded,
  setQuantity,
  setSeparateTransport,
  setUnmeasuredQuantity,
  type RemovedRows,
  type RemovedUnmeasured,
} from './form/draft-editing.ts';
import { TOOL_ID } from './form/draft-persistence.ts';
import {
  describeExclusionChanges,
  findCommitError,
} from './form/draft-commit.ts';
import { INITIAL_FILTER, type Asset } from './form/asset-catalog.ts';
import type { AssetPickerHandle } from './form/AssetPicker.tsx';
import { GettingStarted } from './form/GettingStarted.tsx';
import { InventoryActions } from './form/InventoryActions.tsx';
import {
  InventoryPanel,
  type BoxChoice,
  type ListNotice,
} from './form/InventoryPanel.tsx';
import type { OpenSpaces } from './form/inventory-groups.ts';
import { MobileResultSummary } from './form/MobileResultSummary.tsx';
import { RestoreMessage } from './form/RestoreMessage.tsx';
import { ResultPanel } from './form/ResultPanel.tsx';
import {
  RowEditorDialog,
  type RowEditorTarget,
} from './form/RowEditorDialog.tsx';
import { preloadScene } from './form/SceneHost.tsx';
import { StagePanel } from './form/StagePanel.tsx';
import { useEstimate } from './form/use-estimate.ts';
import { useFormNavigation } from './form/use-form-navigation.ts';
import { useInventoryDraft } from './form/use-inventory-draft.ts';
import { useStage } from './form/use-stage.ts';
import { useRevealAboveBar, useStickyBarHold } from './form/use-sticky-bar.ts';
import { useTruckAnalytics } from './form/use-truck-analytics.ts';
import { useIsXl, useWorkspaceHeight } from './form/use-workspace-height.ts';

/** PC에서는 캔버스를 그대로 둔 채 좌우 메뉴만 스크롤한다. */
const PANEL_CLASS =
  'panel-scrollbar lg:rounded-xl lg:border lg:border-hairline lg:bg-card lg:p-4 xl:h-0 xl:min-h-full xl:overflow-y-auto xl:overscroll-contain';

export function MovingTruckForm(props: MovingTruckFormProps) {
  const { data, normalizeInventory, runner, expanded } = props;
  const inventoryPanelId = useId();
  /** 카드 대신 크기와 수량을 정하고 있는 짐. */
  const [picked, setPicked] = useState<Asset | null>(null);
  const [openSpaces, setOpenSpaces] = useState<OpenSpaces>({});
  const [editor, setEditor] = useState<RowEditorTarget | null>(null);
  const [listNotice, setListNotice] = useState<
    | (Omit<ListNotice, 'onUndo'> & {
        removed?: RemovedRows;
        removedUnmeasured?: RemovedUnmeasured;
      })
    | null
  >(null);
  const [reduceNotice, setReduceNotice] = useState<string | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const workspaceGridRef = useRef<HTMLDivElement>(null);
  const inventoryRef = useRef<HTMLFieldSetElement>(null);
  const stickyBarRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLElement>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const mobileResultHeadingRef = useRef<HTMLHeadingElement>(null);
  const pickerRef = useRef<AssetPickerHandle>(null);
  const undoRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const stickyHold = useStickyBarHold(rootRef, stickyBarRef);
  const navigation = useFormNavigation({
    rootRef,
    inventoryRef,
    resultRef,
    headingRef: resultHeadingRef,
    mobileHeadingRef: mobileResultHeadingRef,
  });
  const { goToInput, getVisibleResultHeading } = navigation;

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
      setPicked(null);
      setOpenSpaces({});
      setEditor(null);
      setListNotice(null);
      setReduceNotice(null);
      navigation.reset();
      stickyHold.release();
    },
  });

  const estimate = useEstimate(draft, props);
  const { trackEdit, trackReduce } = useTruckAnalytics({
    rootRef,
    estimate,
    covered: editor !== null,
  });
  const issues = estimate.input.kind === 'invalid' ? estimate.input.issues : [];
  const hasEntries = draft.rows.length > 0 || draft.unmeasured.length > 0;
  const canEstimate = estimate.input.kind === 'ready';
  const inventoryCollapsed = canEstimate && navigation.collapsed;
  const view = canEstimate ? navigation.requestedView : 'input';
  // 크기를 정하는 동안에는 같은 자리에 담기 버튼이 있다.
  const showBar =
    hasEntries && view === 'input' && !stickyHold.held && picked === null;
  const workspaceHeight = useWorkspaceHeight(
    workspaceGridRef,
    [saveFailed, Boolean(restoreNotice), expanded].join()
  );
  useRevealAboveBar(stickyBarRef, inventoryRef, showBar);

  // 짐을 담으면 곧 적재함을 보므로, 휴대폰에서 결과를 열기 전에 3D 코드를 받아 둔다.
  useEffect(() => {
    if (canEstimate) preloadScene();
  }, [canEstimate]);

  // ---- 목록 변경 ----

  /** 유효한 목록만 확정하고 저장한다. 거절하면 이유를 돌려준다. */
  const commit = (next: InventoryDraft): string | null => {
    const checked = normalizeInventory(next, data, 'original');
    const error = findCommitError(checked, issues.length);
    if (error) return error;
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
    if (next.rows !== draft.rows || next.boxState !== draft.boxState)
      trackEdit();
    const changeText = describeExclusionChanges(draft, next);
    const message = [text, changeText].filter(Boolean).join(' ');
    setListNotice(
      message
        ? { text: message, tone: 'info', removed, removedUnmeasured }
        : null
    );
    setReduceNotice(changeText);
    return null;
  };

  /** 접어 둔 공간에 새로 담으면 다시 자동으로 펼친다. */
  const releaseSpace = (spaceId: SpaceId) =>
    setOpenSpaces(current => ({ ...current, [spaceId]: undefined }));

  /** 수량과 조건이 같은 짐은 한 행에 더한다. */
  const addAsset = (row: InventoryRow): string | null => {
    if (row.kind === 'item') releaseSpace(row.spaceId);
    return commitRows(
      addOrMergeRow(draft, {
        ...row,
        id: createRowId(draft.rows, draft.unmeasured),
      }).draft,
      `${row.name} ${row.quantity}개를 담았어요.`
    );
  };

  const addCustom = (name = '') =>
    openEditor({
      mode: 'add',
      clearSearchOnSave: name !== '',
      row: createCustomRow(createRowId(draft.rows, draft.unmeasured), 'item', {
        itemId: null,
        name,
        spaceId: 'living',
      }),
    });

  const addOwnBox = () =>
    openEditor({
      mode: 'add',
      row: createBoxRow(createRowId(draft.rows, draft.unmeasured), null),
    });

  /** 창에서 저장하면 검색어나 크기 화면을 닫고 카드로 돌아간다. */
  const closePicked = (clearSearch: boolean) => {
    setPicked(null);
    if (clearSearch) pickerRef.current?.setFilter(INITIAL_FILTER);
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
    if (editor.mode !== 'edit') releaseSpace(row.spaceId);
    const shouldClearSearch = editor.clearSearchOnSave === true;
    const focusAfterSave =
      shouldClearSearch || isMeasure
        ? selectEditRow(row.id)
        : adding && picked
          ? selectAsset(picked.key)
          : null;
    if (adding) closePicked(shouldClearSearch);
    flushSync(() => setEditor(null));
    if (focusAfterSave) {
      const target =
        rootRef.current?.querySelector<HTMLElement>(focusAfterSave);
      if (target) {
        openerRef.current = target;
        target.scrollIntoView({ block: 'center' });
        target.focus({ preventScroll: true });
      }
    } else if (
      openerRef.current?.dataset.selectionEdit !== 'true' &&
      resultRef.current?.contains(openerRef.current)
    ) {
      // 결과의 확인 버튼은 다시 계산하면 사라지므로 제목으로 초점을 옮긴다.
      openerRef.current = getVisibleResultHeading();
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
    if (editor.mode === 'add') closePicked(shouldClearSearch);
    flushSync(() => setEditor(null));
    const target = rootRef.current?.querySelector<HTMLElement>(
      selectUnmeasuredRow(item.id)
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
      ?.querySelector<HTMLElement>(selectUnmeasuredRow(removed.item.id))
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
    removeRows(
      removeRow(draft, rowId),
      `${withParticle(row.name, '을', '를')} 지웠어요.`
    );
  };

  const undoRemoval = (removed: RemovedRows) => {
    flushSync(() => {
      commitRows(restoreRows(draft, removed), '지운 짐을 되돌렸어요.');
      const restored = removed.entries[0]?.row;
      if (restored)
        setOpenSpaces(current => ({ ...current, [restored.spaceId]: true }));
    });
    const [restored] = removed.entries;
    if (restored)
      rootRef.current
        ?.querySelector<HTMLElement>(selectEditRow(restored.row.id))
        ?.focus();
  };

  const chooseBoxes = (choice: BoxChoice) =>
    commitRows(chooseBoxState(draft, choice).draft, null);

  const changeExclusions = (next: InventoryDraft, notice: string | null) => {
    const error = commit(next);
    if (!error) trackReduce();
    setReduceNotice(error ?? notice);
  };

  const toggleDisposal = (rowId: string) => {
    const row = draft.rows.find(current => current.id === rowId);
    if (!row) return;
    const nextValue = !row.disposalPlanned;
    commitRows(
      setDisposalPlanned(draft, rowId, nextValue),
      nextValue
        ? `${withParticle(row.name, '을', '를')} 폐기 예정으로 표시했어요.`
        : `${row.name}의 폐기 예정 표시를 껐어요.`
    );
  };

  const toggleSeparate = (rowId: string) => {
    const row = draft.rows.find(current => current.id === rowId);
    if (!row) return;
    if (row.separateTransport && row.size.widthMm <= 0 && !row.parts) {
      openEditor({ mode: 'edit', row: { ...row, separateTransport: false } });
      return;
    }
    const nextValue = !row.separateTransport;
    commitRows(
      setSeparateTransport(draft, rowId, nextValue),
      nextValue
        ? `${withParticle(row.name, '을', '를')} 별도 운송으로 뺐어요.`
        : `${withParticle(row.name, '을', '를')} 트럭 계산에 다시 넣었어요.`
    );
  };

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

  const enterBoxes = () => {
    flushSync(() => {
      setPicked(null);
      pickerRef.current?.setFilter({ query: '', kind: 'box' });
    });
    goToInput(selectFocusTarget('box-picker'));
  };
  const goToSearch = () => {
    flushSync(() => closePicked(false));
    goToInput(selectFocusTarget('search'));
  };
  const goToAssets = () => {
    flushSync(() => closePicked(true));
    goToInput(FIRST_ASSET);
  };
  const applyReduced = () => {
    const next = applyExclusions(draft);
    changeExclusions(next, '제외한 짐을 목록에서 뺐어요.');
    if (!next.rows.some(row => !row.separateTransport)) {
      goToSearch();
    }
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
      onTouchStartCapture={event => stickyHold.holdForTap(event.target)}
      onPointerDownCapture={event => {
        if (event.pointerType === 'touch') stickyHold.holdForTap(event.target);
      }}
      className={cn(
        'group/form flex min-w-0 flex-col gap-6',
        expanded && 'scroll-mt-14 md:scroll-mt-0'
      )}
    >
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

      <div
        ref={workspaceGridRef}
        style={
          workspaceHeight !== null
            ? ({
                '--workspace-height': `${workspaceHeight}px`,
              } as CSSProperties)
            : undefined
        }
        className={cn(
          'grid min-w-0 gap-4 xl:grid-rows-[minmax(var(--workspace-height,calc(100dvh-15.5rem)),auto)]',
          inventoryCollapsed
            ? 'lg:grid-cols-1'
            : 'lg:grid-cols-[21rem_minmax(0,1fr)]',
          'xl:grid-cols-[minmax(21rem,1fr)_minmax(0,53rem)_minmax(21rem,1fr)] min-[120rem]:grid-cols-[31rem_minmax(0,1fr)_31rem]'
        )}
      >
        <fieldset
          ref={inventoryRef}
          id={inventoryPanelId}
          aria-label="우리 집 짐"
          disabled={!ready}
          onFocus={event => {
            navigation.rememberInputFocus(event.target);
          }}
          className={cn(
            'flex min-w-0 flex-col gap-4 lg:row-span-3 xl:row-span-1',
            PANEL_CLASS,
            view === 'result' && 'max-lg:hidden',
            inventoryCollapsed && 'lg:hidden'
          )}
        >
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="me-auto text-heading-5 font-semibold">우리 집 짐</h2>
            <CalculatorResetMenu
              scopeLabel={CALCULATOR_TOOL_LABELS[TOOL_ID]}
              disabled={!ready}
              triggerClassName="min-h-11 px-2"
              onResetCurrent={resetCurrent}
            />
          </div>
          <InventoryPanel
            key={epoch}
            data={data}
            draft={draft}
            issues={issues}
            pickerRef={pickerRef}
            picked={picked}
            onPick={setPicked}
            onBoxChoice={chooseBoxes}
            openSpaces={openSpaces}
            onOpenSpaces={setOpenSpaces}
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
            onAdd={addAsset}
            onEditDetails={row =>
              openEditor({
                mode: 'add',
                row: { ...row, id: createRowId(draft.rows, draft.unmeasured) },
              })
            }
            onAddCustom={() => addCustom()}
            onAddFromQuery={addCustom}
            onAddOwnBox={addOwnBox}
            onSearch={goToSearch}
            onEnterBoxes={enterBoxes}
            onViewItems={() => navigation.viewItems(draft)}
            onEditRow={editRow}
            onRemoveRow={removeOne}
            onQuantity={(rowId, quantity) =>
              commitRows(setQuantity(draft, rowId, quantity), null)
            }
            onToggleDisposal={toggleDisposal}
            onToggleSeparate={toggleSeparate}
            onMeasureUnmeasured={measureUnmeasured}
            onRemoveUnmeasured={removeOneUnmeasured}
            onUnmeasuredQuantity={(id, quantity) =>
              commitRows(setUnmeasuredQuantity(draft, id, quantity), null)
            }
          />
        </fieldset>

        {!hasEntries ? (
          ready ? (
            <GettingStarted onSearch={goToSearch} onBrowseAssets={goToAssets} />
          ) : null
        ) : (
          <Workspace
            key={epoch}
            hidden={view === 'input'}
            inventoryCollapsed={inventoryCollapsed}
            inventoryPanelId={inventoryPanelId}
            targetStageHeight={workspaceHeight}
            onToggleInventory={
              inventoryCollapsed
                ? navigation.expandInventory
                : navigation.collapseInventory
            }
            onShowInput={navigation.showInput}
            sectionRef={resultRef}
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
            onViewConditions={navigation.viewRecommendation}
            onViewReason={navigation.viewShownReason}
            onEnterBoxes={enterBoxes}
            onExclude={(rowId, quantity) =>
              changeExclusions(setExcluded(draft, rowId, quantity), null)
            }
            onExcludeRows={rowIds =>
              changeExclusions(excludeRows(draft, rowIds), null)
            }
            onExcludeDisposal={() =>
              changeExclusions(
                excludeDisposalPlanned(draft),
                '폐기 예정 짐을 줄인 목록에서 모두 뺐어요.'
              )
            }
            onIncludeSeparate={toggleSeparate}
            onRestoreExclusions={() =>
              changeExclusions(
                clearExclusions(draft),
                '원래 목록으로 돌아왔어요.'
              )
            }
            onApplyExclusions={applyReduced}
          />
        )}
      </div>

      {showBar ? (
        <div
          ref={stickyBarRef}
          className={cn(
            'sticky z-30 flex flex-wrap items-stretch gap-2 rounded-xl border border-hairline bg-canvas p-1.5 shadow-lg group-has-[input:focus]/form:pointer-coarse:hidden md:bottom-4 lg:hidden',
            expanded
              ? 'bottom-[calc(1rem+env(safe-area-inset-bottom))]'
              : 'bottom-[calc(5.5rem+env(safe-area-inset-bottom))]'
          )}
        >
          <InventoryActions
            draft={draft}
            input={estimate.input}
            onViewItems={() => navigation.viewItems(draft)}
            onViewUnmeasured={() => goToInput(selectFocusTarget('unmeasured'))}
            onViewIssue={rowId => goToInput(selectEditRow(rowId))}
            onShowResult={navigation.showResult}
          />
        </div>
      ) : null}

      {editor ? (
        <RowEditorDialog
          key={editor.row.id}
          target={editor}
          variants={editorVariants}
          sizePresets={
            editor.row.kind === 'item' ? getSizePresets(editor.row.itemId) : []
          }
          hasEstimate={variantId =>
            data.estimates.some(
              rule => rule.variantId === variantId && rule.weight !== null
            )
          }
          onSave={saveRow}
          onDefer={deferRow}
          onClose={() => setEditor(null)}
          onRestoreFocus={() =>
            (openerRef.current?.isConnected &&
            openerRef.current.offsetParent !== null
              ? openerRef.current
              : getVisibleResultHeading()
            )?.focus()
          }
        />
      ) : null}
    </div>
  );
}

type WorkspaceProps = Omit<
  ComponentProps<typeof ResultPanel>,
  'stage' | 'selection' | 'scrollContainerRef' | 'compact'
> &
  Omit<ComponentProps<typeof StagePanel>, 'stage' | 'selection'> & {
    /** 휴대폰에서 짐을 고르는 동안 숨긴다. */
    hidden: boolean;
    sectionRef: RefObject<HTMLElement | null>;
    mobileHeadingRef: RefObject<HTMLHeadingElement | null>;
    onViewConditions: () => void;
    onShowInput: () => void;
  };

/** 캔버스와 결과 메뉴. 고른 짐과 보는 차량을 함께 쓴다. */
function Workspace({
  hidden,
  sectionRef,
  mobileHeadingRef,
  targetStageHeight,
  onViewConditions,
  onShowInput,
  inventoryCollapsed,
  inventoryPanelId,
  onToggleInventory,
  ...props
}: WorkspaceProps) {
  const isXl = useIsXl();
  const effectiveData = useMemo(() => {
    const merged = collectPlanCombinations(
      props.data.combinations,
      ...(props.estimate.result?.plans ?? [])
    );
    return merged.length === props.data.combinations.length
      ? props.data
      : { ...props.data, combinations: merged };
  }, [props.data, props.estimate.result]);
  const stage = useStage(props.estimate, props.draft);
  const { input, status } = props.estimate;
  const activePlan =
    props.estimate.result?.plans.find(plan => plan.id === stage.planId) ??
    stage.shown?.plan;
  const unmeasuredCount = countUnmeasured(props.draft);
  const summary =
    activePlan !== undefined
      ? describeMobileSummary(
          activePlan,
          effectiveData.combinations,
          unmeasuredCount
        )
      : null;
  const showStage = input.kind === 'ready';
  const selectedUnit = stage.selectedUnitId
    ? (stage.units.find(unit => unit.id === stage.selectedUnitId) ?? null)
    : null;
  const selectedUnitView = selectedUnit
    ? describeSelectedUnit(
        selectedUnit,
        stage.shown?.plan ?? null,
        stage.shown?.combinationId ?? null,
        stage.hasLoads ? stage.activeSlot : null
      )
    : null;

  return (
    <>
      {showStage ? (
        <>
          <MobileResultSummary
            hidden={hidden}
            headingRef={mobileHeadingRef}
            summary={summary}
            stale={stage.stale}
            status={status}
            onShowInput={onShowInput}
            onEnterBoxes={props.onEnterBoxes}
            onViewConditions={onViewConditions}
            onRetry={props.estimate.retry}
          />
          <section
            aria-label="적재함 보기"
            data-testid="stage"
            className={cn(
              'min-w-0 rounded-xl border border-hairline bg-cream-soft xl:flex xl:flex-col',
              inventoryCollapsed && 'xl:col-span-2',
              hidden && 'max-lg:hidden'
            )}
          >
            <StagePanel
              {...props}
              data={effectiveData}
              stage={stage}
              inventoryCollapsed={inventoryCollapsed}
              inventoryPanelId={inventoryPanelId}
              targetStageHeight={targetStageHeight}
              onToggleInventory={onToggleInventory}
              selection={isXl ? null : selectedUnitView}
            />
          </section>
        </>
      ) : null}
      <section
        ref={sectionRef}
        aria-label="적재 결과"
        className={cn(
          'min-w-0 xl:[scrollbar-gutter:stable]',
          !showStage && 'xl:col-span-2',
          PANEL_CLASS,
          hidden && 'max-lg:hidden'
        )}
      >
        <ResultPanel
          {...props}
          data={effectiveData}
          stage={stage}
          selection={isXl ? selectedUnitView : null}
          scrollContainerRef={sectionRef}
          compact={!isXl}
        />
        <div className="mt-5 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-4 lg:hidden">
          <Button
            type="button"
            variant="dark"
            className="h-auto min-h-12 w-full px-4 py-2 whitespace-normal"
            onClick={onShowInput}
          >
            짐 선택으로 돌아가기
          </Button>
        </div>
      </section>
    </>
  );
}
