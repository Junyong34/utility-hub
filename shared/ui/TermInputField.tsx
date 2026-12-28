'use client';

import {
  termToMonths,
  type TermInput,
  type TermUnit,
} from '@/shared/domain/term-input';
import { EditableNumberInput } from './editable-number-input';
import { QuickActionButton } from './QuickActionButton';
import { ToggleGroup, ToggleGroupItem } from './toggle-group';

interface TermInputFieldProps {
  id: string;
  /** 화면 읽기 프로그램과 안내 문구에 쓰는 이름 (예: 상환 기간) */
  name: string;
  unit?: TermUnit | null;
  value: string;
  extraMonths: number;
  yearSteps: readonly number[];
  monthSteps: readonly number[];
  onUnitChange: (unit: TermUnit) => void;
  onValueChange: (value: string) => void;
  onAdd: (amount: number) => void;
}

/** 년·월 단위로 입력하는 기간. 연 단위에서 남는 개월을 함께 보여 준다. */
export function TermInputField({
  id,
  name,
  unit,
  value,
  extraMonths,
  yearSteps,
  monthSteps,
  onUnitChange,
  onValueChange,
  onAdd,
}: TermInputFieldProps) {
  const isYear = unit === 'year';
  const term: TermInput = { value: Number(value) || 0, extraMonths };
  const months = unit ? termToMonths(term, unit) : 0;
  const unitText = isYear
    ? extraMonths > 0
      ? `년 ${extraMonths}개월`
      : '년'
    : '개월';
  const hintId = `${id}-hint`;
  const hasRemainder = isYear && extraMonths > 0;

  return (
    <div className="space-y-3">
      <ToggleGroup
        type="single"
        value={unit ?? ''}
        onValueChange={next => {
          if (next) onUnitChange(next as TermUnit);
        }}
        aria-label={`${name} 단위`}
        className="justify-start gap-2"
      >
        <ToggleGroupItem value="year" variant="outline" aria-label="년">
          년
        </ToggleGroupItem>
        <ToggleGroupItem value="month" variant="outline" aria-label="월">
          월
        </ToggleGroupItem>
      </ToggleGroup>

      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <EditableNumberInput
            id={id}
            type="number"
            inputMode="numeric"
            min={hasRemainder ? 0 : 1}
            max={isYear ? 50 : 600}
            // 0을 그대로 두면 무엇을 해야 하는지 알려 주는 안내가 가려진다.
            value={months > 0 ? value : ''}
            onChange={event => onValueChange(event.target.value)}
            placeholder={
              unit ? `${name}을 입력하세요` : '년/월 단위를 먼저 선택하세요'
            }
            disabled={!unit}
            aria-describedby={hasRemainder ? hintId : undefined}
            className="h-10 text-base disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>
        {unit ? (
          <span className="min-w-fit text-base font-semibold text-foreground">
            {unitText}
          </span>
        ) : null}
      </div>

      {hasRemainder ? (
        <p id={hintId} className="text-sm text-muted-foreground">
          총 {months}개월로 계산해요. 연수를 새로 입력하면 {extraMonths}개월은
          빠집니다.
        </p>
      ) : null}

      {unit ? (
        <div className="flex flex-wrap gap-2 pt-2">
          {(isYear ? yearSteps : monthSteps).map(step => (
            <QuickActionButton
              key={step}
              label={`+${step}${isYear ? '년' : '개월'}`}
              onClick={() => onAdd(step)}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
