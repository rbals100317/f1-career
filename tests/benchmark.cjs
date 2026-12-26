'use strict';
// Run in a fresh process per build. Identical layout, compound, fuel, seed and decision rule.
const fs=require('fs'), path=require('path'), assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.');
for(const f of ['venues','grid','engineering','road','power','suspension','tyres','vehicle','collision','race','career'])require(path.join(root,f+'.js'));
const hz=120,dt=1/hz,r=n=>Number(n.toFixed(4)),V=globalThis.DriverInput;
function create(track=21,more={}){
 const g=Career.begin({seed:7214,team:2,laps:3,ai:2});g.round=track;Career.weekend(g,'dry');
 const s=Racing.create({...Career.options(g,'time'),tire:1,assist:1,...more});s.lights=0;return s
}
function strip(kmh=300,extra={}){
 let s=create(21,extra),c=s.me,p={...s.t.at(0),bend:0,bank:0,slope:0,dx:1,dz:0,texture:0,kerb:false,half:100,wall:110,line:0,limit:99,cap:99,zone:-1};
 s.t={...s.t,at:()=>p,length:50000};s.windX=s.windZ=0;c.v=kmh/3.6;c.x=c.d=0;VehicleDynamics.init(s,c);
 for(const a of s.cells)Object.assign(a,{rubber:0,marbles:0,water:extra.water||0});
 return {s,c,p,step:(g=0,b=0,want=0)=>{c.throttle=g;c.brake=b;VehicleDynamics.tick(s,c,dt,p,0,false,want,true,false);c.d+=dt*c.v;s.time+=dt}};
}
function bench(){
 let a={};
 for(let v of [60,160,290]){
  const {s,c}=strip(v);let start=c.x,peak=0,full=0,ret=0,delay=0,press,cross,xTap;
  for(let j=0;j<120;j++){
   Racing.step(s,dt,{right:j<6||j>=24&&j<76,gas:false});
   if(j===23)xTap=r(c.x-start);
   if(j===0)press=r(c.steer);
   if(j>=24&&j<76){if(!delay&&Math.abs(c.steer)>.001)delay=j-23;if(!full&&c.steer>=.98)full=j-23;peak=Math.max(peak,c.steer)}
   if(j>=76&&!ret&&Math.abs(c.steer)<=.02)ret=j-75;
  }
  a[v]={first:press,full:r(1000*full/hz),return:r(1000*ret/hz),tap200:xTap,peak:r(peak)};
 }
 return a
}
function brake(wet=false){
 let {c,s}=strip(300,{tire:wet?4:1,sky:wet?'wet':'dry',water:wet?1.5:0});let slip=0;
 while(c.v>100/3.6&&s.time<10){Racing.step(s,dt,{brake:true});slip=Math.min(slip,...c.wheels.map(w=>w.slip))}
 return {m:r(c.d),s:r(s.time),minSlip:r(slip),end:r(c.v*3.6)}
}
function peak(v,wet=false,exit=false){
 const {c,s}=strip(v,{tire:wet?4:1,water:wet?1.5:0});let w=c.wheels[exit?2:0];
 w.load=2200;w.camber=exit?-2:-2.8;w.travel=0;w.grip=1;w.trackTemp=37;w.water=wet?1.5:0;c.body.totalLoad=8800;c.wearRate=0;
 c.steer=exit?.6:0;c.throttle=exit?1:0;c.body.ay=exit?9:0;
 let peakX=0,peakY=0;
 for(let axis=0;axis<2;axis++)for(let i=0;i<=80;i++){
  let t={...w,demand:axis?0:i*100,wear:0,slip:0,angle:0};
  for(let j=0;j<30;j++)TirePhysics.forces(s,c,t,dt,axis?i*400:0,false);
  peakX=Math.max(peakX,t.fx);peakY=Math.max(peakY,t.fy)
 }
 assert(Number.isFinite(peakX+peakY));return [r(peakX),r(peakY)]
}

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

function lap(track,auto=false){
 const s=create(track),c=s.me;let j=0,peak=0,steer=0,peakV=0,min=999,off=0,keys={},swaps=0,prev=0,brakes=0,peakRack=0,drift=0;
 while(!s.done&&j<36000){
  const p=s.t.at(c.d);
  if((auto||V?.names[0]!=='EASY')&&j%6===0){
   const ahead=s.t.at(c.d+Math.max(5,c.v*.21)),limit=Math.min(p.limit,ahead.limit);
   let b=c.v>limit*1.012,lat=ahead.line-c.x-c.lateral*.225;
   let sign=lat<-.92?-1:lat>.92?1:0;
   if(sign&&prev&&sign!==prev)swaps++;if(sign)prev=sign;
   if(b&&!keys.brake)brakes++;
   keys={auto,gas:!b,brake:b,left:sign<0,right:sign>0,boost:!b&&limit>82&&c.v>36,pace:1}
  }
  if(!auto&&V?.names[0]==='EASY'&&j%3===0){
   const was=keys.brake;keys=keys8(s,c,j,keys);const sign=(+!!keys.right)-(+!!keys.left);
   if(sign&&prev&&sign!==prev)swaps++;if(sign)prev=sign;if(!was&&keys.brake)brakes++
  }
  Racing.step(s,dt,keys);j++;
  peak=Math.max(peak,Math.abs(c.body.ay)/9.81);peakV=Math.max(peakV,c.v*3.6);min=Math.min(min,c.v*3.6);
  steer=Math.max(steer,Math.abs(c.steer));peakRack=Math.max(peakRack,Math.abs(c.roadAngle??Grid.clamp(s.t.at(c.d+1.74).bend*3.56+c.steer*.068,-.352,.352))*180/Math.PI);
  if(c.off>0)off++;drift=Math.max(drift,c.off);
  assert(Number.isFinite(c.v+c.x+c.body.yaw))
 }
 return {track:s.t.code,auto,done:!!c.finish,lap:r(c.last),peakV:r(peakV),low:r(min),peakG:r(peak),rackDeg:r(peakRack),steer:r(steer),offS:r(off/hz),offM:r(drift),damage:r(c.damage),swaps,brakes}
}
function speed(){
 const {s,c,step}=strip(0,{tune:{fuel:5}});let t100,t200;
 for(let j=0;j<hz*42;j++){step(1);if(!t100&&c.v>=100/3.6)t100=r(s.time);if(!t200&&c.v>=200/3.6)t200=r(s.time)}
 return {t100,t200,v42:r(c.v*3.6)}
}
const data={version:fs.existsSync(path.join(root,'film.js'))?'11.0':fs.existsSync(path.join(root,'assets.js'))?'10.0':V?.hardware?'9.0':V?V.names[0]==='EASY'?'8.0':'7.0':'6.0',steering:bench(),brake:brake(),wetBrake:brake(true),peaks:[peak(60),peak(160),peak(290),peak(160,true),peak(110,false,true)],straight:speed(),tracks:[]};
for(const i of [5,13,15,11,9,21])for(const a of [false,true]){const row=lap(i,a);data.tracks.push(row);console.log(JSON.stringify(row))}
console.log(JSON.stringify({...data,tracks:undefined}));
if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(data,null,2));

