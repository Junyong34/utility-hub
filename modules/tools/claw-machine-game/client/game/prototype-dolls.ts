import type { DollPlacement } from '../simulation/claw-simulation.ts';

const facing = (angle: number) => ({
  x: 0,
  y: Math.sin(angle / 2),
  z: 0,
  w: Math.cos(angle / 2),
});

/** 시제품의 인형 세 개. 쌓인 배치는 3단계에서 만든다. */
export const PROTOTYPE_DOLLS: readonly DollPlacement[] = [
  {
    id: 'brachio',
    position: { x: -2.1, y: 0.05, z: -1.1 },
    rotation: facing(0.3),
  },
  {
    id: 'raccoon',
    position: { x: -1, y: 0.05, z: 1.1 },
    rotation: facing(-0.2),
  },
  {
    id: 'trex',
    position: { x: 0.3, y: 0.05, z: -1.2 },
    rotation: facing(0),
  },
];
