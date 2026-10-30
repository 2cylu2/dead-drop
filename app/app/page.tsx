'use client';
import { useEffect, useRef, useState } from 'react';
import { DISTRICTS, neighbors, type Action, type GameView } from '../lib/engine';
import { CityScene, HunterToken, Icon, Landmark, type IconName } from './visuals';
import { useSound, type Cue } from './use-sound';
const ACTIONS: { name: Action; description: string }[] = [
  { name: 'Investigate', description: 'Get a clue naming two possible districts and prepare your next capture attempt. Works from anywhere.' },
  { name: 'Set Trap', description: 'Watch your chosen district for two Ghost moves. If the Ghost enters, you’ll get its exact location. This does not prepare a capture.' },
  { name: 'Capture', description: 'Try to capture the Ghost in your chosen district. Each attempt uses your preparation.' },
];
const friendlyError = (error: unknown) => error instanceof TypeError ? 'Connection lost. Check your connection and try again.' : error instanceof Error ? error.message : 'Something went wrong. Please try again.';
const positions = (size: number) => size === 6 ? [[1,1],[2,1],[3,1],[3,2],[2,2],[1,2]] : [[1,1],[2,1],[3,1],[4,1],[4,2],[4,3],[4,4],[3,4],[2,4],[1,4],[1,3],[1,2]];
export default function Game() {
  const sound = useSound();
  const [feedback,setFeedback] = useState<{id:number;title:string;detail:string;icon:IconName}|null>(null);
  const feedbackId=useRef(0);
  function announce(title:string,detail:string,icon:IconName,cue?:Cue){setFeedback({id:++feedbackId.current,title,detail,icon});if(cue)sound.play(cue);}
  useEffect(()=>{if(!feedback)return;const timeout=setTimeout(()=>setFeedback(null),5000);return()=>clearTimeout(timeout);},[feedback?.id]);
  const [room, setRoom] = useState<GameView | null>(null);
  const [code, setCode] = useState(''), [name, setName] = useState('');
  const [error, setError] = useState(''), [busy, setBusy] = useState(false), [copied, setCopied] = useState(false);
  const [destination, setDestination] = useState(0), [action, setAction] = useState<Action>('Investigate');
  const [message, setMessage] = useState(''), [now, setNow] = useState(Date.now()), [last, setLast] = useState(Date.now());
  const current = useRef<GameView | null>(null), polling = useRef(false), draftKey = useRef(''), retries = useRef(0);
  const clockOffset = useRef(0), generation = useRef(0), messages = useRef<HTMLDivElement>(null), connectionError = useRef('');
  function accept(value: GameView) {
    if (current.current?.code === value.code && current.current.version > value.version) return;
    const previous=current.current;
    const isNew = previous?.code !== value.code;
    if(isNew)setFeedback(null);
    else if(previous && previous.phaseId!==value.phaseId){
      const sighting=value.notebook.find(c=>c.type==='Trap'&&c.round===value.round);
      if(value.phase==='Captured')announce('Ghost caught.',value.winners.includes(value.you)?'You won. The Ghost’s route is shown below.':'See the winners and the Ghost’s route below.','capture','capture');
      else if(value.phase==='Escaped')announce('The Ghost escaped.','No capture after six rounds. The Ghost’s route is shown below.','ghost','escape');
      else if(value.phase==='Resolution'&&sighting)announce('Trap triggered.',`The Ghost entered ${DISTRICTS[sighting.districts[0]]}. Check your notebook.`,'trap','trap');
      else if(value.phase==='Resolution'&&value.choice?.action==='Set Trap'&&value.trap)announce('Your trap is set.',`Trap active at ${DISTRICTS[value.trap.district]}. The Ghost has moved.`,'trap','trap');
      else if(value.phase==='Resolution')announce('Moves revealed.','The Ghost moved one step. Check your clues and trap reports.','pin','move');
    }
    current.current = value; setRoom(value); setLast(Date.now()); setNow(Date.now()); retries.current = 0;
    clockOffset.current = value.serverTime - Date.now();
    localStorage.setItem('dd_room', value.code); setCode(value.code);
    const key = `${value.match}:${value.phaseId}:${value.choice?.revision ?? 0}`;
    if (draftKey.current !== key) {
      const me = value.players.find(p => p.id === value.you)!;
      setDestination(value.choice?.destination ?? me.position);
      setAction(value.choice?.action && value.choice.action !== 'None' ? value.choice.action : 'Investigate');
      draftKey.current = key;
    }
    if (isNew) { setCopied(false); setMessage(''); }
  }
  async function request(payload: Record<string, unknown>): Promise<GameView & { left?: boolean }> {
    const response = await fetch('/api/game', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    let data;
    try { data = await response.json() as GameView & { error?: string; left?: boolean }; }
    catch { throw new Error('The game couldn’t reply just now. Please try again.'); }
    if (!response.ok) throw new Error(data.error || 'That didn’t go through. Please try again.');
    return data;
  }
  async function sync() {
    if (polling.current || !current.current) return;
    polling.current = true;
    const code = current.current.code, started = generation.current;
    try { const value = await request({ op: 'sync', code }); if (generation.current === started && current.current?.code === code) { accept(value); const previousError=connectionError.current; if(previousError)setError(current=>current===previousError?'':current); connectionError.current=''; } }
    catch (e) { retries.current++; if (generation.current === started) { connectionError.current=friendlyError(e); setError(connectionError.current); } }
    finally { polling.current = false; }
  }
  async function command(op: string, extra: Record<string, unknown> = {}) {
    setBusy(true); setError(''); const r = current.current;
    const payload = { op, code: r?.code ?? code.trim().toUpperCase(), name: name || r?.players.find(p => p.id === r.you)?.name, match: r?.match, phaseId: r?.phaseId, requestId: crypto.randomUUID(), ...extra };
    try {
      let result;
      try { result = await request(payload); } catch (e) { if (e instanceof TypeError) result = await request(payload); else throw e; }
      if (result.left) { generation.current++; current.current = null; setRoom(null); localStorage.removeItem('dd_room'); setFeedback(null); }
      else { if (result.code !== r?.code) generation.current++; accept(result);
        if(result.phase==='Planning'&&op==='draft')announce('Choice saved.',`${DISTRICTS[result.choice!.destination]} · ${result.choice!.action}. You can still change it.`,'check','save');
        if(result.phase==='Planning'&&op==='lock')announce('Move locked.', 'Waiting for the other players. Chat stays open.','lock','lock');
      }
      return true;
    } catch (e) { setError(friendlyError(e)); await sync(); return false; }
    finally { setBusy(false); }
  }
  useEffect(() => {
    const invited = new URLSearchParams(window.location.search).get('room')?.trim().toUpperCase();
    const saved = invited || localStorage.getItem('dd_room'), started = generation.current;
    if (saved) { setCode(saved); request({ op: 'sync', code: saved }).then(v => { if (generation.current === started) accept(v); }).catch(e => { if (!invited) setError(friendlyError(e)); }); }
    const timer = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    let stopped = false; let timer: ReturnType<typeof setTimeout>;
    function schedule() { timer = setTimeout(async () => { if (!document.hidden) await sync(); if (!stopped) schedule(); }, Math.min(30000, 3000 * 2 ** retries.current) + Math.random() * 300); }
    schedule(); const wake = () => { if (!document.hidden) sync(); };
    document.addEventListener('visibilitychange', wake); window.addEventListener('online', wake);
    return () => { stopped = true; clearTimeout(timer); document.removeEventListener('visibilitychange', wake); window.removeEventListener('online', wake); };
  }, []);
  const ended = !!room && ['Captured', 'Escaped'].includes(room.phase);
  useEffect(() => { window.scrollTo(0, 0); }, [room?.code, ended, room?.phase === 'Lobby']);
  useEffect(() => { if (messages.current) messages.current.scrollTop = messages.current.scrollHeight; }, [room?.chat.at(-1)?.time]);
  const me = room?.players.find(p => p.id === room.you);
  const legal = me && room ? [me.position, ...neighbors(me.position, room.size)] : [];
  const planning = room?.phase === 'Planning', lobby = room?.phase === 'Lobby';
  const remaining = room?.deadline ? Math.max(0, Math.ceil((room.deadline - now - clockOffset.current) / 1000)) : 0;
  const saved = room?.choice, dirty = !!saved && (saved.destination !== destination || saved.action !== action);
  const winnerNames = room?.players.filter(p => room.winners.includes(p.id)).map(p => p.name).join(' & ');
  const map = positions(room?.size ?? 6), cols = room?.size === 12 ? 4 : 3, rows = room?.size === 12 ? 4 : 2;
  const startReason = !room ? '' : room.players.length < 2 ? 'Invite another player to start.' : room.players.some(p => !p.connected) ? 'Waiting for disconnected players.' : room.players.some(p => !p.ready) ? 'Waiting for everyone to get ready.' : room.host===room.you?'Everyone is ready. Start the game.':'Everyone is ready. Waiting for the host.';
  async function copyInvite() {
    if (!room) return;
    try { await navigator.clipboard.writeText(`${window.location.origin}/?room=${room.code}`); setCopied(true); }
    catch { setError(`Share this room code with your friends: ${room.code}`); }
  }
  return <main className={room?'app-shell':'app-shell landing-shell'}>
    <header><a className="wordmark" href="/"><span className="brand-symbol"><Icon name="ghost" size={34}/></span><span className="brand-text">DEAD<span>DROP</span></span></a><div className="header-right">{room && !lobby && <><span className="room-code">ROOM {room.code}</span><button className="quiet" onClick={copyInvite}>{copied ? 'Invite link copied' : 'Copy invite link'}</button></>}
      <details className="audio-settings"><summary aria-label={`Sound settings, ${!sound.enabled||sound.volume===0?'muted':sound.playing?'on':'ready'}`}><Icon name={sound.enabled&&sound.volume>0?'sound':'mute'} size={18}/><span>Sound {!sound.enabled||sound.volume===0?'muted':sound.playing?'on':'ready'}</span></summary><div className="audio-popover"><strong>Sound</strong><p>Quiet background music and game cues.</p><button type="button" data-mutes-audio={sound.enabled?'true':undefined} onClick={sound.toggle} aria-pressed={sound.enabled}>{sound.enabled?'Mute all sound':'Unmute sound'}</button><label className="music-toggle"><input type="checkbox" checked={sound.music} onChange={sound.toggleMusic}/>Background music</label><label htmlFor="sound-volume">Volume <output>{sound.volume}%</output></label><input id="sound-volume" aria-label="Sound volume" type="range" min="0" max="100" step="5" value={sound.volume} onChange={e=>sound.setVolume(Number(e.target.value))}/>{sound.enabled&&sound.volume>0&&!sound.playing&&!sound.error&&<small>Click anywhere to start audio.</small>}{sound.error&&<p className="audio-error" role="alert">{sound.error}</p>}</div></details>
    </div></header>
    {error && <div className="notice" role="alert"><span>{error}</span><button className="quiet" onClick={() => setError('')}>Dismiss</button></div>}
    {room && now-last>12000 && <div className="notice" role="status"><span>Connection lost. Your last saved choice still counts.</span><button onClick={sync}>Reconnect</button></div>}
    {feedback&&<div key={feedback.id} className="case-feedback" role="status" aria-live="polite"><span className="feedback-icon"><Icon name={feedback.icon} size={25}/></span><div><strong>{feedback.title}</strong><p>{feedback.detail}</p></div><button className="feedback-close" onClick={()=>setFeedback(null)} aria-label="Dismiss update">×</button></div>}
    {!room ? <section className="landing"><div className="intro"><div className="eyebrow">AFTER HOURS</div><h1>Find the<br /><em>Ghost.</em></h1><p>The Ghost is a fugitive hiding in the city. Follow private clues, outwit your friends, and make the capture.</p><div className="tags"><span><Icon name="people" size={16}/>2–8 friends</span><span>Up to 6 rounds</span><span>5–8 minutes</span></div><CityScene /></div><section className="panel entry"><span className="file-tab"><Icon name="folder" size={16}/> THE CASE FILE</span><div className="entry-topline"><span className="eyebrow">CREATE OR JOIN</span><span className="entry-stamp">2–8 PLAYERS</span></div><h2>Play with friends.</h2><p>Create a room to invite friends, or join with their room code.</p><label>Your name<input maxLength={24} value={name} onChange={e=>setName(e.target.value)} placeholder="Your name" autoComplete="nickname" /></label><button className="primary" disabled={busy||!name.trim()} onClick={()=>command('create')}>Create a room <span>↗</span></button><div className="divider">JOIN A ROOM</div><label>Room code<input value={code} maxLength={6} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="6 characters" className="code-input" /></label><button disabled={busy||!name.trim()||code.length!==6} onClick={()=>command('join')}>Join room →</button></section></section> : me && <>
      <section className="match-heading"><div><div className="eyebrow">{ended?'CASE CLOSED':lobby?'YOUR ROOM':`ROUND ${room.round} OF 6`}</div><h1>{room.phase==='Captured' ? room.winners.includes(room.you)?'You caught the Ghost.':'The Ghost was caught.' : room.phase==='Escaped'?'The Ghost escaped.':lobby?'Invite your friends.':planning?'Choose your move.':'Round results.'}</h1><p>{lobby?'Share the room code. Press Ready when you want to start.':ended?room.winners.length?`${room.winners.length>1?'Shared victory':'Winner'}: ${winnerNames}.`:'Six rounds without a capture. No one wins this game.':planning?me.locked?'Move locked. Waiting for the other players.':'Read your clue, then choose a district and an action. Everyone moves together.':'See everyone’s moves below. Check your notebook for new clues.'}</p>{planning&&!me.locked&&<a className="move-link" href="#your-move">Choose an action ↓</a>}</div>{lobby&&<div className="invite-card"><span>ROOM CODE</span><strong>{room.code}</strong><button onClick={copyInvite}>{copied?'Link copied':'Copy invite link'}</button></div>}</section>{!lobby&&!ended&&<div className={`hunt-status ${planning?'status-planning':'status-reveal'}`}><div className="status-phase"><span className="status-dot"/><div><strong>{planning?'Choose your move':'Moves revealed'}</strong><span>Round {room.round} of 6 · {planning?`${room.players.filter(p=>p.locked).length}/${room.players.length} locked`:'All moves revealed'}</span></div></div><ol className="round-track" aria-label="Round progress">{Array.from({length:6},(_,i)=><li key={i} className={i+1===room.round?'current':i+1<room.round?'complete':''} aria-current={i+1===room.round?'step':undefined} aria-label={`Round ${i+1}${i+1===room.round?', current':''}`}>{i+1<room.round?<Icon name="check" size={12}/>:i+1}</li>)}</ol><a className="status-action" href="#your-move">{planning?me.locked?'Your saved choice':'Choose action':'Your result'} <Icon name="arrow" size={16}/></a><div className={`clock ${remaining<=15&&planning?'clock-urgent':''}`} role="timer" aria-label={`${remaining} seconds until ${planning?'moves are revealed':'the next round'}`}><strong>{remaining}<small>s</small></strong><span>{remaining===0?'Updating…':planning?'to choose':'next round'}</span></div></div>}
      {lobby && <section className="panel quick-start"><div className="eyebrow">HOW TO PLAY</div><div className="briefing-grid"><div><span className="briefing-number">01 / READ</span><h2>Follow the clues.</h2><p>The Ghost is a fugitive. Each round, your private clue rules out some districts. Share what you know, keep it secret, or lie in chat.</p></div><div><span className="briefing-number">02 / PREPARE</span><h2>Investigate first.</h2><p>Choose Investigate to get a stronger clue and unlock one capture attempt for a later round. A miss means you must investigate again.</p></div><div><span className="briefing-number">03 / CAPTURE</span><h2>Catch the Ghost.</h2><p>Stay or move to a connected district, then choose Capture. Only players who capture the Ghost win; captures in the same round share victory. If the Ghost escapes, everyone loses.</p></div></div><p className="muted">Each round lasts up to 75 seconds and ends early when everyone locks. You have six rounds to capture the Ghost. The map has six districts for 2–4 players, or twelve for 5–8.</p></section>}
      <div className={`game-grid ${lobby?'lobby-grid':'match-grid'} ${room.phase==='Resolution'?'revealing':''} ${ended?'case-closed':''}` }><div className="main-column">
        <section className="panel city-panel"><div className="section-heading"><h2><Icon name="pin"/>{lobby?'Players':'The city'}</h2><span>{lobby?`${room.players.length} / 8 PLAYERS`:`${room.size} DISTRICTS`}</span></div>
          {!lobby && <><p className="map-instruction">Your district: <strong>{DISTRICTS[me.position]}</strong>. {ended?'Game over. The Ghost’s route is shown below.':planning&&!me.locked?'Stay here or choose a connected district.':'Player positions are public. This round’s choices stay private until the reveal.'}</p><div className={`map ring-map size-${room.size}`} style={{gridTemplateColumns:`repeat(${cols}, minmax(0, 1fr))`,gridTemplateRows:`repeat(${rows}, minmax(100px, auto))`}} aria-label={`${room.size}-district ring. Districts connect in number order, including ${room.size} to 1.`}>
            <svg className="map-routes" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{map.map(([x,y],i)=>{const [nx,ny]=map[(i+1)%map.length];return <line key={i} x1={(x-.5)/cols*100} y1={(y-.5)/rows*100} x2={(nx-.5)/cols*100} y2={(ny-.5)/rows*100} />;})}</svg>
            {room.size===12 && <div className="map-center"><Icon name="ghost" size={36}/><span>THE GHOST</span><strong>{ended?DISTRICTS[room.ghost!]:'Location unknown'}</strong><small>{ended?'The trail is revealed below.':'Use your clues to narrow it down.'}</small></div>}
            {DISTRICTS.slice(0,room.size).map((district,i)=><button key={district} style={{gridColumn:map[i][0],gridRow:map[i][1]}} className={`district ${me.position===i?'occupied':''} ${destination===i&&planning?'selected':''} ${legal.includes(i)&&planning&&!me.locked?'available':''}`}  disabled={busy||!planning||me.locked||!legal.includes(i)} onClick={()=>setDestination(i)} aria-pressed={planning&&destination===i}><span className="district-number">{String(i+1).padStart(2,'0')}{me.position===i?' · YOU':''}</span><strong>{district}</strong><Landmark district={i}/><span className="district-hunters">{room.players.filter(p=>p.position===i).length>0?<><span className="district-tokens">{room.players.map((p,index)=>p.position===i?<HunterToken key={p.id} name={p.name} index={index} you={p.id===room.you}/>:null)}</span><span className="hunter-names">{room.players.filter(p=>p.position===i).map(p=>p.name).join(', ')}</span></>:<span className="empty-district">No players</span>}</span>{ended&&room.ghost===i&&<span className="ghost-marker"><Icon name="ghost" size={14}/>Ghost revealed</span>}{room.trap?.district===i && <span className="trap-marker"><Icon name="trap" size={12}/> Your trap</span>}</button>)}
          </div><details className="routes-text"><summary>District connections</summary><ul>{DISTRICTS.slice(0,room.size).map((d,i)=><li key={d}><strong>{i+1}. {d}</strong>: {neighbors(i,room.size).map(n=>`${n+1}. ${DISTRICTS[n]}`).join(' and ')}</li>)}</ul></details><p className="muted">{ended?`The Ghost was at ${DISTRICTS[room.ghost!]}.`:'Being in the same district does not reveal or capture the Ghost.'}</p></>}
          <div className={`roster ${lobby?'':'match-roster'}`}>{room.players.map((p,index)=><div key={p.id}><HunterToken name={p.name} index={index} you={p.id===room.you}/><span className={`presence ${p.connected?'online':''}`} /><strong>{p.name}{p.id===room.you?' (you)':''}</strong><span>{p.id===room.host?'Host · ':''}{ended?room.winners.includes(p.id)?'Caught the Ghost':'Finished':lobby?!p.connected?'Disconnected':p.ready?'Ready':'Not ready':!p.connected?p.locked?'Away · move locked':'Disconnected':planning?p.locked?'Locked':'Choosing':'Revealed'}</span></div>)}</div>
          {lobby && <div className="lobby-actions"><p className="muted readiness-note" role="status">{startReason}</p><button disabled={busy} onClick={()=>command('ready',{ready:!me.ready})}>{me.ready?'Not ready yet':'Ready'}</button>{room.host===room.you && <button className="primary" disabled={busy||room.players.length<2||!room.players.every(p=>p.ready&&p.connected)} onClick={()=>command('start')}>Start game →</button>}</div>}
        </section>
        {!lobby&&!ended && <section className="panel planning" id="your-move"><div className="section-heading"><h2><Icon name="arrow"/>Your next move</h2><span>PRIVATE</span></div><p className={`preparation ${room.prepared?'is-prepared':''}`}><Icon name={room.prepared?'capture':'lock'} size={18}/>{room.prepared?'Ready to capture · One attempt available.':'Investigate to unlock one capture attempt.'}</p><fieldset disabled={busy||!planning||me.locked}><label>Move to<select value={destination} onChange={e=>setDestination(Number(e.target.value))}>{legal.map(d=><option key={d} value={d}>{d+1}. {DISTRICTS[d]}{d===me.position?' (stay here)':''}</option>)}</select></label><div className="action-options">{ACTIONS.map(a=><label className={`${action===a.name?'chosen':''} ${a.name==='Capture'&&!room.prepared?'unavailable':''}`} key={a.name}><span className="action-symbol"><Icon name={a.name==='Investigate'?'search':a.name==='Set Trap'?'trap':'capture'} size={24}/></span><input type="radio" name="action" value={a.name} checked={action===a.name} disabled={a.name==='Capture'&&!room.prepared} onChange={()=>setAction(a.name)} /><strong>{a.name}</strong><span className="action-check" aria-hidden="true"><Icon name="check" size={16}/></span><small>{a.name==='Capture'&&!room.prepared?'Investigate first. You stay ready until you attempt a capture.':a.description}</small></label>)}</div>{action==='Set Trap' && <p className="action-hint">{room.round===6?'Final round: a new trap won’t have time to trigger. Choose another action.':room.trap?`This will replace your trap at ${DISTRICTS[room.trap.district]}. It triggers only when the Ghost enters.`:'The trap triggers when the Ghost enters this district, not when you place it.'}</p>}<div className="button-row"><button onClick={()=>command('draft',{destination,action,revision:saved?.revision??0})}><Icon name="folder" size={16}/>Save choice</button><button className="primary" onClick={()=>command('lock',{destination,action,revision:saved?.revision??0})}><Icon name="lock" size={16}/>Lock my move</button></div></fieldset><p className="submission" role="status">{saved?saved.action==='None'?`Timeout: stayed at ${DISTRICTS[saved.destination]} · No action.`:`${saved.locked?'Locked':'Saved'}: ${DISTRICTS[saved.destination]} · ${saved.action}.${dirty&&planning&&!me.locked?' Unsaved changes.':''}`:'No choice saved. At timeout, you’ll stay here and take no action.'}</p><p className="muted">{planning?me.locked?'Locked choices cannot change. You can still chat.':'Saved choices count at timeout. Lock when you’re ready; a locked choice cannot change.':'The next round starts when the timer ends.'}</p></section>}
        {ended && <section className={`panel results-panel ${room.phase==='Captured'?'result-captured':'result-escaped'}`}><div className="result-seal"><Icon name={room.phase==='Captured'?'capture':'ghost'} size={35}/><span>{room.phase==='Captured'?'CASE CLOSED':'GOT AWAY'}</span></div><div className="eyebrow">THE GHOST’S TRAIL</div><h2>The Ghost’s route</h2><div className="path">{room.path?.map((d,i)=><div key={i}><span>ROUND {i+1}</span><strong>{DISTRICTS[d]}</strong></div>)}</div><p className="muted">Compare the route with your clues. Your notebook stays private.</p><button className="primary" disabled={busy} onClick={()=>command('create')}>Create a new room →</button><p className="muted">Share the new room code to play again.</p></section>}
        {!lobby && <section className="panel ghost-rule"><h2>Predict the Ghost’s next district</h2><p>After an unsuccessful round, the Ghost moves to a <strong>connected district with fewer players</strong>. If both neighbors have the same number, it chooses the lower district number.</p><p className="muted">The Ghost stays in one district during each round, then moves one step. Use earlier clues and everyone’s positions to predict where it goes next.</p></section>}
        <section className="panel reports-panel"><div className="section-heading"><h2><Icon name="chat"/>Round log</h2><span>PUBLIC</span></div><div className="events">{room.events.length?room.events.slice().reverse().map((e,i)=><p key={i}><span>R{e.round}</span>{e.text}</p>):<p className="muted">Moves will appear here when the game starts.</p>}</div></section>
      </div><aside>
        <section className="panel notebook"><span className="notebook-tab">YOUR CLUES</span><div className="section-heading"><h2><Icon name="folder"/>Your notebook</h2><span>PRIVATE</span></div><p className="muted">Clues describe the round shown. The Ghost moves between rounds, so older clues may no longer show its location.</p>{!lobby && <div className="trap-status"><strong>{room.trap?`Your trap: ${DISTRICTS[room.trap.district]}`:'No trap set'}</strong><p>{ended?'Game over. Traps are no longer active.':room.trap?`Watching the next ${room.trap.remaining===1?'Ghost move':'two Ghost moves'}. You can take another action while it stays active.`:room.trapUpdates.at(-1)?.text || 'Set Trap watches one district. You can have one active trap.'}</p></div>}<div className="clues">{room.notebook.length?room.notebook.slice().reverse().map((c,i)=><article key={`${c.round}-${c.type}`} className={c.type==='Trap'?'trap-clue':''}><div className="eyebrow">{c.type==='Trap'?`AFTER ROUND ${c.round} · TRAP SIGHTING`:`ROUND ${c.round} · ${c.type==='Opening'?'OPENING CLUE':'INVESTIGATION'}`}</div><p>{c.type==='Trap'?<>The Ghost entered <strong>{DISTRICTS[c.districts[0]]}.</strong></>:c.type==='Opening'?<>In round {c.round}, the Ghost was <strong>not in</strong> {c.districts.map(d=>DISTRICTS[d]).join(', ')}.</>:<>In round {c.round}, the Ghost was in <strong>{DISTRICTS[c.districts[0]]} or {DISTRICTS[c.districts[1]]}.</strong></>}</p>{c.type==='Trap' && <small>Location at the start of round {c.round+1}.</small>}</article>):<p className="muted">Your first clue appears when the game starts.</p>}</div>{room.trapUpdates.length>0 && <details className="trap-history"><summary>Your trap updates</summary>{room.trapUpdates.slice().reverse().map((u,i)=><p key={i}><strong>Round {u.round}.</strong> {u.text}</p>)}</details>}</section>
        <section className="panel chat"><div className="section-heading"><h2><Icon name="chat"/>Room chat</h2><span>PUBLIC</span></div><p className="muted">Share clues or lie. Everyone in the room can read this chat.</p><div className="messages" ref={messages} aria-live="polite">{room.chat.length?room.chat.map((m,i)=><p key={i}><strong>{m.name}</strong><span>{m.text}</span></p>):<p className="muted">No messages yet.</p>}</div><form onSubmit={async e=>{e.preventDefault();if(message.trim()&&await command('chat',{text:message}))setMessage('');}}><label className="sr-only" htmlFor="chat">Message everyone</label><input id="chat" value={message} maxLength={300} placeholder="Message the room" onChange={e=>setMessage(e.target.value)} /><button disabled={busy||!message.trim()} aria-label="Send message"><Icon name="arrow" size={20}/></button></form></section>
        <button className="quiet leave" disabled={busy} onClick={()=>command('leave')}>{lobby?'Leave room':ended?'Leave results':'Leave for now'}</button>{!lobby&&!ended && <p className="muted leave-note">You stay in the game. Return in this browser to continue.</p>}
      </aside></div>
    </>}
    <footer><span>DEAD DROP</span><span>{room?'Private clues · Public chat':'A game for 2–8 players.'}</span></footer>
  </main>;
}
