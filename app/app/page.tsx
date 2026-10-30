'use client';
import { useEffect, useRef, useState } from 'react';
import { DISTRICTS, neighbors, type Action, type GameView } from '../lib/engine';
import { CityScene, HunterToken, Icon, Landmark, type IconName } from './visuals';
import { useSound, type Cue } from './use-sound';
const ACTIONS: { name: Action; description: string }[] = [
  { name: 'Investigate', description: 'Get a clue that narrows the Ghost’s location to two districts. Prepare a capture for a later round.' },
  { name: 'Set Trap', description: 'Watch this district for two Ghost moves. A sighting tells you exactly where it arrived and prepares your capture.' },
  { name: 'Capture', description: 'Spend your preparation to try catching the Ghost here. A miss means you’ll need to prepare again.' },
];
const friendlyError = (error: unknown) => error instanceof TypeError ? 'We couldn’t reach the room. Check your connection and try again.' : error instanceof Error ? error.message : 'Something went wrong. Please try again.';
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
      if(value.phase==='Captured')announce('Ghost caught.',value.winners.includes(value.you)?'Your preparation paid off. The full trail is now revealed.':'The case is closed. See who made the capture below.','capture','capture');
      else if(value.phase==='Escaped')announce('The Ghost got away.','Six rounds are up. The full trail is now revealed.','ghost','escape');
      else if(value.phase==='Resolution'&&sighting)announce('Your trap spotted the Ghost.',`It arrived at ${DISTRICTS[sighting.districts[0]]}. Check your notebook before the next move.`,'trap','trap');
      else if(value.phase==='Resolution'&&value.choice?.action==='Set Trap'&&value.trap)announce('Your trap is set.',`${DISTRICTS[value.trap.district]} is being watched. The Ghost has moved.`,'trap','trap');
      else if(value.phase==='Resolution')announce('Moves revealed.','The Ghost moved one step. Check the reports and your private clues.','pin','move');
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
        if(result.phase==='Planning'&&op==='lock')announce('Move locked.', 'You’re all set. Chat stays open while the others decide.','lock','lock');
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
  const startReason = !room ? '' : room.players.length < 2 ? 'Invite at least one other hunter to begin.' : room.players.some(p => !p.connected) ? 'Waiting for every hunter to reconnect.' : room.players.some(p => !p.ready) ? 'Waiting for everyone to press Ready.' : 'Everyone is ready. The host can start.';
  async function copyInvite() {
    if (!room) return;
    try { await navigator.clipboard.writeText(`${window.location.origin}/?room=${room.code}`); setCopied(true); }
    catch { setError(`Share this room code with your friends: ${room.code}`); }
  }
  return <main className={room?'app-shell':'app-shell landing-shell'}>
    <header><a className="wordmark" href="/"><span className="brand-symbol"><Icon name="ghost" size={34}/></span><span className="brand-text">DEAD<span>DROP</span><small>A GAME OF CLUES & BLUFFS</small></span></a><div className="header-right">{room ? <><span className="room-code">ROOM {room.code}</span><button className="quiet" onClick={copyInvite}>{copied ? 'Invite link copied' : 'Copy invite link'}</button></> : <span className="header-tagline">Find the Ghost. Trust your instincts.</span>}
      <details className="audio-settings"><summary aria-label={sound.enabled?'Sound settings, on':'Sound settings, off'}><Icon name={sound.enabled&&sound.volume>0?'sound':'mute'} size={18}/><span>Sound {sound.enabled&&sound.volume>0?'on':'off'}</span></summary><div className="audio-popover"><strong>A little atmosphere</strong><p>Soft cues for saved moves, sightings, and the end of a hunt. No background music.</p><button type="button" onClick={sound.toggle} aria-pressed={sound.enabled}>{sound.enabled?'Mute sound':'Enable sound'}</button><label htmlFor="sound-volume">Volume <output>{sound.volume}%</output></label><input id="sound-volume" aria-label="Sound volume" type="range" min="0" max="100" step="5" value={sound.volume} onChange={e=>sound.setVolume(Number(e.target.value))}/><small>Sound starts off. You’re in control.</small>{sound.error&&<p className="audio-error" role="alert">{sound.error}</p>}</div></details>
    </div></header>
    {error && <div className="notice" role="alert"><span>{error}</span><button className="quiet" onClick={() => setError('')}>Dismiss</button></div>}
    {room && now-last>12000 && <div className="notice" role="status"><span>We’ve lost touch with the room. Your last saved move is safe.</span><button onClick={sync}>Reconnect</button></div>}
    {feedback&&<div key={feedback.id} className="case-feedback" role="status" aria-live="polite"><span className="feedback-icon"><Icon name={feedback.icon} size={25}/></span><div><strong>{feedback.title}</strong><p>{feedback.detail}</p></div><button className="feedback-close" onClick={()=>setFeedback(null)} aria-label="Dismiss update">×</button></div>}
    {!room ? <section className="landing"><div className="intro"><div className="eyebrow">DEDUCTION. DECEPTION. ONE FUGITIVE.</div><h1>One city.<br />One <em>Ghost.</em><br />Your move.</h1><p>A fugitive is hiding in the city. Follow private clues, trade theories with other hunters, and prepare your capture before the Ghost slips away.</p><div className="tags"><span><Icon name="people" size={16}/>2–8 friends</span><span>6 rounds to find them</span><span>5–8 minutes</span></div><CityScene /></div><section className="panel entry"><span className="file-tab"><Icon name="folder" size={16}/> THE CASE FILE</span><div className="entry-topline"><span className="eyebrow">THE HUNT STARTS HERE</span><span className="entry-stamp">2–8 HUNTERS</span></div><h2>Get your crew together.</h2><p>Create a room and invite your friends, or enter a code to join their hunt.</p><label>Your name<input maxLength={24} value={name} onChange={e=>setName(e.target.value)} placeholder="What should we call you?" autoComplete="nickname" /></label><button className="primary" disabled={busy||!name.trim()} onClick={()=>command('create')}>Create a room <span>↗</span></button><div className="divider">ALREADY HAVE A CODE?</div><label>Room code<input value={code} maxLength={6} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="e.g. NIGHT2" className="code-input" /></label><button disabled={busy||!name.trim()||code.length!==6} onClick={()=>command('join')}>Join the hunt →</button><p className="local-tip">Testing on one device? Use a different browser or a private window for each player. Regular tabs share one hunter.</p></section></section> : me && <>
      <section className="match-heading"><div><div className="eyebrow">{ended?'CASE CLOSED':lobby?'YOUR CREW':`ROUND ${room.round} OF 6`}</div><h1>{room.phase==='Captured' ? room.winners.includes(room.you)?'You caught the Ghost.':'The Ghost was caught.' : room.phase==='Escaped'?'The Ghost got away.':lobby?'Who’s joining the hunt?':planning?'Choose your move.':'What happened.'}</h1><p>{lobby?'Share the invite link, then press Ready. The host starts when everyone is here.':ended?room.winners.length?`${room.winners.length>1?'Shared victory':'Winner'}: ${winnerNames}.`:'Six rounds without a capture. No hunter wins this time.':planning?me.locked?'Your move is locked. You can still chat while the others decide.':'Read your clue, talk it over, then choose a district and an action. Everyone moves together.':'Everyone’s moves are revealed below. Your private clues and any trap sighting are in your notebook.'}</p>{planning&&!me.locked&&<a className="move-link" href="#your-move">Choose an action ↓</a>}</div></section>{!lobby&&!ended&&<div className={`hunt-status ${planning?'status-planning':'status-reveal'}`}><div className="status-phase"><span className="status-dot"/><div><strong>{planning?'Choose your move':'Moves revealed'}</strong><span>Round {room.round} of 6 · {room.players.filter(p=>p.locked).length}/{room.players.length} locked</span></div></div><ol className="round-track" aria-label="Round progress">{Array.from({length:6},(_,i)=><li key={i} className={i+1===room.round?'current':i+1<room.round?'complete':''} aria-current={i+1===room.round?'step':undefined} aria-label={`Round ${i+1}${i+1===room.round?', current':''}`}>{i+1<room.round?<Icon name="check" size={12}/>:i+1}</li>)}</ol><a className="status-action" href="#your-move">{me.locked?'Your saved move':'Your move'} <Icon name="arrow" size={16}/></a><div className={`clock ${remaining<=15&&planning?'clock-urgent':''}`} role="timer" aria-label={`${remaining} seconds until ${planning?'moves are revealed':'the next round'}`}><strong>{remaining}<small>s</small></strong><span>{remaining===0?'Updating…':planning?'to choose':'next round'}</span></div></div>}
      {lobby && <section className="panel quick-start"><div className="eyebrow">THE SHORT VERSION</div><div className="briefing-grid"><div><span className="briefing-number">01 / THE LEAD</span><h2>Follow the clues.</h2><p>Each round brings a private clue. Share what you know, keep it secret, or bluff in chat.</p></div><div><span className="briefing-number">02 / THE PLAN</span><h2>Prepare your capture.</h2><p>Investigate for a stronger clue, or set a trap. An investigation or a triggered trap gets you ready to Capture.</p></div><div><span className="briefing-number">03 / THE PAYOFF</span><h2>Catch the Ghost.</h2><p>Move one step or stay. Capture in the right district to win. If several hunters succeed together, they share the win.</p></div></div><p className="muted">You have up to 75 seconds per round, or less if everyone locks early. After six rounds, the Ghost escapes. Groups of 2–4 use six districts; groups of 5–8 use twelve.</p></section>}
      <div className={`game-grid ${lobby?'lobby-grid':'match-grid'} ${room.phase==='Resolution'?'revealing':''} ${ended?'case-closed':''}` }><div className="main-column">
        <section className="panel city-panel"><div className="section-heading"><h2><Icon name="pin"/>{lobby?'Hunters':'The city'}</h2><span>{lobby?`${room.players.length} / 8 HUNTERS`:`${room.size} DISTRICTS`}</span></div>
          {!lobby && <><p className="map-instruction">You’re at <strong>{DISTRICTS[me.position]}</strong>. {ended?'The hunt is over. The Ghost’s trail is revealed below.':planning&&!me.locked?'Choose this district or either connected neighbor.':'Hunter positions are public. New choices stay secret until the reveal.'}</p><div className={`map ring-map size-${room.size}`} style={{gridTemplateColumns:`repeat(${cols}, minmax(0, 1fr))`,gridTemplateRows:`repeat(${rows}, minmax(100px, auto))`}} aria-label={`${room.size}-district ring. Districts connect in number order, including ${room.size} to 1.`}>
            <svg className="map-routes" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{map.map(([x,y],i)=>{const [nx,ny]=map[(i+1)%map.length];return <line key={i} x1={(x-.5)/cols*100} y1={(y-.5)/rows*100} x2={(nx-.5)/cols*100} y2={(ny-.5)/rows*100} />;})}</svg>
            {room.size===12 && <div className="map-center"><Icon name="ghost" size={36}/><span>THE GHOST</span><strong>{ended?DISTRICTS[room.ghost!]:'Somewhere out there'}</strong><small>{ended?'The trail is revealed below.':'Clues are private. Positions are public.'}</small></div>}
            {DISTRICTS.slice(0,room.size).map((district,i)=><button key={district} style={{gridColumn:map[i][0],gridRow:map[i][1]}} className={`district ${me.position===i?'occupied':''} ${destination===i&&planning?'selected':''} ${legal.includes(i)&&planning&&!me.locked?'available':''}`}  disabled={busy||!planning||me.locked||!legal.includes(i)} onClick={()=>setDestination(i)} aria-pressed={planning&&destination===i}><span className="district-number">{String(i+1).padStart(2,'0')}{me.position===i?' · YOU':''}</span><strong>{district}</strong><Landmark district={i}/><span className="district-hunters">{room.players.filter(p=>p.position===i).length>0?<><span className="district-tokens">{room.players.map((p,index)=>p.position===i?<HunterToken key={p.id} name={p.name} index={index} you={p.id===room.you}/>:null)}</span><span className="hunter-names">{room.players.filter(p=>p.position===i).map(p=>p.name).join(', ')}</span></>:<span className="empty-district">No hunters</span>}</span>{ended&&room.ghost===i&&<span className="ghost-marker"><Icon name="ghost" size={14}/>Ghost revealed</span>}{room.trap?.district===i && <span className="trap-marker"><Icon name="trap" size={12}/> Your trap</span>}</button>)}
          </div><details className="routes-text"><summary>District connections</summary><ul>{DISTRICTS.slice(0,room.size).map((d,i)=><li key={d}><strong>{i+1}. {d}</strong>: {neighbors(i,room.size).map(n=>`${n+1}. ${DISTRICTS[n]}`).join(' and ')}</li>)}</ul></details><p className="muted">{ended?`The Ghost was at ${DISTRICTS[room.ghost!]}.`:'The Ghost is hidden. Standing in the same district won’t reveal it.'}</p></>}
          <div className={`roster ${lobby?'':'match-roster'}`}>{room.players.map((p,index)=><div key={p.id}><HunterToken name={p.name} index={index} you={p.id===room.you}/><span className={`presence ${p.connected?'online':''}`} /><strong>{p.name}{p.id===room.you?' (you)':''}</strong><span>{p.id===room.host?'Host · ':''}{ended?room.winners.includes(p.id)?'Caught the Ghost':'Finished':lobby?!p.connected?'Disconnected':p.ready?'Ready':'Not ready':!p.connected?p.locked?'Away · move locked':'Disconnected':p.locked?'Move locked':'Choosing'}</span></div>)}</div>
          {lobby && <div className="lobby-actions"><p className="muted readiness-note" role="status">{startReason}</p><button disabled={busy} onClick={()=>command('ready',{ready:!me.ready})}>{me.ready?'Not ready yet':'Ready'}</button>{room.host===room.you && <button className="primary" disabled={busy||room.players.length<2||!room.players.every(p=>p.ready&&p.connected)} onClick={()=>command('start')}>Start the hunt →</button>}</div>}
        </section>
        {!lobby&&!ended && <section className="panel planning" id="your-move"><div className="section-heading"><h2><Icon name="arrow"/>Your next move</h2><span>ONLY YOU CAN SEE THIS</span></div><p className={`preparation ${room.prepared?'is-prepared':''}`}><Icon name={room.prepared?'capture':'lock'} size={18}/>{room.prepared?'Ready to capture · You have one prepared attempt.':'Not ready to capture · Investigate or trigger a trap first.'}</p><fieldset disabled={busy||!planning||me.locked}><label>Where will you go?<select value={destination} onChange={e=>setDestination(Number(e.target.value))}>{legal.map(d=><option key={d} value={d}>{d+1}. {DISTRICTS[d]}{d===me.position?' (stay here)':''}</option>)}</select></label><div className="action-options">{ACTIONS.map(a=><label className={`${action===a.name?'chosen':''} ${a.name==='Capture'&&!room.prepared?'unavailable':''}`} key={a.name}><span className="action-symbol"><Icon name={a.name==='Investigate'?'search':a.name==='Set Trap'?'trap':'capture'} size={24}/></span><input type="radio" name="action" value={a.name} checked={action===a.name} disabled={a.name==='Capture'&&!room.prepared} onChange={()=>setAction(a.name)} /><strong>{a.name}</strong><span className="action-check" aria-hidden="true"><Icon name="check" size={16}/></span><small>{a.name==='Capture'&&!room.prepared?'Prepare first: investigate or trigger a trap. Your preparation lasts until you use it.':a.description}</small></label>)}</div>{action==='Set Trap' && <p className="action-hint">{room.round===6?'Last round: the Ghost won’t move again, so a new trap won’t have time to trigger.':room.trap?`This will replace your trap at ${DISTRICTS[room.trap.district]}. Traps only trigger when the Ghost enters, not when you place them.`:'A trap only triggers when the Ghost enters this district. Placing one where it already stands won’t reveal it.'}</p>}<div className="button-row"><button onClick={()=>command('draft',{destination,action,revision:saved?.revision??0})}><Icon name="folder" size={16}/>Save choice</button><button className="primary" onClick={()=>command('lock',{destination,action,revision:saved?.revision??0})}><Icon name="lock" size={16}/>Lock my move</button></div></fieldset><p className="submission" role="status">{saved?`${saved.locked?'Locked':'Saved'}: ${DISTRICTS[saved.destination]} · ${saved.action==='None'?'No action':saved.action}.${dirty&&planning&&!me.locked?' Your changes aren’t saved yet.':''}`:'Nothing saved yet. If time runs out, you’ll stay here and take no action.'}</p><p className="muted">{planning?me.locked?'A locked move can’t be changed. Chat stays open.':'You can change a saved choice until you lock it or time runs out. A saved choice still counts if you don’t lock.':'The next round opens after this short reveal.'}</p></section>}
        {ended && <section className={`panel results-panel ${room.phase==='Captured'?'result-captured':'result-escaped'}`}><div className="result-seal"><Icon name={room.phase==='Captured'?'capture':'ghost'} size={35}/><span>{room.phase==='Captured'?'CASE CLOSED':'GOT AWAY'}</span></div><div className="eyebrow">THE GHOST’S TRAIL</div><h2>Here’s where it went.</h2><div className="path">{room.path?.map((d,i)=><div key={i}><span>ROUND {i+1}</span><strong>{DISTRICTS[d]}</strong></div>)}</div><p className="muted">Compare the trail with your clues. Your notebook and traps stay private.</p><button className="primary" disabled={busy} onClick={()=>command('create')}>Start a fresh room →</button><p className="muted">New room, new clues. Share its invite link so everyone can join and ready up again.</p></section>}
        {!lobby && <section className="panel ghost-rule"><h2>How the Ghost moves</h2><p>After an unsuccessful round, the Ghost moves <strong>one step toward fewer hunters</strong>. It compares its two neighboring districts. If the hunter counts match, it picks the lower district number.</p><p className="muted">Traps check for arrivals after that move. There’s no Ghost move after a capture or the final round. Use old clues and the public hunter positions to predict the next location.</p></section>}
        <section className="panel reports-panel"><div className="section-heading"><h2><Icon name="chat"/>What happened</h2><span>EVERYONE SEES THIS</span></div><div className="events">{room.events.length?room.events.slice().reverse().map((e,i)=><p key={i}><span>R{e.round}</span>{e.text}</p>):<p className="muted">The first report arrives when the hunt begins.</p>}</div></section>
      </div><aside>
        <section className="panel notebook"><span className="notebook-tab">FOR YOUR EYES ONLY</span><div className="section-heading"><h2><Icon name="folder"/>Your notebook</h2><span>PRIVATE</span></div><p className="muted">These clues are true. Check the round and timing—an old sighting doesn’t tell you where the Ghost is now.</p>{!lobby && <div className="trap-status"><strong>{room.trap?`Your trap: ${DISTRICTS[room.trap.district]}`:'No active trap'}</strong><p>{ended?'The hunt is over. Any remaining trap is no longer active.':room.trap?`Watching the next ${room.trap.remaining===1?'Ghost move':'two Ghost moves'}. You can keep it while taking another action.`:room.trapUpdates.at(-1)?.text || 'Set a trap to watch for an arrival. You can have one active at a time.'}</p></div>}<div className="clues">{room.notebook.length?room.notebook.slice().reverse().map((c,i)=><article key={`${c.round}-${c.type}`} className={c.type==='Trap'?'trap-clue':''}><div className="eyebrow">{c.type==='Trap'?`AFTER ROUND ${c.round} · TRAP SIGHTING`:`ROUND ${c.round} · ${c.type==='Opening'?'FIRST CLUE':'INVESTIGATION'}`}</div><p>{c.type==='Trap'?<>After the moves in round {c.round}, your trap spotted the Ghost at <strong>{DISTRICTS[c.districts[0]]}.</strong></>:c.type==='Opening'?<>Before the moves in round {c.round}, the Ghost was <strong>not in</strong> {c.districts.map(d=>DISTRICTS[d]).join(', ')}.</>:<>Before the Ghost moved in round {c.round}, it was in <strong>{DISTRICTS[c.districts[0]]} or {DISTRICTS[c.districts[1]]}.</strong></>}</p>{c.type==='Trap' && <small>It arrived here for round {c.round+1}. It can move again after that round.</small>}</article>):<p className="muted">Your first clue arrives when everyone starts.</p>}</div>{room.trapUpdates.length>0 && <details className="trap-history"><summary>Your trap updates</summary>{room.trapUpdates.slice().reverse().map((u,i)=><p key={i}><strong>Round {u.round}.</strong> {u.text}</p>)}</details>}</section>
        <section className="panel chat"><div className="section-heading"><h2><Icon name="chat"/>Room chat</h2><span>PUBLIC</span></div><p className="muted">Trade clues, make a deal, or bluff. Player claims aren’t verified.</p><div className="messages" ref={messages} aria-live="polite">{room.chat.length?room.chat.map((m,i)=><p key={i}><strong>{m.name}</strong><span>{m.text}</span></p>):<p className="muted">What’s your theory?</p>}</div><form onSubmit={async e=>{e.preventDefault();if(message.trim()&&await command('chat',{text:message}))setMessage('');}}><label className="sr-only" htmlFor="chat">Message everyone</label><input id="chat" value={message} maxLength={300} placeholder="What do you want them to believe?" onChange={e=>setMessage(e.target.value)} /><button disabled={busy||!message.trim()} aria-label="Send message"><Icon name="arrow" size={20}/></button></form></section>
        <button className="quiet leave" disabled={busy} onClick={()=>command('leave')}>{lobby?'Leave room':ended?'Leave results':'Leave for now'}</button>{!lobby&&!ended && <p className="muted leave-note">Your hunter stays in the game. Return in this browser to recover your clues, preparation, and saved move.</p>}
      </aside></div>
    </>}
    <footer><span>DEAD DROP / EVERY CLUE HAS A PAST.</span><span>{room?'Private clues. Public promises.':'A multiplayer hunt for 2–8 friends.'}</span></footer>
  </main>;
}
