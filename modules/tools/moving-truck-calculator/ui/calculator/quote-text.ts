import type {
  InventoryDraft,
  InventoryRow,
  MovingDataSet,
  PlanId,
  PlanResult,
  TransportUnit,
} from '../../domain/types.ts';
import { formatKg, formatSize, formatVolume, formatWeight } from './format.ts';
import {
  buildMoverQuestions,
  describeConservative,
  describeMobileSummary,
  listConditions,
} from './result-view.ts';
import { getRowLabel, getSpaceLabel } from './spaces.ts';

function describeRowWeight(
  row: InventoryRow,
  rowUnits: TransportUnit[]
): string {
  if (row.weightGrams !== null) return `${formatKg(row.weightGrams)}`;
  if (rowUnits.length === 0) return '무게 미확인';
  const known = rowUnits.filter(unit => unit.weight.kind === 'known');
  if (known.length === rowUnits.length) {
    const grams = known[0].weight.kind === 'known' ? known[0].weight.grams : 0;
    return `확인 ${formatKg(grams)}`;
  }
  const estimated = rowUnits.filter(unit => unit.weight.kind === 'estimated');
  if (estimated.length === rowUnits.length) {
    const grams =
      estimated[0].weight.kind === 'estimated' ? estimated[0].weight.grams : 0;
    return `추정 ${formatKg(grams)}`;
  }
  return '무게 미확인';
}

function formatRowLine(
  row: InventoryRow,
  quantity: number,
  units: TransportUnit[]
): string {
  const rowUnits = units.filter(unit => unit.rowId === row.id);
  const basis = row.sizeBasis === 'packed' ? '포장 후' : '포장 전';
  const sizeText =
    row.size.widthMm > 0 ? `${basis} ${formatSize(row.size)}` : '크기 미입력';
  const exampleNote = row.variantId !== null ? ' · 예시 규격' : '';
  const weightText = describeRowWeight(row, rowUnits);
  const partsText = row.parts
    ? ` · 분해 ${row.parts.map(p => `${p.label} ${p.quantity}개(${formatSize(p.size)})`).join(', ')}`
    : '';
  const disposalText = row.disposalPlanned ? ' · 폐기 예정' : '';
  return `- ${getRowLabel(row)} ${quantity}개 · ${sizeText} · ${weightText}${exampleNote}${partsText}${disposalText}`;
}

export function buildQuoteInquiryText({
  draft,
  data,
  planId,
  plan,
  units,
}: {
  draft: InventoryDraft;
  data: MovingDataSet;
  planId: PlanId;
  plan: PlanResult;
  units: TransportUnit[];
}): string {
  const planTitle = planId === 'reduced' ? '줄인 목록 기준' : '원래 목록 기준';
  const summary = describeMobileSummary(plan, data.combinations);
  const conservative = describeConservative(plan, data.combinations);
  const activeRows = draft.rows
    .filter(row => !row.separateTransport)
    .map(row => ({
      row,
      quantity:
        row.quantity -
        (planId === 'reduced' ? (draft.excludedByRowId[row.id] ?? 0) : 0),
    }))
    .filter(({ quantity }) => quantity > 0);
  const itemRows = activeRows.filter(({ row }) => row.kind === 'item');
  const boxRows = activeRows.filter(({ row }) => row.kind === 'box');
  const separateRows = draft.rows.filter(row => row.separateTransport);
  const excludedRows =
    planId === 'reduced'
      ? draft.rows
          .filter(
            row =>
              !row.separateTransport && (draft.excludedByRowId[row.id] ?? 0) > 0
          )
          .map(row => ({
            row,
            excluded: draft.excludedByRowId[row.id] ?? 0,
          }))
      : [];

  const boxStateLine =
    draft.boxState === 'none'
      ? '잔짐 박스: 없음'
      : draft.boxState === 'unknown' || boxRows.length === 0
        ? '잔짐 박스: 아직 모름(미정)'
        : `잔짐 박스: ${boxRows.reduce((sum, { quantity }) => sum + quantity, 0)}개 입력`;

  const lines: string[] = [
    `[이삿짐 견적 문의용 목록 · ${planTitle}]`,
    '',
    '■ 참고 차량 계산 결과',
    `- ${summary.headline}`,
    `- 예상 부피: ${formatVolume(plan.totalVolumeMm3)} · 무게: ${formatWeight(plan.weight)}`,
  ];

  if (conservative?.changed) {
    lines.push(`- ${conservative.text}`);
  }
  lines.push(
    '- 트럭 크기는 여러 자료의 평균값 기준입니다. 실제 차량의 적재함과 문 크기로 확인 부탁드립니다.'
  );

  lines.push('', '■ 옮길 가구·가전');
  if (itemRows.length > 0) {
    for (const { row, quantity } of itemRows) {
      lines.push(formatRowLine(row, quantity, units));
    }
  } else {
    lines.push('- 없음');
  }

  lines.push('', `■ ${boxStateLine}`);
  for (const { row, quantity } of boxRows) {
    lines.push(formatRowLine(row, quantity, units));
  }

  if (draft.unmeasured.length > 0) {
    lines.push('', '■ 미측정 짐 (계산에서 제외됨)');
    for (const item of draft.unmeasured) {
      lines.push(
        `- ${getSpaceLabel(item.spaceId)} ${item.name} ${item.quantity}개 · 크기 미측정`
      );
    }
  }

  if (separateRows.length > 0) {
    lines.push('', '■ 별도 운송 (계산에서 제외됨)');
    for (const row of separateRows) {
      lines.push(`- ${getRowLabel(row)} ${row.quantity}개`);
    }
  }

  if (excludedRows.length > 0) {
    lines.push('', '■ 제외한 짐 (줄인 목록 기준)');
    for (const { row, excluded } of excludedRows) {
      const disposalTag = row.disposalPlanned ? ' (폐기 예정)' : '';
      lines.push(`- ${getRowLabel(row)} ${excluded}개 제외${disposalTag}`);
    }
  }

  const conditions = listConditions(plan, units, draft.rows);
  if (conditions.length > 0) {
    lines.push('', '■ 계산 조건 (추정·미확인)');
    for (const condition of conditions) {
      lines.push(`- ${condition.text}`);
    }
  }

  const questions = buildMoverQuestions(plan, units, draft.rows);
  if (questions.length > 0) {
    lines.push('', '■ 확인 요청 사항');
    for (const question of questions) {
      lines.push(`- ${question}`);
    }
  }

  return lines.join('\n');
}
