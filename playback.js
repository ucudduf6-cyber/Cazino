import {SYMBOLS,WHEEL} from './catalog.js';

// Presentation only. The game has already selected and saved the result.
export const PRESENTATION_MS={cases:2100,roulette:4200,wheel:3000,slots:2000,coinflip:1500,plinko:2000,dice:1200};
export const ROULETTE_ORDER=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
const red=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const point=(r,a)=>[160+r*Math.cos(a*Math.PI/180),160+r*Math.sin(a*Math.PI/180)];
export function endAngle(index,count){return (360-(index*360/count)%360)%360;}
function disc(labels,index,playing,ms,roulette){
 const n=labels.length,step=360/n;
 const parts=labels.map((label,i)=>{
  const a=-90+i*step,from=point(137,a-step/2),to=point(137,a+step/2);
  const color=roulette?(label===0?'#24745b':red.has(label)?'#a53546':'#262a36'):['#594099','#8a5fc0','#35466f','#a37542'][i%4];
  return `<path d="M160 160 L${from[0]} ${from[1]} A137 137 0 0 1 ${to[0]} ${to[1]}Z" fill="${color}" stroke="#c3a77a" stroke-width=".8"/>
  <g transform="rotate(${i*step} 160 160)"><text x="160" y="46" text-anchor="middle" dominant-baseline="central" fill="#fff5df" font-family="Inter,Arial,sans-serif" font-weight="700" font-size="${roulette?10:12}">${label}</text></g>`;
 }).join('');
 const angle=endAngle(Math.max(0,index),n);
 return `<div class="rotor-wrap"><svg class="rotor-svg" viewBox="0 0 320 320" aria-hidden="true">
 <defs><linearGradient id="rotor-metal" x2="1" y2="1"><stop stop-color="#f8dfa3"/><stop offset=".35" stop-color="#9a6841"/><stop offset=".6" stop-color="#e1bc78"/><stop offset="1" stop-color="#65452e"/></linearGradient>
 <radialGradient id="rotor-center"><stop stop-color="#f5db9a"/><stop offset=".5" stop-color="#ae7c49"/><stop offset="1" stop-color="#49304b"/></radialGradient></defs>
 <circle cx="160" cy="160" r="155" fill="url(#rotor-metal)"/><circle cx="160" cy="160" r="148" fill="#171722" stroke="#f3d9a1" stroke-width="2"/>
 <g class="rotor-disc ${playing?'is-playing':''}" style="--end-angle:${(playing?1440:0)+angle}deg;--play-time:${ms}ms;transform:rotate(${angle}deg)"><circle cx="160" cy="160" r="140" fill="url(#rotor-metal)"/>${parts}
 <circle cx="160" cy="160" r="102" fill="#24202d" stroke="#d7b87e" stroke-width="3"/><circle cx="160" cy="160" r="89" fill="url(#rotor-center)" stroke="#654934" stroke-width="3"/>
 ${Array.from({length:12},(_,i)=>`<path d="M160 80 L160 132" transform="rotate(${i*30} 160 160)" stroke="#754c33" stroke-width="3" opacity=".8"/>`).join('')}
 <circle cx="160" cy="160" r="24" fill="url(#rotor-metal)" stroke="#523c2a" stroke-width="2"/><circle cx="160" cy="160" r="12" fill="url(#rotor-center)"/></g>
 <path d="M149 4 L171 4 L160 25Z" fill="#e1f68b" stroke="#faf9df" stroke-width="1.5"/>
 </svg></div>`;
}
function boxScene(round,playing){
 const v=round.result.visual;
 return `<div class="case-scene ${playing?'is-playing':'is-open'}" aria-hidden="${playing}">
 <svg viewBox="0 0 320 260" class="case-svg" aria-hidden="true">
 <defs><linearGradient id="box-front" x2="1" y2="1"><stop stop-color="#a577ed"/><stop offset=".38" stop-color="#7145b5"/><stop offset="1" stop-color="#34244e"/></linearGradient>
 <linearGradient id="box-side" x2="1" y2="1"><stop stop-color="#7746a8"/><stop offset="1" stop-color="#25183c"/></linearGradient>
 <linearGradient id="box-edge" x2="1" y2="1"><stop stop-color="#eee1ff"/><stop offset=".45" stop-color="#9a88bd"/><stop offset="1" stop-color="#574769"/></linearGradient>
 <radialGradient id="box-glow"><stop stop-color="#d5ff78" stop-opacity=".85"/><stop offset="1" stop-color="#9b64ff" stop-opacity="0"/></radialGradient></defs>
 <ellipse cx="168" cy="225" rx="105" ry="15" fill="#0b0817" opacity=".6"/>
 <ellipse class="case-light" cx="162" cy="111" rx="102" ry="75" fill="url(#box-glow)"/>
 <path d="M62 128 L196 159 L258 121 L124 91Z" fill="#20192c" stroke="#c6a9f3" stroke-width="3"/>
 <path d="M66 127 L195 157 L253 121 L124 94Z" fill="#573482" stroke="#9e70d4" stroke-width="2"/>
 <path d="M62 128 L196 159 L196 218 L62 188Z" fill="url(#box-front)" stroke="#b899e5" stroke-width="2"/>
 <path d="M196 159 L258 121 L258 179 L196 218Z" fill="url(#box-side)" stroke="#9b76ce" stroke-width="2"/>
 <path d="M70 140 L187 167 L187 205 L70 179Z" fill="#302245" stroke="#9272bc" stroke-width="2"/>
 <path d="M64 181 L196 210 L256 174 L256 180 L196 218 L64 188Z" fill="url(#box-edge)"/>
 <path d="M116 151 L134 146 L150 159 L150 176 L134 185 L116 170Z" fill="#d2f66d"/><path d="M122 170 V153 L128 151 L142 166 V155 L146 158 V174 L140 177 L127 163 V172Z" fill="#252036"/>
 <g class="case-cover">
 <path d="M60 119 L193 149 L258 111 L125 80Z" fill="url(#box-front)" stroke="#d5b5ff" stroke-width="2.5"/>
 <path d="M60 119 L193 149 L193 159 L60 129Z" fill="url(#box-edge)"/>
 <path d="M193 149 L258 111 L258 122 L193 159Z" fill="url(#box-side)" stroke="#ad8ddd" stroke-width="1.5"/>
 <path d="M78 115 L190 140 L241 111 L127 87Z" fill="#522b88" stroke="#a77ae6" stroke-width="1.5"/>
 <path d="M111 111 L125 114 L125 130 L111 127Z M165 123 L179 126 L179 142 L165 139Z" fill="#d2f66d" stroke="#f1ffbd" stroke-width="1"/>
 <path d="M111 99 L111 86 L151 75 L164 79 L164 90 L156 92 L156 84 L119 94 L119 101Z" fill="url(#box-edge)" stroke="#d8c6f4" stroke-width="1.5"/>
 </g></svg>
 ${!playing?`<div class="case-prize"><span>${v.amount.toLocaleString('ru-RU')} б.</span></div>`:''}</div>`;
}
function plinkoScene(round,playing){
 const path=round.result.visual.path;
 let x=160,y=24,d='M160 24';
 for(const bit of path){x+=bit?12.5:-12.5;y+=24;d+=` L${x} ${y}`;}
 y=240;d+=` L${x} ${y}`;
 const pegs=Array.from({length:8},(_,r)=>Array.from({length:r+1},(_,c)=>`<circle cx="${160+(c-r/2)*25}" cy="${48+r*24}" r="3.5" fill="#b9b2df"/>`).join('')).join('');
 return `<div class="plinko-scene"><svg viewBox="0 0 320 260" aria-hidden="true">${pegs}
 <path d="M48 236 H272" stroke="#6b628e" stroke-width="3"/>
 <circle cx="${playing?0:x}" cy="${playing?0:y}" r="7" fill="#d1f865" stroke="#f4ffc9" stroke-width="2">
 ${playing?`<animateMotion path="${d}" dur="1.8s" fill="freeze" calcMode="linear"/>`:''}</circle>
 </svg></div>`;
}
export function outcomeScene(round,playing=false){
 const v=round.result?.visual,ms=PRESENTATION_MS[round.game]||0;
 if(!v)return '';
 if(round.game==='cases')return boxScene(round,playing);
 if(round.game==='roulette'||round.game==='wheel'){
  const roulette=round.game==='roulette',labels=roulette?ROULETTE_ORDER:WHEEL.map(n=>'×'+n);
  const index=roulette?ROULETTE_ORDER.indexOf(Number(v.value)):v.index;
  return `<div class="outcome-scene" aria-hidden="true">${disc(labels,index,playing,ms,roulette)}</div>`;
 }
 if(round.game==='slots'){
  return `<div class="outcome-scene" aria-hidden="true"><div class="reel-set">${v.values.map((symbol,i)=>{
   const items=playing?[...SYMBOLS,symbol]:[symbol];
   return `<div class="reel-window"><div class="reel-track ${playing?'is-playing':''}" style="--reel-delay:${i*80}ms">${items.map(s=>`<span>${s}</span>`).join('')}</div></div>`;
  }).join('')}</div></div>`;
 }
 if(round.game==='coinflip'){
  const angle=v.side==='heads'?1440:1620;
  return `<div class="outcome-scene" aria-hidden="true"><div class="coin-flip ${playing?'is-playing':''}" style="--end-angle:${angle}deg;transform:rotateY(${v.side==='heads'?0:180}deg)">
  <span>Орёл</span><span>Решка</span></div></div>`;
 }
 if(round.game==='plinko')return plinkoScene(round,playing);
 if(round.game==='dice')return `<div class="outcome-scene" aria-hidden="true"><div class="number-reveal ${playing?'is-playing':''}"><span>${v.value}</span></div></div>`;
 return '';
}
