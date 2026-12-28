'use client';

import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { LocateFixed, Minus, Plus } from 'lucide-react';
import { readPublicEnv } from '@/config/env/public';
import type {
  ApartmentMapViewState,
  ApartmentSummary,
} from '../domain/contract.ts';

let loading: Promise<void> | undefined;
let unauthorized = false;
const failures = new Set<() => void>();

function loadMaps() {
  const key = readPublicEnv().naverMapClientId;
  if (!key || unauthorized) return Promise.reject();
  if (!loading) {
    loading = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      const fail = () => {
        window.clearTimeout(timer);
        script.remove();
        reject();
      };
      const timer = window.setTimeout(fail, 10000);
      Object.assign(window, {
        navermap_authFailure: () => {
          unauthorized = true;
          fail();
          failures.forEach(notify => notify());
        },
      });
      script.onload = () => {
        window.clearTimeout(timer);
        if (typeof naver === 'undefined' || !naver.maps?.Map) fail();
        else resolve();
      };
      script.onerror = fail;
      script.src =
        'https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=' +
        encodeURIComponent(key);
      document.head.append(script);
    }).catch(() => {
      loading = undefined;
      throw new Error('Map unavailable');
    });
  }
  return loading;
}

export type MapComplex = Pick<
  ApartmentSummary,
  'id' | 'name' | 'roadAddress' | 'coordinates'
>;

export interface MapView {
  key: string;
  center: naver.maps.Coord;
  zoom: number;
}

export const MAGOK_NARU_CENTER = { lat: 37.5673, lng: 126.8276 } as const;

export function getDefaultExploreZoom(viewportWidth: number): number {
  return viewportWidth >= 1024 ? 16 : 15;
}

function extractLatLng(coord: unknown): { lat: number; lng: number } | null {
  if (typeof coord !== 'object' || coord === null) {
    return null;
  }

  const candidate = coord as {
    lat?: number | (() => number);
    lng?: number | (() => number);
    y?: number;
    x?: number;
  };
  const lat =
    typeof candidate.lat === 'function'
      ? candidate.lat()
      : typeof candidate.lat === 'number'
        ? candidate.lat
        : candidate.y;
  const lng =
    typeof candidate.lng === 'function'
      ? candidate.lng()
      : typeof candidate.lng === 'number'
        ? candidate.lng
        : candidate.x;

  if (
    typeof lat === 'number' &&
    Number.isFinite(lat) &&
    typeof lng === 'number' &&
    Number.isFinite(lng)
  ) {
    return { lat, lng };
  }
  return null;
}

export function resolveInitialMapView({
  hero,
  restoredView,
  selectedComplex,
  homeView = null,
  viewportWidth,
}: {
  hero: boolean;
  restoredView: ApartmentMapViewState | null;
  selectedComplex: MapComplex | null;
  /** 선택한 지역의 기본 위치. 없으면 마곡나루역을 쓴다. */
  homeView?: ApartmentMapViewState | null;
  viewportWidth: number;
}): ApartmentMapViewState {
  if (hero) {
    return {
      lat: MAGOK_NARU_CENTER.lat,
      lng: MAGOK_NARU_CENTER.lng,
      zoom: 15,
    };
  }

  if (restoredView) {
    return restoredView;
  }

  const defaultZoom = getDefaultExploreZoom(viewportWidth);
  if (selectedComplex?.coordinates) {
    return {
      lat: selectedComplex.coordinates.lat,
      lng: selectedComplex.coordinates.lng,
      zoom: defaultZoom,
    };
  }

  return (
    homeView ?? {
      lat: MAGOK_NARU_CENTER.lat,
      lng: MAGOK_NARU_CENTER.lng,
      zoom: defaultZoom,
    }
  );
}

interface Props {
  hero?: boolean;
  fullScreen?: boolean;
  viewRef?: React.RefObject<MapView | null>;
  initialView?: ApartmentMapViewState | null;
  regionKey?: string;
  fitRegion?: boolean;
  homeView?: ApartmentMapViewState | null;
  onViewChange?: (view: ApartmentMapViewState) => void;
  complexes: readonly MapComplex[];
  selectedComplexId: string | null;
  onSelectComplex: (id: string) => void;
  onFailure: () => void;
  restoreId?: string | null;
}

export function NaverMap({
  hero = false,
  fullScreen = false,
  viewRef,
  initialView = null,
  regionKey,
  fitRegion,
  homeView = null,
  onViewChange,
  complexes,
  selectedComplexId,
  onSelectComplex,
  onFailure,
  restoreId,
}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const activeMapRef = useRef<naver.maps.Map | null>(null);
  const locationMarkerRef = useRef<naver.maps.Marker | null>(null);
  const [map, setMap] = useState<naver.maps.Map | null>(null);
  const [zoom, setZoom] = useState<number>(() => getDefaultExploreZoom(1280));
  const [minZoom, setMinZoom] = useState(6);
  const [maxZoom, setMaxZoom] = useState(21);
  const [isLocating, setIsLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);

  const select = useEffectEvent(onSelectComplex);
  const reportFailure = useEffectEvent(onFailure);
  const reportViewChange = useEffectEvent((view: ApartmentMapViewState) => {
    onViewChange?.(view);
  });

  const resolveStartView = useEffectEvent((viewportWidth: number) => {
    const previous = viewRef?.current;
    const previousCoords = previous ? extractLatLng(previous.center) : null;
    const restoredView =
      previous && previousCoords
        ? {
            lat: previousCoords.lat,
            lng: previousCoords.lng,
            zoom: previous.zoom,
          }
        : initialView;
    const selectedComplex = selectedComplexId
      ? (complexes.find(item => item.id === selectedComplexId) ?? null)
      : null;

    return resolveInitialMapView({
      hero,
      restoredView,
      selectedComplex,
      homeView,
      viewportWidth,
    });
  });

  const regionKeyRef = useRef(regionKey);
  const moveToRegion = useEffectEvent((target: naver.maps.Map) => {
    if (unauthorized || !naver.maps) return;
    const view =
      initialView ??
      resolveInitialMapView({
        hero,
        restoredView: null,
        selectedComplex: null,
        homeView,
        viewportWidth: window.innerWidth,
      });
    const positions = complexes.flatMap(item =>
      item.coordinates
        ? [new naver.maps.LatLng(item.coordinates.lat, item.coordinates.lng)]
        : []
    );
    if (fitRegion && !initialView && positions.length === 1) {
      target.setZoom(getDefaultExploreZoom(window.innerWidth));
      target.setCenter(positions[0]);
      setZoom(target.getZoom());
      return;
    }
    target.setZoom(view.zoom);
    target.setCenter(new naver.maps.LatLng(view.lat, view.lng));
    if (fitRegion && !initialView && positions.length > 1) {
      target.fitBounds(positions, {
        top: 60,
        left: 32,
        bottom: 48,
        right: 32,
        maxZoom: 16,
      });
    }
    setZoom(target.getZoom());
  });

  const shouldFitOnMount = useEffectEvent(
    () => fitRegion && !initialView && !viewRef?.current && !selectedComplexId
  );

  // 지도를 다시 만들면 네이버 지도 로드 횟수가 늘어나므로 기존 지도를 옮긴다.
  useLayoutEffect(() => {
    if (!map || regionKeyRef.current === regionKey) return;
    regionKeyRef.current = regionKey;
    moveToRegion(map);
  }, [map, regionKey]);

  useEffect(() => {
    const el = container.current;
    if (!el) return;
    let disposed = false;
    let instance: naver.maps.Map | undefined;
    const fail = () => {
      if (!disposed) reportFailure();
    };
    failures.add(fail);
    const observer = new ResizeObserver(() => {
      if (disposed || !el.clientWidth || !el.clientHeight) return;
      if (instance) {
        if (unauthorized || !naver.maps) {
          fail();
          return;
        }
        instance.setSize(new naver.maps.Size(el.clientWidth, el.clientHeight));
        return;
      }
      loadMaps()
        .then(() => {
          if (disposed || instance || unauthorized) return;
          const viewportWidth =
            typeof window !== 'undefined' ? window.innerWidth : el.clientWidth;
          const startView = resolveStartView(viewportWidth);
          instance = new naver.maps.Map(el, {
            center: new naver.maps.LatLng(startView.lat, startView.lng),
            zoom: startView.zoom,
            zoomControl: hero,
            scrollWheel: !hero,
            ...(hero
              ? {
                  zoomControlOptions: {
                    position: naver.maps.Position?.BOTTOM_RIGHT,
                    style: naver.maps.ZoomControlStyle?.SMALL,
                  },
                }
              : {}),
          });
          if (shouldFitOnMount()) moveToRegion(instance);
          activeMapRef.current = instance;
          setZoom(instance.getZoom());
          setMinZoom(instance.getMinZoom?.() ?? 6);
          setMaxZoom(instance.getMaxZoom?.() ?? 21);
          setMap(instance);
        })
        .catch(fail);
    });
    observer.observe(el);
    return () => {
      disposed = true;
      observer.disconnect();
      failures.delete(fail);
      activeMapRef.current = null;
      if (locationMarkerRef.current && !unauthorized && naver.maps) {
        locationMarkerRef.current.setMap(null);
      }
      locationMarkerRef.current = null;
      // On authentication failure the SDK invalidates its own namespace.
      if (instance && !unauthorized && naver.maps) instance.destroy();
      el.replaceChildren();
    };
  }, [hero]);

  // Remove SDK listeners and markers before the passive cleanup destroys the map.
  useLayoutEffect(() => {
    if (!map) return;
    const pins = new Map<
      string,
      { remove: () => void; label: HTMLSpanElement }
    >();
    const points = complexes.flatMap(item =>
      item.coordinates
        ? [
            {
              item,
              position: new naver.maps.LatLng(
                item.coordinates.lat,
                item.coordinates.lng
              ),
            },
          ]
        : []
    );
    const key = points
      .map(p => p.item.id)
      .sort()
      .join(',');
    const selected = points.find(p => p.item.id === selectedComplexId);
    const sdk = naver.maps;
    let frame = 0;
    let restore = restoreId;

    function renderVisible() {
      if (!map || unauthorized || !naver.maps) return;
      try {
        const bounds = map.getBounds();
        const visible = points.filter(p => bounds.hasPoint(p.position));
        const ids = new Set(visible.map(p => p.item.id));
        for (const [id, pin] of pins) {
          if (!ids.has(id)) {
            pin.remove();
            pins.delete(id);
          }
        }
        const projection = map.getProjection();
        const labels: Array<{ x: number; y: number; half: number }> = [];
        for (const { item, position } of visible) {
          const active = selectedComplexId === item.id;
          let pin = pins.get(item.id);
          if (!pin) {
            const button = document.createElement('button');
            button.type = 'button';
            button.title = item.name;
            button.dataset.mapMarker = item.id;
            button.setAttribute('aria-pressed', String(active));
            button.setAttribute(
              'aria-label',
              item.name + ' ' + item.roadAddress
            );
            button.className =
              'group relative grid size-7 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:ease-out motion-safe:enabled:active:scale-[0.96]';
            const dot = document.createElement('span');
            dot.className = active
              ? 'size-4 rounded-full bg-primary-deep border-2 border-white shadow-sm'
              : 'size-3 rounded-full bg-primary border-2 border-white shadow-sm';
            const label = document.createElement('span');
            label.textContent = (active ? '✓ ' : '') + item.name;
            label.className =
              'absolute bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border px-2 py-1 text-xs font-bold shadow-sm group-hover:visible group-focus-visible:visible ' +
              (active
                ? 'border-primary-action bg-primary-action text-on-primary-action'
                : 'border-hairline-strong bg-surface text-foreground');
            button.append(dot, label);
            const marker = new sdk.Marker({
              map,
              position,
              zIndex: active ? 1000 : 1,
              icon: { content: button, anchor: new sdk.Point(14, 14) },
            });
            const listener = sdk.Event.addListener(marker, 'click', () =>
              select(item.id)
            );
            button.onkeydown = event => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                event.stopPropagation();
                if (!event.repeat) select(item.id);
              }
            };
            if (restore === item.id) {
              restore = null;
              requestAnimationFrame(() => {
                if (button.isConnected) button.focus({ preventScroll: true });
              });
            }
            pin = {
              label,
              remove: () => {
                button.onkeydown = null;
                if (unauthorized || !naver.maps) return;
                sdk.Event.removeListener(listener);
                marker.setMap(null);
              },
            };
            pins.set(item.id, pin);
          }
        }
        // Keep DOM and keyboard order stable. Give the selected label first choice of space.
        const projected = visible.map(({ item, position }) => {
          const label = pins.get(item.id)!.label;
          const { x, y } = projection.fromCoordToOffset(position);
          return {
            x,
            y,
            label,
            active: item.id === selectedComplexId,
            half: (label.offsetWidth || item.name.length * 12 + 20) / 2,
          };
        });
        projected.sort((a, b) => Number(b.active) - Number(a.active));
        const width = container.current?.clientWidth ?? 0;
        for (const p of projected) {
          const { x, y, half, label, active } = p;
          const show =
            active ||
            (y > 38 &&
              x >= half &&
              x + half <= width &&
              !labels.some(
                l =>
                  Math.abs(l.y - y) < 32 &&
                  Math.abs(l.x - x) < l.half + half + 4
              ) &&
              !projected.some(
                q =>
                  q !== p &&
                  Math.abs(q.x - x) < half + 6 &&
                  Math.abs(q.y - (y - 19)) < 19
              ));
          label.classList.toggle('invisible', !show);
          if (show) labels.push({ x, y, half });
        }

        const center = map.getCenter();
        const currentZoom = map.getZoom();
        if (viewRef) {
          viewRef.current = {
            key,
            center,
            zoom: currentZoom,
          };
        }
        if (!hero) {
          const coords = extractLatLng(center);
          if (
            coords &&
            typeof currentZoom === 'number' &&
            Number.isFinite(currentZoom)
          ) {
            reportViewChange({
              lat: Math.round(coords.lat * 1_000_000) / 1_000_000,
              lng: Math.round(coords.lng * 1_000_000) / 1_000_000,
              zoom: Math.round(currentZoom),
            });
          }
        }
      } catch {
        reportFailure();
      }
    }
    function schedule() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(renderVisible);
    }
    const subscriptions: naver.maps.MapEventListener[] = [];
    try {
      if (!hero) {
        if (selected && !map.getBounds().hasPoint(selected.position)) {
          map.setCenter(selected.position);
        } else if (points.length === 1) {
          map.setCenter(points[0].position);
        }
      }
      for (const event of ['bounds_changed', 'idle', 'size_changed']) {
        subscriptions.push(sdk.Event.addListener(map, event, schedule));
      }
      if (!hero) {
        subscriptions.push(
          sdk.Event.addListener(map, 'zoom_changed', () => {
            if (!unauthorized && naver.maps) {
              setZoom(map.getZoom());
              schedule();
            }
          })
        );
      }
      schedule();
    } catch {
      reportFailure();
    }
    return () => {
      cancelAnimationFrame(frame);
      if (!unauthorized && naver.maps)
        subscriptions.forEach(listener => sdk.Event.removeListener(listener));
      pins.forEach(pin => pin.remove());
    };
  }, [map, complexes, selectedComplexId, restoreId, hero, viewRef]);

  const handleZoomIn = () => {
    if (!map || unauthorized || !naver.maps) return;
    const current = map.getZoom();
    const limit = map.getMaxZoom?.() ?? maxZoom;
    const next = Math.min(limit, current + 1);
    if (next !== current) {
      map.setZoom(next);
      setZoom(next);
    }
  };

  const handleZoomOut = () => {
    if (!map || unauthorized || !naver.maps) return;
    const current = map.getZoom();
    const limit = map.getMinZoom?.() ?? minZoom;
    const next = Math.max(limit, current - 1);
    if (next !== current) {
      map.setZoom(next);
      setZoom(next);
    }
  };

  const handleMoveToCurrentLocation = () => {
    if (!map || unauthorized || !naver.maps) return;
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationNotice('이 브라우저에서는 현재 위치를 확인할 수 없어요.');
      return;
    }

    setLocationNotice(null);
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      position => {
        setIsLocating(false);
        if (activeMapRef.current !== map || unauthorized || !naver.maps) {
          return;
        }
        const coords = new naver.maps.LatLng(
          position.coords.latitude,
          position.coords.longitude
        );
        map.setCenter(coords);
        if (map.getZoom() < 16) {
          map.setZoom(16);
          setZoom(16);
        }
        if (locationMarkerRef.current) {
          locationMarkerRef.current.setMap(null);
          locationMarkerRef.current = null;
        }
        const markerEl = document.createElement('div');
        markerEl.dataset.currentLocationMarker = 'true';
        markerEl.setAttribute('role', 'img');
        markerEl.setAttribute('aria-label', '현재 위치');
        markerEl.className =
          'grid size-5 place-items-center rounded-full bg-primary/20 ring-2 ring-primary/40';
        const innerDot = document.createElement('span');
        innerDot.className =
          'size-2.5 rounded-full border-2 border-canvas bg-primary-deep shadow-xs';
        markerEl.append(innerDot);

        locationMarkerRef.current = new naver.maps.Marker({
          map,
          position: coords,
          zIndex: 900,
          icon: {
            content: markerEl,
            anchor: new naver.maps.Point(10, 10),
          },
        });
      },
      () => {
        setIsLocating(false);
        setLocationNotice(
          '현재 위치를 확인하지 못했어요. 위치 권한을 확인해 주세요.'
        );
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60_000 }
    );
  };

  return (
    <div className={fullScreen ? 'relative h-full w-full' : 'relative'}>
      <div
        ref={container}
        className={
          hero
            ? 'h-56 w-full sm:h-64 lg:h-80'
            : fullScreen
              ? 'h-full w-full'
              : 'h-[min(65dvh,520px)] w-full lg:h-[clamp(400px,50dvh,520px)]'
        }
        role="region"
        aria-label="네이버 아파트 지도"
      />
      {!hero && map ? (
        <div
          data-testid="map-controls-bottom-right"
          className="absolute right-3 bottom-3 z-20 flex flex-col items-end gap-2"
        >
          {locationNotice ? (
            <p
              role="status"
              className="max-w-[14rem] rounded-lg border border-hairline bg-canvas/95 px-2.5 py-1.5 text-[11px] font-medium text-foreground shadow-sm backdrop-blur-xs"
            >
              {locationNotice}
            </p>
          ) : null}

          <button
            type="button"
            aria-label="내 위치로 이동"
            title="내 위치로 이동"
            disabled={isLocating}
            onClick={handleMoveToCurrentLocation}
            className="grid size-10 place-items-center rounded-xl border border-hairline bg-canvas/95 text-foreground shadow-sm backdrop-blur-xs transition-colors hover:bg-cream-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          >
            <LocateFixed
              aria-hidden="true"
              className={
                isLocating ? 'size-4 animate-pulse text-primary-text' : 'size-4'
              }
            />
          </button>

          <div
            role="group"
            aria-label="지도 확대 및 축소"
            className="flex flex-col overflow-hidden rounded-xl border border-hairline bg-canvas/95 shadow-sm backdrop-blur-xs"
          >
            <button
              type="button"
              aria-label="지도 확대"
              title="지도 확대"
              disabled={zoom >= maxZoom}
              onClick={handleZoomIn}
              className="grid size-10 place-items-center border-b border-hairline-soft text-foreground transition-colors hover:bg-cream-soft focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus aria-hidden="true" className="size-4" />
            </button>
            <button
              type="button"
              aria-label="지도 축소"
              title="지도 축소"
              disabled={zoom <= minZoom}
              onClick={handleZoomOut}
              className="grid size-10 place-items-center text-foreground transition-colors hover:bg-cream-soft focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Minus aria-hidden="true" className="size-4" />
            </button>
          </div>
        </div>
      ) : null}
      {!map && (
        <p
          role="status"
          className="absolute inset-0 grid place-items-center text-sm text-muted-foreground"
        >
          지도를 불러오는 중입니다.
        </p>
      )}
    </div>
  );
}
