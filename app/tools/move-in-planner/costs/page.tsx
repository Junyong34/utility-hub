import type { Metadata } from 'next';

import { CostsScreen } from '@/modules/tools/move-in-planner/client';

export const metadata: Metadata = { title: '부대비용' };

export default function MoveInPlannerCostsPage() {
  return <CostsScreen />;
}
