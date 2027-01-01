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
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';

import {
  ALMOST_SWEPT,
  planAfterSweep,
  type AfterSweep,
} from '../domain/after-sweep.ts';
import {
  STARTING_COINS,
  affordableAmount,
  insertCoins,
  isBroke,
  receiveCoins,
  refundOnLeave,
  startLoadedPlay,
  type CoinWallet,
} from '../domain/coin-wallet.ts';
import { trackGaEvent } from '@/shared/client/analytics';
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
  clearShelf,
  markQuestSeen,
  recordCatch,
  type Reward,
} from '../domain/progress.ts';
import { findCell, isCellDone, type QuestBoard } from '../domain/quest.ts';
import {
  REFILL_WAIT_MS,
  formatWait,
  takeFirstRefill,
} from '../domain/refill.ts';
import { FIRST_STOP, SHOP_NAME } from '../domain/shop.ts';
import {
  AimCountdown,
  CoinDeck,
  ControlDeck,
  DollBasket,
  GripPowerMeter,
  MusicButton,
  NextPlayDeck,
  PrizeDeck,
  QuestSheet,
  RefillDeck,
  ResultNotice,
  RewardNotice,
  SettingsDialog,
  ShelfButton,
  StartBanner,
  SweepDeck,
  type PlayResult,
} from '../ui.ts';
import { ClawSession, type PlayUpdate } from './game/claw-session.ts';
import { Joystick } from './game/Joystick.tsx';
import { PerformanceReadout } from './game/PerformanceReadout.tsx';
import { createPlayTracker } from './game/play-tracker.ts';
import { useFullScreen } from './game/use-full-screen.ts';
import { useKeyboardControls } from './game/use-keyboard-controls.ts';
import { useLastVisit, useProgress } from './game/use-progress.ts';
import type { ViewName } from './game/view.ts';
import { useShopMusic } from './music/use-shop-music.ts';
import type { ClawSceneProps } from './scene/ClawScene.tsx';
import type { DollModels } from './scene/doll-models.ts';
import type { ShopSceneProps } from './scene/ShopScene.tsx';
import { ShopScreen } from './ShopScreen.tsx';
import type {
  DollPlacement,
  RapierModule,
} from './simulation/claw-simulation.ts';
import { loadRapier } from './simulation/load-rapier.ts';

const NEXT_PLAY_DELAY_MS = 1200;
const NOTICE_MS = 4500;
/** 성공 카드는 꺼내는 문을 가리지 않게 먼저 사라진다. */
const SUCCESS_NOTICE_MS = 2600;
/** 성공 카드가 사라진 뒤 보상 알림을 보여 주는 시간 */
const REWARD_NOTICE_MS = SUCCESS_NOTICE_MS + 5000;
const VIEW_BUTTONS: readonly { name: ViewName; label: string }[] = [
  { name: 'front', label: '앞' },
  { name: 'left', label: '왼쪽' },
  { name: 'right', label: '오른쪽' },
  { name: 'top', label: '위' },
];

/** 가게 문을 열 때 한 번 받아 두는 것 */
interface LoadedShop {
  rapier: RapierModule;
  models: DollModels;
  ShopScene: ComponentType<ShopSceneProps>;
  ClawScene: ComponentType<ClawSceneProps>;
  showsPerformance: boolean;
}

/** 다른 기계에 다녀와도 그대로 남아 있는 것 */
interface LeftPile {
  dolls: readonly DollPlacement[];
  dollCount: number;
  /** 인형을 새로 놓을 때마다 달라지는 번호와 그 뒤로 한 판 수 */
  pile: number;
  playsOnPile: number;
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

/** 문을 열기 전의 가게 앞. 3D는 문을 연 뒤에 받는다. */
function ShopFront({
  status,
  buttonRef,
  onStart,
}: {
  status: 'idle' | 'loading' | 'failed';
  buttonRef: RefObject<HTMLButtonElement | null>;
  onStart: () => void;
}) {
  const lastVisit = useLastVisit();
  return (
    <div className="mt-6">
      <Image
        src="/images/claw-machine-game/shop-front.webp"
        alt={`밤거리에 불이 켜진 ${SHOP_NAME} 가게. 유리창 안에 인형뽑기 기계가 보인다.`}
        width={840}
        height={840}
        unoptimized
        priority
        className="h-auto w-full rounded-3xl"
      />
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
        className="mt-4 h-14 w-full touch-manipulation rounded-2xl bg-[#211712] text-lg font-bold text-[#fffaf0] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#211712] disabled:opacity-70"
      >
        {status === 'loading'
          ? '가게 문을 여는 중이에요'
          : status === 'failed'
            ? '다시 시도'
            : '문 열고 들어가기'}
      </button>
      <p className="mt-3 text-center font-bold">
        {lastVisit
          ? `지난번에 남긴 동전 ${lastVisit.coins}개와 진열장 인형 ${lastVisit.kinds}종이 그대로 있어요`
          : `들어가면 동전 ${STARTING_COINS}개를 그냥 드려요`}
      </p>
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
  shop: { models, ClawScene, showsPerformance },
  session,
  phase,
  secondsLeft,
  wallet,
  wait,
  board,
  rewards,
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
  music,
  onSettings,
  onRestock,
  onCoinAmount,
  onInsert,
  onNextPlay,
  onTakeRefill,
  onNextMachine,
  onTake,
  onQuestOpen,
  onQuestGo,
  onShelf,
  onUnavailable,
  onExit,
}: {
  shop: LoadedShop;
  session: ClawSession;
  phase: PlayPhase;
  secondsLeft: number | null;
  wallet: CoinWallet;
  /** 무료 동전이 나올 때까지 남은 시간. 기다리는 중이 아니면 null */
  wait: string | null;
  board: QuestBoard;
  /** 이번 판에서 받은 보상 */
  rewards: readonly Reward[];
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
  music: ReturnType<typeof useShopMusic>;
  onSettings: (settings: PlaySettings) => void;
  onRestock: () => void;
  onCoinAmount: (amount: number) => void;
  onInsert: () => void;
  onNextPlay: () => void;
  onTakeRefill: () => void;
  onNextMachine: () => void;
  onTake: () => void;
  onQuestOpen: () => void;
  onQuestGo: (machine: MachineId) => void;
  onShelf: () => void;
  onUnavailable: () => void;
  onExit: () => void;
}) {
  const screenRef = useRef<HTMLDivElement>(null);
  const isBusy = isInserting || isTaking;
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
            : isBroke(wallet)
              ? 'refill'
              : 'insert';
  useKeyboardControls(
    session,
    {
      take: onTake,
      sweep: onNextMachine,
      'next-play': onNextPlay,
      refill: wait === null ? onTakeRefill : onShelf,
      insert: onInsert,
    }[readyStep]
  );
  // 휴대폰의 뒤로 가기를 눌러도 페이지를 떠나지 않아 바구니가 남는다.
  useDismissOnBack(true, onExit);
  const showView = (name: ViewName) =>
    session.showView(name, prefersReducedMotion());

  /** 마우스로 버튼을 누른 뒤 스페이스로 바로 내릴 수 있게 게임 화면으로 초점을 돌린다. */
  const returnFocusAfterMouse = (event: MouseEvent) => {
    if (event.detail > 0) screenRef.current?.focus({ preventScroll: true });
  };

  useFullScreen(screenRef, phase);
  const completions =
    rewards.find(reward => reward.kind === 'shelf')?.completions ?? null;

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
            aria-label="가게로 돌아가기"
            onClick={onExit}
            className="flex h-9 shrink-0 touch-manipulation items-center rounded-full bg-[#fff8e7] pl-1 pr-2.5 text-xs font-bold text-[#211712] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-current sm:h-11 sm:pl-2 sm:pr-4 sm:text-base"
          >
            <ChevronLeft aria-hidden className="size-5" />
            가게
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
            song={music.choice}
            onChange={onSettings}
            onSong={music.setChoice}
          />
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col [@media(orientation:landscape)_and_(max-height:520px)]:flex-row">
        <div className="relative min-h-0 min-w-0 flex-1 [@media(orientation:landscape)_and_(max-height:520px)]:pl-[env(safe-area-inset-left)]">
          <SceneErrorBoundary onError={onUnavailable}>
            <ClawScene
              session={session}
              models={models}
              prizes={prizes}
              onTakePrize={onTake}
              layoutVersion={layoutVersion}
              onUnavailable={onUnavailable}
            />
          </SceneErrorBoundary>
          {showsPerformance ? <PerformanceReadout session={session} /> : null}
          <div className="absolute right-2 top-2 z-30 flex flex-col items-end gap-2 sm:right-4 sm:top-4">
            <MusicButton
              isMuted={music.isMuted}
              onToggle={event => {
                music.toggle();
                returnFocusAfterMouse(event);
              }}
            />
            {phase === 'READY' ? (
              <>
                <QuestSheet
                  board={board}
                  machine={settings.machine}
                  disabled={isBusy}
                  onOpen={onQuestOpen}
                  onGo={onQuestGo}
                />
                <ShelfButton disabled={isBusy} onClick={onShelf} />
              </>
            ) : null}
          </div>
          <StartBanner isShown={phase === 'STARTING'} />
          <ResultNotice
            result={result}
            completions={completions}
            sweep={phase === 'READY' && readyStep === 'sweep' ? sweep : null}
          />
          <RewardNotice rewards={result ? [] : rewards} />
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
            ) : readyStep === 'refill' ? (
              <RefillDeck wait={wait} onTake={onTakeRefill} onShelf={onShelf} />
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
                        returnFocusAfterMouse(event);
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

/** 가게를 나갈 때까지 남는다. 기계 앞에서 뒤로 가면 가게로, 가게에서 뒤로 가면 페이지로 돌아간다. */
function InsideShop({
  onExit,
  children,
}: {
  onExit: () => void;
  children: ReactNode;
}) {
  useDismissOnBack(true, onExit);
  return children;
}

export function ClawMachineGame() {
  const [status, setStatus] = useState<'idle' | 'loading' | 'failed'>('idle');
  const [shop, setShop] = useState<LoadedShop | null>(null);
  /** 하고 있는 기계. 가게를 둘러보는 중이면 null */
  const [session, setSession] = useState<ClawSession | null>(null);
  const [leftPiles, setLeftPiles] = useState<
    Partial<Record<MachineId, LeftPile>>
  >({});
  /** 가게에 막 들어왔는지, 하던 기계에서 돌아왔는지 */
  const [hasPlayed, setHasPlayed] = useState(false);
  const [phase, setPhase] = useState<PlayPhase>('READY');
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [coinAmount, setCoinAmount] = useState<number>(1);
  const [isInserting, setIsInserting] = useState(false);
  const [result, setResult] = useState<PlayResult | null>(null);
  const [rewards, setRewards] = useState<readonly Reward[]>([]);
  const [settings, setSettings] = useState<PlaySettings>(DEFAULT_SETTINGS);
  const [remaining, setRemaining] = useState(DEFAULT_SETTINGS.dollCount);
  const [activeView, setActiveView] = useState<ViewName | null>('front');
  const [sweep, setSweep] = useState<AfterSweep | null>(null);
  const [prizes, setPrizes] = useState<readonly DollId[]>([]);
  const [isTaking, setIsTaking] = useState(false);
  const [basket, setBasket] = useState<DollId[]>([]);
  const [records, setRecords] = useState<PlayRecord[]>([]);
  /** 기계에서 바로 진열장을 보러 왔는지 */
  const [isAtShelf, setIsAtShelf] = useState(false);
  const [tracker] = useState(() => createPlayTracker(trackGaEvent));
  // 투입구로 날아가던 동전은 이미 넣은 것으로 보고 돌려준다.
  const playPhase = !session ? 'READY' : isInserting ? 'AIMING' : phase;
  const isIdle = playPhase === 'READY';
  const {
    progress,
    now,
    load: loadProgress,
    read: readProgress,
    update,
  } = useProgress({
    phase: playPhase,
    isIdle,
    onRefill: tracker.refill,
  });
  const { wallet, refill } = progress;
  const isWaiting = isBroke(wallet) && refill.taken > 0;
  const wait = isWaiting
    ? formatWait(refill.readyAt ?? now + REFILL_WAIT_MS, now)
    : null;
  const music = useShopMusic({
    isInside: shop !== null,
    machine: session ? settings.machine : null,
    secondsLeft,
  });
  const latest = useRef({
    settings,
    secondsLeft: AIM_SECONDS,
    pile: 0,
    playsOnPile: 0,
  });
  const pileCount = useRef(0);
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
    if (!shop && shouldRestoreFocus.current) {
      shouldRestoreFocus.current = false;
      startButtonRef.current?.focus();
    }
  }, [shop]);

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

  // 마지막 동전으로 하던 판이 끝나 다시 채우는 버튼이 보일 때 센다.
  useEffect(() => {
    if (shop && isIdle && isBroke(wallet)) tracker.coinsEmpty(refill.taken + 1);
  }, [isIdle, refill.taken, shop, tracker, wallet]);

  // 화면이 사라진 뒤에 물리 메모리를 돌려준다.
  useEffect(() => {
    if (!session) return;
    const pending = timers.current;
    return () => {
      pending.splice(0).forEach(timer => window.clearTimeout(timer));
      session.dispose();
    };
  }, [session]);

  const enterShop = async () => {
    music.prepare();
    setStatus('loading');
    try {
      const [rapier, models, { ClawScene }, { ShopScene }] = await Promise.all([
        loadRapier(),
        import('./scene/doll-models.ts').then(({ loadDollModels }) =>
          loadDollModels()
        ),
        import('./scene/ClawScene.tsx'),
        import('./scene/ShopScene.tsx'),
      ]);
      if (!isMounted.current) return;
      setHasPlayed(false);
      setIsAtShelf(false);
      loadProgress();
      setShop({
        rapier,
        models,
        ShopScene,
        ClawScene,
        showsPerformance: new URLSearchParams(window.location.search).has(
          'debug'
        ),
      });
      setStatus('idle');
    } catch {
      if (isMounted.current) setStatus('failed');
    }
  };

  /** 고른 기계로 한 판을 준비한다. 하다가 나온 기계면 남은 인형으로 이어 한다. */
  const openMachine = (machine: MachineId) => {
    if (!shop) return;
    const left = leftPiles[machine];
    const isResuming = left !== undefined && left.dolls.length > 0;
    const next = {
      ...withMachine(settings, machine),
      dollCount: isResuming
        ? left.dollCount
        : MACHINES[machine].defaultDollCount,
    };
    const opened: ClawSession = new ClawSession(
      shop.rapier,
      update => handleUpdate(opened, update),
      setActiveView,
      next,
      isResuming ? left.dolls : undefined
    );
    latest.current.settings = next;
    setSettings(next);
    beginPile(opened.remainingDolls);
    if (isResuming) {
      latest.current.pile = left.pile;
      latest.current.playsOnPile = left.playsOnPile;
    }
    setActiveView('front');
    setPhase('READY');
    setSecondsLeft(null);
    setIsInserting(false);
    setResult(null);
    setHasPlayed(true);
    setIsAtShelf(false);
    setRewards([]);
    setSession(opened);
  };

  const changeWallet = useCallback(
    (change: (before: CoinWallet) => CoinWallet) =>
      update(before => ({ ...before, wallet: change(before.wallet) })),
    [update]
  );

  const handleUpdate = (
    from: ClawSession,
    {
      phase: nextPhase,
      secondsLeft: nextSeconds,
      caught,
      missReason,
      remaining: nextRemaining,
    }: PlayUpdate
  ) => {
    setPhase(nextPhase);
    setSecondsLeft(nextSeconds);
    if (nextSeconds !== null) latest.current.secondsLeft = nextSeconds;
    else if (nextPhase === 'STARTING') latest.current.secondsLeft = AIM_SECONDS;
    if (nextPhase === 'STARTING') {
      setIsInserting(false);
      // 지원하는 휴대폰에서는 동전이 걸리는 느낌을 진동으로도 준다.
      if (!prefersReducedMotion()) navigator.vibrate?.([40, 60, 90]);
    }
    if (nextPhase !== 'RESULT') return;
    const names = caught.map(id => DOLLS[id].name);
    const { machine } = latest.current.settings;
    const before = readProgress();
    const cell = findCell(before.board, machine);
    setResult({
      dollIds: caught,
      missReason,
      questCell:
        cell && !isCellDone(cell)
          ? {
              ...cell,
              caught: Math.min(cell.goal, cell.caught + caught.length),
            }
          : null,
    });
    const recorded = recordCatch(before, machine, caught, Math.random);
    update(() => recorded.progress);
    setRewards(recorded.rewards);
    tracker.rewards(recorded.rewards);
    setPrizes(caught);
    setRemaining(nextRemaining);
    latest.current.playsOnPile += 1;
    if (nextRemaining === 0) {
      const { pile, playsOnPile } = latest.current;
      const next = planAfterSweep(machine, playsOnPile, pile);
      setSweep(next);
      changeWallet(before => receiveCoins(before, next.grant));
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
        from.nextPlay();
        if (caught.length > 0) from.showView('door', prefersReducedMotion());
      }, NEXT_PLAY_DELAY_MS),
      window.setTimeout(
        () => setResult(null),
        caught.length > 0 ? SUCCESS_NOTICE_MS : NOTICE_MS
      ),
      window.setTimeout(
        () => setRewards(shown => (shown === recorded.rewards ? [] : shown)),
        REWARD_NOTICE_MS
      )
    );
  };

  const insertCoin = useCallback(() => {
    if (!session || isInserting || phase !== 'READY') return;
    const amount = affordableAmount(wallet.coins, coinAmount);
    const next = insertCoins(wallet, amount);
    if (!next) return;
    changeWallet(() => next);
    setResult(null);
    setRewards([]);
    setIsInserting(true);
    tracker.start(session.settings.machine);
    session.insertCoins(amount, prefersReducedMotion());
  }, [changeWallet, coinAmount, isInserting, phase, session, tracker, wallet]);

  const startNextPlay = useCallback(() => {
    if (!session || isInserting || phase !== 'READY') return;
    const next = startLoadedPlay(wallet);
    if (!next) return;
    changeWallet(() => next);
    setResult(null);
    setRewards([]);
    session.startLoadedPlay(prefersReducedMotion());
  }, [changeWallet, isInserting, phase, session, wallet]);

  const takeRefill = useCallback(() => {
    const before = readProgress();
    update(takeFirstRefill);
    if (readProgress() !== before) tracker.refill(1);
  }, [readProgress, tracker, update]);

  const openQuest = useCallback(() => {
    update(markQuestSeen);
    tracker.questOpen();
  }, [tracker, update]);

  const takePrizes = useCallback(() => {
    if (!session || isTaking || phase !== 'READY' || prizes.length === 0)
      return;
    setResult(null);
    setIsTaking(true);
    session.takeOut(prefersReducedMotion(), () => {
      setIsTaking(false);
      setPrizes([]);
      setBasket(previous => [...previous, ...prizes]);
    });
  }, [isTaking, phase, prizes, session]);

  /** 새로 놓은 인형부터 남은 수와 판 수를 다시 센다. */
  function beginPile(dollsInMachine: number) {
    pileCount.current += 1;
    latest.current.pile = pileCount.current;
    latest.current.playsOnPile = 0;
    setRemaining(dollsInMachine);
    setSweep(null);
  }

  /** 인형 수가 달라질 수 있어 물리를 먼저 바꾸고 화면을 다시 그린다. */
  const layDolls = (next: PlaySettings) => {
    if (!session) return;
    session.restock(next);
    beginPile(session.remainingDolls);
    setLayoutVersion(version => version + 1);
    setResult(null);
  };

  const changeSettings = (next: PlaySettings) => {
    latest.current.settings = next;
    setSettings(next);
    if (needsNewLayout(settings, next)) layDolls(next);
    else if (session) session.settings = next;
  };

  /** 기계 앞을 떠나며 동전과 인형을 정리한다. */
  const leaveMachine = useCallback(
    (reason: 'exit' | 'failure') => {
      if (!session) return;
      changeWallet(left => refundOnLeave(left, playPhase, reason));
      setRewards([]);
      // 꺼내지 않고 나가도 뽑은 인형은 잃지 않는다.
      setBasket(previous => [...previous, ...prizes]);
      setPrizes([]);
      setIsTaking(false);
      const { pile, playsOnPile } = latest.current;
      const { machine, dollCount } = session.settings;
      const dolls = session.leaveDolls();
      setLeftPiles(previous => ({
        ...previous,
        [machine]: { dolls, dollCount, pile, playsOnPile },
      }));
      setSession(null);
    },
    [changeWallet, playPhase, prizes, session]
  );

  const leaveShop = useCallback(
    (reason: 'exit' | 'failure') => {
      leaveMachine(reason);
      shouldRestoreFocus.current = true;
      setShop(null);
      setStatus(reason === 'failure' ? 'failed' : 'idle');
    },
    [leaveMachine]
  );
  const handleUnavailable = useCallback(
    () => leaveShop('failure'),
    [leaveShop]
  );

  /** 다 뽑은 기계를 비운 채로 두고 다음 기계로 바로 간다. */
  const goToNextMachine = () => {
    if (!sweep) return;
    const { machine, dollCount } = settings;
    const { pile, playsOnPile } = latest.current;
    setLeftPiles(previous => ({
      ...previous,
      [machine]: { dolls: [], dollCount, pile, playsOnPile },
    }));
    openMachine(sweep.nextMachine);
  };

  /** 하던 기계를 정리하고 퀘스트에서 고른 기계로 바로 간다. */
  const goToMachine = (machine: MachineId) => {
    leaveMachine('exit');
    openMachine(machine);
  };

  const goToShelf = () => {
    leaveMachine('exit');
    setIsAtShelf(true);
  };

  const screen = !shop ? (
    <>
      <ShopFront
        status={status}
        buttonRef={startButtonRef}
        onStart={enterShop}
      />
      {basket.length > 0 ? (
        <div className="mt-4">
          <DollBasket dollIds={basket} />
        </div>
      ) : null}
    </>
  ) : (
    <InsideShop onExit={() => leaveShop('exit')}>
      {session ? (
        <GameScreen
          key="machine"
          shop={shop}
          session={session}
          phase={phase}
          secondsLeft={secondsLeft}
          wallet={wallet}
          wait={wait}
          board={progress.board}
          rewards={rewards}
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
          music={music}
          onSettings={changeSettings}
          onRestock={() => layDolls(settings)}
          onCoinAmount={setCoinAmount}
          onInsert={insertCoin}
          onNextPlay={startNextPlay}
          onTakeRefill={takeRefill}
          onNextMachine={goToNextMachine}
          onTake={takePrizes}
          onQuestOpen={openQuest}
          onQuestGo={goToMachine}
          onShelf={goToShelf}
          onUnavailable={handleUnavailable}
          onExit={() => leaveMachine('exit')}
        />
      ) : (
        <SceneErrorBoundary onError={handleUnavailable}>
          <ShopScreen
            rapier={shop.rapier}
            models={shop.models}
            Scene={shop.ShopScene}
            startsOutside={!hasPlayed && !prefersReducedMotion()}
            firstStop={
              isAtShelf ? 'shelf' : hasPlayed ? settings.machine : FIRST_STOP
            }
            isCalm={prefersReducedMotion()}
            progress={progress}
            wait={wait}
            basket={basket}
            isMuted={music.isMuted}
            leftDolls={Object.fromEntries(
              Object.entries(leftPiles).map(([id, { dolls }]) => [id, dolls])
            )}
            onPlay={openMachine}
            onTakeRefill={takeRefill}
            onClearShelf={() => update(clearShelf)}
            onQuestOpen={openQuest}
            onToggleMusic={music.toggle}
            onUnavailable={handleUnavailable}
            onExit={() => leaveShop('exit')}
          />
        </SceneErrorBoundary>
      )}
    </InsideShop>
  );

  return (
    <DismissOnBackContext value={registerPopup}>{screen}</DismissOnBackContext>
  );
}
