import Link from 'next/link';
import { Card } from '@/shared/ui/card';
import { HOME_BUYING_FUNDS_CALCULATOR_MANIFEST } from '../../domain/manifest';

const { faq, howTo } = HOME_BUYING_FUNDS_CALCULATOR_MANIFEST;

export function HomeBuyingFundsGuideSection() {
  return (
    <div className="space-y-10">
      <section
        aria-labelledby="home-buying-case-example-title"
        className="space-y-4"
      >
        <h2 id="home-buying-case-example-title" className="text-2xl font-bold">
          계약금을 이미 냈다면 앞으로 얼마가 더 필요할까요?
        </h2>
        <Card className="space-y-5 p-4 md:p-6">
          <div className="space-y-2">
            <h3 className="text-base md:text-lg font-semibold text-foreground">
              5억 원 아파트 계약금 5천만 원을 냈어요. 지금 통장에 1억 5천만 원이
              남았다면 충분할까요?
            </h3>
            <p className="text-sm leading-6 text-muted-foreground">
              대출 3억 원을 받는다고 가정하면 집값으로 더 낼 돈은 1억 5천만
              원입니다. 여기에 세금과 이사비, 예비비 등을 더하면 앞으로{' '}
              <strong className="font-semibold text-foreground">
                1억 6,159만 950원
              </strong>
              이 필요합니다. 지금 가진 돈에서{' '}
              <strong className="font-semibold text-foreground">
                1,159만 950원이 부족합니다.
              </strong>
            </p>
          </div>

          <ol className="grid gap-3 md:grid-cols-3">
            <li className="rounded-lg border border-hairline-soft bg-surface/70 p-4">
              <p className="text-xs font-semibold text-muted-foreground">
                1. 세금·부대비용
              </p>
              <p className="mt-1 text-lg font-bold text-foreground">
                1,159만 950원
              </p>
              <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
                취득세 500만 원, 지방교육세 50만 원, 인지세 22만 5,000원(매매
                15만·대출 7만 5,000), 국민주택채권 할인 손실 127만 4,000원,
                중개보수 부가세 포함 220만 원, 법무사 비용 84만 원, 이사비 100만
                원, 예비비 5%(55만 1,950원)
              </p>
            </li>
            <li className="rounded-lg border border-hairline-soft bg-surface/70 p-4">
              <p className="text-xs font-semibold text-muted-foreground">
                2. 앞으로 필요한 현금
              </p>
              <p className="mt-1 text-lg font-bold text-foreground">
                1억 6,159만 950원
              </p>
              <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
                대출 3억 원 가정 시 집값 잔금 1억 5,000만 원 + 부대비용 1,159만
                950원 (총 필요 현금 2억 1,159만 950원에서 이미 낸 계약금 5,000만
                원 차감)
              </p>
            </li>
            <li className="rounded-lg border border-hairline-soft bg-surface/70 p-4">
              <p className="text-xs font-semibold text-muted-foreground">
                3. 부족하거나 남는 돈
              </p>
              <p className="mt-1 text-lg font-bold text-foreground">
                1,159만 950원 부족
              </p>
              <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
                현재 보유 현금 1억 5,000만 원 대비 차액 −1,159만 950원
              </p>
            </li>
          </ol>

          <p className="rounded-lg border border-hairline-soft bg-surface/70 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            가정 조건: 서울, 무주택(취득 후 1주택), 전용 85㎡ 이하, 생애최초
            감면·방공제 미적용, 시가표준액 3억 5,000만 원(70%), 채권 할인율 14%,
            중개보수 부가세 포함, 매매계약서 인지세 전액, 이사비 100만 원,
            청소·인테리어 0원, 예비비 5%. 위 숫자는 참고용 계산 사례이며 실제
            대출 승인 여부나 계약 시 발생하는 비용을 보장하지 않습니다.
          </p>
        </Card>
      </section>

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

      <section
        aria-labelledby="home-buying-next-tools-title"
        className="space-y-4"
      >
        <h2 id="home-buying-next-tools-title" className="text-2xl font-bold">
          이어서 확인하는 계산기와 리포트
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            href="/tools/acquisition-tax-calculator"
            className="rounded-lg border border-hairline-soft bg-card p-4 transition-colors hover:bg-muted/50"
          >
            <p className="font-semibold text-foreground">취득세 계산기</p>
            <p className="mt-1 text-xs text-muted-foreground">
              주택 수·전용면적·감면 조건별 세액과 신고 기한만 따로 계산
            </p>
          </Link>
          <Link
            href="/tools/brokerage-fee-calculator"
            className="rounded-lg border border-hairline-soft bg-card p-4 transition-colors hover:bg-muted/50"
          >
            <p className="font-semibold text-foreground">중개보수 계산기</p>
            <p className="mt-1 text-xs text-muted-foreground">
              매매·전월세 법정 상한 요율과 부가세 포함 총액 확인
            </p>
          </Link>
          <Link
            href="/tools/affordable-home-price-calculator"
            className="rounded-lg border border-hairline-soft bg-card p-4 transition-colors hover:bg-muted/50"
          >
            <p className="font-semibold text-foreground">
              살 수 있는 집값 계산기
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              보유 현금·소득·생활비 기준으로 안전한 예산 상한부터 확인
            </p>
          </Link>
          <Link
            href="/tools/mortgage-limit-calculator"
            className="rounded-lg border border-hairline-soft bg-card p-4 transition-colors hover:bg-muted/50"
          >
            <p className="font-semibold text-foreground">주담대 한도 계산기</p>
            <p className="mt-1 text-xs text-muted-foreground">
              규제지역 LTV·DSR 기준으로 대출 가능 금액을 먼저 계산
            </p>
          </Link>
          {/* 다중 루트 레이아웃 스크립트 격리를 위한 전체 문서 이동 */}
          <a
            href="/home-buying/apartments/report"
            className="rounded-lg border border-hairline-soft bg-card p-4 transition-colors hover:bg-muted/50"
          >
            <p className="font-semibold text-foreground">
              매수 자금 리포트 미리 보기
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              계약·잔금 일정별 부족액과 금리 상승 시 월 여유 자금 점검
            </p>
          </a>
          <Link
            href="/home-buying"
            className="rounded-lg border border-hairline-soft bg-card p-4 transition-colors hover:bg-muted/50"
          >
            <p className="font-semibold text-foreground">내집마련 매매 준비</p>
            <p className="mt-1 text-xs text-muted-foreground">
              단지 탐색부터 계약·대출·이사 준비까지 순서대로 보기
            </p>
          </Link>
        </div>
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

      <div className="space-y-2 rounded-lg border border-hairline-soft bg-surface/70 px-4 py-3 text-caption leading-relaxed text-muted-foreground [&>p]:max-w-[42rem]">
        <p>
          이 계산기의 결과는 참고용 추정치입니다. 여유 자금을 두고 보수적으로
          접근하세요. 실제 대출 한도·금리·상환 조건은 은행 상담으로 확인해야
          합니다.
        </p>
        <p>
          세법·요율 기준:
          취득세·지방교육세·농어촌특별세·인지세·중개보수·방공제는{' '}
          {HOME_BUYING_FUNDS_CALCULATOR_MANIFEST.updatedAt}에 확인한 법령과 공시
          요율을 따릅니다. 국민주택채권 즉시매도 할인율은 매일 바뀌어 추정치를
          씁니다.
        </p>
        <p>
          중개보수는 일반과세자 부가세 10%를 포함하며 바꿀 수 있습니다. 법무사
          비용은 대한법무사협회 보수기준 상한 근사치입니다. 계약 전에
          세무사·법무사 확인도 받으세요.
        </p>
      </div>
    </div>
  );
}
