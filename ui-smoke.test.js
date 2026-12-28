import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {setImmediate as tick} from 'node:timers/promises';

test('автономная сборка отображает зал и обрабатывает действия',async()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
 assert.equal(scripts.length,1);
 const elements=new Map(),events={},windowEvents={},storage=new Map(),timers=new Map(),location={hash:'#/'};let timerId=0;
 function el(key){
  if(!elements.has(key))elements.set(key,{innerHTML:'',textContent:'',className:'',open:false,
   addEventListener(){},showModal(){this.open=true;},close(){this.open=false;},focus(){},isConnected:true});
  return elements.get(key);
 }
 const document={querySelector:el,querySelectorAll:()=>[],addEventListener:(type,fn)=>events[type]=fn};
 const window={addEventListener:(type,fn)=>windowEvents[type]=fn,scrollTo(){}};
 const localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
 class FormData {constructor(form){this.values=form.values;}[Symbol.iterator](){return Object.entries(this.values)[Symbol.iterator]();}}
 const context={document,window,location,localStorage,crypto,FormData,console,
  setTimeout:(fn,ms)=>{const id=++timerId;timers.set(id,{fn,ms});return id;},clearTimeout:id=>timers.delete(id),setInterval:()=>1,clearInterval(){}};
 runInNewContext(scripts[0][1],context,{timeout:5000});
 await tick();
 assert.match(el('#main').innerHTML,/Все игры/);
 assert.equal((el('#game-grid').innerHTML.match(/class="game-card"/g)||[]).length,12);
 const click=(action,extra={})=>events.click({target:{closest:()=>({dataset:{action,...extra}})}});
 const go=async hash=>{location.hash=hash;windowEvents.hashchange();await tick();};
 const submit=async(kind,values={})=>{
  const form={dataset:{form:kind},values};
  events.submit({target:{closest:()=>form},preventDefault(){},submitter:{disabled:false,isConnected:true}});
  await tick();
 };
 click('favorite',{id:'cases'});await go('#/favorites');
 assert.match(el('#main').innerHTML,/Кейсы/);
 await go('#/wallet');assert.match(el('#main').innerHTML,/Вывод недоступен/);
 await submit('promo',{code:'VLADROGEN27'});
 assert.match(el('#main').innerHTML,/32.?500/);
 assert.doesNotMatch(el('#main').innerHTML,/Вывод недоступен/);
 click('account');assert.equal(el('#dialog').open,true);
 await submit('profile',{username:'Игрок'});assert.equal(el('#dialog').open,false);
 await go('#/game/cases');await submit('start');
 assert.match(el('#main').innerHTML,/case-scene is-playing/);
 assert.match(el('#main').innerHTML,/skip-presentation/);
 click('skip-presentation');await tick();
 assert.match(el('#main').innerHTML,/stage-result/);
 await go('#/game/roulette');await submit('start');
 assert.match(el('#main').innerHTML,/rotor-disc is-playing/);
 const finish=[...timers.values()].find(x=>x.ms===4280);assert.ok(finish);finish.fn();await tick();
 assert.match(el('#main').innerHTML,/stage-result/);
 await go('#/game/cases');await submit('start');
 assert.match(el('#main').innerHTML,/case-scene is-playing/);
 await go('#/history');assert.match(el('#main').innerHTML,/История/);
 await go('#/game/cases');assert.match(el('#main').innerHTML,/stage-result/);
 await go('#/history');assert.match(el('#main').innerHTML,/Промокод/);
});
