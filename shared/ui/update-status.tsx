import * as React from 'react';

import { cn } from '@/shared/ui/class-names';
import { StatusBadge, type StatusTone } from '@/shared/ui/status-badge';

export type DataFreshness = 'fresh' | 'delayed' | 'missing';

const FRESHNESS: Record<DataFreshness, { tone: StatusTone; label: string }> = {
  fresh: { tone: 'ok', label: '최신' },
  delayed: { tone: 'warning', label: '갱신 지연' },
  missing: { tone: 'missing', label: '자료 없음' },
};

export interface UpdateStatusProps {
  freshness: DataFreshness;
  /** 관측·공시 기준일 표시 문자열 (예: "2026-12-09 기준") */
  asOfLabel?: string;
  source?: React.ReactNode;
  note?: React.ReactNode;
  className?: string;
}

/** 외부 자료의 기준일·출처·갱신 상태 표시 */
export function UpdateStatus({
  freshness,
  asOfLabel,
  source,
  note,
  className,
}: UpdateStatusProps) {
  const { tone, label } = FRESHNESS[freshness];

  return (
    <div
      data-slot="update-status"
      className={cn(
        'flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground',
        className
      )}
    >
      <StatusBadge tone={tone}>{label}</StatusBadge>
      {asOfLabel ? <span>{asOfLabel}</span> : null}
      {source ? <span>출처 {source}</span> : null}
      {note ? <span className="basis-full">{note}</span> : null}
    </div>
  );
}
