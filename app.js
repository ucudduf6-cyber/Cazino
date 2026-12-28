import {icon,brandMark} from './icons.js';
import {createDemo} from './demo.js';
import {PRESENTATION_MS,outcomeScene} from './playback.js';
import {createLive} from './live.js';
import {crashScene,crashFrame,drawCrash} from './crash-scene.js';
const demo=createDemo({getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)});
const art=id=>globalThis.NOVA_ART?.[id]||'./assets/'+id+'.svg';
const $=s=>document.querySelector(s);
const main=$('#main'),dialog=$('#dialog');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n||0).toLocaleString('ru-RU');
const date=s=>new Date(s).toLocaleString('ru-RU',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
const state={catalog:null,user:null,active:null,last:{},route:'lobby',game:null,slide:0,filter:'Все режимы',query:'',favorites:new Set(),forms:{},historyTab:'ledger',busy:false,presentation:null,orphan:false};
const live=createLive({onChange:()=>updateLiveViews(),onRound:r=>receiveRemote(r)});
try{state.favorites=new Set(JSON.parse(localStorage.getItem('nova-favorites')||'[]'));}catch{}
const nav=[['lobby','grid','Игровой зал','#/'],['favorites','heart','Избранное','#/favorites'],['wallet','wallet','Кошелёк','#/wallet'],['history','history','История','#/history'],['online','users','Онлайн','#/online']];
const slides=[
 {game:'cases',label:'Кейсы',title:'Открой свой<br>первый кейс',desc:'Три коллекции виртуальных наград. Шансы каждого приза открыты.',cta:'Открыть кейсы',tone:'purple'},
 {game:'roulette',label:'Настольные',title:'Европейская<br>рулетка',desc:'Выбери цвет или число. Все 37 секторов равновероятны.',cta:'К рулетке',tone:'red'},
 {game:'blackjack',label:'Карточные',title:'Блэкджек<br>до 21 очка',desc:'Открывай карты, сравнивай очки с дилером и управляй раундом.',cta:'К блэкджеку',tone:'green'}
];
const defaults={roulette:'red',coinflip:'heads',dice:'under',baccarat:'player'};
function formState(id){return state.forms[id]??=( {stake:100,choice:defaults[id]||'',number:0,caseId:'starter'} );}
function toast(message,error=false){
 const el=$('#toast');el.textContent=message;el.className='toast show'+(error?' error':'');
 clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.className='toast',3400);
}
async function api(path,body) {return demo(path,body);}
function uid(){return globalThis.crypto?.randomUUID?.()||('r'+Date.now()+Math.random().toString(36).slice(2,12));}
async function mutate(path,body){
 const payload={...body,requestId:uid()};
 try{return await api(path,payload);}
 catch(e){if(e instanceof TypeError){await new Promise(r=>setTimeout(r,350));return await api(path,payload);}throw e;}
}
function route(){
 const parts=location.hash.replace(/^#\/?/,'').split('/').filter(Boolean);
 if(parts[0]==='game'&&state.catalog?.games.some(g=>g.id===parts[1])){state.route='game';state.game=parts[1];}
 else if(['favorites','wallet','history','online'].includes(parts[0])){state.route=parts[0];state.game=null;}
 else {state.route='lobby';state.game=null;}
}
function go(hash){if(location.hash===hash){route();render();}else location.hash=hash;}
function applySession(data){
 if(data.user)state.user=data.user;
 state.active=data.round||null;
 if(data.endedRound)state.last[data.endedRound.game]=data.endedRound;
}
async function syncSession(){const data=await api('/api/session');applySession(data);return data;}
function shell(){
 const activeNav=state.route==='game'?'lobby':state.route;
 $('#sidebar').innerHTML=`<a class="brand" href="#/" aria-label="NOVA PLAY, игровой зал">${brandMark()}<span class="brand-text">NOVA <span>PLAY</span></span></a>
 <div class="nav-label">Навигация</div><nav class="nav-list">${nav.map(([key,i,label,href])=>`<a class="nav-link ${activeNav===key?'active':''}" href="${href}" title="${label}" ${activeNav===key?'aria-current="page"':''}>${icon(i)}<span class="nav-text">${label}</span></a>`).join('')}</nav>
 <div class="side-bottom"><div class="side-note">${icon('shield',19)}<div><b>Демо-режим</b><span>Только виртуальные баллы</span></div></div></div>`;
 const page={lobby:'Игровой зал',favorites:'Избранное',wallet:'Кошелёк',history:'История',online:'Онлайн',game:state.catalog?.games.find(g=>g.id===state.game)?.name||'Игра'}[state.route];
 $('#topbar').innerHTML=`<div class="top-title"><span class="top-icon">${icon(state.route==='game'?'grid':nav.find(n=>n[0]===state.route)?.[1]||'grid',17)}</span>${esc(page)}</div>
 <a class="mobile-brand" href="#/" aria-label="NOVA PLAY">${brandMark()}<span class="brand-text">NOVA <span>PLAY</span></span></a>
 <div class="top-actions"><a class="balance-chip" href="#/wallet" aria-label="Баланс ${fmt(state.user?.balance)} баллов, открыть кошелёк"><span class="coin-icon">${icon('coin',20)}</span><span><span class="balance-label">Баланс</span><span class="balance-value">${fmt(state.user?.balance)} б.</span></span></a>
 <button class="btn btn-secondary top-add" data-action="topup-nav" aria-label="Пополнить баланс">${icon('plus',17)}<span class="button-text">Пополнить</span></button>
 <button class="btn btn-secondary top-account" data-action="account" aria-label="Аккаунт">${icon('user',18)}<span class="button-text">${esc(state.user?.username||'Профиль')}</span></button></div>`;
}
function hero(){
 const s=slides[state.slide];
 return `<section class="hero ${s.tone}" aria-label="Рекомендуемый режим">
 <img class="hero-art" src="${art('hero-'+s.game)}" alt="" fetchpriority="high">
 <div class="hero-copy"><span class="hero-kicker">${icon('spark',13)}Демо · ${s.label}</span><h1>${s.title}</h1><p>${s.desc}</p>
 <a class="btn btn-primary" href="#/game/${s.game}">${s.cta}${icon('right',17)}</a></div>
 <div class="hero-controls"><button class="hero-arrow" data-action="slide-prev" aria-label="Предыдущий слайд">${icon('left',14)}</button>
 ${slides.map((_,i)=>`<button class="hero-dot ${i===state.slide?'active':''}" data-action="slide" data-index="${i}" aria-label="Слайд ${i+1}" aria-pressed="${i===state.slide}"></button>`).join('')}
 <button class="hero-arrow" data-action="slide-next" aria-label="Следующий слайд">${icon('right',14)}</button></div></section>`;
}
function gameCard(g){
 const fav=state.favorites.has(g.id);
 return `<article class="game-card"><a class="card-link" href="#/game/${g.id}"><div class="card-art"><img src="${art(g.id)}" alt="" loading="lazy">${g.tag?`<span class="card-tag">${esc(g.tag)}</span>`:''}</div>
 <div class="card-info"><div><h3>${esc(g.name)}</h3><p>${esc(g.subtitle)}</p></div><span class="card-arrow">${icon('chevron',17)}</span></div></a>
 <button class="favorite ${fav?'selected':''}" data-action="favorite" data-id="${g.id}" aria-label="${fav?'Убрать из избранного':'Добавить в избранное'}" aria-pressed="${fav}">${icon('heart',17)}</button></article>`;
}
function filteredGames(){
 const q=state.query.trim().toLocaleLowerCase('ru-RU');
 return state.catalog.games.filter(g=>(state.filter==='Все режимы'||g.category===state.filter)&&(!q||(g.name+' '+g.subtitle+' '+g.category).toLocaleLowerCase('ru-RU').includes(q)));
}
function renderCards(){
 const games=filteredGames();const el=$('#game-grid');if(!el)return;
 el.innerHTML=games.length?games.map(gameCard).join(''):'<p class="empty">Ничего не найдено. Измените запрос или категорию.</p>';
 const count=$('#game-count');if(count)count.textContent=games.length;
}
function lobby(){
 main.innerHTML=hero()+`<section aria-labelledby="games-title"><div class="section-head"><h2 id="games-title">Все игры <span class="title-count" id="game-count"></span></h2>
 <label class="search-box">${icon('search',18)}<input id="game-search" type="search" placeholder="Поиск игры" value="${esc(state.query)}" aria-label="Поиск игры"></label></div>
 <div class="filters" aria-label="Категории игр">${state.catalog.categories.map(c=>`<button class="filter ${c===state.filter?'active':''}" data-action="filter" data-value="${esc(c)}" aria-pressed="${c===state.filter}">${esc(c)}</button>`).join('')}</div>
 <div id="game-grid" class="game-grid"></div></section>`;
 renderCards();
}
const online=()=>live.state.status==='online';
const gameName=id=>state.catalog?.games.find(g=>g.id===id)?.name||'Игра';
function eventLabel(e){
 if(e.kind==='start')return 'Начал раунд';
 if(e.game==='crash'&&e.multiplier!==null)return 'Остановил на ×'+Number(e.multiplier).toFixed(2);
 return {win:'Плюс по баллам',loss:'Минус по баллам',draw:'Возврат ставки'}[e.outcome]||'Завершил раунд';
}
function liveStatus(){
 return `<span class="live-badge"><i class="live-dot ${online()?'connected':''}"></i>${online()?fmt(live.state.players.length)+' онлайн':live.state.status==='connecting'?'Подключение':'Офлайн'}</span>`;
}
function liveRows(items,mode){
 if(!items.length)return '<p class="help">Пока никого нет.</p>';
 return `<div class="live-list">${items.map(x=>mode==='players'?
  `<div class="live-row"><b>${esc(x.name)}${x.name===live.state.self?' · вы':''}</b><small>${x.game?esc(gameName(x.game)):'В зале'}</small></div>`:
  `<div class="live-row"><b>${esc(x.name)} · ${esc(gameName(x.game))}</b><small>${esc(eventLabel(x))}</small></div>`
 ).join('')}</div>`;
}
function flightMembers(){
 const f=live.state.flight;if(!online()||!f?.participants?.length)return '';
 const labels={waiting:'Ожидает',flying:'Летит',stopped:'Остановил',crashed:'Полёт завершён',cancelled:'Отменён'};
 return `<div class="panel live-panel"><div class="live-head"><h2>Участники полёта</h2></div><div class="live-list">${f.participants.map(p=>`<div class="live-row"><b>${esc(p.name)}</b><small>${esc(labels[p.status]||'')} ${p.multiplier!==null?'×'+Number(p.multiplier).toFixed(2):''}</small></div>`).join('')}</div></div>`;
}
function livePanelContent(){
 return `<div class="live-head"><h2>Онлайн</h2>${liveStatus()}</div>
 ${online()?`<p class="live-note">Псевдонимы и результаты виртуальных раундов видны подключённым участникам.</p>
 <div class="live-grid"><div><h3>В зале</h3>${liveRows(live.state.players.slice(0,6),'players')}</div><div><h3>Последние события</h3>${liveRows(live.state.events.slice(0,6),'events')}</div></div>`:
 `<p class="live-note">Подключитесь к демо-эфиру, чтобы видеть других участников.</p><a class="btn btn-secondary btn-small" href="#/online">Открыть онлайн</a>`}`;
}
function onlinePage(){
 main.innerHTML=`<div class="page-intro"><h1 class="page-title">Онлайн</h1><p>Общий эфир виртуальных игр.</p></div>
 <section class="panel"><div class="live-head"><h2>Подключение</h2>${liveStatus()}</div>
 <p class="live-note">При подключении другие участники видят случайный псевдоним, игру и итог виртуального раунда. Имя профиля и баланс не передаются.</p>
 <div class="live-actions">${online()?`<button class="btn btn-secondary" data-action="live-off" ${state.active?.remote?'disabled':''}>Отключиться</button>`:
 `<button class="btn btn-primary" data-action="live-on" ${live.state.status==='connecting'||(state.active&&!state.active.remote)?'disabled':''}>Подключиться</button>`}</div>
 ${state.active&&!state.active.remote?'<p class="help">Сначала завершите локальный раунд.</p>':''}
 ${state.active?.remote?'<p class="help">Завершите онлайн-раунд перед отключением.</p>':''}
 ${!online()?'<p class="help">Нужен сервер из архива. GitHub Pages поддерживает только локальный режим.</p>':''}</section>
 <div class="live-grid live-panel"><section class="panel"><h2>В зале</h2>${online()?liveRows(live.state.players,'players'):'<p class="help">Подключитесь к эфиру.</p>'}</section>
 <section class="panel"><h2>Последние события</h2>${online()?liveRows(live.state.events,'events'):'<p class="help">Событий пока нет.</p>'}</section></div>
 ${flightMembers()}`;
}
let previousLiveStatus='off';
function updateLiveViews(){
 const dropped=previousLiveStatus==='online'&&live.state.status==='off';previousLiveStatus=live.state.status;
 if(!state.catalog)return;
 if(dropped&&state.active?.remote&&state.route==='game'){render();return;}
 shell();
 if(state.route==='online')onlinePage();
 const panel=$('#live-panel');if(panel)panel.innerHTML=livePanelContent();
 const members=$('#flight-members');if(members)members.innerHTML=flightMembers();
}
function applyRemote(r,mode){
 const data=demo('/api/games/online',{mode,round:r,requestId:uid()});
 state.user=data.user;
 if(data.round.status==='finished'){state.active=null;state.last[r.game]=data.round;}
 else{state.active=data.round;delete state.last[r.game];}
 return data.round;
}
function receiveRemote(r){
 if(!state.active?.remote||state.active.id!==r.id)return;
 try{
  applyRemote(r,'update');state.orphan=false;
  if(state.route==='game'&&state.game===r.game)render();else{shell();updateLiveViews();}
 }catch(e){toast(e.message,true);}
}
async function reconcileOnline(snap){
 state.orphan=false;
 if(state.active?.remote){
  const r=snap.active?.id===state.active.id?snap.active:snap.last?.id===state.active.id?snap.last:null;
  if(r)applyRemote(r,'update');else state.orphan=true;
 }else if(!state.active&&snap.active){
  const previous=demo('/api/history').rounds.find(r=>r.id===snap.active.id);
  if(previous?.result?.title==='Раунд отменён'){
   await live.play('game/cancel',{roundId:snap.active.id,requestId:uid()});return;
  }
  applyRemote(snap.active,'start');
 }
}
async function connectOnline(){
 if(state.active&&!state.active.remote)throw new Error('Сначала завершите локальный раунд.');
 const snap=await live.connect();await reconcileOnline(snap);render();
}
function cancelRemote(){
 if(!state.active?.remote)return;
 const d=demo('/api/games/online-cancel',{roundId:state.active.id,requestId:uid()});
 state.user=d.user;state.last[d.round.game]=d.round;state.active=null;state.orphan=false;render();toast('Демо-баллы возвращены.');
}
function favorites(){
 const games=state.catalog.games.filter(g=>state.favorites.has(g.id));
 main.innerHTML=`<div class="page-intro"><h1 class="page-title">Избранное <span class="title-count">${games.length}</span></h1><p>Игры, которые вы сохранили.</p></div>
 <div class="game-grid">${games.length?games.map(gameCard).join(''):`<div class="empty">Здесь пока пусто. Добавьте игру с помощью значка сердца.<br><br><a class="btn btn-secondary" href="#/">В игровой зал</a></div>`}</div>`;
}
function wallet(){
 main.innerHTML=`<div class="page-intro"><h1 class="page-title">Кошелёк</h1><p>Операции с виртуальными баллами.</p></div>
 <div class="wallet-summary"><span class="big-coin">${icon('coin',30)}</span><div><small>Доступный баланс</small><strong>${fmt(state.user?.balance)} б.</strong></div></div>
 <div class="wallet-grid">
 <section class="panel" id="topup-panel"><h2>Пополнение</h2><form class="form-stack" data-form="topup">
 <label class="field">Сумма в баллах<input name="amount" type="number" min="100" max="100000" step="1" value="1000" required></label>
 <div class="quick-row">${[500,1000,5000,10000].map(n=>`<button type="button" class="quick" data-action="quick" data-value="${n}">+${fmt(n)}</button>`).join('')}</div>
 <button class="btn btn-primary" type="submit">${icon('plus',17)}Пополнить демобаланс</button><p class="help">Баллы выдаются бесплатно и не имеют денежной стоимости.</p></form></section>
 <section class="panel"><h2>Демо-вывод</h2><form class="form-stack" data-form="withdraw">
 <label class="field">Сумма в баллах<input name="amount" type="number" min="5000" max="${state.user?.balance||0}" step="1" value="5000" required ${state.user?.balance<5000?'disabled':''}></label>
 <button class="btn btn-secondary" type="submit" ${state.user?.balance<5000?'disabled':''}>${icon('wallet',17)}Создать демо-заявку</button>
 <p class="help">${state.user?.balance<5000?'Вывод недоступен. Нужно минимум 5 000 баллов на балансе.':'Минимум 5 000 баллов. Заявка списывает баллы в тестовый журнал. Реальных выплат нет.'}</p></form></section>
 <section class="panel"><h2>Промокод</h2><form class="form-stack" data-form="promo"><label class="field">Код<input name="code" placeholder="Введите промокод" maxlength="40" autocomplete="off" required></label>
 <button class="btn btn-secondary" type="submit">${icon('ticket',17)}Применить код</button></form></section>
 <section class="panel"><h2>Аккаунт</h2><p class="help">Имя и баланс сохраняются только в этом браузере.</p><br>
 <button class="btn btn-secondary" data-action="account">${icon('user',17)}Настроить профиль</button></section>
 </div>`;
}
async function historyPage(){
 main.innerHTML='<div class="loading">Загрузка истории…</div>';
 const routeAtStart=state.route;
 try{
  const data=await api('/api/history');if(state.route!==routeAtStart)return;
  state.history=data;renderHistory();
 }catch(e){if(state.route===routeAtStart)main.innerHTML=`<p class="error-text">${esc(e.message)}</p>`;}
}
function renderHistory(){
 const data=state.history||{ledger:[],rounds:[]},ledger=state.historyTab==='ledger';
 const rows=ledger?data.ledger:data.rounds;
 main.innerHTML=`<div class="page-intro"><h1 class="page-title">История</h1><p>Последние операции и завершённые раунды.</p></div>
 <div class="tabs dialog-tabs"><button class="tab ${ledger?'active':''}" data-action="history-tab" data-value="ledger">Баланс</button><button class="tab ${!ledger?'active':''}" data-action="history-tab" data-value="rounds">Игры</button></div>
 <div class="panel history-list">${rows.length?rows.map(r=>{
  if(ledger)return `<div class="history-row"><span class="history-symbol">${icon(r.amount>=0?'plus':'wallet',18)}</span><div class="history-desc"><b>${esc(r.note)}</b><small>${date(r.createdAt)} · баланс ${fmt(r.balanceAfter)}</small></div><span class="amount ${r.amount>=0?'positive':'negative'}">${r.amount>=0?'+':''}${fmt(r.amount)} б.</span></div>`;
  const g=state.catalog.games.find(x=>x.id===r.game);
  return `<div class="history-row"><span class="history-symbol">${icon('grid',18)}</span><div class="history-desc"><b>${esc(g?.name||r.game)} · ${esc(r.result?.title)}</b><small>${date(r.createdAt)} · ставка ${fmt(r.stake)}</small></div><span class="amount positive">+${fmt(r.result?.payout)} б.</span></div>`;
 }).join(''):'<p class="empty">Записей пока нет.</p>'}</div>`;
}
function cards(values){return `<div class="playing-cards">${values.map(v=>`<span class="playing-card ${v==='🂠'?'hidden':/[♥♦]/.test(v)?'red':''}">${esc(v)}</span>`).join('')}</div>`;}
function visual(v){
 if(!v)return '';
 if(v.type==='cards')return `<div class="result-visual">${v.labels?'<p class="help">Игрок</p>':''}${cards(v.player)}${v.labels?'<p class="help">Банкир</p>':''}${cards(v.dealer)}</div>`;
 if(v.type==='reels')return `<div class="result-visual reels">${v.values.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`;
 if(v.type==='plinko')return `<div class="result-visual"><div class="plinko-path">${v.path.map(x=>`<span>${x?'↘':'↙'}</span>`).join('')}</div><div class="big-result">×${v.multiplier}</div></div>`;
 if(v.type==='number')return `<div class="big-result">${esc(v.value)}</div>`;
 if(v.type==='coin')return `<div class="big-result">${v.side==='heads'?'Орёл':'Решка'}</div>`;
 if(v.type==='hilo')return `<div class="big-result">${v.values.join(' → ')}</div>`;
 if(v.type==='wheel')return `<div class="wheel-list">${state.catalog.wheel.map((m,i)=>`<span class="${i===v.index?'hit':''}">×${m}</span>`).join('')}</div>`;
 if(v.type==='case')return `<div class="big-result">+${fmt(v.amount)}</div>`;
 if(v.type==='mines')return `<div class="mines-grid">${Array.from({length:25},(_,i)=>`<button disabled class="mine-cell ${v.mines.includes(i)?'bomb':v.opened.includes(i)?'open':''}">${v.mines.includes(i)?'✹':v.opened.includes(i)?'✓':'·'}</button>`).join('')}</div>`;
 return '';
}
function choiceGroup(id,options){
 const f=formState(id);return `<div class="choice-row">${options.map(([value,label])=>`<button type="button" class="choice ${f.choice===value?'active':''}" data-action="choice" data-value="${value}" aria-pressed="${f.choice===value}">${label}</button>`).join('')}</div>`;
}
function controls(g,active){
 const id=g.id,f=formState(id);
 if(active){
  if(id==='blackjack')return `<div class="form-stack"><p class="help">Ваши очки ${active.view.score}</p>
   <button class="btn btn-primary" data-action="round-action" data-value="hit">Ещё карту</button><button class="btn btn-secondary" data-action="round-action" data-value="stand">Хватит</button>
   <button class="btn btn-secondary" data-action="round-action" data-value="double" ${!active.view.canDouble||state.user.balance<active.stake?'disabled':''}>Удвоить</button></div>`;
  if(id==='mines')return `<div class="form-stack"><p class="help">Открыто клеток ${active.view.opened.length}. ${active.view.nextMultiplier?'Следующий коэффициент ×'+active.view.nextMultiplier:''}</p>
   <button class="btn btn-primary" data-action="round-action" data-value="cashout" ${!active.view.opened.length?'disabled':''}>Забрать ${active.view.multiplier?fmt(Math.floor(active.stake*active.view.multiplier))+' б.':''}</button></div>`;
  if(id==='crash')return `<button id="crash-stop" class="btn btn-primary" data-action="round-action" data-value="cashout" ${active.view.startedAt>Date.now()+(active.remote?live.state.clockOffset:0)?'disabled':''}>Остановить и забрать</button>`;
  if(id==='hilo'){
   const rank=active.view.rank;
   return `<div class="form-stack"><p class="help">Выберите следующую карту относительно первой.</p>
   <button class="btn btn-primary" data-action="round-action" data-value="higher" ${rank===13?'disabled':''}>Выше ${rank<13?'· ×'+(Math.floor(.96*13/(13-rank)*100)/100):''}</button>
   <button class="btn btn-secondary" data-action="round-action" data-value="lower" ${rank===1?'disabled':''}>Ниже ${rank>1?'· ×'+(Math.floor(.96*13/(rank-1)*100)/100):''}</button></div>`;
  }
 }
 if(id==='cases'){
  const box=state.catalog.cases.find(x=>x.id===f.caseId)||state.catalog.cases[0];
  return `<form class="form-stack" data-form="start"><div class="field">Выберите кейс</div><div class="case-options">
  ${state.catalog.cases.map(c=>`<button type="button" class="case-option ${c.id===box.id?'active':''}" data-action="case-select" data-value="${c.id}"><b>${esc(c.name)}</b><small>${fmt(c.price)} б.</small></button>`).join('')}</div>
  <div class="odds-list">${box.rewards.map((r,i)=>`<div class="odds-line"><span>${esc(state.catalog.rarities[i])} · ${state.catalog.caseWeights[i]/100}%</span><b>${fmt(r)} б.</b></div>`).join('')}</div>
  <button class="btn btn-primary" type="submit">Открыть за ${fmt(box.price)} б.</button></form>`;
 }
 const opts={
  roulette:[['red','Красное'],['black','Чёрное'],['odd','Нечётное'],['even','Чётное'],['zero','Зеро'],['number','Число']],
  coinflip:[['heads','Орёл'],['tails','Решка']],dice:[['under','Меньше 49'],['over','Больше 52']],
  baccarat:[['player','Игрок'],['banker','Банкир'],['tie','Ничья']]
 }[id];
 const blocked=id==='crash'&&online()&&live.state.flight&&live.state.flight.phase!=='waiting';
 return `<form class="form-stack" data-form="start">
 ${opts?`<div class="field">Ваш выбор</div>${choiceGroup(id,opts)}`:''}
 ${id==='roulette'&&f.choice==='number'?`<label class="field">Число от 0 до 36<input name="number" type="number" min="0" max="36" value="${esc(f.number)}" required></label>`:''}
 ${id==='wheel'?`<div class="wheel-list">${state.catalog.wheel.map((m,i)=>`<span>${i+1} · ×${m}</span>`).join('')}</div>`:''}
 ${id==='plinko'?`<p class="help">Корзины слева направо</p><div class="wheel-list">${state.catalog.plinko.map(m=>`<span>×${m}</span>`).join('')}</div>`:''}
 <label class="field">Ставка, баллы<input name="stake" type="number" min="10" max="5000" step="1" value="${esc(f.stake)}" required></label>
 <div class="quick-row">${[50,100,500,1000].map(n=>`<button type="button" class="quick" data-action="quick" data-value="${n}">${fmt(n)}</button>`).join('')}</div>
 <button id="${id==='crash'?'crash-start':'game-start'}" class="btn btn-primary" type="submit" ${blocked?'disabled':''}>${blocked?'Дождитесь следующего полёта':'Начать раунд'} ${icon('right',16)}</button></form>`;
}
function resultSummary(last,includeVisual=true){
 return `<div class="stage-result" aria-live="polite"><div class="result-heading"><strong>${esc(last.result.title)}</strong><span class="${last.result.payout>0?'positive':'muted'}">+${fmt(last.result.payout)} б.</span></div>
 <p class="help">${esc(last.result.detail)}</p>${includeVisual?visual(last.result.visual):''}</div>`;
}
function stage(g,active,last){
 if(active&&g.id==='blackjack')return `<div class="stage-content"><p>Дилер</p>${cards(active.view.dealer)}<br><p>Ваши карты · ${active.view.score}</p>${cards(active.view.player)}</div>`;
 if(active&&g.id==='mines')return `<div class="stage-content"><h2>Открывайте клетки</h2><div class="mines-grid">${Array.from({length:25},(_,i)=>`<button class="mine-cell ${active.view.opened.includes(i)?'open':''}" data-action="mine" data-value="${i}" aria-label="Клетка ${i+1}" ${active.view.opened.includes(i)?'disabled':''}>${active.view.opened.includes(i)?'✓':i+1}</button>`).join('')}</div></div>`;
 if(g.id==='crash')return crashScene()+(!active&&last?.result?resultSummary(last,false):'');
 if(active&&g.id==='hilo')return `<div class="stage-content"><p>Первая карта</p><div class="big-result">${active.view.rank}</div></div>`;
 if(last?.result&&PRESENTATION_MS[g.id]){
  const playing=state.presentation?.id===last.id;
  return outcomeScene(last,playing)+(playing?`<div class="playback-status" style="--play-time:${PRESENTATION_MS[g.id]}ms"><div class="playback-info"><span role="status">Показ результата · ${(PRESENTATION_MS[g.id]/1000).toLocaleString('ru-RU')} с</span><div class="playback-progress" aria-hidden="true"><i></i></div></div><button class="btn btn-secondary btn-small" data-action="skip-presentation">Пропустить</button></div>`:resultSummary(last,false));
 }
 const top=`<img class="stage-art" src="${art(g.id)}" alt="">`;
 if(last?.result)return top+resultSummary(last);
 return top+`<div class="stage-content"><h2>${esc(g.name)}</h2><p>${esc(g.subtitle)}</p></div>`;
}
function gamePage(){
 const g=state.catalog.games.find(x=>x.id===state.game);if(!g){go('#/');return;}
 const active=state.active?.game===g.id?state.active:null,last=state.last[g.id];
 const other=state.active&&!active;
 const remoteBlocked=active?.remote&&(!online()||state.orphan);
 main.innerHTML=`<a class="back-link" href="#/">${icon('left',17)}Игровой зал</a>
 <div class="page-intro"><h1 class="page-title">${esc(g.name)}</h1></div>
 ${other?`<div class="panel" style="margin-bottom:16px"><p class="help">У вас есть незавершённый раунд.</p><a class="btn btn-secondary" href="#/game/${state.active.game}">Вернуться в раунд</a></div>`:''}
 <div class="game-layout"><section class="panel game-stage">${stage(g,active,last)}</section>
 <section class="panel"><h2>${active?'Управление':'Параметры'}</h2>
 ${remoteBlocked?`<p class="help">Онлайн-раунд требует подключения к серверу.</p><div class="live-actions"><button class="btn btn-secondary" data-action="live-on">Подключиться</button><button class="btn btn-quiet" data-action="cancel-remote">Отменить демо-раунд</button></div>`:''}
 <fieldset ${other||state.presentation||remoteBlocked?'disabled':''} style="border:0;padding:0;margin:0;min-width:0">${controls(g,active)}</fieldset></section></div>
 <details class="rules"><summary>Правила игры</summary><p>${esc(g.rules)}</p></details>
 <section class="panel live-panel" id="live-panel">${livePanelContent()}</section>
 ${g.id==='crash'?`<div id="flight-members">${flightMembers()}</div>`:''}`;
 if(g.id==='crash')startCrashTimer();
}
let crashTimer=null,crashPolling=false;
const frameRequest=globalThis.requestAnimationFrame?.bind(globalThis)||((fn)=>setTimeout(fn,16));
const frameCancel=globalThis.cancelAnimationFrame?.bind(globalThis)||clearTimeout;
function stopCrashTimer(){if(crashTimer!==null)frameCancel(crashTimer);crashTimer=null;}
function currentFlight(){
 const active=state.active?.game==='crash'?state.active:null;
 if(active){
  if(active.remote&&!online())return {startedAt:Date.now(),now:Date.now(),phase:'Нет соединения',final:1};
  const now=Date.now()+(active.remote?live.state.clockOffset:0);
  return {startedAt:active.view.startedAt,now,phase:now<active.view.startedAt?'До старта':'Полёт'};
 }
 const saved=state.last.crash,last=saved?.result,f=online()?live.state.flight:null;
 if(f&&(!saved||saved.flightId!==f.id)){
  const now=Date.now()+live.state.clockOffset;
  return {startedAt:f.startsAt,now,phase:f.phase==='ended'?'Полёт завершён':f.phase==='waiting'?'До старта':'Общий полёт',final:f.phase==='ended'?f.multiplier:null};
 }
 if(last){
  const n=Number(String(last.visual?.value||'').replace('×',''));
  if(Number.isFinite(n)&&n>=1)return {startedAt:0,now:0,phase:last.title==='Баллы получены'?'Остановлено':'Полёт завершён',final:n};
 }
 return {startedAt:0,now:0,phase:'Ожидание запуска',final:1};
}
function startCrashTimer(){
 stopCrashTimer();let lastPoll=0,lastDraw=0;
 const frame=()=>{
  if(state.route!=='game'||state.game!=='crash'){stopCrashTimer();return;}
  const t=Date.now(),f=currentFlight();
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false;
  if(t-lastDraw>=(reduced?250:16)){
   let phase=f.phase;
   if(phase==='До старта')phase+=' · '+Math.max(1,Math.ceil((f.startedAt-f.now)/1000))+' с';
   drawCrash(document,crashFrame(f.startedAt,f.now,f.final??null),phase,reduced);lastDraw=t;
   const stop=$('#crash-stop');if(stop)stop.disabled=f.now<f.startedAt||(state.active?.remote&&!online());
   const start=$('#crash-start'),flight=live.state.flight;
   if(start&&online()){
    const blocked=!!flight&&flight.phase!=='waiting';
    if(start.disabled!==blocked){start.disabled=blocked;start.innerHTML=blocked?'Дождитесь следующего полёта':'Начать раунд '+icon('right',16);}
   }
  }
  if(state.active?.game==='crash'&&!state.active.remote&&!crashPolling&&!state.busy&&t-lastPoll>=150){
   crashPolling=true;lastPoll=t;
   api('/api/session').then(data=>{
    if(state.active?.game==='crash'&&!state.active.remote&&!state.busy&&data.endedRound){applySession(data);render();}
   }).catch(()=>{}).finally(()=>{crashPolling=false;});
  }
  crashTimer=frameRequest(frame);
 };
 crashTimer=frameRequest(frame);
}
function render(){
 stopCrashTimer();shell();
 if(state.route==='lobby')lobby();
 else if(state.route==='favorites')favorites();
 else if(state.route==='wallet')wallet();
 else if(state.route==='history')historyPage();
 else if(state.route==='online')onlinePage();
 else gamePage();
}
let playback=null;
function presentRound(round,user){
 const duration=PRESENTATION_MS[round.game]||0;
 if(!duration||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
  state.user=user;render();return Promise.resolve();
 }
 return new Promise(resolve=>{
  let timer;
  const controller={finish(shouldRender=true){
   if(playback!==controller)return;
   clearTimeout(timer);playback=null;state.presentation=null;state.user=user;
   if(shouldRender&&state.route==='game'&&state.game===round.game)render();
   resolve();
  }};
  playback=controller;state.presentation={id:round.id,game:round.game};
  render();timer=setTimeout(()=>controller.finish(),duration+80);
 });
}
function showProfile(){
 playback?.finish();
 dialog.innerHTML=`<div class="dialog-head"><h2 id="dialog-title">Локальный профиль</h2><button class="icon-btn" data-action="close-dialog" aria-label="Закрыть">${icon('close',18)}</button></div>
 <form class="form-stack" data-form="profile">
 <label class="field">Имя<input name="username" minlength="2" maxlength="24" autocomplete="off" value="${esc(state.user?.username||'')}" required></label>
 <p class="help">Профиль и история хранятся в этом браузере.</p>
 <div class="error-text" id="profile-error" role="alert"></div>
 <button class="btn btn-primary" type="submit">Сохранить</button></form>`;
 if(!dialog.open)dialog.showModal();
}
async function run(fn,button){
 if(state.busy)return;state.busy=true;if(button)button.disabled=true;
 try{await fn();}catch(e){if(e.data?.round){const r=e.data.round;if(r.status==='finished'){state.active=null;state.last[r.game]=r;}else state.active=r;if(state.route==='game')render();}toast(e.message||'Ошибка соединения.',true);}
 finally{state.busy=false;if(button?.isConnected)button.disabled=false;}
}
async function roundAction(action,extra={}){
 const r=state.active;if(!r)return;
 if(r.remote){
  if(!online()||state.orphan)throw new Error('Подключитесь к онлайн-эфиру.');
  if(action==='double'&&state.user.balance<r.stake)throw new Error('Недостаточно баллов.');
  try{
   const data=await live.play('game/action',{roundId:r.id,action,...extra,requestId:uid()});
   applyRemote(data.round,'update');render();return;
  }catch(e){
   try{await reconcileOnline(await live.stateRequest());render();}catch{}
   throw e;
  }
 }
 const data=await mutate('/api/games/action',{roundId:r.id,action,...extra});
 state.user=data.user;
 if(data.round.status==='finished'){state.active=null;state.last[r.game]=data.round;}else state.active=data.round;
 render();
}
async function startOnline(g,opts){
 const cost=g==='cases'?state.catalog.cases.find(c=>c.id===opts.caseId)?.price:Number(opts.stake);
 if(!Number.isSafeInteger(cost)||cost<0||cost>state.user.balance)throw new Error('Недостаточно баллов или неверная ставка.');
 const data=await live.play('game/start',{game:g,stake:Number(opts.stake),choice:opts.choice,number:Number(opts.number),caseId:opts.caseId,requestId:uid()});
 return applyRemote(data.round,'start');
}
document.addEventListener('input',e=>{
 const t=e.target;
 if(t.id==='game-search'){state.query=t.value;renderCards();return;}
 if(state.route==='game'&&t.closest('[data-form="start"]')&&['stake','number'].includes(t.name))formState(state.game)[t.name]=t.value;
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-action]');if(!b)return;
 const a=b.dataset.action,v=b.dataset.value;
 if(a==='live-on'){run(connectOnline,b);return;}
 if(a==='live-off'){if(state.active?.remote){toast('Завершите онлайн-раунд.',true);return;}live.disconnect();render();return;}
 if(a==='cancel-remote'){run(async()=>{if(window.confirm('Отменить демо-раунд и вернуть виртуальные баллы?'))cancelRemote();},b);return;}
 if(a==='skip-presentation'){playback?.finish();return;}
 if(a==='favorite'){
  const id=b.dataset.id;if(state.favorites.has(id))state.favorites.delete(id);else state.favorites.add(id);
  try{localStorage.setItem('nova-favorites',JSON.stringify([...state.favorites]));}catch{}
  if(state.route==='lobby')renderCards();else if(state.route==='favorites')favorites();return;
 }
 if(a==='filter'){state.filter=v;document.querySelectorAll('.filter').forEach(x=>{x.classList.toggle('active',x.dataset.value===v);x.setAttribute('aria-pressed',String(x.dataset.value===v));});renderCards();return;}
 if(a.startsWith('slide')){state.slide=a==='slide'?Number(b.dataset.index):(state.slide+(a==='slide-next'?1:2))%3;lobby();return;}
 if(a==='topup-nav'){go('#/wallet');setTimeout(()=>$('#topup-panel input')?.focus(),50);return;}
 if(a==='account'){showProfile();return;}
 if(a==='close-dialog'){dialog.close();return;}
 if(a==='history-tab'){state.historyTab=v;renderHistory();return;}
 if(a==='quick'){
  const input=b.closest('form')?.querySelector('input[type="number"]');if(input){input.value=v;input.dispatchEvent(new Event('input',{bubbles:true}));}return;
 }
 if(a==='choice'||a==='case-select'){formState(state.game)[a==='choice'?'choice':'caseId']=v;gamePage();return;}
 if(a==='mine'){run(()=>roundAction('pick',{cell:Number(v)}),b);return;}
 if(a==='round-action'){run(()=>roundAction(v),b);return;}

});
document.addEventListener('submit',e=>{
 const f=e.target.closest('form[data-form]');if(!f)return;e.preventDefault();
 const kind=f.dataset.form,values=Object.fromEntries(new FormData(f)),button=e.submitter;
 if(kind==='profile'){
  if(state.busy)return;state.busy=true;if(button)button.disabled=true;
  api('/api/profile',values).then(data=>{
   state.user=data.user;dialog.close();render();toast('Профиль сохранён.');
  }).catch(err=>{const el=$('#profile-error');if(el)el.textContent=err.message;})
    .finally(()=>{state.busy=false;if(button?.isConnected)button.disabled=false;});return;
 }
 if(kind==='start'){
  const g=state.game,opts=formState(g);
  run(async()=>{
   if(online()){
    const round=await startOnline(g,opts);
    if(round.status==='active')render();else await presentRound(round,state.user);
    return;
   }
   const data=await mutate('/api/games/start',{game:g,stake:Number(opts.stake),choice:opts.choice,number:Number(opts.number),caseId:opts.caseId});
   if(data.round.status==='active'){
    state.user=data.user;state.active=data.round;delete state.last[g];render();
   }else{
    state.active=null;state.last[g]=data.round;
    await presentRound(data.round,data.user);
   }
  },button);return;
 }
 if(['topup','withdraw','promo'].includes(kind)){
  run(async()=>{
   const path=kind==='promo'?'/api/promo':'/api/wallet/'+kind;
   const data=await mutate(path,kind==='promo'?{code:values.code}:{amount:Number(values.amount)});
   state.user=data.user;render();toast(data.message);
  },button);
 }
});
window.addEventListener('hashchange',()=>{playback?.finish(false);route();render();window.scrollTo(0,0);if(state.route==='game')syncSession().then(()=>{if(state.route==='game')render();}).catch(()=>{});});
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!dialog.open){
  e.preventDefault();if(state.route!=='lobby'){go('#/');setTimeout(()=>$('#game-search')?.focus(),50);}else $('#game-search')?.focus();
 }
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)playback?.finish();});
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
async function init(){
 try{
  const [catalog,session]=await Promise.all([api('/api/catalog'),api('/api/session')]);
  state.catalog=catalog;applySession(session);
  if(!state.user){const guest=await api('/api/guest',{});state.user=guest.user;}
  const history=await api('/api/history');
  for(const round of history.rounds)if(!state.last[round.game])state.last[round.game]=round;
  route();render();
  if(live.remembered()&&(!state.active||state.active.remote))connectOnline().catch(()=>{});
 }catch(e){
  main.innerHTML='<div class="panel"><h2>Не удалось загрузить сайт</h2><p class="muted">Проверьте соединение и обновите страницу.</p><button class="btn btn-secondary" id="retry">Повторить</button></div>';
  $('#retry').onclick=init;
 }
}
init();
