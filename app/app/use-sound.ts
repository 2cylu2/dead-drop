'use client';
import { useEffect, useRef, useState } from 'react';
import { NoirAudio, type Cue } from '../lib/audio';
export type { Cue } from '../lib/audio';
const remember = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* Settings still work without storage. */ } };
export function useSound() {
  const [enabled, setEnabled] = useState(true), [music, setMusicState] = useState(true);
  const [volume, setVolumeState] = useState(30), [playing, setPlaying] = useState(false), [error, setError] = useState('');
  const engine = useRef<NoirAudio | null>(null);
  useEffect(() => {
    let alive = true;
    const audio = new NoirAudio({ onPlaying: value => { if (alive) { setPlaying(value); if (value) setError(''); } }, onError: () => { if (alive) setError('Audio is unavailable. You can keep playing.'); } });
    engine.current = audio;
    try {
      const soundOn = localStorage.getItem('dd_audio_enabled') !== 'false';
      const musicOn = localStorage.getItem('dd_music_enabled') !== 'false';
      const stored = localStorage.getItem('dd_volume'), value = stored === null ? 30 : Number(stored);
      audio.setEnabled(soundOn); setEnabled(soundOn);
      audio.setMusic(musicOn); setMusicState(musicOn);
      if (Number.isFinite(value) && value >= 0 && value <= 100) { audio.setVolume(value / 100); setVolumeState(value); }
    } catch { /* Default to enabled at a quiet volume. */ }
    const unlock = (event: Event) => {
      const target=event.target instanceof Element?event.target:null;
      if(target?.closest('[data-mutes-audio="true"]'))return;
      if (!document.hidden) audio.start();
    };
    const visibility = () => audio.setVisible(!document.hidden);
    document.addEventListener('pointerdown', unlock, true);
    document.addEventListener('keydown', unlock, true);
    document.addEventListener('visibilitychange', visibility);
    visibility();
    return () => {
      alive = false; engine.current = null; audio.dispose();
      document.removeEventListener('pointerdown', unlock, true);
      document.removeEventListener('keydown', unlock, true);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, []);
  function toggle() {
    const audio = engine.current; if (!audio) return;
    const value = !audio.enabled;
    setError(''); audio.setEnabled(value); setEnabled(value); remember('dd_audio_enabled', String(value));
    if (value) audio.start();
  }
  function toggleMusic() {
    const audio = engine.current; if (!audio) return;
    const value = !audio.music;
    setError(''); audio.setMusic(value); setMusicState(value); remember('dd_music_enabled', String(value));
    if (audio.enabled) audio.start();
  }
  function setVolume(value: number) {
    if (!Number.isFinite(value)) return;
    value = Math.max(0, Math.min(100, value));
    engine.current?.setVolume(value / 100); setVolumeState(value); remember('dd_volume', String(value));
    if (value > 0) engine.current?.start();
  }
  function play(cue: Cue) { engine.current?.play(cue); }
  return { enabled, music, volume, playing, toggle, toggleMusic, setVolume, play, error };
}
