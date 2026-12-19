import { useId } from 'react';
import { Checkbox } from '@/shared/ui/checkbox';
import { Label } from '@/shared/ui/label';

interface LandPermitTaxDeadlineOptionProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function LandPermitTaxDeadlineOption({
  checked,
  onChange,
}: LandPermitTaxDeadlineOptionProps) {
  const id = useId();

  return (
    <div className="flex items-start gap-2">
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={value => onChange(value === true)}
      />
      <Label htmlFor={id} className="text-xs leading-relaxed">
        토지거래허가 전에 대금을 완납했어요
      </Label>
    </div>
  );
}
