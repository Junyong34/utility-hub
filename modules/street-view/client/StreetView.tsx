'use client';

import { useEffect, useRef, useState } from 'react';
import { ExternalLink, MapPin } from 'lucide-react';
import {
  loadNaverPanorama,
  subscribeNaverMapsFailure,
} from '@/shared/client/naver-maps';
import { Button } from '@/shared/ui/button';
import {
  formatPhotoMonth,
  naverMapSearchUrl,
  parsePan,
  parseStreetViewPoint,
} from '../domain/street-view.ts';

export interface StreetViewProps {
  /** 촬영 위치 `위도,경도`. 가장 가까운 거리뷰를 연다. */
  position?: string;
  /** 처음 바라볼 방위각. 북쪽이 0, 동쪽이 90이다. */
  pan?: string;
  /** 화면에 보여 줄 장소 이름이자 네이버 지도 검색어. */
  place?: string;
  /** 거리뷰에서 무엇을 찾아야 하는지 설명하는 문장. */
  caption?: string;
}

type Status = 'idle' | 'loading' | 'ready' | 'failed';

export function StreetView({
  position,
  pan,
  place = '주차장',
  caption,
}: StreetViewProps) {
  const container = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [photoMonth, setPhotoMonth] = useState<string | null>(null);
  const opened = status !== 'idle' && status !== 'failed';
  const available = parseStreetViewPoint(position) !== null;

  useEffect(() => {
    const el = container.current;
    const from = parseStreetViewPoint(position);
    if (!opened || !el || !from) return;

    let disposed = false;
    let observer: ResizeObserver | undefined;
    const fail = () => {
      if (!disposed) setStatus('failed');
    };
    const unsubscribeFailure = subscribeNaverMapsFailure(fail);

    loadNaverPanorama()
      .then(() => {
        if (disposed) return;
        const { maps } = naver;
        const panorama = new maps.Panorama(el, {
          position: new maps.LatLng(from.lat, from.lng),
          size: new maps.Size(el.clientWidth, el.clientHeight),
          pov: { pan: parsePan(pan), tilt: 0, fov: 100 },
          flightSpot: false,
          zoomControl: true,
        });
        maps.Event.addListener(panorama, 'pano_status', (state: string) => {
          if (state !== 'OK') fail();
        });
        maps.Event.addListener(panorama, 'pano_changed', () => {
          if (disposed) return;
          setPhotoMonth(formatPhotoMonth(panorama.getLocation()?.photodate));
        });
        maps.Event.addListener(panorama, 'init', () => {
          if (disposed) return;
          setPhotoMonth(formatPhotoMonth(panorama.getLocation()?.photodate));
          setStatus('ready');
        });
        observer = new ResizeObserver(() => {
          if (!disposed && el.clientWidth && el.clientHeight) {
            panorama.setSize(new maps.Size(el.clientWidth, el.clientHeight));
          }
        });
        observer.observe(el);
      })
      .catch(fail);

    return () => {
      disposed = true;
      observer?.disconnect();
      unsubscribeFailure();
      el.replaceChildren();
    };
  }, [opened, position, pan]);

  return (
    <figure
      data-testid="street-view"
      className="not-prose my-6 overflow-hidden rounded-xl border border-hairline bg-cream-soft"
    >
      {opened ? (
        <div className="relative h-72 sm:h-96">
          <div
            ref={container}
            role="region"
            aria-label={`${place} 네이버 거리뷰`}
            className="h-full w-full"
          />
          {status === 'loading' ? (
            <p
              role="status"
              className="absolute inset-0 grid place-items-center text-sm text-muted-foreground"
            >
              거리뷰를 불러오는 중입니다.
            </p>
          ) : null}
        </div>
      ) : (
        <div className="flex flex-col items-start gap-3 p-4 sm:p-5">
          <p className="flex items-center gap-1.5 text-base font-bold text-foreground">
            <MapPin aria-hidden="true" className="size-4 shrink-0" />
            {place} 거리뷰
          </p>
          {status === 'failed' ? (
            <p role="status" className="text-sm text-muted-foreground">
              거리뷰를 불러오지 못했어요. 아래 네이버 지도에서 확인해 주세요.
            </p>
          ) : available ? (
            <>
              <p className="text-sm text-muted-foreground">
                누르면 네이버 지도에 접속해 실제 도로 사진을 보여 줍니다.
              </p>
              <Button type="button" onClick={() => setStatus('loading')}>
                주차장 입구 거리뷰 보기
              </Button>
            </>
          ) : null}
        </div>
      )}
      <figcaption className="flex flex-col gap-2 border-t border-hairline-soft bg-canvas px-4 py-3 text-sm text-muted-foreground sm:px-5">
        {caption ? <span className="break-keep">{caption}</span> : null}
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {status === 'ready' && photoMonth ? (
            <span>촬영 {photoMonth} · 네이버 거리뷰</span>
          ) : null}
          <a
            href={naverMapSearchUrl(place)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-6 items-center gap-1 font-medium text-foreground underline underline-offset-4"
          >
            네이버 지도에서 길찾기
            <ExternalLink aria-hidden="true" className="size-3.5" />
            <span className="sr-only">(새 창)</span>
          </a>
        </span>
      </figcaption>
    </figure>
  );
}
