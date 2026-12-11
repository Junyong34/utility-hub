'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';
import { getSharedSelectTriggerA11yProps } from '@/shared/ui/accessibility-helpers';

interface Option {
  value: string;
  label: string;
}

interface SharedSelectSwitcherProps {
  value: string;
  onValueChange: (value: string) => void;
  options: Option[];
  placeholder: string;
  triggerAriaLabel?: string;
  emptyLabel?: string;
  className?: string;
  size?: 'sm' | 'default';
  contentPosition?: 'item-aligned' | 'popper';
  contentAlign?: 'start' | 'center' | 'end';
}

export function SharedSelectSwitcher({
  value,
  onValueChange,
  options,
  placeholder,
  triggerAriaLabel,
  emptyLabel = '선택할 항목이 없습니다.',
  className = 'w-full sm:w-80',
  size = 'default',
  contentPosition = 'item-aligned',
  contentAlign = 'center',
}: SharedSelectSwitcherProps) {
  if (options.length <= 1) {
    return (
      <p className="text-sm text-muted-foreground">
        {options.length === 0
          ? emptyLabel
          : '현재 선택 가능한 항목이 하나입니다.'}
      </p>
    );
  }

  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger
        size={size}
        className={className}
        {...getSharedSelectTriggerA11yProps(triggerAriaLabel)}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent position={contentPosition} align={contentAlign}>
        {options.map(option => (
          <SelectItem key={option.value} value={option.value}>
            <span className="truncate">{option.label}</span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
