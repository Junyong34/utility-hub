'use client';

import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { copyTextToClipboard } from '@/shared/client/clipboard';
import { ARIA_LABELS } from '../../ui';

export function ShareButton() {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    try {
      const url = window.location.href;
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
      className="min-w-[100px] justify-center"
    >
      {copied ? '복사됨' : 'URL 복사'}
    </Button>
  );
}
