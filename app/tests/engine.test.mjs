import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RULES_VERSION, advance, beginRound, choose, start, resolve, ghostDestination, view, neighbors, mapSize } from '../lib/engine.ts';
function room(n=2,seed=54321) {
  return { rulesVersion:RULES_VERSION, code:'ABCDEF', match:'m', version:1, phase:'Lobby', phaseId:0, round:0, size:6, deadline:null, activity:1000, host:'0',
    players:Array.from({length:n},(_,i)=>({id:String(i),session:'credential_marker_'+i,name:'Hunter '+i,seen:1000,ready:true,position:0,clues:[],choice:null,chatTimes:[],prepared:false,trap:null,trapUpdates:[]})),
    ghost:0,path:[],seed,events:[],chat:[],winners:[],requests:{} };
}
function setup(n=2,ghost=1) {const r=room(n);start(r,1000);r.ghost=ghost;r.path=[ghost];r.players.forEach(p=>p.clues=[]);beginRound(r,1000);return r;}
function lock(r,p,destination,action,now=1001){choose(r,p,{destination,action,revision:p.choice?.revision??0},true,now);}
function next(r){assert.equal(r.phase,'Resolution');advance(r,r.deadline);}
for(const n of [2,3,4,5,6,7,8])test(`${n} hunters: correct map, distinct starts, immediate 75-second window and full truthful six-round escape`,()=>{
  const r=room(n);start(r,1000);assert.equal(r.size,mapSize(n));assert.equal(new Set(r.players.map(p=>p.position)).size,n);assert.equal(r.phase,'Planning');assert.equal(r.deadline,76000);assert(r.players.every(p=>!p.prepared));
  for(let round=1;round<=6;round++){
    const ghost=r.ghost;for(const p of r.players){const c=p.clues.at(-1);assert.equal(c.type,'Opening');assert.equal(c.districts.length,r.size/2);assert(!c.districts.includes(ghost));assert.deepEqual(c.districts,[...new Set(c.districts)].sort((a,b)=>a-b));}
    for(const p of r.players)lock(r,p,p.position,'Investigate',r.deadline-1);
    for(const p of r.players){const c=p.clues.at(-1);const opening=p.clues.find(c=>c.round===round&&c.type==='Opening');assert.equal(c.type,'Investigation');assert.equal(c.districts.length,2);assert(c.districts.includes(ghost));assert(c.districts.every(d=>!opening.districts.includes(d)));assert(c.districts[0]<c.districts[1]);assert(p.prepared);assert.equal(p.clues.length,round*2);}
    if(round<6){assert(neighbors(ghost,r.size).includes(r.ghost));assert.equal(r.phase,'Resolution');const revealEnd=r.deadline;next(r);assert.equal(r.round,round+1);assert.equal(r.deadline,revealEnd+75000);}else assert.equal(r.phase,'Escaped');
  }
  assert.equal(r.path.length,6);assert.deepEqual(r.winners,[]);assert.deepEqual(view(r,r.players[0],10000).path,r.path);
});
test('opening capture and voluntary Wait/None are rejected without replacing a valid draft',()=>{
  const r=setup();const p=r.players[0];choose(r,p,{destination:p.position,action:'Investigate',revision:0},false,1001);const old=structuredClone(p.choice);
  for(const action of ['Capture','Wait','None','Sabotage'])assert.throws(()=>choose(r,p,{destination:p.position,action,revision:1},false,1002));assert.deepEqual(p.choice,old);
  lock(r,p,p.position,'Investigate');lock(r,r.players[1],r.players[1].position,'Investigate');assert(p.prepared);next(r);assert.equal(r.round,2);choose(r,p,{destination:p.position,action:'Capture',revision:0},false,r.deadline-1);
});
test('single/shared captures use frozen location, spend every attempt, skip investigations/new traps/Ghost movement',()=>{
  for(const shared of [false,true]){const r=setup(4);r.players.forEach(p=>{p.position=0;p.prepared=true;});r.players[0].trap={district:0,remaining:1,placedRound:0};
    lock(r,r.players[0],1,'Capture');lock(r,r.players[1],shared?1:0,'Capture');lock(r,r.players[2],0,'Investigate');lock(r,r.players[3],0,'Set Trap');
    assert.equal(r.phase,'Captured');assert.deepEqual(r.winners,shared?['0','1']:['0']);assert(r.players.slice(0,2).every(p=>!p.prepared));assert(r.players.every(p=>p.clues.length===1));assert.equal(r.players[3].trap,null);assert.equal(r.players[0].trap.remaining,1);assert.equal(r.path.length,1);assert.equal(r.deadline,null);assert.throws(()=>resolve(r,1002),/already/);
  }
});
test('a miss consumes readiness, a timeout does not, and readiness never stacks',()=>{
  const r=setup();const [a,b]=r.players;a.position=3;b.position=4;a.prepared=true;b.prepared=true;lock(r,a,3,'Capture');resolve(r,76000);assert(!a.prepared);assert(b.prepared);assert.equal(b.choice.action,'None');assert.equal(b.position,4);next(r);
  assert.throws(()=>choose(r,a,{destination:3,action:'Capture',revision:0},false,r.deadline-1),/not ready/);lock(r,a,3,'Investigate',r.deadline-1);lock(r,b,4,'Investigate',r.deadline-1);assert.equal(a.prepared,true);assert.equal(b.prepared,true);
});
test('overlapping traps report privately, preserve readiness and never prepare an unprepared owner',()=>{
  const r=setup(4);r.players.forEach((p,i)=>p.position=i<2?0:2);r.players[0].prepared=true;
  lock(r,r.players[0],0,'Set Trap');lock(r,r.players[1],0,'Set Trap');lock(r,r.players[2],2,'Investigate');lock(r,r.players[3],2,'Investigate');
  assert.equal(r.ghost,0);for(const p of r.players.slice(0,2)){assert.equal(p.prepared,p.id==='0');assert.equal(p.trap,null);assert.deepEqual(p.clues.at(-1),{round:1,type:'Trap',districts:[0]});}
  const v=view(r,r.players[2],1001);assert(v.notebook.every(c=>c.type!=='Trap'));assert(!v.events.some(e=>e.text.includes('trap caught')));assert(!('ghost'in v));assert(v.players.every(p=>!('prepared'in p)&&!('trap'in p)));
  next(r);assert.throws(()=>lock(r,r.players[1],0,'Capture',r.deadline-1),/Investigate first/);lock(r,r.players[0],0,'Capture',r.deadline-1);lock(r,r.players[1],0,'Investigate',r.deadline-1);lock(r,r.players[2],2,'Investigate',r.deadline-1);lock(r,r.players[3],2,'Investigate',r.deadline-1);assert.deepEqual(r.winners,['0']);
});
test('placing a trap on the Ghost does not detect it; two missed moves expire it',()=>{
  const r=setup();const [a,b]=r.players;a.position=1;b.position=3;lock(r,a,1,'Set Trap');lock(r,b,3,'Investigate');assert.equal(a.trap.remaining,1);assert(!a.prepared);assert(!a.clues.some(c=>c.type==='Trap'));next(r);lock(r,a,1,'Investigate',r.deadline-1);lock(r,b,3,'Investigate',r.deadline-1);assert.equal(a.trap,null);assert(a.trapUpdates.at(-1).text.includes('expired'));
});
test('a trap can trigger on its second movement before expiry and owner can return next round',()=>{
  const r=setup();const [a,b]=r.players;a.position=5;b.position=2;lock(r,a,5,'Set Trap');lock(r,b,2,'Investigate');assert.equal(r.ghost,0);assert.equal(a.trap.remaining,1);next(r);lock(r,a,4,'Investigate',r.deadline-1);lock(r,b,1,'Investigate',r.deadline-1);assert.equal(r.ghost,5);assert.equal(a.trap,null);assert.equal(a.clues.at(-1).type,'Trap');assert(a.prepared);next(r);lock(r,a,5,'Capture',r.deadline-1);lock(r,b,1,'Investigate',r.deadline-1);assert.equal(r.phase,'Captured');assert.deepEqual(r.winners,['0']);
});
test('replacing a trap removes the old one and starts two fresh movement checks',()=>{
  const r=setup();const [a,b]=r.players;a.position=4;b.position=3;a.trap={district:0,remaining:1,placedRound:0};lock(r,a,4,'Set Trap');lock(r,b,3,'Investigate');assert.equal(r.ghost,0);assert.equal(a.trap.district,4);assert.equal(a.trap.remaining,1);assert(!a.prepared);assert(a.trapUpdates.some(u=>u.text.includes('replaced')));
});
test('round six has no Ghost movement/trap trigger but investigations still resolve',()=>{
  const r=setup();r.round=6;r.players.forEach(p=>p.clues=[]);beginRound(r,1000);r.players[0].position=0;r.players[1].position=2;r.players[0].trap={district:0,remaining:1,placedRound:5};lock(r,r.players[0],0,'Set Trap');lock(r,r.players[1],2,'Investigate');assert.equal(r.phase,'Escaped');assert.equal(r.ghost,1);assert.equal(r.path.length,1);assert.equal(r.players[0].trap.remaining,2);assert(!r.players[0].prepared);assert.equal(r.players[1].clues.at(-1).type,'Investigation');
});
test('ring edges/stay/wrap, illegal jumps, revision conflicts, immutable locks, exact cutoff on both maps',()=>{
  for(const n of [2,8])for(let d=0;d<mapSize(n);d++){const r=setup(n);const p=r.players[0];p.position=d;assert.throws(()=>choose(r,p,{destination:(d+3)%r.size,action:'Investigate',revision:0},false,1001),/one step/);for(const destination of [d,...neighbors(d,r.size)])choose(r,p,{destination,action:'Set Trap',revision:p.choice?.revision??0},false,1001);const old=structuredClone(p.choice);assert.throws(()=>choose(r,p,{destination:d,action:'Investigate',revision:0},false,1002),/another tab/);assert.deepEqual(p.choice,old);assert.throws(()=>choose(r,p,{destination:d,action:'Investigate',revision:3},false,r.deadline),/closed/);lock(r,p,d,'Investigate');assert.throws(()=>choose(r,p,{destination:d,action:'Investigate',revision:4},false,1002),/locked/);}
});
test('Ghost uses post-move occupancy, counts disconnected hunters, and uses numeric ties on 6/12 maps',()=>{
  for(const size of [6,12]){const r=setup();r.size=size;r.players[0].position=0;r.players[0].seen=0;r.players[1].position=4;assert.equal(ghostDestination(r),2);r.players[1].position=2;assert.equal(ghostDestination(r),0);r.ghost=0;r.players.forEach(p=>p.position=3);assert.equal(ghostDestination(r),1);}
});
test('player snapshots never expose another notebook/trap/readiness/choice or hidden Ghost state',()=>{
  const r=setup();r.players[0].clues.push({round:99,type:'Trap',districts:[999]});r.players[0].trap={district:888,remaining:2,placedRound:1};r.players[0].prepared=true;r.players[0].trapUpdates.push({round:1,text:'private_marker'});choose(r,r.players[0],{destination:r.players[0].position,action:'Capture',revision:0},false,1001);
  const v=view(r,r.players[1],1001), json=JSON.stringify(v);for(const secret of ['999','888','private_marker','credential_marker_','seed','requests','"path"','"ghost"'])assert(!json.includes(secret));assert.equal(v.choice,null);assert(v.players.every(p=>!('choice'in p)&&!('clues'in p)&&!('prepared'in p)&&!('trap'in p)));
});
test('overdue recovery advances one boundary and gives the following phase a full window',()=>{
  const r=setup();assert(advance(r,900000));assert.equal(r.phase,'Resolution');assert.equal(r.deadline,906000);assert(!advance(r,900000));advance(r,1000000);assert.equal(r.phase,'Planning');assert.equal(r.round,2);assert.equal(r.deadline,1075000);assert(!advance(r,1000000));
});
test('different seeds vary fresh matches; repeated views/reconnects never regenerate clues',()=>{
  const setups=new Set();for(let seed=100;seed<120;seed++){const r=room(8,seed);start(r,1000);const before=JSON.stringify(r);setups.add(JSON.stringify([r.ghost,r.players.map(p=>[p.position,p.clues])]));view(r,r.players[0],2000);view(r,r.players[0],3000);assert.equal(JSON.stringify(r),before);}assert(setups.size>10);
});

test('a trap cannot restore preparation spent on a missed capture',()=>{
  const r=setup();const [a,b]=r.players;a.position=0;b.position=2;a.prepared=true;a.trap={district:0,remaining:2,placedRound:0};
  lock(r,a,0,'Capture');lock(r,b,2,'Investigate');assert.equal(r.phase,'Resolution');assert.equal(r.ghost,0);assert.equal(a.clues.at(-1).type,'Trap');assert.equal(a.trap,null);assert(!a.prepared);
  next(r);assert.throws(()=>lock(r,a,0,'Capture',r.deadline-1),/Investigate first/);lock(r,a,0,'Investigate',r.deadline-1);lock(r,b,2,'Investigate',r.deadline-1);assert(a.prepared);
});
test('uninvestigated destinations allow traps on both maps without granting capture readiness',()=>{
  for(const n of [2,8]){const r=setup(n);const a=r.players[0];a.position=0;r.players.slice(1).forEach(p=>p.position=2);
    lock(r,a,0,'Set Trap');for(const p of r.players.slice(1))lock(r,p,2,'Investigate');
    assert.equal(r.ghost,0);assert.equal(a.clues.at(-1).type,'Trap');assert(!a.prepared);assert(!a.clues.some(c=>c.type==='Investigation'));
    next(r);assert.throws(()=>lock(r,a,0,'Capture',r.deadline-1),/Investigate first/);
  }
});
