'use strict';
// 22 venues × 10 cars. Every lap is a full-dynamics run from a flying start.
// Optional "keys" mode submits ordinary digital commands every three ticks.
// Race results mode and browser rendering are tested separately.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {Worker,isMainThread,workerData,parentPort}=require('node:worker_threads');
const r=x=>Number(x.toFixed(4)), hz=120,dt=1/hz,seed=7214;
if(!isMainThread){
 const {team,weather,source,keys}=workerData;
 for(const file of ['venues','grid','engineering','road','power','suspension','tyres','vehicle','collision','race','career'])require(path.join(source,file+'.js'));
 function digital(s,c){
  const v=c.v,head=s.t.at(c.d+.073*v),far=s.t.at(c.d+Math.max(4,.17*v));
  const aim=Math.min(head.safe??head.limit,far.safe??far.limit)*.925;
  const bend=head.bend/(1+6*Math.abs(head.bend));
  const adjust=Grid.clamp((head.line*.48-c.x)*4.65-c.lateral*4.37-c.body.yaw*v*.54,-15,15);
  const angle=Math.atan(c.design.wb*(bend+adjust/Math.max(120,v*v)));
  const lock=Grid.clamp(.038+.5/(1+(v/20)**2),.053,.515);
  const rack=Math.sign(angle)*Math.min(1,Math.abs(angle)/lock)**(1/1.28);
  const dir=Math.sign(rack)*c.input.rack<Math.abs(rack)-.007?Math.sign(rack):0;
  const brake=v>aim+.32;
  return {left:dir<0,right:dir>0,gas:!brake&&v<aim+.03,brake,boost:!brake&&v>42&&aim>77&&c.ers>18}
 }
 const result=[];
 for(let round=0;round<22;round++){
  const g=Career.begin({seed,team,laps:3,ai:2});g.round=round;Career.weekend(g,weather);
  const o={...Career.options(g,'time'),sky:weather,tire:weather==='dry'?1:4,record:false};
  if(keys)DriverInput.apply(o,DriverInput.profile(1));
  const s=Racing.create(o),c=s.me,t=s.t;s.lights=0;
  let command={auto:true,pace:1};
  let steps=0,off=0,maxOff=0,peak=0,low=1e5,peakG=0,spins=0,loose=0,impact=0;
  let firstOff=null,firstHit=null,worstOffAt=null;
  while(!s.done&&steps<hz*260){
   if(keys&&steps%3===0)command=digital(s,c);
   const d=c.d;Racing.step(s,dt,command);steps++;
   assert(Number.isFinite(c.d+c.x+c.v+c.lateral+c.body.ax+c.body.ay+c.damage+c.fuel+c.tread));
   assert(c.d>=d&&c.v>=0);
   if(c.off>0){off++;firstOff??=r(c.d);if(c.off>maxOff){maxOff=c.off;worstOffAt=r(c.d)}}
   if(c.wheels.some(w=>w.ground>0))loose++;
   if(c.body.spinRate)spins++;
   if(c.lastHit&&c.lastHit.time===s.time){impact++;firstHit??=r(c.d)}
   peak=Math.max(peak,c.v);low=Math.min(low,c.v);peakG=Math.max(peakG,Math.abs(c.body.ay)/9.81)
  }
  assert.equal(c.team,team);
  result.push({track:t.code,team,car:c.design.name,complete:!!(c.finish&&!c.out),valid:!!(c.best&&!c.out&&!c.dsq),
   seconds:r(c.last||0),distanceM:r(c.d),lengthM:t.length,steps,offSec:r(off*dt),offMaxM:r(maxOff),
   firstOffM:firstOff,worstOffM:worstOffAt,nonAsphaltSec:r(loose*dt),warnings:c.warnings,impact,firstHitM:firstHit,
   damage:r(c.damage),spinSec:r(spins*dt),peakKmh:r(peak*3.6),minKmh:r(low*3.6),peakLateralG:r(peakG),
   fuelKg:r(c.startFuel-c.fuel),wearPct:r(100*(1-c.tread)),sectors:c.sectorTimes.map(r)})
 }
 parentPort.postMessage(result)
}else{
 (async()=>{
  const keys=process.argv[2]==='keys',weather=process.argv[2]==='wet'?'wet':'dry';
  const previous=!!process.argv[3],source=previous?path.resolve(process.argv[3]):path.join(__dirname,'..');
  const jobs=Array.from({length:10},(_,team)=>new Promise((resolve,reject)=>{
   const child=new Worker(__filename,{workerData:{team,weather,source,keys}});
   child.on('message',resolve);child.on('error',reject);child.on('exit',code=>{if(code)reject(new Error('worker '+team+' exited '+code))})
  }));
  const rows=(await Promise.all(jobs)).flat();
  const total=rows.length,count=fn=>rows.filter(fn).length,max=k=>Math.max(...rows.map(a=>a[k]));
  const summary={total,weather,tire:weather==='dry'?'M':'W',seed,driver:(keys?'40 Hz digital STANDARD':'auto')+' · time trial · flying',hz,
   steps:rows.reduce((n,a)=>n+a.steps,0),km:r(rows.reduce((n,a)=>n+Math.min(a.lengthM,a.distanceM),0)/1000),
   finished:count(a=>a.complete),valid:count(a=>a.valid),noDamage:count(a=>a.damage===0),noImpacts:count(a=>!a.impact),
   noCentreExcursion:count(a=>!a.offSec),wheelsOnPaintOrRunoff:count(a=>a.nonAsphaltSec>0),maxExcursionM:max('offMaxM'),
   maxExcursionSec:max('offSec'),maxDamage:max('damage'),spun:count(a=>!!a.spinSec),topKmh:max('peakKmh')};
  const output=path.join(__dirname,'results',(previous?'matrixPrevious':'matrix11')+(keys?'-keys':weather==='wet'?'-wet':'')+'.json');
  fs.mkdirSync(path.dirname(output),{recursive:true});
  fs.writeFileSync(output,JSON.stringify({summary,rows},null,2));
  console.log(JSON.stringify(summary));
  console.log('exceptions',rows.filter(a=>!a.complete||!a.valid||a.damage||a.offSec||a.spinSec).map(a=>[a.track,a.car,a.offMaxM,a.damage,a.valid]).slice(0,25));
  assert.equal(new Set(rows.map(a=>a.track+a.car)).size,220);
  if(!previous){
   assert.equal(summary.finished,220);assert.equal(summary.valid,220);assert.equal(summary.noDamage,220);
   assert.equal(summary.noImpacts,220);assert.equal(summary.noCentreExcursion,220);assert.equal(summary.spun,0)
  }
 })().catch(e=>{console.error(e);process.exitCode=1})
}

