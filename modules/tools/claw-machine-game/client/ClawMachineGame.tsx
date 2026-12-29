'use client';

import { ChevronLeft } from 'lucide-react';
import Image from 'next/image';
import {
  Component,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';

import {
  ALMOST_SWEPT,
  planAfterSweep,
  type AfterSweep,
} from '../domain/after-sweep.ts';
import { findCoinOffer } from '../domain/coin-offer.ts';
import {
  STARTING_COINS,
  affordableAmount,
  createWallet,
  insertCoins,
  receiveCoins,
  refundOnLeave,
  startLoadedPlay,
  type CoinWallet,
} from '../domain/coin-wallet.ts';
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
import { AIM_SECONDS, MACHINES, type MachineId } from '../domain/machines.ts';
import {
  countCaughtPlays,
  formatPlayLog,
  type PlayRecord,
} from '../domain/play-log.ts';
import {
  DEFAULT_SETTINGS,
  needsNewLayout,
  withMachine,
  type PlaySettings,
} from '../domain/play-settings.ts';
import { canAim, type PlayPhase } from '../domain/play-state.ts';
import {
  AimCountdown,
  CoinDeck,
  CoinOfferDeck,
  ControlDeck,
  DollBasket,
  GripPowerMeter,
  MachinePicker,
  NextPlayDeck,
  PrizeDeck,
  ResultNotice,
  SettingsDialog,
  StartBanner,
  SweepDeck,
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
/** 성공 카드는 꺼내는 문을 가리지 않게 먼저 사라진다. */
const SUCCESS_NOTICE_MS = 2600;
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
  machine,
  buttonRef,
  onMachine,
  onStart,
}: {
  status: 'idle' | 'loading' | 'failed';
  machine: MachineId;
  buttonRef: RefObject<HTMLButtonElement | null>;
  onMachine: (machine: MachineId) => void;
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
        className="mx-auto h-auto w-40"
      />
      <div className="mt-4">
        <MachinePicker value={machine} onChange={onMachine} />
      </div>
      {status === 'failed' ? (
        <p role="alert" className="mt-4 font-bold">
          3D 화면을 열지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요. 계속
          안 되면 다른 브라우저에서 열어 보세요.
        </p>
      ) : null}
      <button
        ref={buttonRef}
        type="button"
        disabled={status === 'loading'}
        onClick={onStart}
        className="mt-6 h-14 w-full touch-manipulation rounded-2xl bg-[#211712] text-lg font-bold text-[#fffaf0] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#211712] disabled:opacity-70"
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
  wallet,
  coinAmount,
  isInserting,
  result,
  settings,
  remaining,
  activeView,
  sweep,
  prizes,
  isTaking,
  basket,
  records,
  layoutVersion,
  onSettings,
  onRestock,
  onCoinAmount,
  onInsert,
  onNextPlay,
  onTopUp,
  onNextMachine,
  onTake,
  onUnavailable,
  onExit,
}: {
  game: LoadedGame;
  phase: PlayPhase;
  secondsLeft: number | null;
  wallet: CoinWallet;
  /** 한 번에 넣을 동전 수 */
  coinAmount: number;
  isInserting: boolean;
  result: PlayResult | null;
  settings: PlaySettings;
  /** 기계 안에 남은 인형 수 */
  remaining: number;
  activeView: ViewName | null;
  /** 인형을 다 뽑았으면 다음에 할 일 */
  sweep: AfterSweep | null;
  /** 문 안에서 꺼내 주기를 기다리는 인형 */
  prizes: readonly DollId[];
  isTaking: boolean;
  basket: readonly DollId[];
  records: readonly PlayRecord[];
  layoutVersion: number;
  onSettings: (settings: PlaySettings) => void;
  onRestock: () => void;
  onCoinAmount: (amount: number) => void;
  onInsert: () => void;
  onNextPlay: () => void;
  onTopUp: () => void;
  onNextMachine: () => void;
  onTake: () => void;
  onUnavailable: () => void;
  onExit: () => void;
}) {
  const screenRef = useRef<HTMLDivElement>(null);
  const isBusy = isInserting || isTaking;
  const offer = findCoinOffer(wallet);
  // 판 사이에 할 일은 한 번에 하나만 보여 준다. 꺼내기가 가장 먼저다.
  const readyStep =
    prizes.length > 0
      ? 'take'
      : sweep
        ? 'sweep'
        : isInserting
          ? 'insert'
          : wallet.playsLeft > 0
            ? 'next-play'
            : offer
              ? 'top-up'
              : 'insert';
  useKeyboardControls(
    session,
    {
      take: onTake,
      sweep: onNextMachine,
      'next-play': onNextPlay,
      'top-up': onTopUp,
      insert: onInsert,
    }[readyStep]
  );
  // 휴대폰의 뒤로 가기를 눌러도 페이지를 떠나지 않아 바구니가 남는다.
  useDismissOnBack(true, onExit);
  const showView = (name: ViewName) =>
    session.showView(name, prefersReducedMotion());

  // Radix 설정·바구니 창은 body에 포털로 열리므로 게임 화면만 body에 띄우고 배경 main을 inert로 막는다.
  useLayoutEffect(() => {
    const main = document.querySelector('main');
    if (main) main.inert = true;
    screenRef.current?.focus({ preventScroll: true });
    return () => {
      if (main) main.inert = false;
    };
  }, []);

  // 단계 전환으로 초점이 사라지면 게임 화면으로 되돌린다.
  useEffect(() => {
    const screen = screenRef.current;
    if (!screen) return;
    const active = document.activeElement;
    if (!screen.contains(active) && !active?.closest('[role="dialog"]')) {
      screen.focus({ preventScroll: true });
    }
  }, [phase]);

  return createPortal(
    <div
      ref={screenRef}
      tabIndex={-1}
      data-phase={phase}
      data-testid="claw-game"
      className={`fixed inset-0 z-40 flex h-dvh select-none flex-col overscroll-none outline-none motion-safe:transition-colors motion-safe:duration-500 ${phase === 'READY' ? 'bg-[#3a2820] text-[#fffaf0]' : 'bg-[#ffc95f] text-[#211712]'}`}
    >
      <header className="relative flex h-14 shrink-0 items-center gap-1.5 px-3 sm:h-16 sm:gap-3 sm:px-4 [@media(orientation:landscape)_and_(max-height:520px)]:h-12">
        <div className="flex items-center gap-1.5 sm:gap-3 [@media(orientation:landscape)_and_(max-height:520px)]:flex-1">
          <button
            type="button"
            aria-label="게임 나가기"
            onClick={onExit}
            className="grid size-9 shrink-0 touch-manipulation place-items-center rounded-full bg-[#fff8e7] text-[#211712] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-current sm:size-11"
          >
            <ChevronLeft aria-hidden className="size-5" />
          </button>
          <p className="flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-bold sm:gap-1.5 sm:text-base">
            <Image
              src="/images/claw-machine-game/coin.webp"
              alt=""
              width={320}
              height={320}
              unoptimized
              className="size-5 sm:size-6"
            />
            <span className="tabular-nums">동전 {wallet.coins}개</span>
          </p>
        </div>
        <AimCountdown secondsLeft={secondsLeft} />
        <div className="ml-auto flex items-center justify-end gap-2 sm:gap-3 [@media(orientation:landscape)_and_(max-height:520px)]:ml-0 [@media(orientation:landscape)_and_(max-height:520px)]:flex-1">
          <GripPowerMeter
            power={session.gripPower}
            isDark={phase === 'READY'}
          />
          <SettingsDialog
            settings={settings}
            disabled={phase !== 'READY' || isBusy}
            onChange={onSettings}
          />
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col [@media(orientation:landscape)_and_(max-height:520px)]:flex-row">
        <div className="relative min-h-0 min-w-0 flex-1 [@media(orientation:landscape)_and_(max-height:520px)]:pl-[env(safe-area-inset-left)]">
          <SceneErrorBoundary onError={onUnavailable}>
            <Scene
              session={session}
              models={models}
              prizes={prizes}
              onTakePrize={onTake}
              layoutVersion={layoutVersion}
              onUnavailable={onUnavailable}
            />
          </SceneErrorBoundary>
          {showsPerformance ? <PerformanceReadout session={session} /> : null}
          <StartBanner isShown={phase === 'STARTING'} />
          <ResultNotice
            result={result}
            sweep={phase === 'READY' && readyStep === 'sweep' ? sweep : null}
          />
        </div>

        <div className="shrink-0 bg-[#f97449] px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-[#211712] sm:px-5 sm:pt-4 sm:pb-[max(1rem,env(safe-area-inset-bottom))] [@media(orientation:landscape)_and_(max-height:520px)]:flex [@media(orientation:landscape)_and_(max-height:520px)]:w-[324px] [@media(orientation:landscape)_and_(max-height:520px)]:flex-col [@media(orientation:landscape)_and_(max-height:520px)]:justify-center [@media(orientation:landscape)_and_(max-height:520px)]:overflow-y-auto [@media(orientation:landscape)_and_(max-height:520px)]:py-2 [@media(orientation:landscape)_and_(max-height:520px)]:pl-3 [@media(orientation:landscape)_and_(max-height:520px)]:pr-[max(0.75rem,env(safe-area-inset-right))]">
          <div className="mx-auto flex w-full max-w-md flex-col gap-2 sm:gap-2.5">
            {phase !== 'READY' ? (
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
            ) : readyStep === 'take' ? (
              <PrizeDeck dollIds={prizes} isTaking={isTaking} onTake={onTake} />
            ) : readyStep === 'sweep' && sweep ? (
              <SweepDeck sweep={sweep} onNext={onNextMachine} />
            ) : readyStep === 'next-play' ? (
              <NextPlayDeck playsLeft={wallet.playsLeft} onStart={onNextPlay} />
            ) : readyStep === 'top-up' && offer ? (
              <CoinOfferDeck offer={offer} onAccept={onTopUp} />
            ) : (
              <CoinDeck
                coins={wallet.coins}
                amount={coinAmount}
                onAmount={onCoinAmount}
                isInserting={isInserting}
                onInsert={onInsert}
              />
            )}
            {phase === 'READY' ? (
              <DollBasket
                dollIds={basket}
                disabled={isBusy}
                footer={
                  records.length > 0 ? (
                    <CopyLogButton records={records} />
                  ) : null
                }
              />
            ) : null}
            {phase === 'READY' ? (
              <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs sm:min-h-11 sm:text-sm">
                <span>
                  {remaining > 0 && remaining <= ALMOST_SWEPT ? (
                    <strong className="text-sm sm:text-base">
                      {remaining}개만 더 뽑으면 싹쓸이!
                    </strong>
                  ) : (
                    `${MACHINES[settings.machine].name}, ${DIFFICULTIES[settings.difficulty].name}, 남은 인형 ${remaining}개`
                  )}
                </span>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={onRestock}
                  className="h-9 touch-manipulation whitespace-nowrap px-2 font-bold underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#211712] sm:h-11"
                >
                  인형 다시 놓기
                </button>
              </div>
            ) : (
              <div
                role="group"
                aria-label="보는 방향"
                className="flex rounded-full bg-[#fff8e7] p-0.5"
              >
                {VIEW_BUTTONS.map(({ name, label }) => {
                  const isSelected = activeView === name;
                  return (
                    <button
                      key={name}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={event => {
                        showView(name);
                        // 마우스로 시점을 고른 뒤 스페이스로 바로 내릴 수 있게 게임 화면으로 초점을 돌린다.
                        if (event.detail > 0) {
                          screenRef.current?.focus({ preventScroll: true });
                        }
                      }}
                      className={`h-9 flex-1 touch-manipulation rounded-full text-sm font-bold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#211712] sm:h-11 sm:text-base ${
                        isSelected
                          ? 'bg-[#211712] text-[#fffdf8]'
                          : 'text-[#211712] hover:bg-[#ffe3ad]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

export function ClawMachineGame() {
  const [status, setStatus] = useState<'idle' | 'loading' | 'failed'>('idle');
  const [game, setGame] = useState<LoadedGame | null>(null);
  const [phase, setPhase] = useState<PlayPhase>('READY');
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [wallet, setWallet] = useState(createWallet);
  const [coinAmount, setCoinAmount] = useState<number>(1);
  const [isInserting, setIsInserting] = useState(false);
  const [result, setResult] = useState<PlayResult | null>(null);
  const [settings, setSettings] = useState<PlaySettings>(DEFAULT_SETTINGS);
  const [remaining, setRemaining] = useState(DEFAULT_SETTINGS.dollCount);
  const [activeView, setActiveView] = useState<ViewName | null>('front');
  const [sweep, setSweep] = useState<AfterSweep | null>(null);
  const [prizes, setPrizes] = useState<readonly DollId[]>([]);
  const [isTaking, setIsTaking] = useState(false);
  const [basket, setBasket] = useState<DollId[]>([]);
  const [records, setRecords] = useState<PlayRecord[]>([]);
  const latest = useRef({
    settings,
    secondsLeft: AIM_SECONDS,
    // 인형을 새로 놓은 횟수와 그 뒤로 한 판 수
    pile: 0,
    playsOnPile: 0,
  });
  // 인형을 다시 놓을 때마다 3D 인형을 새로 만든다.
  const [layoutVersion, setLayoutVersion] = useState(0);
  const isMounted = useRef(false);
  const timers = useRef<number[]>([]);
  const startButtonRef = useRef<HTMLButtonElement>(null);
  const shouldRestoreFocus = useRef(false);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!game && shouldRestoreFocus.current) {
      shouldRestoreFocus.current = false;
      startButtonRef.current?.focus();
    }
  }, [game]);

  useEffect(() => {
    const stopListening = listenForPopupBack();
    // 다른 페이지에 갔다가 돌아오면 브라우저가 옛 화면을 되살리기도 한다.
    const handleShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      setBasket([]);
      setPrizes([]);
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
          remaining: nextRemaining,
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
          setPrizes(caught);
          setRemaining(nextRemaining);
          latest.current.playsOnPile += 1;
          if (nextRemaining === 0) {
            const { pile, playsOnPile } = latest.current;
            const { machine } = latest.current.settings;
            const next = planAfterSweep(machine, playsOnPile, pile);
            setSweep(next);
            setWallet(previous => receiveCoins(previous, next.grant));
          }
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
              session.nextPlay();
              if (caught.length > 0)
                session.showView('door', prefersReducedMotion());
            }, NEXT_PLAY_DELAY_MS),
            window.setTimeout(
              () => setResult(null),
              caught.length > 0 ? SUCCESS_NOTICE_MS : NOTICE_MS
            )
          );
        },
        setActiveView
      );
      session.restock(latest.current.settings);
      beginPile(latest.current.settings, session.remainingDolls);
      setActiveView('front');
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
    if (!game || isInserting || phase !== 'READY') return;
    const amount = affordableAmount(wallet.coins, coinAmount);
    const next = insertCoins(wallet, amount);
    if (!next) return;
    setWallet(next);
    setResult(null);
    setIsInserting(true);
    game.session.insertCoins(amount, prefersReducedMotion());
  }, [coinAmount, game, isInserting, phase, wallet]);

  const startNextPlay = useCallback(() => {
    if (!game || isInserting || phase !== 'READY') return;
    const next = startLoadedPlay(wallet);
    if (!next) return;
    setWallet(next);
    setResult(null);
    game.session.startLoadedPlay(prefersReducedMotion());
  }, [game, isInserting, phase, wallet]);

  const topUp = useCallback(() => {
    const offer = findCoinOffer(wallet);
    if (offer) setWallet(previous => receiveCoins(previous, offer.grant));
  }, [wallet]);

  const takePrizes = useCallback(() => {
    if (!game || isTaking || phase !== 'READY' || prizes.length === 0) return;
    setResult(null);
    setIsTaking(true);
    game.session.takeOut(prefersReducedMotion(), () => {
      setIsTaking(false);
      setPrizes([]);
      setBasket(previous => [...previous, ...prizes]);
    });
  }, [game, isTaking, phase, prizes]);

  /** 새로 놓은 인형부터 남은 수와 판 수를 다시 센다. */
  function beginPile({ dollCount }: PlaySettings, actualRemaining?: number) {
    latest.current.pile += 1;
    latest.current.playsOnPile = 0;
    setRemaining(actualRemaining ?? dollCount);
    setSweep(null);
  }

  /** 인형 수가 달라질 수 있어 물리를 먼저 바꾸고 화면을 다시 그린다. */
  const layDolls = (next: PlaySettings) => {
    game?.session.restock(next);
    beginPile(next, game?.session.remainingDolls);
    setLayoutVersion(version => version + 1);
    setResult(null);
  };

  const changeSettings = (next: PlaySettings) => {
    latest.current.settings = next;
    setSettings(next);
    if (needsNewLayout(settings, next)) layDolls(next);
    else if (game) game.session.settings = next;
  };

  const leave = useCallback(
    (reason: 'exit' | 'failure') => {
      // 투입구로 날아가던 동전은 이미 넣은 것으로 보고 돌려준다.
      const leftPhase = isInserting ? 'AIMING' : phase;
      shouldRestoreFocus.current = true;
      setWallet(left => refundOnLeave(left, leftPhase, reason));
      // 꺼내지 않고 나가도 뽑은 인형은 잃지 않는다.
      setBasket(previous => [...previous, ...prizes]);
      setPrizes([]);
      setIsTaking(false);
      setGame(null);
      setStatus(reason === 'failure' ? 'failed' : 'idle');
    },
    [isInserting, phase, prizes]
  );
  const handleUnavailable = useCallback(() => leave('failure'), [leave]);

  const screen = game ? (
    <GameScreen
      game={game}
      phase={phase}
      secondsLeft={secondsLeft}
      wallet={wallet}
      coinAmount={coinAmount}
      isInserting={isInserting}
      result={result}
      settings={settings}
      remaining={remaining}
      activeView={activeView}
      sweep={sweep}
      prizes={prizes}
      isTaking={isTaking}
      basket={basket}
      records={records}
      layoutVersion={layoutVersion}
      onSettings={changeSettings}
      onRestock={() => layDolls(settings)}
      onCoinAmount={setCoinAmount}
      onInsert={insertCoin}
      onNextPlay={startNextPlay}
      onTopUp={topUp}
      onNextMachine={() => {
        if (sweep) changeSettings(withMachine(settings, sweep.nextMachine));
      }}
      onTake={takePrizes}
      onUnavailable={handleUnavailable}
      onExit={() => leave('exit')}
    />
  ) : (
    <>
      <StartScreen
        status={status}
        machine={settings.machine}
        buttonRef={startButtonRef}
        onMachine={machine => changeSettings(withMachine(settings, machine))}
        onStart={start}
      />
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
