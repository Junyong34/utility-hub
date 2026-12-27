'use client';

import {
  Suspense,
  createElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowRightIcon,
  ChevronDownIcon,
  RotateCcwIcon,
  SearchIcon,
  WrenchIcon,
  XIcon,
} from 'lucide-react';
import { Breadcrumb } from '../../../../shared/ui/breadcrumb.tsx';
import { Card, CardContent } from '../../../../shared/ui/card.tsx';
import { Badge } from '../../../../shared/ui/badge.tsx';
import { Button } from '../../../../shared/ui/button.tsx';
import { Input } from '../../../../shared/ui/input.tsx';
import type { ToolListItem } from '../../../../shared/contracts/tool-manifest.ts';
import type {
  ToolGroupId,
  ToolGroupWithTools,
  ToolSectionId,
} from '../domain/catalog.ts';
import { getToolIcon } from '../ui.ts';
import { cn } from '../../../../shared/ui/class-names.ts';
import { JangbolCallout } from '../../../../shared/ui/jangbol-callout.tsx';
import { pageContainerClassName } from '../../../../shared/ui/page-container.tsx';

const badgeMicroClassName =
  'h-4 min-h-0 rounded-[4px] px-1.5 py-0 text-[10px] font-semibold leading-none';

const GROUP_HUB_LINKS: Partial<
  Record<ToolGroupId, { href: string; label: string }>
> = {
  'purchase-costs': {
    href: '/home-buying',
    label: '매매 준비 허브 보기',
  },
  'loans-rates': {
    href: '/mortgage-rates',
    label: '은행별 금리 비교 보기',
  },
  renting: {
    href: '/moving',
    label: '입주·이사 준비 보기',
  },
};

const BROKERAGE_CHIP = {
  href: '/tools/brokerage-fee-calculator',
  label: '전세·월세 중개보수',
} as const;

function getBadgeClassName(badge: string): string {
  const lowerBadge = badge.toLowerCase();

  if (lowerBadge === 'new' || lowerBadge === '신규') {
    return 'border-primary/40 bg-primary/10 text-primary-deep dark:text-primary';
  }
  if (lowerBadge === 'popular' || lowerBadge === '인기') {
    return 'border-sunshine-700/50 bg-sunshine-700/12 text-sunshine-900 dark:text-sunshine-300';
  }
  if (lowerBadge === 'beta' || lowerBadge === '베타') {
    return 'border-beige-deep bg-cream text-foreground';
  }
  if (lowerBadge === 'updated' || lowerBadge === '업데이트') {
    return 'border-yellow-saturated/70 bg-yellow-saturated/20 text-foreground';
  }

  return 'border-hairline bg-cream-soft text-foreground';
}

function resolveLegacyCategorySection(
  category: string | null
): ToolSectionId | null {
  if (!category) {
    return null;
  }

  const normalized = category.trim().toLowerCase();

  if (
    normalized === 'generator' ||
    normalized === 'utility' ||
    normalized === 'other' ||
    normalized === 'living'
  ) {
    return 'living';
  }

  if (
    normalized === 'calculator' ||
    normalized === 'converter' ||
    normalized === 'real-estate'
  ) {
    return 'real-estate';
  }

  return null;
}

function LegacyCategoryQueryEffect({
  onTargetSection,
}: {
  onTargetSection: (section: ToolSectionId) => void;
}) {
  const searchParams = useSearchParams();
  const category = searchParams.get('category');

  useEffect(() => {
    const targetSection = resolveLegacyCategorySection(category);
    if (targetSection) {
      onTargetSection(targetSection);
    }
  }, [category, onTargetSection]);

  return null;
}

function matchesSearchQuery(tool: ToolListItem, query: string): boolean {
  if (!query) {
    return true;
  }

  const lower = query.toLowerCase();
  return (
    tool.name.toLowerCase().includes(lower) ||
    tool.description.toLowerCase().includes(lower)
  );
}

function ToolCardLink({
  tool,
  headingLevel,
}: {
  tool: ToolListItem;
  headingLevel: 'h3' | 'h4';
}) {
  const Heading = headingLevel;

  return (
    <Link
      href={tool.href}
      className="group block h-full rounded-lg focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
    >
      <Card className="relative h-full cursor-pointer overflow-hidden border-hairline-soft bg-card py-0 shadow-subtle transition-[border-color,background-color,box-shadow,transform] duration-200 group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:bg-cream-soft/30 group-hover:shadow-card motion-reduce:transform-none motion-reduce:transition-none">
        <CardContent className="flex h-full flex-col p-5">
          <div className="mb-3 flex items-start justify-between gap-2">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-cream-soft text-primary-deep transition-colors group-hover:bg-cream dark:bg-cream/40 dark:text-primary">
              {createElement(getToolIcon(tool.iconName), {
                'aria-hidden': true,
                className: 'h-5 w-5',
              })}
            </div>
            {tool.badge ? (
              <Badge
                variant="outline"
                className={cn(
                  badgeMicroClassName,
                  'shrink-0',
                  getBadgeClassName(tool.badge)
                )}
              >
                {tool.badge}
              </Badge>
            ) : null}
          </div>

          <Heading className="mb-1.5 text-base font-bold text-foreground transition-colors group-hover:text-primary-deep dark:group-hover:text-primary">
            {tool.name}
          </Heading>
          <p className="mb-4 line-clamp-2 flex-1 text-xs leading-relaxed text-muted-foreground break-keep">
            {tool.description}
          </p>

          <div className="mt-auto inline-flex items-center gap-1 text-xs font-medium text-primary-deep dark:text-primary">
            사용하기
            <ArrowRightIcon
              aria-hidden="true"
              className="h-3 w-3 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
            />
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

export interface ToolsPageClientProps {
  groups: ToolGroupWithTools[];
  hasBrokerageCalculator?: boolean;
}

export function ToolsPageClient({
  groups,
  hasBrokerageCalculator = false,
}: ToolsPageClientProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isLivingOpen, setIsLivingOpen] = useState(false);

  const realEstateSectionRef = useRef<HTMLElement | null>(null);
  const livingSectionRef = useRef<HTMLElement | null>(null);

  const trimmedSearchQuery = searchQuery.trim();
  const isSearching = trimmedSearchQuery !== '';

  const realEstateGroups = useMemo(
    () =>
      groups.filter(
        group => group.section === 'real-estate' && group.tools.length > 0
      ),
    [groups]
  );

  const livingGroups = useMemo(
    () =>
      groups.filter(
        group => group.section === 'living' && group.tools.length > 0
      ),
    [groups]
  );

  const livingTools = useMemo(
    () => livingGroups.flatMap(group => group.tools),
    [livingGroups]
  );

  const livingDescription =
    livingGroups[0]?.description ??
    '저축부터 집중 시간까지 일상에서 가볍게 써요.';

  const realEstateToolCount = useMemo(
    () => realEstateGroups.reduce((sum, group) => sum + group.tools.length, 0),
    [realEstateGroups]
  );
  const livingToolCount = livingTools.length;
  const totalToolCount = realEstateToolCount + livingToolCount;

  const showRentalBrokerageChip = useMemo(() => {
    if (!hasBrokerageCalculator) {
      return false;
    }

    if (!isSearching) {
      return true;
    }

    const q = trimmedSearchQuery.toLowerCase();
    return (
      BROKERAGE_CHIP.label.toLowerCase().includes(q) ||
      '중개보수'.includes(q) ||
      '복비'.includes(q)
    );
  }, [hasBrokerageCalculator, isSearching, trimmedSearchQuery]);

  const filteredRealEstateGroups = useMemo(() => {
    return realEstateGroups
      .map(group => {
        const filteredTools = isSearching
          ? group.tools.filter(tool =>
              matchesSearchQuery(tool, trimmedSearchQuery)
            )
          : group.tools;

        const includeChip = group.id === 'renting' && showRentalBrokerageChip;

        return {
          ...group,
          tools: filteredTools,
          includeChip,
        };
      })
      .filter(group => group.tools.length > 0 || group.includeChip);
  }, [
    realEstateGroups,
    isSearching,
    trimmedSearchQuery,
    showRentalBrokerageChip,
  ]);

  const filteredLivingTools = useMemo(() => {
    if (!isSearching) {
      return livingTools;
    }

    return livingTools.filter(tool =>
      matchesSearchQuery(tool, trimmedSearchQuery)
    );
  }, [livingTools, isSearching, trimmedSearchQuery]);

  const hasLivingSearchMatch = isSearching && filteredLivingTools.length > 0;
  const isLivingExpanded = isLivingOpen || hasLivingSearchMatch;

  const visibleMatchCount =
    filteredRealEstateGroups.reduce(
      (sum, group) => sum + group.tools.length,
      0
    ) + filteredLivingTools.length;

  const hasNoSearchResults =
    isSearching &&
    filteredRealEstateGroups.length === 0 &&
    filteredLivingTools.length === 0;

  const scrollToSection = useCallback((section: ToolSectionId) => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';

    if (section === 'living') {
      setIsLivingOpen(true);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          livingSectionRef.current?.scrollIntoView({
            behavior,
            block: 'start',
          });
        });
      });
      return;
    }

    requestAnimationFrame(() => {
      realEstateSectionRef.current?.scrollIntoView({
        behavior,
        block: 'start',
      });
    });
  }, []);

  const resetSearch = () => {
    setSearchQuery('');
  };

  return (
    <div className={pageContainerClassName('wide')}>
      <Suspense fallback={null}>
        <LegacyCategoryQueryEffect onTargetSection={scrollToSection} />
      </Suspense>

      {/* ── Hero Search ── */}
      <section className="pb-6 pt-0">
        <Breadcrumb items={[{ name: '도구' }]} className="mb-4" />

        <div className="rounded-lg border border-hairline-soft bg-card/90 px-6 py-8 text-left shadow-subtle backdrop-blur-sm sm:text-center">
          <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-beige-deep bg-cream px-3 py-1 text-xs text-slate">
            <WrenchIcon className="h-3 w-3 text-primary" />
            Zento Tools · 부동산 계산기와 생활 도구
          </span>

          <h1 className="font-editorial mb-2 text-3xl font-normal tracking-[-0.02em] sm:text-4xl">
            필요한 계산과 비교를{' '}
            <span className="text-primary">찾아보세요</span>
          </h1>
          <p className="mx-auto mb-6 w-full max-w-[38rem] text-sm leading-relaxed text-muted-foreground break-keep">
            집값과 대출 한도 계산부터 잔금·이사, 생활 계산기까지 필요한 도구를
            바로 찾아 씁니다.
          </p>

          <div className="mx-auto mb-4 w-full max-w-[32rem]">
            <label htmlFor="tools-search" className="sr-only">
              도구 검색
            </label>
            <div className="relative flex-1">
              <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="tools-search"
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="도구 검색... (예: 매매, 대출, DSR, 평수, 로또)"
                className="h-10 bg-background pl-8 pr-10"
              />
              {searchQuery ? (
                <button
                  type="button"
                  aria-label="검색어 지우기"
                  onClick={resetSearch}
                  className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-cream-soft hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
                >
                  <XIcon className="h-4 w-4" />
                </button>
              ) : null}
            </div>
          </div>

          <nav
            aria-label="도구 묶음 이동"
            className="mb-4 flex flex-wrap items-center justify-start gap-2 sm:justify-center"
          >
            <button
              type="button"
              onClick={() => scrollToSection('real-estate')}
              className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-background px-4 py-1.5 text-sm font-medium text-foreground transition-colors hover:border-primary/45 hover:bg-cream hover:text-primary-deep focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40 dark:hover:text-primary"
            >
              <span>부동산 계산기</span>
              <span className="rounded-full bg-cream-soft px-2 py-0.5 text-xs font-semibold text-primary-deep dark:bg-cream/40 dark:text-primary">
                {realEstateToolCount}
              </span>
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('living')}
              className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-background px-4 py-1.5 text-sm font-medium text-foreground transition-colors hover:border-primary/45 hover:bg-cream hover:text-primary-deep focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40 dark:hover:text-primary"
            >
              <span>생활 도구</span>
              <span className="rounded-full bg-cream-soft px-2 py-0.5 text-xs font-semibold text-primary-deep dark:bg-cream/40 dark:text-primary">
                {livingToolCount}
              </span>
            </button>
          </nav>

          <div className="flex flex-wrap items-center justify-start gap-x-3 gap-y-1 text-xs text-muted-foreground sm:justify-center">
            <span>
              전체{' '}
              <strong className="text-foreground">{totalToolCount}개</strong>{' '}
              도구
            </span>
            <span aria-hidden="true">·</span>
            <span>
              부동산 계산기{' '}
              <strong className="text-foreground">
                {realEstateToolCount}개
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              생활 도구{' '}
              <strong className="text-foreground">{livingToolCount}개</strong>
            </span>
          </div>
        </div>
      </section>

      {isSearching && !hasNoSearchResults ? (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-hairline-soft bg-surface px-4 py-3 text-sm">
          <p className="text-muted-foreground">
            <strong className="text-foreground">
              &ldquo;{trimmedSearchQuery}&rdquo;
            </strong>{' '}
            검색 결과{' '}
            <strong className="text-primary-deep dark:text-primary">
              {visibleMatchCount}개
            </strong>
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={resetSearch}
            className="gap-1.5"
          >
            <RotateCcwIcon className="h-3.5 w-3.5" />
            검색 초기화
          </Button>
        </div>
      ) : null}

      {hasNoSearchResults ? (
        <section className="pb-12" aria-label="도구 검색 결과">
          <div className="flex flex-col items-center justify-center rounded-xl border border-hairline-soft bg-surface/60 py-20 text-center text-muted-foreground">
            <SearchIcon className="mb-4 h-10 w-10 opacity-25" />
            <p className="mb-1 text-base font-medium text-foreground">
              검색 결과가 없습니다
            </p>
            <p className="text-sm">다른 검색어를 시도해 보세요.</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resetSearch}
              className="mt-5 gap-1.5"
            >
              <RotateCcwIcon className="h-3.5 w-3.5" />
              전체 도구 보기
            </Button>
          </div>
        </section>
      ) : (
        <div className="space-y-10 pb-10">
          {/* ── 부동산 계산기 섹션 ── */}
          {filteredRealEstateGroups.length > 0 ? (
            <section
              id="section-real-estate"
              ref={realEstateSectionRef}
              aria-labelledby="section-real-estate-heading"
              className="scroll-mt-24 space-y-6"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-hairline-soft pb-3">
                <div className="flex items-center gap-2">
                  <h2
                    id="section-real-estate-heading"
                    className="text-xl font-bold text-foreground"
                  >
                    부동산 계산기
                  </h2>
                  <Badge
                    variant="outline"
                    className="border-hairline bg-cream-soft text-xs font-semibold text-foreground"
                  >
                    {isSearching
                      ? filteredRealEstateGroups.reduce(
                          (sum, g) => sum + g.tools.length,
                          0
                        )
                      : realEstateToolCount}
                    개
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  집을 고르고 계약·대출·이사까지 단계별로 필요한 계산을
                  묶었습니다.
                </p>
              </div>

              <div className="space-y-8">
                {filteredRealEstateGroups.map(group => {
                  const hubLink = GROUP_HUB_LINKS[group.id];

                  return (
                    <div
                      key={group.id}
                      id={`group-${group.id}`}
                      className="scroll-mt-24 space-y-4"
                    >
                      <div className="space-y-1">
                        <h3 className="text-lg font-bold text-foreground">
                          {group.name}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {group.description}
                        </p>
                      </div>

                      {group.tools.length > 0 ? (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                          {group.tools.map(tool => (
                            <ToolCardLink
                              key={tool.id}
                              tool={tool}
                              headingLevel="h4"
                            />
                          ))}
                        </div>
                      ) : null}

                      {group.includeChip || hubLink ? (
                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          {group.includeChip ? (
                            <Link
                              href={BROKERAGE_CHIP.href}
                              className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-cream-soft px-3.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/45 hover:bg-cream hover:text-primary-deep focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40 dark:hover:text-primary"
                            >
                              <span>{BROKERAGE_CHIP.label}</span>
                              <ArrowRightIcon
                                aria-hidden="true"
                                className="h-3 w-3"
                              />
                            </Link>
                          ) : null}

                          {hubLink ? (
                            <Link
                              href={hubLink.href}
                              className="inline-flex items-center gap-1 text-sm font-semibold text-primary-deep hover:underline focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40 dark:text-primary"
                            >
                              <span>{hubLink.label}</span>
                              <ArrowRightIcon
                                aria-hidden="true"
                                className="h-3.5 w-3.5"
                              />
                            </Link>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null}

          {/* ── 생활 도구 섹션 (기본 접힘, HTML DOM에는 링크 유지) ── */}
          {livingTools.length > 0 &&
          (!isSearching || filteredLivingTools.length > 0) ? (
            <section
              id="section-living"
              ref={livingSectionRef}
              aria-labelledby="section-living-heading"
              className="scroll-mt-24 rounded-xl border border-hairline-soft bg-surface/50 p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h2
                      id="section-living-heading"
                      className="text-xl font-bold text-foreground"
                    >
                      생활 도구
                    </h2>
                    <Badge
                      variant="outline"
                      className="border-hairline bg-cream-soft text-xs font-semibold text-foreground"
                    >
                      {isSearching
                        ? filteredLivingTools.length
                        : livingToolCount}
                      개
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {livingDescription}
                  </p>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-expanded={isLivingExpanded}
                  aria-controls="living-tools-panel"
                  onClick={() => setIsLivingOpen(prev => !prev)}
                  className="gap-1.5"
                >
                  <span>{isLivingExpanded ? '접기' : '펼쳐보기'}</span>
                  <ChevronDownIcon
                    aria-hidden="true"
                    className={cn(
                      'h-4 w-4 transition-transform duration-200 motion-reduce:transition-none',
                      isLivingExpanded && 'rotate-180'
                    )}
                  />
                </Button>
              </div>

              <div
                id="living-tools-panel"
                hidden={!isLivingExpanded}
                className="pt-5"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {(isSearching ? filteredLivingTools : livingTools).map(
                    tool => (
                      <ToolCardLink
                        key={tool.id}
                        tool={tool}
                        headingLevel="h3"
                      />
                    )
                  )}
                </div>

                {!isSearching ? (
                  <JangbolCallout
                    variant="sister-service"
                    utmContent="tools_living"
                    compact
                    className="mt-4"
                  />
                ) : null}
              </div>
            </section>
          ) : null}
        </div>
      )}

      {/* ── CTA Card ── */}
      <section className="pb-10">
        <Card className="relative w-full overflow-hidden border-primary/20 bg-gradient-to-br from-primary/5 to-sunshine-500/10 py-0">
          <CardContent className="w-full p-8 text-center md:p-10">
            <h2 className="mb-2 whitespace-nowrap text-xl font-bold md:text-2xl">
              원하는 도구가 없나요?
            </h2>
            <p className="mx-auto mb-6 w-full max-w-[28rem] break-keep text-center text-sm leading-relaxed text-muted-foreground">
              도구 제안 방법과 이용 기준은 FAQ에서 확인할 수 있습니다.
            </p>
            <Button size="lg" asChild>
              <Link href="/faq">
                FAQ에서 확인하기
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
