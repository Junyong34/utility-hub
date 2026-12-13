/**
 * 혜택 카테고리 설정
 * 정부 지원 / 지역 혜택 / 절약·주거 세제 가이드
 */

export interface BenefitCategory {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  bgColor: string;
  hoverColor: string;
}

export const BENEFIT_CATEGORIES: BenefitCategory[] = [
  {
    id: 'government',
    name: '정부 지원',
    description: '부모급여, 아동수당, 보육료·정책대출 등 국가 지원 정책',
    icon: 'building',
    color: 'text-blue-500',
    bgColor: 'bg-blue-500/10',
    hoverColor: 'hover:border-blue-500/50',
  },
  {
    id: 'regional',
    name: '지역 혜택',
    description: '서울·경기·인천 지자체별 가족 돌봄·교통 지원 혜택',
    icon: 'map-pin',
    color: 'text-emerald-500',
    bgColor: 'bg-emerald-500/10',
    hoverColor: 'hover:border-emerald-500/50',
  },
  {
    id: 'savings',
    name: '절약·세제 가이드',
    description: '취득세 감면·월세 세액공제·혼인·출산 공제 등 절세 팁',
    icon: 'piggy-bank',
    color: 'text-orange-500',
    bgColor: 'bg-orange-500/10',
    hoverColor: 'hover:border-orange-500/50',
  },
];

/** 혜택 관련 공식 소스 */
export const OFFICIAL_BENEFIT_SOURCES = [
  { name: '정부24', url: 'https://www.gov.kr/' },
  { name: '복지로', url: 'https://www.bokjiro.go.kr/' },
  { name: '주택도시기금', url: 'https://nhuf.molit.go.kr/' },
  { name: '국세청 홈택스', url: 'https://www.hometax.go.kr/' },
  { name: '고용노동부', url: 'https://www.moel.go.kr/' },
  { name: '보건복지부', url: 'https://www.mohw.go.kr/' },
  { name: '서울시 몽땅정보 만능키', url: 'https://umppa.seoul.go.kr/' },
  { name: '경기도', url: 'https://www.gg.go.kr/' },
  { name: '인천광역시', url: 'https://www.incheon.go.kr/' },
];
