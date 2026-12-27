import type { PlanComparison } from './result-view.ts';
import { viewedArea } from './screen-targets.ts';

export function ComparisonTable({
  comparison,
}: {
  comparison: PlanComparison;
}) {
  return (
    <div
      {...viewedArea('comparison')}
      data-testid="comparison"
      className="min-w-0"
    >
      <table className="w-full table-fixed text-left text-sm">
        <caption className="sr-only">원래 목록과 줄인 목록 비교</caption>
        <thead>
          <tr className="border-b border-hairline-strong">
            <td className="w-[30%]" />
            <th scope="col" className="py-2 pr-2 font-semibold">
              원래 목록
            </th>
            <th scope="col" className="py-2 font-semibold">
              줄인 목록
            </th>
          </tr>
        </thead>
        <tbody>
          {comparison.rows.map(row => (
            <tr
              key={row.label}
              className="border-b border-hairline-soft align-top"
            >
              <th
                scope="row"
                className="py-2 pr-2 font-normal break-keep text-muted-foreground"
              >
                {row.label}
              </th>
              <td className="py-2 pr-2 break-keep tabular-nums wrap-anywhere">
                {row.original}
              </td>
              <td className="py-2 font-medium break-keep tabular-nums wrap-anywhere">
                {row.reduced}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
