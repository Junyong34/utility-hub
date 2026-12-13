import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isDevelopmentRuntime } from '@/config/runtime/server';

export const metadata: Metadata = {
  title: '보유세 과세 일정 미리보기',
  robots: { index: false, follow: false },
};

export default async function HoldingTaxPreview() {
  // 2027년 공포 조문과 재산세 중복분·세부담 상한 검증 전까지 운영에서는 열지 않는다.
  if (!isDevelopmentRuntime()) notFound();
  const [{ HoldingTaxForm }, { HoldingTaxGuide }, { HOLDING_TAX_POLICY }] =
    await Promise.all([
      import('@/modules/tools/holding-tax-calculator/client'),
      import('@/modules/tools/holding-tax-calculator/ui'),
      import('@/modules/tools/holding-tax-calculator/public'),
    ]);
  return (
    <div className="mx-auto flex min-w-0 max-w-3xl flex-col gap-8 break-keep px-4 pt-8 pb-24 sm:px-6 md:pt-28 lg:px-8">
      <header className="space-y-2">
        <p className="text-sm font-semibold text-primary-deep dark:text-primary">
          개발용 미리보기 · 기준 확인 {HOLDING_TAX_POLICY.checkedAt}
        </p>
        <h1 className="text-3xl font-bold">2027년 주택 보유세 일정</h1>
        <p className="text-muted-foreground">
          잔금일과 등기일을 기준으로 재산세를 누가 낼지 확인하세요. 2027년
          세액은 개정 법령과 적용 요건을 확인한 뒤 제공할 예정이에요.
        </p>
      </header>
      <HoldingTaxForm>
        <Link
          className="inline-flex min-h-11 items-center font-medium underline underline-offset-4"
          href="/tools/move-in-planner"
        >
          이사 플래너 열기
        </Link>
      </HoldingTaxForm>
      <HoldingTaxGuide />
    </div>
  );
}
