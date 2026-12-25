'use strict';
const assert=require('node:assert/strict');
for(const f of ['venues','grid','engineering','works','road','power','suspension','tyres','controls','vehicle','collision','race','career'])require('../'+f);
const state=d=>{
 const g=Career.begin(d);g.single=true;g.calendar=[d.track];g.round=0;g.week=null;Career.weekend(g,d.sky);
 const o=Sport.configure(Career.options(g,'race'),d);
 return Racing.create(o)
};
const tie={opts:{mode:'race'},laps:58,sorted:[0,1,2,3].map((k)=>({id:k,finish:300+k%2+Math.floor(k/2),greenLaps:58,completed:58,classified:true}))};
assert.deepEqual(Sport.points(tie),[25,16.5,16.5,12]);tie.sorted[2].completed=57;
assert.deepEqual(Sport.points(tie),[25,18,15,12]);console.log("Equal time and lap test OK");
for(const field of [2,6,10,16,20]){
 const d={...Sport.setup(0,2,2),scenario:undefined,field,position:field};
 const s=state(d);assert.equal(s.cars.length,field);assert.equal(s.cars.at(-1).id,'me');
 assert.equal(s.cars.filter(c=>c.team===s.me.team).length,2);
 s.lights=0;for(let k=0;k<780;k++)Racing.step(s,1/120,{auto:true});
 let h=JSON.parse(JSON.stringify(Racing.capture(s))),r=state(d);
 assert(Racing.restore(r,h));
 for(let k=0;k<420;k++){Racing.step(s,1/120,{auto:true});Racing.step(r,1/120,{auto:true})}
 assert.deepEqual(s.cars.map(c=>[c.id,c.v,c.d,c.x,c.fuel,c.tread]),r.cars.map(c=>[c.id,c.v,c.d,c.x,c.fuel,c.tread]));
 console.log('Grid / resume OK',field)
}
for(let id=0;id<10;id++){
 const d=Sport.setup(id,2,2),s=state(d);assert.equal(s.cars.length,20);assert.equal(s.cars[d.position-1].player,true);
 assert.equal(s.t.i,d.track);assert.equal(s.laps,d.laps);
 if(id===3)assert(s.me.damage>0);
 if(id===4)assert.equal(s.opts.sky,'rain');
 if(id===6)assert.notEqual(s.flag,'green');
 if(id===8)assert(s.me.tread<.4);
 if(id===9)assert.equal(s.opts.title.rows[0].score-s.opts.title.rows[1].score,6);
 Racing.simulate(s);assert(s.done);
 const result=Sport.evaluate(s);assert(!result.win&&s.usedAuto);
 console.log(id+1,s.t.code,s.me.completed+' / '+s.laps,s.me.rank,s.me.out,result.text);
}
console.log('PASS 10 challenge runs, automatic results excluded from manual scores');
