import { MISS_MESSAGES, type MissReason } from '../domain/miss-reason.ts';

export interface PlayResult {
  /** 뽑은 인형 이름. 놓쳤으면 빈 배열 */
  names: string[];
  missReason: MissReason | null;
}

/** 떴다가 저절로 사라지는 알림. 화면 낭독기에도 읽힌다. */
export function ResultNotice({ result }: { result: PlayResult | null }) {
  const miss = MISS_MESSAGES[result?.missReason ?? 'missed'];
  return (
    <div
      role="status"
      className="pointer-events-none absolute inset-x-0 top-4 flex justify-center px-6"
    >
      {result ? (
        <p className="rounded-2xl bg-[#211712] px-5 py-3 text-center text-[#fffaf0]">
          <strong className="block text-lg">
            {result.names.length > 0
              ? `${result.names.join(', ')} 뽑기 성공!`
              : miss.title}
          </strong>
          <span className="text-sm">
            {result.names.length > 0 ? '남은 인형도 뽑아 보세요' : miss.tip}
          </span>
        </p>
      ) : null}
    </div>
  );
}
