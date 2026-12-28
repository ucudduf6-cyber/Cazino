import http from 'node:http';
import {randomBytes,randomUUID,webcrypto} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve,dirname} from 'node:path';
import {GAMES,CASES} from './src/catalog.js';
import {startGame,actGame,publicView,finishDouble,crashMultiplier} from './src/games.js';

globalThis.crypto??=webcrypto;
const root=dirname(fileURLToPath(import.meta.url));
const gameIds=new Set(GAMES.map(g=>g.id));
const validInt=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
class HttpError extends Error{constructor(status,message){super(message);this.status=status;}}
const fail=(status,message)=>{throw new HttpError(status,message);};
const publicRound=r=>r?{id:r.id,game:r.game,stake:r.stake,status:r.status,createdAt:r.createdAt,
 revision:r.revision,remote:true,flightId:r.flightId||null,view:r.status==='active'?publicView(r.game,r.state):null,result:r.result||null}:null;
const cookieToken=req=>(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('nova_live='))?.slice(10)||'';

export function createNovaServer({countdownMs=4000}={}){
 const sessions=new Map(),events=[],limits=new Map();
 let flight=null;
 const now=()=>Date.now();
 const online=s=>s.sockets.size>0;
 const name=()=>{let n;do{n='Игрок '+randomBytes(3).toString('hex').toUpperCase();}while([...sessions.values()].some(s=>s.name===n));return n;};
 function send(res,data){try{res.write('data: '+JSON.stringify(data)+'\n\n');}catch{}}
 function broadcast(data){for(const s of sessions.values())for(const res of s.sockets)send(res,data);}
 function privateSend(s,data){for(const res of s.sockets)send(res,data);}
 function players(){
  return [...sessions.values()].filter(online).map(s=>({name:s.name,game:s.active?.game||null})).slice(0,200);
 }
 function flightView(t=now()){
  if(!flight)return null;
  const phase=flight.endedAt?'ended':t<flight.startsAt?'waiting':'flying';
  return {id:flight.id,phase,startsAt:flight.startsAt,serverNow:t,
   multiplier:phase==='ended'?flight.point:phase==='waiting'?1:Math.min(flight.point,crashMultiplier(flight.startsAt,t)),
   participants:[...flight.members.values()].map(x=>({...x}))};
 }
 function snapshot(s){return {type:'snapshot',self:s.name,players:players(),events:events.slice(0,40),flight:flightView(),
  active:publicRound(s.active),last:publicRound(s.last),serverNow:now()};}
 function presence(){broadcast({type:'presence',players:players()});}
 function publish(s,r,kind){
  const out=r.result;
  const outcome=out?(out.payout>r.stake?'win':out.payout===r.stake?'draw':'loss'):null;
  let multiplier=null;
  if(r.game==='crash'&&out?.title==='Баллы получены')multiplier=Number(String(out.visual.value).replace('×',''));
  const e={id:randomUUID(),name:s.name,game:r.game,kind,outcome,multiplier,at:now()};
  events.unshift(e);events.splice(40);broadcast({type:'activity',event:e});
 }
 function finish(s,r,result,notify=false){
  r.status='finished';r.result=result;delete r.state;r.revision++;
  s.active=null;s.last=r;publish(s,r,'finished');presence();
  if(notify)privateSend(s,{type:'round',round:publicRound(r)});
  return publicRound(r);
 }
 function tick(t=now()){
  if(flight&&!flight.endedAt&&t>=flight.startsAt){
   if(!flight.flying){flight.flying=true;for(const m of flight.members.values())if(m.status==='waiting')m.status='flying';broadcast({type:'flight',flight:flightView(t)});}
   if(crashMultiplier(flight.startsAt,t)>=flight.point){
    flight.endedAt=t;
    for(const s of sessions.values()){
     if(s.active?.game==='crash'&&s.active.flightId===flight.id){
      const r=s.active,out=actGame('crash',r.state,r.stake,'cashout',{},t);
      const m=flight.members.get(s.token);if(m)m.status='crashed';
      finish(s,r,out.result,true);
     }
    }
    broadcast({type:'flight',flight:flightView(t)});
   }
  }
  if(flight?.endedAt&&t-flight.endedAt>=2500){
   flight=null;broadcast({type:'flight',flight:null});
  }
 }
 function session(req){const token=cookieToken(req);return /^[a-f0-9]{64}$/.test(token)?sessions.get(token):null;}
 function makeSession(){
  if(sessions.size>=500)fail(503,'Слишком много подключений.');
  const token=randomBytes(32).toString('hex');
  const s={token,name:name(),sockets:new Set(),active:null,last:null,replies:new Map(),seen:now()};
  sessions.set(token,s);return s;
 }
 function start(s,b){
  tick();if(s.active)fail(409,'Завершите текущий раунд.');
  if(!gameIds.has(b.game))fail(400,'Неизвестный режим.');
  if(b.game!=='cases'&&!validInt(b.stake,10,5000))fail(400,'Ставка от 10 до 5 000 баллов.');
  let out,flightId=null;
  if(b.game==='crash'){
   const t=now();
   if(flight&&(flight.endedAt||t>=flight.startsAt))fail(409,'Полёт уже начался. Дождитесь следующего.');
   if(!flight){
    const generated=startGame('crash',b.stake).state;
    flight={id:randomUUID(),startsAt:t+countdownMs,point:generated.point,members:new Map(),flying:false,endedAt:null};
    broadcast({type:'flight',flight:flightView(t)});
   }
   flightId=flight.id;out={stake:b.stake,state:{startedAt:flight.startsAt,point:flight.point}};
  }else out=startGame(b.game,b.game==='cases'?0:b.stake,b);
  const r={id:randomUUID(),game:b.game,stake:out.stake,status:out.result?'finished':'active',
   state:out.state||{},createdAt:new Date().toISOString(),revision:0,flightId};
  if(flightId)flight.members.set(s.token,{name:s.name,status:'waiting',multiplier:null});
  if(out.result)return finish(s,r,out.result);
  s.active=r;publish(s,r,'start');presence();
  if(flightId)broadcast({type:'flight',flight:flightView()});
  return publicRound(r);
 }
 function action(s,b){
  tick();const r=s.active;
  if(!r||r.id!==b.roundId)fail(409,'Раунд уже завершён или не найден.');
  if(r.game==='crash'&&now()<r.state.startedAt)fail(400,'Дождитесь старта полёта.');
  const out=actGame(r.game,r.state,r.stake,b.action,b);
  if(out.extra){r.stake+=out.extra;out.result=finishDouble(out.state,r.stake);}
  if(out.result){
   if(r.game==='crash'&&flight?.id===r.flightId){
    const m=flight.members.get(s.token);
    if(m){m.status=out.result.title==='Баллы получены'?'stopped':'crashed';
     m.multiplier=m.status==='stopped'?Number(String(out.result.visual.value).replace('×','')):null;}
   }
   const result=finish(s,r,out.result);
   if(r.game==='crash')broadcast({type:'flight',flight:flightView()});
   return result;
  }
  r.state=out.state;r.revision++;return publicRound(r);
 }
 function cancel(s,b){
  tick();const r=s.active;
  if(!r||r.id!==b.roundId)return null;
  if(r.game==='crash'&&flight?.id===r.flightId){
   const m=flight.members.get(s.token);if(m)m.status='cancelled';
   broadcast({type:'flight',flight:flightView()});
  }
  s.active=null;presence();return null;
 }
 function rate(key,max,ms){
  const t=now();let v=limits.get(key);
  if(!v||v.until<t){v={n:0,until:t+ms};limits.set(key,v);}
  if(++v.n>max)fail(429,'Слишком много запросов.');
 }
 const timer=setInterval(()=>{
  tick();const t=now();
  for(const [k,s] of sessions)if(!online(s)&&t-s.seen>30*60000)sessions.delete(k);
  for(const [k,v] of limits)if(v.until<t)limits.delete(k);
 },80);timer.unref();
 const heartbeat=setInterval(()=>{for(const s of sessions.values())for(const res of s.sockets){try{res.write(': keepalive\n\n');}catch{}}},15000);heartbeat.unref();
 const server=http.createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','same-origin');
  res.setHeader('X-Frame-Options','DENY');res.setHeader('Cache-Control','no-store');
  const json=(status,obj)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(obj));};
  try{
   const url=new URL(req.url,'http://localhost'),path=url.pathname,ip=req.socket.remoteAddress||'unknown';
   if(req.method==='GET'&&(path==='/'||path==='/index.html')){
    const html=await readFile(resolve(root,'index.html'));res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(html);
   }
   if(!path.startsWith('/live/'))fail(404,'Страница не найдена.');
   if(req.method==='GET'&&path==='/live/events'){
    const s=session(req);if(!s)fail(401,'Подключение истекло.');
    if(s.sockets.size>=4||[...sessions.values()].reduce((n,x)=>n+x.sockets.size,0)>=300)fail(503,'Слишком много подключений.');
    tick();s.seen=now();s.sockets.add(res);
    res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-cache, no-transform','Connection':'keep-alive','X-Accel-Buffering':'no'});
    send(res,snapshot(s));presence();
    req.on('close',()=>{s.sockets.delete(res);s.seen=now();presence();});return;
   }
   if(req.method==='GET'&&path==='/live/state'){
    const s=session(req);if(!s)fail(401,'Подключение истекло.');
    tick();s.seen=now();return json(200,snapshot(s));
   }
   if(req.method!=='POST')fail(405,'Метод не поддерживается.');
   if(req.headers['sec-fetch-site']==='cross-site')fail(403,'Недопустимый источник.');
   if(req.headers.origin){let host;try{host=new URL(req.headers.origin).host;}catch{fail(403,'Недопустимый источник.');}if(host!==req.headers.host)fail(403,'Недопустимый источник.');}
   if(!(req.headers['content-type']||'').startsWith('application/json'))fail(415,'Требуется JSON.');
   rate('ip:'+ip,600,60000);
   let size=0,parts=[];for await(const part of req){size+=part.length;if(size>8192)fail(413,'Запрос слишком большой.');parts.push(part);}
   let b;try{b=JSON.parse(Buffer.concat(parts).toString()||'{}');if(!b||typeof b!=='object'||Array.isArray(b))throw 0;}catch{fail(400,'Некорректный JSON.');}
   if(path==='/live/join'){
    rate('join:'+ip,60,600000);
    const s=session(req)||makeSession();s.seen=now();
    const secure=!!req.socket.encrypted||req.headers['x-forwarded-proto']==='https';
    res.setHeader('Set-Cookie','nova_live='+s.token+'; Path=/; HttpOnly; SameSite=Lax; Max-Age=3600'+(secure?'; Secure':''));
    tick();return json(200,snapshot(s));
   }
   const s=session(req);if(!s||!online(s))fail(401,'Подключитесь к эфиру.');
   s.seen=now();rate('session:'+s.token,240,60000);
   if(!['/live/game/start','/live/game/action','/live/game/cancel'].includes(path))fail(404,'Маршрут не найден.');
   if(typeof b.requestId!=='string'||!/^[a-zA-Z0-9_-]{8,100}$/.test(b.requestId))fail(400,'Некорректный запрос.');
   const fp=JSON.stringify([path,b]),old=s.replies.get(b.requestId);
   if(old){if(old.fp!==fp)fail(409,'Идентификатор запроса уже использован.');return json(200,old.response);}
   const round=path.endsWith('/start')?start(s,b):path.endsWith('/cancel')?cancel(s,b):action(s,b);
   const response={round,serverNow:now()};s.replies.set(b.requestId,{fp,response});
   if(s.replies.size>150)s.replies.delete(s.replies.keys().next().value);
   return json(200,response);
  }catch(e){if(res.headersSent){res.end();return;}return json(e.status||400,{error:e.message||'Ошибка запроса.'});}
 });
 server.on('close',()=>{clearInterval(timer);clearInterval(heartbeat);});
 server.closeLive=()=>{clearInterval(timer);clearInterval(heartbeat);for(const s of sessions.values())for(const res of s.sockets)res.end();};
 return server;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const server=createNovaServer(),port=Number(process.env.PORT||3000);
 server.listen(port,'0.0.0.0',()=>console.log('NOVA PLAY: http://localhost:'+port));
 for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>{server.closeLive();server.close(()=>process.exit(0));});
}
