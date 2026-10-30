import { env } from 'cloudflare:workers';
import { RULES_VERSION, advance, choose, demand, start, terminal, view, RuleError, type Room, type Player } from '../../../lib/engine';
export const dynamic='force-dynamic';
const clock="CAST((julianday('now') - 2440587.5)*86400000 AS INTEGER)";
const uuid=()=>crypto.randomUUID();
async function hash(s:string){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(x=>x.toString(16).padStart(2,'0')).join('');}
function text(x:unknown,max:number,label:string){demand(typeof x==='string',`Enter ${label==='Name'?'your name':'a message'} first.`);const s=x.trim();demand(s.length>=1&&[...s].length<=max&&!/[\p{Cc}\p{Cf}]/u.test(s),`Use 1–${max} characters for ${label==='Name'?'your name':'your message'}, without hidden characters.`);return s;}
function member(sid:string,name:string,now:number):Player{return {id:uuid(),session:sid,name,seen:now,ready:false,position:0,clues:[],choice:null,chatTimes:[],prepared:false,trap:null,trapUpdates:[]};}
function expiry(r:Room){return r.activity+(terminal(r)?900000:1800000);}
export async function POST(req:Request){let cookie='';const reply=(body:any,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Cookie',...(cookie?{'Set-Cookie':cookie}:{})}});
 try{
 demand(req.headers.get('origin')===new URL(req.url).origin,'Refresh the game page and try again.');demand(req.headers.get('content-type')?.startsWith('application/json'),'We couldn’t read that request. Refresh the page and try again.');const raw=await req.text();demand(raw.length<=4096,'That request is too long. Refresh the page and try again.');let b;try{b=JSON.parse(raw);}catch{throw new RuleError('We couldn’t read that request. Refresh and try again.');}demand(b&&typeof b==='object'&&!Array.isArray(b),'We couldn’t read that request. Refresh and try again.');const db=env.DB!;demand(!!db,'The game is having trouble connecting. Please try again in a moment.');
 let token=req.headers.get('cookie')?.match(/(?:^|; )dd_session=([a-f0-9]{64})/)?.[1];if(!token){token=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');cookie=`dd_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800${new URL(req.url).protocol==='https:'?'; Secure':''}`;}
 const sid=await hash(token);await db.prepare('INSERT OR IGNORE INTO sessions(id,created) VALUES(?,?)').bind(sid,Date.now()).run();
 if(b.op==='create'){
 const now=Date.now();const name=text(b.name,24,'Name');
 await db.prepare('DELETE FROM rooms WHERE code IN (SELECT code FROM rooms WHERE expires < ? LIMIT 20)').bind(now).run();
 demand(typeof b.requestId==='string'&&b.requestId.length<=80,'Couldn’t send that choice. Refresh and try again.');
 const prior=await db.prepare("SELECT state FROM rooms WHERE json_extract(state,'$.creationRequest')=? AND json_extract(state,'$.creator')=?").bind(b.requestId,sid).first<{state:string}>();if(prior){const r=JSON.parse(prior.state);demand(r.players.some((p:Player)=>p.session===sid&&p.name===name),'That room has already been created. Create a new room.');demand(r.rulesVersion===RULES_VERSION,'This room uses the old rules. Start a new room to play the updated game.');const owner=r.players.find((p:Player)=>p.session===sid);demand(owner,'You’ve left that room. Start a new one.');return reply(view(r,owner,now));}
 const count=await db.prepare('SELECT COUNT(*) AS n FROM rooms').first<{n:number}>();demand(count!.n<200,'All rooms are busy right now. Please try again later.');
 const recent=await db.prepare("SELECT COUNT(*) AS n FROM rooms WHERE json_extract(state,'$.creator')=? AND json_extract(state,'$.created')>?").bind(sid,now-3600000).first<{n:number}>();demand(recent!.n<10,'You’ve created several rooms recently. Join an existing room or try again in an hour.');
 const p=member(sid,name,now);for(let i=0;i<5;i++){
 const digest=await hash(`${sid}:${b.requestId}:${i}`);const code=Array.from({length:6},(_,j)=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[parseInt(digest.slice(j*2,j*2+2),16)%32]).join('');
 const r:Room&{creator:string;created:number;creationRequest:string}={rulesVersion:RULES_VERSION,size:6,code,creator:sid,created:now,creationRequest:b.requestId,match:uuid(),version:1,phase:'Lobby',phaseId:0,round:0,deadline:null,activity:now,host:p.id,players:[p],ghost:0,path:[],seed:crypto.getRandomValues(new Uint32Array(1))[0]||1,events:[],chat:[],winners:[],requests:{}};
 const result=await db.prepare('INSERT OR IGNORE INTO rooms(code,version,state,expires) VALUES(?,?,?,?)').bind(code,1,JSON.stringify(r),expiry(r)).run();if(result.meta.changes)return reply(view(r,p,now));const concurrent=await db.prepare('SELECT state FROM rooms WHERE code=?').bind(code).first<{state:string}>();if(concurrent){const saved=JSON.parse(concurrent.state);if(saved.creator===sid&&saved.creationRequest===b.requestId){const owner=saved.players.find((p:Player)=>p.session===sid);demand(owner?.name===name,'That room has already been created. Create a new room.');return reply(view(saved,owner,now));}}}
 throw new RuleError('Couldn’t create a room. Try again.');
 }
 demand(typeof b.code==='string'&&/^[A-Z2-9]{6}$/.test(b.code),'Enter the six-character room code your host shared.');
 for(let attempt=0;attempt<12;attempt++){
 const row=await db.prepare('SELECT state,version FROM rooms WHERE code=?').bind(b.code).first<{state:string;version:number}>();demand(row,'Room not found. Check the code with your host.');const r:Room=JSON.parse(row.state);const now=Date.now();demand(r.rulesVersion===RULES_VERSION,'This room uses the old rules. Start a new room to play the updated game.');demand(now<expiry(r),r.players.some(player=>player.session===sid)?terminal(r)?'These results have expired. Create a new room to play again.':'This room was abandoned after 30 minutes of inactivity. Create a new room.':'This room has closed. Create a new room.');let p=r.players.find(p=>p.session===sid);demand(p||b.op==='join','Join this room before opening it.');
 // Only existing authorized members may recover deadlines. Commit recovery before validating a late command.
 if(p&&advance(r,now)){
 r.version++;const result=await db.prepare(`UPDATE rooms SET state=?,version=?,expires=? WHERE code=? AND version=? AND expires>${clock} AND ${clock}>=?`).bind(JSON.stringify(r),r.version,expiry(r),r.code,row.version,JSON.parse(row.state).deadline).run();if(!result.meta.changes)continue;
 if(b.op!=='sync'&&b.op!=='chat'&&b.op!=='leave')return reply({error:'The round ended before your choice arrived. It wasn’t saved. Check the results.'},409);continue;
 }
 const originalDeadline=r.deadline;const key=`${sid}:${b.requestId}`;const fingerprint=JSON.stringify(b);let changed=false;
 if(b.op!=='sync'){
 demand(typeof b.requestId==='string'&&b.requestId.length<=80,'Couldn’t send that choice. Refresh and try again.');if(r.requests[key]){demand(r.requests[key]===fingerprint,'That choice conflicts with a saved request. Refresh and try again.');demand(p,'You’ve left this room. Join again if the game hasn’t started.');return reply(view(r,p,now));}
 demand(Object.keys(r.requests).length<3000,'This room has reached its activity limit. Start a fresh room to keep playing.');
 if(b.op==='join'){
 if(!p){demand(r.phase==='Lobby','This game has already started. Join the next room.');demand(r.players.length<8,'This room already has eight players.');const name=text(b.name,24,'Name');demand(!r.players.some(x=>x.name.toLocaleLowerCase()===name.toLocaleLowerCase()),'Someone in this room is using that name. Try another.');p=member(sid,name,now);r.players.push(p);r.players.forEach(x=>x.ready=false);}
 }else{
 demand(p,'Join the room before making a move.');
 if(['ready','start','draft','lock'].includes(b.op))demand(b.match===r.match&&b.phaseId===r.phaseId,'The round has changed. Check the latest moves, then choose again.');
 switch(b.op){
 case 'ready':demand(r.phase==='Lobby','This game has already started.');p.ready=b.ready===true;break;
 case 'start':demand(r.host===p.id,'Only the host can start the game.');start(r,now);break;
 case 'draft':case 'lock':choose(r,p,b,b.op==='lock',now);break;
 case 'chat':{const message=text(b.text,300,'Message');p.chatTimes=p.chatTimes.filter(t=>now-t<10000);demand(p.chatTimes.length<5,'Chat limit: five messages every ten seconds. Try again shortly.');p.chatTimes.push(now);r.chat.push({name:p.name,text:message,time:now});r.chat=r.chat.slice(-100);break;}
 case 'leave':if(r.phase==='Lobby'){r.players=r.players.filter(x=>x.id!==p!.id);r.players.forEach(x=>x.ready=false);}else p.seen=0;break;
 default:throw new RuleError('Couldn’t send that request. Refresh and try again.');
 }
 }
 r.requests[key]=fingerprint;changed=true;
 }
 demand(p,'Your seat isn’t available in this room. Please join again.');if(b.op!=='leave'&&now-p.seen>=15000){p.seen=now;changed=true;}
 const connected=r.players.filter(x=>now-x.seen<30000);if(!connected.some(x=>x.id===r.host)&&connected.length){r.host=connected[0].id;changed=true;}
 if(now-r.activity>=15000||changed){r.activity=now;changed=true;}
 if(!changed)return reply(view(r,p,now));r.version++;
 const guard=originalDeadline!==null?` AND ${clock}<?`:'';
 const args:any[]=[JSON.stringify(r),r.version,expiry(r),r.code,row.version];if(originalDeadline!==null)args.push(originalDeadline);
 const result=await db.prepare(`UPDATE rooms SET state=?,version=?,expires=? WHERE code=? AND version=? AND expires>${clock}${guard}`).bind(...args).run();if(!result.meta.changes)continue;
 return reply(b.op==='leave'?{left:true}:view(r,p,now));
 }
 return reply({error:'Several moves arrived at once. Please try yours again.'},409);
 }catch(e){return reply({error:e instanceof RuleError?e.message:'Couldn’t save that choice. Try again.'},400);}
}
