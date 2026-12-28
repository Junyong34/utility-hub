'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Label } from '@/shared/ui/label';
import { EditableNumberInput } from '@/shared/ui/editable-number-input';
import type { HomeBuyingInput } from '../../public';
import { ARIA_LABELS, FIELD_LABELS, FIELD_TOOLTIPS } from '../../ui';
import { FieldHelpPopover } from './FieldHelpPopover';

interface AdvancedOptionsCardProps {
  input: HomeBuyingInput;
  onChange: (updates: Partial<HomeBuyingInput>) => void;
}

export function AdvancedOptionsCard({
  input,
  onChange,
}: AdvancedOptionsCardProps) {
  return (
    <Card aria-label={ARIA_LABELS.advancedOptionsCard}>
      <CardHeader>
        <CardTitle role="heading" aria-level={2}>
          고급 옵션
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* 예비비 비율 */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Label htmlFor="contingencyRatio" className="text-base font-bold">
              {FIELD_LABELS.contingencyRatio}
            </Label>
            <FieldHelpPopover
              label={FIELD_LABELS.contingencyRatio}
              content={FIELD_TOOLTIPS.contingencyRatio}
            />
          </div>
          <div className="flex items-center gap-2">
            <EditableNumberInput
              id="contingencyRatio"
              type="number"
              min={0}
              step="any"
              inputMode="decimal"
              value={input.contingencyRatio}
              onChange={e =>
                onChange({
                  contingencyRatio: Math.max(0, e.currentTarget.valueAsNumber),
                })
              }
              placeholder="5"
              className="max-w-[200px]"
              aria-label={ARIA_LABELS.contingencyRatioInput}
            />
            <span className="text-base font-semibold">%</span>
          </div>
          <p className="text-xs text-muted-foreground">
            예상치 못한 비용에 대비한 예비비입니다. 3~10% 권장합니다.
            <br />* 예비비는 부대비용(세금 + 실비용)을 기준으로 계산되며,
            계약금과 잔금은 제외됩니다.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
