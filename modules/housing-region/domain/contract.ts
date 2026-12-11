/**
 * 주택임대차보호법 시행령 제10조제1항의 지역 구분.
 * 비용계산기의 `regionalType`과 값이 같다.
 *
 * - seoul: 제1호 서울특별시
 * - overconcentration: 제2호 과밀억제권역·세종·용인·화성·김포
 * - metro: 제3호 광역시·안산·광주·파주·이천·평택
 * - other: 제4호 그 밖의 지역
 */
export type DefenseFundZone = 'seoul' | 'overconcentration' | 'metro' | 'other';

export interface HousingRegion {
  /** 수도권(서울·인천·경기) */
  isCapitalArea: boolean;
  /** 대출 규제용: 투기과열지구 또는 조정대상지역 */
  isRegulated: boolean;
  /** 취득세 중과용: 조정대상지역 */
  isTaxAdjusted: boolean;
  defenseFundZone: DefenseFundZone;
  /** 판정 데이터를 원문과 대조한 날짜(YYYY-MM-DD) */
  asOf: string;
}

/** 한 시·군·구 안에서 기본 판정과 방공제 구역이 다른 지역 */
export interface DefenseFundZoneSplit {
  zone: DefenseFundZone;
  /** 이 구역이 적용되는 지역 설명 */
  areas: string;
}

export interface DistrictOption {
  /** `resolveHousingRegion`에 넘기는 법정동코드 앞 5자리 */
  code: string;
  /** 시·도를 뺀 이름. 예: `수원시 영통구` */
  name: string;
  /** 시·군·구만으로 방공제 구역이 정해지면 null */
  defenseFundZoneSplit: DefenseFundZoneSplit | null;
}

export interface SidoOption {
  /** 법정동코드 앞 2자리. 판정에는 쓸 수 없다. */
  code: string;
  name: string;
  districts: DistrictOption[];
}
