import Image from 'next/image';

import { cn } from '@/shared/ui/class-names';

/**
 * 심볼 이미지가 있는 은행(금융회사 코드). 파일은 public/images/banks/<코드>.png이다.
 * 각 은행 공식 사이트의 아이콘·로고에서 가져왔고 상표권은 각 은행에 있다.
 * 코드를 여기서 빼면 그 은행은 글자 마크로 보인다.
 */
const BANKS_WITH_SYMBOL: ReadonlySet<string> = new Set([
  '0010001', // 우리
  '0010002', // SC제일
  '0010016', // iM
  '0010017', // 부산
  '0010019', // 광주
  '0010022', // 전북
  '0010024', // 경남
  '0010026', // 기업
  '0010030', // 산업
  '0010927', // 국민
  '0011625', // 신한
  '0013175', // 농협
  '0013909', // 하나
  '0014674', // 케이
  '0014807', // 수협
  '0015130', // 카카오
  '0017801', // 토스
]);

const SIZE = 28;

export interface BankMarkProps {
  bankCode: string;
  bankName: string;
  className?: string;
}

/** 은행명 옆에 두는 장식용 심볼. 은행명은 항상 글자로 함께 보여준다. */
export function BankMark({ bankCode, bankName, className }: BankMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        // 로고 색이 다크 모드에서도 보이도록 바탕은 늘 밝게 둔다.
        'inline-flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-on-dark text-[11px] font-bold text-[#211712] ring-1 ring-hairline',
        className
      )}
    >
      {BANKS_WITH_SYMBOL.has(bankCode) ? (
        <Image
          src={`/images/banks/${bankCode}.png`}
          alt=""
          width={SIZE}
          height={SIZE}
          unoptimized
        />
      ) : (
        bankName.slice(0, 2)
      )}
    </span>
  );
}
