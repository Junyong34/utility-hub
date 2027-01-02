// 다음 기계 안내와 가게 앞에 쓸 그림을 실제 게임 화면에서 찍는다. 먼저 pnpm build와 pnpm start를 한다.
//   node --experimental-strip-types scripts/claw-machine/render-machine-pictures.mjs http://localhost:3000
// 뒤에 기계 id를 적으면 그 기계만 찍는다.
//   node --experimental-strip-types scripts/claw-machine/render-machine-pictures.mjs http://localhost:3000 small
// shop-inside를 적으면 검색 결과와 공유 카드에 쓰는 가게 안 그림만 찍는다.
import { mkdirSync, writeFileSync } from 'node:fs';

import { chromium } from '@playwright/test';

import {
  MACHINES,
  MACHINE_IDS,
} from '../../modules/tools/claw-machine-game/public.ts';

const IMAGES = 'public/images/claw-machine-game';
const OUTPUT = `${IMAGES}/machines`;
const HEIGHT = 400;
const [origin = 'http://localhost:3000', only] = process.argv.slice(2);
if (only && only !== 'shop-inside' && !MACHINES[only])
  throw new Error(`${only}: machines.ts에 없는 기계`);

/** 투명한 가장자리를 잘라 내고 높이를 맞춘다. 브라우저 안에서 돈다. */
async function trimPicture({ source, height }) {
  const bytes = Uint8Array.from(atob(source), letter => letter.charCodeAt(0));
  const image = await createImageBitmap(new Blob([bytes]));
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext('2d');
  context.drawImage(image, 0, 0);
  const { data } = context.getImageData(0, 0, image.width, image.height);
  let [left, top, right, bottom] = [image.width, image.height, 0, 0];
  for (let y = 0; y < image.height; y += 1)
    for (let x = 0; x < image.width; x += 1) {
      if (data[(y * image.width + x) * 4 + 3] < 16) continue;
      left = Math.min(left, x);
      right = Math.max(right, x + 1);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y + 1);
    }
  const scale = height / (bottom - top);
  const size = [right - left, bottom - top];
  canvas.width = Math.round(size[0] * scale);
  canvas.height = height;
  context.drawImage(image, left, top, ...size, 0, 0, canvas.width, height);
  return canvas.toDataURL('image/webp', 0.85);
}

async function toWebp(source) {
  const bytes = Uint8Array.from(atob(source), letter => letter.charCodeAt(0));
  const image = await createImageBitmap(new Blob([bytes]));
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  canvas.getContext('2d').drawImage(image, 0, 0);
  return canvas.toDataURL('image/webp', 0.82);
}

const browser = await chromium.launch({ channel: 'chromium' });

async function shootShopFront() {
  // 가게 앞 그림은 문을 열고 들어가는 장면의 첫 화면이다. 화면 시계를 멈춰 두고 찍는다.
  const street = await browser.newPage({
    viewport: { width: 700, height: 1100 },
    deviceScaleFactor: 1.2,
  });
  await street.goto(`${origin}/tools/claw-machine-game`);
  await street.addStyleTag({
    content: `[data-testid=claw-shop-scene] {
      position: fixed !important; inset: 0 !important;
      width: 700px; height: 700px; z-index: 99 }`,
  });
  await street.evaluate(() => {
    const now = performance.now();
    performance.now = () => now;
  });
  await street.getByRole('button', { name: '문 열고 들어가기' }).click();
  await street.getByTestId('claw-shop-scene').locator('canvas').waitFor();
  await street.waitForTimeout(3000);
  const front = await street.getByTestId('claw-shop-scene').screenshot();
  writeFileSync(
    `${IMAGES}/shop-front.webp`,
    Buffer.from(
      (await street.evaluate(toWebp, front.toString('base64'))).split(',')[1],
      'base64'
    )
  );
  await street.close();
}

/** 공유 카드 비율(1200×630)로 찍는다. 작은 정사각형으로 잘려도 기계 한 대가 가운데 남는다. */
async function shootShopInside() {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 900 },
  });
  await page.goto(`${origin}/tools/claw-machine-game`);
  await page.getByRole('button', { name: '문 열고 들어가기' }).click();
  await page.getByRole('button', { name: '바로 들어가기' }).click();
  await page.getByRole('button', { name: '인형뽑기', exact: true }).click();
  await page.addStyleTag({
    content: `[data-testid=claw-shop-scene] {
      position: fixed !important; inset: 0 !important;
      width: 1200px !important; height: 630px !important; z-index: 99 }`,
  });
  // 옆 기계에서 걸어와 멈출 때까지 기다린다.
  await page.waitForTimeout(3500);
  const inside = await page.getByTestId('claw-shop-scene').screenshot();
  const url = await page.evaluate(toWebp, inside.toString('base64'));
  writeFileSync(
    `${IMAGES}/shop-inside.webp`,
    Buffer.from(url.split(',')[1], 'base64')
  );
  await page.close();
}

try {
  mkdirSync(OUTPUT, { recursive: true });
  if (!only) await shootShopFront();
  if (!only || only === 'shop-inside') await shootShopInside();
  const machineIds = only ? [only].filter(id => MACHINES[id]) : MACHINE_IDS;
  for (const id of machineIds) {
    const { name } = MACHINES[id];
    const page = await browser.newPage({
      viewport: { width: 700, height: 1100 },
    });
    await page.goto(`${origin}/tools/claw-machine-game`);
    await page.getByRole('button', { name: '문 열고 들어가기' }).click();
    await page.getByRole('button', { name: '바로 들어가기' }).click();
    await page.getByRole('button', { name, exact: true }).click();
    await page.getByRole('button', { name: '이 기계로 하기' }).click();
    await page.getByRole('button', { name: '설정' }).click();
    await page.getByText('집게 위치 가이드').click();
    await page.getByRole('button', { name: '확인' }).click();
    await page.getByRole('button', { name: /동전 .*넣기/ }).click();
    await page.locator('[data-phase=AIMING]').waitFor();
    await page.addStyleTag({
      content: `* { background: transparent !important }
        [data-testid=claw-scene] ~ *, [role=timer] { visibility: hidden }`,
    });
    await page.waitForTimeout(1000);
    const picture = await page
      .getByTestId('claw-scene')
      .screenshot({ omitBackground: true });
    const url = await page.evaluate(trimPicture, {
      source: picture.toString('base64'),
      height: HEIGHT,
    });
    writeFileSync(
      `${OUTPUT}/${id}.webp`,
      Buffer.from(url.split(',')[1], 'base64')
    );
    await page.close();
  }
} finally {
  await browser.close();
}
