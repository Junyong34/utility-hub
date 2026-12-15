import type { Metadata } from 'next';

import { DashboardScreen } from '@/modules/tools/move-in-planner/client';

export const metadata: Metadata = {
  title: { absolute: '입주·이사 플래너 | Zento' },
};

export default function MoveInPlannerPage() {
  return <DashboardScreen />;
}
