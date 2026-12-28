import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {createNovaServer} from '../server.mjs';
import {createDemo} from '../src/demo.js';
import {crashFrame} from '../src/crash-scene.js';

async function fixture(t){
 const server=createNovaServer({countdownMs:600});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port,abort=[];
 t.after(async()=>{for(const a of abort)a.abort();server.closeLive();await new Promise(resolve=>server.close(resolve));});
 async function client(){
  const joined=await fetch(base+'/live/join',{method:'POST',headers:{'content-type':'application/json'},body:'{}'});
  assert.equal(joined.status,200);
  const cookie=joined.headers.get('set-cookie').split(';')[0];
  const controller=new AbortController();abort.push(controller);
  const response=await fetch(base+'/live/events',{headers:{cookie},signal:controller.signal});
  assert.equal(response.status,200);
  const reader=response.body.getReader(),first=await reader.read(),txt=new TextDecoder().decode(first.value);
  const line=txt.split('\n').find(x=>x.startsWith('data: '));const snap=JSON.parse(line.slice(6));
  assert.equal(snap.type,'snapshot');
  async function post(path,body){
   const r=await fetch(base+'/live/'+path,{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({...body,requestId:body.requestId||randomUUID()})});
   return {status:r.status,data:await r.json()};
  }
  async function state(){const r=await fetch(base+'/live/state',{headers:{cookie}});return r.json();}
  return {cookie,snap,post,state};
 }
 return {base,client};
}

test('реальные подключения, все режимы и идемпотентность',async t=>{
 const {client,base}=await fixture(t),a=await client(),b=await client();
 const snap=await a.state();assert.equal(snap.players.length,2);assert.notEqual(a.snap.self,b.snap.self);
 assert.equal((await fetch(base+'/live/state')).status,401);
 const choices={cases:{caseId:'starter'},roulette:{choice:'red'},blackjack:{},mines:{},plinko:{},slots:{},wheel:{},coinflip:{choice:'heads'},dice:{choice:'under'},hilo:{},baccarat:{choice:'banker'}};
 for(const [game,opts] of Object.entries(choices)){
  const body={game,stake:100,...opts,requestId:randomUUID()};
  const first=await a.post('game/start',body),again=await a.post('game/start',body);
  assert.equal(first.status,200,game);assert.deepEqual(again.data,first.data,game);
  let r=first.data.round;
  if(r.status==='active'){
   const action={blackjack:'stand',mines:'pick',hilo:r.view.rank===13?'lower':'higher'}[game];
   assert.equal((await b.post('game/action',{roundId:r.id,action,cell:0})).status,409);
   let out=await a.post('game/action',{roundId:r.id,action,cell:0});assert.equal(out.status,200,game);r=out.data.round;
   if(r.status==='active'){out=await a.post('game/action',{roundId:r.id,action:'cashout'});r=out.data.round;}
  }
  assert.equal(r.status,'finished',game);assert.ok(r.result.payout>=0);
 }
 const history=await b.state();
 assert.ok(history.events.some(e=>e.name===a.snap.self&&e.kind==='finished'));
 assert.ok(history.events.every(e=>!Object.hasOwn(e,'stake')&&!Object.hasOwn(e,'payout')));
});

test('общий полёт, ожидание старта и остановка',async t=>{
 const {client}=await fixture(t),a=await client(),b=await client();
 const ra=(await a.post('game/start',{game:'crash',stake:100})).data.round;
 const rb=(await b.post('game/start',{game:'crash',stake:100})).data.round;
 assert.equal(ra.flightId,rb.flightId);assert.equal(ra.view.startedAt,rb.view.startedAt);
 assert.equal((await a.post('game/action',{roundId:ra.id,action:'cashout'})).status,400);
 await delay(700);
 const result=await a.post('game/action',{roundId:ra.id,action:'cashout'});
 if(result.status===200)assert.equal(result.data.round.status,'finished');
 else assert.equal(result.status,409);
 const snap=await b.state();assert.ok(snap.flight&&snap.flight.id===ra.flightId);
 assert.ok(snap.flight.participants.length===2);
});

test('онлайн-раунд изменяет только локальные виртуальные баллы',()=>{
 const store=new Map(),api=createDemo({getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)});
 api('/api/session');
 const active={id:'round-12345',game:'mines',stake:100,status:'active',revision:0,remote:true,view:{opened:[]},createdAt:new Date().toISOString()};
 const call=(mode,round)=>api('/api/games/online',{mode,round,requestId:randomUUID()});
 assert.equal(call('start',active).user.balance,2400);
 assert.equal(call('update',active).user.balance,2400);
 const done={...active,status:'finished',revision:1,view:null,result:{title:'Мина',detail:'Раунд завершён.',payout:0,visual:{type:'mines',mines:[0],opened:[]}}};
 assert.equal(call('update',done).user.balance,2400);
 assert.equal(call('update',done).user.balance,2400);
});

test('траектория и остановка ракеты',()=>{
 const a=crashFrame(1000,1000),b=crashFrame(1000,9000),end=crashFrame(0,0,2);
 assert.equal(a.multiplier,1);assert.ok(b.multiplier>2);assert.ok(b.x>a.x&&b.y<a.y);
 assert.equal(end.multiplier,2);assert.ok(end.x>a.x);
});
