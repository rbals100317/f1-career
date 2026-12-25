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


// Reproducible digital wheel policy for direct control, tested independently of the game's AI.
function keys8(s,c,j,memory,pace=.943){
 const v=c.v,look=s.t.at(c.d+.073*v),far=s.t.at(c.d+Math.max(4,.17*v));
 const aim=Math.min(look.safe??look.limit,far.safe??far.limit)*pace;
 const bend=look.bend/(1+6*Math.abs(look.bend));
 const adjust=Grid.clamp((look.line*.48-c.x)*4.65-c.lateral*4.37-c.body.yaw*v*.54,-15,15);
 const angle=Math.atan(c.design.wb*(bend+adjust/Math.max(120,v*v)));
 const lock=Grid.clamp(.038+.5/(1+(v/20)**2),.053,.515);
 const rack=Math.sign(angle)*Math.min(1,Math.abs(angle)/lock)**(1/1.28);
 const hold=Math.sign(rack)*c.input.rack;
 const dir=hold<Math.abs(rack)-.007?Math.sign(rack):0;
 const brake=v>aim+.32;
 return {left:dir<0,right:dir>0,gas:!brake&&v<aim+.03,brake,boost:!brake&&v>42&&aim>77&&c.ers>18}
}

const results=[];
for(const seed of [201,202,203]){
 const track=seed===201?13:seed===202?5:21;
 let tape=[],last={};
 // Sample a keyboard policy at 40 Hz. Only observable gaps and corner targets enter the tape.
 function read(s,c,j){
  if(j%3===0)last=keys8(s,c,j,last,.925);
  return last;
 }
 for(const mode of ['input','replay']){
  const {s,c}=start(track,20,3,{record:false},seed);s.lights=0;
  c.plan=1;s.pitTarget=2;let j=0;
  while(!s.done&&s.time<1010){
   const input=mode==='input'?read(s,c,j):mode==='replay'?tape[j]:{auto:true,result:mode==='result',pace:1};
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
fs.writeFileSync(__dirname+'/inputs.json',JSON.stringify(results,null,2));

