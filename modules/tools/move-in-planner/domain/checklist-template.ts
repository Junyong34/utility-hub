import type { ChecklistStageId } from './planner-types.ts';

export interface ChecklistTemplateItem {
  id: string;
  label: string;
  /** 해당하는 사람만 하는 항목 (예: 임차인인 경우) */
  note?: string;
}

export interface ChecklistTemplateStage {
  id: ChecklistStageId;
  order: number;
  title: string;
  /** 언제 하는지 (예: 이사 한 달 전~전날) */
  period?: string;
  items: ChecklistTemplateItem[];
}

/**
 * 이사 절차 안내(/moving)와 플래너 할 일 탭이 함께 쓰는 네 단계 목록.
 * 항목을 바꿀 때는 이 파일만 고친다.
 */
export const MOVING_CHECKLIST_STAGES: readonly ChecklistTemplateStage[] = [
  {
    id: 'before-contract',
    order: 1,
    title: '계약 전',
    items: [
      { id: 'registry-check', label: '등기부등본 확인' },
      { id: 'contract-terms', label: '매매·분양 조건 확인' },
      {
        id: 'deposit-guarantee',
        label: '전세보증금 반환보증 확인',
        note: '임차인인 경우',
      },
      { id: 'mover-quote', label: '이사업체 견적' },
    ],
  },
  {
    id: 'prepare',
    order: 2,
    title: '잔금·입주 준비',
    period: '이사 한 달 전~전날',
    items: [
      { id: 'move-date-contract', label: '이사 날짜 확정·계약' },
      { id: 'notify-landlord', label: '집주인 통보' },
      { id: 'measure-layout', label: '새집 실측과 가구 배치' },
      { id: 'book-cleaning-work', label: '입주청소·시공 예약' },
      { id: 'transfer-internet', label: '인터넷·TV·렌탈 이전 신청' },
      { id: 'book-aircon', label: '에어컨 이전설치 예약' },
      { id: 'mail-address', label: '우편물 주소 변경' },
      { id: 'declutter', label: '버릴 짐 정리와 중고 처분' },
      { id: 'book-elevator', label: '엘리베이터 사용 예약' },
      {
        id: 'settle-utilities',
        label: '관리비·전기·수도·도시가스 정산 신청',
      },
      { id: 'loan-documents-cash', label: '대출 실행 서류와 잔금 현금 준비' },
      { id: 'empty-appliances', label: '냉장고 비우기·세탁기 물 빼기' },
      { id: 'pack-valuables', label: '귀중품과 당일 짐 따로 챙기기' },
    ],
  },
  {
    id: 'moving-day',
    order: 3,
    title: '이사 당일',
    items: [
      { id: 'meter-photos', label: '계량기 사진' },
      { id: 'deposit-received', label: '보증금 수령 확인' },
      { id: 'keys-doorlock', label: '열쇠·도어락 인수와 비밀번호 변경' },
      { id: 'damage-check', label: '짐 파손 확인' },
      { id: 'defect-photos', label: '새집 하자 사진' },
      { id: 'utilities-check', label: '공과금·관리비 확인' },
    ],
  },
  {
    id: 'after-move',
    order: 4,
    title: '이사 후',
    period: '2주 안',
    items: [
      { id: 'move-in-report', label: '전입신고' },
      { id: 'fixed-date', label: '확정일자', note: '임차인인 경우' },
      { id: 'address-change', label: '각종 주소 변경' },
      { id: 'recycling-rules', label: '분리수거 규정 확인' },
      { id: 'mover-review', label: '이사업체 후기·보상 신청' },
    ],
  },
];

export const CHECKLIST_STAGE_IDS: readonly ChecklistStageId[] =
  MOVING_CHECKLIST_STAGES.map(stage => stage.id);

export function isChecklistStageId(value: unknown): value is ChecklistStageId {
  return (
    typeof value === 'string' &&
    (CHECKLIST_STAGE_IDS as readonly string[]).includes(value)
  );
}
