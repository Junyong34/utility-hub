import type { Metadata } from 'next';

import { ClawMachineGame } from '@/modules/tools/claw-machine-game/client';

// 공개 준비 단계 전까지 검색과 도구 목록에 노출하지 않는다.
export const metadata: Metadata = {
  title: '인형뽑기 시제품 | Zento',
  description: '직접 주소로만 들어오는 인형뽑기 게임 시제품입니다.',
  robots: {
    index: false,
    follow: false,
    googleBot: { index: false, follow: false },
  },
};

export default function ClawMachineGamePage() {
  return (
    <main className="mx-auto max-w-md break-keep px-6 pb-12 pt-6">
      <a href="/tools" className="inline-flex h-11 items-center font-bold">
        도구 목록
      </a>
      <h1 className="mt-6 text-4xl font-bold">인형뽑기</h1>
      <p className="mt-3 text-lg">
        확률 없이 조준과 각도로 뽑는 게임이에요. 지금은 회색 모형으로 손맛만
        확인하는 시제품입니다.
      </p>
      <ClawMachineGame />
      <h2 className="mt-10 text-xl font-bold">조작 방법</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5">
        <li>동전을 넣고 막대로 집게를 옮겨요.</li>
        <li>집게를 돌려 발이 들어갈 틈을 맞춰요.</li>
        <li>내리기를 누르고, 한 번 더 누르면 그 높이에서 잡아요.</li>
        <li>키보드는 방향키로 옮기고, Q와 E로 돌리고, 스페이스로 내려요.</li>
      </ul>
    </main>
  );
}
