import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ExternalLink, Plus } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import type { VariantMatch } from '../../domain/catalog-search.ts';
import {
  formatPresetWidthRange,
  type ItemSizePreset,
} from '../../domain/size-presets.ts';
import type {
  ItemDefinition,
  ItemSize,
  ItemVariant,
  SourceRef,
} from '../../domain/types.ts';
import { formatSize } from '../../ui/calculator/format.ts';

const FIRST_RESULTS = 8;

function formatCompactSize(size: ItemSize): string {
  const fmt = (mm: number) => {
    const cm = mm / 10;
    return Number.isInteger(cm) ? String(cm) : cm.toFixed(1);
  };
  return `${fmt(size.widthMm)}×${fmt(size.depthMm)}×${fmt(size.heightMm)}cm`;
}

/** 검색에 맞는 규격. 많으면 앞의 몇 개만 먼저 보여준다. */
export function VariantResults({
  matches,
  counts,
  onAdd,
}: {
  matches: VariantMatch[];
  counts: ReadonlyMap<string, number>;
  onAdd: (match: VariantMatch) => void;
}) {
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? matches : matches.slice(0, FIRST_RESULTS);
  const hiddenCount = matches.length - shown.length;

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <h3 className="text-sm font-semibold">검색한 규격 {matches.length}개</h3>
      <ul className="divide-y divide-hairline-soft overflow-hidden rounded-lg border border-hairline bg-canvas">
        {shown.map(match => (
          <VariantOption
            key={match.variant.id}
            itemName={match.item?.name ?? null}
            isBox={!match.item}
            variant={match.variant}
            count={counts.get(match.variant.id) ?? 0}
            onAdd={() => onAdd(match)}
          />
        ))}
      </ul>
      {hiddenCount > 0 ? (
        <Button
          type="button"
          variant="outline"
          className="min-h-11"
          onClick={() => setShowAll(true)}
        >
          {hiddenCount}개 더 보기
        </Button>
      ) : null}
    </div>
  );
}

/** 규격이 여럿인 품목에서 흔한 크기 프리셋 또는 제조사 예시 규격을 고른다. */
export function ItemVariantPicker({
  item,
  counts,
  sizePresets = [],
  onPickPreset,
  onAdd,
  onAddOwnSize,
  onBack,
}: {
  item: ItemDefinition;
  counts: ReadonlyMap<string, number>;
  sizePresets?: readonly ItemSizePreset[];
  onPickPreset?: (preset: ItemSizePreset) => void;
  onAdd: (variant: ItemVariant) => void;
  onAddOwnSize: () => void;
  onBack: () => void;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), []);
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? item.variants : item.variants.slice(0, FIRST_RESULTS);
  const hiddenCount = item.variants.length - shown.length;
  const range = formatPresetWidthRange(sizePresets);

  return (
    <div className="flex min-w-0 flex-col gap-4 p-3">
      <div className="flex items-center gap-1 border-b border-hairline-soft pb-2">
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          aria-label="품목 목록으로 돌아가기"
          onClick={onBack}
        >
          <ArrowLeft aria-hidden="true" />
        </Button>
        <h3
          ref={headingRef}
          tabIndex={-1}
          className="min-w-0 text-base font-semibold break-keep outline-none"
        >
          {item.name} 규격 고르기
        </h3>
      </div>

      {sizePresets.length > 0 && onPickPreset ? (
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-col gap-0.5">
            <h4 className="text-sm font-semibold">흔한 크기로 골라 담기</h4>
            <p className="text-xs leading-relaxed text-muted-foreground break-keep">
              {range ? `${range} · ` : ''}선택 후 크기 수정 가능
            </p>
          </div>
          <div
            role="group"
            aria-label={`${item.name} 흔한 크기`}
            className="grid grid-cols-2 gap-1.5 @[26rem]/catalog:grid-cols-4"
          >
            {sizePresets.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onPickPreset(preset)}
                className="flex min-h-11 min-w-0 cursor-pointer flex-col items-start justify-center gap-0.5 rounded-lg border border-hairline bg-canvas px-2.5 py-2 text-start transition-colors outline-none hover:bg-cream-soft/70 focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-cream-soft"
              >
                <span className="w-full text-caption font-semibold break-keep wrap-anywhere">
                  {preset.label}
                </span>
                <span className="text-caption text-muted-foreground tabular-nums">
                  {formatCompactSize(preset.size)}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-col gap-0.5">
          <h4 className="text-sm font-semibold">제조사 예시 규격</h4>
          <p className="text-xs leading-relaxed text-muted-foreground break-keep">
            제품 하나를 예로 든 크기예요. 바로 담거나 수정할 수 있어요.
          </p>
        </div>
        <ul className="divide-y divide-hairline-soft overflow-hidden rounded-lg border border-hairline bg-canvas">
          {shown.map(variant => (
            <VariantOption
              key={variant.id}
              itemName={null}
              variant={variant}
              count={counts.get(variant.id) ?? 0}
              onAdd={() => onAdd(variant)}
            />
          ))}
        </ul>
        {hiddenCount > 0 ? (
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            onClick={() => setShowAll(true)}
          >
            {hiddenCount}개 더 보기
          </Button>
        ) : null}
      </div>

      <Button
        type="button"
        variant="outline"
        className="min-h-11 self-start"
        onClick={onAddOwnSize}
      >
        <Plus aria-hidden="true" />
        직접 잰 크기로 담기
      </Button>
    </div>
  );
}

function VariantOption({
  itemName,
  isBox = false,
  variant,
  count,
  onAdd,
}: {
  itemName: string | null;
  isBox?: boolean;
  variant: ItemVariant;
  count: number;
  onAdd: () => void;
}) {
  const [source] = variant.sources;
  const name = itemName ? `${itemName} ${variant.label}` : variant.label;
  return (
    <li className="flex items-start justify-between gap-2 py-2.5 pe-1.5 ps-3">
      <div className="min-w-0 flex-1 py-0.5">
        <p className="text-body-sm font-medium break-keep wrap-anywhere">
          {name}
        </p>
        <p className="text-caption text-muted-foreground tabular-nums break-keep wrap-break-word">
          {formatSize(variant.size)}
        </p>
        {source ? <SourceLink source={source} /> : null}
        {count > 0 ? (
          <p className="mt-0.5 text-caption font-semibold text-primary-deep dark:text-primary">
            {count}개 담음
          </p>
        ) : null}
      </div>
      <Button
        type="button"
        variant="ghost"
        className="h-11 px-2 text-caption"
        aria-label={`${name} ${isBox ? '박스 정보 입력' : '담기'}`}
        onClick={onAdd}
      >
        {isBox ? (
          '박스 정보 입력'
        ) : (
          <>
            <Plus
              aria-hidden="true"
              className="text-primary-deep dark:text-primary"
            />
            담기
          </>
        )}
      </Button>
    </li>
  );
}

/** 규격을 확인한 페이지와 날짜. */
export function SourceLink({ source }: { source: SourceRef }) {
  return (
    <div className="text-xs leading-relaxed text-muted-foreground break-keep wrap-anywhere">
      <p>
        {source.url ? (
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block py-1 underline underline-offset-2"
          >
            {source.title}
            <ExternalLink
              aria-hidden="true"
              className="ms-1 inline size-3 align-[-0.1em]"
            />
            <span className="sr-only"> (새 창)</span>
          </a>
        ) : (
          source.title
        )}{' '}
        <span className="whitespace-nowrap">· {source.checkedOn} 확인</span>
      </p>
      {source.note ? <p>{source.note}</p> : null}
    </div>
  );
}
