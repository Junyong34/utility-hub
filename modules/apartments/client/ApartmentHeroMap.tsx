'use client';

import type { ReactNode } from 'react';
import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { openApartment } from './hero-selection';
import { NaverMap, type MapComplex } from './naver-map';
import { useMapConsent } from './use-map-consent.ts';

export interface ApartmentHeroMapProps {
  complexes: readonly MapComplex[];
  fallbackPreview?: ReactNode;
}

export function ApartmentHeroMap({
  complexes,
  fallbackPreview,
}: ApartmentHeroMapProps) {
  const { status, grant } = useMapConsent();
  const [failed, setFailed] = useState(false);

  if (status === 'pending') {
    return (
      <div
        aria-hidden="true"
        className="hidden h-80 rounded-xl border border-hairline-soft bg-cream-soft lg:block"
      />
    );
  }

  if (status === 'prompt') {
    return (
      <div data-testid="home-map-consent-gate">
        {fallbackPreview}
        <div className="hidden items-center justify-between gap-2 pt-2 text-xs text-muted-foreground lg:flex">
          <span>동의하면 마곡나루역 주변 실제 네이버 지도를 표시합니다.</span>
          <Button
            type="button"
            size="xs"
            variant="outline"
            onClick={() => grant()}
          >
            동의하고 지도 보기
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="home-live-map"
      className="overflow-hidden rounded-xl border border-hairline-soft bg-cream-soft"
    >
      {failed ? (
        <p role="status" className="p-4 text-sm">
          지도를 불러오지 못했어요. 위 검색 버튼에서 단지를 찾아보세요.
        </p>
      ) : (
        <NaverMap
          hero
          complexes={complexes}
          selectedComplexId={null}
          onSelectComplex={openApartment}
          onFailure={() => setFailed(true)}
        />
      )}
    </div>
  );
}
