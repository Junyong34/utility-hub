import type { ScheduleCategoryId } from '../../public';

/** 일정 분류 색 (app/globals.css `--schedule-*`). 항상 분류 이름과 함께 쓴다. */
export const SCHEDULE_COLOR_CLASS: Record<
  ScheduleCategoryId,
  { dot: string; bar: string; soft: string }
> = {
  finance: {
    dot: 'bg-schedule-finance',
    bar: 'border-l-schedule-finance',
    soft: 'bg-schedule-finance/12',
  },
  construction: {
    dot: 'bg-schedule-construction',
    bar: 'border-l-schedule-construction',
    soft: 'bg-schedule-construction/12',
  },
  grout: {
    dot: 'bg-schedule-grout',
    bar: 'border-l-schedule-grout',
    soft: 'bg-schedule-grout/12',
  },
  cleaning: {
    dot: 'bg-schedule-cleaning',
    bar: 'border-l-schedule-cleaning',
    soft: 'bg-schedule-cleaning/12',
  },
  delivery: {
    dot: 'bg-schedule-delivery',
    bar: 'border-l-schedule-delivery',
    soft: 'bg-schedule-delivery/12',
  },
  moving: {
    dot: 'bg-schedule-moving',
    bar: 'border-l-schedule-moving',
    soft: 'bg-schedule-moving/12',
  },
};
