import { AlertTriangle } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/shared/ui/button';
import type {
  PreCalcNotice,
  PreCalcNoticeId,
} from '../domain/pre-calc-notices.ts';

export interface PreCalcNoticePanelProps {
  notices: readonly PreCalcNotice[];
  onSelectNoticeAction?: (id: PreCalcNoticeId) => void;
  landPermitCheck?: ReactNode;
}

export function PreCalcNoticePanel({
  notices,
  onSelectNoticeAction,
  landPermitCheck,
}: PreCalcNoticePanelProps) {
  if (notices.length === 0 && !landPermitCheck) {
    return null;
  }

  return (
    <section
      aria-label="계산 전 외부 변수 및 미확정 조건 안내"
      className="space-y-3 rounded-xl border border-beige-deep bg-cream-soft p-4"
    >
      <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <AlertTriangle aria-hidden="true" className="size-4 text-primary" />
        <h2>계산 결과를 해석하기 전에 먼저 확인해 주세요</h2>
      </div>
      <ul className="space-y-2.5 text-xs">
        {landPermitCheck}
        {notices.map(notice => (
          <li
            key={notice.id}
            data-notice-id={notice.id}
            className="flex flex-col gap-2 rounded-lg border border-hairline-soft bg-canvas p-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="font-semibold text-foreground">{notice.title}</p>
              <p className="mt-0.5 text-muted-foreground">{notice.message}</p>
            </div>
            {onSelectNoticeAction ? (
              <Button
                type="button"
                size="xs"
                variant="outline"
                className="shrink-0 print:hidden"
                onClick={() => onSelectNoticeAction(notice.id)}
              >
                {notice.actionLabel}
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
