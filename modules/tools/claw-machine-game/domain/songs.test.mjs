import assert from 'node:assert/strict';
import test from 'node:test';

import { SONGS, readSong, songFor, songSeconds } from './songs.ts';

test('노래의 모든 마디가 여덟 칸으로 차 있고 음이 끝을 넘지 않아 끊김 없이 반복된다', () => {
  for (const song of Object.values(SONGS)) {
    assert.equal(song.melody.length, song.chords.length, song.name);
    for (const bar of song.melody)
      assert.equal(bar.split(' ').length, 8, `${song.name}: ${bar}`);
    for (const pattern of [song.bass, song.stabs, ...Object.values(song.drums)])
      assert.equal(pattern.length, 16, `${song.name}: ${pattern}`);
    const end = songSeconds(song);
    for (const note of readSong(song))
      assert.ok(note.at >= 0 && note.at + note.seconds <= end + 0.05);
  }
});

test('늘임표는 앞 음을 길게 하고 쉼표는 소리를 내지 않는다', () => {
  const empty = '-'.repeat(16);
  const notes = readSong({
    name: '시험',
    tempo: 120,
    swing: 0,
    chords: ['C'],
    melody: ['A4 . . - C5 - - -'],
    melodySound: 'marimba',
    bass: empty,
    stabs: empty,
    drums: { kick: empty, snare: empty, hat: empty, tick: empty },
  });

  assert.deepEqual(notes, [
    { sound: 'marimba', at: 0, seconds: 0.75, pitch: 69 },
    { sound: 'marimba', at: 1, seconds: 0.25, pitch: 72 },
  ]);
});

test('노래를 고르지 않으면 기계 크기에 맞는 곡이, 고르면 그 곡이 기계 앞에서 나온다', () => {
  assert.deepEqual(
    {
      shop: songFor(null, 'dash'),
      small: songFor('small', 'auto'),
      medium: songFor('medium', 'auto'),
      large: songFor('large', 'auto'),
      chosen: songFor('large', 'waddle'),
    },
    {
      shop: 'bounce',
      small: 'waddle',
      medium: 'bounce',
      large: 'dash',
      chosen: 'waddle',
    }
  );
});
