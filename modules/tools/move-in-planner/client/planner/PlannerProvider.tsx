'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { consumeHandoff } from '@/shared/client/session-handoff';
import {
  applyPlannerHandoff,
  createEmptyPlannerState,
  hasLegacyQuery,
  isPlannerStateEmpty,
  LEGACY_QUERY_KEYS,
  migrateLegacyBudgetState,
  parsePlannerState,
  PLANNER_STORAGE_KEY,
  readLegacyQuery,
  toDateKey,
  type LegacyQuery,
  type PlannerState,
} from '../../public';
import { createItemId } from './ids';

export type PlannerStatus = 'loading' | 'ready';

export interface PlannerNotice {
  tone: 'ok' | 'warning';
  message: string;
}

interface PlannerContextValue {
  status: PlannerStatus;
  state: PlannerState;
  /** 마운트 후 정해지는 오늘 날짜 (`yyyy-MM-dd`) */
  today: string;
  notice: PlannerNotice | null;
  setNotice: (notice: PlannerNotice | null) => void;
  update: (updater: (current: PlannerState) => PlannerState) => void;
  replace: (next: PlannerState) => void;
  /** 이 기기에 마지막으로 저장한 시각 (`HH:mm`). 저장 전이면 빈 문자열 */
  lastSavedAt: string;
  /** 자동 저장을 기다리지 않고 지금 저장하고 결과를 알린다. */
  saveNow: () => void;
}

const PlannerContext = createContext<PlannerContextValue | null>(null);

function readStoredState(): PlannerState | null {
  try {
    const raw = window.localStorage.getItem(PLANNER_STORAGE_KEY);

    if (!raw) {
      return null;
    }

    const result = parsePlannerState(JSON.parse(raw));
    return result.ok ? result.state : null;
  } catch {
    return null;
  }
}

function writeStoredState(state: PlannerState): boolean {
  try {
    window.localStorage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

const STORAGE_FAILED_MESSAGE =
  '이 브라우저에 저장할 수 없어요. 사생활 보호 모드인지 확인하고, 백업 파일로 내보내 두세요.';

function currentTime(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

/** 기존 /tools/home-check 주소의 파라미터를 읽고 주소창에서 지운다 (금액이 주소에 남지 않게). */
function takeLegacyQuery(): LegacyQuery | null {
  const url = new URL(window.location.href);
  const query: LegacyQuery = Object.fromEntries(
    LEGACY_QUERY_KEYS.map(key => [key, url.searchParams.get(key)])
  );

  if (!hasLegacyQuery(query)) {
    return null;
  }

  for (const key of LEGACY_QUERY_KEYS) {
    url.searchParams.delete(key);
  }

  window.history.replaceState(window.history.state, '', url.toString());
  return query;
}

export function PlannerProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<PlannerStatus>('loading');
  const [state, setState] = useState<PlannerState>(createEmptyPlannerState);
  const [today, setToday] = useState('');
  const [notice, setNotice] = useState<PlannerNotice | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState('');
  const storageFailedRef = useRef(false);
  const handoffNoticeRef = useRef<PlannerNotice | null>(null);

  // 저장값은 마운트 후에만 읽어 서버 렌더링 결과와 어긋나지 않게 한다.
  useEffect(() => {
    let initial = readStoredState() ?? createEmptyPlannerState();
    let initialNotice: PlannerNotice | null = null;
    const legacyQuery = takeLegacyQuery();

    if (legacyQuery) {
      if (isPlannerStateEmpty(initial) && !initial.meta.legacyImportedAt) {
        initial = migrateLegacyBudgetState(
          readLegacyQuery(legacyQuery),
          initial,
          new Date().toISOString()
        );
        writeStoredState(initial);
        initialNotice = {
          tone: 'ok',
          message:
            '기존 이사 예산 체크리스트의 금액을 잔금·부대비용으로 옮겼어요. 내용을 확인해 주세요.',
        };
      } else {
        initialNotice = {
          tone: 'warning',
          message:
            '이 기기에 저장된 플래너가 있어 기존 체크리스트 주소의 값은 가져오지 않았어요.',
        };
      }
    }

    const plannerHandoff = consumeHandoff('zento:planner-handoff:v1');
    if (plannerHandoff) {
      const applied = applyPlannerHandoff(
        initial,
        plannerHandoff,
        createItemId
      );
      initial = applied.state;
      // StrictMode 재실행 시에도 일회성 handoff 결과가 유실되지 않도록 즉시 저장한다.
      writeStoredState(initial);

      const importedCosts = applied.addedCostCount + applied.updatedCostCount;
      const handoffMessage = plannerHandoff.schedule
        ? applied.addedSchedule
          ? '계산기에서 신청 기한 일정을 가져왔어요.'
          : '이미 같은 일정이 반영되어 있어요.'
        : applied.addedSchedule && importedCosts > 0
          ? '주택 구입 비용 계산기에서 취득세 기한 일정과 부대비용을 가져왔어요.'
          : applied.addedSchedule
            ? '주택 구입 비용 계산기에서 취득세 신고·납부 기한 일정을 가져왔어요.'
            : importedCosts > 0
              ? '주택 구입 비용 계산기에서 부대비용을 가져왔어요.'
              : '이미 같은 취득세 일정과 부대비용이 반영되어 있어요.';

      handoffNoticeRef.current = {
        tone: 'ok',
        message: handoffMessage,
      };
      initialNotice = handoffNoticeRef.current;
    } else if (!initialNotice && handoffNoticeRef.current) {
      initialNotice = handoffNoticeRef.current;
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 저장소는 마운트 후에만 읽는다
    setState(initial);
    setToday(toDateKey(new Date()));
    setNotice(initialNotice);
    setStatus('ready');
  }, []);

  useEffect(() => {
    if (status !== 'ready') {
      return;
    }

    if (writeStoredState(state)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- 저장에 성공한 시각을 화면에 알린다
      setLastSavedAt(currentTime());
    } else if (!storageFailedRef.current) {
      storageFailedRef.current = true;
      setNotice({ tone: 'warning', message: STORAGE_FAILED_MESSAGE });
    }
  }, [state, status]);

  const update = useCallback(
    (updater: (current: PlannerState) => PlannerState) => {
      setState(current => updater(current));
    },
    []
  );

  const replace = useCallback((next: PlannerState) => {
    setState(next);
  }, []);

  const saveNow = useCallback(() => {
    if (!writeStoredState(state)) {
      setNotice({ tone: 'warning', message: STORAGE_FAILED_MESSAGE });
      return;
    }

    const savedAt = currentTime();
    setLastSavedAt(savedAt);
    setNotice({ tone: 'ok', message: `저장됨 · ${savedAt}` });
  }, [state]);

  const value = useMemo<PlannerContextValue>(
    () => ({
      status,
      state,
      today,
      notice,
      setNotice,
      update,
      replace,
      lastSavedAt,
      saveNow,
    }),
    [status, state, today, notice, update, replace, lastSavedAt, saveNow]
  );

  return (
    <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>
  );
}

export function usePlanner(): PlannerContextValue {
  const context = useContext(PlannerContext);

  if (!context) {
    throw new Error('usePlanner는 PlannerProvider 안에서만 쓸 수 있습니다.');
  }

  return context;
}
