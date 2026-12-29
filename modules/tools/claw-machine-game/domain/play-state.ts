export type PlayPhase =
  | 'READY'
  | 'STARTING'
  | 'AIMING'
  | 'DESCENDING'
  | 'GRABBING'
  | 'ASCENDING'
  | 'RETURNING'
  | 'DROPPING'
  | 'RESULT';

export type PlayEvent =
  | 'COIN_INSERTED'
  | 'STARTED'
  | 'DROP_PRESSED'
  | 'TIME_OVER'
  | 'TOUCHED'
  | 'CLOSED'
  | 'REACHED_TOP'
  | 'REACHED_CHUTE'
  | 'SETTLED'
  | 'NEXT_PLAY';

const TRANSITIONS: Readonly<
  Record<PlayPhase, Partial<Record<PlayEvent, PlayPhase>>>
> = {
  // 동전을 넣기 전에는 막대도 버튼도 움직이지 않는다.
  READY: { COIN_INSERTED: 'STARTING' },
  // 불이 켜지고 집게가 한 번 움직이는 동안은 남은 시간을 세지 않는다.
  STARTING: { STARTED: 'AIMING' },
  AIMING: { DROP_PRESSED: 'DESCENDING', TIME_OVER: 'DESCENDING' },
  // 내려가는 중에 한 번 더 누르면 그 높이에서 멈추고 오므린다.
  DESCENDING: { DROP_PRESSED: 'GRABBING', TOUCHED: 'GRABBING' },
  GRABBING: { CLOSED: 'ASCENDING' },
  ASCENDING: { REACHED_TOP: 'RETURNING' },
  RETURNING: { REACHED_CHUTE: 'DROPPING' },
  DROPPING: { SETTLED: 'RESULT' },
  RESULT: { NEXT_PLAY: 'READY' },
};

/** 지금 상태에서 받을 수 없는 일은 무시하고 상태를 그대로 둔다. */
export function advancePhase(phase: PlayPhase, event: PlayEvent): PlayPhase {
  return TRANSITIONS[phase][event] ?? phase;
}

export function canAim(phase: PlayPhase): boolean {
  return phase === 'AIMING';
}

export function canPressDrop(phase: PlayPhase): boolean {
  return phase === 'AIMING' || phase === 'DESCENDING';
}
