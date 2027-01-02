import type { ToolManifest } from '../../../../shared/contracts/tool-manifest.ts';
import { DOLL_IDS } from './dolls.ts';
import { MACHINES } from './machines.ts';

const machines = Object.values(MACHINES);
const dollCounts = machines.flatMap(machine => machine.dollCounts);

export const CLAW_MACHINE_GAME_MANIFEST = {
  id: 'claw-machine-game',
  name: '인형뽑기 게임',
  seoTitle: `인형뽑기 게임 무료 - 설치 없이 3D 기계 ${machines.length}대로 뽑기 연습`,
  shortName: '인형뽑기',
  breadcrumbLabel: '인형뽑기 게임',
  publishedAt: '2026-12-29',
  updatedAt: '2027-01-02',
  description: `조이스틱으로 집게를 직접 움직이는 무료 3D 인형뽑기 게임입니다. 설치와 가입 없이 휴대폰과 PC에서 바로 하고, 뽑기 기계 ${machines.length}대에서 인형 ${DOLL_IDS.length}종을 모을 수 있습니다. 놓치면 이유를 알려 주어 연습하기 좋습니다.`,
  keywords: [
    '인형뽑기 게임',
    '무료 인형뽑기 게임',
    '인형뽑기 게임 사이트',
    '인형뽑기 연습',
    '인형뽑기 시뮬레이터',
    '3D 인형뽑기',
    '온라인 크레인 게임',
  ],
  category: 'other',
  badge: '베타',
  icon: 'Gamepad2',
  ogImage: '/images/claw-machine-game/shop-inside.webp',
  features: [
    '설치와 가입 없이 브라우저에서 바로 시작',
    '확률 대신 물리 계산으로 정해지는 결과',
    `알파벳, 가나다, 숫자, 간식, 탈것처럼 테마가 다른 뽑기 기계 ${machines.length}대를 가게에서 골라 하기`,
    `인형 개수 ${Math.min(...dollCounts)}개부터 ${Math.max(...dollCounts)}개, 난이도 세 가지 설정`,
    `뽑은 인형 ${DOLL_IDS.length}종을 채우는 진열장`,
    '앞, 옆, 위로 시점을 바꿔 가며 조준',
    '놓친 이유와 다음에 바꿀 점 안내',
  ],
  howTo: [
    {
      name: '기계 고르기',
      text: `문을 열고 가게에 들어가면 테마가 다른 기계 ${machines.length}대가 있습니다. 옆으로 밀어 둘러보고 마음에 드는 기계를 누릅니다. 하다가 가게로 돌아와도 기계에 남은 인형은 그대로입니다. 인형 개수와 난이도는 설정에서 바꿉니다. 난이도가 높을수록 집게가 많이 흔들리니 처음이라면 쉬움부터 해 보세요.`,
    },
    {
      name: '동전 넣기',
      text: '동전을 1개, 3개, 5개 중에서 골라 넣으면 기계에 불이 켜지고 20초를 셉니다. 넣은 개수만큼 이어서 할 수 있습니다.',
    },
    {
      name: '집게 옮기기',
      text: '막대로 집게를 옮기고, 옆이나 위에서 보며 바닥의 고리를 인형 가운데에 맞춥니다.',
    },
    {
      name: '집게 돌리기',
      text: '발 세 개가 인형 사이의 빈틈으로 들어가도록 집게를 돌립니다.',
    },
    {
      name: '내리기',
      text: '내리기를 누르면 집게가 내려갑니다. 한 번 더 누르면 그 높이에서 멈추고 잡습니다.',
    },
    {
      name: '인형 꺼내기',
      text: '뽑은 인형은 기계 아래의 문으로 나옵니다. 인형이나 인형 꺼내기 버튼을 누르면 문이 열리고 인형이 바구니에 담깁니다.',
    },
    {
      name: '흔들어 뽑기',
      text: '막대를 좌우나 앞뒤로 빠르게 번갈아 밀면 집게가 흔들립니다. 그때 내리면 집게가 기운 채 내려가 똑바로는 닿기 어려운 인형을 노릴 수 있습니다.',
    },
  ],
  faq: [
    {
      question: '무료인가요?',
      answer:
        '네. 처음에 게임 동전 15개를 드립니다. 다 쓰면 처음 한 번은 바로 3개를 받고, 그다음부터는 2분마다 3개를 받습니다. 퀘스트를 깨도 동전이 들어옵니다. 동전을 돈으로 사거나 돈으로 바꿀 수 없습니다.',
    },
    {
      question: '퀘스트는 어떻게 하나요?',
      answer:
        '퀘스트 버튼을 누르면 빙고판이 나옵니다. 칸에 적힌 기계에서 적힌 수만큼 인형을 뽑아 가로 한 줄을 채우면 동전 8개, 10개, 15개를 받습니다. 세 줄을 모두 채우면 새 빙고판이 나오고, 하지 않아도 게임에는 지장이 없습니다.',
    },
    {
      question: '성공 확률이 정해져 있나요?',
      answer:
        '아니요. 몇 판에 한 번 성공하게 하는 장치가 없습니다. 집게발과 인형이 부딪히고 미끄러지는 것을 매 순간 계산해서 결과가 나옵니다.',
    },
    {
      question: '잡았는데 왜 떨어지나요?',
      answer:
        '무게의 가운데에서 벗어난 곳을 잡으면 인형이 기울며 미끄러집니다. 발 하나만 걸렸거나 옆 인형에 막혔을 때도 떨어집니다. 놓칠 때마다 이유를 화면에 알려 드립니다.',
    },
    {
      question: '실제 인형뽑기 연습이 되나요?',
      answer:
        '앞뒤 거리를 맞추고 발이 들어갈 틈을 찾는 연습은 됩니다. 하지만 실제 기계는 집게 힘과 움직임이 저마다 달라서, 여기서 잘 뽑는다고 실제로도 같은 만큼 뽑히지는 않습니다.',
    },
    {
      question: '휴대폰에서도 되나요?',
      answer:
        '네. 3D 화면을 지원하는 최신 브라우저라면 휴대폰과 컴퓨터에서 모두 할 수 있습니다. 컴퓨터에서는 방향키로 옮기고, Q와 E로 돌리고, 스페이스로 내립니다.',
    },
    {
      question: '실제 인형을 받을 수 있나요?',
      answer: '아니요. 화면 속에서만 뽑는 게임이고 경품을 드리지 않습니다.',
    },
    {
      question: '기록이 저장되나요?',
      answer:
        '네. 동전과 진열장, 퀘스트 진행은 쓰고 있는 브라우저에 저장되어 다시 와도 이어집니다. 다른 기기로는 옮겨지지 않고, 방문 기록을 지우면 함께 사라집니다. 바구니는 페이지를 나가면 비워집니다.',
    },
  ],
  applicationCategory: 'GameApplication',
  estimatedTime: 'PT1M',
  tools: ['웹 브라우저'],
  relatedTools: ['lotto', 'last-digit-game'],
} satisfies ToolManifest;
