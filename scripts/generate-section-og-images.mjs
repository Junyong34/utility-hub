import ImageResponse from '@takumi-rs/image-response';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import React from 'react';
import { createBrandMarkDataUri } from '../config/brand.ts';

const OUTPUT_DIR = path.join(process.cwd(), 'public', 'og-images');
const FONT_DIR = path.join(process.cwd(), 'public', 'fonts', 'og');
const WIDTH = 1200;
const HEIGHT = 630;

const regularFontPath = path.join(
  FONT_DIR,
  'noto-sans-kr-korean-400-normal.woff2'
);
const boldFontPath = path.join(
  FONT_DIR,
  'noto-sans-kr-korean-700-normal.woff2'
);

/**
 * Zento Warm Editorial (DESIGN.md) 색상 토큰만 사용한다.
 * 순백, 순흑, 차가운 슬레이트/블루/틸 색상은 사용하지 않는다.
 */
const TOKENS = {
  canvas: '#FFFDF8',
  surface: '#FAF7EF',
  creamSoft: '#FFF8E7',
  cream: '#FFF2CD',
  creamDeeper: '#F3D997',
  footerCream: '#FFF1C5',
  primary: '#FF6A00',
  primaryDeep: '#C94B00',
  sunshine300: '#FFD58A',
  sunshine500: '#FFB238',
  sunshine700: '#F47B20',
  sunshine900: '#A83A08',
  ink: '#211712',
  inkTint: '#33231A',
  slate: '#695C4C',
  onPrimary: '#FFFAF0',
  hairline: '#EEE3CF',
  hairlineSoft: '#F3EADB',
  beigeDeep: '#DFC99E',
};

const pages = [
  {
    filename: 'home-og-image.webp',
    label: 'ZENTO',
    title: '집 살 때 필요한 계산과 준비,\n한곳에서 끝내세요',
    description:
      '면적·구입 자금 계산부터 주담대 공시 금리,\n잔금·이사 일정 정리까지 순서대로 확인하세요.',
    footerPath: 'zento.kr',
    background: TOKENS.surface,
    cardBg: TOKENS.canvas,
    panel: TOKENS.creamSoft,
    badgeBg: TOKENS.primaryDeep,
    badgeText: TOKENS.onPrimary,
    accent: TOKENS.primary,
    accentDeep: TOKENS.primaryDeep,
    accentSoft: TOKENS.sunshine300,
    border: TOKENS.hairline,
    titleSize: 45,
    visual: 'home',
  },
  {
    filename: 'home-buying-og-image.webp',
    label: 'HOME BUYING',
    title: '매매 준비\n평수·필요한 현금·월 상환액',
    description:
      '계약 전 면적을 맞추고 취득세·중개보수를 포함한 필요 현금과 대출 월 상환액을 계산합니다.',
    footerPath: 'zento.kr/home-buying',
    background: TOKENS.creamSoft,
    cardBg: TOKENS.canvas,
    panel: TOKENS.cream,
    badgeBg: TOKENS.ink,
    badgeText: TOKENS.onPrimary,
    accent: TOKENS.primary,
    accentDeep: TOKENS.primaryDeep,
    accentSoft: TOKENS.sunshine300,
    border: TOKENS.beigeDeep,
    titleSize: 46,
    visual: 'floorplan',
  },
  {
    filename: 'mortgage-rates-og-image.webp',
    label: 'MORTGAGE RATES',
    title: '은행별 주담대·\n전세자금대출 금리',
    description:
      '고정·변동 공시 최저·최고금리와 금융채 6개월·5년 추이를\n공시월·출처와 함께 확인하세요.',
    footerPath: 'zento.kr/mortgage-rates',
    background: TOKENS.surface,
    cardBg: TOKENS.canvas,
    panel: TOKENS.creamSoft,
    badgeBg: TOKENS.primaryDeep,
    badgeText: TOKENS.onPrimary,
    accent: TOKENS.sunshine700,
    accentDeep: TOKENS.sunshine900,
    accentSoft: TOKENS.sunshine300,
    border: TOKENS.hairline,
    titleSize: 50,
    visual: 'rates',
  },
  {
    filename: 'moving-og-image.webp',
    label: 'MOVING GUIDE',
    title: '입주·이사 준비\n4단계 체크리스트',
    description:
      '계약 전부터 잔금·입주 준비, 이사 당일, 전입신고까지 단계별 할 일과 공식 경로를 정리했습니다.',
    footerPath: 'zento.kr/moving',
    background: TOKENS.creamSoft,
    cardBg: TOKENS.canvas,
    panel: TOKENS.cream,
    badgeBg: TOKENS.creamDeeper,
    badgeText: TOKENS.ink,
    accent: TOKENS.primary,
    accentDeep: TOKENS.primaryDeep,
    accentSoft: TOKENS.sunshine300,
    border: TOKENS.beigeDeep,
    titleSize: 50,
    visual: 'checklist',
  },
  {
    filename: 'tools-og-image.webp',
    label: 'TOOLS',
    title: '도구 모음\n주거·생활 실전 계산기',
    description:
      '평수 환산, 주택 구입 비용, 대출·DSR 계산기부터\n바로 쓰는 생활 도구를 모았습니다.',
    footerPath: 'zento.kr/tools',
    background: TOKENS.cream,
    cardBg: TOKENS.canvas,
    panel: TOKENS.creamSoft,
    badgeBg: TOKENS.primaryDeep,
    badgeText: TOKENS.onPrimary,
    accent: TOKENS.sunshine700,
    accentDeep: TOKENS.primaryDeep,
    accentSoft: TOKENS.sunshine500,
    border: TOKENS.beigeDeep,
    titleSize: 50,
    visual: 'calculator',
  },
  {
    filename: 'blog-og-image.webp',
    label: 'BLOG',
    title: 'Zento Blog\n생활가이드 및 팁 정보',
    description:
      '생활 속 선택과 비용 판단에 필요한 정보를\n비교표와 체크리스트 중심으로 정리합니다.',
    footerPath: 'zento.kr/blog',
    background: TOKENS.creamDeeper,
    cardBg: TOKENS.canvas,
    panel: TOKENS.creamSoft,
    badgeBg: TOKENS.sunshine900,
    badgeText: TOKENS.onPrimary,
    accent: TOKENS.sunshine900,
    accentDeep: TOKENS.ink,
    accentSoft: TOKENS.sunshine300,
    border: TOKENS.beigeDeep,
    titleSize: 50,
    visual: 'book',
  },
  {
    filename: 'benefits-og-image.webp',
    label: 'BENEFITS',
    title: '육아 혜택·지원금',
    description:
      '부모급여, 아동수당, 지역 혜택과 절약 가이드를\n공식 출처 기준으로 확인하세요.',
    footerPath: 'zento.kr/benefits',
    background: TOKENS.creamSoft,
    cardBg: TOKENS.canvas,
    panel: TOKENS.cream,
    badgeBg: TOKENS.primaryDeep,
    badgeText: TOKENS.onPrimary,
    accent: TOKENS.primary,
    accentDeep: TOKENS.primaryDeep,
    accentSoft: TOKENS.sunshine300,
    border: TOKENS.beigeDeep,
    titleSize: 54,
    visual: 'benefit',
  },
  {
    filename: 'about-og-image.webp',
    label: 'ABOUT ZENTO',
    title: 'Zento 소개',
    description:
      '매매 준비·주담대 금리·입주/이사 준비를\n어떤 기준과 공식 출처로 정리하는지 안내합니다.',
    footerPath: 'zento.kr/about',
    background: TOKENS.surface,
    cardBg: TOKENS.canvas,
    panel: TOKENS.creamSoft,
    badgeBg: TOKENS.ink,
    badgeText: TOKENS.onPrimary,
    accent: TOKENS.primary,
    accentDeep: TOKENS.primaryDeep,
    accentSoft: TOKENS.creamDeeper,
    border: TOKENS.hairline,
    titleSize: 56,
    visual: 'editorial',
  },
  {
    filename: 'faq-og-image.webp',
    label: 'FAQ',
    title: '자주 묻는 질문',
    description:
      '계산기 사용법, 금리 기준일과 출처,\n입주·이사 플래너 저장 방식과 면책 안내를 확인하세요.',
    footerPath: 'zento.kr/faq',
    background: TOKENS.footerCream,
    cardBg: TOKENS.canvas,
    panel: TOKENS.creamSoft,
    badgeBg: TOKENS.creamDeeper,
    badgeText: TOKENS.ink,
    accent: TOKENS.primaryDeep,
    accentDeep: TOKENS.sunshine900,
    accentSoft: TOKENS.sunshine300,
    border: TOKENS.beigeDeep,
    titleSize: 56,
    visual: 'faq',
  },
  {
    filename: 'apartments-og-image.webp',
    label: 'APARTMENTS',
    title: '아파트 단지 탐색\n실거래가·매수 자금 계산',
    description:
      '전용면적별 최근 12개월 실거래가·관리비·주변시설과\n취득세·중개보수·필요 현금을 한 화면에서 확인하세요.',
    footerPath: 'zento.kr/home-buying/apartments',
    background: TOKENS.creamSoft,
    cardBg: TOKENS.canvas,
    panel: TOKENS.cream,
    badgeBg: TOKENS.primaryDeep,
    badgeText: TOKENS.onPrimary,
    accent: TOKENS.primary,
    accentDeep: TOKENS.primaryDeep,
    accentSoft: TOKENS.sunshine300,
    border: TOKENS.beigeDeep,
    titleSize: 45,
    visual: 'apartments',
  },
  {
    filename: 'apartments-report-og-image.webp',
    label: 'PURCHASE REPORT',
    title: '매수 자금 리포트\n현금 일정·대출 한도·월 여유',
    description:
      '보유 현금과 연소득 기준으로 잔금 부족액, LTV·DSR 한도,\n금리 상승 시나리오까지 브라우저 안에서 분석합니다.',
    footerPath: 'zento.kr/home-buying/apartments/report',
    background: TOKENS.surface,
    cardBg: TOKENS.canvas,
    panel: TOKENS.creamSoft,
    badgeBg: TOKENS.ink,
    badgeText: TOKENS.onPrimary,
    accent: TOKENS.primary,
    accentDeep: TOKENS.primaryDeep,
    accentSoft: TOKENS.sunshine300,
    border: TOKENS.hairline,
    titleSize: 45,
    visual: 'purchase-report',
  },
];

function createElement(type, props, ...children) {
  return React.createElement(type, props, ...children);
}

function box(style, ...children) {
  return createElement(
    'div',
    {
      style: {
        display: 'flex',
        ...style,
      },
    },
    ...children
  );
}

function Visual({ page }) {
  if (page.visual === 'home') {
    return box(
      {
        position: 'relative',
        width: '100%',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'center',
      },
      // 집 지붕 + 본체 카드
      box(
        {
          position: 'relative',
          width: 268,
          height: 280,
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'flex-end',
        },
        // 지붕 삼각 프레임 (둥근 사각형 회전 조합)
        box({
          position: 'absolute',
          top: 22,
          width: 176,
          height: 176,
          borderRadius: 24,
          backgroundColor: page.accent,
          border: `3px solid ${TOKENS.ink}`,
          transform: 'rotate(45deg)',
        }),
        // 굴뚝 포인트
        box({
          position: 'absolute',
          top: 16,
          right: 54,
          width: 28,
          height: 54,
          borderRadius: 8,
          backgroundColor: TOKENS.creamDeeper,
          border: `3px solid ${TOKENS.ink}`,
        }),
        // 본체 카드
        box(
          {
            position: 'relative',
            width: 236,
            height: 176,
            borderRadius: 22,
            backgroundColor: TOKENS.canvas,
            border: `3px solid ${TOKENS.ink}`,
            padding: 24,
            flexDirection: 'column',
            justifyContent: 'space-between',
          },
          box(
            {
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
            },
            box({
              width: 72,
              height: 14,
              borderRadius: 999,
              backgroundColor: page.accent,
            }),
            box({
              width: 34,
              height: 14,
              borderRadius: 999,
              backgroundColor: TOKENS.creamDeeper,
            })
          ),
          // 3단계 진행 바
          box(
            {
              flexDirection: 'column',
              gap: 12,
              width: '100%',
            },
            box(
              { alignItems: 'center', gap: 10 },
              box({
                width: 18,
                height: 18,
                borderRadius: 999,
                backgroundColor: TOKENS.primaryDeep,
              }),
              box({
                flex: 1,
                height: 12,
                borderRadius: 999,
                backgroundColor: TOKENS.hairline,
              })
            ),
            box(
              { alignItems: 'center', gap: 10 },
              box({
                width: 18,
                height: 18,
                borderRadius: 999,
                backgroundColor: TOKENS.sunshine500,
              }),
              box({
                width: 120,
                height: 12,
                borderRadius: 999,
                backgroundColor: TOKENS.hairline,
              })
            ),
            box(
              { alignItems: 'center', gap: 10 },
              box({
                width: 18,
                height: 18,
                borderRadius: 999,
                backgroundColor: TOKENS.ink,
              }),
              box({
                width: 92,
                height: 12,
                borderRadius: 999,
                backgroundColor: TOKENS.hairline,
              })
            )
          )
        )
      )
    );
  }

  if (page.visual === 'floorplan') {
    return box(
      {
        position: 'relative',
        width: '100%',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'center',
      },
      box(
        {
          flexDirection: 'column',
          gap: 16,
          width: 274,
          padding: 22,
          borderRadius: 24,
          backgroundColor: TOKENS.canvas,
          border: `3px solid ${TOKENS.ink}`,
        },
        // 도면 박스
        box(
          {
            width: '100%',
            height: 120,
            borderRadius: 14,
            backgroundColor: TOKENS.creamSoft,
            border: `2px solid ${TOKENS.beigeDeep}`,
            padding: 12,
            gap: 10,
          },
          box({
            flex: 1,
            height: '100%',
            borderRadius: 10,
            backgroundColor: TOKENS.cream,
            border: `2px solid ${TOKENS.beigeDeep}`,
          }),
          box(
            {
              width: 82,
              flexDirection: 'column',
              gap: 10,
            },
            box({
              flex: 1,
              borderRadius: 10,
              backgroundColor: TOKENS.sunshine300,
              border: `2px solid ${TOKENS.primaryDeep}`,
            }),
            box({
              height: 32,
              borderRadius: 8,
              backgroundColor: TOKENS.primary,
            })
          )
        ),
        // 3단계 스텝 카드
        ...[
          { tag: '1', label: '면적 환산', active: true },
          { tag: '2', label: '필요 현금', active: false },
          { tag: '3', label: '월 상환액', active: false },
        ].map(step =>
          box(
            {
              key: step.tag,
              alignItems: 'center',
              gap: 12,
              padding: '10px 14px',
              borderRadius: 12,
              backgroundColor: step.active ? TOKENS.cream : TOKENS.surface,
              border: `1.5px solid ${step.active ? TOKENS.primaryDeep : TOKENS.hairline}`,
            },
            box(
              {
                width: 28,
                height: 28,
                borderRadius: 999,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: step.active ? TOKENS.primaryDeep : TOKENS.ink,
                color: TOKENS.onPrimary,
                fontSize: 15,
                fontWeight: 700,
              },
              step.tag
            ),
            box(
              {
                fontSize: 17,
                fontWeight: 700,
                color: TOKENS.ink,
              },
              step.label
            )
          )
        )
      )
    );
  }

  if (page.visual === 'rates') {
    const bars = [
      { height: 96, color: TOKENS.creamDeeper, label: 'A' },
      { height: 138, color: TOKENS.sunshine500, label: 'B' },
      { height: 84, color: TOKENS.primary, label: 'C' },
      { height: 154, color: TOKENS.primaryDeep, label: 'D' },
    ];
    return box(
      {
        position: 'relative',
        width: '100%',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'center',
      },
      box(
        {
          flexDirection: 'column',
          justifyContent: 'space-between',
          width: 274,
          height: 296,
          padding: 24,
          borderRadius: 24,
          backgroundColor: TOKENS.canvas,
          border: `3px solid ${TOKENS.ink}`,
        },
        box(
          {
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
          },
          box(
            {
              padding: '6px 14px',
              borderRadius: 999,
              backgroundColor: TOKENS.cream,
              border: `1.5px solid ${TOKENS.beigeDeep}`,
              color: TOKENS.ink,
              fontSize: 16,
              fontWeight: 700,
            },
            '연 % 공시'
          ),
          box({
            width: 14,
            height: 14,
            borderRadius: 999,
            backgroundColor: TOKENS.primary,
          })
        ),
        box(
          {
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: 14,
            height: 172,
            paddingTop: 12,
            borderBottom: `2px solid ${TOKENS.hairline}`,
          },
          ...bars.map(bar =>
            box(
              {
                key: bar.label,
                flex: 1,
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'flex-end',
                height: '100%',
              },
              box({
                width: '100%',
                height: bar.height,
                borderRadius: '10px 10px 4px 4px',
                backgroundColor: bar.color,
                border: `2px solid ${TOKENS.ink}`,
              })
            )
          )
        ),
        box(
          {
            justifyContent: 'space-between',
            width: '100%',
          },
          box({
            width: 84,
            height: 10,
            borderRadius: 999,
            backgroundColor: TOKENS.ink,
          }),
          box({
            width: 58,
            height: 10,
            borderRadius: 999,
            backgroundColor: TOKENS.beigeDeep,
          })
        )
      )
    );
  }

  if (page.visual === 'checklist') {
    const steps = [
      { num: '01', done: true, width: 140 },
      { num: '02', done: true, width: 118 },
      { num: '03', done: false, width: 148 },
      { num: '04', done: false, width: 106 },
    ];
    return box(
      {
        width: '100%',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'center',
      },
      box(
        {
          flexDirection: 'column',
          gap: 14,
          width: 274,
          padding: 24,
          borderRadius: 24,
          backgroundColor: TOKENS.canvas,
          border: `3px solid ${TOKENS.ink}`,
        },
        ...steps.map(step =>
          box(
            {
              key: step.num,
              alignItems: 'center',
              gap: 14,
              padding: '10px 12px',
              borderRadius: 14,
              backgroundColor: step.done ? TOKENS.creamSoft : TOKENS.surface,
              border: `1.5px solid ${step.done ? TOKENS.beigeDeep : TOKENS.hairline}`,
            },
            box(
              {
                width: 34,
                height: 34,
                borderRadius: 10,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: step.done
                  ? TOKENS.primaryDeep
                  : TOKENS.creamDeeper,
                color: step.done ? TOKENS.onPrimary : TOKENS.ink,
                fontSize: 14,
                fontWeight: 700,
              },
              step.num
            ),
            box({
              width: step.width,
              height: 12,
              borderRadius: 999,
              backgroundColor: step.done ? TOKENS.ink : TOKENS.beigeDeep,
            })
          )
        )
      )
    );
  }

  if (page.visual === 'calculator') {
    const keys = [
      ['7', '8', '9', '÷'],
      ['4', '5', '6', '×'],
      ['1', '2', '3', '-'],
      ['0', '.', '=', '+'],
    ];
    return box(
      {
        width: '100%',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'center',
      },
      box(
        {
          flexDirection: 'column',
          gap: 14,
          width: 246,
          padding: 20,
          borderRadius: 24,
          backgroundColor: TOKENS.canvas,
          border: `3px solid ${TOKENS.ink}`,
        },
        // 디스플레이
        box(
          {
            width: '100%',
            height: 62,
            borderRadius: 14,
            backgroundColor: TOKENS.cream,
            border: `2px solid ${TOKENS.beigeDeep}`,
            alignItems: 'center',
            justifyContent: 'flex-end',
            padding: '0 16px',
            color: TOKENS.ink,
            fontSize: 24,
            fontWeight: 700,
          },
          '3.45%'
        ),
        // 키패드 4x4
        box(
          {
            flexDirection: 'column',
            gap: 8,
            width: '100%',
          },
          ...keys.map((row, rowIdx) =>
            box(
              {
                key: rowIdx,
                gap: 8,
                width: '100%',
              },
              ...row.map(key => {
                const isEq = key === '=';
                const isOp = ['÷', '×', '-', '+'].includes(key);
                return box(
                  {
                    key,
                    flex: 1,
                    height: 38,
                    borderRadius: 10,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: isEq
                      ? TOKENS.primaryDeep
                      : isOp
                        ? TOKENS.creamDeeper
                        : TOKENS.surface,
                    border: `1.5px solid ${isEq ? TOKENS.ink : TOKENS.hairline}`,
                    color: isEq ? TOKENS.onPrimary : TOKENS.ink,
                    fontSize: 16,
                    fontWeight: 700,
                  },
                  key
                );
              })
            )
          )
        )
      )
    );
  }

  if (page.visual === 'book') {
    return box(
      {
        width: '100%',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'center',
      },
      box(
        {
          position: 'relative',
          width: 224,
          height: 276,
          borderRadius: '18px 36px 36px 18px',
          backgroundColor: TOKENS.canvas,
          border: `3px solid ${TOKENS.ink}`,
          overflow: 'hidden',
        },
        box({
          position: 'absolute',
          left: 28,
          top: 0,
          bottom: 0,
          width: 22,
          backgroundColor: page.accent,
        }),
        box(
          {
            flexDirection: 'column',
            gap: 18,
            padding: '44px 28px 44px 72px',
            width: '100%',
          },
          box({
            width: 112,
            height: 18,
            borderRadius: 999,
            backgroundColor: TOKENS.ink,
          }),
          box({
            width: 96,
            height: 12,
            borderRadius: 999,
            backgroundColor: TOKENS.beigeDeep,
          }),
          box({
            width: 108,
            height: 12,
            borderRadius: 999,
            backgroundColor: TOKENS.beigeDeep,
          }),
          box({
            width: 80,
            height: 12,
            borderRadius: 999,
            backgroundColor: TOKENS.hairline,
          }),
          box(
            {
              marginTop: 18,
              padding: '8px 14px',
              borderRadius: 10,
              backgroundColor: TOKENS.cream,
              border: `1.5px solid ${TOKENS.beigeDeep}`,
              color: TOKENS.ink,
              fontSize: 14,
              fontWeight: 700,
              alignSelf: 'flex-start',
            },
            '가이드·비교표'
          )
        )
      )
    );
  }

  if (page.visual === 'benefit') {
    return box(
      {
        width: '100%',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'center',
      },
      box(
        {
          flexDirection: 'column',
          gap: 16,
          width: 266,
          padding: 24,
          borderRadius: 24,
          backgroundColor: TOKENS.canvas,
          border: `3px solid ${TOKENS.ink}`,
        },
        box(
          {
            alignItems: 'center',
            justifyContent: 'space-between',
          },
          box(
            {
              padding: '6px 14px',
              borderRadius: 999,
              backgroundColor: TOKENS.creamDeeper,
              color: TOKENS.ink,
              fontSize: 15,
              fontWeight: 700,
            },
            '공식 출처'
          ),
          box({
            width: 26,
            height: 26,
            borderRadius: 999,
            backgroundColor: TOKENS.primary,
            border: `2px solid ${TOKENS.ink}`,
          })
        ),
        box(
          {
            flexDirection: 'column',
            gap: 10,
            padding: 16,
            borderRadius: 16,
            backgroundColor: TOKENS.cream,
            border: `1.5px solid ${TOKENS.beigeDeep}`,
          },
          box(
            {
              fontSize: 18,
              fontWeight: 700,
              color: TOKENS.ink,
            },
            '부모급여 · 아동수당'
          ),
          box({
            width: 140,
            height: 10,
            borderRadius: 999,
            backgroundColor: TOKENS.primaryDeep,
          })
        ),
        box(
          {
            flexDirection: 'column',
            gap: 10,
            padding: 16,
            borderRadius: 16,
            backgroundColor: TOKENS.surface,
            border: `1.5px solid ${TOKENS.hairline}`,
          },
          box(
            {
              fontSize: 18,
              fontWeight: 700,
              color: TOKENS.ink,
            },
            '지역 육아 지원'
          ),
          box({
            width: 112,
            height: 10,
            borderRadius: 999,
            backgroundColor: TOKENS.beigeDeep,
          })
        )
      )
    );
  }

  if (page.visual === 'editorial') {
    return box(
      {
        width: '100%',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'center',
      },
      box(
        {
          flexDirection: 'column',
          gap: 16,
          width: 268,
          padding: 24,
          borderRadius: 24,
          backgroundColor: TOKENS.canvas,
          border: `3px solid ${TOKENS.ink}`,
        },
        box(
          {
            alignItems: 'center',
            gap: 12,
          },
          createElement('img', {
            src: createBrandMarkDataUri(),
            width: 40,
            height: 40,
            style: { width: 40, height: 40 },
          }),
          box(
            {
              fontSize: 20,
              fontWeight: 700,
              color: TOKENS.ink,
            },
            '기준과 출처'
          )
        ),
        ...[
          { title: '01 매매 준비', tone: TOKENS.cream },
          { title: '02 주담대 금리', tone: TOKENS.creamSoft },
          { title: '03 입주·이사', tone: TOKENS.cream },
        ].map(item =>
          box(
            {
              key: item.title,
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 14px',
              borderRadius: 12,
              backgroundColor: item.tone,
              border: `1.5px solid ${TOKENS.beigeDeep}`,
            },
            box(
              {
                fontSize: 16,
                fontWeight: 700,
                color: TOKENS.ink,
              },
              item.title
            ),
            box({
              width: 10,
              height: 10,
              borderRadius: 999,
              backgroundColor: TOKENS.primaryDeep,
            })
          )
        )
      )
    );
  }

  if (page.visual === 'faq') {
    return box(
      {
        width: '100%',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'center',
      },
      box(
        {
          flexDirection: 'column',
          gap: 16,
          width: 274,
        },
        // Q 카드
        box(
          {
            alignItems: 'center',
            gap: 14,
            padding: 18,
            borderRadius: 20,
            backgroundColor: TOKENS.canvas,
            border: `3px solid ${TOKENS.ink}`,
          },
          box(
            {
              width: 44,
              height: 44,
              borderRadius: 999,
              backgroundColor: TOKENS.primaryDeep,
              color: TOKENS.onPrimary,
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 22,
              fontWeight: 700,
            },
            'Q'
          ),
          box(
            {
              flexDirection: 'column',
              gap: 8,
              flex: 1,
            },
            box({
              width: 150,
              height: 12,
              borderRadius: 999,
              backgroundColor: TOKENS.ink,
            }),
            box({
              width: 112,
              height: 10,
              borderRadius: 999,
              backgroundColor: TOKENS.beigeDeep,
            })
          )
        ),
        // A 카드
        box(
          {
            alignItems: 'center',
            gap: 14,
            padding: 18,
            borderRadius: 20,
            backgroundColor: TOKENS.cream,
            border: `3px solid ${TOKENS.ink}`,
            marginLeft: 20,
          },
          box(
            {
              width: 44,
              height: 44,
              borderRadius: 999,
              backgroundColor: TOKENS.ink,
              color: TOKENS.onPrimary,
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 22,
              fontWeight: 700,
            },
            'A'
          ),
          box(
            {
              flexDirection: 'column',
              gap: 8,
              flex: 1,
            },
            box({
              width: 142,
              height: 12,
              borderRadius: 999,
              backgroundColor: TOKENS.ink,
            }),
            box({
              width: 120,
              height: 10,
              borderRadius: 999,
              backgroundColor: TOKENS.primaryDeep,
            })
          )
        )
      )
    );
  }

  if (page.visual === 'apartments') {
    return box(
      {
        width: '100%',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'center',
      },
      box(
        {
          flexDirection: 'column',
          gap: 14,
          width: 286,
        },
        // 상단 지도 핀 + 실거래가 요약 카드
        box(
          {
            flexDirection: 'column',
            gap: 10,
            padding: 16,
            borderRadius: 20,
            backgroundColor: TOKENS.canvas,
            border: `3px solid ${TOKENS.ink}`,
          },
          box(
            {
              alignItems: 'center',
              justifyContent: 'space-between',
            },
            box(
              {
                alignItems: 'center',
                gap: 8,
              },
              box({
                width: 14,
                height: 14,
                borderRadius: 999,
                backgroundColor: TOKENS.primary,
                border: `2px solid ${TOKENS.ink}`,
              }),
              box({
                width: 112,
                height: 12,
                borderRadius: 999,
                backgroundColor: TOKENS.ink,
              })
            ),
            box(
              {
                padding: '4px 10px',
                borderRadius: 999,
                backgroundColor: TOKENS.cream,
                border: `2px solid ${TOKENS.beigeDeep}`,
                fontSize: 13,
                fontWeight: 700,
                color: TOKENS.primaryDeep,
              },
              '84m²'
            )
          ),
          box({
            width: 170,
            height: 20,
            borderRadius: 8,
            backgroundColor: TOKENS.primaryDeep,
          }),
          // 전용면적 칩 행
          box(
            {
              gap: 8,
            },
            box(
              {
                padding: '4px 10px',
                borderRadius: 10,
                backgroundColor: TOKENS.creamSoft,
                border: `2px solid ${TOKENS.beigeDeep}`,
                fontSize: 12,
                fontWeight: 700,
                color: TOKENS.ink,
              },
              '59m²'
            ),
            box(
              {
                padding: '4px 10px',
                borderRadius: 10,
                backgroundColor: TOKENS.primary,
                fontSize: 12,
                fontWeight: 700,
                color: TOKENS.onPrimary,
              },
              '84m²'
            ),
            box(
              {
                padding: '4px 10px',
                borderRadius: 10,
                backgroundColor: TOKENS.creamSoft,
                border: `2px solid ${TOKENS.beigeDeep}`,
                fontSize: 12,
                fontWeight: 700,
                color: TOKENS.ink,
              },
              '114m²'
            )
          )
        ),
        // 하단 부대비용·필요 현금 요약 바
        box(
          {
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 16px',
            borderRadius: 16,
            backgroundColor: TOKENS.cream,
            border: `3px solid ${TOKENS.ink}`,
          },
          box({
            width: 96,
            height: 12,
            borderRadius: 999,
            backgroundColor: TOKENS.ink,
          }),
          box({
            width: 72,
            height: 14,
            borderRadius: 999,
            backgroundColor: TOKENS.primary,
          })
        )
      )
    );
  }

  if (page.visual === 'purchase-report') {
    return box(
      {
        width: '100%',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'center',
      },
      box(
        {
          flexDirection: 'column',
          gap: 12,
          width: 286,
        },
        // 자금 일정 막대 카드
        box(
          {
            flexDirection: 'column',
            gap: 10,
            padding: 16,
            borderRadius: 20,
            backgroundColor: TOKENS.canvas,
            border: `3px solid ${TOKENS.ink}`,
          },
          box(
            {
              justifyContent: 'space-between',
              alignItems: 'center',
            },
            box({
              width: 96,
              height: 12,
              borderRadius: 999,
              backgroundColor: TOKENS.ink,
            }),
            box({
              width: 56,
              height: 12,
              borderRadius: 999,
              backgroundColor: TOKENS.primary,
            })
          ),
          box(
            {
              gap: 8,
              alignItems: 'flex-end',
              height: 58,
            },
            box({
              flex: 1,
              height: 26,
              borderRadius: 8,
              backgroundColor: TOKENS.sunshine300,
              border: `2px solid ${TOKENS.ink}`,
            }),
            box({
              flex: 1,
              height: 40,
              borderRadius: 8,
              backgroundColor: TOKENS.sunshine500,
              border: `2px solid ${TOKENS.ink}`,
            }),
            box({
              flex: 1,
              height: 54,
              borderRadius: 8,
              backgroundColor: TOKENS.primary,
              border: `2px solid ${TOKENS.ink}`,
            })
          )
        ),
        // 기본 / 보수적 비교 카드
        box(
          {
            gap: 10,
          },
          box(
            {
              flex: 1,
              flexDirection: 'column',
              gap: 8,
              padding: 12,
              borderRadius: 16,
              backgroundColor: TOKENS.creamSoft,
              border: `3px solid ${TOKENS.ink}`,
            },
            box({
              width: 58,
              height: 10,
              borderRadius: 999,
              backgroundColor: TOKENS.slate,
            }),
            box({
              width: 82,
              height: 14,
              borderRadius: 999,
              backgroundColor: TOKENS.ink,
            })
          ),
          box(
            {
              flex: 1,
              flexDirection: 'column',
              gap: 8,
              padding: 12,
              borderRadius: 16,
              backgroundColor: TOKENS.cream,
              border: `3px solid ${TOKENS.ink}`,
            },
            box({
              width: 62,
              height: 10,
              borderRadius: 999,
              backgroundColor: TOKENS.primaryDeep,
            }),
            box({
              width: 84,
              height: 14,
              borderRadius: 999,
              backgroundColor: TOKENS.primaryDeep,
            })
          )
        )
      )
    );
  }

  throw new Error(`Unsupported OG visual: ${page.visual}`);
}

function PageOgImage({ page }) {
  const badgeDotColor =
    page.badgeText === TOKENS.onPrimary ? TOKENS.sunshine500 : page.accent;

  return createElement(
    'div',
    {
      style: {
        width: '100%',
        height: '100%',
        display: 'flex',
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: page.background,
        color: TOKENS.ink,
        fontFamily: 'Noto Sans KR',
        padding: 28,
      },
    },
    // 메인 에디토리얼 카드 프레임 (동적 OG와 동일한 24px 반경·다층 웜 그림자)
    createElement(
      'div',
      {
        style: {
          display: 'flex',
          width: '100%',
          height: '100%',
          borderRadius: 24,
          border: `1.5px solid ${page.border}`,
          backgroundColor: page.cardBg,
          boxShadow:
            '0 1px 2px rgba(33, 23, 18, 0.04), 0 14px 34px -8px rgba(33, 23, 18, 0.08)',
          overflow: 'hidden',
          position: 'relative',
        },
      },
      // 좌측 텍스트 영역
      createElement(
        'div',
        {
          style: {
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            width: 724,
            padding: '42px 42px 34px 48px',
          },
        },
        // 상단 섹션 라벨 배지 (광학 정렬 패딩)
        createElement(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              gap: 14,
            },
          },
          createElement(
            'div',
            {
              style: {
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '7px 18px 7px 14px',
                borderRadius: 999,
                backgroundColor: page.badgeBg,
                color: page.badgeText,
                fontSize: 16,
                fontWeight: 700,
                letterSpacing: '0.05em',
                whiteSpace: 'nowrap',
              },
            },
            createElement('div', {
              style: {
                display: 'flex',
                width: 7,
                height: 7,
                borderRadius: 999,
                backgroundColor: badgeDotColor,
              },
            }),
            page.label
          ),
          createElement(
            'div',
            {
              style: {
                display: 'flex',
                fontSize: 14,
                fontWeight: 700,
                letterSpacing: '0.07em',
                color: TOKENS.slate,
              },
            },
            page.label === 'ZENTO' ? 'HOME · LIVING GUIDE' : 'ZENTO GUIDE'
          )
        ),
        // 중앙 메인 제목 + 악센트 바 + 보조 설명
        createElement(
          'div',
          {
            style: {
              display: 'flex',
              flexDirection: 'column',
              gap: 18,
            },
          },
          createElement(
            'div',
            {
              style: {
                display: 'flex',
                fontSize: page.titleSize,
                lineHeight: 1.18,
                fontWeight: 700,
                color: TOKENS.ink,
                letterSpacing: '-0.03em',
                wordBreak: 'keep-all',
                whiteSpace: 'pre-wrap',
              },
            },
            page.title
          ),
          createElement('div', {
            style: {
              display: 'flex',
              width: 44,
              height: 3.5,
              borderRadius: 999,
              backgroundColor: page.accent,
            },
          }),
          createElement(
            'div',
            {
              style: {
                display: 'flex',
                width: 616,
                fontSize: 22,
                lineHeight: 1.52,
                color: TOKENS.slate,
                letterSpacing: '-0.01em',
                wordBreak: 'keep-all',
                whiteSpace: 'pre-wrap',
              },
            },
            page.description
          )
        ),
        // 하단 구조적 도메인 푸터
        createElement(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: 20,
              borderTop: `1px solid ${TOKENS.hairline}`,
            },
          },
          createElement(
            'div',
            {
              style: {
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                color: TOKENS.slate,
                fontSize: 18,
                fontWeight: 700,
                letterSpacing: '-0.01em',
              },
            },
            createElement('div', {
              style: {
                display: 'flex',
                width: 10,
                height: 10,
                borderRadius: 999,
                backgroundColor: page.accent,
              },
            }),
            page.footerPath
          )
        )
      ),
      // 우측 그래픽 패널 + ZENTO 워드마크
      createElement(
        'div',
        {
          style: {
            display: 'flex',
            flex: 1,
            flexDirection: 'column',
            position: 'relative',
            backgroundColor: page.panel,
            borderLeft: `1.5px solid ${page.border}`,
          },
        },
        // 우측 상단 브랜드 워드마크
        createElement(
          'div',
          {
            style: {
              position: 'absolute',
              top: 28,
              right: 28,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              zIndex: 2,
            },
          },
          createElement('img', {
            src: createBrandMarkDataUri(),
            width: 32,
            height: 32,
            style: { width: 32, height: 32 },
          }),
          createElement(
            'div',
            {
              style: {
                display: 'flex',
                fontSize: 23,
                fontWeight: 700,
                color: TOKENS.ink,
              },
            },
            'Zento'
          )
        ),
        // 은은한 크림 배경 카드
        createElement('div', {
          style: {
            position: 'absolute',
            display: 'flex',
            width: 310,
            height: 310,
            left: 52,
            top: 132,
            borderRadius: 34,
            backgroundColor: page.accentSoft,
            opacity: 0.42,
            transform: 'rotate(6deg)',
          },
        }),
        createElement(
          'div',
          {
            style: {
              display: 'flex',
              flex: 1,
              paddingTop: 40,
            },
          },
          createElement(Visual, { page })
        )
      )
    )
  );
}

async function loadFonts() {
  const [regular, bold] = await Promise.all([
    readFile(regularFontPath),
    readFile(boldFontPath),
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

async function renderPage(page, fonts) {
  const response = new ImageResponse(createElement(PageOgImage, { page }), {
    width: WIDTH,
    height: HEIGHT,
    format: 'webp',
    fonts,
  });
  const buffer = Buffer.from(await response.arrayBuffer());
  const outputPath = path.join(OUTPUT_DIR, page.filename);

  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, buffer);
  return outputPath;
}

await mkdir(OUTPUT_DIR, { recursive: true });

const fonts = await loadFonts();
const outputPaths = [];

for (const page of pages) {
  outputPaths.push(await renderPage(page, fonts));
}

console.log(outputPaths.join('\n'));
