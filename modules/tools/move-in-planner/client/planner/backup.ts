'use client';

import {
  createPlannerExport,
  parsePlannerJson,
  toDateKey,
  type PlannerParseResult,
  type PlannerState,
} from '../../public';

/** 현재 상태를 JSON 파일로 내려받는다. */
export function downloadPlannerBackup(state: PlannerState): void {
  const now = new Date();
  const file = createPlannerExport(state, now.toISOString());
  const blob = new Blob([JSON.stringify(file, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');

  anchor.href = url;
  anchor.download = `zento-move-in-planner-${toDateKey(now)}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

const MAX_BACKUP_BYTES = 2 * 1024 * 1024;

export async function readPlannerBackup(
  file: File
): Promise<PlannerParseResult> {
  if (file.size > MAX_BACKUP_BYTES) {
    return { ok: false, reason: 'invalid' };
  }

  return parsePlannerJson(await file.text());
}

export function describeParseFailure(
  reason: Extract<PlannerParseResult, { ok: false }>['reason']
): string {
  return reason === 'unsupported-version'
    ? '더 새로운 버전에서 만든 백업 파일이에요. 페이지를 새로고침한 뒤 다시 시도해 주세요.'
    : 'Zento 입주·이사 플래너 백업 파일이 아니거나 내용이 손상됐어요.';
}
