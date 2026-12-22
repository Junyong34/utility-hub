import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  AccordionIndicator,
} from '@/shared/ui/accordion';
import { LOAN_CALCULATOR_MANIFEST } from '../public.ts';

const FAQ_DATA = LOAN_CALCULATOR_MANIFEST.faq ?? [];

export function LoanCalculatorFAQ() {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-bold">자주 묻는 질문</h2>
        <p className="text-sm text-muted-foreground mt-1">
          대출 계산기 사용 시 궁금한 점을 확인해보세요
        </p>
      </div>

      <Accordion type="single" className="w-full space-y-3">
        {FAQ_DATA.map((faq, index) => (
          <AccordionItem
            key={`${faq.question}-${index}`}
            value={`faq-${index + 1}`}
            className="rounded-lg border bg-card px-4 py-3 shadow-sm"
          >
            <AccordionTrigger className="text-left font-medium hover:no-underline py-2">
              <span className="flex-1 pr-4">{faq.question}</span>
              <AccordionIndicator />
            </AccordionTrigger>
            <AccordionContent className="text-sm text-muted-foreground whitespace-pre-line leading-relaxed pt-2 pb-1">
              {faq.answer}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
