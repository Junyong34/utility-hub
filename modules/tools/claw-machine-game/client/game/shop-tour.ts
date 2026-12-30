import { FIRST_STOP, neighborStop, type ShopStop } from '../../domain/shop.ts';
import { nearestStop, placeOf } from './shop-layout.ts';

/** 문 앞에서 기계 앞까지 걸어 들어가는 시간(초) */
const ENTER_SECONDS = 2.8;
/** 고른 기계로 다가가는 시간(초) */
const APPROACH_SECONDS = 0.55;
/** 걸어가는 동안 문이 열리는 구간 */
const DOOR_FROM = 0.16;
const DOOR_TO = 0.46;
/** 1초에 목표와의 차이를 이만큼 줄인다. */
const MOVE_RESPONSE = 7;
/** 이만큼 끌면 옆 기계로 넘어간다(게임 단위). */
const SWIPE_DISTANCE = 1.4;

function ease(ratio: number): number {
  return ratio * ratio * (3 - 2 * ratio);
}

/**
 * 가게 안에서 서 있는 자리. 매 화면마다 바뀌어 React state로 두지 않는다.
 * 앞에 선 곳이 바뀌거나 다 들어왔을 때만 알린다.
 */
export class ShopTour {
  x: number;
  private stop: ShopStop;
  private entering: number;
  private approaching = 0;
  private onApproached: (() => void) | null = null;
  private dragFrom: number | null = null;
  private readonly onStop: (stop: ShopStop) => void;
  private readonly onEntered: () => void;

  constructor({
    stop = FIRST_STOP,
    startsOutside,
    onStop,
    onEntered,
  }: {
    stop?: ShopStop;
    /** 문 앞에서 시작할지, 이미 가게 안에 있는지 */
    startsOutside: boolean;
    onStop: (stop: ShopStop) => void;
    onEntered: () => void;
  }) {
    this.stop = stop;
    this.x = startsOutside ? 0 : placeOf(stop).x;
    this.entering = startsOutside ? 0 : 1;
    this.onStop = onStop;
    this.onEntered = onEntered;
  }

  get isInside(): boolean {
    return this.entering >= 1;
  }

  /** 문 앞(0)에서 기계 앞(1)까지 온 정도 */
  get walked(): number {
    return ease(this.entering);
  }

  /** 문이 열린 정도(0~1) */
  get doorOpen(): number {
    const ratio = (this.entering - DOOR_FROM) / (DOOR_TO - DOOR_FROM);
    return ease(Math.min(1, Math.max(0, ratio)));
  }

  /** 고른 기계로 다가간 정도(0~1) */
  get approached(): number {
    return ease(this.approaching);
  }

  skipEntrance() {
    if (this.isInside) return;
    this.entering = 1;
    this.onEntered();
  }

  goTo(stop: ShopStop, immediate: boolean) {
    if (!this.isInside || this.onApproached) return;
    if (immediate) this.x = placeOf(stop).x;
    if (stop === this.stop) return;
    this.stop = stop;
    this.onStop(stop);
  }

  /** 기계 앞으로 다가간 뒤에 게임을 연다. */
  approach(immediate: boolean, onApproached: () => void) {
    if (!this.isInside || this.onApproached) return;
    this.dragFrom = null;
    if (immediate) {
      onApproached();
      return;
    }
    this.onApproached = onApproached;
  }

  /** 손가락을 따라 옆으로 움직인다. */
  drag(distance: number) {
    if (!this.isInside || this.onApproached) return;
    this.dragFrom ??= this.x;
    this.x -= distance;
  }

  /** 손을 떼면 가까운 기계 앞에 선다. 조금만 끌어도 끈 쪽으로 한 대 넘어간다. */
  release() {
    if (this.dragFrom === null) return;
    const moved = this.x - this.dragFrom;
    this.dragFrom = null;
    const nearest = nearestStop(this.x);
    this.goTo(
      nearest === this.stop && Math.abs(moved) > SWIPE_DISTANCE
        ? neighborStop(this.stop, moved > 0 ? 1 : -1)
        : nearest,
      false
    );
  }

  /** 화면을 한 번 그리기 전에 부른다. */
  frame(elapsedSeconds: number) {
    // 처음 그릴 때 화면이 잠깐 멈춰도 문 여는 장면을 건너뛰지 않는다.
    const elapsed = Math.min(0.1, elapsedSeconds);
    if (this.entering < 1) {
      this.entering = Math.min(1, this.entering + elapsed / ENTER_SECONDS);
      if (this.entering === 1) this.onEntered();
    }
    if (this.isInside && this.dragFrom === null)
      this.x +=
        (placeOf(this.stop).x - this.x) *
        (1 - Math.exp(-MOVE_RESPONSE * elapsed));
    if (!this.onApproached) return;
    // 느린 휴대폰에서도 누른 뒤 오래 기다리지 않게 한다.
    this.approaching = Math.min(
      1,
      this.approaching + Math.min(0.25, elapsedSeconds) / APPROACH_SECONDS
    );
    if (this.approaching < 1) return;
    const done = this.onApproached;
    this.onApproached = null;
    done();
  }
}
