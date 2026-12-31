import { useCallback, useEffect, useRef, useState } from 'react';

import { isHurrying } from '../../domain/machines.ts';
import type { MachineId } from '../../domain/machines.ts';
import { songFor, type SongChoice } from '../../domain/songs.ts';
import { MusicPlayer } from './music-player.ts';

const MUTED_KEY = 'zento:claw-machine:music-muted';

function readMuted() {
  try {
    return window.localStorage.getItem(MUTED_KEY) === '1';
  } catch {
    return false;
  }
}

function saveMuted(isMuted: boolean) {
  try {
    window.localStorage.setItem(MUTED_KEY, isMuted ? '1' : '0');
  } catch {
    // 저장이 막혀 있으면 이번 방문에만 적용한다.
  }
}

function createPlayer(isMuted: boolean) {
  try {
    return new MusicPlayer(isMuted);
  } catch {
    return null;
  }
}

/** 가게에 있는 동안 있는 곳에 맞는 노래를 튼다. */
export function useShopMusic({
  isInside,
  machine,
  secondsLeft,
}: {
  isInside: boolean;
  /** 하고 있는 기계. 가게를 둘러보는 중이면 null */
  machine: MachineId | null;
  secondsLeft: number | null;
}) {
  const player = useRef<MusicPlayer | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [choice, setChoice] = useState<SongChoice>('auto');
  const song = songFor(machine, choice);
  const isLate = isHurrying(secondsLeft);

  useEffect(() => {
    if (isInside) player.current?.play(song);
    else player.current?.stop();
  }, [isInside, song]);

  useEffect(() => {
    player.current?.setHurrying(isLate);
  }, [isLate]);

  useEffect(
    () => () => {
      player.current?.dispose();
      player.current = null;
    },
    []
  );

  /** 문을 여는 버튼에서 바로 불러야 브라우저가 소리를 막지 않는다. */
  const prepare = useCallback(() => {
    const wasMuted = readMuted();
    setIsMuted(wasMuted);
    player.current ??= createPlayer(wasMuted);
  }, []);

  const toggle = useCallback(() => {
    const next = !isMuted;
    setIsMuted(next);
    saveMuted(next);
    player.current?.setMuted(next);
  }, [isMuted]);

  return { isMuted, choice, prepare, toggle, setChoice };
}
