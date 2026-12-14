'use client';

import { CALCULATOR_TOOL_LABELS, type CalculatorToolId } from '../public.ts';

export interface AutoFillProvenanceHintProps {
  sourceTool?: CalculatorToolId | null;
  fieldLabel?: string;
}

export function AutoFillProvenanceHint({
  sourceTool,
  fieldLabel,
}: AutoFillProvenanceHintProps) {
  if (!sourceTool) return null;

  const toolLabel = CALCULATOR_TOOL_LABELS[sourceTool];
  return (
    <p
      data-testid="auto-fill-provenance"
      className="text-xs leading-relaxed text-muted-foreground"
    >
      {fieldLabel
        ? `${toolLabel}에서 ${fieldLabel}을(를) 자동으로 불러왔어요.`
        : `${toolLabel}에서 자동으로 불러왔어요.`}
    </p>
  );
}
