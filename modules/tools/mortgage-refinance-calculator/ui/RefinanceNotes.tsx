import type { RefinanceInput } from '../public.ts';
import { formatWon } from './format.ts';

const CHECKS = [
  {
    title: '심사를 새로 받아요',
    text: '다른 은행으로 옮기면 소득과 부채를 다시 봐요. 이 계산은 심사 통과 여부를 알려 주지 않아요.',
  },
  {
    title: '남은 대출금만큼만 옮겨요',
    text: '온라인 갈아타기로는 대출금을 늘릴 수 없어요.',
  },
  {
    title: '금리 인하 요구가 먼저일 수 있어요',
    text: '승진하거나 소득이 늘었다면 지금 은행에 요구할 수 있고 수수료가 들지 않아요.',
  },
] as const;

/** 신청 전에 확인할 것과 결과가 무엇을 가정했는지 항상 펼쳐서 보여 준다. */
export function RefinanceNotes({
  input,
  isSwitchingCostEstimated,
}: {
  input: RefinanceInput;
  isSwitchingCostEstimated: boolean;
}) {
  const assumptions = [
    '두 금리가 비교하는 동안 그대로라고 봤어요. 변동금리이거나 기다리는 동안 새 금리가 바뀌면 결과도 달라져요.',
    '비용은 이자, 중도상환수수료, 새 대출 비용을 더한 값이고 갚은 원금은 넣지 않았어요.',
    ...(isSwitchingCostEstimated
      ? [
          `새 대출 비용 ${formatWon(input.switchingCostsWon)}은 인지세 절반, 국민주택채권, 근저당 말소비 5만원을 더한 추정값이에요.`,
        ]
      : []),
    ...(input.freeRepaymentPercent > 0
      ? [
          `전액을 갚을 때도 처음 대출금의 ${input.freeRepaymentPercent}%까지는 수수료를 빼 준다고 봤어요. 은행마다 다르고, 올해 먼저 갚은 원금이 있으면 한도가 줄어요.`,
        ]
      : []),
  ];

  return (
    <section className="flex min-w-0 flex-col gap-4">
      <h3 className="text-xl font-bold tracking-tight">신청 전에 확인할 것</h3>
      <ul className="flex flex-col gap-4">
        {CHECKS.map(({ title, text }) => (
          <li key={title} className="flex flex-col gap-0.5">
            <strong className="text-[15px] font-semibold">{title}</strong>
            <span className="text-sm leading-relaxed break-keep text-muted-foreground">
              {text}
            </span>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-1.5 text-sm leading-relaxed break-keep text-muted-foreground">
        {assumptions.map(text => (
          <p key={text}>{text}</p>
        ))}
      </div>
    </section>
  );
}
