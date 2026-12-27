import { expect, test, type Page } from '@playwright/test';

/** 외부 스크립트 대신 분석 도구로 보낸 계산 완료 기록을 모은다. */
async function collectCompletions(page: Page) {
  await page.addInitScript(() => {
    const calls: unknown[][] = [];
    Object.assign(window, {
      sentEvents: calls,
      gtag: (...args: unknown[]) => calls.push(args),
    });
  });
  return () =>
    page.evaluate(() =>
      (window as unknown as { sentEvents: unknown[][] }).sentEvents
        .filter(([, name]) => name === 'tool_calculation_complete')
        .map(([, , params]) => params)
    );
}

const salePrice = (page: Page) => page.getByLabel('매매가', { exact: true });
const mortgageIncome = (page: Page) =>
  page.getByLabel('연소득 (세전 · 부부 합산 시 합산액)', { exact: true });
const dsrIncome = (page: Page) => page.getByPlaceholder('연소득을 입력하세요');

const CALCULATORS = [
  {
    toolId: 'home-buying-funds-calculator',
    calculate: (page: Page) => salePrice(page).fill('600000000'),
    expectResult: (page: Page) =>
      expect(salePrice(page)).toHaveValue('600,000,000'),
    editAgain: (page: Page) => salePrice(page).fill('700000000'),
  },
  {
    toolId: 'mortgage-limit-calculator',
    calculate: async (page: Page) => {
      await salePrice(page).fill('1000000000');
      await mortgageIncome(page).fill('200000000');
    },
    expectResult: (page: Page) =>
      expect(page.getByTestId('commitment-amount')).toBeVisible(),
    // 세션에 저장하지 않는 선택 항목도 직접 고친 것으로 센다.
    editAgain: (page: Page) =>
      page.getByLabel('생애최초 주택 구입', { exact: true }).click(),
  },
  {
    toolId: 'dsr-calculator',
    calculate: async (page: Page) => {
      await dsrIncome(page).fill('60000000');
      await page.getByRole('button', { name: 'DSR 계산하기' }).click();
    },
    expectResult: (page: Page) =>
      expect(page.getByText('DSR 계산 결과', { exact: true })).toBeVisible(),
    editAgain: async (page: Page) => {
      await dsrIncome(page).fill('70000000');
      await page.getByRole('button', { name: 'DSR 계산하기' }).click();
    },
  },
  {
    toolId: 'loan-calculator',
    calculate: async (page: Page) => {
      await page.getByPlaceholder('대출 원금을 입력하세요').fill('400000000');
      await page.getByPlaceholder('이자율을 입력하세요').fill('4.5');
      await page.getByLabel('년', { exact: true }).click();
      await page.getByPlaceholder('상환 기간을 입력하세요').fill('30');
      await page.getByRole('button', { name: '계산하기' }).click();
    },
    expectResult: (page: Page) =>
      expect(page.getByTestId('loan-scenario-result')).toBeVisible(),
    editAgain: async (page: Page) => {
      // 조건을 바꿔 보는 것은 세지 않고, 입력으로 적용하면 직접 고친 것으로 센다.
      await page.getByRole('button', { name: '금리 높이기' }).click();
      await page.getByRole('button', { name: '금리 높이기' }).click();
      await page.getByRole('button', { name: '이 조건으로 바꾸기' }).click();
    },
  },
];

for (const { toolId, calculate, expectResult, editAgain } of CALCULATORS) {
  const completion = { tool_id: toolId, entry_source: 'direct' };

  test(`${toolId}: 직접 입력해 결과가 나오면 다시 고쳐도 한 번만 기록한다`, async ({
    page,
  }) => {
    const completions = await collectCompletions(page);
    await page.goto(`/tools/${toolId}`);
    await calculate(page);
    await expectResult(page);
    await expect.poll(completions).toEqual([completion]);

    await editAgain(page);
    await waitForEffects(page);
    expect(await completions()).toEqual([completion]);
  });

  test(`${toolId}: 저장된 값이 복원되면 직접 고칠 때까지 기록하지 않는다`, async ({
    page,
  }) => {
    const completions = await collectCompletions(page);
    await page.goto(`/tools/${toolId}`);
    await calculate(page);
    await expectResult(page);

    await page.reload();
    await expectResult(page);
    await waitForEffects(page);
    expect(await completions()).toEqual([]);

    await editAgain(page);
    await expect.poll(completions).toEqual([completion]);
  });
}

test('홈에서 넘어온 매매가만으로는 기록하지 않고, 고치면 홈 진입으로 기록한다', async ({
  page,
}) => {
  const completions = await collectCompletions(page);
  await page.goto('/');
  await page.locator('#home-hero-sale-price').fill('600000000');
  await page.getByRole('link', { name: '필요한 현금 전체 보기' }).click();
  await page.waitForURL(/\/tools\/home-buying-funds-calculator/);
  await expect(salePrice(page)).toHaveValue('600,000,000');
  await waitForEffects(page);
  expect(await completions()).toEqual([]);

  await salePrice(page).fill('700000000');
  await expect
    .poll(completions)
    .toEqual([
      { tool_id: 'home-buying-funds-calculator', entry_source: 'home-hero' },
    ]);
});

test('주담대 한도에서 DSR 상세로 넘어가 계산하면 다른 계산기에서 온 것으로 기록한다', async ({
  page,
}) => {
  const completions = await collectCompletions(page);
  await page.goto('/tools/mortgage-limit-calculator');
  await salePrice(page).fill('1000000000');
  await mortgageIncome(page).fill('200000000');
  await page.getByRole('link', { name: 'DSR 상세 보기' }).click();
  await page.waitForURL(/\/tools\/dsr-calculator/);

  await dsrIncome(page).fill('200000000');
  await page.getByRole('button', { name: 'DSR 계산하기' }).click();
  await expect
    .poll(async () => (await completions()).at(-1))
    .toEqual({ tool_id: 'dsr-calculator', entry_source: 'handoff' });
});

test('DSR에서 주담대 한도로 넘긴 값은 DSR에 다시 들어와도 다른 계산기에서 온 것으로 보지 않는다', async ({
  page,
}) => {
  const completions = await collectCompletions(page);
  await page.goto('/tools/dsr-calculator');
  await dsrIncome(page).fill('60000000');
  await page.getByRole('button', { name: 'DSR 계산하기' }).click();
  await page
    .getByRole('link', { name: /주담대 한도/ })
    .first()
    .click();
  await page.waitForURL(/\/tools\/mortgage-limit-calculator/);

  await page.goto('/tools/dsr-calculator');
  await dsrIncome(page).fill('70000000');
  await page.getByRole('button', { name: 'DSR 계산하기' }).click();
  await expect
    .poll(completions)
    .toEqual([{ tool_id: 'dsr-calculator', entry_source: 'direct' }]);
});

/**
 * 결과를 그린 뒤 예약된 effect까지 끝나도록 태스크를 두 번 넘긴다.
 * 화면 프레임은 PC가 바쁘면 오지 않을 수 있어 기다리지 않는다.
 */
async function waitForEffects(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>(resolve =>
        setTimeout(() => setTimeout(() => resolve(), 0), 0)
      )
  );
}
