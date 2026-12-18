export type InflowTiming =
  | 'before-balance'
  | 'same-day-unknown'
  | 'after-balance';

export type ExpectedInflowStatus =
  | 'none'
  | 'confirmed-before-balance'
  | 'before-balance-no-date'
  | 'same-day-unknown'
  | 'same-day-conflict'
  | 'date-after-balance-conflict'
  | 'date-not-after-balance-conflict'
  | 'confirmed-after-balance'
  | 'after-balance-no-date';

export interface ResolveExpectedInflowInput {
  expectedInflowWon: number;
  inflowTiming: InflowTiming;
  balanceDate?: string;
  expectedInflowDate?: string;
}

export interface ExpectedInflowResolution {
  status: ExpectedInflowStatus;
  amountWon: number;
  availableBeforeBalanceWon: number;
  timelineConfirmedWon: number;
  timelineUnconfirmedWon: number;
  afterBalanceConfirmedWon: number;
  timelineDate: string | null;
  timelineOrder: number;
  timelineLabel: string;
  hasMissingInflowDate: boolean;
  hasTimingConflictOrUnconfirmed: boolean;
  timelineCheckMessage: string | null;
  badgeLabel: string | null;
  badgeDetail: string | null;
  noticeTitle: string | null;
  noticeMessage: string | null;
  summaryExclusionNote: string | null;
}

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function parseIsoDate(value: string | undefined): string | null {
  if (!value) {
    return null;
  }
  const trimmed = value.trim();
  if (!ISO_DATE_PATTERN.test(trimmed)) {
    return null;
  }
  const parsed = new Date(`${trimmed}T00:00:00Z`);
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== trimmed
  ) {
    return null;
  }
  return trimmed;
}

const DEFAULT_INFLOW_LABEL = '보증금·매각 순대금 수령';

export function resolveExpectedInflow(
  input: ResolveExpectedInflowInput
): ExpectedInflowResolution {
  const amountWon = Math.max(0, Math.round(input.expectedInflowWon));
  if (amountWon <= 0) {
    return {
      status: 'none',
      amountWon: 0,
      availableBeforeBalanceWon: 0,
      timelineConfirmedWon: 0,
      timelineUnconfirmedWon: 0,
      afterBalanceConfirmedWon: 0,
      timelineDate: null,
      timelineOrder: 10,
      timelineLabel: DEFAULT_INFLOW_LABEL,
      hasMissingInflowDate: false,
      hasTimingConflictOrUnconfirmed: false,
      timelineCheckMessage: null,
      badgeLabel: null,
      badgeDetail: null,
      noticeTitle: null,
      noticeMessage: null,
      summaryExclusionNote: null,
    };
  }

  const balanceDate = parseIsoDate(input.balanceDate);
  const expectedInflowDate = parseIsoDate(input.expectedInflowDate);

  if (input.inflowTiming === 'same-day-unknown') {
    const detail =
      '수령 시점이 불분명한 당일 입금 예정 자금은 입금 순서 확인 전까지 잔금 전 가용 현금에서 제외했습니다.';
    return {
      status: 'same-day-unknown',
      amountWon,
      availableBeforeBalanceWon: 0,
      timelineConfirmedWon: 0,
      timelineUnconfirmedWon: amountWon,
      afterBalanceConfirmedWon: 0,
      timelineDate: null,
      timelineOrder: 10,
      timelineLabel: DEFAULT_INFLOW_LABEL,
      hasMissingInflowDate: false,
      hasTimingConflictOrUnconfirmed: true,
      timelineCheckMessage:
        '잔금 당일 입금 예정 자금은 입금 순서가 확인되기 전까지 가용 현금 계산에 앞당겨 넣지 않았습니다.',
      badgeLabel: '당일 입금 순서 확인 필요',
      badgeDetail: detail,
      noticeTitle: '잔금일 당일 입금 순서 확인 필요',
      noticeMessage:
        '입금이 잔금 지급보다 늦으면 당일 자금이 부족할 수 있어요. 은행과 거래 상대방에게 입금 시간을 확인해 주세요.',
      summaryExclusionNote:
        '입금 순서 미확인 예정 자금은 잔금 전 가용 현금에서 제외했습니다.',
    };
  }

  if (input.inflowTiming === 'before-balance') {
    if (!expectedInflowDate) {
      return {
        status: 'before-balance-no-date',
        amountWon,
        availableBeforeBalanceWon: amountWon,
        timelineConfirmedWon: amountWon,
        timelineUnconfirmedWon: 0,
        afterBalanceConfirmedWon: 0,
        timelineDate: null,
        timelineOrder: 10,
        timelineLabel: DEFAULT_INFLOW_LABEL,
        hasMissingInflowDate: true,
        hasTimingConflictOrUnconfirmed: false,
        timelineCheckMessage:
          '잔금 전 수령 예정 자금의 수령일을 입력하면 날짜별 잔액에 정확히 반영됩니다.',
        badgeLabel: null,
        badgeDetail: null,
        noticeTitle: null,
        noticeMessage: null,
        summaryExclusionNote: null,
      };
    }

    if (balanceDate && expectedInflowDate > balanceDate) {
      const message = `예정 자금 수령일(${expectedInflowDate})이 잔금일(${balanceDate})보다 늦어 잔금 전 가용 현금에서 제외했습니다.`;
      return {
        status: 'date-after-balance-conflict',
        amountWon,
        availableBeforeBalanceWon: 0,
        timelineConfirmedWon: 0,
        timelineUnconfirmedWon: amountWon,
        afterBalanceConfirmedWon: 0,
        timelineDate: null,
        timelineOrder: 10,
        timelineLabel: DEFAULT_INFLOW_LABEL,
        hasMissingInflowDate: false,
        hasTimingConflictOrUnconfirmed: true,
        timelineCheckMessage: message,
        badgeLabel: '예정 자금 수령일 확인 필요',
        badgeDetail: message,
        noticeTitle: '예정 자금 수령일과 수령 시점 충돌',
        noticeMessage: `${message} 수령 시점이나 수령일을 다시 확인해 주세요.`,
        summaryExclusionNote: message,
      };
    }

    if (balanceDate && expectedInflowDate === balanceDate) {
      const message = `‘잔금일 이전 수령 확정’을 선택했지만 수령일(${expectedInflowDate})이 잔금일(${balanceDate})과 같아 당일 입금 순서 확인 전까지 잔금 전 가용 현금에서 제외했습니다.`;
      return {
        status: 'same-day-conflict',
        amountWon,
        availableBeforeBalanceWon: 0,
        timelineConfirmedWon: 0,
        timelineUnconfirmedWon: amountWon,
        afterBalanceConfirmedWon: 0,
        timelineDate: null,
        timelineOrder: 10,
        timelineLabel: DEFAULT_INFLOW_LABEL,
        hasMissingInflowDate: false,
        hasTimingConflictOrUnconfirmed: true,
        timelineCheckMessage: message,
        badgeLabel: '당일 입금 순서 확인 필요',
        badgeDetail: message,
        noticeTitle: '잔금일 당일 입금 순서 확인 필요',
        noticeMessage: `${message} 은행과 거래 상대방에게 입금 시간을 확인해 주세요.`,
        summaryExclusionNote: message,
      };
    }

    return {
      status: 'confirmed-before-balance',
      amountWon,
      availableBeforeBalanceWon: amountWon,
      timelineConfirmedWon: amountWon,
      timelineUnconfirmedWon: 0,
      afterBalanceConfirmedWon: 0,
      timelineDate: expectedInflowDate,
      timelineOrder: 10,
      timelineLabel: DEFAULT_INFLOW_LABEL,
      hasMissingInflowDate: false,
      hasTimingConflictOrUnconfirmed: false,
      timelineCheckMessage: null,
      badgeLabel: null,
      badgeDetail: null,
      noticeTitle: null,
      noticeMessage: null,
      summaryExclusionNote: null,
    };
  }

  // after-balance
  if (expectedInflowDate && balanceDate && expectedInflowDate <= balanceDate) {
    const message = `수령 시점이 '잔금일 이후'로 선택되었지만 수령일(${expectedInflowDate})이 잔금일(${balanceDate}) 이전이어서 확인이 필요합니다.`;
    return {
      status: 'date-not-after-balance-conflict',
      amountWon,
      availableBeforeBalanceWon: 0,
      timelineConfirmedWon: 0,
      timelineUnconfirmedWon: amountWon,
      afterBalanceConfirmedWon: 0,
      timelineDate: null,
      timelineOrder: 60,
      timelineLabel: '보증금·매각 순대금 수령 (잔금 이후)',
      hasMissingInflowDate: false,
      hasTimingConflictOrUnconfirmed: true,
      timelineCheckMessage: message,
      badgeLabel: '예정 자금 수령 시점 확인 필요',
      badgeDetail: message,
      noticeTitle: '예정 자금 수령일과 수령 시점 충돌',
      noticeMessage: `${message} 수령일이나 수령 시점을 다시 확인해 주세요.`,
      summaryExclusionNote:
        '수령 시점 확인이 끝나기 전까지 예정 자금을 잔금 전 가용 현금에서 제외했습니다.',
    };
  }

  if (!expectedInflowDate) {
    return {
      status: 'after-balance-no-date',
      amountWon,
      availableBeforeBalanceWon: 0,
      timelineConfirmedWon: 0,
      timelineUnconfirmedWon: amountWon,
      afterBalanceConfirmedWon: 0,
      timelineDate: null,
      timelineOrder: 60,
      timelineLabel: '보증금·매각 순대금 수령 (잔금 이후)',
      hasMissingInflowDate: false,
      hasTimingConflictOrUnconfirmed: false,
      timelineCheckMessage:
        '잔금 이후 수령 예정 자금은 수령일 미입력으로 날짜별 일정표에 포함하지 않았습니다.',
      badgeLabel: null,
      badgeDetail: null,
      noticeTitle: '잔금일 이후 수령 예정 자금 제외',
      noticeMessage:
        '잔금일 이후 입금 예정 자금은 잔금 전 가용 현금에서 제외했어요. 입금 시간과 단기 부족 자금 여부를 함께 확인해 주세요.',
      summaryExclusionNote:
        '잔금 이후 수령 예정 자금은 잔금 전 가용 현금에서 제외했습니다.',
    };
  }

  return {
    status: 'confirmed-after-balance',
    amountWon,
    availableBeforeBalanceWon: 0,
    timelineConfirmedWon: amountWon,
    timelineUnconfirmedWon: 0,
    afterBalanceConfirmedWon: amountWon,
    timelineDate: expectedInflowDate,
    timelineOrder: 60,
    timelineLabel: '보증금·매각 순대금 수령 (잔금 이후)',
    hasMissingInflowDate: false,
    hasTimingConflictOrUnconfirmed: false,
    timelineCheckMessage: null,
    badgeLabel: null,
    badgeDetail: null,
    noticeTitle: '잔금일 이후 수령 예정 자금 제외',
    noticeMessage: `잔금 이후(${expectedInflowDate}) 입금 예정 자금은 잔금 전 가용 현금에서 제외하고 일정표의 수령일에만 반영했어요.`,
    summaryExclusionNote: `잔금 이후(${expectedInflowDate}) 수령 예정 자금은 잔금 전 가용 현금에서 제외했습니다.`,
  };
}
