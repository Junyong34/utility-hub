'use client';

import { X } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { CALCULATOR_TOOL_LABELS, type CalculatorToolId } from '../public.ts';

export interface SuggestionGroupItem {
  id: string;
  sourceTool: CalculatorToolId;
  summaryText: string;
  actionLabel: string;
  onApply: () => void;
  onDismiss: () => void;
}

export interface SharedSuggestionBannerProps {
  items: readonly SuggestionGroupItem[];
}

export function SharedSuggestionBanner({ items }: SharedSuggestionBannerProps) {
  if (items.length === 0) return null;

  return (
    <div
      role="region"
      aria-label="다른 계산기 입력값 제안"
      data-testid="shared-suggestion-banner"
      className="space-y-2.5 rounded-xl border border-hairline bg-surface/80 p-3.5 text-sm"
    >
      {items.map(item => (
        <div
          key={item.id}
          className="flex flex-wrap items-center justify-between gap-2"
        >
          <p className="min-w-0 flex-1 text-xs leading-relaxed text-foreground sm:text-sm">
            <span className="font-semibold">
              {CALCULATOR_TOOL_LABELS[item.sourceTool]}
            </span>
            의 {item.summaryText}
          </p>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={item.onApply}
            >
              {item.actionLabel}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`${CALCULATOR_TOOL_LABELS[item.sourceTool]} 제안 닫기`}
              onClick={item.onDismiss}
              className="text-muted-foreground"
            >
              <X aria-hidden="true" className="size-4" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
