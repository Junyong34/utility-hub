import test from 'node:test';
import assert from 'node:assert/strict';
import { unified } from 'unified';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import rehypeRaw from 'rehype-raw';
import { getPostBySlug } from '../../../lib/blog/posts.ts';

const post = getPostBySlug('siheung-thebay54-aquarium-guide', 'places');
assert.ok(post);

test('더베이54 가이드는 경기 남부 실내 관람 장소로 발행된다', () => {
  assert.deepEqual(post.placeIds, ['gyeonggi-south-siheung-thebay54-aquarium']);
  assert.deepEqual(post.regions, ['gyeonggi-south']);
  assert.deepEqual(post.ageBands, ['3-6y', '6-10y']);
  assert.equal(post.indoorOutdoor, 'indoor');
  assert.match(post.content, /경기도 시흥시 거북섬북로 54/);
  assert.doesNotMatch(post.content, /\]\(\/places[/?)]/);
});

test('더베이54 이용권은 종료된 행사 대신 평일과 주말의 소인 요금을 구분한다', () => {
  assert.doesNotMatch(
    post.content,
    /오픈 특가|2026년 8월 31일|PRD3016148575|6a6c3096aa68b041fc82c880/
  );
  assert.match(post.content, /소인.*11,900원.*13,900원/);
});

test('더베이54 운영시간은 그림을 볼 수 없어도 본문에 취소선 없이 표시된다', () => {
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm, { singleTilde: false })
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw);
  const tree = processor.runSync(processor.parse(post.content));
  const images = [];
  const text = [];
  function collect(node) {
    assert.notEqual(node.tagName, 'del');
    if (node.tagName === 'img') images.push(node.properties.alt);
    if (node.type === 'text') text.push(node.value);
    for (const child of node.children ?? []) collect(child);
  }
  collect(tree);
  assert.ok(images.length >= 1 && images.length <= 3 && images.every(Boolean));
  assert.match(text.join(' '), /평일.*19:00.*주말.*20:00/s);
});
