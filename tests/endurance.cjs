"use strict";
const assert=require("node:assert/strict");
for(const f of ['venues','grid','engineering','road','power','suspension','tyres','vehicle','collision','race','career'])require('../'+f);const R=Racing,C=Career;const yas=(mode='time',o={})=>{let g=C.begin({seed:998,team:2,ai:2});g.round=21;C.weekend(g,'dry');let opts={...C.options(g,mode),...o};const s=R.create(opts);s.lights=0;return s};
const result=process.argv.includes('--result');
const s=yas('race',{laps:58}),c=s.me,auto={auto:true,pace:1},start=performance.now();
let frames=0,lap=0,checks=0;
while(!s.done&&s.time<7800){
 if(result){R.block(s,10);frames++}else{R.step(s,1/120,auto);frames++}
 if(frames%120===0){
  for(const a of s.cars){
   for(const x of [a.d,a.v,a.x,a.fuel,a.ers,a.body.yaw,a.powertrain.power,a.wheels[3].core,a.wheels[0].load])assert(Number.isFinite(x));
   assert(a.harvested<=2&&a.dispensed<=4&&a.ers<=100&&a.ers>=0&&a.fuel>=0);
  } checks++;
 }
 if(c.completed>lap&&((c.completed%10===0)||c.completed===1)){lap=c.completed;console.log(lap,c.last.toFixed(2),c.fuel.toFixed(2),c.tread.toFixed(2),c.damage.toFixed(2),s.collisions,c.stops,c.warnings)}
}
R.settle(s);
console.log(JSON.stringify({result,frames,checks,time:s.time,finish:c.finish,best:c.best,leader:s.sorted[0].finish,laps:c.completed,position:c.rank,field:s.cars.filter(c=>!c.out).length,out:c.out,dq:c.dsq,collisions:s.collisions,stops:c.stops,damage:c.damage,fuel:c.fuel,wallSeconds:(performance.now()-start)/1000}));
assert(!c.out&&!c.dsq&&c.completed===58&&c.stops&&s.cars.length===20);
