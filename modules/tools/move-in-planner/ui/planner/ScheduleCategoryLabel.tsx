import { cn } from '@/shared/ui/class-names';
import {
  getScheduleCategoryLabel,
  type ScheduleCategoryId,
} from '../../public';
import { SCHEDULE_COLOR_CLASS } from './schedule-colors';

export function ScheduleCategoryLabel({
  category,
  className,
}: {
  category: ScheduleCategoryId;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground',
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'size-2 shrink-0 rounded-full',
          SCHEDULE_COLOR_CLASS[category].dot
        )}
      />
      {getScheduleCategoryLabel(category)}
    </span>
  );
}
