"use strict";
const assert=require('node:assert/strict');
for(const n of ['venues','grid','engineering','road','power','suspension','tyres','vehicle','collision','race','career'])require('../'+n);
for(const [track,m] of [[0,'practice'],[13,'qual'],[3,'shootout']]){
 const g=Career.begin({team:0,seed:562,laps:5,ai:2});g.round=track;Career.weekend(g,'dry');
 for(let q=1;q<=(m==='practice'?1:3);q++){
  const o=Sessions.setup(g,Career.options(g,m)),s=Racing.create(o);
  Racing.simulate(s);let list=s.sorted.map(x=>x.best||999);
  const rank=s.me.rank, count=s.cars.filter(x=>x.best).length;
  console.log(JSON.stringify({track:s.t.code,mode:m,stage:q,duration:s.session.duration,end:+s.time.toFixed(2),cars:list.length,timed:count,player:rank,best:s.me.best,laps:s.me.completed,valid:s.me.rows.filter(r=>!r.reason).length}));
  assert.equal(s.session.q||1,q);assert(s.time>=s.session.duration);assert.equal(s.cars.length,25-5*q);
  assert.deepEqual(list,[...list].sort((a,b)=>a-b));assert(count>0&&s.done);
  Sessions.commit(g,s);
  if(m!=='practice'&&g.week[m]){assert.equal(g.week[m].length,20);break}
 }
}

