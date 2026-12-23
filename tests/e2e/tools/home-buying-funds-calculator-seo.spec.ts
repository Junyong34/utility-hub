import { test, expect } from '@playwright/test';

const PAGE_PATH = '/tools/home-buying-funds-calculator';

test.describe('주택 구입 비용 계산기 SSR SEO', () => {
  test('renders_faq_and_howto_content_in_initial_html_when_fetched_without_js', async ({
    request,
  }) => {
    const response = await request.get(PAGE_PATH);
    expect(response.ok()).toBeTruthy();

    const html = await response.text();
    // JS 미실행 상태의 원본 HTML에 가시 콘텐츠가 있어야 한다
    expect(html).toContain('자주 묻는 질문');
    expect(html).toContain('아파트 매매 부대비용에는 무엇이 포함되나요?');
    expect(html).toContain('사용 방법');
    expect(html).toContain('시가표준액은 무엇인가요?');
  });

  test('shows_tax_basis_date_and_date_modified_in_initial_html', async ({
    request,
  }) => {
    const html = await (await request.get(PAGE_PATH)).text();
    expect(html).toContain('세법·요율 기준');
    expect(html).toContain('"dateModified"');
  });

  test('title_includes_apartment_and_acquisition_tax_keywords', async ({
    request,
  }) => {
    const html = await (await request.get(PAGE_PATH)).text();
    expect(html).toMatch(
      /<title>주택 구입 비용 계산기 – 아파트 매매 취득세·부대비용 계산 \| Zento<\/title>/
    );
  });

  test('links_supporting_blog_guides_in_initial_html', async ({ request }) => {
    const html = await (await request.get(PAGE_PATH)).text();
    expect(html).toContain(
      '/blog/investment/first-time-buyer-acquisition-tax-guide'
    );
    expect(html).toContain(
      '/blog/investment/apartment-purchase-extra-costs-checklist'
    );
    expect(html).toContain('/blog/investment/national-housing-bond-cost-guide');
  });

  test('renders_paid_deposit_cash_shortage_example_in_initial_html', async ({
    request,
  }) => {
    const html = await (await request.get(PAGE_PATH)).text();
    expect(html).toContain('5억 원 아파트 계약금 5천만 원');
    expect(html).toContain('1,159만 950원');
    expect(html).toContain('1억 6,159만 950원');
    expect(html).toContain('1,159만 950원이 부족');
    expect(html).toContain('참고용 계산 사례');
    expect(html).toContain('시가표준액 3억 5,000만 원');
  });

  test('uses_clear_anchor_text_from_home_buying_page_to_calculator', async ({
    request,
  }) => {
    const html = await (await request.get('/home-buying')).text();
    expect(html).toContain('/tools/home-buying-funds-calculator');
    expect(html).toContain('매매 부대비용과 필요 현금 계산하기');
  });

  test('matches_calculator_lawyer_fee_and_total_in_extra_costs_blog_post', async ({
    request,
  }) => {
    const html = await (
      await request.get(
        '/blog/investment/apartment-purchase-extra-costs-checklist'
      )
    ).text();
    expect(html).toContain('840,000원');
    expect(html).toContain('8,690,000원');
    expect(html).toContain('8,415,000원');
    expect(html).toContain('국민주택채권·이사비 제외');
    expect(html).not.toContain('8,850,000원');
    expect(html).not.toContain('885만 원');
  });
});
