import Link from 'next/link';
import type { ReactNode } from 'react';
import {
  Accordion,
  AccordionContent,
  AccordionIndicator,
  AccordionItem,
  AccordionTrigger,
} from '@/shared/ui/accordion';
import { StepList } from '@/shared/ui/step-list';
import { MOVING_TRUCK_CALCULATOR_MANIFEST } from '../domain/manifest.ts';
import { TruckExample, TruckSizeComparison } from './TruckExample.tsx';

const HOW_TO_STEPS = MOVING_TRUCK_CALCULATOR_MANIFEST.howTo.map(step => ({
  id: step.name,
  title: step.name,
  description: step.text,
}));

export function MovingTruckGuide({
  calculatorLink,
}: {
  /** 비교 예시 끝에서 계산기로 올라가는 링크. */
  calculatorLink: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-10 break-keep">
      <TruckExample calculatorLink={calculatorLink} />
      <TruckSizeComparison />

      <section
        aria-labelledby="moving-truck-how-to"
        className="flex flex-col gap-4"
      >
        <h2 id="moving-truck-how-to" className="text-xl font-semibold">
          사용 방법
        </h2>
        <StepList steps={HOW_TO_STEPS} />
      </section>

      <section
        aria-labelledby="moving-truck-method"
        className="flex flex-col gap-4"
      >
        <h2 id="moving-truck-method" className="text-xl font-semibold">
          짐을 이렇게 배치해요
        </h2>
        <ul className="flex list-disc flex-col gap-2 pl-5 leading-relaxed">
          <li>
            짐을 포장한 크기의 네모난 상자로 봐요. 차량의 문을 지나고 적재함
            안에 들어가는지 확인한 뒤 서로 겹치지 않게 놓아요.
          </li>
          <li>
            무게는 차량마다 따로 확인해요. 무게를 모르는 짐이 있으면 미확인으로
            표시해요.
          </li>
          <li>
            짐 위에 다른 짐을 올릴 때는 아래 짐 하나가 바닥 전체를 받칠 때만
            쌓아요. 높이가 같은 박스 두 개에 걸쳐 놓는 방법은 계산하지 않아요.
            그래서 실제보다 큰 차량이 나올 수 있어요.
          </li>
          <li>
            정해진 순서로 몇 가지 배치를 시도해요. 여기서 남은 짐도 싣는 순서나
            방향을 바꾸면 들어갈 수 있어요.
          </li>
        </ul>
        <p className="text-sm leading-relaxed text-muted-foreground">
          3D 화면은 배치 예시예요. 실제로 짐을 싣는 순서나 고정하는 방법을
          나타내지 않아요.
        </p>
      </section>

      <section
        aria-labelledby="moving-truck-next"
        className="flex flex-col gap-3 rounded-lg border border-hairline-soft bg-card p-5"
      >
        <h2 id="moving-truck-next" className="text-xl font-semibold">
          이사 준비 이어가기
        </h2>
        <p className="leading-relaxed text-muted-foreground">
          잔금일부터 입주까지의 순서는 이사 준비 가이드에서 읽고, 우리 집 할
          일은 체크리스트에 적어 보세요.
        </p>
        <div className="flex flex-wrap gap-x-6">
          <Link
            href="/moving"
            className="inline-flex min-h-11 items-center font-medium underline underline-offset-4"
          >
            이사 준비 가이드 보기
          </Link>
          <Link
            href="/tools/move-in-planner/todo"
            className="inline-flex min-h-11 items-center font-medium underline underline-offset-4"
          >
            이사 체크리스트 보기
          </Link>
        </div>
      </section>

      <section
        aria-labelledby="moving-truck-faq"
        className="flex flex-col gap-4"
      >
        <h2 id="moving-truck-faq" className="text-xl font-semibold">
          자주 묻는 질문
        </h2>
        <Accordion type="single" className="flex w-full flex-col gap-3">
          {MOVING_TRUCK_CALCULATOR_MANIFEST.faq.map(item => (
            <AccordionItem
              key={item.question}
              value={item.question}
              className="rounded-lg border border-hairline-soft bg-card px-4 py-3"
            >
              <AccordionTrigger className="py-2 text-left font-medium hover:no-underline">
                <span className="flex-1 pr-4">{item.question}</span>
                <AccordionIndicator />
              </AccordionTrigger>
              <AccordionContent className="pt-2 pb-1 text-sm leading-relaxed text-muted-foreground">
                {item.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>
    </div>
  );
}
