import test from 'node:test';
import assert from 'node:assert/strict';
import {createDemo} from '../src/demo.js';
import {GAMES,CASES,CASE_WEIGHTS,WHEEL,PLINKO} from '../src/catalog.js';

function setup(){
 const values=new Map();
 const storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
 const api=createDemo(storage);
 const change=(path,body={})=>api(path,{...body,requestId:crypto.randomUUID()});
 return {api,change,storage};
}
test('каталог, стартовый баланс, профиль и сохранение',()=>{
 const {api,change,storage}=setup();
 assert.equal(api('/api/catalog').games.length,12);
 assert.equal(CASE_WEIGHTS.reduce((a,b)=>a+b),10000);
 assert.equal(WHEEL.length,12);assert.equal(PLINKO.length,9);
 assert.equal(api('/api/session').user.balance,2500);
 assert.equal(api('/api/profile',{username:'Тест_1'}).user.username,'Тест_1');
 change('/api/wallet/topup',{amount:1000});
 assert.equal(createDemo(storage)('/api/session').user.balance,3500);
 assert.throws(()=>api('/api/profile',{username:'!'}));
});
test('промокод, порог и повтор запроса',()=>{
 const {api,change}=setup();api('/api/session');
 assert.throws(()=>change('/api/wallet/withdraw',{amount:5000}),/5 000/);
 const request={code:'vladrogen27',requestId:crypto.randomUUID()};
 const first=api('/api/promo',request);assert.equal(first.user.balance,32500);
 assert.deepEqual(api('/api/promo',request),first);
 assert.throws(()=>api('/api/promo',{...request,code:'NOVA500'}));
 assert.throws(()=>change('/api/promo',{code:'VLADROGEN27'}),/уже использован/);
 assert.equal(change('/api/wallet/withdraw',{amount:5000}).user.balance,27500);
 assert.throws(()=>change('/api/wallet/withdraw',{amount:4999}));
 assert.throws(()=>change('/api/wallet/topup',{amount:-1}));
 assert.equal(api('/api/history').ledger[0].kind,'withdraw');
});
test('все режимы запускаются и завершаются',()=>{
 const {api,change}=setup();api('/api/session');
 change('/api/wallet/topup',{amount:100000});
 const options={
  cases:{caseId:'starter'},roulette:{choice:'number',number:17},blackjack:{},
  mines:{},crash:{},plinko:{},slots:{},wheel:{},coinflip:{choice:'heads'},
  dice:{choice:'under'},hilo:{},baccarat:{choice:'banker'}
 };
 for(const g of GAMES){
  let r=change('/api/games/start',{game:g.id,stake:100,...options[g.id]}).round;
  if(r.status==='active'){
   const view=JSON.stringify(r.view);
   assert.ok(!view.includes('"deck"')&&!view.includes('"mines"')&&!view.includes('"point"'));
   assert.throws(()=>change('/api/games/start',{game:'dice',stake:10,choice:'under'}));
   const action={blackjack:'stand',mines:'pick',crash:'cashout',hilo:r.view.rank===13?'lower':'higher'}[g.id];
   r=change('/api/games/action',{roundId:r.id,action,cell:0}).round;
   if(r.status==='active')r=change('/api/games/action',{roundId:r.id,action:'cashout'}).round;
  }
  assert.equal(r.status,'finished',g.id);
  assert.ok(Number.isSafeInteger(r.result.payout)&&r.result.payout>=0);
 }
 assert.equal(api('/api/history').rounds.length,12);
});
test('валидация ставок и цен',()=>{
 const {api,change}=setup();api('/api/session');
 assert.throws(()=>change('/api/games/start',{game:'dice',stake:0,choice:'under'}));
 assert.throws(()=>change('/api/games/start',{game:'roulette',stake:100,choice:'number',number:37}));
 assert.throws(()=>change('/api/games/start',{game:'cases',caseId:'invalid'}));
 assert.equal(api('/api/session').user.balance,2500);
 for(const box of CASES)assert.equal(typeof box.price,'number');
});

test('зеро в рулетке выплачивает выигрыш',async()=>{
 const {startGame}=await import('../src/games.js');
 const descriptor=Object.getOwnPropertyDescriptor(globalThis,'crypto');
 Object.defineProperty(globalThis,'crypto',{configurable:true,value:{getRandomValues(a){a.fill(0);return a;}}});
 try{
  const out=startGame('roulette',100,{choice:'zero'});
  assert.equal(out.result.visual.value,'0');assert.equal(out.result.payout,3600);
 }finally{Object.defineProperty(globalThis,'crypto',descriptor);}
});
