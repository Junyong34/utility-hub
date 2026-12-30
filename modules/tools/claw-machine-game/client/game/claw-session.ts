import {
  toMachineDirection,
  type StickDirection,
} from '../../domain/aim-direction.ts';
import { DIFFICULTIES } from '../../domain/difficulty.ts';
import type { DollId } from '../../domain/dolls.ts';
import {
  AIM_SECONDS,
  DEFAULT_GRIP_POWER,
  MACHINES,
  type MachineSpec,
} from '../../domain/machines.ts';
import type { MissReason } from '../../domain/miss-reason.ts';
import {
  DEFAULT_SETTINGS,
  type PlaySettings,
} from '../../domain/play-settings.ts';
import { canAim, type PlayPhase } from '../../domain/play-state.ts';
import {
  ClawSimulation,
  STEP_SECONDS,
  type ClawSnapshot,
  type DollPlacement,
  type RapierModule,
} from '../simulation/claw-simulation.ts';
import { FixedStepper } from '../simulation/fixed-step.ts';
import { PILES } from '../simulation/piles.ts';
import { VIEWS, clampView, type ViewAngles, type ViewName } from './view.ts';

/** 화면에 다시 그려야 하는 변화. 상태나 남은 초가 바뀔 때 알린다. */
export interface PlayUpdate {
  phase: PlayPhase;
  secondsLeft: number | null;
  caught: DollId[];
  missReason: MissReason | null;
  /** 기계 안에 남은 인형 수 */
  remaining: number;
}

const CENTERED: StickDirection = { x: 0, y: 0 };
/** 1초에 목표 시점과의 차이를 이만큼 줄인다. */
const VIEW_RESPONSE = 9;
/** 동전이 접시에서 투입구로 들어가는 시간(초) */
const COIN_SECONDS = 0.9;
/** 여러 개를 넣을 때 둘째 동전부터는 빠르게 들어간다. */
const NEXT_COIN_SECONDS = 0.35;
/** 문이 열리고 인형이 바구니 쪽으로 나오는 시간(초) */
const TAKE_SECONDS = 1.5;
/** 동전이 들어간 뒤 기계 불이 다 켜지는 시간(초) */
const POWER_SECONDS = 0.8;
/** 손가락을 1px 끌 때 돌아가는 각도(라디안) */
const DRAG_ANGLE = 0.008;

/**
 * 버튼 입력을 모아 물리에 넘기고, 화면이 읽을 자세와 시점을 갖고 있다.
 * 매 화면마다 바뀌는 값이라 React state로 두지 않는다.
 */
export class ClawSession {
  readonly gripPower = DEFAULT_GRIP_POWER;
  previous: ClawSnapshot;
  current: ClawSnapshot;
  view: ViewAngles = VIEWS.front;
  private viewTarget: ViewAngles = VIEWS.front;
  /** 꺼내는 문에 다가간 정도(0~1) */
  doorFocus = 0;
  private isAtDoor = false;
  /** 문에서 인형을 꺼내는 진행(0~1). 꺼내는 중이 아니면 null */
  takeProgress: number | null = null;
  private takeSeconds = TAKE_SECONDS;
  private onTaken: () => void = () => {};
  /** 투입구로 가는 동전의 진행(0~1). 넣는 중이 아니면 null */
  coinProgress: number | null = null;
  /** 기계 불의 밝기(0~1). 동전을 넣으면 켜지고 판이 끝나면 꺼진다. */
  power = 0;
  /** 움직임 줄이기를 켠 사람에게는 전구가 흐르지 않게 한다. */
  hasCalmLights = false;
  private coinSeconds = COIN_SECONDS;
  private readonly rapier: RapierModule;
  private readonly onUpdate: (update: PlayUpdate) => void;
  private readonly onViewChange?: (view: ViewName | null) => void;
  private activeView: ViewName | null = 'front';
  private readonly stepper = new FixedStepper(STEP_SECONDS);
  private simulation: ClawSimulation;
  settings: PlaySettings;
  private coinsToInsert = 0;
  private layout = 0;
  /** 이번 판을 시작하기 전에 놓여 있던 인형 */
  private dollsBeforePlay: readonly DollPlacement[] = [];
  private stick = CENTERED;
  private turns = 0;
  private dropPressed = false;
  private frames = 0;
  private steps = 0;
  private stepMs = 0;

  constructor(
    rapier: RapierModule,
    onUpdate: (update: PlayUpdate) => void,
    onViewChange?: (view: ViewName | null) => void,
    settings: PlaySettings = DEFAULT_SETTINGS,
    /** 전에 하다가 남긴 인형. 없으면 새로 놓는다. */
    leftDolls?: readonly DollPlacement[]
  ) {
    this.rapier = rapier;
    this.onUpdate = onUpdate;
    this.onViewChange = onViewChange;
    this.settings = settings;
    this.simulation = this.createSimulation(leftDolls);
    this.current = this.simulation.snapshot();
    this.previous = this.current;
  }

  get remainingDolls(): number {
    return this.current.dolls.filter(doll => !doll.caught).length;
  }

  /**
   * 기계를 떠날 때 그대로 두고 갈 인형. 집게가 움직이는 중이면
   * 공중에 든 인형이 남지 않게 판을 시작하기 전 자리로 되돌린다.
   */
  leaveDolls(): DollPlacement[] {
    const { phase, dolls } = this.current;
    const isResting = phase === 'READY' || phase === 'RESULT';
    return dolls.flatMap(({ id, position, rotation, caught }, index) =>
      caught
        ? []
        : [
            isResting
              ? { id, position, rotation }
              : (this.dollsBeforePlay[index] ?? { id, position, rotation }),
          ]
    );
  }

  get selectedView(): ViewName | null {
    return this.activeView;
  }

  get machine(): MachineSpec {
    return MACHINES[this.settings.machine];
  }

  /** 꺼낼 인형이 있는 문을 가까이서 보고 있는지 */
  get isNearDoor(): boolean {
    return this.doorFocus > 0.5;
  }

  setStick(direction: StickDirection) {
    this.stick = direction;
  }

  /** 시계 방향이 양수. 한 번에 15도 돌린다. */
  turn(steps: number) {
    if (canAim(this.current.phase)) this.turns -= steps;
  }

  drop() {
    this.dropPressed = true;
  }

  /** 동전이 투입구에 다 들어가야 기계가 켜진다. */
  insertCoins(amount: number, immediate: boolean) {
    if (this.current.phase !== 'READY' || this.coinProgress !== null) return;
    this.showView('front', immediate);
    this.hasCalmLights = immediate;
    this.coinSeconds = immediate ? 0.01 : COIN_SECONDS;
    this.coinsToInsert = amount;
    this.coinProgress = 0;
  }

  /** 문을 열고 인형을 꺼낸다. 다 나오면 onTaken을 부르고 앞모습으로 돌아간다. */
  takeOut(immediate: boolean, onTaken: () => void) {
    if (this.takeProgress !== null) return;
    this.takeSeconds = immediate ? 0.01 : TAKE_SECONDS;
    this.takeProgress = 0;
    this.onTaken = () => {
      this.showView('front', immediate);
      onTaken();
    };
  }

  /** 미리 넣어 둔 동전으로 다음 판을 바로 시작한다. */
  startLoadedPlay(immediate: boolean) {
    if (this.current.phase !== 'READY' || this.coinProgress !== null) return;
    this.showView('front', immediate);
    this.startPlay();
  }

  /** 다음 동전을 기다린다. 기계가 비어 있어도 인형은 그대로 두니 restock을 부른다. */
  nextPlay() {
    this.simulation.nextPlay();
    this.publish();
  }

  /** 인형을 다시 놓는다. 인형 수가 그대로면 다른 배치를 쓴다. */
  restock(settings: PlaySettings = this.settings) {
    this.layout =
      settings.machine === this.settings.machine &&
      settings.dollCount === this.settings.dollCount
        ? (this.layout + 1) % PILES[settings.machine][settings.dollCount].length
        : 0;
    this.settings = settings;
    this.simulation.dispose();
    this.simulation = this.createSimulation();
    this.current = this.simulation.snapshot();
    this.previous = this.current;
  }

  showView(name: ViewName, immediate: boolean) {
    this.viewTarget = VIEWS[name];
    this.isAtDoor = name === 'door';
    this.setActiveView(name);
    if (!immediate) return;
    this.view = this.viewTarget;
    this.doorFocus = this.isAtDoor ? 1 : 0;
  }

  /** 끈 방향으로 기계가 따라 돈다. */
  dragView(deltaX: number, deltaY: number) {
    const next = clampView({
      angle: this.view.angle - deltaX * DRAG_ANGLE,
      tilt: this.view.tilt + deltaY * DRAG_ANGLE,
    });
    if (next.angle === this.view.angle && next.tilt === this.view.tilt) return;
    this.view = next;
    this.viewTarget = next;
    this.setActiveView(null);
  }

  private setActiveView(next: ViewName | null) {
    if (this.activeView === next) return;
    this.activeView = next;
    this.onViewChange?.(next);
  }

  /** 화면을 한 번 그리기 전에 부른다. */
  frame(elapsedSeconds: number) {
    this.frames += 1;
    const ratio = 1 - Math.exp(-VIEW_RESPONSE * Math.min(0.1, elapsedSeconds));
    const { angle, tilt } = this.view;
    this.view = {
      angle: angle + (this.viewTarget.angle - angle) * ratio,
      tilt: tilt + (this.viewTarget.tilt - tilt) * ratio,
    };

    this.doorFocus += ((this.isAtDoor ? 1 : 0) - this.doorFocus) * ratio;

    this.moveCoin(elapsedSeconds);
    this.movePrize(elapsedSeconds);
    const isOn = this.current.phase !== 'READY';
    const powerStep = elapsedSeconds / POWER_SECONDS;
    this.power = Math.min(
      1,
      Math.max(0, this.power + (isOn ? powerStep : -powerStep))
    );

    const count = this.stepper.advance(elapsedSeconds);
    for (let step = 0; step < count; step += 1) this.step();
  }

  /** 지난 물리 자세와 이번 자세 사이에서 그릴 위치(0~1) */
  get progress(): number {
    return this.stepper.progress;
  }

  /** 막대를 민 방향. 기계에 달린 막대를 같이 기울일 때 쓴다. */
  get push() {
    return toMachineDirection(this.stick, this.view.angle);
  }

  landingHeight(): number {
    return this.simulation.landingHeight();
  }

  /** 지난번 읽은 뒤의 화면 수와 물리 한 번의 평균 시간. 휴대폰 시험에 쓴다. */
  takeStats() {
    const stats = {
      frames: this.frames,
      stepMs: this.steps > 0 ? this.stepMs / this.steps : 0,
    };
    this.frames = 0;
    this.steps = 0;
    this.stepMs = 0;
    return stats;
  }

  dispose() {
    this.simulation.dispose();
  }

  private moveCoin(elapsedSeconds: number) {
    if (this.coinProgress === null) return;
    // 느린 화면에서도 동전이 갑자기 사라지지 않게 한 번에 조금씩만 옮긴다.
    this.coinProgress += Math.min(0.1, elapsedSeconds) / this.coinSeconds;
    if (this.coinProgress < 1) return;
    this.coinsToInsert -= 1;
    if (this.coinsToInsert > 0) {
      this.coinProgress = 0;
      if (this.coinSeconds === COIN_SECONDS)
        this.coinSeconds = NEXT_COIN_SECONDS;
      return;
    }
    this.coinProgress = null;
    this.startPlay();
  }

  private startPlay() {
    this.dollsBeforePlay = this.current.dolls.map(
      ({ id, position, rotation }) => ({ id, position, rotation })
    );
    this.simulation.insertCoin();
    this.publish();
  }

  private movePrize(elapsedSeconds: number) {
    if (this.takeProgress === null) return;
    this.takeProgress += Math.min(0.1, elapsedSeconds) / this.takeSeconds;
    if (this.takeProgress < 1) return;
    this.takeProgress = null;
    this.onTaken();
  }

  private createSimulation(
    dolls: readonly DollPlacement[] = PILES[this.settings.machine][
      this.settings.dollCount
    ][this.layout]
  ) {
    return new ClawSimulation(this.rapier, {
      machine: this.machine,
      dolls,
      sway: DIFFICULTIES[this.settings.difficulty].sway,
      gripPower: this.gripPower,
      aimSeconds: AIM_SECONDS,
    });
  }

  private step() {
    const startedAt = performance.now();
    this.simulation.step({
      ...toMachineDirection(this.stick, this.view.angle),
      turnSteps: this.turns,
      drop: this.dropPressed,
    });
    this.stepMs += performance.now() - startedAt;
    this.steps += 1;
    this.turns = 0;
    this.dropPressed = false;
    this.publish();
  }

  private publish() {
    const next = this.simulation.snapshot();
    const { phase, secondsLeft } = this.current;
    this.previous = this.current;
    this.current = next;
    if (next.phase === phase && next.secondsLeft === secondsLeft) return;
    if (!canAim(next.phase)) this.stick = CENTERED;
    this.onUpdate({
      phase: next.phase,
      secondsLeft: next.secondsLeft,
      missReason: next.missReason,
      remaining: next.dolls.filter(doll => !doll.caught).length,
      caught: next.caughtThisPlay.map(index => next.dolls[index].id),
    });
  }
}
