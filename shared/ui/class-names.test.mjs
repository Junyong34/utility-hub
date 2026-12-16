import assert from 'node:assert/strict';
import test from 'node:test';

import { cn } from './class-names.ts';

test('custom_font_size_tokens_preserve_text_color_when_merged', () => {
  assert.equal(
    cn('bg-ink text-on-dark text-caption font-semibold', 'text-caption'),
    'bg-ink text-on-dark font-semibold text-caption'
  );
  assert.equal(
    cn('bg-primary text-primary-foreground', 'text-body-sm'),
    'bg-primary text-primary-foreground text-body-sm'
  );
  assert.equal(
    cn('text-foreground text-caption', 'text-muted-foreground'),
    'text-caption text-muted-foreground'
  );
});

test('custom_font_size_tokens_replace_earlier_font_size_classes', () => {
  assert.equal(
    cn('text-xs text-foreground', 'text-caption'),
    'text-foreground text-caption'
  );
  assert.equal(
    cn('text-caption text-foreground', 'text-body-sm'),
    'text-foreground text-body-sm'
  );
});
