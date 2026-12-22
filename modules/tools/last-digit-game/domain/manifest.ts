import type { ToolManifest } from '../../../../shared/contracts/tool-manifest.ts';

export const LAST_DIGIT_GAME_MANIFEST = {
  id: 'last-digit-game',
  name: '랜덤 스톱워치 게임',
  seoTitle: '랜덤 스톱워치 게임 – 초 끝자리 점수 대결 무료 온라인 내기 게임',
  shortName: '랜덤 스톱워치 게임',
  breadcrumbLabel: '랜덤 스톱워치 게임',
  publishedAt: '2026-03-20',
  updatedAt: '2026-12-22',
  description:
    '최대 15명 참가자의 초 끝자리 점수 기반 경쟁형 스톱워치 게임입니다. Start/Stop으로 각 사용자의 1회차와 2회차 시간을 기록해 실시간 랭킹을 확인하세요.',
  keywords: [
    '랜덤 스톱워치 게임',
    '초 끝자리 게임',
    '온라인 내기 게임',
    '실시간 랭킹 타이머',
    '반응속도 스톱워치',
    '멀티플레이 내기 게임',
    '모임 랜덤 게임',
    '점수 경쟁 게임',
  ],
  category: 'other',
  badge: 'NEW',
  color: 'from-sunshine-800 to-primary-deep',
  icon: 'Timer',
  homeFeatured: {
    hotRank: 2,
  },
  features: [
    '최대 15명 참가자 지원',
    '각 사용자 2회 기록 후 점수 자동 계산',
    '실시간 랭킹 정렬과 완료 순위 반영',
    '중복 클릭 방지와 미완료 모달 차단',
    '결과 모달 자동 오픈과 우승 강조',
  ],
  useCases: [
    '반응속도 게임',
    '팀 단위 짧은 대결',
    '이벤트 타임트래커',
    '브레이크 타임 재미 도구',
  ],
  howTo: [
    {
      name: '참가자 등록',
      text: '참가자 수를 1~15명 범위에서 선택하고 참가자 생성을 눌러 대기열을 구성합니다.',
    },
    {
      name: '1회차 시작',
      text: '현재 사용자 타이머를 시작하고 Stop으로 첫 번째 기록을 저장합니다.',
    },
    {
      name: '2회차 시작',
      text: '1회차 완료 후 Start를 눌러 두 번째 기록을 저장하세요.',
    },
    {
      name: '실시간 순위 확인',
      text: '각 사용자 기록과 점수가 갱신될 때마다 랭킹 순위를 실시간으로 확인합니다.',
    },
    {
      name: '결과 확인',
      text: '모든 사용자가 2회 기록을 마치면 결과 모달에서 최종 순위와 점수를 확인합니다.',
    },
  ],
  applicationCategory: 'UtilityApplication',
  estimatedTime: 'PT2M',
  tools: ['웹 브라우저'],
  relatedTools: ['lotto'],
} satisfies ToolManifest;
