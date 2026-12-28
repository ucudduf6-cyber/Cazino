import test from 'node:test';
import assert from 'node:assert/strict';
import {PRESENTATION_MS,ROULETTE_ORDER,endAngle,outcomeScene} from '../src/playback.js';

test('колесо останавливается на выбранном числе',()=>{
 assert.equal(ROULETTE_ORDER.length,37);
 assert.equal(new Set(ROULETTE_ORDER).size,37);
 for(let i=0;i<37;i++){
  const angle=endAngle(i,37);
  assert.ok(Math.abs((angle+i*360/37)%360)<1e-8||Math.abs((angle+i*360/37)%360-360)<1e-8);
  const scene=outcomeScene({game:'roulette',result:{visual:{value:String(ROULETTE_ORDER[i])}}},true);
  assert.match(scene,/rotor-disc is-playing/);
  assert.ok(scene.includes('--end-angle:'+(1440+angle)+'deg'));
 }
 assert.equal(PRESENTATION_MS.roulette,4200);
});
test('сцены используют результат и корректно показывают статичное состояние',()=>{
 const box={game:'cases',result:{visual:{amount:400}}};
 assert.match(outcomeScene(box,true),/case-scene is-playing/);
 assert.doesNotMatch(outcomeScene(box,true),/case-prize/);
 assert.match(outcomeScene(box,false),/case-scene is-open/);
 const plinko={game:'plinko',result:{visual:{path:[1,1,1,1,1,1,1,1]}}};
 assert.match(outcomeScene(plinko,true),/animateMotion/);
 assert.doesNotMatch(outcomeScene(plinko,false),/\$\{/);
 assert.match(outcomeScene(plinko,false),/cx="260" cy="240"/);
});
