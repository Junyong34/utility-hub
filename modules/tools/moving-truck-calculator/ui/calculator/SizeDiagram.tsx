/** 가로·깊이·높이가 어느 변인지 알려주는 그림. 실제 비율은 아니다. */
export function SizeDiagram({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 176 112"
      aria-hidden="true"
      className={className}
      fill="none"
      strokeLinejoin="round"
    >
      <path
        d="M40 36 L112 36 L112 86 L40 86 Z"
        className="fill-cream stroke-hairline-strong"
      />
      <path
        d="M40 36 L64 16 L136 16 L112 36 Z"
        className="fill-cream-soft stroke-hairline-strong"
      />
      <path
        d="M112 36 L136 16 L136 66 L112 86 Z"
        className="fill-cream-deeper stroke-hairline-strong"
      />
      <g className="stroke-primary" strokeWidth="2.5" strokeLinecap="round">
        <path d="M40 86 H112" />
        <path d="M112 86 L136 66" />
        <path d="M40 36 V86" />
      </g>
      <g className="fill-foreground text-[11px] font-semibold">
        <text x="76" y="102" textAnchor="middle">
          가로
        </text>
        <text x="130" y="88">
          깊이
        </text>
        <text x="33" y="65" textAnchor="end">
          높이
        </text>
      </g>
    </svg>
  );
}
