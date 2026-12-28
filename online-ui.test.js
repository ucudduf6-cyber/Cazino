import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {setTimeout as delay} from 'node:timers/promises';
import {createNovaServer} from '../server.mjs';

test('интерфейс подключается к настоящему эфиру и играет онлайн',async t=>{
 const server=createNovaServer({countdownMs:180});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port+'/';
 let cookie='',streams=[];
 t.after(async()=>{for(const s of streams)s.close();server.closeLive();await new Promise(r=>server.close(r));});
 async function browserFetch(url,opts={}){
  const res=await fetch(url,{...opts,headers:{...opts.headers,...(cookie?{cookie}:{})}});
  const set=res.headers.get('set-cookie');if(set)cookie=set.split(';')[0];
  return res;
 }
 class EventSource {
  constructor(url){
   this.ctrl=new AbortController();streams.push(this);
   (async()=>{
    const r=await browserFetch(url,{signal:this.ctrl.signal});
    if(!r.ok)throw Error('SSE');
    const reader=r.body.getReader(),decoder=new TextDecoder();let buffer='';
    while(true){
     const x=await reader.read();if(x.done)break;
     buffer+=decoder.decode(x.value,{stream:true});
     let pos;while((pos=buffer.indexOf('\n\n'))>=0){
      const block=buffer.slice(0,pos);buffer=buffer.slice(pos+2);
      const line=block.split('\n').find(s=>s.startsWith('data: '));if(line)this.onmessage?.({data:line.slice(6)});
     }
    }
   })().catch(()=>{if(!this.ctrl.signal.aborted)this.onerror?.();});
  }
  close(){this.ctrl.abort();}
 }
 const elements=new Map(),events={},windowEvents={},storage=new Map(),session=new Map();
 function el(key){if(!elements.has(key))elements.set(key,{innerHTML:'',textContent:'',className:'',open:false,
  addEventListener(){},setAttribute(){},showModal(){this.open=true;},close(){this.open=false;},focus(){},isConnected:true});return elements.get(key);}
 const document={querySelector:el,querySelectorAll:()=>[],addEventListener:(k,f)=>events[k]=f};
 const window={matchMedia:()=>({matches:true}),addEventListener:(k,f)=>windowEvents[k]=f,scrollTo(){},confirm:()=>true};
 const location={hash:'#/online',href:base,protocol:'http:'};
 const localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
 const sessionStorage={getItem:k=>session.get(k)??null,setItem:(k,v)=>session.set(k,v),removeItem:k=>session.delete(k)};
 class FormData {constructor(f){this.v=f.values;}[Symbol.iterator](){return Object.entries(this.v)[Symbol.iterator]();}}
 const later=(fn,ms)=>{const id=setTimeout(fn,ms);id.unref();return id;};
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
 runInNewContext(script,{document,window,location,localStorage,sessionStorage,crypto,FormData,EventSource,
  fetch:browserFetch,URL,console,setTimeout:later,clearTimeout,setInterval,clearInterval},{timeout:5000});
 async function until(fn){for(let i=0;i<150;i++){if(fn())return;await delay(20);}throw Error('UI timeout: '+el('#main').innerHTML.slice(0,200));}
 const click=action=>events.click({target:{closest:()=>({dataset:{action}})}});
 await until(()=>el('#main').innerHTML.includes('Подключение'));
 click('live-on');await until(()=>el('#main').innerHTML.includes('1 онлайн'));
 location.hash='#/game/roulette';windowEvents.hashchange();
 await until(()=>el('#main').innerHTML.includes('Рулетка'));
 events.submit({target:{closest:()=>({dataset:{form:'start'},values:{}})},preventDefault(){},submitter:{isConnected:true}});
 await until(()=>el('#main').innerHTML.includes('stage-result'));
 const saved=JSON.parse(storage.get('nova-play-demo-v1'));
 assert.equal(saved.rounds[0].remote,true);assert.equal(saved.rounds[0].game,'roulette');
 location.hash='#/game/crash';windowEvents.hashchange();
 await until(()=>el('#main').innerHTML.includes('crash-chart'));
 events.submit({target:{closest:()=>({dataset:{form:'start'},values:{}})},preventDefault(){},submitter:{isConnected:true}});
 await until(()=>JSON.parse(storage.get('nova-play-demo-v1')).active?.game==='crash');
 await delay(220);
 if(JSON.parse(storage.get('nova-play-demo-v1')).active){
  events.click({target:{closest:()=>({dataset:{action:'round-action',value:'cashout'},isConnected:true})}});
 }
 await until(()=>!JSON.parse(storage.get('nova-play-demo-v1')).active);
 assert.equal(JSON.parse(storage.get('nova-play-demo-v1')).rounds[0].game,'crash');
 location.hash='#/online';windowEvents.hashchange();
 await until(()=>el('#main').innerHTML.includes('Плюс по баллам')||el('#main').innerHTML.includes('Минус по баллам')||el('#main').innerHTML.includes('Возврат ставки'));
 click('live-off');
});
