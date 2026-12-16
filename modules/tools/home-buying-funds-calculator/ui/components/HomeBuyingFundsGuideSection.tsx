import Link from 'next/link';
import { Card } from '@/shared/ui/card';
import { HOME_BUYING_FUNDS_CALCULATOR_MANIFEST } from '../../domain/manifest';

const { faq, howTo } = HOME_BUYING_FUNDS_CALCULATOR_MANIFEST;

export function HomeBuyingFundsGuideSection() {
  return (
    <div className="space-y-10">
      <section aria-labelledby="home-buying-howto-title" className="space-y-4">
        <h2 id="home-buying-howto-title" className="text-2xl font-bold">
          사용 방법
        </h2>
        <Card className="p-4 md:p-6">
          <ol className="list-decimal list-inside space-y-3">
            {howTo.map(step => (
              <li key={step.name} className="text-sm md:text-base">
                <span className="font-semibold">{step.name}</span>
                <p className="mt-1 ml-5 text-sm text-muted-foreground leading-6">
                  {step.text}
                </p>
              </li>
            ))}
          </ol>
        </Card>
      </section>

      <section aria-labelledby="home-buying-faq-title" className="space-y-4">
        <h2 id="home-buying-faq-title" className="text-2xl font-bold">
          자주 묻는 질문
        </h2>
        <Card className="p-4 md:p-6">
          <div className="space-y-2">
            {faq.map((item, index) => (
              <details
                key={item.question}
                open={index === 0}
                className="group rounded-lg border px-4 py-3"
              >
                <summary className="cursor-pointer text-sm md:text-base font-semibold list-none [&::-webkit-details-marker]:hidden">
                  {item.question}
                </summary>
                <p className="pt-3 text-sm text-muted-foreground leading-6">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </Card>
      </section>

      <section aria-labelledby="home-buying-guides-title" className="space-y-4">
        <h2 id="home-buying-guides-title" className="text-2xl font-bold">
          함께 보면 좋은 가이드
        </h2>
        <ul className="list-disc list-inside space-y-2 text-sm md:text-base">
          <li>
            <Link
              href="/blog/investment/first-time-buyer-acquisition-tax-guide"
              className="underline underline-offset-4 hover:text-foreground"
            >
              생애최초 취득세 감면, 조건·한도·신청까지 한 번에 정리
            </Link>
          </li>
          <li>
            <Link
              href="/blog/investment/apartment-purchase-extra-costs-checklist"
              className="underline underline-offset-4 hover:text-foreground"
            >
              아파트 매매 부대비용 총정리: 취득세부터 복비·법무사 비용까지
            </Link>
          </li>
          <li>
            <Link
              href="/blog/investment/national-housing-bond-cost-guide"
              className="underline underline-offset-4 hover:text-foreground"
            >
              국민주택채권 실부담액, 왜 매입액보다 훨씬 적을까?
            </Link>
          </li>
        </ul>
      </section>

      <p className="rounded-lg border border-hairline-soft bg-surface/70 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        안내: 이 계산기의 결과는 참고용 추정치이므로 100% 그대로 신뢰하지
        마시고, 여유 자금을 두고 보수적으로 접근하세요. 실제 대출 한도·금리·상환
        조건은 반드시 은행 대출 상담을 통해 계산해야 합니다. 세법·요율 기준:
        취득세·지방교육세·농어촌특별세·인지세·중개보수·방공제는{' '}
        {HOME_BUYING_FUNDS_CALCULATOR_MANIFEST.updatedAt} 확인 기준의 법령과
        공시 요율을 따릅니다. 국민주택채권 즉시매도 할인율은 매일 바뀌어
        추정치를 쓰고, 중개보수는 일반과세자 부가세 10% 포함(선택 변경 가능)
        기준이며 법무사 비용은 대한법무사협회 보수기준 상한 근사치이니 계약 전
        세무사·법무사 확인도 함께 받으시길 권합니다.
      </p>
    </div>
  );
}
