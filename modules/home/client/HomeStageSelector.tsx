'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRightIcon, ChevronRightIcon } from 'lucide-react';

import { trackGaEvent } from '@/shared/client/analytics';
import { cn } from '@/shared/ui/class-names';

import type { HomeStageOption } from '../domain/home-content.ts';

export interface HomeStageSelectorProps {
  stages: readonly HomeStageOption[];
}

export function HomeStageSelector({ stages }: HomeStageSelectorProps) {
  const [activeStageId, setActiveStageId] = useState<string>(
    stages[0]?.id ?? ''
  );

  if (stages.length === 0) return null;

  const activeStage =
    stages.find(stage => stage.id === activeStageId) ?? stages[0];

  const handleSelectStage = (stageId: string) => {
    setActiveStageId(stageId);
    trackGaEvent('home_stage_select', { stage_id: stageId });
  };

  return (
    <section aria-labelledby="home-stage-title" className="space-y-4">
      <div className="space-y-1">
        <h2
          id="home-stage-title"
          className="text-xl font-bold tracking-tight text-foreground"
        >
          지금 어떤 단계인가요?
        </h2>
        <p className="text-sm text-muted-foreground">
          집 보는 중부터 계약 후 잔금, 이사 준비까지 현재 단계에 맞는 도구와
          가이드를 골라보세요.
        </p>
      </div>

      <div
        role="group"
        aria-label="집 사는 단계 선택"
        className="grid grid-cols-3 gap-2 rounded-xl border border-hairline-soft bg-surface/80 p-1.5"
      >
        {stages.map(stage => {
          const isActive = stage.id === activeStage.id;
          return (
            <button
              key={stage.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => handleSelectStage(stage.id)}
              className={cn(
                'rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors duration-150 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
                isActive
                  ? 'bg-primary-action text-on-primary-action shadow-subtle'
                  : 'text-foreground hover:bg-card'
              )}
            >
              {stage.stageLabel}
            </button>
          );
        })}
      </div>

      <div
        data-testid="home-stage-panel"
        className="space-y-4 rounded-2xl border border-hairline-soft bg-card p-5 shadow-subtle sm:p-6"
      >
        <div className="space-y-1">
          <p className="text-xs font-semibold text-primary-deep dark:text-primary">
            {activeStage.title}
          </p>
          <p className="text-sm leading-relaxed text-muted-foreground break-keep">
            {activeStage.description}
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-foreground">
            이 단계에 필요한 도구
          </p>
          <ul className="flex flex-wrap gap-2">
            {activeStage.links.map(link => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-cream-soft/80 px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/50 hover:bg-cream focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none dark:bg-cream/30"
                >
                  <span>{link.label}</span>
                  <ArrowRightIcon
                    aria-hidden="true"
                    className="size-3.5 text-primary-deep dark:text-primary"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {activeStage.guides.length > 0 ? (
          <div className="space-y-2 border-t border-hairline-soft pt-3.5">
            <p className="text-xs font-semibold text-foreground">
              함께 볼 가이드
            </p>
            <ul className="divide-y divide-hairline-soft rounded-xl border border-hairline-soft bg-surface/50">
              {activeStage.guides.map(guide => (
                <li key={guide.href}>
                  <Link
                    href={guide.href}
                    className="group flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs font-medium text-foreground transition-colors hover:bg-card focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    <span className="line-clamp-1 group-hover:text-primary-deep dark:group-hover:text-primary">
                      {guide.title}
                    </span>
                    <ChevronRightIcon
                      aria-hidden="true"
                      className="size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary-deep dark:group-hover:text-primary"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </section>
  );
}
