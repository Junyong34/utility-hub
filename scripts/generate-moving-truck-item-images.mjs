/**
 * 이삿짐 품목 카드와 박스 색상 이미지를 트럭 장면과 같은 도형으로 렌더링한다.
 *
 * node --experimental-strip-types scripts/generate-moving-truck-item-images.mjs [--out=<폴더>] [품목 ID...]
 * node --experimental-strip-types scripts/generate-moving-truck-item-images.mjs --boxes [--out=<폴더>]
 * node --experimental-strip-types scripts/generate-moving-truck-item-images.mjs --variants [--out=<폴더>] [품목 ID...]
 * 품목 ID를 적지 않으면 전체를 만든다. --boxes는 박스 모양과 색상 조합을,
 * --variants는 품목의 예시 규격마다 한 장씩 만든다.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';

import { BOX_COLORS } from '../modules/tools/moving-truck-calculator/client/scene/box-colors.ts';
import { buildFloorModel } from '../modules/tools/moving-truck-calculator/client/scene/scene-model.ts';
import {
  BOX_PRESETS,
  ITEMS,
} from '../modules/tools/moving-truck-calculator/domain/items.ts';

const THREE_DIR = path.join(process.cwd(), 'node_modules', 'three');
const DEFAULT_OUT = 'public/images/moving-truck/items';
const DEFAULT_BOX_OUT = 'public/images/moving-truck/boxes';
const DEFAULT_VARIANT_OUT = 'public/images/moving-truck/variants';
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
};

const RENDER = {
  width: 320,
  height: 240,
  /** 크게 그린 뒤 줄여 가장자리를 매끄럽게 한다. */
  scale: 4,
  margin: 0.04,
  yawDegrees: 30,
  pitchDegrees: 25,
  quality: 0.85,
  color: '#c99b62',
  toneLightness: { main: 0, light: 0.14, dark: -0.2 },
  inset: 0.006,
  cornerRadius: 0.025,
};

/** 짙은 색에서도 모서리가 검게 뭉치지 않게 명암 차이를 줄인다. */
const BOX_TONE_LIGHTNESS = { main: 0, light: 0.07, dark: -0.06 };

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
  return placed[0].parts.map(({ box, tone }) => ({ ...box, tone }));
}

function toItemJob(item) {
  const [widthMm, depthMm, heightMm] = IMAGE_SIZES[item.id] ?? [];
  const variant = widthMm ? null : item.variants[0];
  const size = widthMm ? { widthMm, depthMm, heightMm } : variant?.size;
  if (!size) throw new Error(`이미지 기준 크기가 없습니다: ${item.id}`);
  return {
    name: item.id,
    color: RENDER.color,
    toneLightness: RENDER.toneLightness,
    parts: buildParts(item.id, item.id, variant?.id, item.name, size),
  };
}

function toVariantJobs(item) {
  return item.variants.map(({ id, size }) => ({
    name: id,
    color: RENDER.color,
    toneLightness: RENDER.toneLightness,
    parts: buildParts(id, item.id, id, item.name, size),
  }));
}

function toBoxJobs() {
  return Object.entries(BOX_COLORS).flatMap(([shape, colors]) => {
    const preset = BOX_PRESETS.find(
      ({ id }) => id === BOX_IMAGE_PRESETS[shape]
    );
    const parts = buildParts(shape, null, preset.id, preset.label, preset.size);
    return colors.map(({ id, hex }) => ({
      name: `${shape}-${id}`,
      color: hex,
      toneLightness: BOX_TONE_LIGHTNESS,
      parts,
    }));
  });
}

/** 브라우저 안에서 실행한다. 부품을 그려 WebP data URL로 돌려준다. */
async function renderInBrowser({ parts, options }) {
  const THREE = await import('three');
  const { RoundedBoxGeometry } =
    await import('three/addons/geometries/RoundedBoxGeometry.js');
  const { width, height, scale, inset, cornerRadius } = options;

  const scene = new THREE.Scene();
  scene.add(new THREE.AmbientLight('#fff', 1.7));
  // 앞, 위, 옆면의 밝기가 셋 다 다르게 보이도록 비춘다.
  const key = new THREE.DirectionalLight('#fff', 1.8);
  key.position.set(-1, 6, 4);
  scene.add(key);

  const corners = [];
  for (const { center, size, tone } of parts) {
    const inner = size.map(value => Math.max(value - inset, value * 0.8));
    const geometry =
      Math.min(...inner) > cornerRadius * 2.5
        ? new RoundedBoxGeometry(...inner, 3, cornerRadius)
        : new THREE.BoxGeometry(...inner);
    const color = new THREE.Color(options.color).offsetHSL(
      0,
      0,
      options.toneLightness[tone]
    );
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshLambertMaterial({ color })
    );
    mesh.position.set(...center);
    scene.add(mesh);
    for (const x of [-0.5, 0.5])
      for (const y of [-0.5, 0.5])
        for (const z of [-0.5, 0.5])
          corners.push(
            new THREE.Vector3(
              center[0] + x * size[0],
              center[1] + y * size[1],
              center[2] + z * size[2]
            )
          );
  }

  const yaw = THREE.MathUtils.degToRad(options.yawDegrees);
  const pitch = THREE.MathUtils.degToRad(options.pitchDegrees);
  const camera = new THREE.OrthographicCamera();
  const middle = new THREE.Box3()
    .setFromPoints(corners)
    .getCenter(new THREE.Vector3());
  camera.position
    .set(
      Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(yaw) * Math.cos(pitch)
    )
    .multiplyScalar(20)
    .add(middle);
  camera.lookAt(middle);
  camera.updateMatrixWorld();

  const view = new THREE.Box3().setFromPoints(
    corners.map(corner =>
      corner.clone().applyMatrix4(camera.matrixWorldInverse)
    )
  );
  const viewSize = view.getSize(new THREE.Vector3());
  const viewCenter = view.getCenter(new THREE.Vector3());
  const usable = 1 - options.margin * 2;
  const unitsPerPixel = Math.max(
    viewSize.x / (width * usable),
    viewSize.y / (height * usable)
  );
  camera.left = viewCenter.x - (width * unitsPerPixel) / 2;
  camera.right = viewCenter.x + (width * unitsPerPixel) / 2;
  camera.top = viewCenter.y + (height * unitsPerPixel) / 2;
  camera.bottom = viewCenter.y - (height * unitsPerPixel) / 2;
  camera.near = 0.1;
  camera.far = 60;
  camera.updateProjectionMatrix();

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  renderer.setClearAlpha(0);
  renderer.setSize(width * scale, height * scale, false);
  renderer.render(scene, camera);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  context.imageSmoothingQuality = 'high';
  context.drawImage(renderer.domElement, 0, 0, width, height);
  renderer.dispose();
  renderer.forceContextLoss();
  return canvas.toDataURL('image/webp', options.quality);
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

const args = process.argv.slice(2);
const mode = ['--boxes', '--variants'].find(flag => args.includes(flag));
const defaultOut =
  { '--boxes': DEFAULT_BOX_OUT, '--variants': DEFAULT_VARIANT_OUT }[mode] ??
  DEFAULT_OUT;
const outDir = path.resolve(
  args.find(arg => arg.startsWith('--out='))?.slice('--out='.length) ??
    defaultOut
);
const ids = args.filter(arg => !arg.startsWith('--'));
const unknown = ids.filter(id => !ITEMS.some(item => item.id === id));
if (unknown.length > 0)
  throw new Error(`없는 품목 ID입니다: ${unknown.join(', ')}`);
const targets = ids.length
  ? ITEMS.filter(item => ids.includes(item.id))
  : ITEMS;
const jobs =
  mode === '--boxes'
    ? toBoxJobs()
    : mode === '--variants'
      ? targets.flatMap(toVariantJobs)
      : targets.map(toItemJob);

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await openPage(browser);
  let total = 0;
  for (const { name, color, toneLightness, parts } of jobs) {
    const dataUrl = await page.evaluate(renderInBrowser, {
      parts,
      options: { ...RENDER, color, toneLightness },
    });
    const prefix = 'data:image/webp;base64,';
    if (!dataUrl.startsWith(prefix))
      throw new Error('브라우저가 WebP를 만들지 못했습니다.');
    const file = Buffer.from(dataUrl.slice(prefix.length), 'base64');
    await writeFile(path.join(outDir, `${name}.webp`), file);
    total += file.length;
    console.log(`${name}.webp ${(file.length / 1024).toFixed(1)}KB`);
  }
  console.log(`${jobs.length}장, 합계 ${(total / 1024).toFixed(1)}KB`);
} finally {
  await browser.close();
}
