import {
  readSong,
  songSeconds,
  type Note,
  type Song,
  type Sound,
} from '../../domain/songs.ts';

/** 휴대폰 스피커에는 이 정도면 충분하고, 메모리는 노래마다 4MB 아래다. */
const SAMPLE_RATE = 32_000;
/** 마지막 음의 울림. 노래 처음에 겹쳐서 반복할 때 끊기지 않게 한다. */
const TAIL_SECONDS = 1;
/** 가장 큰 순간을 여기에 맞춰 소리가 찌그러지지 않고 곡마다 크기가 비슷하다. */
const PEAK = 0.8;

interface Voice {
  /** 겹쳐 울리는 파형. 배수는 기준 음에 견준 높이 */
  waves: readonly { type: OscillatorType; ratio: number; level: number }[];
  level: number;
  /** 소리가 거의 사라질 때까지 걸리는 시간. 없으면 음 길이만큼 울린다. */
  decay?: number;
  /** 이보다 높은 소리는 깎는다. */
  cutoff: number;
}

const VOICES: Readonly<
  Record<Exclude<Sound, 'kick' | 'snare' | 'hat' | 'tick'>, Voice>
> = {
  marimba: {
    waves: [
      { type: 'sine', ratio: 1, level: 1 },
      { type: 'sine', ratio: 4, level: 0.22 },
      { type: 'triangle', ratio: 2, level: 0.12 },
    ],
    level: 0.34,
    decay: 0.5,
    cutoff: 6000,
  },
  pluck: {
    waves: [
      { type: 'triangle', ratio: 1, level: 1 },
      { type: 'sawtooth', ratio: 1, level: 0.25 },
    ],
    level: 0.34,
    decay: 0.32,
    cutoff: 2600,
  },
  chip: {
    waves: [
      { type: 'square', ratio: 1, level: 0.7 },
      { type: 'square', ratio: 1.005, level: 0.35 },
    ],
    level: 0.13,
    cutoff: 4200,
  },
  bass: {
    waves: [
      { type: 'triangle', ratio: 1, level: 1 },
      { type: 'sine', ratio: 2, level: 0.3 },
    ],
    level: 0.36,
    cutoff: 900,
  },
  stab: {
    waves: [{ type: 'triangle', ratio: 1, level: 1 }],
    level: 0.075,
    decay: 0.18,
    cutoff: 3200,
  },
};

function playVoice(
  context: BaseAudioContext,
  { at, seconds, pitch }: Note,
  { waves, level, decay, cutoff }: Voice
) {
  const frequency = 440 * 2 ** ((pitch - 69) / 12);
  const length = decay ?? seconds;
  const filter = new BiquadFilterNode(context, {
    type: 'lowpass',
    frequency: cutoff,
  });
  const loudness = new GainNode(context, { gain: 0 });
  loudness.gain.setValueAtTime(0, at);
  loudness.gain.linearRampToValueAtTime(level, at + 0.006);
  if (decay === undefined) {
    loudness.gain.setValueAtTime(level, at + length * 0.6);
    loudness.gain.linearRampToValueAtTime(0, at + length);
  } else loudness.gain.exponentialRampToValueAtTime(0.0008, at + length);
  filter.connect(loudness).connect(context.destination);
  for (const wave of waves) {
    const part = new GainNode(context, { gain: wave.level });
    const oscillator = new OscillatorNode(context, {
      type: wave.type,
      frequency: frequency * wave.ratio,
    });
    oscillator.connect(part).connect(filter);
    oscillator.start(at);
    oscillator.stop(at + length);
  }
}

/** 북소리의 재료. 언제나 같은 소리가 나게 정해진 순서로 만든다. */
function createNoise(context: BaseAudioContext): AudioBuffer {
  const buffer = context.createBuffer(1, SAMPLE_RATE / 4, SAMPLE_RATE);
  const samples = buffer.getChannelData(0);
  let seed = 7;
  for (let i = 0; i < samples.length; i += 1) {
    seed = (seed * 16_807) % 2_147_483_647;
    samples[i] = (seed / 2_147_483_647) * 2 - 1;
  }
  return buffer;
}

function playNoise(
  context: BaseAudioContext,
  noise: AudioBuffer,
  at: number,
  {
    from,
    length,
    level,
  }: {
    /** 이보다 낮은 소리는 깎는다. */
    from: number;
    length: number;
    level: number;
  }
) {
  const source = new AudioBufferSourceNode(context, { buffer: noise });
  const filter = new BiquadFilterNode(context, {
    type: 'highpass',
    frequency: from,
  });
  const loudness = new GainNode(context, { gain: 0 });
  loudness.gain.setValueAtTime(level, at);
  loudness.gain.exponentialRampToValueAtTime(0.0008, at + length);
  source.connect(filter).connect(loudness).connect(context.destination);
  source.start(at, 0, length);
}

/** 음이 빠르게 떨어지는 소리. 큰북과 시계 소리에 쓴다. */
function playThump(
  context: BaseAudioContext,
  at: number,
  {
    from,
    to,
    length,
    level,
  }: { from: number; to: number; length: number; level: number }
) {
  const oscillator = new OscillatorNode(context, { frequency: from });
  oscillator.frequency.setValueAtTime(from, at);
  oscillator.frequency.exponentialRampToValueAtTime(to, at + length * 0.5);
  const loudness = new GainNode(context, { gain: 0 });
  loudness.gain.setValueAtTime(level, at);
  loudness.gain.exponentialRampToValueAtTime(0.0008, at + length);
  oscillator.connect(loudness).connect(context.destination);
  oscillator.start(at);
  oscillator.stop(at + length);
}

/**
 * 노래 한 바퀴를 미리 소리로 만들어 둔다. 게임 중에는 틀기만 하므로
 * 3D 화면이 느려지지 않는다. 음악 파일을 따로 받지 않는다.
 */
export async function renderSong(song: Song): Promise<AudioBuffer> {
  const length = Math.round(songSeconds(song) * SAMPLE_RATE);
  const context = new OfflineAudioContext(
    1,
    length + TAIL_SECONDS * SAMPLE_RATE,
    SAMPLE_RATE
  );
  const noise = createNoise(context);
  for (const note of readSong(song)) {
    const { sound, at } = note;
    if (sound === 'kick')
      playThump(context, at, { from: 150, to: 48, length: 0.2, level: 0.5 });
    else if (sound === 'tick')
      playThump(context, at, {
        from: 1900,
        to: 1200,
        length: 0.04,
        level: 0.1,
      });
    else if (sound === 'snare')
      playNoise(context, noise, at, { from: 1400, length: 0.13, level: 0.16 });
    else if (sound === 'hat')
      playNoise(context, noise, at, { from: 7000, length: 0.05, level: 0.09 });
    else playVoice(context, note, VOICES[sound]);
  }
  const rendered = (await context.startRendering()).getChannelData(0);
  const loop = new AudioBuffer({ length, sampleRate: SAMPLE_RATE });
  const samples = loop.getChannelData(0);
  samples.set(rendered.subarray(0, length));
  for (let i = length; i < rendered.length; i += 1)
    samples[i - length] += rendered[i];
  let loudest = 0;
  for (const sample of samples) loudest = Math.max(loudest, Math.abs(sample));
  if (loudest > 0)
    for (let i = 0; i < length; i += 1) samples[i] *= PEAK / loudest;
  return loop;
}
