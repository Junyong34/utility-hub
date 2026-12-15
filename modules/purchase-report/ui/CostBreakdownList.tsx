import { formatCurrencyToKoreanUnits } from '@/shared/domain/money-formatting';
import type { CostBreakdownItem } from '@/modules/tools/home-buying-funds-calculator/public';
import { Button } from '@/shared/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card';
import { StatusBadge } from '@/shared/ui/status-badge';

export interface CostBreakdownListProps {
  breakdown: readonly CostBreakdownItem[];
  onEditCosts?: () => void;
}

export function CostBreakdownList({
  breakdown,
  onEditCosts,
}: CostBreakdownListProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-lg">
              구입·입주 비용 상세 (기본 조건)
            </CardTitle>
            <CardDescription>
              계약금·잔금과 취득세·중개보수·등기·입주비용·예비비의 산정 방식을
              구분해 표시합니다.
            </CardDescription>
          </div>
          {onEditCosts ? (
            <Button
              type="button"
              size="xs"
              variant="outline"
              className="print:hidden"
              onClick={onEditCosts}
            >
              비용·견적 수정하기
            </Button>
          ) : null}
        </div>
      </CardHeader>
      <CardContent>
        <ul className="divide-y divide-hairline-soft text-xs sm:text-sm">
          {breakdown.map(item => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-2 py-2.5"
            >
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-foreground">
                    {item.label}
                  </span>
                  <StatusBadge
                    tone={item.calculationMode === 'manual' ? 'ok' : 'neutral'}
                  >
                    {item.calculationMode === 'manual'
                      ? '직접 입력'
                      : '자동 추정'}
                  </StatusBadge>
                </div>
                {item.note ? (
                  <p className="text-xs text-muted-foreground">{item.note}</p>
                ) : null}
                {item.formula ? (
                  <p className="text-[11px] text-muted-foreground">
                    계산 근거: {item.formula}
                  </p>
                ) : null}
              </div>
              <span className="font-semibold text-foreground">
                {formatCurrencyToKoreanUnits(item.amount)}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
