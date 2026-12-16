import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

const CUSTOM_TEXT_SIZE_TOKENS = [
  'hero-display',
  'display-lg',
  'heading-1',
  'stat-display',
  'heading-2',
  'heading-3',
  'heading-4',
  'heading-5',
  'subtitle',
  'body-md',
  'body-sm',
  'caption',
  'micro',
  'micro-uppercase',
  'button-md',
  'code-md',
] as const;

const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: [...CUSTOM_TEXT_SIZE_TOKENS] }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
