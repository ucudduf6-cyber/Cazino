import {GAMES,CASES,CASE_WEIGHTS,RARITIES,WHEEL,PLINKO,CATEGORIES,PROMOS} from './catalog.js';
import {startGame,actGame,publicView,finishDouble,crashMultiplier,GameError} from './games.js';

const KEY='nova-play-demo-v1';
const MAX=1000000000;
const valid=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const id=()=>globalThis.crypto.randomUUID?.()||('r'+Date.now()+Array.from(globalThis.crypto.getRandomValues(new Uint32Array(2))).join(''));
const time=()=>new Date().toISOString();
const catalog={games:GAMES,cases:CASES,caseWeights:CASE_WEIGHTS,rarities:RARITIES,wheel:WHEEL,plinko:PLINKO,categories:CATEGORIES};
class DemoError extends Error {
 constructor(message,extra={}){super(message);this.data={error:message,...extra};}
}
const fail=(message,extra)=>{throw new DemoError(message,extra);};

// All state is local to this browser. It is intentionally editable and has no monetary value.
export function createDemo(storage) {
 let memory=null;
 const initial=()=>({version:1,user:{id:id(),username:null,guest:true,balance:0},ledger:[],rounds:[],redeemed:[],active:null,requests:{}});
 function load(){
  let raw;try{raw=storage.getItem(KEY);}catch{return memory?JSON.parse(memory):initial();}
  if(raw){try{const s=JSON.parse(raw);if(s.version===1&&s.user)return s;}catch{}}
  return memory?JSON.parse(memory):initial();
 }
 function save(s){
  const raw=JSON.stringify(s);memory=raw;
  try{storage.setItem(KEY,raw);}catch{}
 }
 const user=s=>({...s.user});
 function change(s,amount,kind,note){
  if(!Number.isSafeInteger(amount)||s.user.balance+amount<0)fail('Недостаточно баллов.');
  if(s.user.balance+amount>MAX)fail('Превышен лимит баланса.');
  s.user.balance+=amount;
  s.ledger.unshift({id:id(),kind,amount,balanceAfter:s.user.balance,note,createdAt:time()});
  s.ledger=s.ledger.slice(0,100);
 }
 function roundView(r){
  if(!r)return null;
  return {id:r.id,game:r.game,stake:r.stake,status:r.status,createdAt:r.createdAt,
   remote:!!r.remote,revision:r.revision??0,flightId:r.flightId||null,view:r.status==='active'?(r.remote?r.view:publicView(r.game,r.state)):null,result:r.result||null};
 }
 function settle(s,r,out){
  if(out.payout>0)change(s,out.payout,'payout','Результат: '+GAMES.find(g=>g.id===r.game).name);
  r.status='finished';r.result=out;delete r.state;
  s.rounds.unshift(roundView(r));s.rounds=s.rounds.slice(0,100);s.active=null;
  return roundView(r);
 }
 function refresh(s){
  const r=s.active;
  if(r?.game==='crash'&&!r.remote&&crashMultiplier(r.state.startedAt)>=r.state.point){
   return settle(s,r,actGame('crash',r.state,r.stake,'cashout').result);
  }
  return null;
 }
 function execute(s,path,b){
  if(path==='/api/profile'){
   if(typeof b.username!=='string'||!/^[a-zA-Zа-яА-ЯёЁ0-9_]{2,24}$/.test(b.username))fail('Имя должно содержать 2–24 буквы, цифры или подчёркивания.');
   s.user.username=b.username;s.user.guest=false;return {user:user(s)};
  }
  if(path==='/api/wallet/topup'){
   if(!valid(b.amount,100,100000))fail('Пополнение от 100 до 100 000 баллов.');
   change(s,b.amount,'topup','Тестовое пополнение');return {user:user(s),message:'Демо-баланс пополнен.'};
  }
  if(path==='/api/wallet/withdraw'){
   if(s.user.balance<5000)fail('Вывод недоступен. Нужно минимум 5 000 баллов на балансе.');
   if(!valid(b.amount,5000,s.user.balance))fail('Укажите от 5 000 баллов в пределах баланса.');
   change(s,-b.amount,'withdraw','Демо-заявка на вывод');
   return {user:user(s),message:'Демо-заявка создана. Реальных выплат нет.'};
  }
  if(path==='/api/promo'){
   const code=typeof b.code==='string'?b.code.trim().toUpperCase():'';
   if(!Object.hasOwn(PROMOS,code))fail('Промокод не найден.');
   if(s.redeemed.includes(code))fail('Промокод уже использован.');
   change(s,PROMOS[code],'promo','Промокод '+code);s.redeemed.push(code);
   return {user:user(s),message:'Начислено '+PROMOS[code].toLocaleString('ru-RU')+' баллов.'};
  }
  if(path==='/api/games/online-cancel'){
   const r=s.active;
   if(!r?.remote||r.id!==b.roundId)fail('Онлайн-раунд не найден.');
   const round=settle(s,r,{title:'Раунд отменён',detail:'Виртуальные баллы возвращены.',payout:r.stake,visual:{type:'text'}});
   return {user:user(s),round};
  }
  if(path==='/api/games/online'){
   const p=b.round;
   if(!p||!GAMES.some(g=>g.id===p.game)||typeof p.id!=='string'||!Number.isSafeInteger(p.stake)||p.stake<0||!['active','finished'].includes(p.status))fail('Некорректный онлайн-раунд.');
   const previous=s.rounds.find(x=>x.id===p.id);
   if(previous)return {user:user(s),round:previous};
   let r=s.active;
   if(b.mode==='start'){
    if(r)fail('Завершите текущий раунд.',{round:roundView(r)});
    change(s,-p.stake,'stake','Ставка: '+GAMES.find(g=>g.id===p.game).name);
    r={...p,remote:true};
   }else{
    if(!r?.remote||r.id!==p.id)fail('Онлайн-раунд не найден.');
    if(p.revision<=r.revision)return {user:user(s),round:roundView(r)};
    if(p.stake<r.stake)fail('Некорректная ставка.');
    if(p.stake>r.stake)change(s,-(p.stake-r.stake),'stake','Удвоение ставки: Блэкджек');
    r={...p,remote:true};
   }
   let round;if(p.status==='finished')round=settle(s,r,p.result);
   else{s.active=r;round=roundView(r);}
   return {user:user(s),round};
  }
  if(path==='/api/games/start'){
   refresh(s);
   if(s.active)fail('Завершите текущий раунд.',{round:roundView(s.active)});
   if(!GAMES.some(g=>g.id===b.game))fail('Неизвестный режим.');
   if(b.game!=='cases'&&!valid(b.stake,10,5000))fail('Ставка от 10 до 5 000 баллов.');
   const out=startGame(b.game,b.game==='cases'?0:b.stake,b);
   change(s,-out.stake,'stake','Ставка: '+GAMES.find(g=>g.id===b.game).name);
   const r={id:id(),game:b.game,stake:out.stake,status:out.result?'finished':'active',createdAt:time(),state:out.state||{}};
   let round;if(out.result)round=settle(s,r,out.result);else{s.active=r;round=roundView(r);}
   return {user:user(s),round};
  }
  if(path==='/api/games/action'){
   const r=s.active;
   if(!r||r.id!==b.roundId)fail('Раунд не найден или уже завершён.');
   const out=actGame(r.game,r.state,r.stake,b.action,b);
   if(out.extra){
    change(s,-out.extra,'stake','Удвоение ставки: Блэкджек');
    r.stake+=out.extra;out.result=finishDouble(out.state,r.stake);
   }
   let round;if(out.result)round=settle(s,r,out.result);else{r.state=out.state;round=roundView(r);}
   return {user:user(s),round};
  }
  fail('Неизвестное действие.');
 }
 return function(path,body) {
  if(path==='/api/catalog'&&body===undefined)return catalog;
  const s=load();
  if(!s.ledger.length)change(s,2500- s.user.balance,'welcome','Стартовый демобаланс');
  if(path==='/api/session'&&body===undefined){
   const endedRound=refresh(s);save(s);return {user:user(s),round:roundView(s.active),endedRound};
  }
  if(path==='/api/history'&&body===undefined)return {ledger:s.ledger,rounds:s.rounds};
  if(path==='/api/guest'&&body!==undefined){save(s);return {user:user(s)};}
  if(!body||typeof body!=='object')fail('Некорректный запрос.');
  if(path==='/api/profile'){const out=execute(s,path,body);save(s);return out;}
  const rid=body.requestId;
  if(typeof rid!=='string'||!/^[a-zA-Z0-9_-]{8,100}$/.test(rid))fail('Некорректный запрос.');
  const fp=JSON.stringify([path,body]),old=Object.hasOwn(s.requests,rid)?s.requests[rid]:null;
  if(old){if(old.fp!==fp)fail('Идентификатор запроса уже использован.');return old.response;}
  let out;try{out=execute(s,path,body);}catch(e){if(e instanceof GameError)fail(e.message);throw e;}
  s.requests[rid]={fp,response:out};
  const keys=Object.keys(s.requests);for(const k of keys.slice(0,Math.max(0,keys.length-200)))delete s.requests[k];
  save(s);return out;
 };
}
