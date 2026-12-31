import { MACHINES, type MachineId } from './machines.ts';

/**
 * 게임에서 쓰는 노래의 악보. 모두 이 게임을 위해 직접 쓴 곡이라
 * 출처를 적거나 사용 허락을 받을 것이 없다. 소리는 client/music에서 만든다.
 */
export interface Song {
  name: string;
  /** 1분에 4분음표 몇 개인지 */
  tempo: number;
  /** 짝수 번째 8분음표를 늦추는 정도. 0이면 고르게 친다. */
  swing: number;
  /** 한 마디에 화음 하나 */
  chords: readonly string[];
  /** 한 마디에 8분음표 여덟 칸. '.'은 앞 음을 늘이고 '-'는 쉰다. */
  melody: readonly string[];
  melodySound: MelodySound;
  /** 한 마디를 16칸으로 나눈 반복. 숫자는 화음의 몇째 음인지, 8은 한 옥타브 위 */
  bass: string;
  /** 화음을 치는 자리 */
  stabs: string;
  drums: Readonly<Record<DrumSound, string>>;
}

export type MelodySound = 'marimba' | 'pluck' | 'chip';
export type DrumSound = 'kick' | 'snare' | 'hat' | 'tick';
export type Sound = MelodySound | DrumSound | 'bass' | 'stab';

export interface Note {
  sound: Sound;
  /** 노래 처음부터 잰 시간(초) */
  at: number;
  seconds: number;
  /** 음 높이(MIDI 번호). 북은 0 */
  pitch: number;
}

export const SONGS = {
  bounce: {
    name: '통통',
    tempo: 124,
    swing: 0.12,
    chords: 'C Am F G C Am Dm G F G Em Am F G C G'.split(' '),
    melody: [
      'E5 . G5 E5 C6 . G5 .',
      'A5 . E5 . C5 - E5 -',
      'F5 A5 . C6 A5 . F5 .',
      'G5 - D5 - G5 A5 B5 -',
      'E5 . G5 E5 C6 . G5 .',
      'A5 . C6 . E6 - C6 -',
      'D6 C6 A5 F5 A5 . F5 .',
      'G5 - G5 - B5 D6 B5 -',
      'C6 . A5 . F5 . A5 .',
      'B5 . G5 . D5 - G5 -',
      'G5 . B5 . E6 . B5 .',
      'C6 B5 A5 . E5 - A5 -',
      'A5 - A5 - C6 . F6 .',
      'E6 D6 B5 . G5 - B5 -',
      'C6 - G5 - E5 - G5 -',
      'A5 B5 D6 . G5 . - -',
    ],
    melodySound: 'marimba',
    bass: '1---5---1---5-8-',
    stabs: '--x---x---x---x-',
    drums: {
      kick: 'x-------x-----x-',
      snare: '----x-------x---',
      hat: '--x---x---x---x-',
      tick: '----------------',
    },
  },
  waddle: {
    name: '뒤뚱뒤뚱',
    tempo: 132,
    swing: 0.08,
    chords: 'G G D D D D G G C G D G C G D D'.split(' '),
    melody: [
      'B5 - D6 - B5 G5 - -',
      'B5 C6 B5 A5 G5 - - -',
      'A5 - C6 - A5 F#5 - -',
      'A5 B5 A5 G5 F#5 - - -',
      'A5 - D6 - C6 A5 - -',
      'F#5 G5 A5 B5 C6 - - -',
      'B5 - D6 - G6 - D6 -',
      'B5 - G5 - G5 - - -',
      'E6 - E6 - C6 - G5 -',
      'D6 - D6 - B5 - G5 -',
      'C6 - A5 - F#5 - A5 -',
      'B5 A5 G5 B5 D6 - - -',
      'E6 D6 E6 - C6 - - -',
      'D6 C6 D6 - B5 - - -',
      'A5 B5 C6 A5 F#5 - D5 -',
      'F#5 - A5 - D6 - - -',
    ],
    melodySound: 'pluck',
    bass: '1-------5-------',
    stabs: '----x-------x---',
    drums: {
      kick: 'x-------x-------',
      snare: '----x-------x---',
      hat: '----------------',
      tick: '--------------x-',
    },
  },
  dash: {
    name: '질주',
    tempo: 150,
    swing: 0,
    chords: 'Em C D Em Em C D B C D G Em C D B B'.split(' '),
    melody: [
      'E5 . G5 . B5 . A5 G5',
      'E5 . G5 . C6 . B5 .',
      'A5 . F#5 . D5 . F#5 A5',
      'B5 . . G5 E5 . - -',
      'E5 . G5 . B5 . A5 G5',
      'C6 . B5 . G5 . E5 .',
      'F#5 . A5 . D6 . C6 .',
      'B5 . D#6 . F#6 . - -',
      'E6 . . D6 C6 . G5 .',
      'D6 . . C6 A5 . F#5 .',
      'B5 . . A5 G5 . D5 .',
      'E5 . G5 . B5 . - -',
      'C6 . C6 . E6 . C6 .',
      'D6 . D6 . F#6 . D6 .',
      'D#6 . B5 . F#5 . B5 .',
      'D#6 . F#6 . B5 C6 C#6 D6',
    ],
    melodySound: 'chip',
    bass: '1-1-8-1-1-1-8-5-',
    stabs: 'x--x--x---x-x---',
    drums: {
      kick: 'x---x---x---x---',
      snare: '----x-------x-x-',
      hat: 'x-x-x-x-x-x-x-x-',
      tick: '----------------',
    },
  },
} as const satisfies Record<string, Song>;

export type SongId = keyof typeof SONGS;
export const SONG_IDS = Object.keys(SONGS) as SongId[];

/** 'auto'는 기계마다 정해 둔 노래를 튼다. */
export type SongChoice = SongId | 'auto';

const SONG_BY_SIZE = {
  small: 'waddle',
  medium: 'bounce',
  large: 'dash',
} as const satisfies Record<string, SongId>;

/** 가게를 둘러볼 때(null)는 언제나 가게 노래를 튼다. */
export function songFor(machine: MachineId | null, choice: SongChoice): SongId {
  if (machine === null) return 'bounce';
  return choice === 'auto' ? SONG_BY_SIZE[MACHINES[machine].size] : choice;
}

const EIGHTHS = 8;
const SIXTEENTHS = 16;
const SEMITONES: Readonly<Record<string, number>> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

function readPitch(name: string): number {
  const [, letter, sharp, octave] = name.match(/^([A-G])(#?)(\d)$/) ?? [];
  if (!letter) throw new Error(`읽을 수 없는 음: ${name}`);
  return SEMITONES[letter] + (sharp ? 1 : 0) + (Number(octave) + 1) * 12;
}

/** 화음의 세 음. 으뜸음은 가운데 도 아래 옥타브에 둔다. */
function readChord(name: string): readonly [number, number, number] {
  const isMinor = name.endsWith('m');
  const root = readPitch(`${isMinor ? name.slice(0, -1) : name}3`);
  return [root, root + (isMinor ? 3 : 4), root + 7];
}

export function songSeconds({ tempo, chords }: Song): number {
  return (chords.length * 4 * 60) / tempo;
}

/** 악보를 시간 순서와 상관없는 음 목록으로 편다. */
export function readSong(song: Song): Note[] {
  const { tempo, swing, chords, melody, melodySound, bass, stabs, drums } =
    song;
  const eighth = 30 / tempo;
  /** 마디 안의 16분음표 자리를 초로 바꾼다. */
  const timeOf = (bar: number, sixteenth: number) =>
    (bar * EIGHTHS + sixteenth / 2) * eighth +
    (Math.floor(sixteenth / 2) % 2 === 1 ? swing * eighth : 0);
  const notes: Note[] = [];

  const tokens = melody.flatMap(bar => bar.split(' '));
  tokens.forEach((token, index) => {
    if (token === '.' || token === '-') return;
    let length = 1;
    while (tokens[index + length] === '.') length += 1;
    notes.push({
      sound: melodySound,
      at: timeOf(Math.floor(index / EIGHTHS), (index % EIGHTHS) * 2),
      seconds: length * eighth,
      pitch: readPitch(token),
    });
  });

  chords.forEach((name, bar) => {
    const [root, third, fifth] = readChord(name);
    const low = root >= readPitch('G3') ? root - 24 : root - 12;
    const steps: Readonly<Record<string, number>> = {
      1: low,
      5: low + 7,
      8: low + 12,
    };
    for (let step = 0; step < SIXTEENTHS; step += 1) {
      const at = timeOf(bar, step);
      if (bass[step] !== '-')
        notes.push({
          sound: 'bass',
          at,
          seconds: eighth * 0.9,
          pitch: steps[bass[step]],
        });
      if (stabs[step] === 'x')
        for (const pitch of [root + 12, third + 12, fifth])
          notes.push({ sound: 'stab', at, seconds: eighth * 0.5, pitch });
      for (const [drum, pattern] of Object.entries(drums))
        if (pattern[step] === 'x')
          notes.push({
            sound: drum as DrumSound,
            at,
            seconds: eighth * 0.5,
            pitch: 0,
          });
    }
  });
  return notes;
}
