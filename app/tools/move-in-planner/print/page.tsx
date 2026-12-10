import type { Metadata } from 'next';

import { PrintScreen } from '@/modules/tools/move-in-planner/client';

export const metadata: Metadata = { title: '인쇄' };

export default function MoveInPlannerPrintPage() {
  return <PrintScreen />;
}
