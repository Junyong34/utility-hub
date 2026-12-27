import Link from 'next/link';
import {
  RENT_TAX_CREDIT_CALCULATOR_MANIFEST,
  RENT_TAX_CREDIT_SOURCES,
} from '../public.ts';

const YEAR_COMPARISON = [
  ['공제받는 월세 한도', '연 1,000만 원', '연 1,400만 원'],
  ['총급여 5,500만 원 이하', '17%', '17%'],
  ['총급여 5,500만 원 초과~8,000만 원', '15%', '15%'],
  ['위 구간에 해당하는 청년', '15%', '17%'],
] as const;

export function RentTaxCreditGuide() {
  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="rent-tax-years" className="flex flex-col gap-3">
        <h2 id="rent-tax-years" className="text-xl font-semibold">
          2026년과 2027년에 낸 월세 비교
        </h2>
        <table className="w-full text-sm break-keep">
          <thead>
            <tr className="border-b border-hairline text-muted-foreground">
              <th scope="col" className="py-2 pr-2 text-left font-medium">
                기준
              </th>
              <th scope="col" className="px-2 py-2 text-right font-medium">
                2026년
              </th>
              <th scope="col" className="py-2 pl-2 text-right font-medium">
                2027년
              </th>
            </tr>
          </thead>
          <tbody>
            {YEAR_COMPARISON.map(([label, before, after]) => (
              <tr key={label} className="border-b border-hairline-soft">
                <th scope="row" className="py-3 pr-2 text-left font-medium">
                  {label}
                </th>
                <td className="px-2 py-3 text-right">{before}</td>
                <td className="py-3 pl-2 text-right">{after}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-sm leading-relaxed text-muted-foreground">
          근로소득 외에 다른 종합소득이 있으면 합산 소득금액 기준도 확인해야
          해요. 청년의 나이 기준은 시행령이 나온 뒤 반영할게요.{' '}
          <Link
            href="/blog/investment/housing-tax-deduction-changes-2027"
            className="font-medium text-primary-deep underline underline-offset-4 dark:text-primary"
          >
            2027년 달라지는 주택 공제 보기
          </Link>
        </p>
      </section>
      <FrequentQuestions />
    </div>
  );
}

function FrequentQuestions() {
  return (
    <section aria-labelledby="rent-tax-faq" className="flex flex-col gap-3">
      <h2 id="rent-tax-faq" className="text-xl font-semibold">
        자주 묻는 질문
      </h2>
      {RENT_TAX_CREDIT_CALCULATOR_MANIFEST.faq.map(item => (
        <details
          key={item.question}
          className="rounded-lg border border-hairline-soft bg-card p-4"
        >
          <summary className="cursor-pointer font-medium">
            {item.question}
          </summary>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {item.answer}
          </p>
        </details>
      ))}
      <p className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground">
        <a
          href={RENT_TAX_CREDIT_SOURCES.agency}
          className="underline underline-offset-4"
        >
          국세청 안내
        </a>
        <a
          href={RENT_TAX_CREDIT_SOURCES.act}
          className="underline underline-offset-4"
        >
          조세특례제한법 제95조의2
        </a>
        <a
          href={RENT_TAX_CREDIT_SOURCES.amendment}
          className="underline underline-offset-4"
        >
          2027년 시행 개정문
        </a>
        <a
          href={RENT_TAX_CREDIT_SOURCES.decree}
          className="underline underline-offset-4"
        >
          조세특례제한법 시행령 제95조
        </a>
      </p>
    </section>
  );
}
