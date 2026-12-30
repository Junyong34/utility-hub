import { CanvasTexture, SRGBColorSpace } from 'three';

import type { MachineId } from '../../domain/machines.ts';

type Art =
  | 'dots'
  | 'hills'
  | 'letters'
  | 'syllables'
  | 'bubbles'
  | 'houses'
  | 'icing'
  | 'clouds'
  | 'trees'
  | 'stars'
  | 'night';

export interface MachineTheme {
  /** 몸통 색과 버튼에 쓰는 조금 진한 색 */
  body: string;
  deep: string;
  /** 간판 글자색 */
  sign: string;
  /** 테두리를 따라 켜지는 불빛 */
  light: string;
  /** 안쪽 벽의 위아래 색, 그 위 그림의 색과 종류 */
  wall: readonly [string, string];
  accent: string;
  art: Art;
  floor: string;
}

const WHITE = '#ffffff';

/** 기계마다 다른 색과 안쪽 벽 그림 */
export const THEMES: Readonly<Record<MachineId, MachineTheme>> = {
  'small-dino': {
    body: '#7dbb35',
    deep: '#5c9420',
    sign: WHITE,
    light: '#f2ffd0',
    wall: ['#e6f7d2', '#fdf6d8'],
    accent: '#b9dd8c',
    art: 'hills',
    floor: '#e9dcae',
  },
  small: {
    body: '#22aace',
    deep: '#15839f',
    sign: WHITE,
    light: '#dcfaff',
    wall: ['#d3f3fa', '#f0fbfd'],
    accent: '#a5e2ef',
    art: 'dots',
    floor: '#c9ecf3',
  },
  'small-alphabet': {
    body: '#6370ea',
    deep: '#4550c4',
    sign: WHITE,
    light: '#e6e8ff',
    wall: ['#e2e5ff', '#f6f3ff'],
    accent: '#c5cbfb',
    art: 'letters',
    floor: '#dcdff8',
  },
  'medium-hangul': {
    body: '#fbbd22',
    deep: '#e79c00',
    sign: '#4a2f00',
    light: '#fff6cf',
    wall: ['#fff3c4', '#fffbea'],
    accent: '#fbdf87',
    art: 'syllables',
    floor: '#ffe9a9',
  },
  'medium-beans': {
    body: '#f4749c',
    deep: '#d64a78',
    sign: WHITE,
    light: '#ffe8ef',
    wall: ['#ffdfe8', '#fff3f4'],
    accent: '#ffc9d7',
    art: 'bubbles',
    floor: '#ffe6ea',
  },
  medium: {
    body: '#fb6a26',
    deep: '#d94c0c',
    sign: WHITE,
    light: '#ffeed8',
    wall: ['#ffe6c9', '#fff6e8'],
    accent: '#ffcf9e',
    art: 'houses',
    floor: '#ffdcb0',
  },
  'medium-snack': {
    body: '#3fbfa5',
    deep: '#279680',
    sign: WHITE,
    light: '#dcfff6',
    wall: ['#ffe9ee', '#fff8ee'],
    accent: '#ffabc3',
    art: 'icing',
    floor: '#fbe3cf',
  },
  'medium-vehicle': {
    body: '#2c6fe4',
    deep: '#1b51b4',
    sign: WHITE,
    light: '#dfeeff',
    wall: ['#bfe3ff', '#eaf7ff'],
    accent: '#ffffff',
    art: 'clouds',
    floor: '#cfd8e2',
  },
  'medium-forest': {
    body: '#33935a',
    deep: '#217043',
    sign: WHITE,
    light: '#e3ffe6',
    wall: ['#d9f1dc', '#f3f9e6'],
    accent: '#a5d6ad',
    art: 'trees',
    floor: '#dfe6bd',
  },
  large: {
    body: '#e6407d',
    deep: '#bb2660',
    sign: WHITE,
    light: '#ffe0ec',
    wall: ['#ffd9e6', '#fff1e9'],
    accent: '#ffb3cb',
    art: 'stars',
    floor: '#ffdfe2',
  },
  'large-dino': {
    body: '#5a45ad',
    deep: '#402f86',
    sign: WHITE,
    light: '#e8e0ff',
    wall: ['#a99ae6', '#f3c9d8'],
    accent: '#7f6cca',
    art: 'night',
    floor: '#d9cdf0',
  },
};

export function paint(
  width: number,
  height: number,
  draw: (context: CanvasRenderingContext2D) => void
): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (context) draw(context);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

const SIZE = 768;

function circle(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number
) {
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
}

function star(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number
) {
  context.beginPath();
  for (let index = 0; index < 10; index += 1) {
    const reach = index % 2 ? radius * 0.48 : radius;
    const angle = (index * Math.PI) / 5 - Math.PI / 2;
    context.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
  }
  context.fill();
}

function hill(
  context: CanvasRenderingContext2D,
  x: number,
  top: number,
  half: number
) {
  context.beginPath();
  context.ellipse(x, SIZE, half, SIZE - top, 0, Math.PI, 0);
  context.fill();
}

function cloud(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number
) {
  for (const [dx, dy, radius] of [
    [-0.9, 0.1, 0.5],
    [-0.25, -0.25, 0.7],
    [0.5, -0.05, 0.6],
    [1.1, 0.2, 0.4],
  ])
    circle(context, x + dx * size, y + dy * size, radius * size);
  context.fillRect(x - 1.2 * size, y + 0.1 * size, 2.4 * size, 0.5 * size);
}

/** 왼쪽 위부터 어긋나게 놓은 자리 */
function scatter(columns: number, rows: number) {
  return Array.from({ length: columns * rows }, (_, index) => {
    const row = Math.floor(index / columns);
    const column = index % columns;
    return {
      index,
      x: ((column + (row % 2 ? 0.75 : 0.25)) / columns) * SIZE,
      y: ((row + 0.5) / rows) * SIZE,
    };
  });
}

function writeAll(
  context: CanvasRenderingContext2D,
  letters: string,
  family: string
) {
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = `800 118px ${family}`;
  for (const { index, x, y } of scatter(4, 5)) {
    context.save();
    context.translate(x, y);
    context.rotate(((index * 37) % 40) / 100 - 0.2);
    context.fillText(letters[(index * 3) % letters.length], 0, 0);
    context.restore();
  }
}

const DRAW: Readonly<
  Record<Art, (context: CanvasRenderingContext2D, family: string) => void>
> = {
  dots(context) {
    for (const { index, x, y } of scatter(6, 7))
      circle(context, x, y, index % 3 ? 14 : 26);
  },
  hills(context) {
    hill(context, 130, 470, 260);
    hill(context, 640, 410, 270);
    context.globalAlpha = 0.6;
    hill(context, 400, 330, 210);
  },
  letters: (context, family) =>
    writeAll(context, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', family),
  syllables: (context, family) =>
    writeAll(context, '가나다라마바사아자차카타파하', family),
  bubbles(context) {
    context.globalAlpha = 0.55;
    for (const [x, y, radius] of [
      [110, 170, 90],
      [330, 90, 44],
      [640, 150, 120],
      [470, 300, 56],
      [70, 420, 50],
      [700, 430, 60],
    ])
      circle(context, x, y, radius);
  },
  houses(context) {
    for (let index = 0; index < 6; index += 1) {
      const x = index * 134 - 10;
      const top = [430, 360, 410, 330, 400, 440][index];
      context.fillRect(x, top, 112, SIZE);
      context.beginPath();
      context.moveTo(x - 14, top + 2);
      context.lineTo(x + 56, top - 74);
      context.lineTo(x + 126, top + 2);
      context.fill();
    }
  },
  icing(context) {
    context.fillRect(0, 0, SIZE, 110);
    for (let index = 0; index < 8; index += 1) {
      const long = [120, 200, 150, 240, 130, 210, 160, 190][index];
      context.beginPath();
      context.roundRect(index * 96 + 4, 60, 88, long, 44);
      context.fill();
    }
  },
  clouds(context) {
    cloud(context, 170, 190, 78);
    cloud(context, 560, 120, 58);
    cloud(context, 610, 380, 84);
    cloud(context, 120, 470, 52);
  },
  trees(context) {
    for (const [x, top, half] of [
      [90, 300, 100],
      [260, 390, 80],
      [430, 250, 115],
      [600, 370, 88],
      [720, 290, 100],
    ])
      for (const part of [0, 1, 2]) {
        const y = top + part * 110;
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x + half * (0.6 + part * 0.25), y + 170);
        context.lineTo(x - half * (0.6 + part * 0.25), y + 170);
        context.fill();
      }
  },
  stars(context) {
    for (const { index, x, y } of scatter(5, 6))
      star(context, x, y, index % 3 ? 20 : 40);
  },
  night(context) {
    context.beginPath();
    context.moveTo(150, SIZE);
    context.lineTo(330, 330);
    context.lineTo(440, 330);
    context.lineTo(620, SIZE);
    context.fill();
    hill(context, 60, 560, 220);
    hill(context, 720, 530, 230);
    context.fillStyle = '#fff3cf';
    circle(context, 610, 150, 62);
    for (const { index, x, y } of scatter(6, 6))
      if (y < 330) star(context, x, y, 6 + (index % 3) * 4);
  },
};

/** 색이 부드럽게 바뀌는 벽에 테마 그림을 옅게 깔고, 가운데에 조명을 비춘다. */
export function createWallTexture({
  wall: [top, bottom],
  accent,
  art,
}: MachineTheme): CanvasTexture {
  return paint(SIZE, SIZE, context => {
    const base = context.createLinearGradient(0, 0, 0, SIZE);
    base.addColorStop(0, top);
    base.addColorStop(1, bottom);
    context.fillStyle = base;
    context.fillRect(0, 0, SIZE, SIZE);
    context.save();
    context.fillStyle = accent;
    DRAW[art](context, getComputedStyle(document.body).fontFamily);
    context.restore();
    const spot = context.createRadialGradient(
      SIZE / 2,
      SIZE * 0.36,
      0,
      SIZE / 2,
      SIZE * 0.36,
      SIZE * 0.55
    );
    spot.addColorStop(0, 'rgba(255,255,255,0.55)');
    spot.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = spot;
    context.fillRect(0, 0, SIZE, SIZE);
  });
}

/** 뒤에서 빛이 새어 나오는 글자. 글자 바깥은 투명하다. */
export function createSignTexture(
  text: string,
  color = WHITE,
  glow = 'rgba(255,255,255,0.75)'
): CanvasTexture {
  const texture = paint(1024, 192, context => {
    context.font = `800 132px ${getComputedStyle(document.body).fontFamily}`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = color;
    if (color === WHITE) {
      context.shadowColor = glow;
      context.shadowBlur = 26;
    }
    context.fillText(text, 512, 102);
    context.shadowBlur = 0;
    context.fillText(text, 512, 102);
  });
  texture.anisotropy = 4;
  return texture;
}
