// 기계 고르기에 쓸 그림을 실제 게임 화면에서 찍는다. 먼저 pnpm build와 pnpm start를 한다.
//   node scripts/claw-machine/render-machine-pictures.mjs http://localhost:3000
import { mkdirSync, writeFileSync } from 'node:fs';

import { chromium } from '@playwright/test';

const OUTPUT = 'public/images/claw-machine-game/machines';
const HEIGHT = 400;
const IDS = ['small', 'medium', 'large'];
const NAMES = ['꼬마뽑기', '인형뽑기', '대왕뽑기'];
const [origin = 'http://localhost:3000'] = process.argv.slice(2);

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

const browser = await chromium.launch({ channel: 'chromium' });
try {
  mkdirSync(OUTPUT, { recursive: true });
  for (const [index, id] of IDS.entries()) {
    const page = await browser.newPage({
      viewport: { width: 700, height: 1100 },
    });
    await page.goto(`${origin}/tools/claw-machine-game`);
    await page.getByText(NAMES[index], { exact: true }).click();
    await page.getByRole('button', { name: '시작' }).click();
    await page.getByRole('button', { name: '설정' }).click();
    await page.getByText('집게 위치 가이드').click();
    await page.getByRole('button', { name: '확인' }).click();
    await page.getByRole('button', { name: /동전 .*넣기/ }).click();
    await page.locator('[data-phase=AIMING]').waitFor();
    await page.addStyleTag({
      content: `* { background: transparent !important }
        [data-testid=claw-scene] ~ * { visibility: hidden }`,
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
