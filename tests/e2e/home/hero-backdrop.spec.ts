import { expect, test } from '@playwright/test';

// GPU가 없는 환경에서도 WebGPU 화면을 그리도록 소프트웨어 어댑터를 쓴다.
test.use({
  launchOptions: {
    args: [
      '--enable-unsafe-webgpu',
      '--enable-features=Vulkan',
      '--use-vulkan=swiftshader',
      '--use-webgpu-adapter=swiftshader',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
    ],
  },
});

test('데스크톱에서는 히어로 배경이 움직이고 버튼으로 멈추고 다시 켠다', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const canvas = page.getByTestId('home-hero-backdrop').locator('canvas');

  await page.getByRole('button', { name: '배경 움직임 멈추기' }).click();
  await expect(canvas).toHaveCount(0);

  await page.getByRole('button', { name: '배경 움직임 재생' }).click();
  await expect(canvas).toHaveCount(1);
  await expect(
    page.getByRole('button', { name: '배경 움직임 멈추기' })
  ).toBeVisible();
});

test('움직임 줄이기를 켠 기기와 휴대전화 폭에서는 정지 배경만 보여 준다', async ({
  page,
}) => {
  const requestedUrls: string[] = [];
  page.on('request', request => requestedUrls.push(request.url()));
  const backdrop = page.getByTestId('home-hero-backdrop');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(backdrop.locator('canvas')).toHaveCount(0);

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(backdrop.locator('canvas')).toHaveCount(0);

  expect(requestedUrls.some(url => url.includes('hero-sunset.webp'))).toBe(
    true
  );
});
