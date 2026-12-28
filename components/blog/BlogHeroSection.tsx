'use client';

import { PenLineIcon, SearchIcon } from 'lucide-react';
import { Input } from '@/shared/ui/input';
import { Button } from '@/shared/ui/button';

interface BlogHeroSectionProps {
  totalPosts: number;
  categoryCount: number;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: () => void;
}

/**
 * 블로그 메인 Hero 섹션
 * Tools 페이지의 Hero Box 스타일을 적용합니다
 */
export function BlogHeroSection({
  totalPosts,
  categoryCount,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
}: BlogHeroSectionProps) {
  return (
    <section className="pt-6 pb-5">
      {/* Hero Box */}
      <div className="rounded-lg border border-hairline-soft bg-card/90 px-6 py-8 text-left shadow-subtle backdrop-blur-sm sm:text-center">
        {/* Eyebrow */}
        <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-beige-deep bg-cream px-3 py-1 text-xs text-slate">
          <PenLineIcon className="h-3 w-3 text-primary" />
          Zento Blog · 생활가이드 및 팁 정보
        </span>

        {/* Title */}
        <h1 className="mb-2 text-3xl font-bold tracking-tight sm:text-4xl">
          바로 써먹을 <span className="text-primary-text">실전 가이드</span>를
          찾아보세요
        </h1>
        <p className="mx-auto mb-6 w-full max-w-[32rem] text-sm leading-relaxed text-muted-foreground">
          생활 속 선택과 비용 판단에 필요한 글을
          <br />
          비교표와 체크리스트 중심으로 정리합니다.
        </p>

        {/* Search Bar */}
        <div className="mx-auto mb-4 flex w-full max-w-[32rem] gap-2">
          <div className="relative flex-1">
            <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="text"
              value={searchQuery}
              onChange={e => onSearchChange(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && onSearchSubmit()}
              placeholder="생활가이드, 팁, 계산, 비교 정보 검색..."
              className="h-9 bg-background pl-8"
            />
          </div>
          <Button className="h-9 shrink-0 px-4" onClick={onSearchSubmit}>
            검색
          </Button>
        </div>

        {/* Stat row */}
        <div className="flex items-center justify-center gap-3 text-xs text-muted-foreground">
          <span>
            전체 <strong className="text-foreground">{totalPosts}개</strong>{' '}
            포스트
          </span>
          <span>·</span>
          <span>
            카테고리{' '}
            <strong className="text-foreground">{categoryCount}개</strong>
          </span>
          <span>·</span>
          <span>꾸준히 업데이트 중 ✍</span>
        </div>
      </div>
    </section>
  );
}
