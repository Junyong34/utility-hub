'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import { Button } from '@/shared/ui/button';
import { copyTextToClipboard } from '@/shared/client/clipboard';
import { ARIA_LABELS } from '../../ui';

type BuildShareUrlFn = () => string;

const HomeBuyingShareUrlContext = createContext<BuildShareUrlFn | null>(null);

export interface HomeBuyingShareUrlProviderProps {
  buildShareUrl: BuildShareUrlFn;
  children: ReactNode;
}

export function HomeBuyingShareUrlProvider({
  buildShareUrl,
  children,
}: HomeBuyingShareUrlProviderProps) {
  return (
    <HomeBuyingShareUrlContext.Provider value={buildShareUrl}>
      {children}
    </HomeBuyingShareUrlContext.Provider>
  );
}

export interface ShareButtonProps {
  shareUrl?: string;
  buildShareUrl?: BuildShareUrlFn;
}

export function ShareButton({
  shareUrl,
  buildShareUrl: buildShareUrlProp,
}: ShareButtonProps = {}) {
  const [copied, setCopied] = useState(false);
  const buildShareUrlFromContext = useContext(HomeBuyingShareUrlContext);

  const handleShare = async () => {
    try {
      const url =
        shareUrl ??
        buildShareUrlProp?.() ??
        buildShareUrlFromContext?.() ??
        window.location.href;
      const success = await copyTextToClipboard(url);
      if (success) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch (error) {
      console.error('Failed to copy URL:', error);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleShare}
      aria-label={ARIA_LABELS.shareButton}
      title="입력한 금액과 조건이 포함된 결과 링크를 복사합니다"
      className="min-w-[100px] justify-center"
    >
      {copied ? '복사됨 (금액 포함)' : 'URL 복사'}
    </Button>
  );
}
