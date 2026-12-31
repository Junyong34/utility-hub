import { ArrowRight, Building2 } from 'lucide-react';

import type { ApartmentMapPreviewSummary } from './ApartmentMapPreviewCard.tsx';

export interface ApartmentSearchLinkProps {
  summary: Pick<
    ApartmentMapPreviewSummary,
    'mode' | 'regionLabel' | 'totalCount'
  >;
}

function describeSearch({
  mode,
  regionLabel,
  totalCount,
}: ApartmentSearchLinkProps['summary']) {
  if (mode === 'unavailable') {
    return {
      title: '지역·면적·가격 직접 입력하기',
      detail: '단지 자료를 준비하고 있어요',
    };
  }
  const scope = mode === 'sample' ? '예시 데이터' : regionLabel;
  return {
    title: '아파트 찾기',
    detail: `${scope} · 단지 ${totalCount.toLocaleString('ko-KR')}곳`,
  };
}

/** 홈에서 단지 검색으로 가는 한 줄 링크. 아파트 화면은 레이아웃이 달라 문서를 새로 연다. */
export function ApartmentSearchLink({ summary }: ApartmentSearchLinkProps) {
  const { title, detail } = describeSearch(summary);

  return (
    <a
      href="/home-buying/apartments"
      data-testid="home-apartment-map-search-link"
      className="group flex min-h-14 items-center gap-3 rounded-xl border border-hairline bg-card px-4 py-2 shadow-subtle transition-colors outline-none hover:border-primary/50 hover:bg-cream-soft focus-visible:ring-3 focus-visible:ring-ring/60 sm:px-6 lg:py-3"
    >
      <Building2
        aria-hidden="true"
        className="size-5 shrink-0 text-primary-text"
      />
      <span className="min-w-0 flex-1">
        <span className="block font-bold text-foreground">{title}</span>{' '}
        <span className="block text-caption break-keep text-muted-foreground">
          {detail}
        </span>
      </span>
      <ArrowRight
        aria-hidden="true"
        className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
      />
    </a>
  );
}
