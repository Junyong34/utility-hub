import { ACQUISITION_TAX_POLICY } from '../public.ts';
import { AcquisitionTaxRateTable } from './AcquisitionTaxRateTable.tsx';

/** 주택 취득세 세율표·감면·신고기한 및 법령 출처 안내 */
export function AcquisitionTaxGuideSection() {
  const { area85Guide, checkedAt, outOfScopeNotice, sources } =
    ACQUISITION_TAX_POLICY;

  return (
    <section
      aria-labelledby="acquisition-tax-guide-title"
      className="space-y-5 rounded-xl border border-hairline-soft bg-surface p-5 sm:p-6"
    >
      <div>
        <h2
          id="acquisition-tax-guide-title"
          className="text-xl font-bold text-foreground"
        >
          주택 취득세 세율표와 계산 기준
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          취득세는 취득 후 보유 주택 수, 조정대상지역 여부, 전용면적 85㎡ 초과
          여부, 생애최초·일시적 2주택 조건에 따라 달라집니다.
        </p>
      </div>

      <AcquisitionTaxRateTable />

      <div className="rounded-lg border border-hairline-soft bg-canvas px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        <ul className="list-disc space-y-1.5 pl-4">
          <li>
            <strong className="text-foreground">전용면적 85㎡ 기준:</strong>{' '}
            {area85Guide}
          </li>
          <li>
            <strong className="text-foreground">생애최초 감면:</strong>{' '}
            무주택자가 12억 원 이하 주택을 생애 최초로 취득할 때 산출된
            취득세에서 최대 200만 원까지 공제되며, 지방교육세는 감면 전 산출세액
            기준으로 계산됩니다.
          </li>
          <li>
            <strong className="text-foreground">신고·납부 기한:</strong> 매매
            취득일(보통 잔금일)로부터 60일 이내에 신고·납부해야 하며, 그 전에
            소유권 이전등기를 신청하면 등기 신청 접수일까지 내야 합니다.
            토지거래허가 전에 대금을 완납했다면 관할 세무부서에 기한을 계산하는
            기준일을 확인하세요.
          </li>
          <li>
            <strong className="text-foreground">계산 범위 밖:</strong>{' '}
            {outOfScopeNotice}
          </li>
        </ul>

        <p className="mt-3">
          기준일: {checkedAt} · 본 결과는 참고용 추정치이며, 실제 과세 여부는
          계약 조건·지자체 고시·세무 확인에 따라 달라질 수 있습니다.
        </p>

        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          {sources.map(source => (
            <li key={source.url}>
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-deep underline underline-offset-4 dark:text-primary"
              >
                {source.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
