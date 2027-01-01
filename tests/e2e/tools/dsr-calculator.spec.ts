import { expect, test } from '@playwright/test';

const SENSITIVE_DSR_QUERY_KEYS = [
  'income',
  'existingLoans',
  'newLoan',
  'calculated',
] as const;

test.describe('/tools/dsr-calculator', () => {
  test('2026년 하반기 정책 기본 선택으로 DSR을 계산하고 URL에 개인 금액을 남기지 않으며 공유 링크 복원 시 주소창에서 민감 쿼리를 제거한다', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await context.clock.setFixedTime(new Date('2026-12-15T01:00:00Z'));
    await page.goto('/tools/dsr-calculator');

    await expect(
      page.getByText('2026년 하반기 정책', { exact: true }).first()
    ).toBeVisible();

    const incomeInput = page.getByPlaceholder('연소득을 입력하세요');
    await incomeInput.fill('60000000');
    await expect(incomeInput).toHaveValue('60,000,000');
    await page.getByRole('button', { name: 'DSR 계산하기' }).click();

    await expect(
      page.getByText('DSR 계산 결과', { exact: true })
    ).toBeVisible();
    await expect(page.getByText('29.34%', { exact: true })).toBeVisible();
    await expect(page.getByText('40.73%', { exact: true })).toBeVisible();
    await expect(page.getByText('₩294,642,787', { exact: true })).toBeVisible();
    await expect(page.getByText('2026년 하반기 정책').last()).toBeVisible();

    await expect(
      page.getByText('기간을 늘리면 한도는 늘고 총 이자도 는다', {
        exact: false,
      })
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: /대출 계산기에서 총 이자 확인하기/ })
    ).toHaveAttribute('href', '/tools/loan-calculator');

    const urlAfterCalc = new URL(page.url());
    for (const key of SENSITIVE_DSR_QUERY_KEYS) {
      expect(urlAfterCalc.searchParams.has(key)).toBe(false);
    }

    await page.getByRole('button', { name: '계산 결과 링크 복사' }).click();
    const sharedUrl = await page.evaluate(() => navigator.clipboard.readText());
    const parsedSharedUrl = new URL(sharedUrl);
    expect(parsedSharedUrl.searchParams.get('income')).toBe('60000000');
    expect(parsedSharedUrl.searchParams.get('calculated')).toBe('true');

    const urlAfterShare = new URL(page.url());
    for (const key of SENSITIVE_DSR_QUERY_KEYS) {
      expect(urlAfterShare.searchParams.has(key)).toBe(false);
    }

    const restoredPage = await context.newPage();
    await restoredPage.goto(sharedUrl);

    await expect(
      restoredPage.getByPlaceholder('연소득을 입력하세요')
    ).toHaveValue('60,000,000');
    await expect(
      restoredPage.getByText('DSR 계산 결과', { exact: true })
    ).toBeVisible();
    await expect(
      restoredPage.getByText('₩294,642,787', { exact: true })
    ).toBeVisible();

    await expect
      .poll(() => {
        const current = new URL(restoredPage.url());
        return SENSITIVE_DSR_QUERY_KEYS.some(key =>
          current.searchParams.has(key)
        );
      })
      .toBe(false);
  });

  test('정책과 대출 조건 선택 상자에 화면에 보이는 이름이 연결된다', async ({
    page,
  }) => {
    await page.goto('/tools/dsr-calculator');
    for (const name of [
      '정책 버전',
      '대출 유형',
      '상환 방식',
      '금리 구조',
      '담보 지역',
    ]) {
      await expect(page.getByRole('combobox', { name })).toBeVisible();
    }
  });

  test('신용대출 마이너스통장 안내를 표시하고 연소득·보유 대출을 주담대 한도 계산기로 안전하게 넘긴다', async ({
    page,
  }) => {
    await page.goto('/tools/dsr-calculator');

    const incomeInput = page.getByPlaceholder('연소득을 입력하세요');
    await incomeInput.fill('80000000');
    await expect(incomeInput).toHaveValue('80,000,000');
    await page.getByRole('button', { name: '보유 대출 추가' }).click();

    await expect(
      page.getByText('마이너스통장은 쓰지 않아도 한도 전액이 부채로 잡힙니다', {
        exact: false,
      })
    ).toBeVisible();

    await page.locator('#existing-1-balance').fill('20000000');

    await page.getByRole('button', { name: 'DSR 계산하기' }).click();
    await expect(
      page.getByText('DSR 계산 결과', { exact: true })
    ).toBeVisible();

    const handoffLink = page.getByRole('link', {
      name: /이 한도는 소득 기준만 본 값입니다\. 집값·지역 기준까지 본 실제 한도 보기/,
    });
    await expect(handoffLink).toBeVisible();
    await expect(handoffLink).toHaveAttribute(
      'href',
      '/tools/mortgage-limit-calculator'
    );

    await handoffLink.click();
    await expect(page).toHaveURL(/\/tools\/mortgage-limit-calculator$/);
    await expect(
      page.getByRole('heading', { name: '주담대 한도 계산기' })
    ).toBeVisible();

    const nextUrl = new URL(page.url());
    expect(nextUrl.searchParams.has('annualIncome')).toBe(false);
    expect(nextUrl.searchParams.has('income')).toBe(false);
    expect(nextUrl.searchParams.has('existingLoans')).toBe(false);

    const storedHandoff = await page.evaluate(() =>
      window.sessionStorage.getItem('zento:loan-handoff:v1')
    );
    expect(storedHandoff).not.toBeNull();
    const parsedHandoff = JSON.parse(storedHandoff ?? '{}');
    expect(parsedHandoff.value.annualIncome).toBe(80_000_000);
    expect(parsedHandoff.value.existingLoans).toHaveLength(1);
    expect(parsedHandoff.value.existingLoans[0].balance).toBe(20_000_000);

    await expect(
      page.getByLabel('연소득 (세전 · 부부 합산 시 합산액)', { exact: true })
    ).toHaveValue('80,000,000');
    await expect(page.getByText('보유 대출 1')).toBeVisible();
  });
});
