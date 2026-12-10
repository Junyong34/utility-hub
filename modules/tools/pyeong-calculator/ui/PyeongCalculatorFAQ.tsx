import {
  Accordion,
  AccordionContent,
  AccordionIndicator,
  AccordionItem,
  AccordionTrigger,
} from '@/shared/ui/accordion';
import { PYEONG_CALCULATOR_MANIFEST } from '../public.ts';

export function PyeongCalculatorFAQ() {
  return (
    <section aria-labelledby="pyeong-faq-title" className="space-y-4">
      <h2 id="pyeong-faq-title" className="text-xl font-bold">
        자주 묻는 질문
      </h2>
      <Accordion type="single" className="w-full space-y-3">
        {PYEONG_CALCULATOR_MANIFEST.faq.map((item, index) => (
          <AccordionItem
            key={item.question}
            value={`faq-${index}`}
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
