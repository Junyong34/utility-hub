import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import {
  PlannerProvider,
  PlannerShell,
} from '@/modules/tools/move-in-planner/client';

// 운영자가 먼저 써 보고 수정한 뒤 공개한다. 공개 전까지 플래너 전체를 색인하지 않는다.
export const metadata: Metadata = {
  title: {
    default: '입주·이사 플래너',
    template: '%s · 입주·이사 플래너 | Zento',
  },
  description:
    '잔금 계산, 대출 실행일 납부 내역, 인테리어·시공 일정, 부대비용, 단계별 할 일을 한곳에서 관리하고 인쇄하는 입주·이사 플래너입니다.',
  robots: {
    index: false,
    follow: false,
    googleBot: { index: false, follow: false },
  },
};

export default function MoveInPlannerLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <PlannerProvider>
      <PlannerShell>{children}</PlannerShell>
    </PlannerProvider>
  );
}
