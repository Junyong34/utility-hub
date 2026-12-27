import { ShieldAlert } from 'lucide-react';
import { Badge } from '@/shared/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card';
import { StatusBadge, type StatusTone } from '@/shared/ui/status-badge';
import type { PurchaseReportResult } from '../domain/report.ts';

export interface PurchaseReportSummaryProps {
  report: PurchaseReportResult;
  complexName?: string;
  priceSourceLabel: string;
  isSampleData: boolean;
}

function mapStatusTone(
  tone: 'positive' | 'warning' | 'danger' | 'neutral'
): StatusTone {
  switch (tone) {
    case 'positive':
      return 'ok';
    case 'warning':
    case 'danger':
      return 'warning';
    case 'neutral':
      return 'neutral';
  }
}

export function PurchaseReportSummary({
  report,
  complexName,
  priceSourceLabel,
  isSampleData,
}: PurchaseReportSummaryProps) {
  return (
    <Card className="border-beige-deep">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-xl">
                <h2>
                  {complexName
                    ? `${complexName} 매수 자금 리포트`
                    : '개인 맞춤 매수 자금 리포트'}
                </h2>
              </CardTitle>
              {isSampleData ? (
                <Badge variant="cream">예시 조건·가상 단지 포함</Badge>
              ) : null}
            </div>
            <CardDescription className="mt-1">
              가격 출처: {priceSourceLabel} · DSR 기준{' '}
              {report.policyScope.dsrStatus === 'verified'
                ? `${report.policyScope.dsrEffectiveTo}까지 유효`
                : '확인 필요'}
            </CardDescription>
          </div>
          <Badge variant="dark" className="text-[11px]">
            브라우저 내부 실시간 계산
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 복수 판단 배지 동시 표시 */}
        <div className="space-y-2" aria-label="조건 충족 및 확인 필요 상태">
          <div className="flex flex-wrap gap-2">
            {report.statusBadges.map(badge => (
              <StatusBadge key={badge.code} tone={mapStatusTone(badge.tone)}>
                {badge.label}
              </StatusBadge>
            ))}
          </div>
          <ul className="space-y-1 text-xs text-muted-foreground">
            {report.statusBadges.map(badge => (
              <li key={badge.code}>• {badge.detail}</li>
            ))}
          </ul>
        </div>

        <p className="flex items-start gap-2 rounded-md border border-hairline-soft bg-canvas px-3 py-2 text-xs text-muted-foreground">
          <ShieldAlert
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-primary"
          />
          <span>
            이 결과는 입력 조건에 따른 시뮬레이션이며 은행 대출 승인이나 매수
            결론을 보장하지 않습니다. 추정 한도와 실제 은행
            심사(담보평가·금리·우대조건)는 다를 수 있습니다.
          </span>
        </p>
      </CardContent>
    </Card>
  );
}
