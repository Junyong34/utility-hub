import type { ReactNode } from 'react';
import { Checkbox } from '@/shared/ui/checkbox';
import { cn } from '@/shared/ui/class-names';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import { FormSelect } from '@/shared/ui/select';
import {
  getAllowedFaces,
  setFaceAllowed,
  setTurnAllowed,
  type Face,
  type FormErrors,
  type PieceForm,
} from './row-form.ts';
import type { LengthUnit } from './units.ts';

export function TextField({
  id,
  label,
  value,
  onChange,
  suffix,
  hint,
  error,
  inputMode = 'text',
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  suffix?: string;
  hint?: string;
  error?: string;
  inputMode?: 'text' | 'numeric' | 'decimal';
}) {
  const describedBy = [error ? `${id}-error` : '', hint ? `${id}-hint` : '']
    .filter(Boolean)
    .join(' ');
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>
        {label}
        {suffix ? (
          <span className="font-normal text-muted-foreground"> ({suffix})</span>
        ) : null}
      </Label>
      <Input
        id={id}
        value={value}
        inputMode={inputMode}
        autoComplete="off"
        aria-invalid={error !== undefined}
        aria-describedby={describedBy || undefined}
        onChange={event => onChange(event.target.value)}
      />
      {error ? (
        <p id={`${id}-error`} className="text-xs text-destructive break-keep">
          {error}
        </p>
      ) : null}
      {hint ? (
        <p
          id={`${id}-hint`}
          className="text-xs leading-relaxed text-muted-foreground break-keep"
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function CheckField({
  id,
  label,
  hint,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-11 items-center">
        <Checkbox
          id={id}
          checked={checked}
          onCheckedChange={value => onChange(value === true)}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className="size-5"
        />
      </div>
      <div className="min-w-0 flex-1">
        <Label htmlFor={id} className="min-h-11 cursor-pointer leading-snug">
          {label}
        </Label>
        {hint ? (
          <p
            id={`${id}-hint`}
            className="-mt-1.5 text-xs leading-relaxed text-muted-foreground break-keep"
          >
            {hint}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export function Fieldset({
  legend,
  children,
  className,
}: {
  legend: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <fieldset className={cn('flex min-w-0 flex-col gap-3', className)}>
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      {children}
    </fieldset>
  );
}

interface PieceFieldsProps {
  idPrefix: string;
  piece: PieceForm;
  unit: LengthUnit;
  errors: FormErrors;
  /** 오류 키 앞에 붙는 부품 위치. */
  errorPrefix?: string;
  onChange: (patch: Partial<PieceForm>) => void;
}

const BASIS_OPTIONS = [
  { value: 'body', label: '포장 전 크기' },
  { value: 'packed', label: '포장한 크기' },
] as const;

export function SizeFields({
  idPrefix,
  piece,
  unit,
  errors,
  errorPrefix = '',
  onChange,
}: PieceFieldsProps) {
  const lengthField = (
    field: 'width' | 'depth' | 'height' | 'padWidth' | 'padDepth' | 'padHeight',
    label: string
  ) => (
    <TextField
      id={`${idPrefix}${field}`}
      label={label}
      suffix={unit}
      inputMode={unit === 'cm' ? 'decimal' : 'numeric'}
      value={piece[field]}
      error={errors[`${errorPrefix}${field}`]}
      onChange={value => onChange({ [field]: value })}
    />
  );

  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        {lengthField('width', '가로')}
        {lengthField('depth', '깊이')}
        {lengthField('height', '높이')}
      </div>
      <SegmentedControl
        label="크기 기준"
        value={piece.sizeBasis}
        options={BASIS_OPTIONS}
        onChange={sizeBasis => onChange({ sizeBasis })}
      />
      {piece.sizeBasis === 'body' ? (
        <div className="flex flex-col gap-2">
          <p className="text-xs leading-relaxed text-muted-foreground break-keep">
            포장으로 늘어나는 길이를 양쪽 합계로 알려 주세요. 모르면 비워
            두세요.
          </p>
          <div className="grid grid-cols-3 gap-2">
            {lengthField('padWidth', '가로 여유')}
            {lengthField('padDepth', '깊이 여유')}
            {lengthField('padHeight', '높이 여유')}
          </div>
        </div>
      ) : null}
    </>
  );
}

export function WeightField({
  idPrefix,
  piece,
  errors,
  errorPrefix = '',
  hint,
  onChange,
}: Omit<PieceFieldsProps, 'unit'> & { hint: string }) {
  return (
    <TextField
      id={`${idPrefix}weight`}
      label="한 개 무게"
      suffix="포장 포함 kg"
      inputMode="decimal"
      value={piece.weight}
      error={errors[`${errorPrefix}weight`]}
      hint={hint}
      onChange={weight => onChange({ weight })}
    />
  );
}

const TOP_LOAD_OPTIONS = [
  { value: 'unspecified', label: '모름' },
  { value: 'forbidden', label: '위에 올리지 않기' },
  { value: 'max', label: '올릴 수 있는 무게 입력' },
];

const FACE_LABELS: Record<Face, string> = {
  upright: '기본 자세',
  back: '뒷면을 바닥에 대기',
  side: '옆면을 바닥에 대기',
};

export function HandlingFields({
  idPrefix,
  piece,
  errors,
  errorPrefix = '',
  onChange,
}: Omit<PieceFieldsProps, 'unit'>) {
  const faces = getAllowedFaces(piece.orientations);
  const orientationError = errors[`${errorPrefix}orientations`];
  return (
    <>
      <div className="flex min-w-0 flex-col gap-1.5">
        <Label htmlFor={`${idPrefix}topLoadKind`}>위에 다른 짐 올리기</Label>
        <FormSelect
          id={`${idPrefix}topLoadKind`}
          value={piece.topLoadKind}
          required
          options={TOP_LOAD_OPTIONS}
          onValueChange={value =>
            onChange({ topLoadKind: value as PieceForm['topLoadKind'] })
          }
        />
      </div>
      {piece.topLoadKind === 'max' ? (
        <TextField
          id={`${idPrefix}topLoad`}
          label="올릴 수 있는 무게"
          suffix="kg"
          inputMode="decimal"
          value={piece.topLoad}
          error={errors[`${errorPrefix}topLoad`]}
          onChange={topLoad => onChange({ topLoad })}
        />
      ) : null}
      <fieldset
        id={`${idPrefix}orientations`}
        tabIndex={-1}
        aria-describedby={
          orientationError ? `${idPrefix}orientations-error` : undefined
        }
        className="min-w-0 outline-none"
      >
        <legend className="mb-1 text-sm font-medium">옮길 수 있는 자세</legend>
        <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
          {(Object.keys(FACE_LABELS) as Face[]).map(face => (
            <CheckField
              key={face}
              id={`${idPrefix}face-${face}`}
              label={FACE_LABELS[face]}
              checked={faces[face]}
              onChange={allowed =>
                onChange({
                  orientations: setFaceAllowed(
                    piece.orientations,
                    face,
                    allowed
                  ),
                })
              }
            />
          ))}
          <CheckField
            id={`${idPrefix}turn`}
            label="바닥에서 90° 돌리기"
            checked={faces.turn}
            onChange={allowed =>
              onChange({
                orientations: setTurnAllowed(piece.orientations, allowed),
              })
            }
          />
        </div>
        {orientationError ? (
          <p
            id={`${idPrefix}orientations-error`}
            className="text-xs text-destructive"
          >
            {orientationError}
          </p>
        ) : null}
        <p className="text-xs leading-relaxed text-muted-foreground break-keep">
          눕히면 고장 날 수 있는 가전은 제품 설명서나 업체에 확인해 주세요.
        </p>
      </fieldset>
    </>
  );
}
