'use client';

import { useEffect, useState } from 'react';
import { Check, Link2 } from 'lucide-react';
import { copyTextToClipboard } from '@/shared/client/clipboard';
import { Button } from '@/shared/ui/button';

export interface ShareButtonProps {
  buildShareUrl?: () => string;
}

export function ShareButton({ buildShareUrl }: ShareButtonProps = {}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const handleShare = async () => {
    try {
      const targetUrl = buildShareUrl?.() ?? window.location.href;
      await copyTextToClipboard(targetUrl);
      setCopied(true);
    } catch (error) {
      console.error('Failed to copy URL:', error);
    }
  };

  return (
    <Button
      type="button"
      onClick={handleShare}
      aria-live="polite"
      title="입력한 면적과 금액 조건이 포함된 결과 링크를 복사합니다"
    >
      {copied ? (
        <Check aria-hidden="true" className="size-4" />
      ) : (
        <Link2 aria-hidden="true" className="size-4" />
      )}
      {copied ? '링크 복사됨 (조건 포함)' : '결과 링크 복사'}
    </Button>
  );
}
