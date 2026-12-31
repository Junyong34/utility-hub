import { SONGS, type SongId } from '../../domain/songs.ts';
import { renderSong } from './song-synth.ts';

/** 말소리나 진동을 덮지 않는 배경 음악의 크기 */
const VOLUME = 0.45;
const FADE_SECONDS = 0.5;
/** 시간이 얼마 안 남았을 때 노래를 이만큼 빠르게 튼다. */
const HURRY_RATE = 1.15;

/**
 * 노래를 한 곡씩 이어서 튼다. 브라우저가 소리를 막지 않도록 버튼을 누른
 * 순간에 만들어야 한다. 소리를 낼 수 없는 브라우저에서는 조용히 넘어간다.
 */
export class MusicPlayer {
  private readonly context: AudioContext;
  private readonly rendered = new Map<SongId, Promise<AudioBuffer>>();
  private wanted: SongId | null = null;
  private playing: {
    id: SongId;
    source: AudioBufferSourceNode;
    loudness: GainNode;
  } | null = null;
  private isMuted: boolean;
  private isHurrying = false;

  constructor(isMuted: boolean) {
    this.context = new AudioContext();
    this.isMuted = isMuted;
    document.addEventListener('visibilitychange', this.updateSound);
    this.updateSound();
  }

  /** 이미 나오는 노래면 끊지 않는다. */
  play(id: SongId) {
    this.wanted = id;
    void this.start();
  }

  stop() {
    this.wanted = null;
    this.fadeOut();
  }

  setMuted(isMuted: boolean) {
    this.isMuted = isMuted;
    this.updateSound();
    void this.start();
  }

  setHurrying(isHurrying: boolean) {
    this.isHurrying = isHurrying;
    if (this.playing) this.playing.source.playbackRate.value = this.rate;
  }

  dispose() {
    document.removeEventListener('visibilitychange', this.updateSound);
    this.wanted = null;
    void this.context.close();
  }

  private get rate() {
    return this.isHurrying ? HURRY_RATE : 1;
  }

  /** 꺼 두었거나 다른 탭을 볼 때는 소리 장치를 쉬게 한다. */
  private readonly updateSound = () => {
    if (this.context.state === 'closed') return;
    const isSilent = this.isMuted || document.hidden;
    void (isSilent ? this.context.suspend() : this.context.resume()).catch(
      () => undefined
    );
  };

  private async start() {
    const id = this.wanted;
    // 꺼 둔 동안에는 노래를 만들지 않는다.
    if (!id || this.isMuted || this.playing?.id === id) return;
    let rendering = this.rendered.get(id);
    if (!rendering) {
      rendering = renderSong(SONGS[id]);
      this.rendered.set(id, rendering);
    }
    const buffer = await rendering.catch(() => null);
    if (!buffer) {
      this.rendered.delete(id);
      return;
    }
    // 만드는 사이에 다른 노래로 바뀌었거나 이미 틀었으면 그만둔다.
    if (this.wanted !== id || this.playing?.id === id) return;
    this.fadeOut();
    const now = this.context.currentTime;
    const loudness = new GainNode(this.context, { gain: 0 });
    loudness.gain.setValueAtTime(0, now);
    loudness.gain.linearRampToValueAtTime(VOLUME, now + FADE_SECONDS);
    const source = new AudioBufferSourceNode(this.context, {
      buffer,
      loop: true,
      playbackRate: this.rate,
    });
    source.connect(loudness).connect(this.context.destination);
    source.start();
    this.playing = { id, source, loudness };
  }

  private fadeOut() {
    if (!this.playing) return;
    const { source, loudness } = this.playing;
    const now = this.context.currentTime;
    loudness.gain.cancelScheduledValues(now);
    loudness.gain.setValueAtTime(loudness.gain.value, now);
    loudness.gain.linearRampToValueAtTime(0, now + FADE_SECONDS);
    source.stop(now + FADE_SECONDS);
    this.playing = null;
  }
}
