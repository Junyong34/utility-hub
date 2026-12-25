/**
 * 이삿짐 품목 카드와 박스 색상 이미지를 트럭 장면과 같은 도형으로 렌더링한다.
 * 재질은 moving-truck-images/materials.mjs에서 고른다.
 *
 * node --experimental-strip-types scripts/generate-moving-truck-item-images.mjs [--out=<폴더>] [품목 ID...]
 * node --experimental-strip-types scripts/generate-moving-truck-item-images.mjs --boxes [--out=<폴더>]
 * node --experimental-strip-types scripts/generate-moving-truck-item-images.mjs --variants [--out=<폴더>] [품목 ID...]
 * node --experimental-strip-types scripts/generate-moving-truck-item-images.mjs --small
 * 품목 ID를 적지 않으면 전체를 만든다. --boxes는 박스 규격마다 한 장과 모양별 색상 조합을,
 * --variants는 품목의 예시 규격마다 한 장씩 만든다.
 * 그림마다 카드에 쓰는 작은 파일도 small 폴더에 만든다. --small은 이미 있는 그림의 작은 파일만 다시 만든다.
 * --samples=<짝수>를 줄이면 색을 고르는 동안 빨리 그려 볼 수 있다.
 */
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';

import { BOX_COLORS } from '../modules/tools/moving-truck-calculator/client/scene/box-colors.ts';
import { pickItemShape } from '../modules/tools/moving-truck-calculator/client/scene/item-shape.ts';
import { buildFloorModel } from '../modules/tools/moving-truck-calculator/client/scene/scene-model.ts';
import {
  BOX_PRESETS,
  ITEMS,
} from '../modules/tools/moving-truck-calculator/domain/items.ts';
import {
  getBoxMaterials,
  getItemMaterials,
} from './moving-truck-images/materials.mjs';
import { renderItemInBrowser } from './moving-truck-images/render-item.mjs';
import { smoothParts } from './moving-truck-images/smooth-parts.mjs';

const THREE_DIR = path.join(process.cwd(), 'node_modules', 'three');
const DEFAULT_OUT = 'public/images/moving-truck/items';
const DEFAULT_BOX_OUT = 'public/images/moving-truck/boxes';
const DEFAULT_VARIANT_OUT = 'public/images/moving-truck/variants';
const IMAGE_ROOT = 'public/images/moving-truck';
const ORIGIN = 'http://item-images.test';

/** 대표 그림을 특정 제품에 맞추지 않는 품목의 이미지 전용 크기 [가로, 깊이, 높이]mm. 계산에는 쓰지 않는다. */
const IMAGE_SIZES = {
  'coffee-table': [1000, 550, 420],
  'dressing-table': [1000, 450, 1400],
  nightstand: [450, 400, 550],
  'full-length-mirror': [550, 400, 1600],
  'office-chair': [650, 650, 1150],
  'desktop-computer': [220, 450, 450],
  monitor: [620, 220, 480],
  'clothes-rack': [1000, 450, 1600],
  closet: [800, 580, 1900],
  crib: [1200, 650, 900],
  'kids-desk': [800, 500, 550],
  'kids-chair': [340, 340, 580],
  'toy-organizer': [1050, 350, 900],
  'play-mat': [1800, 1200, 40],
  stroller: [900, 500, 1050],
  'kitchen-cabinet': [1200, 600, 850],
  'drying-rack': [1200, 550, 1000],
  shelf: [900, 400, 1500],
  bicycle: [1700, 600, 1000],
  'camping-box': [600, 400, 350],
  'flower-pot': [450, 450, 1000],
  piano: [1500, 600, 1200],
  treadmill: [800, 1700, 1350],
  'exercise-bike': [1000, 500, 1300],
  suitcase: [450, 300, 750],
  safe: [450, 450, 600],
  rug: [1720, 200, 200],
  'cat-tower': [840, 480, 1800],
  'bedding-bundle': [900, 600, 500],
  'water-purifier': [168, 400, 398],
  'gas-range': [596, 532, 250],
  crock: [400, 400, 500],
  'golf-bag': [350, 300, 1250],
  'console-table': [1200, 350, 800],
  'display-table': [1200, 600, 750],
  'slim-cabinet': [220, 450, 1000],
  'wall-shelf': [800, 220, 200],
  'shop-counter': [1200, 600, 1000],
  'display-rack': [900, 450, 1500],
  heater: [600, 250, 650],
  'projector-screen': [1700, 350, 1250],
  speaker: [220, 280, 380],
  printer: [430, 400, 300],
  'window-blind': [1500, 100, 100],
  partition: [1500, 120, 1700],
  'instrument-case': [420, 160, 1100],
  'pet-house': [600, 500, 550],
};

/** 카드는 320×240으로 보이지만 고해상도 화면에서도 결이 보이게 두 배로 그린다. */
const RENDER = {
  width: 640,
  height: 480,
  /** 바닥 그림자가 잘리지 않게 남기는 가장자리. */
  margin: 0.12,
  yawDegrees: 30,
  pitchDegrees: 25,
  inset: 0.006,
  supersample: 1.5,
  samples: 256,
  quality: 0.85,
};

/** 카드는 폭 170px 안쪽이라 큰 그림을 다 받지 않아도 된다. */
const SMALL = { width: 400, height: 300, quality: 0.85 };

/** 박스 모양마다 대표로 그릴 규격. */
const BOX_IMAGE_PRESETS = {
  carton: 'box-large',
  danplaBox: 'danpla-medium',
  plasticCrate: 'crate-large',
  livingBox: 'living-box-65',
};

function buildParts(id, itemId, variantId, label, packedSize) {
  const { placed } = buildFloorModel([
    { id, rowId: id, itemId, variantId, label, packedSize },
  ]);
  return smoothParts(
    placed[0].parts.map(({ box, tone }) => ({ ...box, tone }))
  );
}

function toMaterials(item, variantId) {
  return getItemMaterials(
    item.id,
    pickItemShape({ itemId: item.id, variantId, label: item.name })
  );
}

/** 화장대 거울은 서랍과 같은 밝은 부분이다. 서랍은 앞에, 거울은 뒤에 있어 앞뒤로 가려낸다. */
function markMirror(itemId, parts) {
  if (itemId !== 'dressing-table') return parts;
  const depths = parts.flatMap(({ center, size }) => [
    center[2] - size[2] / 2,
    center[2] + size[2] / 2,
  ]);
  const middle = (Math.min(...depths) + Math.max(...depths)) / 2;
  return parts.map(part =>
    part.tone === 'light' && part.center[2] < middle
      ? { ...part, tone: 'mirror' }
      : part
  );
}

function toItemJob(item) {
  const [widthMm, depthMm, heightMm] = IMAGE_SIZES[item.id] ?? [];
  const variant = widthMm ? null : item.variants[0];
  const size = widthMm ? { widthMm, depthMm, heightMm } : variant?.size;
  if (!size) throw new Error(`이미지 기준 크기가 없습니다: ${item.id}`);
  return {
    name: item.id,
    materials: toMaterials(item, variant?.id),
    parts: markMirror(
      item.id,
      buildParts(item.id, item.id, variant?.id, item.name, size)
    ),
  };
}

function toVariantJobs(item) {
  return item.variants.map(({ id, size }) => ({
    name: id,
    materials: toMaterials(item, id),
    parts: markMirror(item.id, buildParts(id, item.id, id, item.name, size)),
  }));
}

/** 종이 상자의 테이프를 앞면까지 접어 내려 붙인다. 트럭 장면에는 윗면만 있다. */
function wrapTape(parts) {
  const [body, tape] = parts;
  const thickness = 0.003;
  const tail = 0.07;
  const top = body.center[1] + (body.size[1] - RENDER.inset) / 2;
  const front = body.center[2] + (body.size[2] - RENDER.inset) / 2;
  const [x] = tape.center;
  // 테이프 폭은 상자 크기와 상관없이 같아 상자의 크기를 짐작하게 한다.
  const width = 0.05 + RENDER.inset;
  return [
    body,
    {
      tone: 'light',
      center: [x, top + thickness / 3, body.center[2]],
      size: [width, thickness, body.size[2] + thickness],
    },
    {
      tone: 'light',
      center: [x, top - tail / 2 + thickness, front + thickness / 3],
      size: [width, tail + RENDER.inset, thickness],
    },
  ];
}

/** 짐이 여백 안에 꽉 찰 때 한 픽셀이 나타내는 길이(m). */
function getUnitsPerPixel({ widthMm, depthMm, heightMm }) {
  const yaw = (RENDER.yawDegrees * Math.PI) / 180;
  const pitch = (RENDER.pitchDegrees * Math.PI) / 180;
  const across = widthMm * Math.cos(yaw) + depthMm * Math.sin(yaw);
  const up =
    heightMm * Math.cos(pitch) +
    (widthMm * Math.sin(yaw) + depthMm * Math.cos(yaw)) * Math.sin(pitch);
  const usable = 1 - RENDER.margin * 2;
  return Math.max(across / RENDER.width, up / RENDER.height) / usable / 1000;
}

function toBoxPaint(shape, color, preset) {
  const parts = buildParts(
    preset.id,
    null,
    preset.id,
    preset.label,
    preset.size
  );
  return {
    materials: getBoxMaterials(shape, color),
    parts: shape === 'carton' ? wrapTape(parts) : parts,
    // 바구니는 얇은 벽과 테두리 사이로 바닥이 비치지 않게 조금 겹친다.
    ...(shape === 'plasticCrate' ? { inset: -0.004 } : {}),
  };
}

/** 규격마다 기본 색으로 그린다. 모양이 같은 박스끼리는 축척이 같아 크기를 견줄 수 있다. */
function toBoxPresetJobs() {
  const boxes = BOX_PRESETS.map(preset => ({
    preset,
    shape: pickItemShape({
      itemId: null,
      variantId: preset.id,
      label: preset.label,
    }),
  }));
  return boxes.map(({ preset, shape }) => ({
    name: preset.id,
    ...toBoxPaint(shape, BOX_COLORS[shape][0], preset),
    minUnitsPerPixel: Math.max(
      ...boxes
        .filter(box => box.shape === shape)
        .map(box => getUnitsPerPixel(box.preset.size))
    ),
  }));
}

function toBoxColorJobs() {
  return Object.entries(BOX_COLORS).flatMap(([shape, colors]) => {
    const preset = BOX_PRESETS.find(
      ({ id }) => id === BOX_IMAGE_PRESETS[shape]
    );
    return colors.map(color => ({
      name: `${shape}-${color.id}`,
      ...toBoxPaint(shape, color, preset),
    }));
  });
}

async function openPage(browser) {
  const page = await browser.newPage();
  await page.route(`${ORIGIN}/**`, async route => {
    const { pathname } = new URL(route.request().url());
    if (pathname === '/')
      return route.fulfill({
        contentType: 'text/html',
        body: `<script type="importmap">${JSON.stringify({
          imports: {
            three: '/build/three.module.js',
            'three/addons/': '/examples/jsm/',
          },
        })}</script>`,
      });
    return route.fulfill({
      contentType: 'text/javascript',
      body: await readFile(path.join(THREE_DIR, pathname)),
    });
  });
  await page.goto(ORIGIN);
  return page;
}

const WEBP_PREFIX = 'data:image/webp;base64,';

function toWebpFile(dataUrl) {
  if (!dataUrl.startsWith(WEBP_PREFIX))
    throw new Error('브라우저가 WebP를 만들지 못했습니다.');
  return Buffer.from(dataUrl.slice(WEBP_PREFIX.length), 'base64');
}

/** 완성한 그림을 카드 크기로 줄여 같은 폴더 이름의 small 아래에 둔다. */
async function writeSmall(page, file, dir, name) {
  const dataUrl = await page.evaluate(
    async ({ source, width, height, quality }) => {
      const image = new Image();
      image.src = source;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      context.imageSmoothingQuality = 'high';
      context.drawImage(image, 0, 0, width, height);
      return canvas.toDataURL('image/webp', quality);
    },
    { source: WEBP_PREFIX + file.toString('base64'), ...SMALL }
  );
  const small = toWebpFile(dataUrl);
  const smallDir = path.join(path.dirname(dir), 'small', path.basename(dir));
  await mkdir(smallDir, { recursive: true });
  await writeFile(path.join(smallDir, `${name}.webp`), small);
  return small.length;
}

async function shrinkExisting(page) {
  let count = 0;
  let total = 0;
  for (const folder of ['items', 'variants', 'boxes']) {
    const dir = path.resolve(IMAGE_ROOT, folder);
    for (const fileName of await readdir(dir)) {
      if (!fileName.endsWith('.webp')) continue;
      const file = await readFile(path.join(dir, fileName));
      total += await writeSmall(page, file, dir, path.parse(fileName).name);
      count += 1;
    }
  }
  console.log(`작은 그림 ${count}장, 합계 ${(total / 1024).toFixed(1)}KB`);
}

const args = process.argv.slice(2);
const mode = ['--boxes', '--variants'].find(flag => args.includes(flag));
const defaultOut =
  { '--boxes': DEFAULT_BOX_OUT, '--variants': DEFAULT_VARIANT_OUT }[mode] ??
  DEFAULT_OUT;
const outDir = path.resolve(
  args.find(arg => arg.startsWith('--out='))?.slice('--out='.length) ??
    defaultOut
);
const samples = Number(
  args.find(arg => arg.startsWith('--samples='))?.slice('--samples='.length) ??
    RENDER.samples
);
if (!Number.isInteger(samples) || samples < 2 || samples % 2 !== 0)
  throw new Error('--samples에는 2 이상의 짝수를 적습니다.');
const ids = args.filter(arg => !arg.startsWith('--'));
const unknown = ids.filter(id => !ITEMS.some(item => item.id === id));
if (unknown.length > 0)
  throw new Error(`없는 품목 ID입니다: ${unknown.join(', ')}`);
const targets = ids.length
  ? ITEMS.filter(item => ids.includes(item.id))
  : ITEMS;
const jobs =
  mode === '--boxes'
    ? [...toBoxPresetJobs(), ...toBoxColorJobs()]
    : mode === '--variants'
      ? targets.flatMap(toVariantJobs)
      : targets.map(toItemJob);

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await openPage(browser);
  if (args.includes('--small')) await shrinkExisting(page);
  else await renderJobs(page);
} finally {
  await browser.close();
}

async function renderJobs(page) {
  await mkdir(outDir, { recursive: true });
  let total = 0;
  for (const { name, parts, ...paint } of jobs) {
    const dataUrl = await page.evaluate(renderItemInBrowser, {
      parts,
      options: { ...RENDER, samples, ...paint },
    });
    const file = toWebpFile(dataUrl);
    await writeFile(path.join(outDir, `${name}.webp`), file);
    await writeSmall(page, file, outDir, name);
    total += file.length;
    console.log(`${name}.webp ${(file.length / 1024).toFixed(1)}KB`);
  }
  console.log(`${jobs.length}장, 합계 ${(total / 1024).toFixed(1)}KB`);
}
