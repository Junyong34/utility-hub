import { ChevronDown } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';

export interface DeferredSectionCardProps {
  testId: string;
  title: string;
  description: string;
  actionLabel: string;
  loading: boolean;
  error: string | null;
  onLoad: () => void;
  onManualInput?: () => void;
}

export function DeferredSectionCard({
  testId,
  title,
  description,
  actionLabel,
  loading,
  error,
  onLoad,
  onManualInput,
}: DeferredSectionCardProps) {
  return (
    <Card data-testid={testId} aria-busy={loading} className="gap-2 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold">{title}</h3>
          <p className="mt-1 text-caption text-muted-foreground">
            {description}
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant={onManualInput ? 'default' : 'outline'}
          className={
            onManualInput
              ? 'h-auto min-h-9 max-w-full whitespace-normal bg-primary-deep text-canvas dark:bg-primary dark:text-on-primary'
              : 'h-auto min-h-9 max-w-full whitespace-normal'
          }
          disabled={loading}
          onClick={onLoad}
        >
          {loading ? (
            '불러오는 중…'
          ) : error ? (
            '다시 시도'
          ) : (
            <>
              {actionLabel}
              <ChevronDown aria-hidden="true" />
            </>
          )}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-caption text-destructive">
          {error}
        </p>
      )}
      {onManualInput && (
        <Button
          type="button"
          variant="link"
          size="xs"
          className="h-auto min-h-8 w-fit max-w-full px-0 whitespace-normal text-foreground underline"
          onClick={onManualInput}
        >
          매수 희망가 직접 입력하기
        </Button>
      )}
    </Card>
  );
}
