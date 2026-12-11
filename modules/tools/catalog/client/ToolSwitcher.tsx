'use client';

import {
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDownIcon } from 'lucide-react';

import type { ToolNavigationItem } from '../../../../shared/contracts/tool-manifest.ts';
import { getSharedSelectTriggerA11yProps } from '@/shared/ui/accessibility-helpers';
import { cn } from '@/shared/ui/class-names';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';
import { groupToolNavigationItems } from '../domain/switcher-order.ts';
import { useToolNavigationItems } from './catalog-context.tsx';

interface ToolSwitcherProps {
  currentToolId: string;
  items?: readonly ToolNavigationItem[];
  className?: string;
  size?: 'sm' | 'default';
  triggerAriaLabel?: string;
}

export function ToolSwitcher({
  currentToolId,
  items: injectedItems,
  className,
  size = 'default',
  triggerAriaLabel = '도구 선택',
}: ToolSwitcherProps) {
  const router = useRouter();
  const contextItems = useToolNavigationItems();
  const items = injectedItems ?? contextItems;

  const [isOpen, setIsOpen] = useState(false);
  const [showOtherGroups, setShowOtherGroups] = useState(false);
  const otherGroupsId = useId();
  const contentRef = useRef<HTMLDivElement | null>(null);
  const toggleButtonRef = useRef<HTMLButtonElement | null>(null);

  const groupedNavigation = useMemo(
    () => groupToolNavigationItems(items, currentToolId),
    [items, currentToolId]
  );

  const { currentGroup, otherGroups } = groupedNavigation;
  const hasCurrentGroup =
    currentGroup !== null && currentGroup.items.length > 0;
  const hasOtherGroups = otherGroups.length > 0;
  const areOtherGroupsVisible = !hasCurrentGroup || showOtherGroups;
  const otherToolsCount = useMemo(
    () => otherGroups.reduce((sum, group) => sum + group.items.length, 0),
    [otherGroups]
  );

  const handleOpenChange = (nextOpen: boolean) => {
    setIsOpen(nextOpen);
    if (!nextOpen) {
      setShowOtherGroups(false);
    }
  };

  const handleToolChange = (toolId: string) => {
    if (toolId !== currentToolId) {
      router.push(`/tools/${toolId}`);
    }
  };

  const focusOptionEdge = (
    target: 'last-current' | 'first-other' | 'active'
  ) => {
    const contentNode = contentRef.current;
    if (!contentNode) {
      return;
    }

    const optionNodes = Array.from(
      contentNode.querySelectorAll<HTMLElement>(
        '[role="option"]:not([data-disabled])'
      )
    );
    if (optionNodes.length === 0) {
      return;
    }

    if (target === 'active') {
      const checkedOption =
        optionNodes.find(
          node => node.getAttribute('aria-selected') === 'true'
        ) ?? optionNodes[0];
      checkedOption?.focus({ preventScroll: true });
      return;
    }

    const currentCount = currentGroup?.items.length ?? 0;
    if (target === 'last-current') {
      const candidate =
        currentCount > 0
          ? (optionNodes[currentCount - 1] ?? optionNodes[0])
          : optionNodes[0];
      candidate?.focus({ preventScroll: true });
      return;
    }

    const firstOther = optionNodes[currentCount] ?? optionNodes[0];
    firstOther?.focus({ preventScroll: true });
  };

  const handleContentKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (
      event.key === 'Tab' &&
      hasCurrentGroup &&
      hasOtherGroups &&
      toggleButtonRef.current
    ) {
      event.preventDefault();
      if (document.activeElement !== toggleButtonRef.current) {
        toggleButtonRef.current.focus();
      } else if (event.shiftKey) {
        focusOptionEdge('active');
      }
    }
  };

  const handleToggleKeyDown = (
    event: ReactKeyboardEvent<HTMLButtonElement>
  ) => {
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      event.stopPropagation();
      focusOptionEdge('last-current');
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      event.stopPropagation();
      if (areOtherGroupsVisible) {
        focusOptionEdge('first-other');
      } else {
        focusOptionEdge('active');
      }
      return;
    }

    if (event.key === ' ' || event.key === 'Enter') {
      event.stopPropagation();
    }
  };

  if (items.length <= 1) {
    return (
      <p className="text-sm text-muted-foreground">
        현재 사용 가능한 유일한 도구입니다.
      </p>
    );
  }

  return (
    <Select
      value={currentToolId}
      open={isOpen}
      onOpenChange={handleOpenChange}
      onValueChange={handleToolChange}
    >
      <SelectTrigger
        size={size}
        className={cn('w-full sm:w-80', className)}
        {...getSharedSelectTriggerA11yProps(triggerAriaLabel)}
      >
        <SelectValue placeholder="도구를 선택하세요" />
      </SelectTrigger>
      <SelectContent
        ref={contentRef}
        position="popper"
        align="end"
        onKeyDown={handleContentKeyDown}
        className="min-w-56"
      >
        {hasCurrentGroup ? (
          <SelectGroup>
            <SelectLabel className="flex items-center justify-between gap-2 px-2 py-1.5 text-xs font-semibold text-primary-deep dark:text-primary">
              <span>{currentGroup.groupName}</span>
              <span className="rounded-full bg-cream-soft px-1.5 py-0.5 text-[10px] font-semibold text-primary-deep dark:bg-cream/40 dark:text-primary">
                현재 그룹
              </span>
            </SelectLabel>
            {currentGroup.items.map(tool => (
              <SelectItem key={tool.id} value={tool.id}>
                <span className="truncate">{tool.name}</span>
              </SelectItem>
            ))}
          </SelectGroup>
        ) : null}

        {hasCurrentGroup && hasOtherGroups ? (
          <>
            <SelectSeparator />
            <div role="presentation" className="p-1">
              <button
                ref={toggleButtonRef}
                type="button"
                aria-expanded={showOtherGroups}
                aria-controls={otherGroupsId}
                onClick={() => setShowOtherGroups(prev => !prev)}
                onKeyDown={handleToggleKeyDown}
                className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground focus-visible:outline-none"
              >
                <span>
                  {showOtherGroups
                    ? '다른 그룹 접기'
                    : `다른 그룹 보기 (${otherToolsCount}개)`}
                </span>
                <ChevronDownIcon
                  aria-hidden="true"
                  className={cn(
                    'size-3.5 shrink-0 transition-transform duration-150 motion-reduce:transition-none',
                    showOtherGroups && 'rotate-180'
                  )}
                />
              </button>
            </div>
          </>
        ) : null}

        {hasOtherGroups && areOtherGroupsVisible ? (
          <div id={otherGroupsId}>
            {otherGroups.map((group, index) => (
              <div key={group.groupId}>
                {(hasCurrentGroup || index > 0) && <SelectSeparator />}
                <SelectGroup>
                  <SelectLabel className="px-2 py-1 text-xs font-semibold text-muted-foreground">
                    {group.groupName}
                  </SelectLabel>
                  {group.items.map(tool => (
                    <SelectItem key={tool.id} value={tool.id}>
                      <span className="truncate">{tool.name}</span>
                    </SelectItem>
                  ))}
                </SelectGroup>
              </div>
            ))}
          </div>
        ) : null}
      </SelectContent>
    </Select>
  );
}
