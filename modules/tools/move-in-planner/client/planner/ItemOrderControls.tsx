'use client';

import { ArrowDownIcon, ArrowUpIcon, Trash2Icon } from 'lucide-react';

import { Button } from '@/shared/ui/button';

export function ItemOrderControls({
  label,
  isFirst,
  isLast,
  onMove,
  onRemove,
}: {
  label: string;
  isFirst: boolean;
  isLast: boolean;
  onMove: (offset: -1 | 1) => void;
  onRemove: () => void;
}) {
  const name = label || '항목';

  return (
    <div className="flex shrink-0 items-center">
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        disabled={isFirst}
        onClick={() => onMove(-1)}
        aria-label={`${name} 위로`}
      >
        <ArrowUpIcon aria-hidden="true" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        disabled={isLast}
        onClick={() => onMove(1)}
        aria-label={`${name} 아래로`}
      >
        <ArrowDownIcon aria-hidden="true" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        onClick={onRemove}
        aria-label={`${name} 삭제`}
      >
        <Trash2Icon aria-hidden="true" />
      </Button>
    </div>
  );
}
