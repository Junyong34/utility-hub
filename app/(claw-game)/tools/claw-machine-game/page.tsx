import type { Metadata } from 'next';

import { JsonLdMultiple } from '@/components/seo';
import {
  createManifestMetadata,
  createManifestStructuredDataArray,
} from '@/modules/tools/catalog/server';
import { ClawMachineGame } from '@/modules/tools/claw-machine-game/client';
import { CLAW_MACHINE_GAME_MANIFEST } from '@/modules/tools/claw-machine-game/public';

// 공개 단계 전까지 검색과 도구 목록에 노출하지 않는다. 공개할 때 robots를 지운다.
export const metadata: Metadata = {
  ...createManifestMetadata(CLAW_MACHINE_GAME_MANIFEST),
  robots: {
    index: false,
    follow: false,
    googleBot: { index: false, follow: false },
  },
};

const AIM_TIPS = [
  {
    title: '맨 위에 있는 인형부터 노리세요',
    text: '다른 인형에 깔려 있으면 발이 옆 인형에 먼저 닿아 막힙니다.',
  },
  {
    title: '위에서 가운데를, 옆에서 높이를 보세요',
    text: '앞에서만 보면 앞뒤 거리를 잘못 재기 쉽습니다. 내리기 전에 시점을 한 번 바꿔 보세요.',
  },
  {
    title: '인형이 붙어 있으면 각도부터 맞추세요',
    text: '가운데를 맞춰도 발이 옆 인형 위에 얹히면 들리지 않습니다. 발이 들어갈 틈을 찾아 돌리세요.',
  },
  {
    title: '집게가 멈춘 다음 내리세요',
    text: '난이도가 보통이나 어려움이면 집게가 흔들립니다. 흔들리는 채로 내리면 고리에서 벗어난 곳에 닿습니다.',
  },
  {
    title: '똑바로는 안 잡히는 인형은 흔들어서 노리세요',
    text: '막대를 좌우나 앞뒤로 0.5초쯤마다 반대로 밀면 집게가 크게 흔들립니다. 집게가 노리는 쪽으로 움직이기 시작할 때 내리면 그쪽으로 기운 채 내려가 비스듬히 잡습니다. 맞추기 어려우니, 똑바로 닿는 인형은 똑바로 내리는 편이 낫습니다.',
  },
];

export default function ClawMachineGamePage() {
  const { name, howTo, faq } = CLAW_MACHINE_GAME_MANIFEST;

  return (
    <main className="mx-auto max-w-md break-keep px-6 pb-16 pt-6">
      <JsonLdMultiple
        data={createManifestStructuredDataArray(CLAW_MACHINE_GAME_MANIFEST)}
      />
      <a href="/tools" className="inline-flex h-11 items-center font-bold">
        도구 목록
      </a>
      <h1 className="mt-6 text-4xl font-bold">{name}</h1>
      <p className="mt-3 text-lg">
        설치 없이 바로 하는 무료 3D 인형뽑기예요. 뽑기방에 가기 전에 조준을
        연습해 보세요. 아직 만들고 있는 시제품입니다.
      </p>
      <ClawMachineGame />

      <h2 className="mt-14 text-2xl font-bold">하는 방법</h2>
      <ol className="mt-4 list-decimal space-y-3 pl-5">
        {howTo.map(step => (
          <li key={step.name}>
            <strong>{step.name}</strong>
            <p>{step.text}</p>
          </li>
        ))}
      </ol>

      <h2 className="mt-14 text-2xl font-bold">잘 뽑는 요령</h2>
      <ul className="mt-4 space-y-4">
        {AIM_TIPS.map(tip => (
          <li key={tip.title}>
            <strong>{tip.title}</strong>
            <p>{tip.text}</p>
          </li>
        ))}
      </ul>

      <h2 className="mt-14 text-2xl font-bold">자주 묻는 질문</h2>
      <dl className="mt-4 space-y-5">
        {faq.map(({ question, answer }) => (
          <div key={question}>
            <dt className="font-bold">{question}</dt>
            <dd className="mt-1">{answer}</dd>
          </div>
        ))}
      </dl>
    </main>
  );
}
