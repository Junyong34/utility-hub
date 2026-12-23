import ImageResponse from '@takumi-rs/image-response';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import React from 'react';

const { createElement: h } = React;
const FONT_DIR = path.join(process.cwd(), 'public', 'fonts', 'og');
const WIDTH = 1200;
const HEIGHT = 630;

const TOKENS = {
  canvas: '#FFFDF8',
  surface: '#FAF7EF',
  creamSoft: '#FFF8E7',
  cream: '#FFF2CD',
  primary: '#FF6A00',
  primaryDeep: '#C94B00',
  sunshine500: '#FFB238',
  sunshine700: '#F47B20',
  ink: '#211712',
  slate: '#695C4C',
  hairline: '#EEE3CF',
  beigeDeep: '#DFC99E',
  onPrimary: '#FFFAF0',
};

async function loadFonts() {
  const [regular, bold] = await Promise.all([
    readFile(path.join(FONT_DIR, 'noto-sans-kr-korean-400-normal.woff2')),
    readFile(path.join(FONT_DIR, 'noto-sans-kr-korean-700-normal.woff2')),
  ]);

  return [
    {
      name: 'Noto Sans KR',
      data: regular.buffer.slice(
        regular.byteOffset,
        regular.byteOffset + regular.byteLength
      ),
      weight: 400,
      style: 'normal',
    },
    {
      name: 'Noto Sans KR',
      data: bold.buffer.slice(
        bold.byteOffset,
        bold.byteOffset + bold.byteLength
      ),
      weight: 700,
      style: 'normal',
    },
  ];
}

function ExtraCostsBreakdownChart() {
  const rows = [
    {
      label: '취득세 (1%)',
      amount: '500만 원',
      share: '57.5%',
      widthPct: 100,
      color: TOKENS.primary,
    },
    {
      label: '중개보수 (상한 0.4% + 부가세 10%)',
      amount: '220만 원',
      share: '25.3%',
      widthPct: 44,
      color: TOKENS.sunshine700,
    },
    {
      label: '법무사 비용 (보수기준 상한 추정)',
      amount: '84만 원',
      share: '9.7%',
      widthPct: 17,
      color: TOKENS.sunshine500,
    },
    {
      label: '지방교육세 (취득세의 10%)',
      amount: '50만 원',
      share: '5.8%',
      widthPct: 10,
      color: TOKENS.primaryDeep,
    },
    {
      label: '매매계약서 인지세 (전액 기본값)',
      amount: '15만 원',
      share: '1.7%',
      widthPct: 4,
      color: TOKENS.slate,
    },
  ];

  return h(
    'div',
    {
      style: {
        width: WIDTH,
        height: HEIGHT,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        backgroundColor: TOKENS.surface,
        padding: '44px 52px',
        fontFamily: 'Noto Sans KR',
        color: TOKENS.ink,
      },
    },
    h(
      'div',
      {
        style: {
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
        },
      },
      h(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: 10 } },
        h(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            },
          },
          h(
            'span',
            {
              style: {
                backgroundColor: TOKENS.primaryDeep,
                color: TOKENS.onPrimary,
                padding: '6px 14px',
                borderRadius: 999,
                fontSize: 16,
                fontWeight: 700,
              },
            },
            '5억 아파트 매수 부대비용 구성표 (채권·이사비 제외)'
          ),
          h(
            'span',
            { style: { fontSize: 16, color: TOKENS.slate } },
            '무주택 · 비조정 · 전용 84제곱미터 이하 · 대출 없음'
          )
        ),
        h(
          'div',
          { style: { fontSize: 36, fontWeight: 700, lineHeight: 1.25 } },
          '총 869만 원 (매매가의 약 1.74%)'
        )
      ),
      h(
        'div',
        {
          style: {
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            backgroundColor: TOKENS.creamSoft,
            border: `2px solid ${TOKENS.beigeDeep}`,
            borderRadius: 16,
            padding: '12px 20px',
          },
        },
        h(
          'span',
          { style: { fontSize: 15, color: TOKENS.slate } },
          '부가세 제외 · 인지세 절반 시'
        ),
        h(
          'span',
          {
            style: {
              fontSize: 26,
              fontWeight: 700,
              color: TOKENS.primaryDeep,
            },
          },
          '841.5만 원 (1.68%)'
        )
      )
    ),
    h(
      'div',
      {
        style: {
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
          backgroundColor: TOKENS.canvas,
          border: `2px solid ${TOKENS.hairline}`,
          borderRadius: 24,
          padding: '28px 34px',
        },
      },
      ...rows.map(row =>
        h(
          'div',
          {
            key: row.label,
            style: {
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            },
          },
          h(
            'div',
            {
              style: {
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
              },
            },
            h('span', { style: { fontSize: 20, fontWeight: 700 } }, row.label),
            h(
              'div',
              { style: { display: 'flex', gap: 12, alignItems: 'baseline' } },
              h(
                'span',
                { style: { fontSize: 22, fontWeight: 700, color: TOKENS.ink } },
                row.amount
              ),
              h(
                'span',
                {
                  style: {
                    fontSize: 17,
                    color: TOKENS.slate,
                    width: 64,
                    textAlign: 'right',
                  },
                },
                row.share
              )
            )
          ),
          h(
            'div',
            {
              style: {
                width: '100%',
                height: 16,
                backgroundColor: TOKENS.creamSoft,
                borderRadius: 999,
                display: 'flex',
                overflow: 'hidden',
              },
            },
            h('div', {
              style: {
                width: `${row.widthPct}%`,
                height: '100%',
                backgroundColor: row.color,
                borderRadius: 999,
              },
            })
          )
        )
      )
    ),
    h(
      'div',
      {
        style: {
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 16,
          color: TOKENS.slate,
        },
      },
      h(
        'span',
        null,
        '농어촌특별세 0원(85제곱미터 이하 비과세) · 국민주택채권·이사·청소 비용 별도'
      ),
      h(
        'span',
        { style: { fontWeight: 700, color: TOKENS.primaryDeep } },
        'zento.kr'
      )
    )
  );
}

function BondDiscountComparisonChart() {
  const groups = [
    {
      title: '특별시·광역시 (매입율 2.6%)',
      purchaseLabel: '채권 매입액',
      purchaseAmount: '780만 원',
      bars: [
        {
          label: '과거 12% 예시 실부담액',
          amount: '93.6만 원',
          widthPct: 68,
          color: TOKENS.sunshine500,
        },
        {
          label: '현재 기본값 14% 실부담액',
          amount: '109.2만 원',
          widthPct: 80,
          color: TOKENS.primary,
        },
      ],
    },
    {
      title: '그 밖의 지역 (매입율 2.1%)',
      purchaseLabel: '채권 매입액',
      purchaseAmount: '630만 원',
      bars: [
        {
          label: '과거 12% 예시 실부담액',
          amount: '75.6만 원',
          widthPct: 55,
          color: TOKENS.sunshine500,
        },
        {
          label: '현재 기본값 14% 실부담액',
          amount: '88.2만 원',
          widthPct: 64,
          color: TOKENS.primaryDeep,
        },
      ],
    },
  ];

  return h(
    'div',
    {
      style: {
        width: WIDTH,
        height: HEIGHT,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        backgroundColor: TOKENS.surface,
        padding: '44px 52px',
        fontFamily: 'Noto Sans KR',
        color: TOKENS.ink,
      },
    },
    h(
      'div',
      { style: { display: 'flex', flexDirection: 'column', gap: 10 } },
      h(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: 10 } },
        h(
          'span',
          {
            style: {
              backgroundColor: TOKENS.ink,
              color: TOKENS.onPrimary,
              padding: '6px 14px',
              borderRadius: 999,
              fontSize: 16,
              fontWeight: 700,
            },
          },
          '국민주택채권 매입액 vs 즉시매도 실부담액'
        ),
        h(
          'span',
          { style: { fontSize: 17, color: TOKENS.slate } },
          '시가표준액 3억 원 기준 · 12% 예시 vs 14% 기본 가정'
        )
      ),
      h(
        'div',
        { style: { fontSize: 34, fontWeight: 700, lineHeight: 1.25 } },
        '매입액 전체가 아니라 당일 할인율만큼만 부담합니다'
      )
    ),
    h(
      'div',
      {
        style: {
          display: 'flex',
          gap: 24,
        },
      },
      ...groups.map(group =>
        h(
          'div',
          {
            key: group.title,
            style: {
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              gap: 20,
              backgroundColor: TOKENS.canvas,
              border: `2px solid ${TOKENS.hairline}`,
              borderRadius: 24,
              padding: '28px 30px',
            },
          },
          h(
            'div',
            {
              style: {
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderBottom: `2px solid ${TOKENS.hairline}`,
                paddingBottom: 16,
              },
            },
            h(
              'span',
              { style: { fontSize: 22, fontWeight: 700 } },
              group.title
            ),
            h(
              'div',
              {
                style: {
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-end',
                },
              },
              h(
                'span',
                { style: { fontSize: 14, color: TOKENS.slate } },
                group.purchaseLabel
              ),
              h(
                'span',
                {
                  style: {
                    fontSize: 24,
                    fontWeight: 700,
                    color: TOKENS.primaryDeep,
                  },
                },
                group.purchaseAmount
              )
            )
          ),
          ...group.bars.map(bar =>
            h(
              'div',
              {
                key: bar.label,
                style: {
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                },
              },
              h(
                'div',
                {
                  style: {
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                  },
                },
                h(
                  'span',
                  { style: { fontSize: 18, color: TOKENS.slate } },
                  bar.label
                ),
                h(
                  'span',
                  { style: { fontSize: 24, fontWeight: 700 } },
                  bar.amount
                )
              ),
              h(
                'div',
                {
                  style: {
                    width: '100%',
                    height: 22,
                    backgroundColor: TOKENS.creamSoft,
                    borderRadius: 999,
                    display: 'flex',
                    overflow: 'hidden',
                  },
                },
                h('div', {
                  style: {
                    width: `${bar.widthPct}%`,
                    height: '100%',
                    backgroundColor: bar.color,
                    borderRadius: 999,
                  },
                })
              )
            )
          )
        )
      )
    ),
    h(
      'div',
      {
        style: {
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 16,
          color: TOKENS.slate,
        },
      },
      h(
        'span',
        null,
        '주택도시기금법 시행령 별표 기준 · 실제 할인율은 등기 당일 은행 고시율로 직접 입력'
      ),
      h(
        'span',
        { style: { fontWeight: 700, color: TOKENS.primaryDeep } },
        'zento.kr'
      )
    )
  );
}

async function generateChart(element, outputRelativePath, fonts) {
  const response = new ImageResponse(element, {
    width: WIDTH,
    height: HEIGHT,
    format: 'webp',
    fonts,
  });
  const buffer = Buffer.from(await response.arrayBuffer());
  const outputPath = path.join(process.cwd(), outputRelativePath);
  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, buffer);
  return outputPath;
}

const fonts = await loadFonts();
const outputs = [
  await generateChart(
    h(ExtraCostsBreakdownChart),
    'public/images/blog/apartment-purchase-extra-costs-checklist/extra-costs-breakdown-chart.webp',
    fonts
  ),
  await generateChart(
    h(BondDiscountComparisonChart),
    'public/images/blog/national-housing-bond-cost-guide/bond-discount-comparison-chart.webp',
    fonts
  ),
];

console.log(outputs.join('\n'));
