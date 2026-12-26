'use strict';
const assert=require('node:assert/strict');
for(const f of ['venues','grid','road','model','engineering','power','suspension','tyres','vehicle','collision','race','career','ui','paddock','telemetry','console','hangar'])require('../'+f);
const cp=x=>JSON.parse(JSON.stringify(x));
const report={bay:[],stops:[],layout:[],traffic:[]};

// CPU mesh contract only. This emulates neither a GPU nor shader compilation.
function stub(){
 const stub2d=new Proxy({},{get:(t,k)=>t[k]||(()=>{})});
 global.document={createElement:()=>({getContext:()=>stub2d})};
 let payload,uploads=0,contacts,stamps=0;
 const g=new Proxy({
  getProgramParameter:()=>true,getShaderParameter:()=>true,
  texImage2D:(...args)=>{if(args.length===9){contacts=args[8];stamps++}},
  bufferData:(_,data)=>{payload=data;uploads++}
 },{get:(t,k)=>t[k]||(()=>{})});
 const draw=PitBay.create(g,()=>({}));
 let previous=0;
 for(const n of [1,2,3,4,5]){
  const d=Works.defaults(n-1);d.pit.fill(n);
  Object.assign(d,{team:n-1,no:27,crew:true,driver:'APEX',rack:n%2,cam:0});
  const render=()=>draw(d,[0,0,0],[0,0,-1],[1,0,0],[0,1,0],1,1,.5,800,480,false);
  const tris=render(),count=uploads;
  assert.equal(payload.length,tris*36);
  assert.equal(render(),tris);assert.equal(uploads,count);
  assert.equal(stamps,uploads);assert.equal(contacts.length,512*512);
  const sample=(x,z)=>contacts[Math.floor((x+6)*512/12)+Math.floor((z+6)*512/12)*512];
  assert.equal(sample(0,0),255);
  assert(sample(-4.23,d.rack===1?1.03:-1.14)<116);
  assert.equal(sample(2.89,2.26)<165,n>=3);
  assert(payload.every(Number.isFinite));
  const channels=new Set();
  for(let i=11;i<payload.length;i+=12)channels.add(payload[i]);
  let degenerate=0;
  for(let j=0;j<payload.length;j+=36){
   const a=payload[j+12]-payload[j],b=payload[j+13]-payload[j+1],c=payload[j+14]-payload[j+2];
   const d=payload[j+24]-payload[j],e=payload[j+25]-payload[j+1],f=payload[j+26]-payload[j+2];
   if(Math.hypot(b*f-c*e,c*d-a*f,a*e-b*d)<1e-11)degenerate++;
  }
  assert.equal(degenerate,0,'zero area triangles in bay '+n);
  assert(channels.has(12)&&channels.has(13));
  assert.equal(channels.has(11),n>=3);
  assert.equal(channels.has(14),n>=2);
  assert(tris>previous);previous=tris;
  if(n===5){
   d.crew=false;assert(render()<tris);
   d.cfg={psiF:25};render();assert.equal(uploads,count+2);
  }
  report.bay.push({grade:n,triangles:tris,degenerate});
 }
 delete global.document;
}
stub();
function bench(){
 require('../inspection');
 const dom=new Map(),q=new Map();
 let next=0,time=0,angle,zoom,aim,frame,active;
 const $=id=>{
  if(!dom.has(id))dom.set(id,{value:0,options:Array.from({length:5},()=>({})),addEventListener(){},setAttribute(){}});
  return dom.get(id);
 };
 global.requestAnimationFrame=fn=>{q.set(++next,fn);return next};
 global.cancelAnimationFrame=id=>q.delete(id);
 global.Parts10={get:()=>active,ready:Promise.resolve()};
 global.document={querySelectorAll:()=>[]};
 const c={wheels:[{x:.772,z:1.74,travel:0}],design:{wb:3.56}};
 const original=cp(c);
 const rig=Inspection.connect({$,aux:{},pose:()=>angle,setPose:(a,z,t)=>{angle=a;zoom=z;aim=t},draw(){frame=rig.prepare(c)}});
 const advance=(n=50)=>{while(n-->0&&q.size){const [id,fn]=q.entries().next().value;q.delete(id);fn(time+=16)}};
 const parts=[];
 for(let i=0;i<7;i++){
  $('axis10').value=i;$('axis10').onchange();$('focus10').onclick();
  const base=aim.slice();$('take10').onclick();advance();
  assert.equal(q.size,0);assert(zoom>0&&aim.every(Number.isFinite));
  assert(Math.hypot(...aim.map((x,k)=>x-base[k]))>.45);
  assert.equal(frame.explode[i],i===4?.775:1);
  parts.push(frame.explode[i]);$('take10').onclick();advance();assert.deepEqual(aim,base);
 }
 $('open10').onclick();advance();assert.deepEqual(frame.explode,parts);
 for(const i of [0,1,2,3,4,5]){
  $('study10-'+i).onclick();advance();
  assert(aim.every(Number.isFinite));
  if(i===0)assert.equal(frame.explode[1],1);
  if(i===1||i===2)assert.equal(frame.explode[4],.775);
  if(i===2)assert(frame.wheels[0].travel!==0);
  if(i===3)assert(frame.flap10>=0&&frame.flap10<=1);
  if(i===4)assert(Number.isFinite(frame.wheels[0].steerAngle));
  if(i>=2&&i<=4){
   assert(q.size>0);$('freeze10').onclick();advance();assert.equal(q.size,0);
   $('freeze10').onclick();advance(2);assert(q.size>0);
  }
 }
 $('join10').onclick();advance();assert(!frame.explode.some(Boolean));
 assert.deepEqual(c,original);assert.equal(rig.close(),false);
 report.inspect={channels:parts.length,views:6,paused:3};
 delete global.document;delete global.Parts10;delete global.requestAnimationFrame;delete global.cancelAnimationFrame;
}
bench();
function state(team,round,all=false){
 const g=Career.begin({seed:123,team,laps:3,ai:2});g.round=round;Career.weekend(g,'dry');
 const o=Career.options(g,'race');
 if(!all)o.grid=o.grid.filter(v=>v.id==='me');
 const s=Racing.create(o);s.lights=0;
 return s;
}
const batch=PitBay.batch();
assert.deepEqual(PitLane.animation(),PitLane.animation({team:1}));
for(const {i} of Grid.circuits){
 const t=Grid.course(i),boxes=[];
 for(let team=0;team<10;team++){
  const d=PitLane.stall(t,team),x=t.at(d).half+6.65;
  assert(d>=-143&&d<=-8);
  const p=t.sample(d,x);boxes.push([p.x,p.y,p.z]);
 }
 let gap=Infinity;
 for(let j=1;j<boxes.length;j++)for(let k=0;k<j;k++){
  gap=Math.min(gap,Math.hypot(...boxes[j].map((v,i)=>v-boxes[k][i])));
 }
 assert(gap>9.8,t.code+' physical gap '+gap);
 report.layout.push({track:t.code,minSeparation:+gap.toFixed(3)});
}
for(let team=0;team<10;team++){
 const s=state(team,team===2?21:team),c=s.me,t=s.t;
 Object.assign(c,{d:t.length-208,v:20,x:2,sector:2,pitTire:2,penalty:team===2?5:0});
 const dt=1/120;
 let held=false,removed=false,gotNew=false,guns=false,lift=0,jack=0,triangles=0,restore;
 for(let i=0;i<56*120;i++){
  Racing.step(s,dt,{auto:true});
  if(restore)Racing.step(restore,dt,{auto:true});
  if(c.pit===2){
   assert(PitBay.servicing(s,c));
   assert(Math.abs(c.d-t.length-PitLane.stall(t,team))<.001);
   assert(Math.abs(c.x-t.at(c.d).half-6.65)<.02);
   const p=PitLane.animation(c);
   if(c.job.hold){
    assert.equal(p.lift+p.progress+p.gun+p.jack,0);held=true;
   }
   if(p.removed&&!removed){
    assert(p.lift>.09);assert(!gotNew);
    const mesh=batch([],s,[c]);assert(mesh.every(Number.isFinite));
    triangles=mesh.length/36;assert(triangles>3500);
    if(team===2){
     restore=Racing.create(cp(s.opts));assert(Racing.restore(restore,cp(Racing.capture(s))));
     assert.deepEqual(PitLane.animation(restore.me),p);
    }
   }
   if(p.newTyre)assert(removed&&!p.removed);
   removed||=p.removed;gotNew||=p.newTyre;guns||=p.gun>.97;
   lift=Math.max(lift,p.lift);jack=Math.max(jack,p.jack);
  }
  if(c.d>t.length+580)break;
 }
 assert(c.pit===0&&!c.out&&c.stops===1&&c.tire===2&&c.lap===2);
 assert(removed&&gotNew&&guns&&lift>.1&&jack>.98);
 assert.equal(held,team===2);
 if(restore){
  const summary=m=>[m.me.d,m.me.x,m.me.v,m.me.stops,m.me.tire,m.me.penalty,m.me.served,m.rand.state()];
  assert.deepEqual(summary(s),summary(restore));assert.equal(c.served,5);
 }
 report.stops.push({team,track:t.code,triangles,held,restored:!!restore,lift});
}
for(const hz of [18,120]){
 const s=state(2,21,true),t=s.t;
 for(const [i,c] of s.cars.entries()){
  Object.assign(c,{d:t.length-209-i*14,v:20,x:t.at(t.length-208).half-1.5,sector:2,pitTire:2});
 }
 let gap=Infinity,peak=0,queued=false;
 for(let i=0;i<96*hz;i++){
  Racing.step(s,1/hz,{auto:true,result:hz===18});
  const cars=s.cars.filter(c=>c.pit&&c.d<t.length+140);
  const active=cars.filter(c=>PitBay.servicing(s,c));
  const working=active.filter(c=>c.pit===2);
  peak=Math.max(peak,working.length);queued||=cars.some(c=>c.boxQueue);
  assert.equal(new Set(active.map(c=>c.team)).size,active.length);
  for(let j=0;j<cars.length;j++)for(let k=0;k<j;k++){
   const a=cars[j],b=cars[k];
   if(Math.abs(a.x-b.x)<2.05)gap=Math.min(gap,Math.abs(a.d-b.d));
  }
  if(s.cars.every(c=>c.d>t.length+540&&!c.pit))break;
 }
 assert(s.cars.every(c=>c.pit===0&&!c.out&&c.stops===1),'traffic failed '+JSON.stringify(s.cars.map(c=>[c.team,c.pit,c.d,c.stops,c.jobText])));
 assert(queued&&gap>=5.6,'minimum spacing '+gap);
 report.traffic.push({hz,cars:s.cars.length,peak,minimumLongitudinal:+gap.toFixed(3)});
}
console.log(JSON.stringify(report,null,2));
