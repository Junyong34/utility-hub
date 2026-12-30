'use client';

import * as React from 'react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { Calendar as CalendarIcon } from 'lucide-react';

import { cn } from '@/shared/ui/class-names';
import { Button } from '@/shared/ui/button';
import { Calendar, type CalendarProps } from '@/shared/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';

interface DatePickerProps {
  date: Date | undefined;
  onDateChange: (date: Date | undefined) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  closeOnSelect?: boolean;
  calendarProps?: Omit<CalendarProps, 'mode' | 'selected' | 'onSelect'>;
}

export function DatePicker({
  date,
  onDateChange,
  placeholder = '날짜 선택',
  disabled = false,
  className,
  closeOnSelect = false,
  calendarProps,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false);

  const { onQuickActionSelect, ...resolvedCalendarProps } = calendarProps ?? {};

  const handleSelect = React.useCallback(
    (nextDate: Date | undefined) => {
      onDateChange(nextDate);

      if (closeOnSelect && nextDate) {
        setOpen(false);
      }
    },
    [closeOnSelect, onDateChange]
  );

  const handleQuickActionSelect = React.useCallback(
    (nextDate: Date) => {
      onDateChange(nextDate);
      onQuickActionSelect?.(nextDate);

      if (closeOnSelect) {
        setOpen(false);
      }
    },
    [closeOnSelect, onDateChange, onQuickActionSelect]
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          disabled={disabled}
          className={cn(
            'w-full justify-start text-left font-normal',
            !date && 'text-muted-foreground',
            className
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4" />
          {date ? format(date, 'PPP', { locale: ko }) : placeholder}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto overflow-hidden p-0" align="start">
        <Calendar
          mode="single"
          selected={date}
          onSelect={handleSelect}
          onQuickActionSelect={handleQuickActionSelect}
          initialFocus
          {...resolvedCalendarProps}
        />
      </PopoverContent>
    </Popover>
  );
}
