export function crashFrame(startedAt,now,finalMultiplier=null){
 const elapsed=Math.max(0,now-startedAt);
 const multiplier=finalMultiplier??Math.min(100,Math.floor(Math.exp(Math.min(6,elapsed/8000))*100)/100);
 const t=finalMultiplier!==null?1-Math.exp(-Math.max(0,Math.log(Math.max(1,multiplier))*8000)/12000):1-Math.exp(-elapsed/12000);
 const x=25+550*t,y=245-200*t*t,angle=Math.atan2(-400*t,550)*180/Math.PI;
 return {multiplier,x,y,angle,curve:`M25 245 Q${25+275*t} 245 ${x} ${y}`,
  area:`M25 245 Q${25+275*t} 245 ${x} ${y} L${x} 265 L25 265Z`};
}
export function crashScene(){
 return `<div class="crash-scene">
 <div class="crash-readout"><span id="crash-phase">Полёт</span><strong id="crash-value">×1.00</strong></div>
 <svg class="crash-chart" viewBox="0 0 640 280" role="img" aria-label="Траектория ракеты">
 <defs><linearGradient id="flight-fill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#bca0ff" stop-opacity=".5"/><stop offset="1" stop-color="#bca0ff" stop-opacity="0"/></linearGradient>
 <linearGradient id="flight-rocket" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff5ed"/><stop offset=".5" stop-color="#c5a9ff"/><stop offset="1" stop-color="#7145b4"/></linearGradient></defs>
 <g stroke="#69718b" stroke-opacity=".22" stroke-width="1">
 ${Array.from({length:11},(_,i)=>`<path d="M${25+i*55} 18 V265"/>`).join('')}
 ${Array.from({length:6},(_,i)=>`<path d="M25 ${25+i*48} H615"/>`).join('')}</g>
 <path id="crash-area" d="M25 245Z" fill="url(#flight-fill)"/>
 <path id="crash-trail" d="M25 245" fill="none" stroke="#bc9cff" stroke-width="4" stroke-linecap="round"/>
 <g id="crash-rocket" transform="translate(25 245)">
 <path class="rocket-flame" d="M-15 -6 Q-25 -5 -37 0 Q-25 5 -15 6Z" fill="#cffa60"/>
 <path d="M-8 -7 L-18 -15 L-15 -3 M-8 7 L-18 15 L-15 3" fill="#9562df" stroke="#e1caff" stroke-width="1"/>
 <path d="M-18 -7 Q0 -15 22 0 Q0 15 -18 7Z" fill="url(#flight-rocket)" stroke="#eee3ff" stroke-width="1.5"/>
 <path d="M9 -7 Q17 -4 22 0 Q17 4 9 7Z" fill="#ad76fa"/><circle cx="1" cy="0" r="5" fill="#372354" stroke="#e2cfff" stroke-width="2"/>
 </g></svg></div>`;
}
export function drawCrash(documentRef,frame,phase,reduced=false){
 const value=documentRef.querySelector('#crash-value'),label=documentRef.querySelector('#crash-phase');
 const trail=documentRef.querySelector('#crash-trail'),area=documentRef.querySelector('#crash-area'),rocket=documentRef.querySelector('#crash-rocket');
 if(value)value.textContent='×'+frame.multiplier.toFixed(2);
 if(label)label.textContent=phase;
 if(trail)trail.setAttribute('d',frame.curve);
 if(area)area.setAttribute('d',frame.area);
 if(rocket&&!reduced)rocket.setAttribute('transform',`translate(${frame.x} ${frame.y}) rotate(${frame.angle})`);
}
