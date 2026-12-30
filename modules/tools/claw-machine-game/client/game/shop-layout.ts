import { MACHINES } from '../../domain/machines.ts';
import {
  FIRST_STOP,
  SHOP_STOPS,
  isMachine,
  type ShopStop,
} from '../../domain/shop.ts';
import { cabinetFrame } from '../scene/cabinet-geometry.ts';

export const SHELF_WIDTH = 11.4;
export const COIN_CHANGER_WIDTH = 6;
const GAP = 1.7;

/** 가게 바닥과 천장. 기계 유리 안의 바닥이 0이다. */
export const FLOOR_Y = -6.05;
export const CEILING_Y = 15.5;
export const BACK_WALL_Z = -9.5;
/** 유리문이 있는 앞벽. 기계 앞면이 0이다. */
export const FACADE_Z = 38;

export interface StopPlace {
  stop: ShopStop;
  /** 가운데의 가로 위치 */
  x: number;
  width: number;
}

function widthOf(stop: ShopStop): number {
  if (isMachine(stop)) return cabinetFrame(MACHINES[stop]).width;
  return stop === 'shelf' ? SHELF_WIDTH : COIN_CHANGER_WIDTH;
}

/** 기계 크기가 달라도 사이가 같게 한 줄로 놓는다. 출입문 앞이 0이다. */
function placeStops(doorStop: ShopStop): readonly StopPlace[] {
  let edge = 0;
  const places = SHOP_STOPS.map(stop => {
    const width = widthOf(stop);
    const place = { stop, x: edge + width / 2, width };
    edge += width + GAP;
    return place;
  });
  const door = places.find(({ stop }) => stop === doorStop)?.x ?? 0;
  return places.map(place => ({ ...place, x: place.x - door }));
}

export const STOP_PLACES = placeStops(FIRST_STOP);

export function placeOf(stop: ShopStop): StopPlace {
  return STOP_PLACES[SHOP_STOPS.indexOf(stop)];
}

export function nearestStop(x: number): ShopStop {
  return STOP_PLACES.reduce((best, place) =>
    Math.abs(place.x - x) < Math.abs(best.x - x) ? place : best
  ).stop;
}
