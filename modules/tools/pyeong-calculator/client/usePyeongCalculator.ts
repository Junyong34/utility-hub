import { useMemo } from 'react';
import { useQueryStates } from 'nuqs';
import {
  DEFAULT_EXCLUSIVE_AREA,
  compareSupplyArea,
  convertAreaInput,
  parseAreaInput,
  sanitizeAreaText,
  toExactSquareMeters,
  type AreaUnit,
} from '../public.ts';
import { PYEONG_QUERY_PARSERS } from './parsers.ts';

export function usePyeongCalculator() {
  const [query, setQuery] = useQueryStates(PYEONG_QUERY_PARSERS, {
    history: 'replace',
  });
  const { unit, area, supply } = query;

  const conversion = useMemo(() => convertAreaInput(area, unit), [area, unit]);

  const supplyResult = useMemo(() => {
    const supplySquareMeters = parseAreaInput(supply);
    if (!conversion || supplySquareMeters === null) {
      return null;
    }
    return compareSupplyArea({
      exclusiveSquareMeters: toExactSquareMeters(conversion.input, unit),
      supplySquareMeters,
    });
  }, [conversion, supply, unit]);

  return {
    unit,
    area,
    supply,
    conversion,
    supplyResult,
    setUnit: (nextUnit: AreaUnit) => setQuery({ unit: nextUnit }),
    setArea: (raw: string) => setQuery({ area: sanitizeAreaText(raw) }),
    setSupply: (raw: string) => setQuery({ supply: sanitizeAreaText(raw) }),
    selectPreset: (squareMeters: number) =>
      setQuery({ unit: 'sqm', area: String(squareMeters) }),
    reset: () =>
      setQuery({ unit: 'sqm', area: DEFAULT_EXCLUSIVE_AREA, supply: '' }),
  };
}
