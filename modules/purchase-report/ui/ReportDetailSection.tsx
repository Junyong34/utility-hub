import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card';
import { cn } from '@/shared/ui/class-names';

/** 펼침 상태는 client가 소유하고 카드는 값만 그린다. */
export interface ReportSectionDisclosure {
  open: boolean;
  onToggle: () => void;
}

export interface ReportDetailSectionProps extends ReportSectionDisclosure {
  title: string;
  /** 접힌 상태에서도 보이는 한 줄 결과 */
  summary: React.ReactNode;
  icon?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  testId?: string;
  contentClassName?: string;
  children: React.ReactNode;
}

/** 제목과 한 줄 결과만 먼저 보여주는 리포트 상세 카드. 인쇄할 때는 항상 펼친다. */
export function ReportDetailSection({
  title,
  summary,
  icon,
  description,
  action,
  testId,
  contentClassName,
  open,
  onToggle,
  children,
}: ReportDetailSectionProps) {
  const id = React.useId();
  const contentId = `${id}-content`;
  const summaryId = `${id}-summary`;

  return (
    <Card data-testid={testId} className="gap-0">
      <CardHeader className="relative flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <CardTitle className="text-lg">
            <h2>
              <button
                type="button"
                aria-expanded={open}
                aria-controls={contentId}
                aria-describedby={summaryId}
                onClick={onToggle}
                className="flex cursor-pointer items-center gap-2 text-left after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
              >
                {icon}
                <span>{title}</span>
              </button>
            </h2>
          </CardTitle>
          <p
            id={summaryId}
            className="text-xs leading-relaxed break-keep text-muted-foreground tabular-nums sm:text-sm"
          >
            {summary}
          </p>
        </div>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            'mt-1 size-5 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none print:hidden',
            open && 'rotate-180'
          )}
        />
      </CardHeader>
      <CardContent
        id={contentId}
        className={cn('pt-4', !open && 'hidden print:block')}
      >
        {description || action ? (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            {description ? (
              <CardDescription className="min-w-0 flex-1 basis-40 leading-relaxed break-keep">
                {description}
              </CardDescription>
            ) : null}
            {action}
          </div>
        ) : null}
        <div className={contentClassName}>{children}</div>
      </CardContent>
    </Card>
  );
}
