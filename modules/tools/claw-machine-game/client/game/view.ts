/** door는 뽑은 인형이 나오는 문을 가까이서 본다. */
export type ViewName = 'front' | 'left' | 'right' | 'top' | 'door';

export interface ViewAngles {
  /** 정면에서 오른쪽으로 돌아간 각도(라디안) */
  angle: number;
  /** 내려다보는 각도(라디안) */
  tilt: number;
}

/** 옆면에서 기둥이 겹치지 않게 90도보다 조금 덜 돌린다. */
const SIDE_ANGLE = 1.35;
const MAX_ANGLE = Math.PI / 2;
const MIN_TILT = 0.05;
const MAX_TILT = 1.45;

export const VIEWS: Readonly<Record<ViewName, ViewAngles>> = {
  front: { angle: 0, tilt: 0.3 },
  left: { angle: -SIDE_ANGLE, tilt: 0.22 },
  right: { angle: SIDE_ANGLE, tilt: 0.22 },
  top: { angle: 0, tilt: MAX_TILT },
  door: { angle: -0.16, tilt: 0.16 },
};

export function clampView({ angle, tilt }: ViewAngles): ViewAngles {
  return {
    angle: Math.min(MAX_ANGLE, Math.max(-MAX_ANGLE, angle)),
    tilt: Math.min(MAX_TILT, Math.max(MIN_TILT, tilt)),
  };
}
