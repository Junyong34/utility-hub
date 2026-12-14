import type { ReactNode } from 'react';
import {
  Field,
  FieldLabel,
  FieldDescription,
  FieldLegend,
  FieldSet,
} from './field';
import { Input } from './input';
import { FormSelect } from './select';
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
  value,
  required = false,
  ...props
}: FieldProps & {
  options: readonly (readonly [string, string])[];
  onSelect?: (value: string) => void;
  value?: string;
}) {
  const placeholder = required ? '선택하세요' : '확인 전';

  return (
    <CalculatorField name={name} {...props}>
      <FormSelect
        id={name}
        name={name}
        value={value}
        required={required}
        placeholder={placeholder}
        emptyOptionLabel={required ? undefined : placeholder}
        options={options.map(([val, label]) => ({ value: val, label }))}
        onValueChange={onSelect}
        ariaDescribedBy={props.hint ? name + '-hint' : undefined}
        triggerClassName="text-base md:text-sm"
      />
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
