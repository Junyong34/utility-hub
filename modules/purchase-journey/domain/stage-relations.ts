/**
 * 단계마다 먼저 맞출 일과 다음으로 이어지는 일.
 *
 * 기한과 법 규정은 2026-12-31 국가법령정보센터 원문으로 확인했다.
 * - 증여세 신고 3개월: 「상속세 및 증여세법」 제68조제1항
 * - 토지거래허가: 「부동산 거래신고 등에 관한 법률」 제11조제1항
 * - 거래신고 30일과 중개사의 신고 의무: 같은 법 제3조제1항·제3항
 * - 계약금 포기에 따른 해제: 「민법」 제565조제1항
 * - 중개보수 지급일: 「공인중개사법 시행령」 제27조의2
 * - 근저당 말소·이전등기와 잔금의 동시이행: 대법원 1991. 11. 26. 선고 91다23103 판결
 * - 취득세 60일과 등기 신청 전 납부: 「지방세법」 제20조제1항·제4항
 * - 소유권 이전등기 60일: 「부동산등기 특별조치법」 제2조제1항제1호
 * - 전입신고 14일과 과태료: 「주민등록법」 제16조제1항, 제40조제4항
 * - 보유세 기준일: 「지방세법」 제114조, 「종합부동산세법」 제3조
 * - 중도상환수수료 3년: 「금융소비자 보호에 관한 법률」 제20조제1항제4호나목
 * 그 밖의 순서와 조언은 일반적인 거래 관행이다.
 */
import type { ToolId } from '../../tools/catalog/public.ts';
import type { JourneyStageId } from './journey.ts';

export interface RelationTool {
  toolId: ToolId;
  label: string;
}

export interface RelationCore {
  id: string;
  name: string;
  summary: string;
  description: string;
  /** 앞뒤 일과 왜 이어지는지 */
  reason: string;
  tools: readonly RelationTool[];
}

export interface RelationItem extends RelationCore {
  /** 가운데 일과 잇는 선에 붙이는 짧은 문구 */
  link: string;
  /** 자세한 내용이 있는 다른 단계 */
  stageId?: JourneyStageId;
}

type RelationItems = readonly [RelationItem, RelationItem, RelationItem];

export interface StageRelation {
  title: string;
  /** 먼저 맞출 일, 가운데 일, 이어지는 일의 묶음 이름 */
  groups: readonly [string, string, string];
  before: RelationItems;
  core: RelationCore;
  after: RelationItems;
  /** 서로 주고받아 양쪽 화살표로 그리는 항목 */
  mutualId?: string;
  /** 같은 묶음에서 바로 다음 항목으로 이어지는 순서 */
  sequence?: { fromId: string; label: string };
}

const REQUIRED_CASH: RelationTool = {
  toolId: 'home-buying-funds-calculator',
  label: '필요한 현금 계산하기',
};

export const STAGE_RELATIONS: Record<JourneyStageId, StageRelation> = {
  budget: {
    title: '예산을 정할 때 맞물리는 일',
    groups: ['예산 전에 볼 것', '지금', '예산을 정한 뒤'],
    before: [
      {
        id: 'before-1',
        name: '보유 현금',
        summary: '예금, 보증금, 집 판 돈',
        link: '쓸 날짜 확인',
        description: '지금 가진 돈과 잔금일까지 들어올 돈을 나눠 적으세요.',
        reason: '보증금이나 집 판 돈은 잔금일보다 늦게 들어오면 쓸 수 없어요.',
        tools: [REQUIRED_CASH],
      },
      {
        id: 'before-2',
        name: '소득과 기존 대출',
        summary: '매달 갚을 수 있는 돈',
        link: '한도가 정해지고',
        description: '소득과 이미 있는 대출의 상환액을 함께 확인하세요.',
        reason: '기존 대출이 많으면 새로 빌릴 수 있는 금액이 줄 수 있어요.',
        tools: [{ toolId: 'dsr-calculator', label: 'DSR 계산하기' }],
        stageId: 'loan',
      },
      {
        id: 'before-3',
        name: '가족에게 받는 돈',
        summary: '받는다면 세금부터',
        link: '세금 빼고 더하기',
        description: '증여받은 달의 말일부터 3개월 안에 증여세를 신고해요.',
        reason:
          '세금을 낼 돈을 빼고 남는 금액만 예산에 넣어야 나중에 모자라지 않아요.',
        tools: [{ toolId: 'gift-tax-calculator', label: '증여세 계산하기' }],
      },
    ],
    core: {
      id: 'core',
      name: '매매가 범위 정하기',
      summary: '현금과 대출을 더해서',
      description: '현금과 예상 대출로 살 수 있는 가장 높은 집값을 정해요.',
      reason: '이 금액이 정해져야 볼 집과 필요한 대출이 좁혀져요.',
      tools: [
        {
          toolId: 'affordable-home-price-calculator',
          label: '살 수 있는 집값 계산하기',
        },
      ],
    },
    after: [
      {
        id: 'after-1',
        name: '집 알아보기',
        summary: '범위 안에서 비교',
        link: '상한 안에서',
        description: '정한 범위 안에서 지역과 단지를 비교하세요.',
        reason: '마음에 드는 집을 먼저 고르면 예산을 무리하게 늘리기 쉬워요.',
        tools: [],
        stageId: 'contract',
      },
      {
        id: 'after-2',
        name: '대출 상담',
        summary: '은행에 한도 묻기',
        link: '예상 한도 들고',
        description:
          '예상 한도를 들고 은행에서 실제로 빌릴 수 있는 금액을 확인하세요.',
        reason: '은행 답변이 예상보다 적으면 매매가 범위도 다시 낮춰야 해요.',
        tools: [
          {
            toolId: 'mortgage-limit-calculator',
            label: '주담대 한도 계산하기',
          },
        ],
        stageId: 'loan',
      },
      {
        id: 'after-3',
        name: '세금, 이사비',
        summary: '집값과 따로 남기기',
        link: '먼저 떼어 두기',
        description: '취득세, 중개보수, 이사비는 집값과 따로 떼어 두세요.',
        reason:
          '현금을 모두 집값에 넣으면 잔금일에 세금 낼 돈이 모자랄 수 있어요.',
        tools: [REQUIRED_CASH],
        stageId: 'closing',
      },
    ],
  },
  loan: {
    title: '대출에 맞물리는 일',
    groups: ['대출 전에 볼 것', '지금', '한도를 확인한 뒤'],
    before: [
      {
        id: 'before-1',
        name: '내 소득',
        summary: '소득 서류 준비',
        link: '갚을 능력 보고',
        description:
          '은행은 소득으로 매달 갚을 능력을 확인해요. 필요한 서류는 은행에 물어보세요.',
        reason: '소득에 견줘 갚을 돈이 많으면 한도가 줄어요.',
        tools: [{ toolId: 'dsr-calculator', label: 'DSR 계산하기' }],
      },
      {
        id: 'before-2',
        name: '살 집',
        summary: '집값과 지역',
        link: '한도가 달라지고',
        description: '집값과 지역에 따라 빌릴 수 있는 금액이 달라요.',
        reason: '같은 소득이라도 집이 바뀌면 한도를 다시 확인해야 해요.',
        tools: [
          {
            toolId: 'mortgage-limit-calculator',
            label: '주담대 한도 계산하기',
          },
        ],
      },
      {
        id: 'before-3',
        name: '기존 대출',
        summary: '신용대출, 자동차 할부',
        link: '한도를 줄이고',
        description: '이미 갚고 있는 대출을 빠짐없이 적으세요.',
        reason: '기존 대출의 원리금도 갚을 능력을 따질 때 들어가요.',
        tools: [{ toolId: 'dsr-calculator', label: 'DSR 계산하기' }],
      },
    ],
    core: {
      id: 'core',
      name: '한도 확인',
      summary: '은행 한도와 월 상환액',
      description: '빌릴 수 있는 금액과 매달 갚을 금액을 함께 확인해요.',
      reason: '한도가 나와도 매달 갚기 어렵다면 예산을 낮추는 편이 안전해요.',
      tools: [
        { toolId: 'mortgage-limit-calculator', label: '주담대 한도 계산하기' },
        { toolId: 'loan-calculator', label: '월 상환액 계산하기' },
      ],
    },
    after: [
      {
        id: 'after-1',
        name: '매매계약',
        summary: '모자란 돈 확인 뒤',
        link: '한도 보고 계약',
        description: '예상 한도로 잔금까지 낼 수 있는지 본 뒤 계약하세요.',
        reason: '계약 뒤에 한도가 줄면 모자란 돈을 현금으로 채워야 해요.',
        tools: [REQUIRED_CASH],
        stageId: 'contract',
      },
      {
        id: 'after-2',
        name: '대출 실행',
        summary: '보통 잔금일에',
        link: '날짜 맞추기',
        description:
          '대출금은 보통 잔금일에 나와요. 은행에 잔금일을 미리 알리세요.',
        reason: '실행일이 잔금일보다 늦으면 잔금을 제때 내기 어려워요.',
        tools: [],
        stageId: 'closing',
      },
      {
        id: 'after-3',
        name: '매달 상환',
        summary: '원금과 이자',
        link: '실행한 뒤부터',
        description: '대출이 실행되면 약정한 날부터 원금과 이자를 갚아요.',
        reason: '관리비와 보유세까지 더해 매달 나갈 돈을 확인하세요.',
        tools: [{ toolId: 'loan-calculator', label: '월 상환액 계산하기' }],
        stageId: 'after',
      },
    ],
    sequence: { fromId: 'after-1', label: '계약서로 정식 신청' },
  },
  contract: {
    title: '계약에 맞물리는 일',
    groups: ['계약 전에 볼 것', '지금', '계약한 뒤'],
    before: [
      {
        id: 'before-1',
        name: '등기부 확인',
        summary: '소유자와 남은 빚',
        link: '계약 상대 확인',
        description: '등기부에서 소유자와 근저당을 확인하세요.',
        reason: '소유자가 다르거나 빚이 남아 있으면 계약 조건부터 정해야 해요.',
        tools: [],
      },
      {
        id: 'before-2',
        name: '토지거래허가',
        summary: '대상 지역만',
        link: '허가 먼저',
        description:
          '허가 대상이라면 매도인과 함께 신청해 허가를 받은 뒤 계약해요.',
        reason:
          '허가 뒤 취득 기한과 실거주 조건이 있어 잔금일과 이사 일정에도 영향을 줘요.',
        tools: [],
      },
      {
        id: 'before-3',
        name: '예상 대출 한도',
        summary: '잔금까지 낼 수 있나',
        link: '모자라지 않게',
        description: '계약금뿐 아니라 잔금까지 낼 수 있는지 확인하세요.',
        reason: '계약한 뒤에 돈이 모자라면 계약금을 잃을 수 있어요.',
        tools: [
          {
            toolId: 'mortgage-limit-calculator',
            label: '주담대 한도 계산하기',
          },
        ],
        stageId: 'loan',
      },
    ],
    core: {
      id: 'core',
      name: '계약서 쓰고 계약금 내기',
      summary: '잔금일도 이때 정하기',
      description: '매매가, 잔금일, 특약을 정하고 매도인에게 계약금을 내요.',
      reason:
        '따로 정한 약속이 없으면, 매도인이나 매수인이 이행을 시작하기 전까지는 계약금을 포기하고 계약을 해제할 수 있어요.',
      tools: [REQUIRED_CASH],
    },
    after: [
      {
        id: 'after-1',
        name: '거래신고',
        summary: '중개사가 하거나 직접',
        link: '30일 안에',
        description:
          '계약한 날부터 30일 안에 신고해요. 중개사가 계약서를 썼다면 중개사가, 직접 거래했다면 매도인과 함께 신고해요.',
        reason:
          '집에 따라 자금조달계획서도 내야 하니 돈의 출처를 미리 정리하세요.',
        tools: [],
      },
      {
        id: 'after-2',
        name: '대출 정식 신청',
        summary: '은행에 계약서 내기',
        link: '계약서 들고',
        description: '매매계약서를 준비해 은행에 대출을 신청하세요.',
        reason: '심사에 시간이 걸리므로 잔금일까지 여유를 두세요.',
        tools: [],
        stageId: 'loan',
      },
      {
        id: 'after-3',
        name: '중개보수',
        summary: '중개사에게 내는 돈',
        link: '정한 날에',
        description:
          '내는 날은 중개사와 정해요. 정하지 않았다면 매매대금을 다 낸 날이 기준이에요.',
        reason: '잔금일에 함께 낸다면 그날 필요한 현금에 더하세요.',
        tools: [
          { toolId: 'brokerage-fee-calculator', label: '중개보수 계산하기' },
        ],
        stageId: 'closing',
      },
    ],
  },
  closing: {
    title: '잔금일에 맞물리는 일',
    groups: ['잔금일 전에 맞출 것', '잔금일', '잔금 뒤에 할 일'],
    before: [
      {
        id: 'before-1',
        name: '대출 실행',
        summary: '은행과 날짜 맞추기',
        link: '같은 날 받기',
        description:
          '주택담보대출은 보통 잔금일에 나와요. 은행에 잔금일을 알리고 실행일을 맞추세요.',
        reason: '실행일이 잔금일보다 늦으면 그만큼 현금이 더 필요해요.',
        tools: [
          {
            toolId: 'mortgage-limit-calculator',
            label: '주담대 한도 계산하기',
          },
        ],
        stageId: 'loan',
      },
      {
        id: 'before-2',
        name: '내 현금',
        summary: '보증금, 집 판 돈',
        link: '먼저 들어오기',
        description:
          '전세 보증금이나 기존 집을 판 돈으로 잔금을 낸다면, 그 돈이 들어오는 날부터 확인하세요.',
        reason: '잔금보다 늦게 들어오면 며칠이라도 돈이 비어요.',
        tools: [REQUIRED_CASH],
      },
      {
        id: 'before-3',
        name: '매도인 서류',
        summary: '이전등기, 근저당 말소',
        link: '서로 맞바꾸기',
        description:
          '집에 근저당이 남아 있다면 이전등기 서류와 근저당 말소 서류를 함께 받기로 정하세요.',
        reason:
          '대법원은 특별한 사정이 없으면 근저당 말소와 이전등기, 잔금 지급을 동시에 해야 하는 관계로 봐요.',
        tools: [],
      },
    ],
    core: {
      id: 'core',
      name: '잔금 지급',
      summary: '대출금과 내 현금으로',
      description: '계약금과 중도금을 뺀 나머지 매매대금을 매도인에게 내요.',
      reason: '이날을 기준으로 앞의 세 가지가 모이고, 뒤의 기한이 시작돼요.',
      tools: [REQUIRED_CASH],
    },
    after: [
      {
        id: 'after-1',
        name: '취득세',
        summary: '신고하고 내기',
        link: '60일 안에',
        description: '취득일(보통 잔금일)부터 60일 안에 신고하고 내요.',
        reason:
          '그 전에 등기를 신청하면 접수일까지 내야 해요. 그래서 잔금일에 함께 준비하는 편이 안전해요.',
        tools: [
          { toolId: 'acquisition-tax-calculator', label: '취득세 계산하기' },
        ],
      },
      {
        id: 'after-2',
        name: '소유권 이전등기',
        summary: '내 이름으로 바꾸기',
        link: '60일 안에',
        description: '잔금을 모두 낸 날부터 60일 안에 신청해요.',
        reason:
          '잔금을 냈다고 소유자가 바로 바뀌지는 않아요. 등기를 마쳐야 내 집이 돼요.',
        tools: [REQUIRED_CASH],
        stageId: 'after',
      },
      {
        id: 'after-3',
        name: '입주, 전입신고',
        summary: '이사 단계로 이어져요',
        link: '집을 넘겨받고',
        description:
          '집을 넘겨받은 뒤 이사하고, 전입한 날부터 14일 안에 전입신고를 해요.',
        reason:
          '잔금이 밀리면 이삿날도 밀릴 수 있어요. 이사업체를 예약하기 전에 잔금일을 확정하세요.',
        tools: [],
        stageId: 'move',
      },
    ],
    mutualId: 'before-3',
    sequence: { fromId: 'after-1', label: '등기 신청일까지 먼저 내기' },
  },
  move: {
    title: '이사에 맞물리는 일',
    groups: ['이삿날 전에 맞출 것', '이삿날', '이사한 뒤'],
    before: [
      {
        id: 'before-1',
        name: '잔금일',
        summary: '집을 넘겨받는 날',
        link: '날짜 맞추기',
        description: '새집을 넘겨받는 날부터 확인하고 이삿날을 정하세요.',
        reason: '잔금이 끝나지 않으면 짐을 들이지 못할 수 있어요.',
        tools: [REQUIRED_CASH],
        stageId: 'closing',
      },
      {
        id: 'before-2',
        name: '수리, 입주청소',
        summary: '짐이 들어오기 전에',
        link: '이사 전에 끝내기',
        description: '도배, 수리, 청소는 짐이 없을 때 하는 편이 수월해요.',
        reason:
          '공사할 날이 필요하면 잔금일과 이삿날 사이를 띄워야 하고, 그동안 지낼 곳도 필요해요.',
        tools: [REQUIRED_CASH],
      },
      {
        id: 'before-3',
        name: '짐의 양',
        summary: '필요한 차량 크기',
        link: '견적 받고 예약',
        description:
          '가구와 가전을 적어 필요한 차량 크기를 가늠하고 견적을 받으세요.',
        reason: '짐의 양이 다르면 당일에 비용이 늘 수 있어요.',
        tools: [
          { toolId: 'moving-truck-calculator', label: '이삿짐 톤수 계산하기' },
        ],
      },
    ],
    core: {
      id: 'core',
      name: '이사',
      summary: '짐 옮기고 입주하기',
      description: '살던 집에서 짐을 빼고 새집으로 옮겨요.',
      reason:
        '살던 집 보증금으로 잔금을 낸다면 이사, 보증금, 잔금이 하루에 겹칠 수 있어요.',
      tools: [
        { toolId: 'moving-truck-calculator', label: '이삿짐 톤수 계산하기' },
      ],
    },
    after: [
      {
        id: 'after-1',
        name: '전입신고',
        summary: '주민센터, 정부24',
        link: '14일 안에',
        description: '새집에 전입한 날부터 14일 안에 신고해요.',
        reason:
          '기한을 넘기면 과태료가 나올 수 있어요. 대출에 전입 조건이 있다면 은행 기한도 확인하세요.',
        tools: [],
      },
      {
        id: 'after-2',
        name: '관리비 정리',
        summary: '살던 집과 새집',
        link: '이삿날 기준으로',
        description:
          '살던 집 관리비를 정산하고, 새집에서는 관리비예치금이 있는지 확인하세요.',
        reason: '이삿날에 바로 낼 수 있어 현금을 조금 남겨 두는 편이 좋아요.',
        tools: [REQUIRED_CASH],
      },
      {
        id: 'after-3',
        name: '가전, 가구',
        summary: '별도 예산으로',
        link: '치수 재고 사기',
        description: '급하지 않은 물건은 새집 치수를 잰 뒤 사세요.',
        reason:
          '잔금과 이사비가 나간 뒤라 한꺼번에 사면 현금이 모자라기 쉬워요.',
        tools: [],
      },
    ],
    sequence: { fromId: 'before-1', label: '집을 받은 뒤 시작' },
  },
  after: {
    title: '집을 산 뒤 맞물리는 일',
    groups: ['여기까지 온 과정', '지금', '앞으로 나갈 돈'],
    before: [
      {
        id: 'before-1',
        name: '소유권 이전등기',
        summary: '내 이름으로 바꾼 집',
        link: '소유자가 되고',
        description: '등기를 마치면 소유자로서 세금과 관리 책임이 이어져요.',
        reason:
          '나중에 집을 팔 때를 위해 계약서와 세금, 수리비 영수증을 보관하세요.',
        tools: [],
        stageId: 'closing',
      },
      {
        id: 'before-2',
        name: '6월 1일',
        summary: '보유세 기준일',
        link: '소유자가 내고',
        description:
          '재산세와 종합부동산세는 6월 1일에 집을 가진 사람을 기준으로 매겨요.',
        reason: '잔금일이 6월 1일 앞뒤라면 그해 보유세를 누가 내는지 달라져요.',
        tools: [{ toolId: 'holding-tax-calculator', label: '보유세 계산하기' }],
        stageId: 'closing',
      },
      {
        id: 'before-3',
        name: '대출 실행',
        summary: '잔금일에 받은 돈',
        link: '상환이 시작되고',
        description: '잔금일에 받은 대출을 약정한 날마다 갚아요.',
        reason:
          '대출 계약이 성립한 날을 적어 두세요. 나중에 갈아탈 때 수수료를 내는지 확인하는 기준이에요.',
        tools: [],
        stageId: 'loan',
      },
    ],
    core: {
      id: 'core',
      name: '내 집 보유',
      summary: '매달, 해마다 드는 돈',
      description: '매달 갚는 원리금과 해마다 내는 보유세를 함께 챙겨요.',
      reason: '살 때 드는 돈은 끝났지만 집을 가진 동안 드는 돈은 계속돼요.',
      tools: [{ toolId: 'holding-tax-calculator', label: '보유세 계산하기' }],
    },
    after: [
      {
        id: 'after-1',
        name: '보유세',
        summary: '재산세, 종합부동산세',
        link: '해마다',
        description: '재산세는 해마다 내고, 종합부동산세는 대상일 때만 내요.',
        reason: '한꺼번에 나가는 돈이라 매달 조금씩 모아 두면 부담이 덜해요.',
        tools: [{ toolId: 'holding-tax-calculator', label: '보유세 계산하기' }],
      },
      {
        id: 'after-2',
        name: '매달 원리금',
        summary: '대출이 있을 때만',
        link: '매달',
        description: '약정한 날마다 원금과 이자를 갚아요.',
        reason: '변동금리라면 금리가 바뀔 때 월 상환액도 달라져요.',
        tools: [{ toolId: 'loan-calculator', label: '월 상환액 계산하기' }],
      },
      {
        id: 'after-3',
        name: '대출 갈아타기',
        summary: '더 낮은 금리로',
        link: '금리가 내리면',
        description: '새 대출의 이자와 갈아타는 비용을 비교하세요.',
        reason:
          '대출 계약이 성립한 날부터 3년 안에 갚으면 중도상환수수료가 있을 수 있어요. 갈아탈 때는 은행 심사를 다시 받아요.',
        tools: [
          {
            toolId: 'mortgage-refinance-calculator',
            label: '갈아타기 비용 비교하기',
          },
        ],
        stageId: 'loan',
      },
    ],
    sequence: { fromId: 'after-2', label: '3년 전엔 수수료 확인' },
  },
};
