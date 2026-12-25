'use strict';
// node --expose-gc tests/sustained.cjs     (no presentation or sound)
const assert=require('node:assert/strict'),fs=require('node:fs');
for(let f of ['venues','grid','engineering','road','power','suspension','tyres','vehicle','collision','race','career'])require('../'+f);
const g=Career.begin({team:Number(process.argv[2]??2),seed:95,ai:2,works:Works.map({linked:true})});g.round=21;Career.weekend(g,'dry');
const s=Racing.create({...Career.options(g,'race'),record:true}),rows=[];
const sample=(at,ms)=>{
 global.gc?.();const mem=process.memoryUsage(),fmt=n=>+(n/1048576).toFixed(2);
 const a={s:at,msPerTick:+(ms/7200).toFixed(4),lap:s.me.lap,active:s.cars.filter(c=>!c.out).length,ring:s.book.ring.length,clips:s.book.clips.length,heapMiB:fmt(mem.heapUsed),bufferMiB:fmt(mem.arrayBuffers),rssMiB:fmt(mem.rss)};
 console.log(JSON.stringify(a));rows.push(a);
};
sample(0,0);
for(let t=1;t<=15;t++){
 let start=performance.now();
 for(let i=0;i<7200;i++)Racing.step(s,1/120,{auto:true,pace:1});
 sample(t*60,performance.now()-start);
 if(s.done)console.log('stopped',s.time,s.me.out,s.me.lastHit,s.me.health,s.me.damage,s.me.checks,s.me.wheels.map(w=>w.arm),s.cars.filter(c=>c.out).map(c=>c.id));
 assert(!s.done&&s.cars.every(c=>Number.isFinite(c.v+c.d+c.body.h+c.x)));
}
fs.writeFileSync(__dirname+'/results/sustained'+g.team+'.json',JSON.stringify(rows,null,2))
