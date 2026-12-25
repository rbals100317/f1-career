'use strict';
const assert=require('node:assert/strict');
for(const f of ['venues','grid','engineering','works','road','power','suspension','tyres','controls','vehicle','collision','race','career','ui','director'])require('../'+f);
let n=0,out=0;
for(const t of Grid.circuits){
 const g=Career.begin({team:2,seed:9000});g.round=t.i;Career.weekend(g,'dry');
 const opt=Career.options(g,'time'),zones=Sport.bends(t.i);
 assert(zones.length);
 for(const z of zones){
  let s=Racing.create({...opt,drill:z.d});
  s.lights=0;let j=0;
  assert.equal(s.me.d,z.d-208);assert(s.segment.end>z.d);
  while(!s.done&&j++<120*80)Racing.step(s,1/120,{auto:true});
  assert(s.done,t.code+' '+z.d);
  if(s.me.out){console.log('OUT',t.code,z.d);out++;continue}
  assert(s.segment.split>0&&s.me.last>s.segment.split&&s.segment.exit>0);
  assert(s.me.d>=s.segment.end&&s.me.d<s.segment.end+1);
  assert.equal(s.me.completed,0);n++
 }
}
console.log(n,'sectors completed,',out,'retirements. Actual 120 Hz autopilot, dry.');
assert.equal(out,0);
const d={track:21,sky:'dry',team:2,rubber:1},id=Director.key(d),v={draft:d,trials:{},traceIndex:[]};
const save=(k,o)=>true;
const s={me:{team:2,last:90,penalty:0,sectorTimes:[25,34,31]},trace:Array.from({length:900},(_,i)=>[i*55,0])};
assert(Director.record(v,s,save));assert.equal(Director.ghostData(JSON.stringify(v.trials[id]),d).trace.length,900);
assert.throws(()=>Director.ghostData(JSON.stringify(v.trials[id]),{...d,sky:'wet'}));
s.me.last=92;s.me.sectorTimes=[24,35,33];assert(!Director.record(v,s,save));assert.deepEqual(v.trials[id].sectors,[24,34,31]);
assert.equal(v.trials[id].lap,90);console.log('PASS isolated trial sectors, ghost validation and best lap');
