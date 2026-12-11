'use client';

import Image from 'next/image';
import { useId, useMemo, useRef, useState } from 'react';
import {
  CheckIcon,
  ChevronDownIcon,
  LandmarkIcon,
  PencilLineIcon,
  SearchIcon,
  XIcon,
} from 'lucide-react';

import { cn } from '@/shared/ui/class-names';
import { Input } from '@/shared/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import {
  filterPlannerBanks,
  getBankChoice,
  getBankSymbolCode,
} from '../../public';

const OPTION_CLASS =
  'flex min-h-10 w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-sm leading-[1.4] text-foreground transition-colors hover:bg-cream-soft focus-visible:bg-cream-soft focus-visible:outline-none';

function BankIcon({
  bank,
  custom = false,
}: {
  bank: string;
  custom?: boolean;
}) {
  if (custom) {
    return (
      <span
        aria-hidden="true"
        className="inline-flex size-5 shrink-0 items-center justify-center rounded-[5px] bg-cream-soft text-primary-deep ring-1 ring-primary/20"
      >
        <PencilLineIcon className="size-3" />
      </span>
    );
  }

  const code = getBankSymbolCode(bank);

  if (code) {
    return (
      <span
        aria-hidden="true"
        className="inline-flex size-5 shrink-0 items-center justify-center overflow-hidden rounded-[5px] bg-on-dark ring-1 ring-hairline"
      >
        <Image
          src={`/images/banks/${code}.png`}
          alt=""
          width={20}
          height={20}
          unoptimized
        />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className="inline-flex size-5 shrink-0 items-center justify-center rounded-[5px] bg-surface text-muted-foreground ring-1 ring-hairline"
    >
      <LandmarkIcon className="size-3.5" />
    </span>
  );
}

/** 은행 선택(아이콘·검색 지원). 목록에 없는 은행은 `기타 (직접 입력)`으로 이름을 적는다. */
export function BankField({
  value,
  onChange,
  ariaLabel,
}: {
  value: string;
  onChange: (bank: string) => void;
  ariaLabel: string;
}) {
  // 직접 입력 중에는 이름이 목록과 같아지거나 비어도 입력칸을 유지한다.
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const listboxId = useId();
  const customInputRef = useRef<HTMLInputElement>(null);

  const choice = getBankChoice(value);
  const isCustom = isTyping || choice === 'custom';
  const filteredBanks = useMemo(() => filterPlannerBanks(query), [query]);
  const trimmedQuery = query.trim();

  const closeMenu = () => {
    setOpen(false);
    setQuery('');
  };

  const selectListed = (bank: string) => {
    setIsTyping(false);
    onChange(bank);
    closeMenu();
  };

  const clearSelection = () => {
    setIsTyping(false);
    onChange('');
    closeMenu();
  };

  const selectCustom = (prefill = '') => {
    setIsTyping(true);
    onChange(prefill);
    closeMenu();
    window.requestAnimationFrame(() => customInputRef.current?.focus());
  };

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Popover
        open={open}
        onOpenChange={nextOpen => {
          setOpen(nextOpen);
          if (!nextOpen) setQuery('');
        }}
      >
        <PopoverTrigger asChild>
          <button
            type="button"
            role="combobox"
            aria-expanded={open}
            aria-controls={listboxId}
            aria-label={ariaLabel}
            className={cn(
              'flex h-11 w-full min-w-0 items-center justify-between gap-2 rounded-md border border-input bg-canvas px-3 text-left text-base leading-[1.4] transition-colors outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30',
              !isCustom && choice === 'empty' && 'text-muted-foreground'
            )}
          >
            <span className="flex min-w-0 items-center gap-2">
              {isCustom ? (
                <>
                  <BankIcon bank="" custom />
                  <span className="truncate text-foreground">
                    기타 (직접 입력)
                  </span>
                </>
              ) : choice === 'listed' ? (
                <>
                  <BankIcon bank={value} />
                  <span className="truncate text-foreground">{value}</span>
                </>
              ) : (
                <>
                  <LandmarkIcon
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground"
                  />
                  <span className="truncate">은행 선택</span>
                </>
              )}
            </span>
            <ChevronDownIcon
              aria-hidden="true"
              className={cn(
                'size-4 shrink-0 text-muted-foreground transition-transform duration-150',
                open && 'rotate-180'
              )}
            />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-(--radix-popover-trigger-width) min-w-60 rounded-lg border-hairline-strong bg-popover p-0 shadow-card"
        >
          <div className="flex items-center gap-2 border-b border-hairline-soft px-3 py-2">
            <SearchIcon
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground"
            />
            <input
              type="search"
              aria-label="은행 검색"
              placeholder="은행 이름 검색 (예: 국민, 카뱅)"
              value={query}
              onChange={event => setQuery(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Enter' && filteredBanks.length === 1) {
                  event.preventDefault();
                  selectListed(filteredBanks[0]);
                }
              }}
              className="w-full min-w-0 bg-transparent text-base leading-[1.4] text-foreground outline-none placeholder:text-muted-foreground md:text-sm [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button
                type="button"
                aria-label="검색어 지우기"
                onClick={() => setQuery('')}
                className="shrink-0 rounded-sm p-0.5 text-muted-foreground hover:text-foreground"
              >
                <XIcon aria-hidden="true" className="size-3.5" />
              </button>
            ) : null}
          </div>

          <div
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel}
            className="max-h-64 overflow-y-auto overscroll-contain p-1"
          >
            {!trimmedQuery && (choice !== 'empty' || isCustom) ? (
              <button
                type="button"
                role="option"
                aria-selected={false}
                onClick={clearSelection}
                className={cn(OPTION_CLASS, 'text-muted-foreground')}
              >
                <span className="truncate">선택 안 함</span>
              </button>
            ) : null}

            {filteredBanks.map(bank => {
              const selected = !isCustom && value === bank;
              return (
                <button
                  key={bank}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => selectListed(bank)}
                  className={cn(
                    OPTION_CLASS,
                    selected && 'bg-cream-soft font-medium'
                  )}
                >
                  <BankIcon bank={bank} />
                  <span className="min-w-0 flex-1 truncate">{bank}</span>
                  {selected ? (
                    <CheckIcon
                      aria-hidden="true"
                      className="size-4 shrink-0 text-primary"
                    />
                  ) : null}
                </button>
              );
            })}

            {filteredBanks.length === 0 && trimmedQuery ? (
              <div className="px-2.5 py-3 text-center">
                <p className="text-xs leading-[1.45] text-muted-foreground">
                  ‘{trimmedQuery}’에 맞는 은행이 없어요.
                </p>
                <button
                  type="button"
                  onClick={() => selectCustom(trimmedQuery)}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-hairline-strong bg-canvas px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-cream-soft"
                >
                  <PencilLineIcon aria-hidden="true" className="size-3.5" />‘
                  {trimmedQuery}’ 직접 입력하기
                </button>
              </div>
            ) : null}

            <div className="my-1 border-t border-hairline-soft pt-1">
              <button
                type="button"
                role="option"
                aria-selected={isCustom}
                onClick={() => selectCustom(isCustom ? value : '')}
                className={cn(
                  OPTION_CLASS,
                  isCustom && 'bg-cream-soft font-medium'
                )}
              >
                <BankIcon bank="" custom />
                <span className="min-w-0 flex-1 truncate">
                  기타 (직접 입력)
                </span>
                {isCustom ? (
                  <CheckIcon
                    aria-hidden="true"
                    className="size-4 shrink-0 text-primary"
                  />
                ) : null}
              </button>
            </div>
          </div>
        </PopoverContent>
      </Popover>
      {isCustom ? (
        <Input
          ref={customInputRef}
          aria-label={`${ariaLabel} 직접 입력`}
          placeholder="은행 이름"
          value={value}
          maxLength={40}
          onFocus={() => setIsTyping(true)}
          onChange={event => onChange(event.target.value)}
        />
      ) : null}
    </div>
  );
}
