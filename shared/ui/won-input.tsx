'use client';

import type { ComponentProps } from 'react';
import {
  formatNumberWithCommas,
  parseWonAmount,
} from '@/shared/domain/money-formatting';
import { Input } from '@/shared/ui/input';

interface WonRange {
  min?: number;
  max?: number;
}

type WonInputProps = Omit<
  ComponentProps<typeof Input>,
  'type' | 'inputMode' | 'min' | 'max' | 'value' | 'onChange'
> &
  WonRange;

export function formatAndValidateWonInput(
  input: HTMLInputElement,
  { min = 0, max = Number.MAX_SAFE_INTEGER }: WonRange = {},
  inputType?: string
): void {
  const { value, selectionStart } = input;
  const amount = parseWonAmount(value);
  if (amount === null) {
    input.setCustomValidity(
      value === '' ? '' : '금액을 원 단위의 정수로 입력해 주세요.'
    );
    return;
  }

  if (amount < min) {
    input.setCustomValidity(
      `${formatNumberWithCommas(min)}원 이상 입력해 주세요.`
    );
  } else if (amount > max) {
    input.setCustomValidity(
      `${formatNumberWithCommas(max)}원 이하로 입력해 주세요.`
    );
  } else {
    input.setCustomValidity('');
  }

  const formatted = formatNumberWithCommas(amount);
  if (value === formatted) return;

  // 콤마가 새로 생겨도 커서 오른쪽의 숫자 개수를 유지한다.
  let trailingDigits = value
    .slice(selectionStart ?? value.length)
    .replaceAll(/\D/g, '').length;
  let caret = formatted.length;
  while (caret > 0 && trailingDigits > 0) {
    caret -= 1;
    if (formatted[caret] !== ',') trailingDigits -= 1;
  }
  if (inputType !== 'deleteContentForward' && formatted[caret - 1] === ',') {
    caret -= 1;
  }

  input.value = formatted;
  input.setSelectionRange(caret, caret);
}

export function WonInput({ min, max, ...props }: WonInputProps) {
  return (
    <Input
      {...props}
      type="text"
      inputMode="numeric"
      onChange={({ currentTarget, nativeEvent }) =>
        formatAndValidateWonInput(
          currentTarget,
          { min, max },
          nativeEvent instanceof InputEvent ? nativeEvent.inputType : undefined
        )
      }
    />
  );
}
