/** 흔들리는 집게가 제자리로 돌아오는 힘과 잦아드는 정도 */
const SPRING = 0.012;
const DAMPING = 0.03;
/** 레일의 속도가 바뀔 때 집게가 뒤처지는 비율 */
const LAG = 2.5;
/** 막대를 일부러 흔드는 동안에는 난이도와 상관없이 이만큼은 흔들린다. */
const ROCKING_STRENGTH = 0.5;
/** 흔들다가 내린 집게는 날아가던 쪽으로 기운 채 내려간다. 되돌아오는 힘을 거의 뺀다. */
const DROPPING_SPRING = 0.05;
/** 들어 올릴 때는 인형이 떨어지지 않게 곧바로 잦아든다. */
const LIFTING_DAMPING = 0.1;
/** 집게가 레일 바로 아래에서 벗어나는 가장 먼 거리 */
const MAX_REACH = 1.4;
/** 반대로 미는 간격이 이 시간(단계) 안이면 흔드는 것으로 본다. */
const MAX_REVERSAL_GAP = 45;
/** 왼쪽, 오른쪽, 왼쪽처럼 두 번 방향을 바꾸면 흔들기가 시작된다. */
const REVERSALS_TO_ROCK = 2;
const MIN_ROCKING_SPEED = 0.025;

const AXES = ['x', 'z'] as const;
type Axis = (typeof AXES)[number];
export type Flat = Record<Axis, number>;

export type SwingMode = 'free' | 'dropping' | 'gripping' | 'lifting';

/** 한 방향으로 되풀이해 미는지 센다. */
class RockingDetector {
  private side = 0;
  private steps = 0;
  private reversals = 0;

  /** 이번 단계의 레일 속도를 넣으면 흔드는 중인지 알려 준다. */
  read(speed: number): boolean {
    this.steps += 1;
    if (this.steps > MAX_REVERSAL_GAP) this.reversals = 0;
    if (Math.abs(speed) >= MIN_ROCKING_SPEED) {
      const side = Math.sign(speed);
      if (side !== this.side) {
        const isQuick = this.steps <= MAX_REVERSAL_GAP;
        this.reversals = isQuick && this.side !== 0 ? this.reversals + 1 : 0;
        this.side = side;
        this.steps = 0;
      }
    }
    return this.reversals >= REVERSALS_TO_ROCK;
  }
}

/** 레일에 줄로 매달린 집게. 레일이 빨라지거나 멈추면 뒤처졌다가 흔들린다. */
export class Swing {
  readonly offset: Flat = { x: 0, z: 0 };
  isRocking = false;
  private readonly speed: Flat = { x: 0, z: 0 };
  private readonly detectors = {
    x: new RockingDetector(),
    z: new RockingDetector(),
  };
  private lastRail: Flat;
  private lastSpeed: Flat = { x: 0, z: 0 };
  private readonly strength: number;
  /** 유리에 부딪히지 않게 집게 중심이 갈 수 있는 끝 */
  private readonly limit: Flat;

  constructor(strength: number, limit: Flat, rail: Flat) {
    this.strength = strength;
    this.limit = limit;
    this.lastRail = { x: rail.x, z: rail.z };
  }

  /** ropeRatio는 조준할 때의 줄 길이를 지금 길이로 나눈 값. 줄이 길수록 느리게 흔들린다. */
  step(rail: Flat, ropeRatio: number, mode: SwingMode) {
    const speed = {
      x: rail.x - this.lastRail.x,
      z: rail.z - this.lastRail.z,
    };
    if (mode === 'free') {
      const isRockingX = this.detectors.x.read(speed.x);
      const isRockingZ = this.detectors.z.read(speed.z);
      this.isRocking = isRockingX || isRockingZ;
    }
    if (mode !== 'gripping' || !this.isRocking)
      for (const axis of AXES)
        this.move(axis, rail[axis], speed[axis], ropeRatio, mode);
    this.lastRail = { x: rail.x, z: rail.z };
    this.lastSpeed = speed;
  }

  private move(
    axis: Axis,
    rail: number,
    railSpeed: number,
    ropeRatio: number,
    mode: SwingMode
  ) {
    const { offset, speed, isRocking } = this;
    const strength = isRocking
      ? Math.max(this.strength, ROCKING_STRENGTH)
      : this.strength;
    const damping = !isRocking
      ? DAMPING
      : mode === 'lifting'
        ? LIFTING_DAMPING
        : DAMPING;
    const spring =
      isRocking && mode === 'dropping' ? SPRING * DROPPING_SPRING : SPRING;
    speed[axis] +=
      -offset[axis] * spring * ropeRatio -
      speed[axis] * damping -
      (railSpeed - this.lastSpeed[axis]) * strength * LAG;
    offset[axis] += speed[axis];

    const low = Math.max(-MAX_REACH, -this.limit[axis] - rail);
    const high = Math.min(MAX_REACH, this.limit[axis] - rail);
    const limited = Math.min(high, Math.max(low, offset[axis]));
    if (limited === offset[axis]) return;
    offset[axis] = limited;
    speed[axis] = 0;
  }
}
