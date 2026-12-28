// Online mode is optional. Only anonymous session aliases and demo outcomes are shared.
export function createLive({onChange=()=>{},onRound=()=>{}}={}){
 const state={status:'off',self:null,players:[],events:[],flight:null,clockOffset:0};
 let source=null,connecting=null;
 const endpoint=p=>new URL('./live/'+p,location.href).href;
 const changed=()=>onChange(state);
 function apply(data){
  if(Number.isFinite(data.serverNow))state.clockOffset=data.serverNow-Date.now();
  if(data.self)state.self=data.self;
  if(data.players)state.players=data.players;
  if(data.events)state.events=data.events;
  if(Object.hasOwn(data,'flight'))state.flight=data.flight;
 }
 async function request(path,body){
  if(location.protocol==='file:')throw new Error('Для онлайна запустите сервер из архива.');
  let response;
  const options={method:body===undefined?'GET':'POST',credentials:'same-origin',
    headers:body===undefined?{}:{'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})};
  try{response=await fetch(endpoint(path),options);}
  catch{
   if(body===undefined)throw new Error('Сервер онлайна недоступен.');
   try{response=await fetch(endpoint(path),options);}catch{throw new Error('Сервер онлайна недоступен.');}
  }
  let data;try{data=await response.json();}catch{throw new Error('Для онлайна нужен Node.js-сервер из архива. GitHub Pages работает только в деморежиме.');}
  if(!response.ok)throw new Error(data.error||'Сервер онлайна недоступен.');
  return data;
 }
 function disconnect(remember=false){
  if(source){source.close();source=null;}
  state.status='off';state.self=null;state.players=[];state.events=[];state.flight=null;
  if(!remember)try{sessionStorage.removeItem('nova-live-enabled');}catch{}
  changed();
 }
 async function connect(){
  if(state.status==='online')return request('state');
  if(connecting)return connecting;
  state.status='connecting';changed();
  connecting=(async()=>{
   try{
    await request('join',{});
    return await new Promise((resolve,reject)=>{
     const es=new EventSource(endpoint('events'));source=es;
     const timeout=setTimeout(()=>{if(source===es){disconnect(true);reject(new Error('Не удалось подключиться к эфиру.'));}},10000);
     es.onmessage=e=>{
      let d;try{d=JSON.parse(e.data);}catch{return;}
      if(d.type==='snapshot'){
       clearTimeout(timeout);apply(d);state.status='online';
       try{sessionStorage.setItem('nova-live-enabled','1');}catch{}
       changed();resolve(d);return;
      }
      if(d.type==='presence')state.players=d.players||[];
      if(d.type==='activity'){state.events.unshift(d.event);state.events=state.events.slice(0,40);}
      if(d.type==='flight'){state.flight=d.flight;if(Number.isFinite(d.flight?.serverNow))state.clockOffset=d.flight.serverNow-Date.now();}
      if(d.type==='round')onRound(d.round);
      changed();
     };
     es.onerror=()=>{
      clearTimeout(timeout);
      const wasConnecting=state.status==='connecting';
      if(source===es)disconnect(true);
      if(wasConnecting)reject(new Error('Соединение с эфиром прервано.'));
     };
    });
   }catch(e){if(state.status!=='off')disconnect(true);throw e;}
   finally{connecting=null;}
  })();
  return connecting;
 }
 async function play(path,body){
  if(state.status!=='online')throw new Error('Подключитесь к эфиру.');
  try{return await request(path,body);}
  catch(e){throw e;}
 }
 function remembered(){try{return sessionStorage.getItem('nova-live-enabled')==='1';}catch{return false;}}
 return {state,connect,disconnect,remembered,play,stateRequest:()=>request('state')};
}
