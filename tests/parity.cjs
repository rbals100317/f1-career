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


const tests=[];
for(const input of [{gas:true},{auto:true},{auto:true,result:true}]){
 const dt=input.result?1/18:1/120,out={};
 {
  const {g}=start(13),s=R.create(Sessions.setup(g,C.options(g,'qual')));
  s.time=1079.5;const [a,b]=s.cars;
  for(const [i,c] of [a,b].entries()){c.run='out';c.d=s.t.length-(i?57:19);c.v=72;c.fuel=9;c.x=0;c.sent=996;c.runSet=0;c.tire=2}
  advance(s,1,input);out.clock=[a.run,b.run];
  assert.deepEqual(out.clock,['fly','done']);
  a.d=s.t.length-12;a.lapStart=s.time-84;advance(s,.5,input);out.final=!!a.best&&a.run==='done';assert(out.final);
 }
 {
  const {s,c}=start(5,3,5),b=s.cars[1];b.team=c.team;
  for(const v of [c,b]){v.pit=1;v.pitTire=2;v.d=s.t.length-32;v.pitEnd=s.t.length+150;v.sector=2}
  Officials.issue(s,c,'5s',5);advance(s,15,input);
  out.pit=[c.stops,c.served,b.stops,c.penalty,b.stack>5];
 }
 {
  const {s,c,t}=start(21,6,12);const L=t.length;
  s.cars.forEach((a,i)=>{a.d=L*3+700-i*12-(i===2||i===4?L:0);a.lap=Math.floor(a.d/L)+1;a.v=31});
  s.time=310;Officials.incident(s,c,2);const r=s.control;c.pit=1;r.sc.phase='인도';r.sc.d=s.cars[1].d+25;r.rescue.elapsed=14;s.flagTime=0;
  Neutral.update(s,dt);r.sc.d=r.sc.target-1;
  for(let j=0;j<60&&r.sc;j++){Neutral.update(s,dt);Officials.director(s,dt)}
  out.restart=[s.flag,r.train,r.returned.unlaps,s.cars[1].drsFrom,r.pen.length];
 }
 {
  const {s,c,g}=start(21,20,5);s.time=490;
  s.cars.forEach((a,i)=>{Object.assign(a,{best:i===4?84:88,finish:450+i*3,d:s.t.length*5,lap:5,completed:5,classified:true,greenLaps:5,used:3});});
  s.done=true;R.settle(s);
  out.points=C.raceResult(g,s).grid.map(x=>x.pts);assert.equal(out.points[4],11);
 }
 if(tests.length)assert.deepEqual(tests[0],out);
 tests.push(out);
}
console.log(JSON.stringify(tests[0]));

