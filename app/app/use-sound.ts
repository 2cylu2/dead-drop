'use client';
import { useEffect, useRef, useState } from 'react';
export type Cue = 'save'|'lock'|'move'|'trap'|'capture'|'escape';
// Optional short cues, synthesized locally. No downloads, ambient loop or automatic playback.
export function useSound() {
  const [enabled,setEnabled]=useState(false), [volume,setVolumeState]=useState(30), [error,setError]=useState('');
  const audio=useRef<AudioContext|null>(null), on=useRef(false), level=useRef(.3);
  useEffect(()=>{try{const stored=localStorage.getItem('dd_volume');if(stored!==null){const n=Number(stored);if(Number.isFinite(n)&&n>=0&&n<=100){setVolumeState(n);level.current=n/100;}}}catch{/* Storage may be unavailable; sound remains optional. */}return()=>{audio.current?.close().catch(()=>{});};},[]);
  function play(cue:Cue) {
    const context=audio.current;
    if(!on.current||!context||context.state!=='running'||document.hidden||level.current===0)return;
    const notes:Record<Cue,number[]>={save:[440],lock:[330,440],move:[220,277],trap:[392,494,587],capture:[330,415,494,659],escape:[294,247,196]};
    try{notes[cue].forEach((frequency,i)=>{
      const oscillator=context.createOscillator(),gain=context.createGain();
      const start=context.currentTime+i*.085;
      oscillator.type='sine';oscillator.frequency.value=frequency;
      gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(level.current*.12,start+.012);gain.gain.exponentialRampToValueAtTime(.0001,start+.19);
      oscillator.connect(gain);gain.connect(context.destination);oscillator.start(start);oscillator.stop(start+.21);
      oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};
    });}catch{on.current=false;setEnabled(false);setError('Sound paused. You can keep playing silently.');}
  }
  async function toggle() {
    setError('');
    if(on.current){on.current=false;setEnabled(false);await audio.current?.suspend().catch(()=>{});return;}
    try {if(!audio.current)audio.current=new AudioContext();await audio.current.resume();if(audio.current.state!=='running')throw new Error('Audio paused');on.current=true;setEnabled(true);play('save');}
    catch {on.current=false;setEnabled(false);setError('Sound couldn’t start in this browser. You can keep playing silently.');}
  }
  function setVolume(value:number){setVolumeState(value);level.current=value/100;try{localStorage.setItem('dd_volume',String(value));}catch{/* Keep the control working without storage. */}}
  return {enabled,volume,toggle,setVolume,play,error};
}
