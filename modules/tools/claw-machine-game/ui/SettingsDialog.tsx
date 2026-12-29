import { Settings } from 'lucide-react';

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog';

import { DIFFICULTIES, DIFFICULTY_IDS } from '../domain/difficulty.ts';
import { DOLL_COUNTS, type PlaySettings } from '../domain/play-settings.ts';

function Choices<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { value: T; name: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-lg font-bold">{label}</legend>
      <div className="flex rounded-2xl bg-[#ffe3ad] p-1">
        {options.map(option => (
          <label
            key={option.value}
            className="grid h-12 flex-1 cursor-pointer place-items-center rounded-xl font-bold has-checked:bg-[#211712] has-checked:text-[#fffaf0] has-focus-visible:outline-3 has-focus-visible:outline-[#c94b00]"
          >
            <input
              type="radio"
              name={`claw-${label}`}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** 판 사이에만 연다. 고르면 바로 바뀐다. */
export function SettingsDialog({
  settings,
  disabled,
  onChange,
}: {
  settings: PlaySettings;
  disabled: boolean;
  onChange: (settings: PlaySettings) => void;
}) {
  return (
    <Dialog>
      <DialogTrigger
        disabled={disabled}
        className="flex h-11 items-center gap-1.5 rounded-full bg-[#fff8e7] px-4 font-bold text-[#211712] disabled:opacity-50"
      >
        <Settings aria-hidden className="size-5" />
        설정
      </DialogTrigger>
      <DialogContent className="max-w-md gap-6 break-keep border-0 bg-[#fff8e7] text-[#211712]">
        <DialogTitle className="text-2xl font-bold">설정</DialogTitle>
        <Choices
          label="인형 개수"
          value={settings.dollCount}
          options={DOLL_COUNTS.map(count => ({
            value: count,
            name: `${count}개`,
          }))}
          onChange={dollCount => onChange({ ...settings, dollCount })}
        />
        <div>
          <Choices
            label="난이도"
            value={settings.difficulty}
            options={DIFFICULTY_IDS.map(id => ({
              value: id,
              name: DIFFICULTIES[id].name,
            }))}
            onChange={difficulty => onChange({ ...settings, difficulty })}
          />
          <p aria-live="polite" className="mt-2">
            {DIFFICULTIES[settings.difficulty].summary}
          </p>
        </div>
        <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4 has-focus-visible:outline-3 has-focus-visible:outline-[#c94b00]">
          <span>
            <span className="block text-lg font-bold">집게 위치 가이드</span>
            집게가 내려갈 자리를 고리와 점선으로 보여 줘요
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={settings.showsGuide}
            onChange={event =>
              onChange({ ...settings, showsGuide: event.target.checked })
            }
            className="peer sr-only"
          />
          <span
            aria-hidden
            className="flex h-8 w-14 shrink-0 rounded-full bg-[#b8a48c] p-1 before:size-6 before:rounded-full before:bg-white peer-checked:bg-[#c94b00] peer-checked:before:translate-x-6 motion-safe:before:transition"
          />
        </label>
        <DialogDescription className="text-[#5c4a40]">
          인형 개수나 난이도를 바꾸면 인형이 새로 놓여요. 동전과 바구니는
          그대로예요.
        </DialogDescription>
        <DialogClose className="h-13 rounded-2xl bg-[#211712] font-bold text-[#fffaf0]">
          확인
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
