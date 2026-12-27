import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

const PLANNER = '/tools/move-in-planner';
const STORAGE_KEY = 'zento:move-in-planner';

function localDateKey(date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

async function openPlanner(page: Page, path = PLANNER) {
  await page.goto(path);
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
}

async function openDesktopDataMenuItem(page: Page, name: string) {
  await page.getByRole('button', { name: '데이터 관리' }).click();
  await page.getByRole('menuitem', { name }).click();
}

async function openMobileMenuItem(page: Page, name: string) {
  await page.getByRole('button', { name: '플래너 메뉴 열기' }).click();
  await page.getByRole('menuitem', { name }).click();
}

test.describe('입주·이사 플래너', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PLANNER);
    await page.evaluate(
      key => window.localStorage.removeItem(key),
      STORAGE_KEY
    );
  });

  test('입력은 새로고침 후 복원되고 JSON 백업으로 옮긴 뒤 인쇄 화면에 나온다', async ({
    page,
  }) => {
    await openPlanner(page);
    await expect(
      page.getByRole('heading', { level: 1, name: '입주·이사 플래너' })
    ).toBeVisible();
    await expect(page.getByRole('button', { name: '뒤로 가기' })).toBeHidden();
    await expect(
      page.getByRole('navigation', { name: 'Breadcrumb' })
    ).toContainText('이사 준비');
    await expect(
      page.getByRole('button', { name: '데이터 관리' })
    ).toBeVisible();
    expect(
      await page.locator('meta[name="robots"]').getAttribute('content')
    ).toContain('noindex');

    await page.getByLabel('동·호 (선택)').fill('101동 1001호');
    await expect(
      page.getByRole('navigation', { name: '플래너 메뉴' })
    ).toContainText('101동 1001호');
    await page.getByLabel('잔금 납부일 (대출 실행일)').fill('2027-01-22');
    await page.getByLabel('이사 예정일').fill('2027-01-23');

    await openPlanner(page, `${PLANNER}/balance`);
    await page.getByLabel('총가격 분양가 금액').fill('600000000');
    await page.getByLabel('이미 낸 금액 계약금 금액').fill('60000000');
    await page.getByLabel('앞으로 낼 금액 분양 잔금 금액').fill('540000000');
    await page
      .getByLabel('대출 실행 집단대출(잔금대출) 금액')
      .fill('400000000');
    await expect(page.getByTestId('balance-due')).toHaveText('540,000,000원');
    await expect(page.getByTestId('balance-cash-needed')).toHaveText(
      '140,000,000원'
    );

    await page.getByRole('tab', { name: '납부 내역·계좌' }).click();
    await page.getByRole('button', { name: '분양원금' }).click();
    await page.getByLabel('분양원금 계좌번호').fill('110-123-456789');
    await page.getByLabel('분양원금 금액').fill('540000000');
    await expect(page.getByTestId('payment-total')).toHaveText('540,000,000원');

    // 계좌번호·금액은 주소에 담기지 않는다.
    expect(page.url()).not.toContain('456789');
    expect(page.url()).not.toContain('540000000');

    await page.reload();
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
    await expect(page.getByLabel('분양원금 계좌번호')).toHaveValue(
      '110-123-456789'
    );
    await page.getByRole('tab', { name: '잔금 계산' }).click();
    await expect(page.getByTestId('balance-cash-needed')).toHaveText(
      '140,000,000원'
    );

    await openPlanner(page);
    await expect(page.getByTestId('planner-total-cash')).toHaveText(
      '140,000,000원'
    );
    await expect(page.getByTestId('planner-balance-due')).toHaveText(
      '540,000,000원'
    );
    await expect(page.getByTestId('planner-balance-cash')).toHaveText(
      '140,000,000원'
    );
    await expect(page.getByTestId('planner-payment-total')).toHaveText(
      '540,000,000원'
    );
    const downloadPromise = page.waitForEvent('download');
    await openDesktopDataMenuItem(page, '백업 내보내기');
    const download = await downloadPromise;
    const backupPath = await download.path();
    const backup = JSON.parse(await readFile(backupPath, 'utf8'));
    expect(backup.format).toBe('zento.move-in-planner');
    expect(backup.state.basics.unitLabel).toBe('101동 1001호');

    await page.evaluate(
      key => window.localStorage.removeItem(key),
      STORAGE_KEY
    );
    await page.reload();
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
    await expect(page.getByTestId('planner-total-cash')).toHaveText('0원');

    await page.getByLabel('백업 파일 선택').setInputFiles(backupPath);
    await expect(page.getByText('백업 파일을 불러왔어요.')).toBeVisible();
    await expect(page.getByTestId('planner-total-cash')).toHaveText(
      '140,000,000원'
    );
    await expect(page.getByLabel('동·호 (선택)')).toHaveValue('101동 1001호');

    await openPlanner(page, `${PLANNER}/print`);
    const report = page.locator('[data-print-report]');
    await expect(
      report.getByRole('heading', { name: '입주·이사 보고서', exact: true })
    ).toBeVisible();
    await expect(report.getByText('101동 1001호 · 출력일')).toHaveCount(2);
    await expect(report.locator('[data-account]')).toHaveText('••••6789');
    await page.getByRole('radio', { name: '전체 표시' }).click();
    await expect(report.locator('[data-account]')).toHaveText('110-123-456789');
    await expect(page.getByRole('button', { name: '인쇄하기' })).toBeVisible();
  });

  test('일정을 등록하면 캘린더와 현황판에 반영되고 한 칸에 3건 이상이면 +n으로 줄인다', async ({
    page,
  }) => {
    const today = localDateKey();
    await openPlanner(page, `${PLANNER}/schedule`);

    const addEvent = async (quickPick: string) => {
      await page.getByRole('button', { name: '일정 등록' }).first().click();
      const sheet = page.getByRole('dialog', { name: '일정 등록' });
      await sheet.getByRole('button', { name: quickPick, exact: true }).click();
      await sheet.getByLabel('시작일').fill(today);
      return sheet;
    };

    let sheet = await addEvent('줄눈');
    await sheet.getByRole('button', { name: '저장' }).click();
    await expect(sheet).toBeHidden();

    const cell = page.locator(`[role="gridcell"][data-date="${today}"]`);
    await expect(cell).toContainText('줄눈 시공');

    sheet = await addEvent('조명');
    await expect(sheet.getByText("같은 날 '줄눈 시공'")).toBeVisible();
    await sheet.getByRole('button', { name: '저장' }).click();

    sheet = await addEvent('입주청소');
    await sheet.getByRole('button', { name: '저장' }).click();
    await expect(
      cell.getByRole('button', { name: /일정 1건 더 보기/ })
    ).toHaveText('+1');
    await expect(page.getByText('겹치는 일정 1건')).toBeVisible();

    await cell.getByRole('button', { name: /일정 1건 더 보기/ }).click();
    const dayList = page.getByRole('dialog');
    await expect(dayList.getByTestId('schedule-entry')).toHaveCount(3);
    await page.keyboard.press('Escape');

    await openPlanner(page);
    await expect(
      page
        .getByRole('navigation', { name: '플래너 메뉴' })
        .getByRole('link', { name: /일정/ })
    ).toContainText('3');
    const scheduleTile = page.locator('a[data-slot="stat-tile"]', {
      hasText: '인테리어·시공 일정',
    });
    await expect(scheduleTile).toContainText('3건');
    await expect(scheduleTile).toContainText('다음:');
  });

  test('캘린더에서 날짜를 선택해 일정을 등록하고 다가오는 일정이 2열 그리드로 표시된다', async ({
    page,
  }) => {
    const today = localDateKey();
    await openPlanner(page, `${PLANNER}/schedule`);

    const todayCell = page.locator(`[role="gridcell"][data-date="${today}"]`);
    await todayCell.click();

    const sheet = page.getByRole('dialog', { name: '일정 등록' });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByLabel('시작일')).toHaveValue(today);
    await expect(sheet.getByLabel('종료일')).toHaveValue(today);
    await sheet.getByRole('button', { name: '줄눈', exact: true }).click();
    await sheet.getByRole('button', { name: '저장' }).click();
    await expect(sheet).toBeHidden();
    await expect(todayCell).toContainText('줄눈 시공');

    // 일정이 이미 있는 날짜에서도 셀의 + 버튼으로 바로 해당 날짜 일정을 추가할 수 있다.
    await todayCell.getByRole('button', { name: /일정 등록$/ }).click();
    await expect(sheet).toBeVisible();
    await expect(sheet.getByLabel('시작일')).toHaveValue(today);
    await sheet.getByRole('button', { name: '입주청소', exact: true }).click();
    await sheet.getByRole('button', { name: '저장' }).click();
    await expect(sheet).toBeHidden();

    const upcomingList = page
      .locator('section[aria-labelledby="schedule-list-title"] ul')
      .first();
    await expect(upcomingList.getByTestId('schedule-entry')).toHaveCount(2);
    const columns = await upcomingList.evaluate(
      el => getComputedStyle(el).gridTemplateColumns.trim().split(/\s+/).length
    );
    expect(columns).toBe(2);
  });

  test('기본 할 일을 삭제하면 진행률에서 빠지고 새로고침 후에도 되돌릴 수 있다', async ({
    page,
  }) => {
    await openPlanner(page, `${PLANNER}/todo`);
    const total = page.getByTestId('todo-total-progress');
    const item = page.getByRole('checkbox', { name: '등기부등본 확인' });
    await expect(total).toContainText('0 / 28');

    await page.getByRole('button', { name: '등기부등본 확인 삭제' }).click();
    await expect(item).toHaveCount(0);
    await expect(total).toContainText('0 / 27');
    await page.getByRole('button', { name: '되돌리기', exact: true }).click();
    await expect(item).toBeVisible();
    await expect(total).toContainText('0 / 28');

    await page.getByRole('button', { name: '등기부등본 확인 삭제' }).click();
    await page.reload();
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
    await expect(item).toHaveCount(0);
    await page
      .getByRole('button', { name: '삭제한 기본 항목 1개 되돌리기' })
      .click();
    await expect(item).toBeVisible();
  });

  test('할 일 메모는 새로고침 후에도 남고 인쇄 보고서에 줄바꿈과 함께 나온다', async ({
    page,
  }) => {
    await openPlanner(page, `${PLANNER}/todo`);
    const memo = page.getByRole('textbox', { name: '메모', exact: true });
    const text = '오전 9시 엘리베이터 예약\n관리사무소에서 출입증 받기';
    await memo.fill(text);
    await page.getByRole('checkbox', { name: '등기부등본 확인' }).check();
    await page.reload();
    await expect(memo).toHaveValue(text);

    await openPlanner(page, `${PLANNER}/print`);
    await page.getByRole('checkbox', { name: '완료 항목 숨기기' }).check();
    await page.emulateMedia({ media: 'print' });
    const report = page.getByRole('region', { name: '보고서 2쪽' });
    const printed = report.getByText('오전 9시 엘리베이터 예약');
    await expect(printed).toBeVisible();
    expect(await printed.innerText()).toBe(text);
  });

  test('앞으로 낼 금액의 예금주와 입금자명은 항목을 옮겨도 함께 저장되고 인쇄된다', async ({
    page,
  }) => {
    await openPlanner(page, `${PLANNER}/balance`);
    const holder = page.getByLabel('앞으로 낼 금액 분양 잔금 예금주');
    const depositor = page.getByLabel('앞으로 낼 금액 분양 잔금 입금자명');
    await holder.fill('한빛건설');
    await depositor.fill('101동홍길동');
    await page.getByRole('button', { name: '분양 잔금 아래로' }).click();
    await page.reload();
    await expect(holder).toHaveValue('한빛건설');
    await expect(depositor).toHaveValue('101동홍길동');
    await expect(
      page.getByLabel('앞으로 낼 금액 중도금 대출 상환 예금주')
    ).toHaveValue('');
    expect(decodeURIComponent(page.url())).not.toMatch(/한빛건설|101동홍길동/);

    await openPlanner(page, `${PLANNER}/print`);
    await page.emulateMedia({ media: 'print' });
    const accounts = page.getByRole('table', {
      name: /앞으로 낼 금액의 납부 계좌/,
    });
    const row = accounts.getByRole('row', { name: /분양 잔금/ });
    await expect(row).toContainText('한빛건설');
    await expect(row).toContainText('101동홍길동');
  });

  test('앞으로 낼 금액의 계좌번호는 저장·인쇄되지만 주소에는 담기지 않는다', async ({
    page,
  }) => {
    await openPlanner(page, `${PLANNER}/balance`);
    const bank = page.getByRole('combobox', {
      name: '앞으로 낼 금액 분양 잔금 은행',
    });
    const customBank = page.getByRole('textbox', {
      name: '앞으로 낼 금액 분양 잔금 은행 직접 입력',
    });
    await bank.click();
    const bankSearch = page.getByRole('searchbox', { name: '은행 검색' });
    await bankSearch.fill('카뱅');
    await expect(
      page.getByRole('option', { name: '카카오뱅크' })
    ).toBeVisible();
    await expect(page.getByRole('option', { name: '신한은행' })).toHaveCount(0);
    await bankSearch.fill('신한');
    await page.getByRole('option', { name: '신한은행' }).click();
    await expect(bank).toHaveText('신한은행');
    await expect(customBank).toHaveCount(0);
    await bank.click();
    await page.getByRole('option', { name: '기타 (직접 입력)' }).click();
    await customBank.fill('농협');
    await page
      .getByLabel('앞으로 낼 금액 분양 잔금 계좌번호')
      .fill('110-222-333444');
    expect(page.url()).not.toContain('333444');

    await page.reload();
    await expect(
      page.getByLabel('앞으로 낼 금액 분양 잔금 계좌번호')
    ).toHaveValue('110-222-333444');
    await expect(bank).toHaveText('기타 (직접 입력)');
    await expect(customBank).toHaveValue('농협');

    await page.getByRole('link', { name: '납부 내역에서 건별로 관리' }).click();
    await expect(
      page.getByRole('tab', { name: '납부 내역·계좌' })
    ).toHaveAttribute('aria-selected', 'true');
    expect(page.url()).not.toContain('333444');

    await page
      .getByRole('navigation', { name: '플래너 메뉴' })
      .getByRole('link', { name: '인쇄' })
      .click();
    const account = page.locator('[data-balance-account]');
    await expect(account).toHaveText('••••3444');
    await page.getByRole('radio', { name: '전체 표시' }).click();
    await expect(account).toHaveText('110-222-333444');
    expect(page.url()).not.toContain('333444');
  });

  test('모바일 헤더 메뉴에서 저장·초기화·백업 불러오기를 한다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await openPlanner(page);
    await expect(page.getByRole('link', { name: 'Zento 홈' })).toBeHidden();
    await expect(page.getByRole('button', { name: '뒤로 가기' })).toBeVisible();
    await expect(
      page.getByRole('navigation', { name: 'Breadcrumb' })
    ).toBeHidden();

    const unit = page.getByLabel('동·호 (선택)');
    await unit.fill('101동 1001호');
    await openMobileMenuItem(page, '지금 저장');
    await expect(page.getByText(/저장됨 · \d{2}:\d{2}/)).toBeVisible();

    await openMobileMenuItem(page, '초기화');
    const dialog = page.getByRole('alertdialog');
    await dialog.getByRole('button', { name: '취소' }).click();
    await expect(unit).toHaveValue('101동 1001호');

    await openMobileMenuItem(page, '초기화');
    const downloadPromise = page.waitForEvent('download');
    await dialog.getByRole('button', { name: '백업 후 초기화' }).click();
    const backupPath = await (await downloadPromise).path();
    await expect(unit).toHaveValue('');

    await unit.fill('202동 202호');
    const chooserPromise = page.waitForEvent('filechooser');
    await openMobileMenuItem(page, '백업 불러오기');
    await (await chooserPromise).setFiles(backupPath);
    await dialog.getByRole('button', { name: '불러오기' }).click();
    await expect(unit).toHaveValue('101동 1001호');

    await openMobileMenuItem(page, '초기화');
    await dialog.getByRole('button', { name: '초기화', exact: true }).click();
    await expect(unit).toHaveValue('');
  });

  test('부대비용에서 양도세 필요경비 인정 항목에만 증빙 보관 배지와 안내를 표시한다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openPlanner(page, `${PLANNER}/costs#necessary-expenses`);
    await expect(page.getByTestId('necessary-expense-source')).toBeInViewport();

    await expect(page.getByTestId('necessary-expense-source')).toContainText(
      '소득세법 제97조·시행령 제163조'
    );

    await expect(
      page.getByRole('link', { name: '양도소득세 계산하기' })
    ).toHaveAttribute('href', '/tools/capital-gains-tax-calculator');
    const eligibleLabels = [
      '취득세',
      '중개보수',
      '인지세',
      '법무사 수수료',
      '국민주택채권',
    ];
    const nonEligibleLabels = [
      '이사비용',
      '입주청소',
      '줄눈',
      '에어컨 이전설치',
      '인터넷 설치',
    ];

    for (const label of [...eligibleLabels, ...nonEligibleLabels]) {
      await page.getByRole('button', { name: `${label} 추가` }).click();
    }

    const rows = page.getByTestId('cost-row');
    await expect(rows).toHaveCount(
      eligibleLabels.length + nonEligibleLabels.length
    );

    for (let i = 0; i < eligibleLabels.length; i += 1) {
      const row = rows.nth(i);
      await expect(row.getByTestId('necessary-expense-notice')).toContainText(
        '증빙 보관'
      );
    }

    for (let i = 0; i < nonEligibleLabels.length; i += 1) {
      const row = rows.nth(eligibleLabels.length + i);
      await expect(row.getByTestId('necessary-expense-notice')).toHaveCount(0);
    }

    await expect(rows.nth(2)).toContainText('대출약정 인지세는 제외');
    await expect(rows.nth(3)).toContainText('근저당권 설정 비용은 제외');
  });

  test('비용계산기에서 넘긴 취득세 신고·납부 기한과 부대비용이 한 번만 반영되고 새로고침 후에도 중복되지 않는다', async ({
    page,
  }) => {
    // 잔금일이 지나면 일정에서 빠지므로 시계를 잔금일 전으로 고정한다.
    await page.clock.setFixedTime(new Date('2026-12-15T09:00:00+09:00'));
    await page.goto('/tools/home-buying-funds-calculator?salePrice=500000000');

    await page.getByLabel('잔금일 (취득일)').fill('2026-12-20');
    await page
      .getByRole('button', { name: '플래너로 일정·비용 넘기기' })
      .click();

    await expect(page).toHaveURL(/\/tools\/move-in-planner\/schedule/);
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);

    // 일회성 handoff는 마운트 시 소비되어 sessionStorage에서 비워진다.
    const remainingHandoff = await page.evaluate(() =>
      window.sessionStorage.getItem('zento:planner-handoff:v1')
    );
    expect(remainingHandoff).toBeNull();

    const taxScheduleEntry = page
      .getByTestId('schedule-entry')
      .filter({ hasText: '취득세 신고·납부 기한' });
    await expect(taxScheduleEntry).toHaveCount(1);
    await expect(taxScheduleEntry).toContainText('12.20');
    await expect(taxScheduleEntry).toContainText(
      '등기를 미루면 잔금일로부터 60일까지'
    );

    await page.reload();
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
    await expect(
      page
        .getByTestId('schedule-entry')
        .filter({ hasText: '취득세 신고·납부 기한' })
    ).toHaveCount(1);

    await page
      .getByRole('navigation', { name: '플래너 메뉴' })
      .getByRole('link', { name: '비용', exact: true })
      .click();
    await expect(page).toHaveURL(/\/tools\/move-in-planner\/costs/);

    const acquisitionTaxRow = page
      .getByTestId('cost-row')
      .filter({ has: page.locator('input[value="취득세"]') });
    await expect(acquisitionTaxRow).toHaveCount(1);
    await expect(
      acquisitionTaxRow.getByTestId('necessary-expense-notice')
    ).toContainText('증빙 보관');

    const brokerageRow = page
      .getByTestId('cost-row')
      .filter({ has: page.locator('input[value="중개보수(복비)"]') });
    await expect(brokerageRow).toHaveCount(1);
    await expect(
      brokerageRow.getByTestId('necessary-expense-notice')
    ).toContainText('증빙 보관');

    const movingRow = page
      .getByTestId('cost-row')
      .filter({ has: page.locator('input[value="이사 비용"]') });
    await expect(movingRow).toHaveCount(1);
    await expect(movingRow.getByTestId('necessary-expense-notice')).toHaveCount(
      0
    );
  });
});
