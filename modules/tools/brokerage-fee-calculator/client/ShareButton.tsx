'use client';

import { useEffect, useState } from 'react';
import { Check, Link2 } from 'lucide-react';
import { copyTextToClipboard } from '@/shared/client/clipboard';
import { Button } from '@/shared/ui/button';

export function ShareButton() {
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
      await copyTextToClipboard(window.location.href);
      setCopied(true);
    } catch (error) {
      console.error('Failed to copy URL:', error);
    }
  };

  return (
    <Button type="button" onClick={handleShare} aria-live="polite">
      {copied ? (
        <Check aria-hidden="true" className="size-4" />
      ) : (
        <Link2 aria-hidden="true" className="size-4" />
      )}
      {copied ? '링크 복사됨' : '결과 링크 복사'}
    </Button>
  );
}
