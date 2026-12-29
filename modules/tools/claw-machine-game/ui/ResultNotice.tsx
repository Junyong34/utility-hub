export interface PlayResult {
  /** 뽑은 인형 이름. 놓쳤으면 빈 배열 */
  names: string[];
}

/** 떴다가 저절로 사라지는 알림. 화면 낭독기에도 읽힌다. */
export function ResultNotice({ result }: { result: PlayResult | null }) {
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
              : '이번에는 놓쳤어요'}
          </strong>
          <span className="text-sm">
            {result.names.length > 0
              ? '남은 인형도 뽑아 보세요'
              : '시점을 돌려 고리 위치를 확인해 보세요'}
          </span>
        </p>
      ) : null}
    </div>
  );
}
