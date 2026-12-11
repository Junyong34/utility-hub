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
import {
  NATIONAL_HOUSING_BOND_GUIDE_ROWS,
  NATIONAL_HOUSING_BOND_GUIDE_TITLE,
} from '../../ui';

export function NationalHousingBondInfoDialog() {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button
          type="button"
          aria-label="국민주택채권 실부담액 상세 설명 열기"
          className="inline-flex items-center rounded border border-hairline-strong bg-surface px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors duration-150 hover:border-primary/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          기준표
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent className="flex max-h-[calc(100dvh-32px)] w-[calc(100vw-32px)] max-w-3xl flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
        <AlertDialogHeader className="shrink-0 justify-items-start border-b border-hairline-soft px-5 pt-5 pb-3 text-left">
          <AlertDialogTitle className="w-full text-left">
            {NATIONAL_HOUSING_BOND_GUIDE_TITLE}
          </AlertDialogTitle>
          <AlertDialogDescription className="w-full text-left text-xs leading-5">
            주택 시가표준액 구간에 따라 서울·광역시와 기타지역의 의무매입률이
            다르게 적용됩니다.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <div className="overflow-x-auto rounded-lg border border-hairline">
            <table className="w-full min-w-[420px] border-collapse text-sm">
              <thead className="bg-surface">
                <tr className="border-b border-hairline">
                  <th
                    className="border-r border-hairline px-3 py-3 text-left font-semibold"
                    rowSpan={2}
                  >
                    구분
                  </th>
                  <th
                    className="border-r border-hairline px-3 py-3 text-left font-semibold"
                    rowSpan={2}
                  >
                    시가표준액
                  </th>
                  <th
                    className="px-3 py-3 text-center font-semibold"
                    colSpan={2}
                  >
                    의무매입률
                  </th>
                </tr>
                <tr className="border-b border-hairline">
                  <th className="border-r border-hairline px-3 py-3 text-center font-semibold">
                    서울·광역시
                  </th>
                  <th className="px-3 py-3 text-center font-semibold">
                    기타지역
                  </th>
                </tr>
              </thead>
              <tbody>
                {NATIONAL_HOUSING_BOND_GUIDE_ROWS.map((row, index) => (
                  <tr
                    key={row.standardPrice}
                    className={
                      index < NATIONAL_HOUSING_BOND_GUIDE_ROWS.length - 1
                        ? 'border-b border-hairline-soft'
                        : ''
                    }
                  >
                    {index === 0 ? (
                      <td
                        className="border-r border-hairline px-4 py-3 align-middle font-medium"
                        rowSpan={NATIONAL_HOUSING_BOND_GUIDE_ROWS.length}
                      >
                        주택
                      </td>
                    ) : null}
                    <td className="border-r border-hairline px-4 py-3">
                      {row.standardPrice}
                    </td>
                    <td className="border-r border-hairline px-4 py-3 text-center tabular-nums">
                      {row.metroRate}
                    </td>
                    <td className="px-4 py-3 text-center tabular-nums">
                      {row.otherRate}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <AlertDialogFooter className="m-0 shrink-0 rounded-none border-t border-hairline-soft bg-surface/60 px-5 py-3">
          <AlertDialogCancel>닫기</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
