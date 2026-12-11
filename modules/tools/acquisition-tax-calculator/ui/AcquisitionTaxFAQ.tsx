import {
  Accordion,
  AccordionContent,
  AccordionIndicator,
  AccordionItem,
  AccordionTrigger,
} from '@/shared/ui/accordion';
import { ACQUISITION_TAX_CALCULATOR_MANIFEST } from '../public.ts';

const FAQ_DATA = ACQUISITION_TAX_CALCULATOR_MANIFEST.faq ?? [];

export function AcquisitionTaxFAQ() {
  return (
    <section aria-labelledby="acquisition-tax-faq-title" className="space-y-4">
      <div>
        <h2 id="acquisition-tax-faq-title" className="text-xl font-bold">
          자주 묻는 질문
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          주택 취득세 세율, 생애최초 감면, 농어촌특별세, 일시적 2주택과 신고
          기한을 숫자로 정리했습니다.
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
