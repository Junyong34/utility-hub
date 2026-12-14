'use client';

import * as React from 'react';
import { Select as SelectPrimitive } from 'radix-ui';

import { cn } from '@/shared/ui/class-names';
import {
  createDismissOnBackController,
  getBrowserBackHost,
  type DismissOnBackController,
} from '@/shared/ui/dismiss-on-back';
import { ChevronDownIcon, CheckIcon, ChevronUpIcon } from 'lucide-react';

const EMPTY_SELECT_VALUE = '__zento_select_empty__';

function Select({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  onValueChange,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Root>) {
  const instanceId = React.useId();
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const isControlled = openProp !== undefined;
  const isOpen = isControlled ? openProp : uncontrolledOpen;

  const onOpenChangeRef = React.useRef(onOpenChange);
  React.useEffect(() => {
    onOpenChangeRef.current = onOpenChange;
  }, [onOpenChange]);

  const onValueChangeRef = React.useRef(onValueChange);
  React.useEffect(() => {
    onValueChangeRef.current = onValueChange;
  }, [onValueChange]);

  const closedBySelectionRef = React.useRef(false);
  const controllerRef = React.useRef<DismissOnBackController | null>(null);

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) {
        closedBySelectionRef.current = false;
      }
      if (!isControlled) {
        setUncontrolledOpen(nextOpen);
      }
      onOpenChangeRef.current?.(nextOpen);
    },
    [isControlled]
  );

  const handleValueChange = React.useCallback((nextValue: string) => {
    closedBySelectionRef.current = true;
    onValueChangeRef.current?.(nextValue);
  }, []);

  React.useEffect(() => {
    const host = getBrowserBackHost();
    if (!host) {
      return;
    }

    if (!controllerRef.current) {
      controllerRef.current = createDismissOnBackController(
        instanceId,
        host.history,
        host.getCurrentUrl
      );
    }
    const controller = controllerRef.current;

    if (!isOpen) {
      const preserveHistory = closedBySelectionRef.current;
      closedBySelectionRef.current = false;
      controller.onClose({ preserveHistory });
      return;
    }

    controller.onOpen();

    return host.subscribePopState(() => {
      if (controller.onPopState()) {
        closedBySelectionRef.current = false;
        if (!isControlled) {
          setUncontrolledOpen(false);
        }
        onOpenChangeRef.current?.(false);
      }
    });
  }, [instanceId, isControlled, isOpen]);

  return (
    <SelectPrimitive.Root
      data-slot="select"
      open={isOpen}
      onOpenChange={handleOpenChange}
      onValueChange={handleValueChange}
      {...props}
    />
  );
}

function SelectGroup({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Group>) {
  return (
    <SelectPrimitive.Group
      data-slot="select-group"
      className={cn('scroll-my-1 p-1', className)}
      {...props}
    />
  );
}

function SelectValue({
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Value>) {
  return <SelectPrimitive.Value data-slot="select-value" {...props} />;
}

function SelectTrigger({
  className,
  size = 'default',
  children,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Trigger> & {
  size?: 'sm' | 'default';
}) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      className={cn(
        "border-input data-placeholder:text-muted-foreground dark:bg-input/30 dark:hover:bg-input/50 focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 gap-1.5 rounded-md border bg-canvas py-2 pe-3 ps-4 text-sm transition-colors select-none focus-visible:ring-2 aria-invalid:ring-3 data-[size=default]:h-11 data-[size=sm]:h-9 data-[size=sm]:rounded-md *:data-[slot=select-value]:gap-1.5 [&_svg:not([class*='size-'])]:size-4 flex w-fit items-center justify-between whitespace-nowrap outline-none disabled:cursor-not-allowed disabled:opacity-50 *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center [&_svg]:pointer-events-none [&_svg]:shrink-0",
        className
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        <ChevronDownIcon className="text-muted-foreground size-4 pointer-events-none" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

function SelectContent({
  className,
  children,
  position = 'popper',
  align = 'start',
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Content>) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        data-slot="select-content"
        data-align-trigger={position === 'item-aligned'}
        className={cn(
          'bg-popover text-popover-foreground data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0 data-closed:zoom-out-95 data-open:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 ring-foreground/10 min-w-36 rounded-lg shadow-md ring-1 duration-100 relative z-50 max-h-[min(var(--radix-select-content-available-height),50dvh,22rem)] origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto data-[align-trigger=true]:animate-none',
          position === 'popper' &&
            'data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 rtl:data-[side=left]:translate-x-1 data-[side=right]:translate-x-1 rtl:data-[side=right]:-translate-x-1 data-[side=top]:-translate-y-1',
          className
        )}
        position={position}
        align={align}
        {...props}
      >
        <SelectScrollUpButton />
        <SelectPrimitive.Viewport
          data-position={position}
          className={cn(
            'p-1',
            position === 'popper' &&
              'w-full min-w-(--radix-select-trigger-width)'
          )}
        >
          {children}
        </SelectPrimitive.Viewport>
        <SelectScrollDownButton />
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}

function SelectLabel({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Label>) {
  return (
    <SelectPrimitive.Label
      data-slot="select-label"
      className={cn('text-muted-foreground px-1.5 py-1 text-xs', className)}
      {...props}
    />
  );
}

function SelectItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        "focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground gap-1.5 rounded-md py-2 pe-8 ps-2.5 text-sm [&_svg:not([class*='size-'])]:size-4 *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2 relative flex w-full cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
        className
      )}
      {...props}
    >
      <span className="pointer-events-none absolute end-2 flex size-4 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <CheckIcon className="pointer-events-none" />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  );
}

function SelectSeparator({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Separator>) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn('bg-border -mx-1 my-1 h-px pointer-events-none', className)}
      {...props}
    />
  );
}

function SelectScrollUpButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollUpButton>) {
  return (
    <SelectPrimitive.ScrollUpButton
      data-slot="select-scroll-up-button"
      className={cn(
        "bg-popover z-10 flex cursor-default items-center justify-center py-1 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <ChevronUpIcon />
    </SelectPrimitive.ScrollUpButton>
  );
}

function SelectScrollDownButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollDownButton>) {
  return (
    <SelectPrimitive.ScrollDownButton
      data-slot="select-scroll-down-button"
      className={cn(
        "bg-popover z-10 flex cursor-default items-center justify-center py-1 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <ChevronDownIcon />
    </SelectPrimitive.ScrollDownButton>
  );
}

export interface FormSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface FormSelectProps {
  id?: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  options: readonly FormSelectOption[];
  placeholder?: string;
  /** 빈 값(선택 해제) 항목을 드롭다운에 함께 표시할 때 사용할 라벨 */
  emptyOptionLabel?: string;
  required?: boolean;
  disabled?: boolean;
  size?: 'sm' | 'default';
  ariaDescribedBy?: string;
  ariaLabel?: string;
  triggerClassName?: string;
  onValueChange?: (value: string) => void;
}

function FormSelect({
  id,
  name,
  value: valueProp,
  defaultValue = '',
  options,
  placeholder,
  emptyOptionLabel,
  required,
  disabled,
  size = 'default',
  ariaDescribedBy,
  ariaLabel,
  triggerClassName,
  onValueChange,
}: FormSelectProps) {
  const isControlled = valueProp !== undefined;
  const [uncontrolledValue, setUncontrolledValue] =
    React.useState(defaultValue);
  const currentValue = isControlled ? valueProp : uncontrolledValue;

  const emptyOptionFromList = options.find(option => option.value === '');
  const resolvedEmptyLabel = emptyOptionLabel ?? emptyOptionFromList?.label;
  const resolvedPlaceholder = placeholder ?? resolvedEmptyLabel ?? '선택하세요';
  const nonEmptyOptions = options.filter(option => option.value !== '');

  const handleValueChange = (next: string) => {
    const normalized = next === EMPTY_SELECT_VALUE ? '' : next;
    if (!isControlled) {
      setUncontrolledValue(normalized);
    }
    onValueChange?.(normalized);
  };

  return (
    <Select
      name={name}
      value={currentValue}
      onValueChange={handleValueChange}
      required={required}
      disabled={disabled}
    >
      <SelectTrigger
        id={id}
        size={size}
        aria-describedby={ariaDescribedBy}
        aria-label={ariaLabel}
        className={cn('w-full min-w-0', triggerClassName)}
      >
        <SelectValue placeholder={resolvedPlaceholder} />
      </SelectTrigger>
      <SelectContent>
        {resolvedEmptyLabel && !required ? (
          <SelectItem value={EMPTY_SELECT_VALUE}>
            {resolvedEmptyLabel}
          </SelectItem>
        ) : null}
        {nonEmptyOptions.map(option => (
          <SelectItem
            key={option.value}
            value={option.value}
            disabled={option.disabled}
            data-option-value={option.value}
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export {
  FormSelect,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
};
