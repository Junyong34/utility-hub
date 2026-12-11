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

  // 공급면적이 전용면적보다 작으면 잘못된 입력이므로 가격 계산에 쓰지 않는다.
  const areas = {
    exclusive: conversion ? toExactSquareMeters(conversion.input, unit) : null,
    supply: supplyResult?.ok === false ? null : parseAreaInput(supply),
  };

  return {
    unit,
    areas,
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
