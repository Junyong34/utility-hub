'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import { Button } from '@/shared/ui/button';
import { copyTextToClipboard } from '@/shared/client/clipboard';
import { Input } from '@/shared/ui/input';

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

type CopyTarget = 'result' | 'blank';

type CopyStatus =
  | { kind: 'idle' }
  | { kind: 'copied'; target: CopyTarget; url: string }
  | { kind: 'failed'; target: CopyTarget; url: string };

const COPIED_MESSAGE: Record<CopyTarget, string> = {
  result: '입력한 금액이 담긴 링크를 복사했어요.',
  blank: '금액이 없는 계산기 링크를 복사했어요.',
};

/** 금액이 담긴 링크와 빈 계산기 링크를 복사 전에 구분해 보여 준다. */
export function ShareButton() {
  const [status, setStatus] = useState<CopyStatus>({ kind: 'idle' });
  const buildShareUrl = useContext(HomeBuyingShareUrlContext);

  const createUrl = (target: CopyTarget) =>
    target === 'result' && buildShareUrl
      ? buildShareUrl()
      : `${window.location.origin}${window.location.pathname}`;

  // 금액이 바뀌면 이전 금액이 담긴 주소와 복사 안내를 남기지 않는다.
  if (status.kind !== 'idle' && status.url !== createUrl(status.target)) {
    setStatus({ kind: 'idle' });
  }

  const copy = async (target: CopyTarget) => {
    const url = createUrl(target);
    const copied = await copyTextToClipboard(url);
    setStatus({ kind: copied ? 'copied' : 'failed', target, url });
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => copy('result')}
        >
          금액 포함 링크 복사
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => copy('blank')}
        >
          빈 계산기 링크 복사
        </Button>
      </div>

      <p role="status" className="text-xs text-muted-foreground empty:hidden">
        {status.kind === 'copied' ? COPIED_MESSAGE[status.target] : null}
      </p>

      {status.kind === 'failed' ? (
        <div className="space-y-1.5 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
          <p role="alert" className="text-sm text-destructive">
            링크를 복사하지 못했어요. 다시 누르거나 아래 주소를 직접 복사해
            주세요.
          </p>
          <Input
            readOnly
            aria-label={
              status.target === 'result'
                ? '금액 포함 링크 주소'
                : '빈 계산기 링크 주소'
            }
            value={status.url}
            onFocus={event => event.currentTarget.select()}
          />
        </div>
      ) : null}
    </div>
  );
}
