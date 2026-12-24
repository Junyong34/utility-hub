'use client';

import { useEffect, useEffectEvent, useState, type ComponentType } from 'react';
import type { TruckSceneProps } from './contracts.ts';

/**
 * 장면을 열 때만 3D 코드를 받는다. 받지 못하면 onUnavailable로 알리고,
 * 다시 마운트하면 새로 받는다.
 */
export function LazyTruckScene(props: TruckSceneProps) {
  const [Scene, setScene] = useState<ComponentType<TruckSceneProps> | null>(
    null
  );
  const reportUnavailable = useEffectEvent(() => props.onUnavailable());

  useEffect(() => {
    let active = true;
    import('./scene/TruckScene.tsx').then(
      ({ TruckScene }) => {
        if (active) setScene(() => TruckScene);
      },
      () => {
        if (active) reportUnavailable();
      }
    );
    return () => {
      active = false;
    };
  }, []);

  if (!Scene) {
    return (
      <p
        role="status"
        className="grid min-h-72 place-items-center rounded-lg border border-hairline bg-surface text-sm text-muted-foreground"
      >
        3D를 준비하고 있어요
      </p>
    );
  }
  return <Scene {...props} />;
}
