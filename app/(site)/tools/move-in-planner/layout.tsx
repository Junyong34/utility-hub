import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { SITE_CONFIG } from '@/config/site';
import { resolveOgImageUrl } from '@/lib/seo/metadata';
import { SECTION_OG_IMAGES } from '@/lib/seo/site-section-seo';
import {
  PlannerProvider,
  PlannerShell,
} from '@/modules/tools/move-in-planner/client';

const PLANNER_TITLE = '입주·이사 플래너';
const PLANNER_DESCRIPTION =
  '잔금 계산, 대출 실행일 납부 내역, 인테리어·시공 일정, 부대비용, 단계별 할 일을 한곳에서 관리하고 인쇄하는 입주·이사 플래너입니다.';
const PLANNER_OG_IMAGE_URL = resolveOgImageUrl(SECTION_OG_IMAGES.moving);

// 운영자가 먼저 써 보고 수정한 뒤 공개한다. 공개 전까지 플래너 전체를 색인하지 않는다.
export const metadata: Metadata = {
  title: {
    default: PLANNER_TITLE,
    template: '%s · 입주·이사 플래너 | Zento',
  },
  description: PLANNER_DESCRIPTION,
  openGraph: {
    title: PLANNER_TITLE,
    description: PLANNER_DESCRIPTION,
    siteName: SITE_CONFIG.name,
    locale: SITE_CONFIG.locale,
    type: 'website',
    images: [
      {
        url: PLANNER_OG_IMAGE_URL,
        width: 1200,
        height: 630,
        alt: PLANNER_TITLE,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: PLANNER_TITLE,
    description: PLANNER_DESCRIPTION,
    images: [PLANNER_OG_IMAGE_URL],
  },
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
