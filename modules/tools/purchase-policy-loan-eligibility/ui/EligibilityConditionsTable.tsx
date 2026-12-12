import type {
  EligibilityCheck,
  EligibilityStatus,
} from '@/shared/contracts/eligibility';

const statuses: Record<
  EligibilityStatus,
  { label: string; className: string }
> = {
  met: { label: '충족', className: 'bg-muted text-foreground' },
  unmet: { label: '미충족', className: 'bg-destructive/10 text-destructive' },
  'needs-review': {
    label: '확인 필요',
    className: 'bg-accent text-accent-foreground',
  },
};

interface EligibilityConditionsTableProps {
  name: string;
  checks: readonly (EligibilityCheck & { id: string; label: string })[];
}

export function EligibilityConditionsTable({
  name,
  checks,
}: EligibilityConditionsTableProps) {
  return (
    <table className="w-full table-fixed text-sm">
      <caption className="sr-only">{name} 조건표</caption>
      <thead className="border-b border-hairline-soft text-muted-foreground">
        <tr>
          <th scope="col" className="pb-2 text-start font-medium">
            조건
          </th>
          <th scope="col" className="w-24 pb-2 text-end font-medium">
            판정
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-hairline-soft">
        {checks.map(({ id, label, status, reason }) => (
          <tr key={id} className="align-top">
            <th scope="row" className="py-3 pe-3 text-start font-normal">
              <span className="block break-words font-medium">{label}</span>
              <span className="mt-1 block break-words leading-relaxed text-muted-foreground">
                {reason}
              </span>
            </th>
            <td className="py-3 text-end">
              <span
                className={`inline-block rounded-md px-2 py-1 font-medium ${statuses[status].className}`}
              >
                {statuses[status].label}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
