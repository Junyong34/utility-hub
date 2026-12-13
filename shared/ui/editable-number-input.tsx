'use client';

import { useState, type ComponentPropsWithoutRef } from 'react';
import { Input } from './input';

type EditableNumberProps = Omit<
  ComponentPropsWithoutRef<'input'>,
  'value' | 'type' | 'defaultValue'
> & {
  value: string | number;
  type: 'number' | 'text';
};

/**
 * 금리·기간은 입력 도중 빈칸이나 최솟값보다 작은 첫 자리가 될 수 있다.
 * 원화 텍스트는 부모의 쉼표 포맷을 그대로 쓰고 삭제한 순간의 빈칸만 유지한다.
 */
export function EditableNumberInput({
  value,
  type,
  onChange,
  onBlur,
  ...props
}: EditableNumberProps) {
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <Input
      {...props}
      type={type}
      value={draft ?? value}
      onChange={event => {
        const field = event.currentTarget;
        const raw = field.value;
        if (type === 'text') {
          setDraft(raw === '' ? '' : null);
          onChange?.(event);
          return;
        }
        setDraft(raw.replace(/^0+(?=\d)/, ''));
        // 빈칸을 0%로 계산하지 않는다. 명시적으로 입력한 0은 유효하다.
        if (raw !== '' && Number.isFinite(field.valueAsNumber)) {
          onChange?.(event);
        }
      }}
      onBlur={event => {
        setDraft(null);
        onBlur?.(event);
      }}
    />
  );
}
