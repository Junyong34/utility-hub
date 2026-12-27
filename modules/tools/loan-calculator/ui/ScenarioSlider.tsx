import { Minus, Plus } from 'lucide-react';
import { Button } from '@/shared/ui/button';

interface ScenarioSliderProps {
  id: string;
  label: string;
  /** 처음 조건에서 바꾼 만큼. 정수 한 칸 단위다. */
  value: number;
  min: number;
  max: number;
  valueText: string;
  changeText: string;
  onChange: (value: number) => void;
}

/** 끌지 않고 −/+ 버튼과 방향키로도 바꿀 수 있는 조건 슬라이더. */
export function ScenarioSlider({
  id,
  label,
  value,
  min,
  max,
  valueText,
  changeText,
  onChange,
}: ScenarioSliderProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <label htmlFor={id} className="text-sm font-semibold">
          {label}
        </label>
        <p className="text-right text-sm tabular-nums">
          <strong className="text-lg font-bold">{valueText}</strong>{' '}
          <span className="text-muted-foreground">{changeText}</span>
        </p>
      </div>
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          className="size-11 shrink-0 p-0"
          aria-label={`${label} 낮추기`}
          aria-disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - 1))}
        >
          <Minus className="size-4" aria-hidden="true" />
        </Button>
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={1}
          value={value}
          disabled={min === max}
          aria-valuetext={`${valueText}, ${changeText}`}
          onChange={event => onChange(event.target.valueAsNumber)}
          className="h-11 min-w-0 flex-1 cursor-pointer touch-pan-y accent-primary-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:accent-primary"
        />
        <Button
          type="button"
          variant="outline"
          className="size-11 shrink-0 p-0"
          aria-label={`${label} 높이기`}
          aria-disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + 1))}
        >
          <Plus className="size-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
