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


for(const player of [true,false])for(const pursuit of [false,true]){
 const {s,c,t}=start(21,2,5,{record:true}),f=s.cars[1];c.player=player;f.player=!player;
 let d=t.drs[0][1];while(d<t.length&&(Math.abs(t.at(d+58).bend)>.0024||Math.abs(t.at(d).bend)>.0014))d+=8;
 assert(d<t.length);s.time=50;c.d=d;f.d=d+(pursuit?-9:9);c.v=58;f.v=60;
 for(const sign of [1,-1,1,-1,1]){
   c.lateral=sign*5;c.x=-sign*.82;f.x=0;s.time+=.4;
   Officials.observe(s,c,.04,t.at(d),pursuit?null:f,pursuit?1e4:9);
 }
 assert.equal(c.penalty,pursuit?5:0);
 console.log({player,pursuit,seconds:c.penalty,detail:s.control.pen[0]?.detail});
}

