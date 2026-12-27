import { useCallback, useEffect, useRef, useState } from 'react';
import {
  readCalculatorSession,
  subscribeCalculatorSession,
  updateCalculatorSession,
} from '@/modules/calculator-session/client';
import type { InventoryDraft, MovingDataSet } from '../../domain/types.ts';
import type { MovingTruckFormProps } from '../contracts.ts';
import { createEmptyDraft, reconcileWithData } from './draft-editing.ts';
import {
  createDraftPersistence,
  type DraftPersistence,
} from './draft-persistence.ts';

const SAVE_DELAY_MS = 300;

export type RestoreNotice =
  | { kind: 'corrupt' | 'unsupported-version' }
  | { kind: 'data-changed'; rowIds: string[] };

interface DraftState {
  /** 저장값을 읽기 전에는 입력을 막고 아무것도 저장하지 않는다. */
  ready: boolean;
  /** 초기화할 때마다 올라간다. 이전 번호의 화면 상태와 결과를 버린다. */
  epoch: number;
  draft: InventoryDraft;
  restoreNotice: RestoreNotice | null;
}

type DraftReader = Pick<MovingTruckFormProps, 'parseDraft'>;

function readDraft(
  raw: string | null,
  data: MovingDataSet,
  parseDraft: DraftReader['parseDraft']
): Pick<DraftState, 'draft' | 'restoreNotice'> {
  const empty = createEmptyDraft(data.version);
  if (raw === null) return { draft: empty, restoreNotice: null };
  const parsed = parseDraft(raw);
  if (!parsed.ok)
    return { draft: empty, restoreNotice: { kind: parsed.reason } };
  const { draft, changedRowIds } = reconcileWithData(parsed.draft, data);
  return {
    draft,
    restoreNotice:
      changedRowIds.length > 0
        ? { kind: 'data-changed', rowIds: changedRowIds }
        : null,
  };
}

export function useInventoryDraft({
  data,
  parseDraft,
  serializeDraft,
  onReset,
}: Pick<MovingTruckFormProps, 'data' | 'parseDraft' | 'serializeDraft'> & {
  /** 초기화 직후, 화면을 다시 그리기 전에 부른다. */
  onReset: () => void;
}) {
  const [state, setState] = useState<DraftState>(() => ({
    ready: false,
    epoch: 0,
    draft: createEmptyDraft(data.version),
    restoreNotice: null,
  }));
  const [saveFailed, setSaveFailed] = useState(false);
  const persistenceRef = useRef<DraftPersistence | null>(null);
  const onResetRef = useRef(onReset);

  useEffect(() => {
    onResetRef.current = onReset;
  }, [onReset]);

  useEffect(() => {
    const persistence = createDraftPersistence({
      session: {
        read: readCalculatorSession,
        update: updateCalculatorSession,
        subscribe: subscribeCalculatorSession,
      },
      delayMs: SAVE_DELAY_MS,
      onSaved: persisted => setSaveFailed(!persisted),
      onReset: () => {
        onResetRef.current();
        setSaveFailed(false);
        setState(current => ({
          ready: true,
          epoch: current.epoch + 1,
          draft: createEmptyDraft(data.version),
          restoreNotice: null,
        }));
      },
    });
    persistenceRef.current = persistence;

    const load = () => {
      const saved = readDraft(persistence.load(), data, parseDraft);
      setState(current => ({
        ...saved,
        ready: true,
        epoch: current.epoch + 1,
      }));
    };
    const reloadIfStale = (event: PageTransitionEvent) => {
      if (event.persisted && persistence.isStale()) load();
    };

    const frame = requestAnimationFrame(load);
    window.addEventListener('pageshow', reloadIfStale);
    window.addEventListener('pagehide', persistence.flush);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pageshow', reloadIfStale);
      window.removeEventListener('pagehide', persistence.flush);
      persistence.dispose();
      persistenceRef.current = null;
    };
  }, [data, parseDraft]);

  const updateDraft = useCallback(
    (draft: InventoryDraft, shouldSave: boolean) => {
      setState(current => ({ ...current, draft }));
      if (shouldSave) persistenceRef.current?.schedule(serializeDraft(draft));
    },
    [serializeDraft]
  );

  const dismissRestoreNotice = useCallback(
    () => setState(current => ({ ...current, restoreNotice: null })),
    []
  );

  const resetCurrent = useCallback(
    () => persistenceRef.current?.resetCurrent(),
    []
  );

  return {
    ...state,
    saveFailed,
    updateDraft,
    dismissRestoreNotice,
    resetCurrent,
  };
}
