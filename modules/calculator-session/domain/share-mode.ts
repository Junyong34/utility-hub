export const SHARE_QUERY_PARAM = 'share';
export const SHARE_QUERY_VALUE = '1';

export interface DetectSharePreviewOptions {
  calculatorParamKeys: readonly string[];
  hasValidInternalHandoff: boolean;
}

export function detectSharePreviewEntry(
  searchParams: URLSearchParams,
  options: DetectSharePreviewOptions
): boolean {
  if (searchParams.get(SHARE_QUERY_PARAM) === SHARE_QUERY_VALUE) {
    return true;
  }

  if (options.hasValidInternalHandoff) {
    return false;
  }

  return options.calculatorParamKeys.some(key => searchParams.has(key));
}
