import type { Metadata } from 'next';

import { TodoScreen } from '@/modules/tools/move-in-planner/client';

export const metadata: Metadata = { title: '할 일' };

export default function MoveInPlannerTodoPage() {
  return <TodoScreen />;
}
