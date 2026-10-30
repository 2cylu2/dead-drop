import assert from 'node:assert/strict';
const base=process.env.TEST_URL||'http://127.0.0.1:8787';
function client(){const c={cookie:'',room:null};c.call=async(op,extra={},ok=true)=>{
  const payload={op,code:c.room?.code,match:c.room?.match,phaseId:c.room?.phaseId,requestId:crypto.randomUUID(),...extra};
  const response=await fetch(base+'/api/game',{method:'POST',headers:{'Content-Type':'application/json',Origin:base,...(c.cookie?{Cookie:c.cookie}:{})},body:JSON.stringify(payload)});
  assert.equal(response.headers.get('cache-control'),'no-store');const cookie=response.headers.get('set-cookie');if(cookie)c.cookie=cookie.split(';')[0];
  const data=await response.json();if(ok)assert(response.ok,`${op}: ${JSON.stringify(data)}`);else assert(!response.ok,`${op} should fail`);
  if(response.ok&&data.code)c.room=data;return data;
};return c;}
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function nextRound(crew){const end=crew[0].room.deadline;while(Date.now()<end+60)await pause(Math.min(1000,end+60-Date.now()));await Promise.all(crew.map(c=>c.call('sync')));}
function me(c){return c.room.players.find(p=>p.id===c.room.you);}
const legal=(c)=>[me(c).position,(me(c).position+c.room.size-1)%c.room.size,(me(c).position+1)%c.room.size];
// Real-time request-driven recovery. No accelerated game clock or privileged endpoint.
if(process.argv[2]==='--deadline-recovery'){
  const a=client(),b=client();await a.call('create',{name:'Deadline A'});await b.call('join',{code:a.room.code,name:'Deadline B'});
  await a.call('sync');await a.call('ready',{ready:true});await b.call('ready',{ready:true});await a.call('start');await b.call('sync');
  const destination=legal(a)[1];await a.call('draft',{destination,action:'Investigate',revision:0});
  const saved=structuredClone(a.room),bStart=me(b).position;console.log('Deadline recovery fixture ready. A service restart may happen now; waiting for the real 75-second deadline.');
  const reload=client();reload.cookie=a.cookie;await reload.call('sync',{code:a.room.code});assert.deepEqual(reload.room.notebook,a.room.notebook);assert.deepEqual(reload.room.choice,a.room.choice);assert.equal(reload.room.you,a.room.you);
  while(Date.now()<saved.deadline+80)await pause(Math.min(1000,saved.deadline+80-Date.now()));
  await Promise.all([a.call('sync'),b.call('sync')]);assert.equal(a.room.phase,'Resolution');assert.equal(a.room.round,1);assert.equal(me(a).position,destination);assert(a.room.prepared);assert.equal(a.room.choice.action,'Investigate');assert.equal(b.room.choice.action,'None');assert.equal(me(b).position,bStart);assert(!b.room.prepared);assert.equal(a.room.notebook.filter(c=>c.type==='Investigation').length,1);assert(a.room.deadline-a.room.serverTime>=5500);
  await a.call('sync');assert.equal(a.room.round,1);assert.equal(a.room.phase,'Resolution');await nextRound([a,b]);assert.equal(a.room.round,2);assert.equal(a.room.phase,'Planning');assert(a.room.deadline-a.room.serverTime>74000);assert.equal(a.room.notebook.filter(c=>c.type==='Opening').length,2);assert.equal(a.room.choice,null);assert(a.room.prepared);
  console.log('PASS: saved draft/session/notebook recovery, original timeout cutoff, stay/no-action fallback, simultaneous overdue recovery exactly once, preserved preparation and fresh next-round window.');process.exit(0);
}
// Optional browser QA fixture: independent HTTP sessions, never an in-game bot feature.
if(process.argv[2]==='--browser-room'){
  const code=process.argv[3], count=Number(process.argv[4]||7), crew=Array.from({length:count},()=>client());
  await Promise.all(crew.map((c,i)=>c.call('join',{code,name:`Test hunter ${i+1}`})));
  await Promise.all(crew.map(c=>c.call('ready',{ready:true})));
  console.log(`Browser QA fixture: ${count} independent test sessions joined ${code}.`);
  const until=Date.now()+240000;
  while(Date.now()<until){
    await Promise.all(crew.map(async c=>{await c.call('sync');if(c.room.phase==='Planning'&&!me(c).locked)await c.call('lock',{destination:me(c).position,action:'Investigate',revision:c.room.choice?.revision??0});}));
    await pause(2500);
  }
  process.exit(0);
}
const observers=[];
for(const n of [2,8]){
  const host=client();await host.call('create',{name:`Host ${n}`});const code=host.room.code;const stranger=client();await stranger.call('sync',{code},false);
  const guests=Array.from({length:n===8?8:1},()=>client());const joins=await Promise.allSettled(guests.map((c,i)=>c.call('join',{code,name:`Hunter ${n}-${i}`})));assert.equal(joins.filter(r=>r.status==='fulfilled').length,n-1);
  const crew=[host,...guests.filter(c=>c.room)];await host.call('sync');await crew[1].call('start',{},false);await host.call('start',{},false);
  await Promise.all(crew.map(c=>c.call('ready',{ready:true})));await host.call('start');await Promise.all(crew.map(c=>c.call('sync')));
  assert.equal(host.room.rulesVersion,3);assert.equal(host.room.phase,'Planning');assert.equal(host.room.size,n===2?6:12);assert(host.room.deadline-host.room.serverTime>70000);assert.equal(host.room.notebook.length,1);assert.equal(host.room.notebook[0].districts.length,host.room.size/2);
  assert.equal(new Set(host.room.players.map(p=>p.position)).size,n);
  for(const c of crew){assert.equal(c.room.prepared,false);assert(!('ghost'in c.room));assert(!('path'in c.room));assert(!JSON.stringify(c.room).includes('session'));assert(c.room.players.every(p=>!('prepared'in p)&&!('trap'in p)&&!('clues'in p)));}
  await host.call('draft',{destination:me(host).position,action:'Capture',revision:0},false);await host.call('draft',{destination:me(host).position,action:'Wait',revision:0},false);
  await host.call('draft',{destination:me(host).position,action:'Investigate',revision:0});await host.call('draft',{destination:me(host).position,action:'Set Trap',revision:0},false);await host.call('draft',{destination:(me(host).position+3)%host.room.size,action:'Investigate',revision:1},false);
  await crew[1].call('sync');assert.equal(crew[1].room.choice,null);const requestId=crypto.randomUUID(),destination=me(host).position;
  await host.call('lock',{destination,action:'Investigate',revision:1,requestId});await host.call('lock',{destination,action:'Investigate',revision:1,requestId});assert.equal(host.room.choice.revision,2);
  await host.call('lock',{destination,action:'Set Trap',revision:1,requestId},false);await host.call('draft',{destination,action:'Investigate',revision:2},false);
  await Promise.all(crew.slice(1).map(c=>c.call('lock',{destination:me(c).position,action:n===2?'Set Trap':'Investigate',revision:0})));await Promise.all(crew.map(c=>c.call('sync')));
  assert.equal(host.room.phase,'Resolution');assert(host.room.prepared);assert.equal(host.room.notebook.filter(c=>c.type==='Investigation').length,1);assert.equal(host.room.trap,null);
  if(n===2){const other=crew[1];assert.equal(other.room.prepared,false);assert(other.room.trap||other.room.notebook.some(c=>c.type==='Trap'));assert(!host.room.trapUpdates.length);assert(!host.room.notebook.some(c=>c.type==='Trap'));}
  observers.push({host,crew});console.log(`PASS ${n} hunters: map, immediate choices, no checkbox, authorization, opening capture/Wait rejection, draft conflicts, idempotent immutable locks, preparation and private trap handling.`);
}
await observers[0].host.call('chat',{text:'ROOM_ONE_MARKER'});await observers[1].host.call('sync');assert(!JSON.stringify(observers[1].host.room).includes('ROOM_ONE_MARKER'));
await observers[0].host.call('sync',{code:observers[1].host.room.code},false);
console.log('PASS: independent room isolation. Testing complete network matches through real reveal windows.');
// Each client shares only its own entitled clue with this test coordinator. No test route or hidden state is used.
for(const {host,crew} of observers){
  while(!['Captured','Escaped'].includes(host.room.phase)){
    if(host.room.phase==='Resolution')await nextRound(crew);
    const excluded=new Set(crew.flatMap(c=>c.room.notebook.filter(k=>k.round===host.room.round&&k.type==='Opening').flatMap(k=>k.districts)));
    const candidates=Array.from({length:host.room.size},(_,d)=>d).filter(d=>!excluded.has(d));assert(candidates.length>0);
    await Promise.all(crew.map((c,i)=>{const reachable=legal(c).filter(d=>candidates.includes(d));const destination=reachable.length?reachable[i%reachable.length]:me(c).position;return c.call('lock',{destination,action:c.room.prepared&&reachable.length?'Capture':'Investigate',revision:0});}));
    await Promise.all(crew.map(c=>c.call('sync')));
    for(const c of crew)if(!['Captured','Escaped'].includes(c.room.phase)){assert(!('ghost'in c.room));assert(!('path'in c.room));}
    if(host.room.phase==='Captured'){assert(host.room.winners.length);assert(host.room.players.every(p=>p.locked));assert.equal(host.room.path.length,host.room.round);}
    console.log(`  ${crew.length} hunters, round ${host.room.round}: ${host.room.phase}`);
  }
  const outcome=host.room.phase;assert.equal(host.room.path.length,host.room.round);const oldNotebook=structuredClone(host.room.notebook),oldIdentity=host.room.you;
  await host.call('sync');assert.deepEqual(host.room.notebook,oldNotebook);assert.equal(host.room.you,oldIdentity);
  const oldMatch=host.room.match;const id=crypto.randomUUID();await host.call('create',{name:me(host).name,requestId:id});const fresh=host.room;
  await host.call('create',{name:me(host).name,requestId:id});assert.equal(host.room.code,fresh.code);assert.notEqual(host.room.match,oldMatch);assert.equal(host.room.phase,'Lobby');assert.deepEqual(host.room.notebook,[]);assert.equal(host.room.prepared,false);assert.equal(host.room.trap,null);
  console.log(`PASS ${crew.length} hunters: complete ${outcome} outcome, path reveal, same-session recovery, fresh-room isolation and create retry.`);
}
const checker=client();await checker.call('create',{name:'Retry checker'});const requestId=crypto.randomUUID();const duplicate=await Promise.all([checker.call('create',{name:'Same request',requestId}),checker.call('create',{name:'Same request',requestId})]);assert.equal(duplicate[0].code,duplicate[1].code);
const csrf=await fetch(base+'/api/game',{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://unrelated.invalid'},body:JSON.stringify({op:'sync',code:checker.room.code})});assert(!csrf.ok);
console.log('PASS: concurrent create idempotency and cross-origin rejection. These clients test networking, not human gameplay acceptance.');
