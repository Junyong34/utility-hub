'use client';

import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/shared/ui/class-names';
import { Input } from '@/shared/ui/input';
import { WonInput } from '@/shared/ui/won-input';

interface FieldText {
  name: string;
  label: string;
  /** 입력을 도와주는 말. 오류가 있으면 오류로 바뀐다. */
  hint: string;
  error?: string;
}

function describe({ name, error }: FieldText) {
  return {
    id: name,
    name,
    'aria-describedby': `${name}-hint`,
    'aria-invalid': error ? true : undefined,
  } as const;
}

function Hint({ name, hint, error }: FieldText) {
  return (
    <span
      id={`${name}-hint`}
      className={cn(
        'text-[13px] leading-snug break-keep',
        error ? 'text-destructive' : 'text-muted-foreground'
      )}
    >
      {error ?? hint}
    </span>
  );
}

/** 이름은 왼쪽, 입력란은 오른쪽 같은 선에 맞춘 한 줄 */
function FieldRow({
  field,
  unit,
  children,
}: {
  field: FieldText;
  unit?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="flex min-w-0 flex-col gap-0.5">
        <label
          htmlFor={field.name}
          className="text-[15px] leading-snug break-keep"
        >
          {field.label}
        </label>
        <Hint {...field} />
      </span>
      <span className="relative w-44 shrink-0">
        {children}
        {unit ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground"
          >
            {unit}
          </span>
        ) : null}
      </span>
    </div>
  );
}

const ROW_INPUT =
  'border-hairline-strong px-3 text-right text-base font-semibold tabular-nums md:text-base placeholder:font-normal';

/** 자주 고치는 소수라 작은 화살표 대신 숫자 자리를 넓힌다. */
const NO_SPINNER =
  '[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none';

type NativeProps = Omit<
  ComponentProps<typeof Input>,
  'type' | 'inputMode' | 'name' | 'className' | 'onChange'
>;

export function WonRow({
  placeholder,
  defaultValue,
  ...field
}: FieldText & Pick<NativeProps, 'placeholder' | 'defaultValue'>) {
  return (
    <FieldRow field={field} unit="원">
      <WonInput
        {...describe(field)}
        defaultValue={defaultValue}
        placeholder={placeholder}
        autoComplete="off"
        className={cn(ROW_INPUT, 'pr-9')}
      />
    </FieldRow>
  );
}

export function NumberRow({
  unit,
  step = 'any',
  defaultValue,
  ...field
}: FieldText & { unit: string } & Pick<NativeProps, 'step' | 'defaultValue'>) {
  return (
    <FieldRow field={field} unit={unit}>
      <Input
        {...describe(field)}
        type="number"
        inputMode="decimal"
        step={step}
        defaultValue={defaultValue}
        className={cn(ROW_INPUT, NO_SPINNER, 'pr-9')}
      />
    </FieldRow>
  );
}

export function DateRow({
  defaultValue,
  max,
  ...field
}: FieldText & Pick<NativeProps, 'defaultValue' | 'max'>) {
  return (
    <FieldRow field={field}>
      <Input
        {...describe(field)}
        type="date"
        max={max}
        defaultValue={defaultValue}
        className={ROW_INPUT}
      />
    </FieldRow>
  );
}

/** 결과를 가장 크게 바꾸는 두 금리는 크게 나란히 놓는다. */
export function RateField({
  defaultValue,
  isNew = false,
  ...field
}: Omit<FieldText, 'hint'> & {
  isNew?: boolean;
} & Pick<NativeProps, 'defaultValue'>) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
      <label htmlFor={field.name} className="text-sm font-semibold">
        {field.label}
      </label>
      <span className="relative">
        <Input
          id={field.name}
          name={field.name}
          type="number"
          inputMode="decimal"
          step="any"
          placeholder="0.00"
          defaultValue={defaultValue}
          aria-describedby="rate-hint"
          aria-invalid={field.error ? true : undefined}
          className={cn(
            NO_SPINNER,
            'h-16 pr-9 text-[1.75rem] font-bold tracking-tight tabular-nums md:text-[1.75rem] placeholder:text-hairline-strong',
            isNew ? 'border-primary-deep' : 'border-hairline-strong'
          )}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-lg text-muted-foreground"
        >
          %
        </span>
      </span>
    </div>
  );
}
