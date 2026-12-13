import { ACQUISITION_TAX_POLICY } from '../public.ts';

/** 접힘 가능한 주택 매매 취득세 세율표 (Server Component 호환) */
export function AcquisitionTaxRateTable() {
  return (
    <details className="group rounded-lg border border-hairline-soft bg-canvas px-4 py-3">
      <summary className="cursor-pointer list-none text-sm font-bold text-foreground [&::-webkit-details-marker]:hidden">
        <span className="flex items-center justify-between gap-2">
          <span>주택 유상승계취득(매매) 세율표 펼쳐 보기</span>
          <span className="text-xs font-medium text-muted-foreground group-open:hidden">
            펼치기
          </span>
          <span className="hidden text-xs font-medium text-muted-foreground group-open:inline">
            접기
          </span>
        </span>
      </summary>

      <div className="@container/rates mt-4 space-y-3">
        <p className="text-xs text-muted-foreground @min-[35rem]/rates:hidden">
          표를 좌우로 밀어 전체 세율을 확인하세요.
        </p>
        <div
          className="overflow-x-auto"
          role="region"
          tabIndex={0}
          aria-label="주택 취득 세율표"
        >
          <table className="w-full min-w-[560px] text-start text-xs">
            <thead>
              <tr className="border-b border-hairline-soft text-muted-foreground">
                <th className="pb-2 pe-3 font-medium">취득 후 주택 수</th>
                <th className="pb-2 pe-3 font-medium">지역·특례 조건</th>
                <th className="pb-2 pe-3 font-medium">취득세율</th>
                <th className="pb-2 pe-3 font-medium">지방교육세</th>
                <th className="pb-2 font-medium">농어촌특별세</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline-soft">
              {ACQUISITION_TAX_POLICY.rateTableRows.map(row => (
                <tr key={`${row.housesAfter}-${row.areaCondition}`}>
                  <td className="py-2 pe-3 font-semibold text-foreground">
                    {row.housesAfter}
                  </td>
                  <td className="py-2 pe-3 text-muted-foreground">
                    {row.areaCondition}
                  </td>
                  <td className="py-2 pe-3 font-medium tabular-nums text-foreground">
                    {row.acquisitionRate}
                  </td>
                  <td className="py-2 pe-3 tabular-nums text-muted-foreground">
                    {row.localEducationRate}
                  </td>
                  <td className="py-2 tabular-nums text-muted-foreground">
                    {row.ruralSpecialRate}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-xs text-muted-foreground">
          확인 기준일: {ACQUISITION_TAX_POLICY.checkedAt}
        </p>
      </div>
    </details>
  );
}
