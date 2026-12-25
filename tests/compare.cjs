'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
for(const f of ['venues','grid','engineering','road','power','suspension','tyres','vehicle','collision','race','career','ui','paddock','telemetry','console'])require('../'+f);
const R=Racing,C=Career;
const cp=a=>JSON.parse(JSON.stringify(a)),rnd=x=>+x.toFixed(3);
function start(track=21,n=20,laps=8,extra={},seed=222){
 const g=C.begin({seed,team:2,laps,ai:2});g.round=track;C.weekend(g,'dry');
 const o=C.options(g,'race');o.grid=[o.grid.find(a=>a.id==='me'),...o.grid.filter(a=>a.id!=='me')].slice(0,n);
 const s=R.create({...o,...extra});s.lights=0;
 return {s,c:s.me,g,t:s.t};
}
function advance(s,sec,inp={auto:true,result:true}){const hz=inp.result?18:120;for(let k=0;k<Math.round(sec*hz)&&!s.done;k++)R.step(s,1/hz,inp)}

const results=[];
for(const seed of [201,202,203]){
 const track=seed===201?13:seed===202?5:21;
 let tape=[];
 for(const mode of ['input','replay','auto','result']){
  const {s,c}=start(track,20,3,{record:false},seed);s.lights=0;
  c.plan=1;s.pitTarget=2;let j=0;
  while(!s.done&&s.time<1010){
   const input=mode==='input'?{gas:true,boost:c.ers>15&&c.v>32}:mode==='replay'?tape[j]:{auto:true,result:mode==='result',pace:1};
   if(!input)throw Error('recording ended early');
   if(mode==='input')tape.push(input);
   R.step(s,mode==='result'?1/18:1/120,input);j++;
  }
  R.settle(s);
  let row={seed,track:s.t.code,mode,steps:j,rank:c.rank,laps:c.completed,best:rnd(c.best),time:rnd(c.finish),wear:rnd((1-c.tread)*100),
   fuel:rnd(c.startFuel-c.fuel),pit:rnd(s.pitReport?.real??0),contacts:s.collisions,finished:+!!(c.finish&&!c.dsq),flags:s.control.history.length};
  if(mode==='replay')assert.deepEqual(row,{...results.at(-1),mode});
  results.push(row);console.log(JSON.stringify(row));
 }
}
fs.writeFileSync(__dirname+'/comparison.json',JSON.stringify(results,null,2));

