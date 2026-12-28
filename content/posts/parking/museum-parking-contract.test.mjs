import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import matter from 'gray-matter';

import { extractFaqItems } from '../../../lib/blog/markdown.ts';

const PARKING_POSTS_DIRECTORY = fileURLToPath(new URL('.', import.meta.url));

/** 종료된 장소 검색에서 주차 글을 발행한 박물관 ID */
const MUSEUM_IDS = [
  'national-children-museum',
  'national-folk-museum',
  'national-science-museum-gwacheon',
  'seodaemun-nature-history-museum',
  'seoul-national-museum-of-korea',
  'seoul-nature-ecology-center',
  'seoul-sangsangnara',
  'national-children-science-center',
  'seoul-baekje-childrens-museum',
  'dooly-museum',
  'national-aviation-museum',
  'gyeonggi-children-museum',
  'railroad-museum',
  'bucheon-robopark',
  'korea-comics-museum',
  'uiwang-bird-eco-science-museum',
  'siheung-marine-eco-science-museum',
  'gyeonggi-south-siheung-bugsrium',
  'gyeonggi-south-yangpyeong-insect-museum',
  'jeongok-prehistory-museum',
  'silhak-museum',
  'gyeonggi-northern-childrens-museum',
  'goyang-children-museum',
  'pocheon-art-valley-astronomy-science-museum',
  'gyeonggi-north-guri-insect-ecology-center',
  'gyeonggi-north-yangju-insect-museum',
  'incheon-children-science-museum',
  'incheon-student-science-museum',
  'ganghwa-history-museum',
  'ganghwa-natural-history-museum',
  'gyeyang-fortress-museum',
  'national-institute-of-biological-resources',
  'national-museum-of-world-writing',
  'incheon-metropolitan-city-museum',
  'incheon-urban-history-museum',
  'national-incheon-marine-museum',
  'geomdan-prehistory-museum',
  'sudoguksan-museum-childrens-exhibition',
  'incheon-childrens-museum',
  'incheon-daeijakdo-marine-ecology-center',
];

test('every museum keeps its parking guide', () => {
  for (const museumId of MUSEUM_IDS) {
    const slug = `${museumId}-parking`;
    const filePath = `${PARKING_POSTS_DIRECTORY}${slug}.md`;

    assert.equal(existsSync(filePath), true, `${slug}.md should exist`);

    const { data } = matter(readFileSync(filePath, 'utf8'));

    assert.equal(data.categorySlug, 'parking', `${slug} category mismatch`);
    assert.deepEqual(data.placeIds, [museumId], `${slug} placeIds mismatch`);
    assert.match(
      data.updatedAt ?? '',
      /^2026-\d{2}-\d{2}$/,
      `${slug} should expose a 2026 update date`
    );
  }
});

test('museum parking guides separate verified facts from recent visit tips', () => {
  const requiredSections = [
    'TL;DR',
    '주차장 이용방법',
    '공식 주차 정보 표',
    // 방문 후기가 없는 글은 팁 대신 확인할 정보를 안내한다.
    '(?:아이 동반 주차 팁|방문 전에 확인할 정보)',
    '만차·대체 동선',
    '방문 전 (?:체크포인트|확인사항)',
    'FAQ',
    '출처',
    '결론',
  ];

  for (const museumId of MUSEUM_IDS) {
    const slug = `${museumId}-parking`;
    const filePath = `${PARKING_POSTS_DIRECTORY}${slug}.md`;
    const { content } = matter(readFileSync(filePath, 'utf8'));
    let previousSectionIndex = -1;

    for (const section of requiredSections) {
      const sectionIndex = content.search(new RegExp(`^## ${section}`, 'm'));

      assert.equal(
        sectionIndex > previousSectionIndex,
        true,
        `${slug} should include ordered section: ${section}`
      );
      previousSectionIndex = sectionIndex;
    }

    assert.match(
      content,
      /\|\s*공식\s*\|[\s\S]*?https:\/\//,
      `${slug} needs an official source`
    );
    assert.equal(
      /\|\s*(?:2026\s*)?(?:방문\s*)?후기\s*\|[\s\S]*?\|\s*2026-\d{2}-\d{2}\s*\|/.test(
        content
      ) || /^## 방문 전에 확인할 정보$/m.test(content),
      true,
      `${slug} needs dated 2026 visit evidence or the official-only section`
    );
    assert.equal(
      /!\[[^\]]*\]\(https?:\/\//.test(content),
      false,
      `${slug} must not hotlink external images`
    );
    assert.equal(
      /<script\b/i.test(content),
      false,
      `${slug} must rely on the app JSON-LD renderer`
    );
    assert.equal(
      extractFaqItems(content).length >= 3,
      true,
      `${slug} needs at least three observable FAQ answers`
    );
  }
});
