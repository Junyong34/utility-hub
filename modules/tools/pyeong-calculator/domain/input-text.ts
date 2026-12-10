/** 면적 입력칸에 남길 수 있는 문자만 남긴다 (숫자·쉼표·소수점). */
export function sanitizeAreaText(raw: string): string {
  return raw.replace(/[^\d.,]/g, '').slice(0, 12);
}
