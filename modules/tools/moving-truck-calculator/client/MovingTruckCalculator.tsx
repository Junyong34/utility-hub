'use client';

import { Maximize2, Minimize2 } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/ui/class-names';
import { JumpLink } from '@/shared/client/jump-link';
import { pageContainerClassName } from '@/shared/ui/page-container';
import { useDismissOnBack } from '@/shared/ui/use-dismiss-on-back';
import { MOVING_DATA } from '../domain/data.ts';
import {
  parseInventoryDraft,
  serializeInventoryDraft,
} from '../domain/inventory-draft.ts';
import { normalizeInventory } from '../domain/inventory.ts';
import { MAX_VEHICLES } from '../domain/vehicles.ts';
import { createEstimateRunner } from './estimate-runner.ts';
import { LazyTruckScene } from './LazyTruckScene.tsx';
import { MovingTruckForm } from './MovingTruckForm.tsx';

/** 배치나 추천 순서가 달라지는 변경마다 올린다. */
const ALGORITHM_VERSION = '2';
/** 조합 하나를 평가할 때 허용하는 배치 검사 횟수. */
const CHECK_BUDGET = 500_000;

export function MovingTruckCalculator() {
  const [runner] = useState(() => createEstimateRunner());
  const [expanded, setExpanded] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const previousScroll = useRef<number | null>(null);
  useDismissOnBack(expanded, () => setExpanded(false));

  useLayoutEffect(() => {
    if (previousScroll.current === null) return;
    window.scrollTo({
      top: expanded ? 0 : previousScroll.current,
      behavior: 'instant',
    });
    toggle.current?.focus({ preventScroll: true });
    if (!expanded) previousScroll.current = null;
  }, [expanded]);

  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing)
        return;
      if (
        document.querySelector(
          '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]'
        )
      )
        return;
      setExpanded(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expanded]);

  return (
    <div
      data-truck-expanded={expanded || undefined}
      className={pageContainerClassName(
        'workspace',
        expanded ? 'max-w-none pb-4' : 'pb-12'
      )}
    >
      <div
        className={
          expanded
            ? 'sticky top-0 z-40 flex items-center justify-between gap-3 bg-canvas pt-[max(0.5rem,env(safe-area-inset-top))] pb-2'
            : 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 pb-4 lg:pb-3'
        }
      >
        <h1
          id="moving-truck-title"
          tabIndex={-1}
          className={cn(
            'scroll-mt-24 font-bold break-keep outline-none',
            expanded ? 'text-base' : 'text-lg min-[22.5rem]:text-xl sm:text-2xl'
          )}
        >
          3D 이삿짐 톤수 계산기
        </h1>
        {!expanded && (
          <p className="col-span-2 text-body-sm break-keep text-pretty text-muted-foreground sm:col-span-1 sm:col-start-1">
            큰 짐부터 골라 보세요. 박스 수를 몰라도 1톤·2.5톤·5톤 트럭을 비교할
            수 있어요.{' '}
            <JumpLink
              targetId="truck-example"
              className="font-medium whitespace-nowrap text-foreground underline underline-offset-4"
            >
              1톤과 2.5톤 비교 예시
            </JumpLink>
          </p>
        )}
        <Button
          ref={toggle}
          type="button"
          variant="onCream"
          className="col-start-2 row-start-1 h-11 px-3 sm:row-end-3 sm:px-4"
          onClick={() => {
            if (!expanded) previousScroll.current = window.scrollY;
            setExpanded(!expanded);
          }}
        >
          {expanded ? (
            <Minimize2 aria-hidden="true" />
          ) : (
            <Maximize2 aria-hidden="true" />
          )}
          {expanded ? '전체 보기 종료' : '전체 보기'}
        </Button>
      </div>
      <MovingTruckForm
        expanded={expanded}
        data={MOVING_DATA}
        algorithmVersion={ALGORITHM_VERSION}
        checkBudget={CHECK_BUDGET}
        maxVehicles={MAX_VEHICLES}
        normalizeInventory={normalizeInventory}
        parseDraft={parseInventoryDraft}
        serializeDraft={serializeInventoryDraft}
        runner={runner}
        Scene={LazyTruckScene}
      />
    </div>
  );
}
