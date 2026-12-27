import type { ReactNode } from 'react';

export function PrintPageFrame({
  title,
  unitLabel,
  printedOn,
  pageNumber,
  pageCount,
  children,
}: {
  title: string;
  unitLabel: string;
  printedOn: string;
  pageNumber: number;
  pageCount: number;
  children: ReactNode;
}) {
  return (
    <section
      data-print-page
      aria-label={`보고서 ${pageNumber}쪽`}
      className="mx-auto w-full max-w-[210mm] rounded-lg border border-hairline bg-canvas p-6 text-[13px] leading-relaxed text-ink shadow-card sm:p-10 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none"
    >
      <div className="mb-5 flex items-end justify-between gap-4 border-b-2 border-ink pb-3">
        <div>
          <p className="text-xs text-slate">Zento 입주·이사 플래너</p>
          <h2 className="text-xl font-bold">{title}</h2>
          <p className="text-xs text-slate">
            {unitLabel ? `${unitLabel} · ` : ''}출력일 {printedOn}
          </p>
        </div>
        <p className="shrink-0 text-xs text-slate print:hidden">
          {pageNumber} / {pageCount}쪽
        </p>
      </div>
      <div className="flex flex-col gap-6">{children}</div>
      <p className="mt-6 border-t border-hairline pt-2 text-[11px] text-slate">
        zento.kr · 입력값은 사용자 기기에만 저장
      </p>
    </section>
  );
}

export function PrintSectionTitle({
  children,
  meta,
}: {
  children: ReactNode;
  meta?: ReactNode;
}) {
  return (
    <h3 className="mb-2 flex flex-wrap items-baseline gap-x-2 text-[15px] font-bold">
      {children}
      {meta ? (
        <span className="text-xs font-normal text-slate">{meta}</span>
      ) : null}
    </h3>
  );
}

export const PRINT_TABLE_CLASS =
  'w-full border-collapse text-left [&_td]:border-b [&_td]:border-hairline [&_td]:px-2 [&_td]:py-1.5 [&_th]:border-b [&_th]:border-ink/60 [&_th]:px-2 [&_th]:py-1.5 [&_th]:text-xs [&_th]:font-semibold [&_th]:text-slate';
