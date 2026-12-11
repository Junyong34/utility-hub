/**
 * 2026-07-01 기준 투기과열지구와 조정대상지역은 목록이 같다.
 * 지정 기간은 모두 「지정 해제 시까지」다.
 *
 * 출처(2026-12-11 확인, 국가법령정보센터 현행 공고와 그 안의 「지정 현황」 표):
 * - 조정대상지역: 국토교통부공고 제2026-882호
 *   https://www.law.go.kr/LSW/admRulLsInfoP.do?admRulSeq=2100000281588
 * - 투기과열지구: 국토교통부공고 제2026-883호
 *   https://www.law.go.kr/LSW/admRulLsInfoP.do?admRulSeq=2100000281590
 *
 * 국토교통부가 2026년 12월 중 유지 여부를 검토한다고 밝혔으므로 발표되면 다시 확인한다.
 */
const SHARED_DESIGNATED_AREAS = [
  '11', // 서울 25개 구 전체
  '41111', // 수원시 장안구
  '41115', // 수원시 팔달구
  '41117', // 수원시 영통구
  '41131', // 성남시 수정구
  '41133', // 성남시 중원구
  '41135', // 성남시 분당구
  '41173', // 안양시 동안구
  '41210', // 광명시
  '41290', // 과천시
  '41310', // 구리시(2026-07-01 추가)
  '41430', // 의왕시
  '41450', // 하남시
  '41463', // 용인시 기흥구(2026-07-01 추가)
  '41465', // 용인시 수지구
  '41597', // 화성시 동탄구(2026-07-01 추가)
] as const;

/** 시·도 전체(2자리) 또는 시·군·구(5자리) 코드. 한쪽만 바뀌면 목록을 나눈다. */
export const SPECULATIVE_OVERHEATED_AREAS: ReadonlySet<string> = new Set(
  SHARED_DESIGNATED_AREAS
);
export const ADJUSTMENT_TARGET_AREAS: ReadonlySet<string> = new Set(
  SHARED_DESIGNATED_AREAS
);
