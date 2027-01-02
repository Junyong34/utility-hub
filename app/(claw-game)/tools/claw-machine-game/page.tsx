import type { Metadata } from 'next';
import Image from 'next/image';

import { JsonLdMultiple } from '@/components/seo';
import { listToolNavigationItems } from '@/modules/tools/catalog/public';
import {
  createManifestMetadata,
  createManifestStructuredDataArray,
} from '@/modules/tools/catalog/server';
import { ClawMachineGame } from '@/modules/tools/claw-machine-game/client';
import {
  CLAW_MACHINE_GAME_MANIFEST,
  DOLL_IDS,
  MACHINES,
  MACHINE_IDS,
} from '@/modules/tools/claw-machine-game/public';

export const metadata: Metadata = createManifestMetadata(
  CLAW_MACHINE_GAME_MANIFEST
);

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
  const { name, howTo, faq, ogImage, relatedTools } =
    CLAW_MACHINE_GAME_MANIFEST;
  const otherTools = listToolNavigationItems().filter(tool =>
    relatedTools.some(id => id === tool.id)
  );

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
        골목에서 발견한 젠토뽑기 가게예요. 조이스틱으로 집게를 움직이는 3D
        크레인 게임을 설치 없이 무료로 해 보세요.
      </p>
      <ClawMachineGame />

      <h2 className="mt-14 text-2xl font-bold">
        뽑기 기계 {MACHINE_IDS.length}대와 인형 {DOLL_IDS.length}종
      </h2>
      <Image
        src={ogImage}
        alt="인형뽑기 게임의 가게 안. 공룡과 동물, 말랑콩, 간식 인형이 든 3D 뽑기 기계가 나란히 있다."
        width={1200}
        height={630}
        unoptimized
        className="mt-4 h-auto w-full rounded-3xl"
      />
      <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-6">
        {MACHINE_IDS.map(id => (
          <li key={id}>
            <Image
              src={`/images/claw-machine-game/machines/${id}.webp`}
              alt={`${MACHINES[id].name} 기계`}
              width={334}
              height={400}
              unoptimized
              className="h-40 w-full object-contain"
            />
            <h3 className="mt-2 font-bold">{MACHINES[id].name}</h3>
            <p>{MACHINES[id].summary}</p>
          </li>
        ))}
      </ul>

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

      <h2 className="mt-14 text-2xl font-bold">다른 도구도 해 보세요</h2>
      <ul className="mt-2">
        {otherTools.map(tool => (
          <li key={tool.id}>
            <a
              href={tool.href}
              className="inline-flex min-h-11 items-center font-bold underline underline-offset-4"
            >
              {tool.name}
            </a>
          </li>
        ))}
      </ul>
    </main>
  );
}
