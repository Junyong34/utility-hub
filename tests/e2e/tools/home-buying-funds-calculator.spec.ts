import { expect, test } from '@playwright/test';

test.describe('/tools/home-buying-funds-calculator', () => {
  test('기본 필요자금을 보여주고 매매가 변경을 URL에 남기지 않으며 공유 URL로 복원한다', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/tools/home-buying-funds-calculator', {
      waitUntil: 'domcontentloaded',
    });

    await expect(
      page.getByRole('heading', { name: '주택 구입 비용 계산기' })
    ).toBeVisible();

    const salePriceInput = page.getByLabel('매매가', { exact: true });
    const totalCost = page.getByText('총 비용', { exact: true }).locator('..');

    await expect(salePriceInput).toHaveValue('0');
    // 매매가가 없으면 이사비·예비비만으로 부족하다고 판정하지 않는다.
    await expect(page.getByTestId('home-buying-cash-result')).toContainText(
      '매매가를 입력해 주세요'
    );
    await expect(totalCost).toHaveCount(0);

    await salePriceInput.fill('500000000');

    await expect(salePriceInput).toHaveValue('500,000,000');
    // 5억, 무주택, 85㎡ 이하, 시가표준액 70%(3.5억) 자동 추정:
    // 계약금 5천만 + 계약서 인지세 15만 + 취득세 500만 + 지방교육세 50만
    // + 채권(14%) 127.4만 + 중개보수(VAT 포함) 220만 + 법무사 84만 + 이사 100만 + 예비비 54.82만 + 잔금 4.5억
    await expect(totalCost).toContainText('511,512,200원');

    await expect(
      page
        .getByRole('group', { name: '주택 구입 비용 입력' })
        .getByRole('link', { name: '증여세 계산하기' })
    ).toHaveAttribute('href', '/tools/gift-tax-calculator');

    const currentUrl = new URL(page.url());
    expect(currentUrl.searchParams.has('salePrice')).toBe(false);

    await page.getByRole('button', { name: '금액 포함 링크 복사' }).click();
    const sharedUrl = await page.evaluate(() => navigator.clipboard.readText());
    const parsedSharedUrl = new URL(sharedUrl);
    expect(parsedSharedUrl.searchParams.get('share')).toBe('1');
    expect(parsedSharedUrl.searchParams.get('salePrice')).toBe('500000000');
    expect(new URL(page.url()).searchParams.has('salePrice')).toBe(false);

    const restoredPage = await context.newPage();
    await restoredPage.goto(sharedUrl, { waitUntil: 'domcontentloaded' });

    await expect(
      restoredPage.getByTestId('share-preview-banner')
    ).toBeVisible();
    await expect(
      restoredPage.getByLabel('매매가', { exact: true })
    ).toHaveValue('500,000,000');
    await expect(
      restoredPage.getByText('총 비용', { exact: true }).locator('..')
    ).toContainText('511,512,200원');
    await expect(restoredPage).toHaveURL(
      url => !url.searchParams.has('salePrice')
    );

    await restoredPage.close();
  });

  test('모바일에서는 입력 위의 요약이 결과 카드와 같은 금액을 보여 주고 결과로 이동한다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/tools/home-buying-funds-calculator');
    const summary = page.getByTestId('home-buying-mobile-summary');
    const cashResult = page.getByTestId('home-buying-cash-result');
    await expect(summary).toHaveCount(0);

    await page.getByLabel('매매가', { exact: true }).fill('500000000');
    await expect(summary).toContainText('511,512,200원');
    await expect(cashResult).toContainText('511,512,200원');

    await summary.click();
    await expect(cashResult).toBeInViewport();
  });

  test('모바일에서 금액 버튼을 같은 자리에서 연달아 누르면 누른 만큼 더한다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/tools/home-buying-funds-calculator');
    const salePrice = page.getByLabel('매매가', { exact: true });
    await expect(salePrice).toBeEnabled();
    const addButton = page
      .getByRole('button', { name: '+1억', exact: true })
      .first();
    const { x, y, width, height } = (await addButton.boundingBox())!;

    for (const total of ['100,000,000', '200,000,000', '300,000,000']) {
      await page.mouse.click(x + width / 2, y + height / 2);
      await expect(salePrice).toHaveValue(total);
    }
  });

  test('링크 복사에 실패한 뒤 금액을 고치면 이전 금액이 담긴 주소를 지운다', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: () => Promise.reject(new Error('blocked')) },
      });
      document.execCommand = () => false;
    });
    await page.goto('/tools/home-buying-funds-calculator');
    const salePrice = page.getByLabel('매매가', { exact: true });
    const currentCash = page.getByLabel('보유 현금', { exact: true });
    const copyResult = page.getByRole('button', {
      name: '금액 포함 링크 복사',
    });
    const manualUrl = page.getByLabel('금액 포함 링크 주소');

    await salePrice.fill('500000000');
    await currentCash.fill('120000000');
    await copyResult.click();
    await expect(manualUrl).toHaveValue(/currentCash=120000000/);

    await currentCash.fill('');
    await expect(manualUrl).toHaveCount(0);

    await copyResult.click();
    await expect(manualUrl).toHaveValue(/salePrice=500000000/);
    await expect(manualUrl).not.toHaveValue(/currentCash/);
  });

  test('링크를 복사한 뒤 금액을 고치면 복사 완료 안내를 지운다', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/tools/home-buying-funds-calculator');
    const salePrice = page.getByLabel('매매가', { exact: true });
    const copied = page.getByText('입력한 금액이 담긴 링크를 복사했어요.');

    await salePrice.fill('500000000');
    await page.getByRole('button', { name: '금액 포함 링크 복사' }).click();
    await expect(copied).toBeVisible();

    await salePrice.fill('700000000');
    await expect(copied).toHaveCount(0);
  });

  test('계약금과 대출금의 합이 매매가를 넘으면 대출금 옆에서 알리고 잔금을 정확하다고 표시하지 않는다', async ({
    page,
  }) => {
    await page.goto('/tools/home-buying-funds-calculator');
    const loanInput = page.getByLabel('대출금', { exact: true });
    const balanceItem = page
      .getByRole('listitem')
      .filter({ has: page.getByText('잔금', { exact: true }) });

    await page.getByLabel('매매가', { exact: true }).fill('300000000');
    await loanInput.fill('290000000');
    await expect(loanInput).toHaveAccessibleDescription(
      /계약금과 대출금을 더하면 매매가보다 20,000,000원 많아요/
    );
    await expect(balanceItem).toContainText('확인 필요');
    await expect(balanceItem).not.toContainText('정확');

    await loanInput.fill('270000000');
    await expect(loanInput).toHaveAccessibleDescription('');
    await expect(balanceItem).toContainText('정확');
  });

  test('보유 현금을 입력한 뒤에만 부족 여부를 판정하고, 대출금이 매매가를 넘으면 위아래 합계를 맞춘 채 수정을 안내한다', async ({
    page,
  }) => {
    await page.goto('/tools/home-buying-funds-calculator', {
      waitUntil: 'domcontentloaded',
    });
    const cashResult = page.getByTestId('home-buying-cash-result');
    const loanInput = page.getByLabel('대출금', { exact: true });
    const cashInput = page.getByLabel('보유 현금', { exact: true });

    await page.getByLabel('매매가', { exact: true }).fill('300000000');
    await expect(cashResult).toContainText('보유 현금 입력 전');
    await expect(cashResult).not.toContainText('부족한 현금');

    await cashInput.fill('0');
    await expect(cashResult).toContainText('부족한 현금');

    await loanInput.fill('500000000');
    await expect(loanInput).toHaveAccessibleDescription(
      /매매가보다 200,000,000원 많아요/
    );
    await expect(cashResult).toContainText('판정 보류');
    await expect(cashResult).toContainText('7,544,460원');
    await expect(
      page.getByText('= 총 필요 현금', { exact: true }).locator('..')
    ).toContainText('7,544,460원');

    await loanInput.fill('200000000');
    await expect(cashResult).toContainText('부족한 현금');
  });

  test('분양 아파트 전환 시 주택가격·발코니 확장비·옵션비용 합계와 중개보수 0원을 반영하고 개인 금액은 URL에서 제외한다', async ({
    page,
  }) => {
    await page.goto('/tools/home-buying-funds-calculator', {
      waitUntil: 'domcontentloaded',
    });

    await expect(page.getByLabel('매매가', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: '분양 아파트' }).click();

    await page
      .getByLabel('주택가격 (분양가)', { exact: true })
      .fill('500000000');
    await page.getByLabel('발코니 확장비', { exact: true }).fill('15000000');
    await page.getByLabel('옵션비용', { exact: true }).fill('10000000');

    await expect(page).toHaveURL(
      url =>
        url.searchParams.get('purchaseType') === 'presale' &&
        !url.searchParams.has('salePrice') &&
        !url.searchParams.has('balconyExtensionFee') &&
        !url.searchParams.has('optionFee')
    );
    await expect(page.getByText('525,000,000원').first()).toBeVisible();
  });

  test('2단 소재지 선택, 채권 매입액·할인 손실 분리, 매매가 대비 %와 법무사 안내를 표시한다', async ({
    page,
  }) => {
    await page.goto('/tools/home-buying-funds-calculator', {
      waitUntil: 'domcontentloaded',
    });

    await expect(
      page.getByRole('combobox', { name: '시·도 선택' })
    ).toBeVisible();
    await page.getByRole('combobox', { name: '시·도 선택' }).click();
    await page.getByRole('option', { name: '인천광역시' }).click();
    await page.getByRole('combobox', { name: '시·군·구 선택' }).click();
    await page.getByRole('option', { name: '연수구' }).click();

    await expect(page).toHaveURL(
      url => url.searchParams.get('regionCode') === '28185'
    );
    await expect(
      page.getByText('방공제: 과밀억제권역 등 4,800만')
    ).toBeVisible();
    await expect(page.getByText('채권: 특별시·광역시')).toBeVisible();
    await expect(page.getByText('송도 등 인천경제자유구역')).toBeVisible();

    await page.getByLabel('매매가', { exact: true }).fill('500000000');
    await page.getByLabel('시가표준액 입력').fill('350000000');

    await expect(page.getByTestId('extra-costs-ratio')).toContainText(
      '매매가의 약'
    );
    await expect(
      page.getByText('1주택이면 대체로 2% 안팎, 다주택 중과면 크게 올라요.')
    ).toBeVisible();

    await expect(page.getByText('9,100,000원').first()).toBeVisible();
    const bondLossInput = page.getByLabel('국민주택채권 예상 할인 손실', {
      exact: true,
    });
    await expect(bondLossInput).toHaveValue('1,274,000');
    await bondLossInput.fill('1000000');
    await expect(bondLossInput).toHaveValue('1,000,000');

    await page.getByRole('button', { name: /실무 비용/ }).click();
    await expect(
      page.getByText(/견적은 보수와 세금·실비를 나눠 받아보세요/)
    ).toBeVisible();

    await expect(
      page.getByText(
        '5억 원 아파트를 사면 부대비용과 필요 현금은 대략 얼마인가요?'
      )
    ).toBeVisible();
  });

  test('내부 이동으로 한도 계산기 handoff 복원 시 방공제 0원 하한을 적용하고 한도 계산해 보기 링크를 노출한다', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.sessionStorage.setItem(
        'zento:loan-handoff:v1',
        JSON.stringify({
          version: 1,
          savedAt: Date.now(),
          value: {
            annualIncome: 60_000_000,
            existingLoans: [],
            loanCommitment: 30_000_000,
            defenseFund: 55_000_000,
          },
        })
      );
      window.sessionStorage.setItem(
        'zento:funds-handoff:v1',
        JSON.stringify({
          version: 1,
          savedAt: Date.now(),
          value: {
            salePrice: 100_000_000,
            loanCommitment: 30_000_000,
            defenseFund: 55_000_000,
            hasDefenseFund: true,
          },
        })
      );
    });

    await page.goto('/tools/home-buying-funds-calculator', {
      waitUntil: 'domcontentloaded',
    });

    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue(
      '100,000,000'
    );
    await expect(page.getByLabel('대출금', { exact: true })).toHaveValue(
      '30,000,000'
    );
    await expect(page.getByText('실제 대출 가능 금액: 0원')).toBeVisible();
    await expect(
      page.getByRole('link', { name: '한도 계산해 보기' })
    ).toHaveAttribute('href', '/tools/mortgage-limit-calculator');
  });

  test('독립 공유 링크를 열면 미리보기로 열리고 대기 중인 loan-handoff가 섞이지 않는다', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.sessionStorage.setItem(
        'zento:loan-handoff:v1',
        JSON.stringify({
          version: 1,
          savedAt: Date.now(),
          value: {
            annualIncome: 60_000_000,
            existingLoans: [],
            loanCommitment: 30_000_000,
            defenseFund: 55_000_000,
          },
        })
      );
    });

    await page.goto('/tools/home-buying-funds-calculator?salePrice=100000000', {
      waitUntil: 'domcontentloaded',
    });

    await expect(page.getByTestId('share-preview-banner')).toBeVisible();
    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue(
      '100,000,000'
    );
    await expect(page).toHaveURL(url => !url.searchParams.has('salePrice'));
    await expect(page.getByLabel('대출금', { exact: true })).toHaveValue('0');

    const remainingLoanHandoff = await page.evaluate(() =>
      window.sessionStorage.getItem('zento:loan-handoff:v1')
    );
    expect(remainingLoanHandoff).not.toBeNull();
  });

  test('취득세 신고·납부 기한을 계산하고 플래너로 일정·비용을 전달한다', async ({
    page,
  }) => {
    // 잔금일이 지나면 일정에서 빠지므로 시계를 잔금일 전으로 고정한다.
    await page.clock.setFixedTime(new Date('2026-12-15T09:00:00+09:00'));
    await page.goto('/tools/home-buying-funds-calculator?salePrice=500000000', {
      waitUntil: 'domcontentloaded',
    });

    await expect(page.getByLabel('매매가', { exact: true })).toHaveValue(
      '500,000,000'
    );
    await expect(page).toHaveURL(url => !url.searchParams.has('salePrice'));

    await page.getByLabel('잔금일 (취득일)').fill('2026-12-20');
    await expect(page.getByTestId('acquisition-tax-deadline')).toContainText(
      '2027-02-18'
    );

    await page
      .getByRole('button', { name: '플래너로 일정·비용 넘기기' })
      .click();

    await expect(page).toHaveURL(/\/tools\/move-in-planner\/schedule/);
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);

    const taxScheduleEntry = page
      .getByTestId('schedule-entry')
      .filter({ hasText: '취득세 신고·납부 기한' });
    await expect(taxScheduleEntry).toHaveCount(1);
    await expect(taxScheduleEntry).toContainText('12.20');
    await expect(taxScheduleEntry).toContainText(
      '등기를 미루면 잔금일로부터 60일까지'
    );

    const remainingHandoff = await page.evaluate(() =>
      window.sessionStorage.getItem('zento:planner-handoff:v1')
    );
    expect(remainingHandoff).toBeNull();
  });
});
