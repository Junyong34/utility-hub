import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatPhotoMonth,
  naverMapSearchUrl,
  parsePan,
  parseStreetViewPoint,
} from './street-view.ts';

test('위도,경도 문자열을 좌표로 읽는다', () => {
  assert.deepEqual(parseStreetViewPoint('37.31405, 126.94979'), {
    lat: 37.31405,
    lng: 126.94979,
  });
});

test('순서가 뒤바뀌었거나 형식이 틀린 좌표는 쓰지 않는다', () => {
  for (const value of [
    undefined,
    '',
    '126.94979,37.31405',
    '37.31405',
    '37.31405,abc',
  ]) {
    assert.equal(parseStreetViewPoint(value), null, String(value));
  }
});

test('방위각을 읽고 잘못된 값은 북쪽으로 둔다', () => {
  assert.equal(parsePan('-90'), -90);
  for (const value of [undefined, '', '동쪽', '400']) {
    assert.equal(parsePan(value), 0, String(value));
  }
});

test('촬영일을 연월로 줄이고 알 수 없으면 비운다', () => {
  assert.equal(formatPhotoMonth('2026-06-14 10:21:33.0'), '2026년 6월');
  assert.equal(formatPhotoMonth('2026-13-01'), null);
  assert.equal(formatPhotoMonth(undefined), null);
});

test('장소 이름의 공백을 주소에 맞게 바꾼 지도 링크를 만든다', () => {
  assert.equal(
    naverMapSearchUrl('철도박물관 주차장'),
    `https://map.naver.com/p/search/${encodeURIComponent('철도박물관 주차장')}`
  );
});
