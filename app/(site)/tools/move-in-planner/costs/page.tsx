import type { Metadata } from 'next';
import Link from 'next/link';
import { listToolNavigationItems } from '@/modules/tools/catalog/public';

import { CostsScreen } from '@/modules/tools/move-in-planner/client';

export const metadata: Metadata = { title: '부대비용' };

export default function MoveInPlannerCostsPage() {
  const calculator = listToolNavigationItems().find(
    item => item.id === 'capital-gains-tax-calculator'
  );
  return (
    <CostsScreen>
      {calculator && (
        <Link
          href={calculator.href}
          className="inline-flex min-h-11 items-center text-sm font-medium text-primary-deep underline underline-offset-4 dark:text-primary"
        >
          양도소득세 계산하기
        </Link>
      )}
    </CostsScreen>
  );
}
