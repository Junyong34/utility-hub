import { expect, test, type Page } from '@playwright/test';

/** 버튼을 누르는 테스트용. hydration 전에 누르면 클릭이 사라지므로 React가 붙을 때까지 기다린다. */
async function openInteractive(page: Page, path: string) {
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => {
    const radio = document.querySelector('[role="radio"]');
    return (
      radio !== null &&
      Object.keys(radio).some(key => key.startsWith('__reactProps$'))
    );
  });
}

// `?scenario=`는 개발 서버(NODE_ENV=development)에서만 반영된다.
test.describe('/mortgage-rates fixture 상태', () => {
  test('정상 상태는 예시 데이터 안내와 은행별 공시 표를 보여주고 지연 안내는 없다', async ({
    page,
  }) => {
    await openInteractive(page, '/mortgage-rates?scenario=normal');

    await expect(
      page.getByRole('region', { name: '예시 데이터 안내' })
    ).toContainText('실제 금리가 아닙니다');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      /noindex/
    );
    await expect(page.locator('[role="status"][data-freshness]')).toHaveCount(
      0
    );

    await page.getByRole('button', { name: '표로 보기' }).click();
    // 로고 자리의 글자 마크는 장식(aria-hidden)이라 화면에 읽히는 이름으로 비교한다.
    const rowHeaders = page
      .getByRole('table', { name: /주택담보대출/ })
      .getByRole('rowheader', { name: /^예시은행/ });
    await expect(rowHeaders).toHaveCount(8);
    for (const [index, name] of [
      '예시은행 가',
      '예시은행 가',
      '예시은행 나',
      '예시은행 나',
      '예시은행 다',
      '예시은행 다',
      '예시은행 라',
      '예시은행 마',
    ].entries()) {
      await expect(rowHeaders.nth(index)).toHaveAccessibleName(name);
    }

    await expect(
      page.getByRole('link', { name: '월 상환액 계산하기' })
    ).toHaveAttribute('href', '/tools/loan-calculator');
  });

  test('시장 금리 지표는 원자료 이름으로 값·기준일·추이를 보여준다', async ({
    page,
  }) => {
    await page.goto('/mortgage-rates?scenario=normal', {
      waitUntil: 'domcontentloaded',
    });

    const cards = page
      .getByRole('list', { name: '시장 금리 지표' })
      .getByRole('listitem');
    await expect(cards.getByRole('heading')).toHaveText([
      'CD(91일)',
      '산금채(1년)',
      '국고채(3년)',
      '국고채(5년)',
    ]);
    for (const card of await cards.all()) {
      await expect(card).toContainText(/\d\.\d{3}%.*\d{4}\.\d{2}\.\d{2}/);
      await expect(card.getByRole('img', { name: /추이/ })).toBeVisible();
    }
  });

  test('지연 상태는 마지막 확인값 날짜와 함께 갱신 지연을 안내한다', async ({
    page,
  }) => {
    await page.goto('/mortgage-rates?scenario=delayed', {
      waitUntil: 'domcontentloaded',
    });

    const notice = page.locator('[role="status"][data-freshness="delayed"]');
    await expect(notice).toContainText('갱신 지연');
    await expect(notice).toContainText(/\d{4}\.\d{2}\.\d{2} 확인값/);
  });

  test('결측 상태는 자료 없음 안내와 지표별 추이의 빈 구간을 보여준다', async ({
    page,
  }) => {
    await page.goto('/mortgage-rates?scenario=missing-gap', {
      waitUntil: 'domcontentloaded',
    });

    await expect(
      page.locator('[role="status"][data-freshness="missing"]')
    ).toContainText('최근 자료 없음');
    await expect(
      page.locator('.recharts-reference-area').first()
    ).toBeVisible();
    await expect(page.getByText(/회색 구간은 관측값 없음/)).toBeVisible();
  });
});

test.describe('/mortgage-rates 수집 자료', () => {
  test('금융채 설명과 만기별 금리로 바로 가는 링크 하나를 시장 지표 옆에 둔다', async ({
    page,
  }) => {
    await page.goto('/mortgage-rates', { waitUntil: 'domcontentloaded' });

    const market = page.getByRole('region', { name: '시장 금리 지표' });
    await expect(market).toContainText('은행 간 차이가 거의 없습니다');
    const links = market.getByRole('link');
    await expect(links).toHaveCount(1);
    await expect(links).toHaveAccessibleName(
      /신한은행 시장금리에서 금융채 금리/
    );
    await expect(links).toHaveAttribute(
      'href',
      'https://www.shinhan.com/comjsp/popup.jsp?w2xPath=/hpe/customer/CS08/CS08017RP01.xml'
    );
    await expect(links).toHaveAttribute('target', '_blank');
    await expect(links).toHaveAttribute('rel', /noopener/);
  });

  const bankRows = (page: Page) =>
    page.getByRole('list', { name: /^은행별/ }).getByRole('button');
  const choose = (page: Page, name: string) =>
    page.getByRole('radio', { name, exact: true }).click();

  test('은행은 어떤 조건을 골라도 시중·인터넷·지방·특수은행 순으로 묶인다', async ({
    page,
  }) => {
    await openInteractive(page, '/mortgage-rates');
    await expect(
      page.getByRole('region', { name: '예시 데이터 안내' })
    ).toHaveCount(0);

    for (const loan of ['주택담보대출', '전세자금대출']) {
      await choose(page, loan);
      for (const repayment of ['분할상환', '만기일시상환']) {
        await choose(page, repayment);
        for (const type of ['고정', '변동']) {
          await choose(page, type);
          const list = page.getByRole('list', {
            name: `은행별 ${loan} ${repayment} ${type}금리`,
          });
          await expect(list).toBeVisible();

          const headings = await list.getByRole('heading').allTextContents();
          expect(headings.every(text => /· \d+곳$/.test(text))).toBe(true);
          const groups = headings.map(text => text.split(' ')[0]);
          const order = ['시중은행', '인터넷전문은행', '지방은행', '특수은행'];
          expect(groups.length).toBeGreaterThan(0);
          expect(groups).toEqual(order.filter(name => groups.includes(name)));
          await expect(bankRows(page).first()).toHaveAccessibleName(/\d%/);
        }
      }
    }

    await expect(
      page.getByRole('region', { name: '은행별 공시 금리' })
    ).toContainText('금융감독원 금융상품통합비교공시');
  });

  test('시중은행은 국민·신한·하나·우리·농협 순으로 시작한다', async ({
    page,
  }) => {
    await page.goto('/mortgage-rates', { waitUntil: 'domcontentloaded' });

    const names = await bankRows(page).evaluateAll(buttons =>
      buttons.slice(0, 5).map(button => button.textContent?.split(' ')[0])
    );
    expect(names).toEqual([
      '국민은행',
      '신한은행',
      '하나은행',
      '우리은행',
      '농협은행',
    ]);
  });

  test('은행을 누르면 상환방식과 금리 유형별 금리, 공시월, 묶음 기준이 펼쳐진다', async ({
    page,
  }) => {
    await openInteractive(page, '/mortgage-rates');
    const row = bankRows(page).first();
    await row.click();

    await expect(row).toHaveAttribute('aria-expanded', 'true');
    const detail = page.locator(
      `[id="${await row.getAttribute('aria-controls')}"]`
    );
    await expect(detail.getByRole('columnheader')).toHaveText([
      '변동금리',
      '고정금리',
    ]);
    await expect(detail.getByRole('rowheader')).toHaveText([
      '분할상환',
      '만기일시상환',
    ]);
    for (const cell of await detail.locator('tbody td').all()) {
      await expect(cell).toHaveText(/%|공시 없음/);
    }
    await expect(detail).toContainText(/\d{4}년 \d{1,2}월 공시/);
    await expect(detail).toContainText('아파트 담보');
  });

  test('표로 보기를 누르면 고른 대출의 표가 나오고 그래프로 돌아갈 수 있다', async ({
    page,
  }) => {
    await openInteractive(page, '/mortgage-rates');
    await expect(page.getByRole('table')).toHaveCount(0);

    await page.getByRole('radio', { name: '전세자금대출' }).click();
    await page.getByRole('button', { name: '표로 보기' }).click();
    await expect(
      page.getByRole('table', { name: /전세자금대출/ })
    ).toBeVisible();

    await page.getByRole('button', { name: '그래프로 보기' }).click();
    await expect(page.getByRole('table')).toHaveCount(0);
  });
});
