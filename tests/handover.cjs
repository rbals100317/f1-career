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


{
 const {s,c}=start(5,5,5);advance(s,8);Officials.incident(s,c,3);
 advance(s,4);assert.equal(s.flag,'red');
 const h=cp(R.capture(s)),b=R.create(cp(s.opts));assert(R.restore(b,h));
 const mark=[s.time,s.flagTime,s.control.rescue.elapsed];
 advance(s,10);advance(b,10);
 for (const r of [x=>x.time,x=>x.control.restarts,x=>x.flag,x=>x.flagTime,x=>x.rand.state(),x=>x.sorted.map(c=>[c.id,c.v,c.d,c.penalty])])assert.deepEqual(r(s),r(b));
 assert.equal(b.control.restarts,1);
 console.log(JSON.stringify({red:mark,to:b.flag,restarts:b.control.restarts,dt:b.time-mark[0]}));
}
{
 const {s,c}=start(21,1,5);advance(s,12,{auto:true});
 const old=c.v,g=c.throttle;c.handover=undefined;s.handover={g,b:c.brake,x:c.steer,lat:c.lateral,t:s.time};
 R.step(s,1/120,{gas:false,brake:false});const first=[c.v,c.throttle,c.steer];
 advance(s,1,{gas:false});assert(!s.handover);assert(Math.abs(old-first[0])<.4&&Math.abs(first[1]-g)<.05);
 console.log(JSON.stringify({at:[old,g],firstStep:first,after1s:[c.v,c.throttle]}));
}
{
 const {s,c,g}=start(21,20,3);c.reserve='R2P';c.name='대체 선수';c.code=c.reserve;
 s.time=320;s.cars.forEach((a,i)=>{Object.assign(a,{best:i===0?84:88,finish:310+i*3,d:s.t.length*3,lap:3,completed:3,greenLaps:3,used:3});});
 s.done=true;R.settle(s);C.raceResult(g,s);
 const b=C.board(g),res=b.rows.find(v=>v.id===c.reserve);
 assert.equal(g.starts,0);assert.equal(g.wins,0);assert.equal(b.me.score,0);assert.equal(res.score,26);
 const team=b.teams.find(v=>v.team===g.team).score;assert(team>=26);
 console.log(JSON.stringify({starts:g.starts,driver:b.me.score,reserve:res.score,team}));
}

