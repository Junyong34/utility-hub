import * as React from 'react';

import { Button } from '@/shared/ui/button';
import { EditableNumberInput } from '@/shared/ui/editable-number-input';
import { Label } from '@/shared/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import { cn } from '@/shared/ui/class-names';

interface AmountInputQuickAction {
  amount: number;
  label: string;
  onSelect: () => void;
}

interface AmountInputFieldProps {
  className?: string;
  errorText?: string;
  id: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  /** 바깥에서 레이블을 연결했으면 생략한다. */
  label?: string;
  onChange: (value: string) => void;
  placeholder: string;
  quickActions: AmountInputQuickAction[];
  summaryText?: string;
  tooltipContent?: string;
  unitText?: string;
  value: string;
}

function AmountInputField({
  className,
  errorText,
  id,
  inputMode = 'numeric',
  label,
  onChange,
  placeholder,
  quickActions,
  summaryText,
  tooltipContent,
  unitText,
  value,
}: AmountInputFieldProps) {
  return (
    <div className={cn('space-y-2', className)}>
      {label ? (
        <div className="flex items-baseline justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <Label htmlFor={id} className="text-base font-bold">
              {label}
            </Label>
            {tooltipContent ? (
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    aria-label={`${label} 도움말`}
                    className="inline-flex size-5 shrink-0 items-center justify-center rounded-full border border-hairline-strong bg-surface text-[11px] font-semibold leading-none text-muted-foreground transition-colors duration-150 hover:border-primary/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    ?
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  className="w-64 p-3 text-xs leading-relaxed text-foreground shadow-card"
                >
                  <p className="whitespace-pre-line">{tooltipContent}</p>
                </PopoverContent>
              </Popover>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <div className="flex min-w-0 flex-[1_1_13rem] items-center gap-2">
          <EditableNumberInput
            id={id}
            type="text"
            inputMode={inputMode}
            value={value}
            onChange={event => onChange(event.target.value)}
            placeholder={placeholder}
            aria-invalid={errorText ? true : undefined}
            aria-describedby={errorText ? `${id}-error` : undefined}
            className="text-lg max-w-full md:max-w-md"
          />
          {unitText ? (
            <span className="text-base font-semibold text-foreground min-w-fit">
              {unitText}
            </span>
          ) : null}
        </div>
        {/* 좁은 화면에서 줄이 바뀌어도 버튼이 밀리지 않게 버튼 아래에 둔다. */}
        {summaryText ? (
          <div className="max-md:order-last max-md:basis-full">
            <span className="inline-flex min-h-8 items-center rounded-full border border-primary/15 bg-primary/8 px-3 py-1 text-sm font-medium text-primary-text wrap-anywhere">
              {summaryText}
            </span>
          </div>
        ) : null}

        {quickActions.length > 0 ? (
          <div className="flex min-w-0 basis-full flex-wrap items-center gap-2">
            {quickActions.map(action => (
              <Button
                key={`${action.label}-${action.amount}`}
                type="button"
                variant="outline"
                size="xs"
                onClick={action.onSelect}
                className="h-auto min-h-8 max-w-full whitespace-normal wrap-anywhere rounded-md px-3"
              >
                {action.label}
              </Button>
            ))}
          </div>
        ) : null}
      </div>

      {/* 버튼을 누르는 중에 나타나도 버튼이 밀리지 않게 아래에 둔다. */}
      {errorText ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-sm leading-relaxed text-destructive"
        >
          {errorText}
        </p>
      ) : null}
    </div>
  );
}

export { AmountInputField };
