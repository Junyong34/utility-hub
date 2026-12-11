import {
  Accordion,
  AccordionContent,
  AccordionIndicator,
  AccordionItem,
  AccordionTrigger,
} from '@/shared/ui/accordion';
import { BROKERAGE_FEE_CALCULATOR_MANIFEST } from '../public.ts';

const FAQ_DATA = BROKERAGE_FEE_CALCULATOR_MANIFEST.faq ?? [];

export function BrokerageFeeFAQ() {
  return (
    <section aria-labelledby="brokerage-fee-faq-title" className="space-y-4">
      <div>
        <h2 id="brokerage-fee-faq-title" className="text-xl font-bold">
          자주 묻는 질문
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          매매·전세·월세 중개보수 상한과 부가세, 협의 기준을 숫자로
          정리했습니다.
        </p>
      </div>

      <Accordion type="single" className="w-full space-y-3">
        {FAQ_DATA.map((item, index) => (
          <AccordionItem
            key={item.question}
            value={`faq-${index + 1}`}
            className="rounded-lg border bg-card px-4 py-3 shadow-sm"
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
  );
}
