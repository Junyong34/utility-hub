import { useId, useRef, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { flushSync } from 'react-dom';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/ui/alert-dialog';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/shared/ui/dialog';
import { Label } from '@/shared/ui/label';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import { FormSelect } from '@/shared/ui/select';
import type { ItemSizePreset } from '../../domain/size-presets.ts';
import type {
  InventoryRow,
  ItemSize,
  ItemVariant,
  SpaceId,
  UnmeasuredItem,
} from '../../domain/types.ts';
import { SizeDiagram } from '../../ui/calculator/SizeDiagram.tsx';
import { SPACES } from '../../ui/calculator/spaces.ts';
import { SourceLink } from './CatalogResults.tsx';
import {
  CheckField,
  Fieldset,
  HandlingFields,
  SizeFields,
  TextField,
  WeightField,
} from './editor-fields.tsx';
import {
  addPart,
  applySizePreset,
  changeFormUnit,
  createPartForm,
  createRowForm,
  getMatchingPresetId,
  getMatchingVariantId,
  hasDiscardedFieldsOnDefer,
  parseDeferForm,
  parseRowForm,
  patchPart,
  patchPiece,
  removePart,
  selectVariant,
  type FormErrors,
  type PieceForm,
  type RowForm,
} from './row-form.ts';

const CUSTOM_VARIANT = 'custom';
const BOX_NAMES = ['옷 박스', '책 박스', '주방 박스', '이불 박스', '기타 박스'];
const UNIT_OPTIONS = [
  { value: 'cm', label: 'cm' },
  { value: 'mm', label: 'mm' },
] as const;

export interface RowEditorTarget {
  row: InventoryRow;
  mode: 'add' | 'edit' | 'measure';
  unmeasuredId?: string;
  clearSearchOnSave?: boolean;
}

function formatCompactSize(size: ItemSize): string {
  const fmt = (mm: number) => {
    const cm = mm / 10;
    return Number.isInteger(cm) ? String(cm) : cm.toFixed(1);
  };
  return `${fmt(size.widthMm)}×${fmt(size.depthMm)}×${fmt(size.heightMm)}cm`;
}

interface RowEditorDialogProps {
  target: RowEditorTarget;
  variants: ItemVariant[];
  sizePresets?: readonly ItemSizePreset[];
  hasEstimate: (variantId: string) => boolean;
  /** 저장하지 못하면 이유를 돌려준다. */
  onSave: (row: InventoryRow) => string | null;
  onDefer?: (item: UnmeasuredItem) => void;
  onClose: () => void;
  /** 닫힌 뒤 원래 버튼으로 초점을 돌린다. */
  onRestoreFocus: () => void;
}

function getDeferHint(itemId: string | null): string {
  if (itemId === 'monitor') {
    return '받침(스탠드) 포함 여부까지 확인해 재 주세요. 지금 줄자가 없으면 나중에 측정으로 보관할 수 있어요.';
  }
  if (itemId === 'stroller') {
    return '접은 상태의 크기를 기준으로 재 주세요. 지금 줄자가 없으면 나중에 측정으로 보관할 수 있어요.';
  }
  return '지금 줄자가 없으면 이름·공간·수량만 나중에 측정으로 보관할 수 있어요.';
}

export function RowEditorDialog({
  target,
  variants,
  sizePresets = [],
  hasEstimate,
  onSave,
  onDefer,
  onClose,
  onRestoreFocus,
}: RowEditorDialogProps) {
  const id = useId();
  const partIdRef = useRef(0);
  const formRef = useRef<HTMLFormElement>(null);
  const [form, setForm] = useState<RowForm>(() => createRowForm(target.row));
  const [baseVariantId, setBaseVariantId] = useState(
    target.row.variantId ?? (variants.length === 1 ? variants[0].id : null)
  );
  const [errors, setErrors] = useState<FormErrors>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(target.row.parts !== null);
  const [confirmDeferOpen, setConfirmDeferOpen] = useState(false);

  const isBox = form.kind === 'box';
  const canDefer =
    Boolean(onDefer) &&
    target.mode === 'add' &&
    !isBox &&
    (form.itemId === 'monitor' ||
      form.itemId === 'stroller' ||
      form.itemId === null);
  const baseVariant = variants.find(variant => variant.id === baseVariantId);
  const usesVariant = getMatchingVariantId(form, variants) !== null;
  const activePresetId = !isBox ? getMatchingPresetId(form, sizePresets) : null;
  const noun = isBox ? '박스' : target.row.name || '짐';
  const title =
    target.mode === 'edit'
      ? `${noun} 수정`
      : target.mode === 'measure'
        ? `${noun} 크기 입력`
        : `${noun} 담기`;
  const boxNames = BOX_NAMES.includes(form.name)
    ? BOX_NAMES
    : [form.name, ...BOX_NAMES].filter(Boolean);

  const update = (next: RowForm) => {
    setForm(next);
    setSaveError(null);
  };
  const changePiece = (patch: Partial<PieceForm>) =>
    update(patchPiece(form, patch));
  const chooseVariant = (variantId: string) => {
    const variant = variants.find(current => current.id === variantId);
    if (!variant) return;
    setBaseVariantId(variant.id);
    setErrors({});
    update(selectVariant(form, variant));
  };
  const choosePreset = (preset: ItemSizePreset) => {
    setErrors(prev => {
      const next = { ...prev };
      delete next.width;
      delete next.depth;
      delete next.height;
      return next;
    });
    update(applySizePreset(form, preset));
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = parseRowForm(form, variants);
    if (parsed.ok) {
      setErrors({});
      const reason = onSave(parsed.row);
      setSaveError(reason);
      return;
    }
    const [firstKey] = Object.keys(parsed.errors);
    flushSync(() => {
      setErrors(parsed.errors);
      if (/^(parts|topLoad|orientations)/.test(firstKey)) setDetailsOpen(true);
    });
    formRef.current
      ?.querySelector<HTMLElement>(`[id="${id}${firstKey}"]`)
      ?.focus();
  };

  const commitDefer = (name: string, quantity: number) => {
    onDefer?.({
      id: form.id,
      spaceId: form.spaceId,
      itemId: form.itemId,
      name,
      quantity,
    });
  };

  const handleDeferClick = () => {
    const parsed = parseDeferForm(form);
    if (!parsed.ok) {
      const [firstKey] = Object.keys(parsed.errors);
      flushSync(() => setErrors(parsed.errors));
      formRef.current
        ?.querySelector<HTMLElement>(`[id="${id}${firstKey}"]`)
        ?.focus();
      return;
    }
    setErrors({});
    if (hasDiscardedFieldsOnDefer(form)) {
      setConfirmDeferOpen(true);
      return;
    }
    commitDefer(parsed.name, parsed.quantity);
  };

  const weightHint = form.parts
    ? '분해 전 전체 무게예요. 부품 무게를 모르면 전체 무게로만 확인해요.'
    : usesVariant && baseVariant?.weightGrams != null
      ? '비워 두면 이 규격의 확인된 무게를 써요.'
      : usesVariant && baseVariant && hasEstimate(baseVariant.id)
        ? '비워 두면 추정한 무게를 써요.'
        : '모르면 비워 두세요. 무게 미확인으로 표시해요.';

  return (
    <Dialog
      open
      onOpenChange={open => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        onCloseAutoFocus={event => {
          event.preventDefault();
          onRestoreFocus();
        }}
        className="flex max-h-[90dvh] w-[min(92vw,36rem)] flex-col gap-0 p-0 max-lg:inset-x-0 max-lg:top-auto max-lg:bottom-0 max-lg:w-full max-lg:translate-x-0 max-lg:translate-y-0 max-lg:rounded-b-none sm:p-0 [&>[aria-label=닫기]]:grid [&>[aria-label=닫기]]:size-11 [&>[aria-label=닫기]]:place-items-center"
      >
        <div className="flex flex-col gap-1.5 border-b border-hairline-soft px-5 py-4 pe-14">
          <DialogTitle className="text-lg leading-snug wrap-anywhere">
            {title}
          </DialogTitle>
          <DialogDescription>
            {isBox
              ? '박스에 넣을 물건은 가구 목록에 따로 담지 마세요.'
              : canDefer
                ? getDeferHint(form.itemId)
                : '줄자로 잰 크기가 있으면 예시 대신 입력해 주세요.'}
          </DialogDescription>
        </div>

        <form
          ref={formRef}
          noValidate
          onSubmit={submit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto overscroll-contain px-5 py-5">
            {variants.length > 0 ? (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`${id}variant`}>규격</Label>
                <FormSelect
                  id={`${id}variant`}
                  value={
                    usesVariant && baseVariantId
                      ? baseVariantId
                      : CUSTOM_VARIANT
                  }
                  required
                  options={[
                    ...variants.map(variant => ({
                      value: variant.id,
                      label: variant.label,
                    })),
                    {
                      value: CUSTOM_VARIANT,
                      label: '직접 잰 크기',
                      disabled: usesVariant,
                    },
                  ]}
                  onValueChange={chooseVariant}
                />
                {!usesVariant && baseVariant ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 self-start"
                    onClick={() => chooseVariant(baseVariant.id)}
                  >
                    기본 규격 복원
                  </Button>
                ) : null}
                {usesVariant && baseVariant?.sources[0] ? (
                  <SourceLink source={baseVariant.sources[0]} />
                ) : null}
              </div>
            ) : null}

            {isBox ? (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`${id}name`}>박스에 넣을 물건</Label>
                <FormSelect
                  id={`${id}name`}
                  value={form.name}
                  required
                  options={boxNames.map(name => ({ value: name, label: name }))}
                  onValueChange={name => update({ ...form, name })}
                />
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                  id={`${id}name`}
                  label="이름"
                  value={form.name}
                  error={errors.name}
                  onChange={name => update({ ...form, name })}
                />
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`${id}space`}>공간</Label>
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
              </div>
            )}

            <Fieldset legend="한 개 크기">
              {!isBox && sizePresets.length > 0 ? (
                <div className="flex flex-col gap-2">
                  <div className="flex flex-col gap-0.5">
                    <p className="text-xs font-semibold">흔한 크기 선택</p>
                    <p className="text-xs text-muted-foreground break-keep">
                      참고 크기를 고른 뒤 우리 집 치수에 맞게 수정할 수 있어요.
                    </p>
                  </div>
                  <div
                    role="group"
                    aria-label="흔한 크기 선택"
                    className="grid grid-cols-2 gap-1.5 sm:grid-cols-4"
                  >
                    {sizePresets.map(preset => {
                      const active = activePresetId === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => choosePreset(preset)}
                          className={cn(
                            'flex min-h-11 min-w-0 cursor-pointer flex-col items-start justify-center gap-0.5 rounded-lg border px-2.5 py-1.5 text-start transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                            active
                              ? 'border-primary bg-cream text-primary-deep dark:bg-primary/15 dark:text-primary'
                              : 'border-hairline bg-canvas text-foreground hover:bg-cream-soft/70'
                          )}
                        >
                          <span className="w-full text-xs leading-tight font-semibold break-keep wrap-anywhere">
                            {preset.label}
                          </span>
                          <span className="text-[11px] leading-tight text-muted-foreground tabular-nums">
                            {formatCompactSize(preset.size)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
              <div className="flex items-center justify-between gap-4">
                <SizeDiagram className="w-36 shrink-0" />
                <SegmentedControl
                  label="길이 단위"
                  value={form.unit}
                  options={UNIT_OPTIONS}
                  onChange={unit => update(changeFormUnit(form, unit))}
                  className="max-w-36"
                />
              </div>
              <SizeFields
                idPrefix={id}
                piece={form.piece}
                unit={form.unit}
                errors={errors}
                onChange={changePiece}
              />
            </Fieldset>

            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                id={`${id}quantity`}
                label="수량"
                suffix="개"
                inputMode="numeric"
                value={form.quantity}
                error={errors.quantity}
                onChange={quantity => update({ ...form, quantity })}
              />
              <WeightField
                idPrefix={id}
                piece={form.piece}
                errors={errors}
                hint={weightHint}
                onChange={changePiece}
              />
            </div>

            <CheckField
              id={`${id}disposal`}
              label="폐기 예정"
              hint="버리거나 두고 갈 예정인 짐이면 켜 주세요. 짐 줄여 보기에서 폐기 예정만 모아 빼 볼 수 있어요."
              checked={form.disposalPlanned}
              onChange={disposalPlanned =>
                update({
                  ...form,
                  disposalPlanned,
                  ...(disposalPlanned ? { separateTransport: false } : {}),
                })
              }
            />

            <CheckField
              id={`${id}separate`}
              label="별도 운송"
              hint="붙박이장이나 설치 업체가 따로 옮기는 가전이면 켜 주세요. 차량 계산에서 빼요."
              checked={form.separateTransport}
              onChange={separateTransport =>
                update({
                  ...form,
                  separateTransport,
                  ...(separateTransport ? { disposalPlanned: false } : {}),
                })
              }
            />

            <div className="border-t border-hairline-soft pt-2">
              <Button
                type="button"
                variant="ghost"
                className="h-11 px-2"
                aria-expanded={detailsOpen}
                aria-controls={`${id}details`}
                onClick={() => setDetailsOpen(open => !open)}
              >
                {isBox ? '쌓기와 자세' : '쌓기, 자세, 분해'}{' '}
                {detailsOpen ? '접기' : '더 입력하기'}
              </Button>
              <div
                id={`${id}details`}
                hidden={!detailsOpen}
                className="flex flex-col gap-5 pt-3 [&[hidden]]:hidden"
              >
                <HandlingFields
                  idPrefix={id}
                  piece={form.piece}
                  errors={errors}
                  onChange={changePiece}
                />
                {isBox ? null : (
                  <PartFields
                    id={id}
                    form={form}
                    errors={errors}
                    variant={baseVariant}
                    onChange={update}
                    createId={() => `part-${(partIdRef.current += 1)}`}
                  />
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-hairline-soft bg-background px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:rounded-b-2xl">
            {saveError ? (
              <p role="alert" className="text-sm text-destructive break-keep">
                {saveError}
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="flex-1"
                onClick={onClose}
              >
                취소
              </Button>
              {canDefer ? (
                <Button
                  type="button"
                  variant="cream"
                  size="lg"
                  className="flex-1"
                  onClick={handleDeferClick}
                >
                  나중에 측정
                </Button>
              ) : null}
              <Button
                type="submit"
                size="lg"
                className="flex-1 bg-primary-deep"
              >
                {target.mode === 'edit' ? '저장' : '목록에 담기'}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
      <AlertDialog open={confirmDeferOpen} onOpenChange={setConfirmDeferOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>이름·공간·수량만 보관할까요?</AlertDialogTitle>
            <AlertDialogDescription>
              나중에 측정으로 보관하면 입력한 크기, 무게, 상세 조건은 저장되지
              않고 이름·공간·수량만 남아요.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">돌아가기</AlertDialogCancel>
            <AlertDialogAction
              className="h-11"
              onClick={() => {
                const parsed = parseDeferForm(form);
                if (parsed.ok) commitDefer(parsed.name, parsed.quantity);
              }}
            >
              나중에 측정으로 보관
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}

function PartFields({
  id,
  form,
  errors,
  variant,
  onChange,
  createId,
}: {
  id: string;
  form: RowForm;
  errors: FormErrors;
  variant: ItemVariant | undefined;
  onChange: (form: RowForm) => void;
  createId: () => string;
}) {
  const verifiedParts = variant?.parts ?? null;
  const addCustomPart = () => {
    const usedIds = new Set(form.parts?.map(part => part.id));
    let partId = createId();
    while (usedIds.has(partId)) partId = createId();
    onChange(addPart(form, partId));
  };

  return (
    <Fieldset legend="분해해서 옮기기">
      <p className="text-xs leading-relaxed text-muted-foreground break-keep">
        {form.parts
          ? '원래 모양 대신 아래 부품으로 계산해요. 한 개를 분해했을 때 나오는 수량을 입력하세요.'
          : '분해하지 않은 모양으로 계산하고 있어요.'}
      </p>
      {form.parts?.map((part, index) => {
        const prefix = `parts.${index}.`;
        const partLabel = part.label.trim() || `부품 ${index + 1}`;
        return (
          <fieldset
            key={part.id}
            className="flex min-w-0 flex-col gap-3 rounded-lg border border-hairline bg-surface p-4"
          >
            <legend className="sr-only">{partLabel}</legend>
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <TextField
                  id={`${id}${prefix}label`}
                  label={`부품 ${index + 1} 이름`}
                  value={part.label}
                  error={errors[`${prefix}label`]}
                  onChange={label =>
                    onChange(patchPart(form, index, { label }))
                  }
                />
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-lg"
                className="mt-5"
                aria-label={`${partLabel} 삭제`}
                onClick={() => onChange(removePart(form, index))}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </div>
            <SizeFields
              idPrefix={`${id}${prefix}`}
              errorPrefix={prefix}
              piece={part}
              unit={form.unit}
              errors={errors}
              onChange={patch => onChange(patchPart(form, index, patch))}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField
                id={`${id}${prefix}quantity`}
                label="부품 수량"
                suffix="개"
                inputMode="numeric"
                value={part.quantity}
                error={errors[`${prefix}quantity`]}
                onChange={quantity =>
                  onChange(patchPart(form, index, { quantity }))
                }
              />
              <WeightField
                idPrefix={`${id}${prefix}`}
                errorPrefix={prefix}
                piece={part}
                errors={errors}
                hint="모르면 비워 두세요."
                onChange={patch => onChange(patchPart(form, index, patch))}
              />
            </div>
            <HandlingFields
              idPrefix={`${id}${prefix}`}
              errorPrefix={prefix}
              piece={part}
              errors={errors}
              onChange={patch => onChange(patchPart(form, index, patch))}
            />
          </fieldset>
        );
      })}
      <div className="flex flex-wrap gap-2">
        {verifiedParts && !form.parts ? (
          <Button
            type="button"
            variant="cream"
            className="h-11"
            onClick={() =>
              onChange({
                ...form,
                parts: verifiedParts.map(part =>
                  createPartForm(part, form.unit)
                ),
              })
            }
          >
            확인된 분해 규격 쓰기
          </Button>
        ) : null}
        <Button
          type="button"
          variant="outline"
          className="h-11"
          onClick={addCustomPart}
        >
          <Plus aria-hidden="true" />
          부품 직접 추가
        </Button>
        {form.parts ? (
          <Button
            type="button"
            variant="ghost"
            className="h-11"
            onClick={() => onChange({ ...form, parts: null })}
          >
            분해하지 않기
          </Button>
        ) : null}
      </div>
    </Fieldset>
  );
}
