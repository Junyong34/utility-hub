import type { VehicleSpec } from '../../domain/types.ts';
import { getTruckPalette } from './scene-model.ts';
import { TRUCK_COLORS } from './truck-colors.ts';
import { buildTruckOutline } from './truck-outline.ts';
import { useSceneTheme } from './use-scene-theme.ts';

const PANEL_COLORS = { light: '#f6f4ee', dark: '#e4ddd0' } as const;

interface TruckIconProps {
  vehicle: VehicleSpec;
  /** 이 길이를 부모 폭 전체로 본다. 같은 값을 쓰면 트럭끼리 크기를 비교할 수 있다. */
  scaleLengthMm: number;
}

/** 3D 트럭을 옆에서 본 아이콘. 이름은 옆의 글자가 알려준다. */
export default function TruckIcon({ vehicle, scaleLengthMm }: TruckIconProps) {
  const theme = useSceneTheme();
  const mode = theme.dark ? 'dark' : 'light';
  const { cab, chassis } = getTruckPalette(vehicle.id, theme.dark, theme);
  const { lengthMm, heightMm, layers } = buildTruckOutline(vehicle);
  const colors = {
    ...TRUCK_COLORS[mode],
    accent: cab,
    chassis,
    panel: PANEL_COLORS[mode],
  };
  return (
    <svg
      viewBox={`0 0 ${lengthMm} ${heightMm}`}
      aria-hidden="true"
      style={{ width: `${(lengthMm / scaleLengthMm) * 100}%` }}
      className="block h-auto shrink-0"
    >
      {layers.map(({ tone, path }, index) => (
        <path key={index} d={path} fill={colors[tone]} />
      ))}
    </svg>
  );
}
