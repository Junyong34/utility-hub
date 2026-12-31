'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { ArrowRightIcon, CalculatorIcon, MapPinIcon } from 'lucide-react';
import {
  HomeApartmentFinder,
  type HomeApartmentFinderSummary,
  type HomeApartmentSaleSelection,
} from '@/modules/apartments/client';
import { Button } from '@/shared/ui/button';
import { pageContainerClassName } from '@/shared/ui/page-container';
import { HomeHeroCalculator } from './HomeHeroCalculator.tsx';

export interface HomeApartmentAndCostBridgeProps {
  apartmentPilot: HomeApartmentFinderSummary;
  hasMortgageLimitCalculator: boolean;
}

/**
 * 홈의 "아파트 찾기"와 "매매 비용" 두 구간을 클라이언트 상태로 연결한다.
 * 거래를 고르면 아래 부대비용 구간으로 스크롤하고 기존 수동 입력을 보호한다.
 */
export function HomeApartmentAndCostBridge({
  apartmentPilot,
  hasMortgageLimitCalculator,
}: HomeApartmentAndCostBridgeProps) {
  const [pendingSale, setPendingSale] =
    useState<HomeApartmentSaleSelection | null>(null);
  const isUnavailable = apartmentPilot.mode === 'unavailable';

  const scrollToCostInput = useCallback(() => {
    const inputEl = document.getElementById('home-hero-sale-price');
    const sectionEl = document.getElementById('home-section-cost');
    const target = inputEl ?? sectionEl;
    if (!target) return;
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    target.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'center',
    });
    inputEl?.focus({ preventScroll: true });
  }, []);

  const handleApplySale = useCallback(
    (selection: HomeApartmentSaleSelection) => {
      setPendingSale(selection);
      requestAnimationFrame(() => {
        const sectionEl = document.getElementById('home-section-cost');
        if (!sectionEl) return;
        const reduceMotion = window.matchMedia(
          '(prefers-reduced-motion: reduce)'
        ).matches;
        sectionEl.scrollIntoView({
          behavior: reduceMotion ? 'auto' : 'smooth',
          block: 'start',
        });
        sectionEl.focus({ preventScroll: true });
      });
    },
    []
  );

  const handleClearPendingSale = useCallback(() => {
    setPendingSale(null);
  }, []);

  const apartmentsSection = (
    <section
      id="home-section-apartments"
      tabIndex={-1}
      aria-labelledby="home-apartments-title"
      className="scroll-mt-20 bg-canvas py-12 outline-none sm:py-16 lg:py-20"
    >
      <div
        className={pageContainerClassName(
          'wide',
          'grid gap-6 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:items-center lg:gap-12'
        )}
      >
        {/* 모바일은 제목·설명 → 조작 화면 → 상세 이동 순서 */}
        <div className="space-y-3 lg:order-2">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-text">
            <MapPinIcon aria-hidden="true" className="size-3.5" />
            아파트 찾기
          </p>
          <h2
            id="home-apartments-title"
            className="text-2xl leading-tight font-bold tracking-tight break-keep text-foreground sm:text-3xl lg:text-4xl"
          >
            살고 싶은 동네에서 아파트를 찾아보세요
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground break-keep sm:text-base">
            지도나 목록에서 단지를 고르고 실거래를 확인하세요. 마음에 드는
            거래를 고르면 아래 매매 비용 계산으로 바로 이어집니다.
          </p>
          <div className="hidden pt-2 lg:block">
            <Button asChild variant="dark" size="lg" className="rounded-full">
              <a href="/home-buying/apartments">
                지도에서 아파트 찾기
                <ArrowRightIcon aria-hidden="true" className="size-4" />
              </a>
            </Button>
          </div>
        </div>

        <div className="min-w-0 space-y-4 lg:order-1">
          <HomeApartmentFinder
            summary={apartmentPilot}
            onApplySale={handleApplySale}
            onJumpToManualInput={scrollToCostInput}
          />
          <div className="lg:hidden">
            <Button
              asChild
              variant="dark"
              size="lg"
              className="w-full rounded-full"
            >
              <a href="/home-buying/apartments">
                지도에서 아파트 찾기
                <ArrowRightIcon aria-hidden="true" className="size-4" />
              </a>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );

  const costSection = (
    <section
      id="home-section-cost"
      tabIndex={-1}
      aria-labelledby="home-cost-title"
      className="scroll-mt-20 bg-surface/75 py-12 outline-none sm:py-16 lg:py-20"
    >
      <div
        className={pageContainerClassName(
          'wide',
          'grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-12'
        )}
      >
        <div className="space-y-3">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-text">
            <CalculatorIcon aria-hidden="true" className="size-3.5" />
            매매 비용
          </p>
          <h2
            id="home-cost-title"
            className="text-2xl leading-tight font-bold tracking-tight break-keep text-foreground sm:text-3xl lg:text-4xl"
          >
            집값 외에 얼마나 더 들까요?
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground break-keep sm:text-base">
            취득세와 중개보수, 등기·이사비까지 한눈에 더해 보세요. 대출금을 빼면
            잔금일까지 준비할 현금이 얼마인지 이어서 계산할 수 있어요.
          </p>
          <div className="hidden pt-2 lg:block">
            <Button asChild variant="dark" size="lg" className="rounded-full">
              <Link href="/tools/home-buying-funds-calculator">
                필요한 현금 계산하기
                <ArrowRightIcon aria-hidden="true" className="size-4" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <HomeHeroCalculator
            variant="home-compact"
            hasMortgageLimitCalculator={hasMortgageLimitCalculator}
            pendingApartmentSale={pendingSale}
            onClearPendingSale={handleClearPendingSale}
          />
          <div className="lg:hidden">
            <Button
              asChild
              variant="dark"
              size="lg"
              className="w-full rounded-full"
            >
              <Link href="/tools/home-buying-funds-calculator">
                필요한 현금 계산하기
                <ArrowRightIcon aria-hidden="true" className="size-4" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );

  // 자료 준비 중(unavailable)에는 매매가 직접 입력을 먼저 보여준다.
  return isUnavailable ? (
    <>
      {costSection}
      {apartmentsSection}
    </>
  ) : (
    <>
      {apartmentsSection}
      {costSection}
    </>
  );
}
