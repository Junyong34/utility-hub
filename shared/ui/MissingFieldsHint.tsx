interface MissingFieldsHintProps {
  id: string;
  /** 계산에 필요하지만 아직 채우지 않은 항목 이름 */
  fields: readonly string[];
}

/** 계산 버튼이 꺼져 있는 이유를 버튼 옆에서 알려 준다. */
export function MissingFieldsHint({ id, fields }: MissingFieldsHintProps) {
  if (fields.length === 0) return null;

  return (
    <p id={id} className="text-sm leading-relaxed text-muted-foreground">
      계산하려면 {fields.join(', ')} 입력이 필요해요.
    </p>
  );
}
