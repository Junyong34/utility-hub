import {
  DEFAULT_RATE_BASIS,
  REPAIR_GROWTH_PERCENT,
  TAX_BASIS_YEAR,
  type JeonseVsPurchaseInput,
} from '../public.ts';

/** 결과가 무엇을 가정했고 무엇을 뺐는지 항상 펼쳐서 보여 준다. */
export function ComparisonAssumptionNotes({
  input,
}: {
  input: JeonseVsPurchaseInput;
}) {
  const { assumptions, mortgageRatePercent } = input;
  const usesDefaultRates =
    mortgageRatePercent === DEFAULT_RATE_BASIS.mortgagePercent &&
    assumptions.jeonseLoanRatePercent === DEFAULT_RATE_BASIS.jeonseLoanPercent;
  const groups = [
    {
      title: '이렇게 가정했어요',
      items: [
        '두 경우 모두 같은 현금으로 시작하고, 모자란 만큼만 빌려요.',
        `매달 같은 돈을 쓰고, 덜 드는 쪽은 차액을 연 ${assumptions.savingsRatePercent}%로 저축해요. 실제로 저축하지 않으면 결과가 달라져요.`,
        `보유세와 양도세는 ${TAX_BASIS_YEAR}년 기준이 계속 이어진다고 봐요. 1세대 1주택이고 산 날부터 계속 살아요.`,
        `금리는 끝까지 주담대 연 ${mortgageRatePercent}%, 전세대출 연 ${assumptions.jeonseLoanRatePercent}%예요.${
          usesDefaultRates
            ? ` ${DEFAULT_RATE_BASIS.month} 은행 신규 대출 평균(한국은행 발표, 언론 보도로 확인)이에요.`
            : ''
        }`,
        `전세 보증금은 2년마다 ${assumptions.depositGrowthPercent}% 올라요. 새 집으로 옮기면 더 오를 수 있어요.`,
        `수선비는 매매가의 ${assumptions.repairPercent}%에서 시작해 해마다 ${REPAIR_GROWTH_PERCENT}%씩 늘어요. 늘어나는 비율은 근거 자료 없이 정한 값이에요.`,
        '전용면적 85㎡ 이하 아파트이고, 주담대는 30년 원리금균등으로 갚아요.',
      ],
    },
    {
      title: '계산에 넣지 않았어요',
      items: [
        '소득에 따른 대출 한도(DSR)와 심사 결과',
        '연말정산 공제, 중도상환수수료, 대출 보증료',
        '이사비, 인테리어, 관리비처럼 어느 쪽이든 들거나 집마다 다른 돈',
        '전세 보증금을 돌려받지 못할 위험과 집이 바로 팔리지 않을 위험',
      ],
    },
  ];

  return (
    <div className="grid min-w-0 gap-6 lg:grid-cols-2">
      {groups.map(({ title, items }) => (
        <div key={title} className="flex min-w-0 flex-col gap-2">
          <h3 className="text-base font-semibold">{title}</h3>
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed break-keep">
            {items.map(item => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
