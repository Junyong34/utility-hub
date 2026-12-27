import { ONLINE_SWITCHING_MONTHS, type RefinanceInput } from '../public.ts';
import { formatRatePercent, formatWon } from './format.ts';

/** 결과가 무엇을 가정했는지와 신청 전에 확인할 것을 항상 펼쳐서 보여 준다. */
export function RefinanceNotes({
  input,
  isCostEstimated,
}: {
  input: RefinanceInput;
  isCostEstimated: boolean;
}) {
  const groups = [
    {
      title: '이렇게 계산했어요',
      items: [
        `금리는 비교하는 동안 지금 대출 ${formatRatePercent(input.ratePercent)}, 새 대출 ${formatRatePercent(input.newRatePercent)}로 그대로예요. 변동금리이거나 기다리는 동안 새 금리가 바뀌면 결과도 달라져요.`,
        '비용은 이자, 중도상환수수료, 새 대출 비용을 더한 값이에요. 갚은 원금은 넣지 않았어요.',
        '새 대출도 남은 기간과 상환 방법을 그대로 두고 비교했어요.',
        ...(isCostEstimated
          ? [
              `새 대출 비용 ${formatWon(input.switchingCostsWon)}은 추정값이에요. 인지세 절반, 국민주택채권(대출금의 120%로 근저당을 설정한다고 가정), 기존 근저당 말소비 5만원을 더했어요.`,
            ]
          : []),
        '해마다 일부 금액의 수수료를 면제하는 은행도 있어요. 이 면제는 넣지 않아 수수료가 실제보다 많게 나올 수 있어요.',
      ],
    },
    {
      title: '신청 전에 확인해 주세요',
      items: [
        `온라인 갈아타기는 대출받은 지 ${ONLINE_SWITCHING_MONTHS}개월이 지나야 하고, 남은 대출금과 같은 금액만 옮길 수 있어요.`,
        '새 대출은 은행이 소득과 다른 빚을 다시 심사해요. 이 계산은 심사 통과 여부나 대출 한도를 알려 주지 않아요.',
        '소득이 늘거나 신용점수가 올랐다면 지금 은행에 금리 인하를 먼저 요구해 볼 수 있어요. 중도상환수수료가 들지 않아요.',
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
