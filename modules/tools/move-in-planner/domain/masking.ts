export type AccountDisplayMode = 'last4' | 'full';

/**
 * 계좌번호 표시. 기본(last4)은 숫자 끝 네 자리만 남기고 `••••1234`로 보여준다.
 * 숫자가 네 자리 이하이면 있는 숫자만 붙인다.
 */
export function maskAccountNumber(
  accountNumber: string,
  mode: AccountDisplayMode = 'last4'
): string {
  const trimmed = accountNumber.trim();

  if (!trimmed) {
    return '';
  }

  if (mode === 'full') {
    return trimmed;
  }

  const digits = trimmed.replace(/\D/g, '');
  return `••••${digits.slice(-4)}`;
}
