import type { TruckTone } from './truck-shape.ts';

/** 차체 색은 등급과 상관없이 같다. 등급은 모양과 띠 색으로 구분한다. */
export const TRUCK_COLORS: Record<
  'light' | 'dark',
  Record<Exclude<TruckTone, 'accent' | 'chassis'>, string>
> = {
  light: {
    body: '#e9e7e1',
    dark: '#34383b',
    glass: '#41535c',
    metal: '#b7bdc0',
    lamp: '#fffbe9',
    amber: '#e8902f',
    red: '#c23a2d',
    tire: '#2a2724',
  },
  dark: {
    body: '#cfcabf',
    dark: '#4b5053',
    glass: '#33434b',
    metal: '#8d9498',
    lamp: '#fff3c9',
    amber: '#d9822a',
    red: '#b93a2e',
    tire: '#51463c',
  },
};
