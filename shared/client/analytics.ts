export type GaEventName =
  | 'blog_card_click'
  | 'blog_card_view'
  | 'blog_list_view'
  | 'blog_post_read'
  | 'claw_coin_empty'
  | 'claw_coin_refill'
  | 'claw_game_start'
  | 'claw_quest_complete'
  | 'claw_quest_open'
  | 'claw_shelf_complete'
  | 'home_hero_calculate'
  | 'home_hero_cta_click'
  | 'home_stage_select'
  | 'lotto_generate'
  | 'lotto_share'
  | 'moving_truck_compare_view'
  | 'moving_truck_input'
  | 'moving_truck_result_view'
  | 'tool_calculation_complete'
  | 'tool_handoff_click';

export type GaEventParamValue = string | number | boolean;
export type GaEventParams = Record<string, GaEventParamValue | undefined>;

const FORBIDDEN_PARAM_KEY_PATTERN =
  /(amount|price|income|loan|debt|cash|balance|principal|deposit|rent|fee|tax|equity|asset|salary|wage|overdraft|collateral|payment|fund|address|phone|email|name|birth|ssn|account)/i;

export const SENSITIVE_QUERY_PARAM_KEYS = [
  'income',
  'existingLoans',
  'newLoan',
  'calculated',
  'salePrice',
  'balconyExtensionFee',
  'optionFee',
  'loanAmount',
  'currentCash',
  'paidDownPayment',
  'paidOptionAmount',
  'paidInterimPayments',
  'standardPrice',
  'manualAcquisitionTax',
  'manualLocalEducationTax',
  'manualRuralSpecialTax',
  'manualRegistrationTax',
  'manualNationalHousingBond',
  'manualBrokerageFee',
  'manualLawyerFee',
  'manualManagementDeposit',
  'manualCleaningFee',
  'manualMovingFee',
  'manualInteriorFee',
  'manualDefenseFundAmount',
  'manualAcquisitionTaxRelief',
  'annualIncome',
  'overdraftLimit',
  'collateralValue',
  'seniorDebt',
  'principal',
  'deposit',
  'monthlyRent',
  'price',
  'amount',
  'monthly',
  'purchasePrice',
  'jeonse',
  'keep',
  'rent',
] as const;

const RELATIVE_PLACEHOLDER_ORIGIN = 'https://zento.invalid';

function stripQueryFallback(rawUrl: string): string {
  const queryIndex = rawUrl.indexOf('?');
  return queryIndex >= 0 ? rawUrl.slice(0, queryIndex) : rawUrl;
}

/**
 * URL 문자열에서 개인 금액·부채·소득 등 민감 쿼리 파라미터만 제거한다.
 * 잘못된 URL 문자열이 들어와도 예외를 던지지 않고 안전하게 폴백한다.
 */
export function stripSensitiveQueryParams(
  rawUrl: string,
  keysToStrip: readonly string[] = SENSITIVE_QUERY_PARAM_KEYS
): string {
  if (typeof rawUrl !== 'string' || rawUrl.length === 0) {
    return rawUrl;
  }

  const isRootRelative = rawUrl.startsWith('/') && !rawUrl.startsWith('//');
  const isQueryOnly = rawUrl.startsWith('?');

  try {
    if (isRootRelative || isQueryOnly) {
      const url = new URL(rawUrl, RELATIVE_PLACEHOLDER_ORIGIN);
      if (url.origin !== RELATIVE_PLACEHOLDER_ORIGIN) {
        return stripQueryFallback(rawUrl);
      }
      for (const key of keysToStrip) {
        url.searchParams.delete(key);
      }
      return isQueryOnly
        ? `${url.search}${url.hash}`
        : `${url.pathname}${url.search}${url.hash}`;
    }

    const url = new URL(rawUrl);
    for (const key of keysToStrip) {
      url.searchParams.delete(key);
    }
    return url.toString();
  } catch {
    return stripQueryFallback(rawUrl);
  }
}

/**
 * 현재 브라우저 주소창 URL에서 민감 쿼리 파라미터가 포함된 경우에만
 * `history.replaceState`로 제거한다. 민감 키가 없으면 아무 작업도 하지 않는다.
 */
export function stripSensitiveParamsFromCurrentUrl(
  keysToStrip: readonly string[] = SENSITIVE_QUERY_PARAM_KEYS
): void {
  if (typeof window === 'undefined') return;

  try {
    const currentHref = window.location?.href;
    if (!currentHref) return;

    const currentUrl = new URL(currentHref);
    let removedAny = false;

    for (const key of keysToStrip) {
      if (currentUrl.searchParams.has(key)) {
        currentUrl.searchParams.delete(key);
        removedAny = true;
      }
    }

    if (!removedAny) return;

    const sanitizedRelativeUrl = `${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`;
    if (typeof window.history?.replaceState === 'function') {
      window.history.replaceState(
        window.history.state,
        '',
        sanitizedRelativeUrl
      );
    }
  } catch {
    // 브라우저 주소창/히스토리 API 접근 실패 시 조용히 무시한다.
  }
}

type GtagFunction = (
  command: 'event',
  eventName: string,
  eventParams?: Record<string, GaEventParamValue>
) => void;

export function isForbiddenGaParamKey(key: string): boolean {
  return FORBIDDEN_PARAM_KEY_PATTERN.test(key);
}

export function sanitizeGaEventParams(
  params?: GaEventParams
): Record<string, GaEventParamValue> | undefined {
  if (!params) return undefined;

  const sanitized: Record<string, GaEventParamValue> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) continue;
    if (isForbiddenGaParamKey(key)) continue;
    if (
      typeof value !== 'string' &&
      typeof value !== 'number' &&
      typeof value !== 'boolean'
    ) {
      continue;
    }
    if (typeof value === 'number' && !Number.isFinite(value)) continue;
    sanitized[key] = value;
  }

  return Object.keys(sanitized).length > 0 ? sanitized : undefined;
}

function getWindowGtag(): GtagFunction | null {
  if (typeof window === 'undefined') return null;

  const maybeGtag = (window as Window & { gtag?: unknown }).gtag;
  return typeof maybeGtag === 'function' ? (maybeGtag as GtagFunction) : null;
}

/**
 * GA4 맞춤 이벤트를 전송한다.
 * 금액·부채·소득·개인식별 정보 키는 런타임에서 무조건 제거하며,
 * window.gtag가 없으면 조용히 no-op으로 처리한다.
 */
export function trackGaEvent(
  name: GaEventName,
  params?: GaEventParams
): boolean {
  const gtag = getWindowGtag();
  if (!gtag) return false;

  const sanitized = sanitizeGaEventParams(params);
  try {
    if (sanitized) {
      gtag('event', name, sanitized);
    } else {
      gtag('event', name);
    }
    return true;
  } catch {
    return false;
  }
}
