import {CASES, CASE_WEIGHTS, RARITIES, WHEEL, PLINKO, SYMBOLS} from './catalog.js';

// Rejection sampling keeps all integers in the range equally likely.
function randomInt(min,max) {
 const range=max-min,limit=Math.floor(4294967296/range)*range;
 if(!Number.isSafeInteger(range)||range<1||range>4294967296)throw new Error('Invalid random range');
 const value=new Uint32Array(1);
 do {globalThis.crypto.getRandomValues(value);} while(value[0]>=limit);
 return min+value[0]%range;
}
export class GameError extends Error {}
const fail = message => { throw new GameError(message); };
const int = (min,max) => randomInt(min,max+1);
const choose = a => a[int(0,a.length-1)];
const money = (stake, multiplier) => Math.floor(stake * Math.round(multiplier*100) / 100);
const result = (title,detail,payout,visual={type:'text'}) => ({title,detail,payout,visual});
const pickChoice = (v,allowed) => {if(!allowed.includes(v)) fail('Выберите допустимый вариант.'); return v;};
const shuffle = a => {for(let i=a.length-1;i>0;i--){const j=int(0,i);[a[i],a[j]]=[a[j],a[i]];}return a;};
const suits = ['♠','♥','♦','♣'];
const deck = (n=1) => shuffle(Array.from({length:52*n},(_,i)=>({rank:i%13+1,suit:suits[Math.floor(i/13)%4]})));
export const cardName = c => ({1:'A',11:'J',12:'Q',13:'K'}[c.rank] || String(c.rank)) + c.suit;
const cardsVisual = (player,dealer) => ({type:'cards',player:player.map(cardName),dealer:dealer.map(cardName)});
function bjScore(cards) {
 let n=cards.reduce((s,c)=>s+(c.rank===1?11:Math.min(c.rank,10)),0), aces=cards.filter(c=>c.rank===1).length;
 while(n>21 && aces-->0)n-=10;
 return n;
}
function settleBJ(s,stake,forceBust=false) {
 if(forceBust || bjScore(s.player)>21) return result('Перебор','Сумма карт больше 21.',0,cardsVisual(s.player,s.dealer));
 while(bjScore(s.dealer)<17)s.dealer.push(s.deck.pop());
 const p=bjScore(s.player), d=bjScore(s.dealer);
 if(d>21 || p>d) return result('Победа',p+' против '+d+'.',stake*2,cardsVisual(s.player,s.dealer));
 if(p===d) return result('Ничья','Ставка возвращена.',stake,cardsVisual(s.player,s.dealer));
 return result('Победа дилера',p+' против '+d+'.',0,cardsVisual(s.player,s.dealer));
}
const red = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
export function crashMultiplier(startedAt,now=Date.now()) {
 return Math.max(1,Math.floor(Math.exp(Math.min(6,Math.max(0,now-startedAt)/8000))*100)/100);
}
export function minesMultiplier(count) {
 let probability=1;
 for(let i=0;i<count;i++) probability *= (22-i)/(25-i);
 return Math.floor((0.96/probability)*100)/100;
}
export function startGame(game,stake,options={}) {
 let c=options.choice;
 if(game==='cases') {
  const box=CASES.find(x=>x.id===options.caseId);
  if(!box) fail('Выберите кейс.');
  const roll=int(1,10000); let sum=0, index=0;
  for(let i=0;i<CASE_WEIGHTS.length;i++){sum+=CASE_WEIGHTS[i];if(roll<=sum){index=i;break;}}
  return {stake:box.price,result:result(RARITIES[index],box.name+' · '+(CASE_WEIGHTS[index]/100)+'% шанс',box.rewards[index],{type:'case',rarity:index,amount:box.rewards[index]})};
 }
 if(game==='roulette') {
  pickChoice(c,['red','black','odd','even','zero','number']);
  if(c==='number' && (!Number.isInteger(options.number)||options.number<0||options.number>36)) fail('Введите число от 0 до 36.');
  const n=int(0,36), color=n===0?'green':red.has(n)?'red':'black';
  const won=c===color || (c==='zero'&&n===0) || (n!==0 && ((c==='odd'&&n%2===1)||(c==='even'&&n%2===0))) || (c==='number'&&n===options.number);
  return {stake,result:result(won?'Победа':'Без выигрыша','Выпало число '+n+'.',won?stake*((c==='number'||c==='zero')?36:2):0,{type:'number',value:String(n),color})};
 }
 if(game==='blackjack') {
  const d=deck(), s={deck:d,player:[d.pop(),d.pop()],dealer:[d.pop(),d.pop()]};
  const p=bjScore(s.player), q=bjScore(s.dealer);
  if(p===21 || q===21) {
   const payout=p===21&&q===21?stake:p===21?money(stake,2.5):0;
   return {stake,result:result(p===21&&q===21?'Ничья':p===21?'Блэкджек':'Блэкджек дилера','Раунд завершён с первых двух карт.',payout,cardsVisual(s.player,s.dealer))};
  }
  return {stake,state:s};
 }
 if(game==='mines') return {stake,state:{mines:shuffle(Array.from({length:25},(_,i)=>i)).slice(0,3),opened:[]}};
 if(game==='crash') {
  const u=int(1,1000000)/1000000;
  const point=Math.max(1,Math.min(100,Math.floor(0.96/u*100)/100));
  return {stake,state:{startedAt:Date.now(),point}};
 }
 if(game==='plinko') {
  const path=Array.from({length:8},()=>int(0,1)),slot=path.reduce((a,b)=>a+b,0),multiplier=PLINKO[slot];
  return {stake,result:result('×'+multiplier,'Шар попал в корзину '+(slot+1)+'.',money(stake,multiplier),{type:'plinko',path,slot,multiplier})};
 }
 if(game==='slots') {
  const reels=Array.from({length:3},()=>choose(SYMBOLS)),unique=new Set(reels).size,multiplier=unique===1?15:unique===2?1.8:0;
  return {stake,result:result(multiplier?'×'+multiplier:'Без выигрыша','Барабаны остановились.',money(stake,multiplier),{type:'reels',values:reels})};
 }
 if(game==='wheel') {
  const index=int(0,11),multiplier=WHEEL[index];
  return {stake,result:result('×'+multiplier,'Сектор '+(index+1)+' из 12.',money(stake,multiplier),{type:'wheel',index,multiplier})};
 }
 if(game==='coinflip') {
  pickChoice(c,['heads','tails']);const side=choose(['heads','tails']),won=side===c;
  return {stake,result:result(won?'Победа':'Без выигрыша',side==='heads'?'Выпал орёл.':'Выпала решка.',won?money(stake,1.94):0,{type:'coin',side})};
 }
 if(game==='dice') {
  pickChoice(c,['under','over']);const n=int(1,100),won=c==='under'?n<=48:n>=53;
  return {stake,result:result(won?'Победа':'Без выигрыша','Выпало '+n+'.',won?stake*2:0,{type:'number',value:String(n)})};
 }
 if(game==='hilo') return {stake,state:{rank:int(1,13)}};
 if(game==='baccarat') {
  pickChoice(c,['player','banker','tie']);
  const d=deck(8),p=[d.pop(),d.pop()],b=[d.pop(),d.pop()];
  const score=a=>a.reduce((s,x)=>s+(x.rank>=10?0:x.rank),0)%10;
  let ps=score(p),bs=score(b);
  if(ps<8 && bs<8) {
   let third=null;
   if(ps<=5){const x=d.pop();p.push(x);third=x.rank>=10?0:x.rank;}
   let draw=third===null?bs<=5:bs<=2 || (bs===3&&third!==8) || (bs===4&&third>=2&&third<=7) || (bs===5&&third>=4&&third<=7) || (bs===6&&third>=6&&third<=7);
   if(draw)b.push(d.pop());
  }
  ps=score(p);bs=score(b);const winner=ps===bs?'tie':ps>bs?'player':'banker';
  const labels={tie:'Ничья',player:'Игрок',banker:'Банкир'};
  const payout=winner==='tie'&&c!=='tie'?stake:winner===c?money(stake,{player:2,banker:1.95,tie:9}[c]):0;
  return {stake,result:result(labels[winner], 'Игрок '+ps+' · Банкир '+bs+'.',payout,{type:'cards',player:p.map(cardName),dealer:b.map(cardName),labels:['Игрок','Банкир']})};
 }
 fail('Неизвестный режим.');
}
export function publicView(game,s,now=Date.now()) {
 if(game==='blackjack')return {player:s.player.map(cardName),dealer:[cardName(s.dealer[0]),'🂠'],score:bjScore(s.player),canDouble:s.player.length===2};
 if(game==='mines')return {opened:s.opened, nextMultiplier:s.opened.length<22?minesMultiplier(s.opened.length+1):null, multiplier:s.opened.length?minesMultiplier(s.opened.length):0};
 if(game==='crash')return {startedAt:s.startedAt,serverNow:now,multiplier:Math.min(crashMultiplier(s.startedAt,now),s.point)};
 if(game==='hilo')return {rank:s.rank};
 return {};
}
export function actGame(game,s,stake,action,options={},now=Date.now()) {
 if(game==='blackjack') {
  if(action==='stand')return {result:settleBJ(s,stake)};
  if(action==='hit') {s.player.push(s.deck.pop());const score=bjScore(s.player);if(score>21)return {result:settleBJ(s,stake,true)};if(score===21)return {result:settleBJ(s,stake)};return {state:s};}
  if(action==='double'&&s.player.length===2) {s.player.push(s.deck.pop());return {state:s,extra:stake,double:true};}
  fail('Недопустимое действие.');
 }
 if(game==='mines') {
  if(action==='cashout') {if(!s.opened.length)fail('Сначала откройте клетку.');const m=minesMultiplier(s.opened.length);return {result:result('Баллы получены','Коэффициент ×'+m+'.',money(stake,m),{type:'mines',mines:s.mines,opened:s.opened})};}
  if(action!=='pick'||!Number.isInteger(options.cell)||options.cell<0||options.cell>=25||s.opened.includes(options.cell))fail('Выберите закрытую клетку.');
  if(s.mines.includes(options.cell))return {result:result('Мина','Раунд завершён.',0,{type:'mines',mines:s.mines,opened:s.opened})};
  s.opened.push(options.cell);
  if(s.opened.length===22) return {result:result('Поле открыто','Все безопасные клетки найдены.',money(stake,minesMultiplier(22)),{type:'mines',mines:s.mines,opened:s.opened})};
  return {state:s};
 }
 if(game==='crash') {
  const m=crashMultiplier(s.startedAt,now);
  if(m>=s.point) return {result:result('Краш','Множитель остановился на ×'+s.point+'.',0,{type:'number',value:'×'+s.point})};
  if(action!=='cashout')fail('Недопустимое действие.');
  return {result:result('Баллы получены','Вы забрали ×'+m+'.',money(stake,m),{type:'number',value:'×'+m})};
 }
 if(game==='hilo') {
  pickChoice(action,['higher','lower']);
  const count=action==='higher'?13-s.rank:s.rank-1;
  if(count===0)fail('Такой выбор невозможен для этой карты.');
  const next=int(1,13),won=action==='higher'?next>s.rank:next<s.rank,m=Math.floor(0.96*13/count*100)/100;
  return {result:result(won?'Победа':'Без выигрыша','Первая карта '+s.rank+', следующая '+next+'. Коэффициент ×'+m+'.',won?money(stake,m):0,{type:'hilo',values:[s.rank,next]})};
 }
 fail('Недопустимое действие.');
}
export function finishDouble(s,stake) {return settleBJ(s,stake);}
