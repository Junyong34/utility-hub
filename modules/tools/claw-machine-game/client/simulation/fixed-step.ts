/** 느린 화면에서 밀린 시간을 한꺼번에 계산하다 더 느려지지 않게 막는다. */
const MAX_STEPS_PER_FRAME = 5;

/** 화면이 그려지는 간격과 상관없이 물리를 같은 속도로 진행한다. */
export class FixedStepper {
  private leftover = 0;
  private readonly stepSeconds: number;

  constructor(stepSeconds: number) {
    this.stepSeconds = stepSeconds;
  }

  /**
   * 지난 화면 뒤로 흐른 시간만큼 진행할 물리 횟수.
   * 탭을 떠났다 돌아온 시간처럼 너무 긴 시간은 버린다.
   */
  advance(elapsedSeconds: number): number {
    this.leftover += Math.max(0, elapsedSeconds);
    const steps = Math.floor(this.leftover / this.stepSeconds + 1e-9);
    if (steps > MAX_STEPS_PER_FRAME) {
      this.leftover = 0;
      return MAX_STEPS_PER_FRAME;
    }
    this.leftover = Math.max(0, this.leftover - steps * this.stepSeconds);
    return steps;
  }

  /** 마지막 물리와 그다음 물리 사이에서 지금이 어디쯤인지(0~1) */
  get progress(): number {
    return Math.min(1, this.leftover / this.stepSeconds);
  }
}
