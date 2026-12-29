/** 물리 기록만으로 구분할 수 있는 실패 이유 */
export type MissReason =
  | 'missed'
  | 'one-sided'
  | 'blocked'
  | 'slipped'
  | 'dropped';

export interface GrabRecord {
  /** 다 오므렸을 때 닿은 인형마다 몇 개의 발이 닿았는지 */
  touches: number[];
  /** 옮기는 동안 인형이 한 번이라도 들렸는지 */
  lifted: boolean;
}

export function explainMiss({ touches, lifted }: GrabRecord): MissReason {
  if (lifted) return 'dropped';
  if (touches.length === 0) return 'missed';
  if (touches.length > 1) return 'blocked';
  return touches[0] === 1 ? 'one-sided' : 'slipped';
}

/** 다음 판에 무엇을 바꿔야 하는지까지 알려 준다. */
export const MISS_MESSAGES: Readonly<
  Record<MissReason, { title: string; tip: string }>
> = {
  missed: {
    title: '인형에 닿지 않았어요',
    tip: '시점을 돌려 고리 위치를 확인해 보세요',
  },
  'one-sided': {
    title: '발 하나만 걸렸어요',
    tip: '인형 가운데로 조금 더 옮겨 보세요',
  },
  blocked: {
    title: '옆 인형에 막혔어요',
    tip: '집게를 돌려 발이 들어갈 틈을 맞춰 보세요',
  },
  slipped: {
    title: '잡았지만 미끄러졌어요',
    tip: '더 두꺼운 곳을 감싸게 내려 보세요',
  },
  dropped: {
    title: '옮기다 떨어졌어요',
    tip: '인형의 무게중심 바로 위를 노려 보세요',
  },
};
