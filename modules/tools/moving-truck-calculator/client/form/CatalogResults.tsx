import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ExternalLink, Plus } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import type { VariantMatch } from '../../domain/catalog-search.ts';
import type {
  ItemDefinition,
  ItemVariant,
  SourceRef,
} from '../../domain/types.ts';
import { formatSize } from '../../ui/calculator/format.ts';

const FIRST_RESULTS = 8;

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
      <h3 className="text-sm font-semibold">
        바로 담을 수 있는 규격 {matches.length}개
      </h3>
      <ul className="flex flex-col gap-2">
        {shown.map(match => (
          <VariantOption
            key={match.variant.id}
            itemName={match.item?.name ?? null}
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
          className="h-11"
          onClick={() => setShowAll(true)}
        >
          {hiddenCount}개 더 보기
        </Button>
      ) : null}
    </div>
  );
}

/** 규격이 여럿인 품목에서 하나를 고른다. */
export function ItemVariantPicker({
  item,
  counts,
  onAdd,
  onAddOwnSize,
  onBack,
}: {
  item: ItemDefinition;
  counts: ReadonlyMap<string, number>;
  onAdd: (variant: ItemVariant) => void;
  onAddOwnSize: () => void;
  onBack: () => void;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), []);

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex items-center gap-1">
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
          className="min-w-0 font-semibold break-keep outline-none"
        >
          {item.name} 규격 고르기
        </h3>
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground break-keep">
        제품 하나를 예로 든 크기예요. 우리 집 제품과 다르면 직접 잰 크기를 넣어
        주세요.
      </p>
      <ul className="flex flex-col gap-2">
        {item.variants.map(variant => (
          <VariantOption
            key={variant.id}
            itemName={null}
            variant={variant}
            count={counts.get(variant.id) ?? 0}
            onAdd={() => onAdd(variant)}
          />
        ))}
      </ul>
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="self-start"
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
  variant,
  count,
  onAdd,
}: {
  itemName: string | null;
  variant: ItemVariant;
  count: number;
  onAdd: () => void;
}) {
  const [source] = variant.sources;
  const name = itemName ? `${itemName} ${variant.label}` : variant.label;
  return (
    <li className="flex items-start justify-between gap-2 rounded-lg border border-hairline bg-canvas py-2 pr-1 pl-3">
      <div className="min-w-0 flex-1 py-1">
        <p className="text-body-sm font-medium break-keep wrap-anywhere">
          {name}
        </p>
        <p className="text-caption text-muted-foreground tabular-nums break-keep wrap-break-word">
          {formatSize(variant.size)}
        </p>
        {source ? <SourceLink source={source} /> : null}
        {count > 0 ? (
          <p className="text-caption font-semibold">{count}개 담음</p>
        ) : null}
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon-lg"
        aria-label={`${name} 담기`}
        onClick={onAdd}
      >
        <Plus
          aria-hidden="true"
          className="text-primary-deep dark:text-primary"
        />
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
              className="ml-1 inline size-3 align-[-0.1em]"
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
