import type { DistrictIndexEntry } from '../domain/district-directory.ts';

export interface ApartmentRegionSelectProps {
  disabled?: boolean;
  districts: readonly DistrictIndexEntry[];
  districtCode: string;
  onChangeDistrict: (districtCode: string) => void;
}

interface SidoGroup {
  name: string;
  districts: Array<{ code: string; name: string }>;
}

function groupBySido(districts: readonly DistrictIndexEntry[]): SidoGroup[] {
  const groups = new Map<string, SidoGroup>();
  for (const { districtCode, regionLabel } of districts) {
    const [sido, ...rest] = regionLabel.split(' ');
    const group = groups.get(sido) ?? { name: sido, districts: [] };
    group.districts.push({ code: districtCode, name: rest.join(' ') || sido });
    groups.set(sido, group);
  }
  return [...groups.values()];
}

const SELECT_CLASS =
  'h-9 min-w-0 flex-1 rounded-md border border-hairline-strong bg-canvas px-2 text-base md:text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export function ApartmentRegionSelect({
  disabled,
  districts,
  districtCode,
  onChangeDistrict,
}: ApartmentRegionSelectProps) {
  const groups = groupBySido(districts);
  const activeGroup = groups.find(group =>
    group.districts.some(item => item.code === districtCode)
  );
  if (!activeGroup) return null;

  return (
    <div
      role="group"
      aria-label="지역 선택"
      className="flex min-w-0 flex-1 gap-2"
    >
      <select
        disabled={disabled}
        aria-label="시·도"
        value={activeGroup.name}
        onChange={event => {
          const next = groups.find(group => group.name === event.target.value);
          if (next) onChangeDistrict(next.districts[0].code);
        }}
        className={SELECT_CLASS}
      >
        {groups.map(group => (
          <option key={group.name} value={group.name}>
            {group.name}
          </option>
        ))}
      </select>
      <select
        disabled={disabled}
        aria-label="시·군·구"
        value={districtCode}
        onChange={event => onChangeDistrict(event.target.value)}
        className={SELECT_CLASS}
      >
        {activeGroup.districts.map(item => (
          <option key={item.code} value={item.code}>
            {item.name}
          </option>
        ))}
      </select>
    </div>
  );
}
