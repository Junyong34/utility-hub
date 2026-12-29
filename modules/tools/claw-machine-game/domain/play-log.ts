import { DIFFICULTIES } from './difficulty.ts';
import { MACHINES } from './machines.ts';
import { MISS_MESSAGES, type MissReason } from './miss-reason.ts';
import type { PlaySettings } from './play-settings.ts';

/** 한 판의 기록. 사람 시험에서 어디서 막히는지 보는 데만 쓴다. */
export interface PlayRecord extends Pick<
  PlaySettings,
  'machine' | 'dollCount' | 'difficulty'
> {
  /** 뽑은 인형 이름. 놓쳤으면 빈 배열 */
  names: string[];
  missReason: MissReason | null;
  /** 조준에 쓴 시간(초) */
  aimedSeconds: number;
}

export function countCaughtPlays(records: readonly PlayRecord[]): number {
  return records.filter(({ names }) => names.length > 0).length;
}

/** 메신저에 붙여 넣기 좋은 줄글. 이름이나 기기 정보는 넣지 않는다. */
export function formatPlayLog(records: readonly PlayRecord[]): string {
  const rows = records.map(
    (
      { machine, dollCount, difficulty, names, missReason, aimedSeconds },
      index
    ) => {
      const result =
        names.length > 0
          ? `성공(${names.join(', ')})`
          : missReason
            ? MISS_MESSAGES[missReason].title
            : '놓침';
      return `${index + 1}판 ${MACHINES[machine].name} ${DIFFICULTIES[difficulty].name} 인형 ${dollCount}개 ${aimedSeconds}초 ${result}`;
    }
  );
  return [
    `인형뽑기 시험: ${records.length}판 중 ${countCaughtPlays(records)}판 성공`,
    ...rows,
  ].join('\n');
}
