export const DISTRICTS = ['The Docks','Old Town','The Market','Industrial Ward','The Underground','The Cathedral'];
export const neighbors = (d:number) => [(d+5)%6,(d+1)%6];
export type Choice = {destination:number; action:'Investigate'|'Capture'|'Wait'; revision:number; locked:boolean};
export type Clue = {round:number; type:'Intelligence'|'Investigate'; districts:number[]};
export type Player = {id:string; session:string; name:string; seen:number; ready:boolean; rules:boolean; position:number; clues:Clue[]; choice:Choice|null; chatTimes:number[]};
export type Room = {code:string; match:string; version:number; phase:string; phaseId:number; round:number; deadline:number|null; activity:number; host:string; players:Player[]; ghost:number; path:number[]; seed:number; events:{round:number;text:string}[]; chat:{name:string;text:string;time:number}[]; winners:string[]; requests:Record<string,string>};
export function demand(ok:unknown,message:string):asserts ok {if(!ok) throw new Error(message);}
function random(r:Room,n:number) {let x=r.seed|0; x^=x<<13;x^=x>>>17;x^=x<<5;r.seed=x>>>0;return Math.floor((r.seed/4294967296)*n);}
function shuffle(r:Room,a:number[]) {for(let i=a.length-1;i>0;i--){const j=random(r,i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
function log(r:Room,text:string){r.events.push({round:r.round,text});r.events=r.events.slice(-100);}
function clue(r:Room,p:Player,type:Clue['type']) {if(p.clues.some(c=>c.round===r.round&&c.type===type)) return;let ds:number[];
 if(type==='Intelligence') ds=shuffle(r,[0,1,2,3,4,5].filter(d=>d!==r.ghost)).slice(0,2);
 else {const excluded=p.clues.find(c=>c.round===r.round&&c.type==='Intelligence')!.districts;const candidates=[0,1,2,3,4,5].filter(d=>d!==r.ghost&&!excluded.includes(d));ds=[r.ghost,candidates[random(r,candidates.length)]];}
 p.clues.push({round:r.round,type,districts:ds.sort((a,b)=>a-b)});
}
export function intelligence(r:Room,now:number){r.phase='Intelligence';r.phaseId++;r.deadline=now+30000;r.players.forEach(p=>{p.choice=null;clue(r,p,'Intelligence');});log(r,`Round ${r.round}: new private Intelligence. Discuss the evidence.`);}
export function start(r:Room,now:number){demand(r.phase==='Lobby','Match already started.');demand(r.players.length>=2,'At least two hunters are required.');demand(r.players.every(p=>p.ready&&p.rules&&now-p.seen<30000),'Every hunter must be connected, acknowledge the rules, and be ready.');const order=shuffle(r,r.players.map((_,i)=>i));const ds=shuffle(r,[0,1,2,3,4,5]);order.forEach((i,j)=>r.players[i].position=ds[j%6]);r.ghost=random(r,6);r.path=[r.ghost];r.round=1;intelligence(r,now);}
export function ghostDestination(r:Room){return neighbors(r.ghost).sort((a,b)=>r.players.filter(p=>p.position===a).length-r.players.filter(p=>p.position===b).length||a-b)[0];}
export function resolve(r:Room,now:number){for(const p of r.players){p.choice??={destination:p.position,action:'Wait',revision:0,locked:false};p.position=p.choice.destination;log(r,`${p.name} → ${DISTRICTS[p.position]} · ${p.choice.action}`);}
 r.winners=r.players.filter(p=>p.choice!.action==='Capture'&&p.position===r.ghost).map(p=>p.id);
 if(r.winners.length){r.phase='Captured';r.deadline=null;r.phaseId++;log(r,`${r.players.filter(p=>r.winners.includes(p.id)).map(p=>p.name).join(' & ')} captured the Ghost in ${DISTRICTS[r.ghost]}.`);return;}
 for(const p of r.players){if(p.choice!.action==='Capture')log(r,`${p.name}'s capture missed before Ghost movement.`);if(p.choice!.action==='Investigate')clue(r,p,'Investigate');}
 r.phaseId++;
 if(r.round===6){r.phase='Escaped';r.deadline=null;log(r,`The Ghost escaped from ${DISTRICTS[r.ghost]}. No hunter wins.`);return;}
 r.ghost=ghostDestination(r);r.path.push(r.ghost);r.phase='Resolution';r.deadline=now+6000;log(r,'The Ghost moved one edge toward fewer hunters; equal counts use the lower district number. Its destination stays secret.');
}
export function advance(r:Room,now:number){if(r.deadline===null||now<r.deadline)return false;
 if(r.phase==='Intelligence'){r.phase='Planning';r.phaseId++;r.deadline=now+45000;log(r,'Planning open. Save a draft or lock your final choice.');}
 else if(r.phase==='Planning')resolve(r,now);
 else if(r.phase==='Resolution'){r.round++;intelligence(r,now);}return true;
}
export function choose(r:Room,p:Player,b:any,lock:boolean,now:number){demand(r.phase==='Planning'&&now<r.deadline!,'Planning is closed. Synchronize and try in the next Planning phase.');demand(!p.choice?.locked,'Your choice is already locked.');demand(b.revision===(p.choice?.revision??0),'Draft changed in another tab. Synchronize before editing.');demand(Number.isInteger(b.destination)&&(b.destination===p.position||neighbors(p.position).includes(b.destination)),'Choose your current district or a neighbor.');demand(['Investigate','Capture','Wait'].includes(b.action),'Unknown action.');p.choice={destination:b.destination,action:b.action,revision:(p.choice?.revision??0)+1,locked:lock};if(r.players.every(p=>p.choice?.locked))resolve(r,now);}
export const terminal=(r:Room)=>['Captured','Escaped'].includes(r.phase);
export function view(r:Room,p:Player,now:number){return {code:r.code,match:r.match,version:r.version,phase:r.phase,phaseId:r.phaseId,round:r.round,deadline:r.deadline,serverTime:now,host:r.host,you:p.id,players:r.players.map(x=>({id:x.id,name:x.name,ready:x.ready,connected:now-x.seen<30000,position:x.position,locked:!!x.choice?.locked})),notebook:p.clues,choice:p.choice,rules:p.rules,events:r.events,chat:r.chat,winners:r.winners,...(terminal(r)?{ghost:r.ghost,path:r.path}:{})};}
