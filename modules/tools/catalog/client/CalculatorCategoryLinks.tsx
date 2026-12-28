'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

import type { ToolNavigationItem } from '../../../../shared/contracts/tool-manifest.ts';
import { getToolConfig } from '../domain/catalog.ts';
import { useToolNavigationItems } from './catalog-context.tsx';

const MAX_NEXT_TASK_LINKS = 4;

interface CalculatorCategoryLinksProps {
  currentToolId: string;
  title?: string;
  compact?: boolean;
  className?: string;
  items?: readonly ToolNavigationItem[];
}

export function CalculatorCategoryLinks({
  currentToolId,
  title = '이어서 확인하는 계산기',
  compact = false,
  className,
  items: injectedItems,
}: CalculatorCategoryLinksProps) {
  const contextItems = useToolNavigationItems();
  const items = injectedItems ?? contextItems;
  const relatedIds = getToolConfig(currentToolId)?.relatedTools ?? [];

  const relatedTools = relatedIds
    .map(id => items.find(tool => tool.id === id))
    .filter(
      (tool): tool is ToolNavigationItem =>
        tool !== undefined && tool.id !== currentToolId
    );

  const fallbackTools = items
    .filter(tool => tool.category === 'calculator' && tool.id !== currentToolId)
    .slice(0, MAX_NEXT_TASK_LINKS);

  const displayedTools = (
    relatedTools.length > 0 ? relatedTools : fallbackTools
  ).slice(0, MAX_NEXT_TASK_LINKS);

  if (displayedTools.length === 0) {
    return null;
  }

  const headingClass = compact ? 'text-xs font-semibold' : 'text-sm font-bold';
  const linkClass = compact ? 'text-xs px-2.5 py-2' : 'text-sm px-3 py-2.5';

  return (
    <section className={className} aria-label="관련 계산기 링크">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className={`${headingClass} text-foreground`}>{title}</h2>
        <Link
          href="/tools"
          className="text-xs font-medium text-primary-deep underline-offset-4 hover:underline dark:text-primary"
        >
          전체 도구 보기 →
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {displayedTools.map(tool => (
          <Link
            key={tool.id}
            href={tool.href}
            className={`inline-flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-card text-foreground transition-colors hover:bg-muted ${linkClass}`}
            aria-label={`${tool.name} 페이지로 이동`}
          >
            <span>{tool.shortName}</span>
            <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
          </Link>
        ))}
      </div>
    </section>
  );
}
