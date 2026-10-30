'use client';
import { useEffect, useRef, useState } from 'react';
import { DISTRICTS, neighbors, type Action, type GameView } from '../lib/engine';
const ACTIONS: { name: Action; description: string }[] = [
  { name: 'Investigate', description: 'Get a clue that narrows the Ghost’s location to two districts. Prepare a capture for a later round.' },
  { name: 'Set Trap', description: 'Watch this district for two Ghost moves. A sighting tells you exactly where it arrived and prepares your capture.' },
  { name: 'Capture', description: 'Spend your preparation to try catching the Ghost here. A miss means you’ll need to prepare again.' },
];
const friendlyError = (error: unknown) => error instanceof TypeError ? 'We couldn’t reach the room. Check your connection and try again.' : error instanceof Error ? error.message : 'Something went wrong. Please try again.';
const positions = (size: number) => size === 6 ? [[1,1],[2,1],[3,1],[3,2],[2,2],[1,2]] : [[1,1],[2,1],[3,1],[4,1],[4,2],[4,3],[4,4],[3,4],[2,4],[1,4],[1,3],[1,2]];
export default function Game() {
  const [room, setRoom] = useState<GameView | null>(null);
  const [code, setCode] = useState(''), [name, setName] = useState('');
  const [error, setError] = useState(''), [busy, setBusy] = useState(false), [copied, setCopied] = useState(false);
  const [destination, setDestination] = useState(0), [action, setAction] = useState<Action>('Investigate');
  const [message, setMessage] = useState(''), [now, setNow] = useState(Date.now()), [last, setLast] = useState(Date.now());
  const current = useRef<GameView | null>(null), polling = useRef(false), draftKey = useRef(''), retries = useRef(0);
  const clockOffset = useRef(0), generation = useRef(0), messages = useRef<HTMLDivElement>(null), connectionError = useRef('');
  function accept(value: GameView) {
    if (current.current?.code === value.code && current.current.version > value.version) return;
    const isNew = current.current?.code !== value.code;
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
      if (result.left) { generation.current++; current.current = null; setRoom(null); localStorage.removeItem('dd_room'); }
      else { if (result.code !== r?.code) generation.current++; accept(result); }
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
  useEffect(() => { window.scrollTo(0, 0); }, [room?.code, ended]);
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
  return <main>
    <header><a className="wordmark" href="/">DEAD<span>DROP</span><small>A GAME OF CLUES & BLUFFS</small></a><div className="header-right">{room ? <><span className="room-code">ROOM {room.code}</span><button className="quiet" onClick={copyInvite}>{copied ? 'Invite link copied' : 'Copy invite link'}</button></> : <span className="header-tagline">Find the Ghost. Trust your instincts.</span>}</div></header>
    {error && <div className="notice" role="alert"><span>{error}</span><button className="quiet" onClick={() => setError('')}>Dismiss</button></div>}
    {room && now-last>12000 && <div className="notice" role="status"><span>We’ve lost touch with the room. Your last saved move is safe.</span><button onClick={sync}>Reconnect</button></div>}
    {!room ? <section className="landing"><div className="intro"><div className="eyebrow">DEDUCTION. DECEPTION. ONE FUGITIVE.</div><h1>The city has<br />a <em>Ghost.</em><br />Find it first.</h1><p>A fugitive is hiding in the city. Follow private clues, trade theories with other hunters, and prepare your capture before the Ghost slips away.</p><div className="tags"><span>2–8 friends</span><span>Up to 6 rounds</span><span>About 5–8 minutes</span></div><div className="city-decoration" aria-hidden="true">01 ── 02 ── 03<br />│ &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;│<br />06 ── 05 ── 04</div></div><section className="panel entry"><div className="eyebrow">THE HUNT STARTS HERE</div><h2>Get your crew together.</h2><p>Create a room and invite your friends, or enter a code to join their hunt.</p><label>Your name<input maxLength={24} value={name} onChange={e=>setName(e.target.value)} placeholder="What should we call you?" autoComplete="nickname" /></label><button className="primary" disabled={busy||!name.trim()} onClick={()=>command('create')}>Create a room <span>↗</span></button><div className="divider">ALREADY HAVE A CODE?</div><label>Room code<input value={code} maxLength={6} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="e.g. NIGHT2" className="code-input" /></label><button disabled={busy||!name.trim()||code.length!==6} onClick={()=>command('join')}>Join the hunt →</button><p className="local-tip">Testing on one device? Use a different browser or a private window for each player. Regular tabs share one hunter.</p></section></section> : me && <>
      <section className="match-heading"><div><div className="eyebrow">{ended?'CASE CLOSED':lobby?'YOUR CREW':`ROUND ${room.round} OF 6`}</div><h1>{room.phase==='Captured' ? room.winners.includes(room.you)?'You caught the Ghost.':'The Ghost was caught.' : room.phase==='Escaped'?'The Ghost got away.':lobby?'Who’s joining the hunt?':planning?'Choose your move.':'What happened.'}</h1><p>{lobby?'Share the invite link, then press Ready. The host starts when everyone is here.':ended?room.winners.length?`${room.winners.length>1?'Shared victory':'Winner'}: ${winnerNames}.`:'Six rounds without a capture. No hunter wins this time.':planning?me.locked?'Your move is locked. You can still chat while the others decide.':'Read your clue, talk it over, then choose a district and an action. Everyone moves together.':'Everyone’s moves are revealed below. Your private clues and any trap sighting are in your notebook.'}</p>{planning&&!me.locked&&<a className="move-link" href="#your-move">Choose an action ↓</a>}</div>{room.deadline && <div className="clock" role="timer" aria-label={`${remaining} seconds until ${planning?'moves are revealed':'the next round'}`}><strong>{remaining}<small>s</small></strong><span>{planning?'To choose':'Next round'}</span></div>}</section>
      {lobby && <section className="panel quick-start"><div className="eyebrow">THE SHORT VERSION</div><div className="briefing-grid"><div><h2>Follow the clues.</h2><p>Each round brings a private clue. Share what you know, keep it secret, or bluff in chat.</p></div><div><h2>Prepare your capture.</h2><p>Investigate for a stronger clue, or set a trap. An investigation or a triggered trap gets you ready to Capture.</p></div><div><h2>Catch the Ghost.</h2><p>Move one step or stay. Capture in the right district to win. If several hunters succeed together, they share the win.</p></div></div><p className="muted">You have up to 75 seconds per round, or less if everyone locks early. After six rounds, the Ghost escapes. Groups of 2–4 use six districts; groups of 5–8 use twelve.</p></section>}
      <div className={`game-grid ${lobby?'lobby-grid':'match-grid'}`}><div className="main-column">
        <section className="panel"><div className="section-heading"><h2>{lobby?'Hunters':'The city'}</h2><span>{lobby?`${room.players.length} / 8 HUNTERS`:`${room.size} DISTRICTS`}</span></div>
          {!lobby && <><p className="map-instruction">You’re at <strong>{DISTRICTS[me.position]}</strong>. {planning&&!me.locked?'Choose this district or either connected neighbor.':'Hunter positions are public. New choices stay secret until the reveal.'}</p><div className={`map ring-map size-${room.size}`} style={{gridTemplateColumns:`repeat(${cols}, minmax(0, 1fr))`,gridTemplateRows:`repeat(${rows}, minmax(100px, auto))`}} aria-label={`${room.size}-district ring. Districts connect in number order, including ${room.size} to 1.`}>
            <svg className="map-routes" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{map.map(([x,y],i)=>{const [nx,ny]=map[(i+1)%map.length];return <line key={i} x1={(x-.5)/cols*100} y1={(y-.5)/rows*100} x2={(nx-.5)/cols*100} y2={(ny-.5)/rows*100} />;})}</svg>
            {room.size===12 && <div className="map-center"><span>THE GHOST</span><strong>{ended?DISTRICTS[room.ghost!]:'Somewhere in the city'}</strong><small>{ended?'The trail is revealed below.':'Clues are private. Positions are public.'}</small></div>}
            {DISTRICTS.slice(0,room.size).map((district,i)=><button key={district} style={{gridColumn:map[i][0],gridRow:map[i][1]}} className={`district ${me.position===i?'occupied':''} ${destination===i&&planning?'selected':''}`} disabled={busy||!planning||me.locked||!legal.includes(i)} onClick={()=>setDestination(i)} aria-pressed={planning&&destination===i}><span className="district-number">{String(i+1).padStart(2,'0')}{me.position===i?' · YOU':''}</span><strong>{district}</strong><span className="district-hunters">{room.players.filter(p=>p.position===i).map(p=>p.name).join(', ')||'No hunters'}</span>{room.trap?.district===i && <span className="trap-marker">Your trap</span>}</button>)}
          </div><details className="routes-text"><summary>District connections</summary><ul>{DISTRICTS.slice(0,room.size).map((d,i)=><li key={d}><strong>{i+1}. {d}</strong>: {neighbors(i,room.size).map(n=>`${n+1}. ${DISTRICTS[n]}`).join(' and ')}</li>)}</ul></details><p className="muted">{ended?`The Ghost was at ${DISTRICTS[room.ghost!]}.`:'The Ghost is hidden. Standing in the same district won’t reveal it.'}</p></>}
          <div className={`roster ${lobby?'':'match-roster'}`}>{room.players.map(p=><div key={p.id}><span className={`presence ${p.connected?'online':''}`} /><strong>{p.name}{p.id===room.you?' (you)':''}</strong><span>{p.id===room.host?'Host · ':''}{lobby?!p.connected?'Disconnected':p.ready?'Ready':'Not ready':!p.connected?p.locked?'Away · move locked':'Disconnected':p.locked?'Move locked':'Choosing'}</span></div>)}</div>
          {lobby && <div className="lobby-actions"><p className="muted readiness-note" role="status">{startReason}</p><button disabled={busy} onClick={()=>command('ready',{ready:!me.ready})}>{me.ready?'Not ready yet':'Ready'}</button>{room.host===room.you && <button className="primary" disabled={busy||room.players.length<2||!room.players.every(p=>p.ready&&p.connected)} onClick={()=>command('start')}>Start the hunt →</button>}</div>}
        </section>
        {!lobby&&!ended && <section className="panel planning" id="your-move"><div className="section-heading"><h2>Your next move</h2><span>ONLY YOU CAN SEE THIS</span></div><p className={`preparation ${room.prepared?'is-prepared':''}`}>{room.prepared?'Ready to capture · You have one prepared attempt.':'Not ready to capture · Investigate or trigger a trap first.'}</p><fieldset disabled={busy||!planning||me.locked}><label>Where will you go?<select value={destination} onChange={e=>setDestination(Number(e.target.value))}>{legal.map(d=><option key={d} value={d}>{d+1}. {DISTRICTS[d]}{d===me.position?' (stay here)':''}</option>)}</select></label><div className="action-options">{ACTIONS.map(a=><label className={`${action===a.name?'chosen':''} ${a.name==='Capture'&&!room.prepared?'unavailable':''}`} key={a.name}><input type="radio" name="action" value={a.name} checked={action===a.name} disabled={a.name==='Capture'&&!room.prepared} onChange={()=>setAction(a.name)} /><strong>{a.name}</strong><small>{a.name==='Capture'&&!room.prepared?'Prepare first: investigate or trigger a trap. Your preparation lasts until you use it.':a.description}</small></label>)}</div>{action==='Set Trap' && <p className="action-hint">{room.round===6?'Last round: the Ghost won’t move again, so a new trap won’t have time to trigger.':room.trap?`This will replace your trap at ${DISTRICTS[room.trap.district]}. Traps only trigger when the Ghost enters, not when you place them.`:'A trap only triggers when the Ghost enters this district. Placing one where it already stands won’t reveal it.'}</p>}<div className="button-row"><button onClick={()=>command('draft',{destination,action,revision:saved?.revision??0})}>Save choice</button><button className="primary" onClick={()=>command('lock',{destination,action,revision:saved?.revision??0})}>Lock my move →</button></div></fieldset><p className="submission" role="status">{saved?`${saved.locked?'Locked':'Saved'}: ${DISTRICTS[saved.destination]} · ${saved.action==='None'?'No action':saved.action}.${dirty&&planning&&!me.locked?' Your changes aren’t saved yet.':''}`:'Nothing saved yet. If time runs out, you’ll stay here and take no action.'}</p><p className="muted">{planning?me.locked?'A locked move can’t be changed. Chat stays open.':'You can change a saved choice until you lock it or time runs out. A saved choice still counts if you don’t lock.':'The next round opens after this short reveal.'}</p></section>}
        {ended && <section className="panel"><div className="eyebrow">THE GHOST’S TRAIL</div><h2>Here’s where it went.</h2><div className="path">{room.path?.map((d,i)=><div key={i}><span>ROUND {i+1}</span><strong>{DISTRICTS[d]}</strong></div>)}</div><p className="muted">Compare the trail with your clues. Your notebook and traps stay private.</p><button className="primary" disabled={busy} onClick={()=>command('create')}>Start a fresh room →</button><p className="muted">New room, new clues. Share its invite link so everyone can join and ready up again.</p></section>}
        {!lobby && <section className="panel ghost-rule"><h2>How the Ghost moves</h2><p>After an unsuccessful round, the Ghost moves <strong>one step toward fewer hunters</strong>. It compares its two neighboring districts. If the hunter counts match, it picks the lower district number.</p><p className="muted">Traps check for arrivals after that move. There’s no Ghost move after a capture or the final round. Use old clues and the public hunter positions to predict the next location.</p></section>}
        <section className="panel"><div className="section-heading"><h2>What happened</h2><span>EVERYONE SEES THIS</span></div><div className="events">{room.events.length?room.events.slice().reverse().map((e,i)=><p key={i}><span>R{e.round}</span>{e.text}</p>):<p className="muted">The first report arrives when the hunt begins.</p>}</div></section>
      </div><aside>
        <section className="panel notebook"><div className="section-heading"><h2>Your notebook</h2><span>PRIVATE</span></div><p className="muted">These clues are true. Check the round and timing—an old sighting doesn’t tell you where the Ghost is now.</p>{!lobby && <div className="trap-status"><strong>{room.trap?`Your trap: ${DISTRICTS[room.trap.district]}`:'No active trap'}</strong><p>{ended?'The hunt is over. Any remaining trap is no longer active.':room.trap?`Watching the next ${room.trap.remaining===1?'Ghost move':'two Ghost moves'}. You can keep it while taking another action.`:room.trapUpdates.at(-1)?.text || 'Set a trap to watch for an arrival. You can have one active at a time.'}</p></div>}<div className="clues">{room.notebook.length?room.notebook.slice().reverse().map((c,i)=><article key={i} className={c.type==='Trap'?'trap-clue':''}><div className="eyebrow">{c.type==='Trap'?`AFTER ROUND ${c.round} · TRAP SIGHTING`:`ROUND ${c.round} · ${c.type==='Opening'?'FIRST CLUE':'INVESTIGATION'}`}</div><p>{c.type==='Trap'?<>After the moves in round {c.round}, your trap spotted the Ghost at <strong>{DISTRICTS[c.districts[0]]}.</strong></>:c.type==='Opening'?<>Before the moves in round {c.round}, the Ghost was <strong>not in</strong> {c.districts.map(d=>DISTRICTS[d]).join(', ')}.</>:<>Before the Ghost moved in round {c.round}, it was in <strong>{DISTRICTS[c.districts[0]]} or {DISTRICTS[c.districts[1]]}.</strong></>}</p>{c.type==='Trap' && <small>It arrived here for round {c.round+1}. It can move again after that round.</small>}</article>):<p className="muted">Your first clue arrives when everyone starts.</p>}</div>{room.trapUpdates.length>0 && <details className="trap-history"><summary>Your trap updates</summary>{room.trapUpdates.slice().reverse().map((u,i)=><p key={i}><strong>Round {u.round}.</strong> {u.text}</p>)}</details>}</section>
        <section className="panel chat"><div className="section-heading"><h2>Room chat</h2><span>PUBLIC</span></div><p className="muted">Trade clues, make a deal, or bluff. Player claims aren’t verified.</p><div className="messages" ref={messages} aria-live="polite">{room.chat.length?room.chat.map((m,i)=><p key={i}><strong>{m.name}</strong><span>{m.text}</span></p>):<p className="muted">What’s your theory?</p>}</div><form onSubmit={async e=>{e.preventDefault();if(message.trim()&&await command('chat',{text:message}))setMessage('');}}><label className="sr-only" htmlFor="chat">Message everyone</label><input id="chat" value={message} maxLength={300} placeholder="What do you want them to believe?" onChange={e=>setMessage(e.target.value)} /><button disabled={busy||!message.trim()} aria-label="Send message">↑</button></form></section>
        <button className="quiet leave" disabled={busy} onClick={()=>command('leave')}>{lobby?'Leave room':ended?'Leave results':'Leave for now'}</button>{!lobby&&!ended && <p className="muted leave-note">Your hunter stays in the game. Return in this browser to recover your clues, preparation, and saved move.</p>}
      </aside></div>
    </>}
    <footer><span>DEAD DROP / EVERY CLUE HAS A PAST.</span><span>{room?'Private clues. Public promises.':'A multiplayer hunt for 2–8 friends.'}</span></footer>
  </main>;
}
