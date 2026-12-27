import { useId, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, Minus, Plus } from 'lucide-react';
import { flushSync } from 'react-dom';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { FormSelect } from '@/shared/ui/select';
import { MAX_ROW_QUANTITY, MIN_ROW_QUANTITY } from '../../domain/limits.ts';
import {
  getSizePresets,
  type ItemSizePreset,
} from '../../domain/size-presets.ts';
import type {
  InventoryRow,
  ItemSize,
  ItemVariant,
  MovingDataSet,
  SpaceId,
} from '../../domain/types.ts';
import { formatSize } from '../../ui/calculator/format.ts';
import { SizeComparison } from '../../ui/calculator/SizeComparison.tsx';
import { SPACES } from '../../ui/calculator/spaces.ts';
import { getBrands, type Asset } from './asset-catalog.ts';
import type { AssetImageKey } from './asset-image.ts';
import { AssetImage } from './AssetImage.tsx';
import {
  createBoxRow,
  createCustomRow,
  createOwnSizeRow,
  createVariantRow,
} from './draft-editing.ts';
import { Fieldset, TextField } from './editor-fields.tsx';
import {
  BOX_NAMES,
  createRowForm,
  getMatchingPresetId,
  getMatchingVariantId,
  parseRowForm,
  patchModule,
  patchPiece,
  selectVariant,
  type FormErrors,
  type RowForm,
} from './row-form.ts';
import { SourceLink } from './SourceLink.tsx';
import { parseLength, parseQuantity } from './units.ts';

/** 목록에 담을 때 실제 ID로 바꾼다. */
const NEW_ROW_ID = 'new';

/** 규격이 많으면 앞의 몇 개만 먼저 보여준다. */
const FIRST_VARIANTS = 6;

function createInitialRow(asset: Asset): InventoryRow {
  if (asset.kind === 'box') return createBoxRow(NEW_ROW_ID, asset.variant);
  const { item, variantId } = asset;
  const variant =
    item.variants.find(({ id }) => id === variantId) ?? item.variants[0];
  return variant
    ? createVariantRow(NEW_ROW_ID, 'item', variant, {
        itemId: item.id,
        name: item.name,
        spaceId: item.spaceId,
      })
    : createOwnSizeRow(NEW_ROW_ID, item);
}

function OptionButton({
  image,
  label,
  size,
  selected,
  onSelect,
}: {
  image?: AssetImageKey;
  label: string;
  size: ItemSize;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        'flex min-h-13 min-w-0 cursor-pointer flex-col items-start justify-center gap-0.5 rounded-lg border px-2.5 py-1.5 text-start transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
        selected
          ? 'border-primary bg-cream text-primary-deep ring-1 ring-primary ring-inset dark:bg-primary/15 dark:text-primary'
          : 'border-hairline bg-canvas hover:border-hairline-strong'
      )}
    >
      {image ? (
        <AssetImage
          {...image}
          className="aspect-4/3 w-full rounded-md bg-asset-tile object-contain p-1"
        />
      ) : null}
      <span className="text-caption font-semibold break-keep wrap-anywhere">
        {label}{' '}
      </span>
      <span className="text-caption text-muted-foreground tabular-nums">
        {formatSize(size)}
      </span>
    </button>
  );
}

/** 고른 짐의 크기와 수량을 정해 담는다. */
export function AssetConfig({
  asset,
  data,
  headingRef,
  onAdd,
  onEditDetails,
  onBack,
}: {
  asset: Asset;
  data: MovingDataSet;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  /** 담지 못하면 이유를 돌려준다. */
  onAdd: (row: InventoryRow) => string | null;
  onEditDetails: (row: InventoryRow) => void;
  onBack: () => void;
}) {
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [form, setForm] = useState<RowForm>(() =>
    createRowForm(createInitialRow(asset))
  );
  const [errors, setErrors] = useState<FormErrors>({});
  const [addError, setAddError] = useState<string | null>(null);

  const { item } = asset;
  const variants: ItemVariant[] = item ? item.variants : data.boxPresets;
  const brands = item ? getBrands(variants) : [];
  const [brand, setBrand] = useState<string | null>(() =>
    asset.kind === 'item' ? asset.brand : null
  );
  const [showAll, setShowAll] = useState(false);
  const presets = item ? getSizePresets(item.id) : [];
  const variantId = getMatchingVariantId(form, variants);
  const variant = variants.find(current => current.id === variantId);
  const presetId = variant ? null : getMatchingPresetId(form, presets);
  const brandVariants = variants.filter(
    current => brand === null || current.brand === brand
  );
  // 고른 규격은 접힌 목록에서도 보이게 남긴다.
  const shownVariants = brandVariants.filter(
    (current, index) =>
      showAll || index < FIRST_VARIANTS || current.id === variantId
  );
  const hiddenCount = brandVariants.length - shownVariants.length;
  const part = form.parts?.[0] ?? null;
  const name = item ? item.name : asset.variant.label;
  const quantity = parseQuantity(form.quantity, {
    min: MIN_ROW_QUANTITY,
    max: MAX_ROW_QUANTITY,
  });

  const update = (next: RowForm) => {
    setForm(next);
    setErrors({});
    setAddError(null);
  };
  /** 다른 규격의 통 나눔을 이어 쓰지 않도록 새 행에서 다시 시작한다. */
  const choosePreset = (preset: ItemSizePreset) =>
    update({
      ...createRowForm({
        ...createCustomRow(NEW_ROW_ID, 'item', {
          itemId: form.itemId,
          name: form.name,
          spaceId: form.spaceId,
        }),
        size: preset.size,
      }),
      quantity: form.quantity,
    });

  /** 확인이 필요한 칸이 있으면 그 칸으로 옮기고 null을 돌려준다. */
  const readRow = (): InventoryRow | null => {
    const parsed = parseRowForm(form, variants);
    if (parsed.ok) return parsed.row;
    flushSync(() => setErrors(parsed.errors));
    const [firstKey] = Object.keys(parsed.errors);
    formRef.current
      ?.querySelector<HTMLElement>(`[id="${id}${firstKey}"]`)
      ?.focus();
    return null;
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const row = readRow();
    if (!row) return;
    const error = onAdd(row);
    if (error) setAddError(error);
    else update({ ...form, quantity: '1' });
  };
  const step = (delta: number) =>
    update({
      ...form,
      quantity: String(
        Math.min(
          MAX_ROW_QUANTITY,
          Math.max(
            MIN_ROW_QUANTITY,
            (quantity.ok ? quantity.value : MIN_ROW_QUANTITY) + delta
          )
        )
      ),
    });

  const toMm = (text: string) => {
    const parsed = parseLength(text, form.unit);
    return parsed.ok ? parsed.value : 0;
  };
  const lengthFields = (
    [
      ['width', '가로'],
      ['depth', '깊이'],
      ['height', '높이'],
    ] as const
  ).map(([field, label]) => {
    const key = part ? `parts.0.${field}` : field;
    return (
      <TextField
        key={key}
        id={`${id}${key}`}
        label={label}
        suffix={form.unit}
        inputMode="decimal"
        value={(part ?? form.piece)[field]}
        error={errors[key]}
        onChange={value =>
          update(
            part
              ? patchModule(form, { [field]: value })
              : patchPiece(form, { [field]: value })
          )
        }
      />
    );
  });

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={submit}
      aria-labelledby={`${id}title`}
      className="flex min-w-0 flex-col gap-5"
    >
      <div className="flex min-w-0 flex-col gap-5">
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            className="-ms-2.5"
            aria-label="짐 목록으로 돌아가기"
            onClick={onBack}
          >
            <ArrowLeft aria-hidden="true" />
          </Button>
          <h3
            ref={headingRef}
            id={`${id}title`}
            tabIndex={-1}
            className="min-w-0 scroll-mt-24 text-lg font-semibold break-keep outline-none"
          >
            {name}
          </h3>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-hairline bg-cream-soft">
            <AssetImage
              itemId={item?.id ?? null}
              variantId={item ? variantId : asset.variant.id}
              enlarged
              immediate
              className="h-32 w-full bg-asset-tile object-contain p-2"
            />
            <SizeComparison
              size={{
                widthMm: toMm(form.piece.width),
                heightMm: toMm(form.piece.height),
              }}
              className="h-32 w-full border-s border-hairline p-3"
            />
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground break-keep">
            그림은 제품을 단순하게 그린 모양이에요. 오른쪽은 키 170cm인 사람과
            비교한 앞면 크기예요.
          </p>
        </div>

        {item && variants.length > 0 ? (
          <Fieldset legend="예시 규격">
            <p className="-mt-2 text-xs text-muted-foreground break-keep">
              실제 제품 하나를 예로 든 크기예요.
            </p>
            {brands.length > 1 ? (
              <div
                role="group"
                aria-label="브랜드"
                className="flex flex-wrap gap-1.5"
              >
                {[null, ...brands].map(option => (
                  <button
                    key={option ?? 'all'}
                    type="button"
                    aria-pressed={option === brand}
                    onClick={() => {
                      setBrand(option);
                      setShowAll(false);
                    }}
                    className={cn(
                      'min-h-11 cursor-pointer rounded-full border px-3 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                      option === brand
                        ? 'border-primary bg-cream font-semibold text-primary-deep dark:bg-primary/15 dark:text-primary'
                        : 'border-hairline bg-canvas'
                    )}
                  >
                    {option ?? '전체'}
                  </button>
                ))}
              </div>
            ) : null}
            <div className="grid grid-cols-2 gap-1.5">
              {shownVariants.map(current => (
                <OptionButton
                  key={current.id}
                  image={{ itemId: item.id, variantId: current.id }}
                  label={current.label}
                  size={current.size}
                  selected={current.id === variantId}
                  onSelect={() => update(selectVariant(form, current))}
                />
              ))}
            </div>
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
            {variant?.sources[0] ? (
              <SourceLink source={variant.sources[0]} />
            ) : null}
          </Fieldset>
        ) : null}

        {presets.length > 0 ? (
          <Fieldset legend="참고 크기">
            <p className="-mt-2 text-xs text-muted-foreground break-keep">
              흔히 쓰는 크기예요. 제품에서 확인한 규격은 아니에요.
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {presets.map(preset => (
                <OptionButton
                  key={preset.id}
                  label={preset.label}
                  size={preset.size}
                  selected={preset.id === presetId}
                  onSelect={() => choosePreset(preset)}
                />
              ))}
            </div>
          </Fieldset>
        ) : null}

        {!item ? (
          <Fieldset legend="박스에 넣을 물건">
            <div className="flex flex-wrap gap-1.5">
              {BOX_NAMES.map(boxName => (
                <button
                  key={boxName}
                  type="button"
                  aria-pressed={form.name === boxName}
                  onClick={() => update({ ...form, name: boxName })}
                  className={cn(
                    'min-h-11 cursor-pointer rounded-full border px-3 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                    form.name === boxName
                      ? 'border-primary bg-cream font-semibold text-primary-deep dark:bg-primary/15 dark:text-primary'
                      : 'border-hairline bg-canvas'
                  )}
                >
                  {boxName}
                </button>
              ))}
            </div>
            {variant?.sources[0] ? (
              <SourceLink source={variant.sources[0]} />
            ) : null}
          </Fieldset>
        ) : null}

        <Fieldset legend={part ? '한 통 크기' : '한 개 크기'}>
          <p className="-mt-2 text-xs text-muted-foreground break-keep">
            {part
              ? '통으로 나눠 옮기는 짐이라 한 통씩 계산해요.'
              : '줄자로 잰 크기가 있으면 고쳐 주세요.'}
          </p>
          <div className="grid grid-cols-3 gap-2">{lengthFields}</div>
          {part ? (
            <TextField
              id={`${id}parts.0.quantity`}
              label="통 수"
              suffix="통"
              inputMode="numeric"
              value={part.quantity}
              error={errors['parts.0.quantity']}
              onChange={value => update(patchModule(form, { quantity: value }))}
            />
          ) : null}
        </Fieldset>

        {item ? (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${id}space`}>놓인 공간</Label>
            <FormSelect
              id={`${id}space`}
              value={form.spaceId}
              required
              options={SPACES.map(space => ({
                value: space.id,
                label: space.label,
              }))}
              onValueChange={spaceId =>
                update({ ...form, spaceId: spaceId as SpaceId })
              }
            />
          </div>
        ) : null}

        <Button
          type="button"
          variant="outline"
          className="h-11 self-start"
          onClick={() => {
            // 크기를 모르는 짐도 자세한 창에서 나중에 재도록 보관할 수 있다.
            const parsed = parseRowForm(
              { ...form, separateTransport: true },
              variants
            );
            const row = parsed.ok
              ? { ...parsed.row, separateTransport: false }
              : readRow();
            if (row) onEditDetails(row);
          }}
        >
          무게·자세 더 입력하기
        </Button>
      </div>

      {/* 휴대폰에서는 사이트 하단 메뉴 위에, PC에서는 패널 바닥에 붙는다. */}
      <div className="sticky bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-20 flex flex-col gap-2 rounded-xl border border-hairline bg-canvas p-2 shadow-lg in-data-truck-expanded:bottom-[calc(1rem+env(safe-area-inset-bottom))] md:bottom-4 lg:bottom-0 lg:-mx-4 xl:-bottom-4 lg:rounded-none lg:border-x-0 lg:bg-card lg:px-4 lg:py-3 lg:shadow-none">
        {addError ? (
          <p role="alert" className="text-sm text-destructive break-keep">
            {addError}
          </p>
        ) : null}
        <div className="flex items-start gap-3">
          <div role="group" aria-label="수량" className="flex items-center">
            <Button
              type="button"
              variant="ghost"
              size="icon-lg"
              aria-label="수량 줄이기"
              onClick={() => step(-1)}
            >
              <Minus aria-hidden="true" />
            </Button>
            <Input
              id={`${id}quantity`}
              inputMode="numeric"
              autoComplete="off"
              aria-label="수량"
              aria-invalid={errors.quantity !== undefined}
              aria-describedby={
                errors.quantity ? `${id}quantity-error` : undefined
              }
              value={form.quantity}
              onChange={event =>
                update({ ...form, quantity: event.target.value })
              }
              className="h-11 w-14 px-1 text-center tabular-nums"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-lg"
              aria-label="수량 늘리기"
              onClick={() => step(1)}
            >
              <Plus aria-hidden="true" />
            </Button>
          </div>
          <Button
            type="submit"
            size="lg"
            className="flex-1 bg-primary-deep px-3 text-on-primary"
          >
            {quantity.ok ? `${quantity.value}개 담기` : '담기'}
          </Button>
        </div>
        {errors.quantity ? (
          <p
            id={`${id}quantity-error`}
            role="alert"
            className="text-xs text-destructive"
          >
            {errors.quantity}
          </p>
        ) : null}
      </div>
    </form>
  );
}
