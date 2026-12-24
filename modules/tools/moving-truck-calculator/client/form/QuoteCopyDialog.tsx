import { useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { copyTextToClipboard } from '@/shared/client/clipboard';
import { Button } from '@/shared/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/shared/ui/dialog';
import type { PlanId } from '../../domain/types.ts';

interface QuoteCopyDialogProps {
  open: boolean;
  planId: PlanId;
  text: string;
  onOpenChange: (open: boolean) => void;
}

export function QuoteCopyDialog({
  open,
  planId,
  text,
  onOpenChange,
}: QuoteCopyDialogProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>(
    'idle'
  );

  const selectAll = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);
  };

  const handleCopy = async () => {
    const copied = await copyTextToClipboard(text);
    if (copied) {
      setCopyState('copied');
      return;
    }
    setCopyState('failed');
    selectAll();
  };

  const planLabel = planId === 'reduced' ? '줄인 목록' : '원래 목록';

  return (
    <Dialog
      open={open}
      onOpenChange={nextOpen => {
        if (!nextOpen) setCopyState('idle');
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="flex max-h-[90dvh] w-[min(92vw,36rem)] flex-col gap-4 [&>[aria-label=닫기]]:grid [&>[aria-label=닫기]]:size-11 [&>[aria-label=닫기]]:place-items-center">
        <div className="flex flex-col gap-1.5 pr-10">
          <DialogTitle className="text-lg">
            견적 문의용 목록 ({planLabel})
          </DialogTitle>
          <DialogDescription>
            {planId === 'reduced'
              ? '현재 보고 있는 줄인 목록 기준이에요. 원래 목록은 바뀌지 않아요.'
              : '현재 보고 있는 원래 목록 기준이에요.'}{' '}
            내용을 확인한 뒤 복사해 업체에 붙여 넣어 주세요.
          </DialogDescription>
        </div>

        <textarea
          ref={textareaRef}
          readOnly
          aria-label="견적 문의용 목록 미리보기"
          value={text}
          rows={14}
          className="min-h-60 w-full resize-none rounded-lg border border-hairline bg-surface p-3 font-mono text-xs leading-relaxed text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        />

        {copyState === 'copied' ? (
          <p
            role="status"
            className="text-sm font-medium text-primary-deep dark:text-primary"
          >
            견적 문의용 목록을 복사했어요.
          </p>
        ) : copyState === 'failed' ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            자동 복사가 막혔어요. 위 내용을 직접 선택해 복사해 주세요.
          </p>
        ) : null}

        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" size="lg" onClick={selectAll}>
            전체 선택
          </Button>
          <Button type="button" variant="cream" size="lg" onClick={handleCopy}>
            {copyState === 'copied' ? (
              <Check aria-hidden="true" />
            ) : (
              <Copy aria-hidden="true" />
            )}
            복사하기
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
