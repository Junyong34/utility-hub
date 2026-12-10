import type { Metadata } from 'next';

import { ScheduleScreen } from '@/modules/tools/move-in-planner/client';

export const metadata: Metadata = { title: '일정' };

export default function MoveInPlannerSchedulePage() {
  return <ScheduleScreen />;
}
