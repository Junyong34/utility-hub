import type { ReactNode } from 'react';
import {
  Field,
  FieldLabel,
  FieldDescription,
  FieldLegend,
  FieldSet,
} from './field';
import { Input } from './input';
import { WonInput } from './won-input';

export function FieldSection({
  title,
  children,
  hint,
}: {
  title: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <FieldSet className="min-w-0 gap-3">
      <FieldLegend className="text-lg font-semibold">{title}</FieldLegend>
      {hint && <FieldDescription>{hint}</FieldDescription>}
      <div className="grid min-w-0 gap-4 calculator-fields">{children}</div>
    </FieldSet>
  );
}
interface FieldProps {
  name: string;
  label: string;
  hint?: string;
  required?: boolean;
}
export function CalculatorField({
  name,
  label,
  hint,
  children,
}: { children: ReactNode } & FieldProps) {
  return (
    <Field className="min-w-0">
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      {children}
      {hint && <FieldDescription id={name + '-hint'}>{hint}</FieldDescription>}
    </Field>
  );
}
export function DateField({
  name,
  required = true,
  defaultValue,
  ...props
}: FieldProps & { defaultValue?: string }) {
  return (
    <CalculatorField name={name} {...props}>
      <Input
        type="date"
        id={name}
        name={name}
        required={required}
        defaultValue={defaultValue}
        aria-describedby={props.hint ? name + '-hint' : undefined}
      />
    </CalculatorField>
  );
}
export function Choice({
  name,
  options,
  onSelect,
  required = false,
  ...props
}: FieldProps & {
  options: readonly (readonly [string, string])[];
  onSelect?: (value: string) => void;
}) {
  return (
    <CalculatorField name={name} {...props}>
      <select
        id={name}
        name={name}
        required={required}
        onChange={event => onSelect?.(event.target.value)}
        aria-describedby={props.hint ? name + '-hint' : undefined}
        className="min-h-11 w-full min-w-0 rounded-md border border-input bg-canvas px-3 text-base focus-visible:ring-2 focus-visible:ring-ring md:text-sm"
      >
        <option value="">{required ? '선택하세요' : '확인 전'}</option>
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </CalculatorField>
  );
}

export function WonField({
  name,
  label,
  hint,
  required = true,
  min = 0,
  max,
}: FieldProps & { min?: number; max?: number }) {
  return (
    <CalculatorField name={name} label={label} hint={hint}>
      <WonInput
        id={name}
        name={name}
        required={required}
        min={min}
        max={max}
        placeholder={required ? undefined : '0'}
        aria-describedby={hint ? name + '-hint' : undefined}
      />
    </CalculatorField>
  );
}
