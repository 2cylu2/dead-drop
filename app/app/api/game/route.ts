import { env } from 'cloudflare:workers';
import { advance, choose, demand, start, terminal, view, type Room, type Player } from '../../../lib/engine';
export const dynamic='force-dynamic';
const clock="CAST((julianday('now') - 2440587.5)*86400000 AS INTEGER)";
const uuid=()=>crypto.randomUUID();
async function hash(s:string){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(x=>x.toString(16).padStart(2,'0')).join('');}
function text(x:unknown,max:number,label:string){demand(typeof x==='string',`${label} is required.`);const s=x.trim();demand(s.length>=1&&[...s].length<=max&&!/[\p{Cc}\p{Cf}]/u.test(s),`${label} must contain 1–${max} visible characters.`);return s;}
function member(sid:string,name:string,now:number):Player{return {id:uuid(),session:sid,name,seen:now,ready:false,rules:false,position:0,clues:[],choice:null,chatTimes:[]};}
function expiry(r:Room){return r.activity+(terminal(r)?900000:1800000);}
export async function POST(req:Request){let cookie='';const reply=(body:any,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Cookie',...(cookie?{'Set-Cookie':cookie}:{})}});
 try{
 demand(req.headers.get('origin')===new URL(req.url).origin,'Request origin rejected.');demand(req.headers.get('content-type')?.startsWith('application/json'),'JSON required.');const raw=await req.text();demand(raw.length<=4096,'Request too large.');const b=JSON.parse(raw);const db=env.DB!;demand(!!db,'Database unavailable.');
 let token=req.headers.get('cookie')?.match(/(?:^|; )dd_session=([a-f0-9]{64})/)?.[1];if(!token){token=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');cookie=`dd_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800${new URL(req.url).protocol==='https:'?'; Secure':''}`;}
 const sid=await hash(token);await db.prepare('INSERT OR IGNORE INTO sessions(id,created) VALUES(?,?)').bind(sid,Date.now()).run();
 if(b.op==='create'){
 const now=Date.now();const name=text(b.name,24,'Name');
 await db.prepare('DELETE FROM rooms WHERE code IN (SELECT code FROM rooms WHERE expires < ? LIMIT 20)').bind(now).run();
 const count=await db.prepare('SELECT COUNT(*) AS n FROM rooms').first<{n:number}>();demand(count!.n<200,'Room capacity reached. Try later.');
 const recent=await db.prepare("SELECT COUNT(*) AS n FROM rooms WHERE json_extract(state,'$.creator')=? AND json_extract(state,'$.created')>?").bind(sid,now-3600000).first<{n:number}>();demand(recent!.n<10,'Room creation limit reached. Try in an hour.');
 demand(typeof b.requestId==='string'&&b.requestId.length<=80,'Request ID required.');
 const prior=await db.prepare("SELECT state FROM rooms WHERE json_extract(state,'$.creationRequest')=? AND json_extract(state,'$.creator')=?").bind(b.requestId,sid).first<{state:string}>();if(prior){const r=JSON.parse(prior.state);return reply(view(r,r.players[0],now));}
 const p=member(sid,name,now);for(let i=0;i<5;i++){
 const code=Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x%32]).join('');
 const r:Room&{creator:string;created:number;creationRequest:string}={code,creator:sid,created:now,creationRequest:b.requestId,match:uuid(),version:1,phase:'Lobby',phaseId:0,round:0,deadline:null,activity:now,host:p.id,players:[p],ghost:0,path:[],seed:crypto.getRandomValues(new Uint32Array(1))[0]||1,events:[],chat:[],winners:[],requests:{}};
 const result=await db.prepare('INSERT OR IGNORE INTO rooms(code,version,state,expires) VALUES(?,?,?,?)').bind(code,1,JSON.stringify(r),expiry(r)).run();if(result.meta.changes)return reply(view(r,p,now));}
 throw new Error('Unable to allocate a room. Please retry.');
 }
 demand(typeof b.code==='string'&&/^[A-Z2-9]{6}$/.test(b.code),'Enter a six-character room code.');
 for(let attempt=0;attempt<12;attempt++){
 const row=await db.prepare('SELECT state,version FROM rooms WHERE code=?').bind(b.code).first<{state:string;version:number}>();demand(row,'Room not found.');const r:Room=JSON.parse(row.state);const now=Date.now();demand(now<expiry(r),'Room abandoned or results expired. Create a fresh room.');let p=r.players.find(p=>p.session===sid);demand(p||b.op==='join','Join this room first.');
 // Only existing authorized members may recover deadlines. Commit recovery before validating a late command.
 if(p&&advance(r,now)){
 r.version++;const result=await db.prepare(`UPDATE rooms SET state=?,version=?,expires=? WHERE code=? AND version=? AND expires>${clock} AND ${clock}>=?`).bind(JSON.stringify(r),r.version,expiry(r),r.code,row.version,JSON.parse(row.state).deadline).run();if(!result.meta.changes)continue;
 if(b.op!=='sync'&&b.op!=='chat'&&b.op!=='leave')return reply({error:'The phase changed. Your command was not accepted; synchronize before trying again.'},409);continue;
 }
 const originalDeadline=r.deadline;const originalPhase=r.phaseId;const key=`${sid}:${b.requestId}`;const fingerprint=JSON.stringify(b);let changed=false;
 if(b.op!=='sync'){
 demand(typeof b.requestId==='string'&&b.requestId.length<=80,'Request ID required.');if(r.requests[key]){demand(r.requests[key]===fingerprint,'Request ID reused with different content.');demand(p,'Membership no longer exists.');return reply(view(r,p,now));}
 demand(Object.keys(r.requests).length<3000,'Room request budget reached. Create a new room.');
 if(b.op==='join'){
 if(!p){demand(r.phase==='Lobby','This match has started. New hunters must wait for a new room.');demand(r.players.length<8,'Room is full (8 hunters).');const name=text(b.name,24,'Name');demand(!r.players.some(x=>x.name.toLocaleLowerCase()===name.toLocaleLowerCase()),'That name is already taken.');p=member(sid,name,now);r.players.push(p);r.players.forEach(x=>x.ready=false);}
 }else{
 demand(p,'Join first.');
 if(['ready','start','draft','lock'].includes(b.op))demand(b.match===r.match&&b.phaseId===r.phaseId,'Stale phase. Synchronize and try again.');
 switch(b.op){
 case 'ready':demand(r.phase==='Lobby','Match already started.');demand(b.rules===true,'Read and acknowledge the rules first.');p.rules=true;p.ready=b.ready===true;break;
 case 'start':demand(r.host===p.id,'Only the host can start.');start(r,now);break;
 case 'draft':case 'lock':choose(r,p,b,b.op==='lock',now);break;
 case 'chat':{const message=text(b.text,300,'Message');p.chatTimes=p.chatTimes.filter(t=>now-t<10000);demand(p.chatTimes.length<5,'Chat limit: five messages every ten seconds.');p.chatTimes.push(now);r.chat.push({name:p.name,text:message,time:now});r.chat=r.chat.slice(-100);break;}
 case 'leave':if(r.phase==='Lobby'){r.players=r.players.filter(x=>x.id!==p!.id);r.players.forEach(x=>x.ready=false);}else p.seen=0;break;
 default:throw new Error('Unknown operation.');
 }
 }
 r.requests[key]=fingerprint;changed=true;
 }
 demand(p,'Membership missing.');if(b.op!=='leave'&&now-p.seen>=15000){p.seen=now;changed=true;}
 const connected=r.players.filter(x=>now-x.seen<30000);if(!connected.some(x=>x.id===r.host)&&connected.length){r.host=connected[0].id;changed=true;}
 if(now-r.activity>=15000||changed){r.activity=now;changed=true;}
 if(!changed)return reply(view(r,p,now));r.version++;
 const guard=originalDeadline!==null?` AND ${clock}<?`:'';
 const args:any[]=[JSON.stringify(r),r.version,expiry(r),r.code,row.version];if(originalDeadline!==null)args.push(originalDeadline);
 const result=await db.prepare(`UPDATE rooms SET state=?,version=?,expires=? WHERE code=? AND version=? AND expires>${clock}${guard}`).bind(...args).run();if(!result.meta.changes)continue;
 return reply(b.op==='leave'?{left:true}:view(r,p,now));
 }
 return reply({error:'Room is busy. Synchronize and retry.'},409);
 }catch(e){return reply({error:e instanceof Error?e.message:'Request failed.'},400);}
}
