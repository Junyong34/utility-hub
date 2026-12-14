'use client';

import { Button } from '@/shared/ui/button';

export interface SharePreviewBannerProps {
  onReturnToMine: () => void;
  onApplyShared: () => void;
}

export function SharePreviewBanner({
  onReturnToMine,
  onApplyShared,
}: SharePreviewBannerProps) {
  return (
    <div
      role="region"
      aria-label="공유 조건 미리보기"
      data-testid="share-preview-banner"
      className="space-y-3 rounded-xl border border-primary/25 bg-cream-soft/80 p-3.5 text-sm dark:bg-cream/25"
    >
      <p className="font-medium leading-relaxed text-foreground">
        공유받은 조건으로 보고 있어요. 적용하기 전까지는 내 입력값이 바뀌지
        않아요.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onReturnToMine}
        >
          내 조건으로 돌아가기
        </Button>
        <Button type="button" size="sm" onClick={onApplyShared}>
          내 계산에 적용
        </Button>
      </div>
    </div>
  );
}
