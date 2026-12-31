import type { Metadata } from 'next';
import Link from 'next/link';
import type { ComponentType } from 'react';
import {
  ArrowRightIcon,
  BlocksIcon,
  CpuIcon,
  FileTextIcon,
  LightbulbIcon,
  ShieldCheckIcon,
} from 'lucide-react';
import { Card } from '@/shared/ui/card';
import { Button } from '@/shared/ui/button';
import { Badge } from '@/shared/ui/badge';
import { pageContainerClassName } from '@/shared/ui/page-container';
import { PaperPageShell } from '@/shared/ui/paper-page-shell';
import { Breadcrumb, JsonLdMultiple } from '@/components/seo';
import {
  SITE_CONFIG,
  generateMetadata as createMetadata,
  createPageStructuredData,
} from '@/lib/seo';
import { createAboutMetadataInput } from '@/lib/seo/site-section-seo';

interface AboutSection {
  title: string;
  description: string;
  details: string[];
}

interface FlowStep {
  number: number;
  title: string;
  description: string;
}

interface Highlight {
  icon: ComponentType<{ className?: string }>;
  title: string;
  description: string;
}

const HIGH_LEVEL_SECTIONS: AboutSection[] = [
  {
    title: '무엇을 제공하나요?',
    description:
      'Zento는 집을 사고 옮기는 과정에서 드는 돈과 할 일을 순서대로 정리하는 주거·생활비 사이트입니다.',
    details: [
      '매매 준비에서는 평수(면적) 환산, 필요한 현금, 대출 월 상환액을 차례로 계산합니다.',
      '주택담보대출 금리에서는 은행별 주택담보대출·전세자금대출 공시 최저·최고금리를 공시월·출처와 함께 보여줍니다.',
      '입주·이사 준비에서는 잔금, 납부 내역, 인테리어·이사 일정과 할 일을 정리하고 인쇄할 수 있습니다.',
    ],
  },
  {
    title: '어떤 상황에 유용한가요?',
    description:
      '검색 결과를 많이 읽어도 얼마가 필요하고 무엇부터 해야 하는지 결론이 잘 안 나는 순간에 쓰기 좋습니다.',
    details: [
      '계약 전에 평수와 취득세·중개보수까지 포함한 필요한 현금을 미리 맞춰 보고 싶을 때',
      '대출 금리 흐름과 매달 갚을 금액을 함께 확인하고 싶을 때',
      '잔금일과 이사일 사이의 납부·일정·할 일을 한곳에 모아 두고 싶을 때',
    ],
  },
  {
    title: '어떻게 신뢰를 쌓나요?',
    description:
      '단순 요약보다 출처, 기준일, 적용 조건을 함께 보여줘서 오해를 줄이는 방식으로 운영합니다.',
    details: [
      '공식 기관·공개 자료를 우선 출처로 삼고, 금리처럼 바뀌는 정보는 기준일과 갱신 상태를 함께 표시합니다.',
      '계산 결과는 참고용 추정치이며, 실제 대출·세금은 금융회사와 관할 기관에서 다시 확인하도록 안내합니다.',
      '공통 FAQ와 도구별 FAQ를 나눠 사용법과 주의사항을 빠르게 확인할 수 있게 구성합니다.',
    ],
  },
];

const GUIDE_STEPS: FlowStep[] = [
  {
    number: 1,
    title: '계약 전',
    description:
      '평수와 필요한 현금, 월 상환액을 계산해 감당할 수 있는 범위를 먼저 맞춥니다.',
  },
  {
    number: 2,
    title: '대출·잔금',
    description:
      '금리 흐름과 은행별 공시 금리를 확인하고, 잔금과 실행일 납부 내역을 정리합니다.',
  },
  {
    number: 3,
    title: '이사 전후',
    description:
      '인테리어·이사 일정과 할 일을 기록하고, 필요한 내용을 인쇄해 챙깁니다.',
  },
];

const STATS_HIGHLIGHTS: Highlight[] = [
  {
    icon: BlocksIcon,
    title: '계산·금리·준비 연결',
    description:
      '면적과 비용 계산에서 끝나지 않고 금리 확인, 잔금·이사 준비까지 한 흐름으로 이어집니다.',
  },
  {
    icon: CpuIcon,
    title: '순서 중심 설계',
    description:
      '계약 전 → 대출·잔금 → 이사 전후처럼 실제로 일이 일어나는 순서대로 화면을 배치합니다.',
  },
  {
    icon: LightbulbIcon,
    title: '비교표와 체크리스트',
    description:
      '숫자와 선택 기준을 함께 보여줘서 결론을 내리기 쉽게 돕습니다.',
  },
  {
    icon: ShieldCheckIcon,
    title: '출처와 기준일 표시',
    description:
      '주의사항, 적용 조건, 자료 기준일을 함께 적어 오해가 생길 여지를 줄입니다.',
  },
];

const QUICK_LINKS: Array<{
  label: string;
  href: string;
  externalDocument?: boolean;
}> = [
  { label: '매매 비용', href: '/home-buying' },
  {
    label: '아파트 단지 탐색',
    href: '/home-buying/apartments',
    externalDocument: true,
  },
  {
    label: '매수 자금 리포트',
    href: '/home-buying/apartments/report',
    externalDocument: true,
  },
  { label: '주택담보대출 금리', href: '/mortgage-rates' },
  { label: '입주·이사 준비', href: '/moving' },
  { label: '생활·육아·주거 혜택', href: '/benefits' },
  {
    label: '살 수 있는 집값 계산기',
    href: '/tools/affordable-home-price-calculator',
  },
  { label: '평수 계산기', href: '/tools/pyeong-calculator' },
  {
    label: '주택 구입 비용 계산기',
    href: '/tools/home-buying-funds-calculator',
  },
  { label: '취득세 계산기', href: '/tools/acquisition-tax-calculator' },
  { label: '중개보수 계산기', href: '/tools/brokerage-fee-calculator' },
  { label: '주담대 한도 계산기', href: '/tools/mortgage-limit-calculator' },
  { label: 'DSR 계산기', href: '/tools/dsr-calculator' },
  { label: '대출 계산기', href: '/tools/loan-calculator' },
  { label: '전월세 전환 계산기', href: '/tools/rent-conversion-calculator' },
  { label: '청약가점 계산기', href: '/tools/subscription-score-calculator' },
  { label: '증여세 계산기', href: '/tools/gift-tax-calculator' },
  { label: '전체 도구 보기', href: '/tools' },
  { label: '블로그 실전 가이드', href: '/blog' },
];

export const metadata: Metadata = createMetadata(
  createAboutMetadataInput(SITE_CONFIG.url)
);

function AboutCard({ section }: { section: AboutSection }) {
  return (
    <Card className="space-y-3 p-6">
      <h2 className="text-xl font-semibold text-foreground">{section.title}</h2>
      <p className="text-muted-foreground leading-relaxed">
        {section.description}
      </p>
      <ul className="space-y-2 text-sm text-muted-foreground">
        {section.details.map(detail => (
          <li key={detail} className="flex items-start gap-2">
            <span className="mt-1 inline-block h-1.5 w-1.5 rounded-full bg-primary" />
            <span>{detail}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export default function AboutPage() {
  const { webPage, breadcrumb } = createPageStructuredData({
    name: 'Zento 소개',
    path: '/about',
    description:
      'Zento는 면적·비용 계산, 주택담보대출 금리 정보, 잔금·이사 준비를 순서대로 정리하는 주거·생활비 사이트입니다.',
    breadcrumbs: [{ name: '홈', url: '/' }, { name: '소개' }],
  });

  return (
    <>
      <JsonLdMultiple data={[webPage, breadcrumb]} />

      <PaperPageShell variant="calm" className="pt-10 md:pt-24 xl:pt-32">
        <header className="border-b border-hairline-soft bg-card/80">
          <div className={pageContainerClassName('wide', 'space-y-4 py-10')}>
            <Badge variant="secondary">Zento Overview</Badge>
            <h1 className="text-3xl font-bold text-foreground sm:text-4xl">
              Zento에 대해
            </h1>
            <p className="max-w-3xl text-base leading-relaxed text-muted-foreground">
              Zento는 집을 사고 옮길 때 드는 돈과 할 일을 순서대로 정리한
              주거·생활비 사이트입니다. 매매 준비, 주택담보대출 금리, 입주·이사
              준비를 세 축으로 두고, 블로그 가이드와 계산 도구가 각 단계의
              판단을 돕습니다.
            </p>
            <Breadcrumb items={[{ name: '소개' }]} />
          </div>
        </header>

        <div className={pageContainerClassName('wide', 'space-y-8 py-10')}>
          <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {STATS_HIGHLIGHTS.map(item => {
              const Icon = item.icon;

              return (
                <Card
                  key={item.title}
                  className="border border-border/70 p-5 transition-shadow hover:shadow-md"
                >
                  <div className="inline-flex items-center gap-2 text-primary-text">
                    <Icon className="h-4 w-4" />
                    <h2 className="font-semibold">{item.title}</h2>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </Card>
              );
            })}
          </section>

          <section className="space-y-4">
            <h2 className="text-2xl font-semibold text-foreground">
              Zento 핵심 소개
            </h2>
            <div className="grid gap-5 md:grid-cols-3">
              {HIGH_LEVEL_SECTIONS.map(section => (
                <AboutCard key={section.title} section={section} />
              ))}
            </div>
          </section>

          <section className="grid gap-5 md:grid-cols-[1fr_1fr]">
            <Card className="p-6">
              <h2 className="text-xl font-semibold">일반 이용 흐름</h2>
              <ol className="mt-4 space-y-3">
                {GUIDE_STEPS.map(step => (
                  <li
                    key={step.number}
                    className="rounded-lg border border-border/70 p-3"
                  >
                    <p className="text-sm font-semibold text-foreground">
                      {step.number}. {step.title}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {step.description}
                    </p>
                  </li>
                ))}
              </ol>
            </Card>

            <Card className="border-primary/20 bg-gradient-to-br from-primary/10 via-card to-card p-6">
              <h2 className="text-xl font-semibold">한눈에 보는 안내</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                계약 전에는 계산, 대출·잔금 단계에서는 금리와 납부 내역, 이사
                전후에는 일정과 할 일을 확인합니다.
              </p>
              <div className="mt-4 space-y-2">
                <p className="text-sm font-medium text-foreground">핵심 경로</p>
                <div className="flex flex-wrap gap-2 text-sm">
                  <span className="rounded-full border border-border px-3 py-1 text-muted-foreground">
                    매매 준비
                  </span>
                  <span className="rounded-full border border-border px-3 py-1 text-muted-foreground">
                    주담대 금리
                  </span>
                  <span className="rounded-full border border-border px-3 py-1 text-muted-foreground">
                    입주·이사 준비
                  </span>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-3">
                <Button asChild>
                  <Link
                    href="/home-buying"
                    className="inline-flex items-center"
                  >
                    매매 비용 계산하기
                    <ArrowRightIcon className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/faq" className="inline-flex items-center">
                    FAQ 확인하기
                    <FileTextIcon className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </Card>
          </section>

          <Card className="p-6">
            <h2 className="text-xl font-semibold">자주 가는 바로가기</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              원하는 기능으로 이동해 바로 시작하세요.
            </p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {QUICK_LINKS.map(link =>
                link.externalDocument ? (
                  /* 다중 루트 레이아웃 스크립트 격리를 위한 전체 문서 이동 */
                  <a
                    key={link.href}
                    href={link.href}
                    className="text-primary-text underline-offset-4 hover:underline"
                  >
                    {link.label}
                  </a>
                ) : (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="text-primary-text underline-offset-4 hover:underline"
                  >
                    {link.label}
                  </Link>
                )
              )}
            </div>
          </Card>
        </div>
      </PaperPageShell>
    </>
  );
}
