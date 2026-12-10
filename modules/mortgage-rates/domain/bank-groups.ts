interface BankGroupDefinition {
  name: string;
  /** 묶음 안에서 보여주는 순서. 금리와 무관하다. */
  banks: readonly { code?: string; name: string }[];
}

/** 은행 묶음과 순서의 기준. `code`는 금융감독원 금융회사 코드(`fin_co_no`)다. */
const BANK_GROUPS: readonly BankGroupDefinition[] = [
  {
    name: '시중은행',
    banks: [
      { code: '0010927', name: '국민은행' },
      { code: '0011625', name: '신한은행' },
      { code: '0013909', name: '하나은행' },
      { code: '0010001', name: '우리은행' },
      { code: '0013175', name: '농협은행' },
      { code: '0010002', name: '한국스탠다드차타드은행' },
      // 지금 공시에 없어 코드를 확인하지 못했다. 이름으로 찾는다.
      { name: '한국씨티은행' },
      { code: '0010016', name: '아이엠뱅크' },
    ],
  },
  {
    name: '인터넷전문은행',
    banks: [
      { code: '0015130', name: '카카오뱅크' },
      { code: '0014674', name: '케이뱅크' },
      { code: '0017801', name: '토스뱅크' },
    ],
  },
  {
    name: '지방은행',
    banks: [
      { code: '0010017', name: '부산은행' },
      { code: '0010024', name: '경남은행' },
      { code: '0010019', name: '광주은행' },
      { code: '0010022', name: '전북은행' },
      { code: '0010020', name: '제주은행' },
    ],
  },
  {
    name: '특수은행',
    banks: [
      { code: '0010026', name: '중소기업은행' },
      { code: '0014807', name: '수협은행' },
      { code: '0010030', name: '한국산업은행' },
    ],
  },
];

const OTHER_GROUP_NAME = '기타';

const PLACES = BANK_GROUPS.flatMap((group, groupIndex) =>
  group.banks.map((bank, bankIndex) => ({ ...bank, groupIndex, bankIndex }))
);

interface BankIdentity {
  bankCode: string;
  bankName: string;
}

/** 코드로 먼저 찾고 없으면 이름으로 찾는다. 모르는 은행은 맨 뒤 "기타"에 둔다. */
function findPlace({ bankCode, bankName }: BankIdentity) {
  return (
    PLACES.find(place => place.code === bankCode) ??
    PLACES.find(place => place.name === bankName) ?? {
      groupIndex: BANK_GROUPS.length,
      bankIndex: 0,
    }
  );
}

const koCollator = new Intl.Collator('ko');

/** 묶음 순 → 묶음 안의 정해진 순. "기타" 안에서는 은행명(ko) 순이다. */
export function compareBanks(a: BankIdentity, b: BankIdentity): number {
  const placeA = findPlace(a);
  const placeB = findPlace(b);

  return (
    placeA.groupIndex - placeB.groupIndex ||
    placeA.bankIndex - placeB.bankIndex ||
    koCollator.compare(a.bankName, b.bankName) ||
    a.bankCode.localeCompare(b.bankCode)
  );
}

export interface BankGroup<T> {
  name: string;
  items: T[];
}

/** 은행 묶음별로 나눈다. 항목이 없는 묶음은 만들지 않고, 받은 순서는 유지한다. */
export function groupByBankCategory<T extends BankIdentity>(
  items: readonly T[]
): BankGroup<T>[] {
  return [...BANK_GROUPS.map(({ name }) => name), OTHER_GROUP_NAME]
    .map((name, index) => ({
      name,
      items: items.filter(item => findPlace(item).groupIndex === index),
    }))
    .filter(group => group.items.length > 0);
}
