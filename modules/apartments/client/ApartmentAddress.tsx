'use client';

import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { copyTextToClipboard } from '@/shared/client/clipboard';
import { Button } from '@/shared/ui/button';

interface ApartmentAddressProps {
  label: string;
  address: string;
}

export function ApartmentAddress({ label, address }: ApartmentAddressProps) {
  const [result, setResult] = useState<'idle' | 'copied' | 'failed'>('idle');

  useEffect(() => {
    if (result !== 'copied') return;
    const timer = setTimeout(() => setResult('idle'), 2000);
    return () => clearTimeout(timer);
  }, [result]);

  const copied = result === 'copied';
  const name = `${label} 주소 복사`;

  return (
    <>
      <div className="flex items-start justify-between gap-2">
        <span className="min-w-0 select-text">{address}</span>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          className="-mt-1.5 size-9 text-muted-foreground hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground"
          title={name}
          aria-label={name}
          onClick={async event => {
            const button = event.currentTarget;
            const success = await copyTextToClipboard(address);
            // 대체 복사 방식에서 임시 입력이 사라지면 초점을 돌린다.
            if (
              button.isConnected &&
              document.activeElement === document.body
            ) {
              button.focus({ preventScroll: true });
            }
            setResult(success ? 'copied' : 'failed');
          }}
        >
          {copied ? (
            <Check aria-hidden="true" className="text-foreground" />
          ) : (
            <Copy aria-hidden="true" />
          )}
        </Button>
      </div>
      <span
        role="status"
        className={
          result === 'failed'
            ? 'mt-1 block text-caption text-destructive'
            : 'sr-only'
        }
      >
        {copied
          ? `${label} 주소를 복사했어요.`
          : result === 'failed'
            ? '복사할 수 없어요. 주소를 직접 선택해 복사해 주세요.'
            : ''}
      </span>
    </>
  );
}
