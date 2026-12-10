import type { Metadata } from 'next';
import { Suspense } from 'react';

import { BalanceScreen } from '@/modules/tools/move-in-planner/client';

export const metadata: Metadata = { title: '잔금' };

export default function MoveInPlannerBalancePage() {
  return (
    <Suspense fallback={null}>
      <BalanceScreen />
    </Suspense>
  );
}
