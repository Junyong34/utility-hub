'use client';

import { ChevronLeft } from 'lucide-react';
import Image from 'next/image';
import {
  Component,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';

import {
  STARTING_COINS,
  refillForTrial,
  refundOnLeave,
  spendCoin,
} from '../domain/coins.ts';
import { copyTextToClipboard } from '@/shared/client/clipboard';
import {
  listenForPopupBack,
  registerPopup,
} from '@/shared/client/popup-history';
import {
  DismissOnBackContext,
  useDismissOnBack,
} from '@/shared/ui/use-dismiss-on-back';

import { DIFFICULTIES } from '../domain/difficulty.ts';
import { DOLLS, type DollId } from '../domain/dolls.ts';
import { AIM_SECONDS } from '../domain/machines.ts';
import {
  countCaughtPlays,
  formatPlayLog,
  type PlayRecord,
} from '../domain/play-log.ts';
import {
  DEFAULT_SETTINGS,
  type PlaySettings,
} from '../domain/play-settings.ts';
import { canAim, type PlayPhase } from '../domain/play-state.ts';
import {
  AimCountdown,
  CoinDeck,
  ControlDeck,
  DollBasket,
  ResultNotice,
  SettingsDialog,
  StartBanner,
  type PlayResult,
} from '../ui.ts';
import { ClawSession, type PlayUpdate } from './game/claw-session.ts';
import { Joystick } from './game/Joystick.tsx';
import { PerformanceReadout } from './game/PerformanceReadout.tsx';
import { useKeyboardControls } from './game/use-keyboard-controls.ts';
import type { ViewName } from './game/view.ts';
import type { ClawSceneProps } from './scene/ClawScene.tsx';
import type { DollModels } from './scene/doll-models.ts';
import { loadRapier } from './simulation/load-rapier.ts';

const NEXT_PLAY_DELAY_MS = 1200;
const NOTICE_MS = 4500;
const VIEW_BUTTONS: readonly { name: ViewName; label: string }[] = [
  { name: 'front', label: '앞' },
  { name: 'left', label: '왼쪽' },
  { name: 'right', label: '오른쪽' },
  { name: 'top', label: '위' },
];

interface LoadedGame {
  session: ClawSession;
  models: DollModels;
  Scene: ComponentType<ClawSceneProps>;
  showsPerformance: boolean;
}

class SceneErrorBoundary extends Component<
  { onError: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function StartScreen({
  status,
  onStart,
}: {
  status: 'idle' | 'loading' | 'failed';
  onStart: () => void;
}) {
  return (
    <div className="mt-8">
      <Image
        src={`/images/claw-machine-game/coin-tray-${STARTING_COINS}.webp`}
        alt={`동전 ${STARTING_COINS}개가 쌓인 접시`}
        width={460}
        height={300}
        unoptimized
        priority
        className="mx-auto h-auto w-64"
      />
      {status === 'failed' ? (
        <p role="alert" className="mt-4 font-bold">
          3D 화면을 열지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요. 계속
          안 되면 다른 브라우저에서 열어 보세요.
        </p>
      ) : null}
      <button
        type="button"
        disabled={status === 'loading'}
        onClick={onStart}
        className="mt-6 h-14 w-full rounded-2xl bg-[#211712] text-lg font-bold text-[#fffaf0] disabled:opacity-70"
      >
        {status === 'loading'
          ? '기계를 준비하고 있어요'
          : status === 'failed'
            ? '다시 시도'
            : '시작'}
      </button>
    </div>
  );
}

/** 사람 시험에서 판마다의 결과를 보내 줄 수 있게 복사한다. */
function CopyLogButton({ records }: { records: readonly PlayRecord[] }) {
  const [copiedCount, setCopiedCount] = useState(0);
  const copy = async () => {
    const isCopied = await copyTextToClipboard(formatPlayLog(records));
    if (isCopied) setCopiedCount(records.length);
  };

  return (
    <button
      type="button"
      onClick={copy}
      className="h-11 text-sm font-bold underline underline-offset-4"
    >
      {copiedCount === records.length
        ? '기록을 복사했어요'
        : `${records.length}판 중 ${countCaughtPlays(records)}판 성공, 기록 복사`}
    </button>
  );
}

function GameScreen({
  game: { session, models, Scene, showsPerformance },
  phase,
  secondsLeft,
  coins,
  isInserting,
  result,
  settings,
  basket,
  records,
  layoutVersion,
  onSettings,
  onInsert,
  onUnavailable,
  onExit,
}: {
  game: LoadedGame;
  phase: PlayPhase;
  secondsLeft: number | null;
  coins: number;
  isInserting: boolean;
  result: PlayResult | null;
  settings: PlaySettings;
  basket: readonly DollId[];
  records: readonly PlayRecord[];
  layoutVersion: number;
  onSettings: (settings: PlaySettings) => void;
  onInsert: () => void;
  onUnavailable: () => void;
  onExit: () => void;
}) {
  useKeyboardControls(session, onInsert);
  // 휴대폰의 뒤로 가기를 눌러도 페이지를 떠나지 않아 바구니가 남는다.
  useDismissOnBack(true, onExit);
  const showView = (name: ViewName) =>
    session.showView(name, prefersReducedMotion());

  return (
    <div
      data-phase={phase}
      data-testid="claw-game"
      className={`fixed inset-0 flex h-dvh select-none flex-col overscroll-none motion-safe:transition-colors motion-safe:duration-500 ${phase === 'READY' ? 'bg-[#3a2820] text-[#fffaf0]' : 'bg-[#ffc95f] text-[#211712]'}`}
    >
      <header className="flex h-16 shrink-0 items-center gap-3 px-4">
        <button
          type="button"
          aria-label="게임 나가기"
          onClick={onExit}
          className="grid size-11 place-items-center rounded-full bg-[#fff8e7] text-[#211712]"
        >
          <ChevronLeft aria-hidden className="size-5" />
        </button>
        <p className="flex items-center gap-1.5 font-bold">
          <Image
            src="/images/claw-machine-game/coin.webp"
            alt=""
            width={320}
            height={320}
            unoptimized
            className="size-6"
          />
          동전 {coins}개
        </p>
        <div className="ml-auto">
          <SettingsDialog
            settings={settings}
            disabled={phase !== 'READY' || isInserting}
            onChange={onSettings}
          />
        </div>
      </header>

      <div className="relative min-h-0 flex-1">
        <SceneErrorBoundary onError={onUnavailable}>
          <Scene
            session={session}
            models={models}
            layoutVersion={layoutVersion}
            onUnavailable={onUnavailable}
          />
        </SceneErrorBoundary>
        {showsPerformance ? <PerformanceReadout session={session} /> : null}
        <AimCountdown secondsLeft={secondsLeft} />
        <StartBanner isShown={phase === 'STARTING'} />
        <ResultNotice result={result} />
        <div
          role="group"
          aria-label="보는 방향"
          className={`absolute bottom-3 right-2 flex flex-col rounded-3xl bg-[#fff8e7] p-1 text-sm text-[#211712] ${isInserting ? 'invisible' : ''}`}
        >
          {VIEW_BUTTONS.map(({ name, label }) => (
            <button
              key={name}
              type="button"
              onClick={() => showView(name)}
              className="h-11 min-w-12 rounded-full px-1 font-bold hover:bg-[#ffe3ad]"
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="shrink-0 bg-[#f97449] text-[#211712] px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
        <div className="mx-auto flex h-50 max-w-md flex-col justify-between">
          {phase === 'READY' ? (
            <CoinDeck
              coins={coins}
              isInserting={isInserting}
              onInsert={onInsert}
            />
          ) : (
            <ControlDeck
              phase={phase}
              joystick={
                <Joystick
                  disabled={!canAim(phase)}
                  onChange={direction => session.setStick(direction)}
                />
              }
              onTurn={steps => session.turn(steps)}
              onDrop={() => session.drop()}
            />
          )}
          {phase === 'READY' ? (
            <DollBasket
              dollIds={basket}
              disabled={isInserting}
              footer={
                records.length > 0 ? <CopyLogButton records={records} /> : null
              }
            />
          ) : null}
          <div className="flex h-11 items-center justify-between text-sm">
            <span>
              {phase === 'READY'
                ? `${DIFFICULTIES[settings.difficulty].name}, 인형 ${settings.dollCount}개`
                : phase === 'STARTING'
                  ? '기계가 켜지고 있어요'
                  : phase === 'DESCENDING'
                    ? '한 번 더 누르면 그 높이에서 잡아요'
                    : '기계를 끌면 돌아가요'}
            </span>
            {phase === 'READY' ? (
              <button
                type="button"
                disabled={isInserting}
                onClick={() => onSettings(settings)}
                className="h-11 px-2 font-bold underline underline-offset-4"
              >
                인형 다시 놓기
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ClawMachineGame() {
  const [status, setStatus] = useState<'idle' | 'loading' | 'failed'>('idle');
  const [game, setGame] = useState<LoadedGame | null>(null);
  const [phase, setPhase] = useState<PlayPhase>('READY');
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [coins, setCoins] = useState(STARTING_COINS);
  const [isInserting, setIsInserting] = useState(false);
  const [result, setResult] = useState<PlayResult | null>(null);
  const [settings, setSettings] = useState<PlaySettings>(DEFAULT_SETTINGS);
  const [basket, setBasket] = useState<DollId[]>([]);
  const [records, setRecords] = useState<PlayRecord[]>([]);
  const latest = useRef({ settings, secondsLeft: AIM_SECONDS });
  // 인형을 다시 놓을 때마다 3D 인형을 새로 만든다.
  const [layoutVersion, setLayoutVersion] = useState(0);
  const isMounted = useRef(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    const stopListening = listenForPopupBack();
    // 다른 페이지에 갔다가 돌아오면 브라우저가 옛 화면을 되살리기도 한다.
    const handleShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      setBasket([]);
      setRecords([]);
    };
    window.addEventListener('pageshow', handleShow);
    return () => {
      stopListening();
      window.removeEventListener('pageshow', handleShow);
    };
  }, []);

  // 화면이 사라진 뒤에 물리 메모리를 돌려준다.
  useEffect(() => {
    if (!game) return;
    const pending = timers.current;
    return () => {
      pending.splice(0).forEach(timer => window.clearTimeout(timer));
      game.session.dispose();
    };
  }, [game]);

  const start = async () => {
    setStatus('loading');
    try {
      const [rapier, models, { ClawScene }] = await Promise.all([
        loadRapier(),
        import('./scene/doll-models.ts').then(({ loadDollModels }) =>
          loadDollModels()
        ),
        import('./scene/ClawScene.tsx'),
      ]);
      if (!isMounted.current) return;
      const session = new ClawSession(
        rapier,
        ({
          phase: nextPhase,
          secondsLeft: nextSeconds,
          caught,
          missReason,
          remaining,
        }: PlayUpdate) => {
          setPhase(nextPhase);
          setSecondsLeft(nextSeconds);
          if (nextSeconds !== null) latest.current.secondsLeft = nextSeconds;
          else if (nextPhase === 'STARTING')
            latest.current.secondsLeft = AIM_SECONDS;
          if (nextPhase === 'STARTING') {
            setIsInserting(false);
            // 지원하는 휴대폰에서는 동전이 걸리는 느낌을 진동으로도 준다.
            if (!prefersReducedMotion()) navigator.vibrate?.([40, 60, 90]);
          }
          if (nextPhase !== 'RESULT') return;
          const names = caught.map(id => DOLLS[id].name);
          setResult({ dollIds: caught, missReason });
          setBasket(previous => [...previous, ...caught]);
          if (caught.length > 0 && !prefersReducedMotion())
            navigator.vibrate?.([60, 50, 60, 50, 160]);
          const play = latest.current;
          const record: PlayRecord = {
            ...play.settings,
            names,
            missReason,
            aimedSeconds: AIM_SECONDS - play.secondsLeft,
          };
          setRecords(previous => [...previous, record]);
          timers.current.push(
            window.setTimeout(() => {
              if (remaining === 0) {
                session.restock();
                setLayoutVersion(version => version + 1);
              }
              session.nextPlay();
              setCoins(refillForTrial);
            }, NEXT_PLAY_DELAY_MS),
            window.setTimeout(() => setResult(null), NOTICE_MS)
          );
        }
      );
      session.restock(latest.current.settings);
      setPhase('READY');
      setSecondsLeft(null);
      setIsInserting(false);
      setResult(null);
      setGame({
        session,
        models,
        Scene: ClawScene,
        showsPerformance: new URLSearchParams(window.location.search).has(
          'debug'
        ),
      });
      setStatus('idle');
    } catch {
      if (isMounted.current) setStatus('failed');
    }
  };

  const insertCoin = useCallback(() => {
    const left = spendCoin(coins);
    if (left === null || !game || isInserting || phase !== 'READY') return;
    setCoins(left);
    setResult(null);
    setIsInserting(true);
    game.session.insertCoin(prefersReducedMotion());
  }, [coins, game, isInserting, phase]);

  const changeSettings = (next: PlaySettings) => {
    latest.current.settings = next;
    setSettings(next);
    setResult(null);
    // 인형 수가 달라지므로 물리를 먼저 바꾸고 화면을 다시 그린다.
    game?.session.restock(next);
    setLayoutVersion(version => version + 1);
  };

  const leave = useCallback(
    (reason: 'exit' | 'failure') => {
      // 투입구로 날아가던 동전은 이미 넣은 것으로 보고 돌려준다.
      const leftPhase = isInserting ? 'AIMING' : phase;
      setCoins(left => refundOnLeave(left, leftPhase, reason));
      setGame(null);
      setStatus(reason === 'failure' ? 'failed' : 'idle');
    },
    [isInserting, phase]
  );
  const handleUnavailable = useCallback(() => leave('failure'), [leave]);

  const screen = game ? (
    <GameScreen
      game={game}
      phase={phase}
      secondsLeft={secondsLeft}
      coins={coins}
      isInserting={isInserting}
      result={result}
      settings={settings}
      basket={basket}
      records={records}
      layoutVersion={layoutVersion}
      onSettings={changeSettings}
      onInsert={insertCoin}
      onUnavailable={handleUnavailable}
      onExit={() => leave('exit')}
    />
  ) : (
    <>
      <StartScreen status={status} onStart={start} />
      {basket.length > 0 ? (
        <div className="mt-4">
          <DollBasket dollIds={basket} />
        </div>
      ) : null}
    </>
  );

  return (
    <DismissOnBackContext value={registerPopup}>{screen}</DismissOnBackContext>
  );
}
