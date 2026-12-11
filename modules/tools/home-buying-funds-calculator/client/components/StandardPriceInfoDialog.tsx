'use client';

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/shared/ui/alert-dialog';
import { FIELD_LABELS, STANDARD_PRICE_GUIDE_SECTIONS } from '../../ui';

export function StandardPriceInfoDialog() {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button
          type="button"
          aria-label={`${FIELD_LABELS.standardPrice} 상세 설명 열기`}
          className="inline-flex items-center rounded border border-hairline-strong bg-surface px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors duration-150 hover:border-primary/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          안내
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent className="flex max-h-[calc(100dvh-32px)] w-[calc(100vw-32px)] max-w-2xl flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <AlertDialogHeader className="shrink-0 justify-items-start border-b border-hairline-soft px-5 pt-5 pb-3 text-left">
          <AlertDialogTitle className="w-full text-left">
            시가표준액 안내
          </AlertDialogTitle>
          <AlertDialogDescription className="w-full text-left text-xs leading-5">
            조회 경로와 분양아파트 입력 기준을 한 번에 확인할 수 있습니다.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {STANDARD_PRICE_GUIDE_SECTIONS.map(section => (
            <section
              key={section.title}
              className="space-y-2 text-sm leading-6"
            >
              <h3 className="text-base font-semibold text-foreground">
                {section.title}
              </h3>
              <p className="text-muted-foreground">{section.body}</p>
              {section.items ? (
                <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                  {section.items.map(item => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
        </div>

        <AlertDialogFooter className="m-0 shrink-0 rounded-none border-t border-hairline-soft bg-surface/60 px-5 py-3">
          <AlertDialogCancel>닫기</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
