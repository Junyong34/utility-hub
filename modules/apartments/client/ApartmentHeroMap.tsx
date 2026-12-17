'use client';

import type { ReactNode } from 'react';
import { useState } from 'react';
import { MapPin } from 'lucide-react';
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
        className="h-12 rounded-xl border border-hairline-soft bg-cream-soft lg:h-80"
      />
    );
  }

  if (status === 'prompt') {
    return (
      <div data-testid="home-map-consent-gate">
        {fallbackPreview}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline-soft bg-cream-soft/75 px-3 py-2 text-xs text-muted-foreground lg:flex-nowrap lg:rounded-none lg:border-0 lg:bg-transparent lg:px-0 lg:pt-2 lg:pb-0">
          <span className="flex min-w-0 flex-1 items-center gap-1.5 break-keep">
            <MapPin
              aria-hidden="true"
              className="size-3.5 shrink-0 text-primary lg:hidden"
            />
            <span>동의하면 마곡나루역 주변 실제 네이버 지도를 표시합니다.</span>
          </span>
          <Button
            type="button"
            size="xs"
            variant="outline"
            className="shrink-0 bg-canvas lg:bg-transparent"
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
