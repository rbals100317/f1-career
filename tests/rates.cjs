'use strict';
// Observe actual function calls only during timed full-dynamics laps. Synthetic 20-car race, no renderer.
const path=require('node:path'),fs=require('node:fs');
for(const f of ['venues','grid','engineering','road','power','suspension','tyres','vehicle','collision','race','career'])require(path.resolve(process.argv[2]||'.',f+'.js'));
let counts={};
for(let [obj,name,key] of [[TirePhysics,'forces','tire'],[SuspensionPhysics,'update','susp'],[Aerodynamics,'update','aero'],[CollisionSystem,'contact','collision'],[VehicleDynamics,'tick','chassis']]){
 const fn=obj[name];obj[name]=function(...args){
 const relevant=obj===SuspensionPhysics?args[0].player:obj===CollisionSystem||args[1].player;
 if(relevant&&(obj!==TirePhysics||args[2]===args[1].wheels[0]))counts[key]=(counts[key]||0)+1;
 return fn.apply(this,args)}
}
function start(){
 const g=Career.begin({seed:558,team:2,laps:3,ai:2});g.round=13;Career.weekend(g,'dry');
 const s=Racing.create(Career.options(g,'race'));s.lights=0;return s;
}
const times=[];let record;
for(let j=0;j<4;j++){
 let s=start();counts={};const on=performance.now();
 for(let i=0;i<480;i++)Racing.step(s,1/120,{auto:true,pace:1});
 const ms=performance.now()-on;
 if(j)times.push(ms);
 record={cars:s.cars.length,simS:s.time,calls:counts,suspSubsteps:s.me.body.strokes||null,pos:s.me.d};
}
record.runMs=times;record.msPerTick=times.slice().sort((a,b)=>a-b)[1]/480;
console.log(record);fs.writeFileSync(process.argv[3],JSON.stringify(record,null,2))
