/**
 * 장소 검색 종료(2026-12) 뒤 기존 장소 상세 주소의 영구 리디렉션 매핑.
 *
 * - 기준: docs/plans/2026-12-10-zento-housing-cost-transition-plan.md
 *   「장소 상세 → 주차 글 리디렉션」
 * - 주차 글이 그 장소 자체의 주차를 다룰 때만 연결한다(장소명·주소 일치).
 * - 한 상세에 한 글만 연결하고, 대상은 최종 주소 `/blog/parking/<slug>`다.
 * - 여기에 없는 `/places/**` 주소와 `/api/places`는 404로 응답한다.
 *
 * next.config.ts의 redirects()가 이 파일을 읽으므로 표준 라이브러리 외 import를
 * 추가하지 않는다. 계약: tests/contracts/places-shutdown.test.mjs
 */
export type PlaceParkingRedirect = {
  /** 종료된 장소 상세 주소: `/places/<region>/<placeId>` */
  readonly source: `/places/${string}/${string}`;
  /** 같은 장소의 주차 글 최종 주소: `/blog/parking/<slug>` */
  readonly destination: `/blog/parking/${string}`;
};

export const PLACE_PARKING_REDIRECTS: readonly PlaceParkingRedirect[] = [
  {
    source: '/places/gyeonggi-north/goyang-children-museum',
    destination: '/blog/parking/goyang-children-museum-parking',
  },
  {
    source: '/places/gyeonggi-north/gyeonggi-north-guri-insect-ecology-center',
    destination:
      '/blog/parking/gyeonggi-north-guri-insect-ecology-center-parking',
  },
  {
    source: '/places/gyeonggi-north/gyeonggi-north-yangju-insect-museum',
    destination: '/blog/parking/gyeonggi-north-yangju-insect-museum-parking',
  },
  {
    source: '/places/gyeonggi-north/gyeonggi-northern-childrens-museum',
    destination: '/blog/parking/gyeonggi-northern-childrens-museum-parking',
  },
  {
    source: '/places/gyeonggi-north/jeongok-prehistory-museum',
    destination: '/blog/parking/jeongok-prehistory-museum-parking',
  },
  {
    source:
      '/places/gyeonggi-north/pocheon-art-valley-astronomy-science-museum',
    destination:
      '/blog/parking/pocheon-art-valley-astronomy-science-museum-parking',
  },
  {
    source: '/places/gyeonggi-north/silhak-museum',
    destination: '/blog/parking/silhak-museum-parking',
  },
  {
    source: '/places/gyeonggi-south/bucheon-robopark',
    destination: '/blog/parking/bucheon-robopark-parking',
  },
  {
    source: '/places/gyeonggi-south/gyeonggi-children-museum',
    destination: '/blog/parking/gyeonggi-children-museum-parking',
  },
  {
    source: '/places/gyeonggi-south/gyeonggi-south-siheung-bugsrium',
    destination: '/blog/parking/gyeonggi-south-siheung-bugsrium-parking',
  },
  {
    source: '/places/gyeonggi-south/gyeonggi-south-yangpyeong-insect-museum',
    destination:
      '/blog/parking/gyeonggi-south-yangpyeong-insect-museum-parking',
  },
  {
    source: '/places/gyeonggi-south/korea-comics-museum',
    destination: '/blog/parking/korea-comics-museum-parking',
  },
  {
    source: '/places/gyeonggi-south/railroad-museum',
    destination: '/blog/parking/railroad-museum-parking',
  },
  {
    source: '/places/gyeonggi-south/siheung-marine-eco-science-museum',
    destination: '/blog/parking/siheung-marine-eco-science-museum-parking',
  },
  {
    source: '/places/gyeonggi-south/uiwang-bird-eco-science-museum',
    destination: '/blog/parking/uiwang-bird-eco-science-museum-parking',
  },
  {
    source: '/places/incheon/ganghwa-history-museum',
    destination: '/blog/parking/ganghwa-history-museum-parking',
  },
  {
    source: '/places/incheon/ganghwa-natural-history-museum',
    destination: '/blog/parking/ganghwa-natural-history-museum-parking',
  },
  {
    source: '/places/incheon/geomdan-prehistory-museum',
    destination: '/blog/parking/geomdan-prehistory-museum-parking',
  },
  {
    source: '/places/incheon/gyeyang-fortress-museum',
    destination: '/blog/parking/gyeyang-fortress-museum-parking',
  },
  {
    source: '/places/incheon/incheon-children-science-museum',
    destination: '/blog/parking/incheon-children-science-museum-parking',
  },
  {
    source: '/places/incheon/incheon-childrens-museum',
    destination: '/blog/parking/incheon-childrens-museum-parking',
  },
  {
    source: '/places/incheon/incheon-daeijakdo-marine-ecology-center',
    destination:
      '/blog/parking/incheon-daeijakdo-marine-ecology-center-parking',
  },
  {
    source: '/places/incheon/incheon-metropolitan-city-museum',
    destination: '/blog/parking/incheon-metropolitan-city-museum-parking',
  },
  {
    source: '/places/incheon/incheon-student-science-museum',
    destination: '/blog/parking/incheon-student-science-museum-parking',
  },
  {
    source: '/places/incheon/incheon-urban-history-museum',
    destination: '/blog/parking/incheon-urban-history-museum-parking',
  },
  {
    source: '/places/incheon/national-incheon-marine-museum',
    destination: '/blog/parking/national-incheon-marine-museum-parking',
  },
  {
    source: '/places/incheon/national-institute-of-biological-resources',
    destination:
      '/blog/parking/national-institute-of-biological-resources-parking',
  },
  {
    source: '/places/incheon/national-museum-of-world-writing',
    destination: '/blog/parking/national-museum-of-world-writing-parking',
  },
  {
    source: '/places/incheon/sudoguksan-museum-childrens-exhibition',
    destination: '/blog/parking/sudoguksan-museum-childrens-exhibition-parking',
  },
  {
    source: '/places/seoul/dooly-museum',
    destination: '/blog/parking/dooly-museum-parking',
  },
  {
    source: '/places/seoul/national-aviation-museum',
    destination: '/blog/parking/national-aviation-museum-parking',
  },
  {
    source: '/places/seoul/national-children-museum',
    destination: '/blog/parking/national-children-museum-parking',
  },
  {
    source: '/places/seoul/national-children-science-center',
    destination: '/blog/parking/national-children-science-center-parking',
  },
  {
    source: '/places/seoul/national-folk-museum',
    destination: '/blog/parking/national-folk-museum-parking',
  },
  {
    source: '/places/seoul/national-science-museum-gwacheon',
    destination: '/blog/parking/national-science-museum-gwacheon-parking',
  },
  {
    source: '/places/seoul/seodaemun-nature-history-museum',
    destination: '/blog/parking/seodaemun-nature-history-museum-parking',
  },
  {
    source: '/places/seoul/seoul-baekje-childrens-museum',
    destination: '/blog/parking/seoul-baekje-childrens-museum-parking',
  },
  {
    source: '/places/seoul/seoul-national-museum-of-korea',
    destination: '/blog/parking/seoul-national-museum-of-korea-parking',
  },
  {
    source: '/places/seoul/seoul-nature-ecology-center',
    destination: '/blog/parking/seoul-nature-ecology-center-parking',
  },
  {
    source: '/places/seoul/seoul-sangsangnara',
    destination: '/blog/parking/seoul-sangsangnara-parking',
  },
];
