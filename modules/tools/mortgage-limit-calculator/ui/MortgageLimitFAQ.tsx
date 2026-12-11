import {
  Accordion,
  AccordionContent,
  AccordionIndicator,
  AccordionItem,
  AccordionTrigger,
} from '@/shared/ui/accordion';
import { MORTGAGE_LIMIT_CALCULATOR_MANIFEST } from '../public.ts';

const FAQ_DATA = MORTGAGE_LIMIT_CALCULATOR_MANIFEST.faq ?? [];

export function MortgageLimitFAQ() {
  return (
    <section aria-labelledby="mortgage-limit-faq-title" className="space-y-4">
      <div>
        <h2 id="mortgage-limit-faq-title" className="text-xl font-bold">
          자주 묻는 질문
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          주택담보대출 한도 계산 기준과 자주 나오는 상황을 숫자로 정리했습니다.
        </p>
      </div>

      <Accordion type="single" className="w-full space-y-3">
        {FAQ_DATA.map((faq, index) => (
          <AccordionItem
            key={faq.question}
            value={`faq-${index + 1}`}
            className="rounded-lg border bg-card px-4 py-3 shadow-sm"
          >
            <AccordionTrigger className="py-2 text-left font-medium hover:no-underline">
              <span className="flex-1 pr-4">{faq.question}</span>
              <AccordionIndicator />
            </AccordionTrigger>
            <AccordionContent className="whitespace-pre-line pt-2 pb-1 text-sm leading-relaxed text-muted-foreground">
              {faq.answer}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
