import type * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card';

export interface DeferredSectionCardProps {
  testId: string;
  title: React.ReactNode;
  description: string;
  actionLabel: string;
  loading: boolean;
  error: string | null;
  onLoad: () => void;
}

/** 아직 조회하지 않은 구역. 버튼을 눌러야 공공데이터를 조회한다. */
export function DeferredSectionCard({
  testId,
  title,
  description,
  actionLabel,
  loading,
  error,
  onLoad,
}: DeferredSectionCardProps) {
  return (
    <Card data-testid={testId} aria-busy={loading}>
      <CardHeader className="px-4 pb-3 sm:px-6">
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 px-4 sm:px-6">
        {error ? (
          <p role="alert" className="text-xs font-medium text-destructive">
            {error}
          </p>
        ) : null}
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="w-full"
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
              <ChevronDown aria-hidden="true" className="size-4" />
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
