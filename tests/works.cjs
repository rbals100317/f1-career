'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
for(const f of ['venues','grid','engineering','road','power','suspension','tyres','vehicle','collision','race','career','ui','paddock','telemetry','console','bay-ui'])require('../'+f);
const W=Works,D=DriverInput,C=Career,R=Racing,r=n=>Number(n.toFixed(6)),data={};
const fresh=(team=2,works=W.map())=>C.begin({seed:731,team,works,laps:3,ai:2});
function grade(n,linked){
 const w=W.map({linked});w.teams[2].pit.fill(n);w.teams[2].hq.fill(n);
 const g=fresh(2,w),o=C.options(g,'race'),s=R.create(o),c=s.me;
 const pit=PitLane.plan(s,c).time;
 const f=W.effects(g,2);
 const snapshot={n,pit:r(pit),error:f?.error??.024,cost:C.cost(g,0),delivery:C.dueRound(g,1),setup:c.cfg.diff,engine:c.engine,grip:c.grip,power:g.teamPower[2]};
 const cp={...R.capture(s),rewinds:3,lap:s.me.lap,auto:false};
 const load=SaveCodec.decode(SaveCodec.encode({...g,checkpoint:cp}));
 assert.deepEqual(load.works,g.works);
 assert.deepEqual(C.options(load,'race').bay,W.home(g));
 return snapshot
}
data.grades=[false,true].map(linked=>[1,2,3,4,5].map(n=>grade(n,linked)));
const [v,l]=data.grades;
for(let i=0;i<5;i++){
 assert.deepEqual({...v[i],n:0},{...v[0],n:0});
 for(let k of ['engine','grip','power'])assert.equal(l[i][k],v[i][k]);
 if(i)assert(l[i].pit<l[i-1].pit&&l[i].cost<l[i-1].cost)
}
data.presets=0;
for(let team=0;team<10;team++)for(const t of Grid.circuits)for(let mode=-1;mode<6;mode++)for(let n=-2;n<=2;n++){
 const ref=W.recommend(team,t,Engineering.circuitPack(t),'dry',null,mode);
 const x=W.tune(ref,Object.fromEntries(Object.keys(W.steps).map(k=>[k,n])));
 for(let [k,,,a,b]of Engineering.ranges)assert(x[k]>=a&&x[k]<=b,k);
 assert(Math.abs(x.fw-ref.fw)<=2&&x.fuelOffset===n);data.presets++
}
for(const preset of [0,1,2,3])for(const [key]of D.fields){
 const p=D.profile(preset),custom=D.profile(4,{...p,[key]:!p[key]}),after=D.profile(4,JSON.parse(JSON.stringify(custom)));
 assert.deepEqual(after,custom);for(let [k]of D.fields)if(k!==key)assert.equal(p[k],after[k])
}
assert(D.fields.every(([k])=>!D.profile(3)[k]));
const g=fresh();g.works.teams[2].paint='#fadb36';g.works.teams[4].paint='#cc00bb';
const u=SaveCodec.decode(SaveCodec.encode(g));u.champ=true;u.rep=100;
assert(C.next(u,4));assert.equal(W.home(u).paint,'#cc00bb');assert.equal(u.works.teams[2].paint,'#fadb36');data.transfer={from:2,to:u.team,season:u.year};
g.preferences={t2:{mode:-1,offsets:{fw:1,bias:-1,psiR:2,fuel:-1}}};
for(let round of [5,13,21]){
 g.round=round;C.weekend(g,round===21?'wet':'dry');
 const r=W.recommend(g.team,C.circuit(g),g.week.setup,g.week.sky,null,-1);
 assert.equal(g.week.tune.fw,r.fw+1);assert.equal(g.week.tune.fuelOffset,-1);
 assert.equal(g.week.tune.bias,r.bias-1);assert.deepEqual(SaveCodec.decode(SaveCodec.encode(g)).preferences,g.preferences);
 const s=R.create(C.options(g,'race'));assert.equal(s.me.cfg.fw,r.fw+1)
}
const states=[g,u];for(let t=0;t<80;t++){
 const g=states[t%2],v={page:'garage',bayTeam:g.team,g,reference:W.map(),editWorks:g.works,slot:0,slots:[g],pref:{}};
 assert(BayUI.editor(v).includes('bayCanvas')&&UI.menu(v).includes('bayCanvas'))
}
function track(v=45,preset=1){
 const g=fresh(),o=C.options(g,'time');D.apply(o,D.profile(preset));
 const s=R.create(o),c=s.me;s.lights=0;
 const p={...s.t.at(0),bend:0,bank:0,slope:0,dx:1,dz:0,texture:0,kerb:false,half:70,wall:110,line:0,limit:25,safe:25,cap:25,zone:-1};
 s.t={...s.t,at:()=>p,length:50000};s.windX=s.windZ=0;c.v=v;c.x=c.d=0;VehicleDynamics.init(s,c);
 return {s,c,p}
}
function bend(preset,auto=false){
 const {s,c,p}=track(45,preset);p.bend=.01;p.line=3;
 let angle=0,brake=0;
 for(let k=0;k<120;k++){
  R.step(s,1/120,{gas:true,auto,pace:1});angle=Math.max(angle,Math.abs(c.roadAngle));brake=Math.max(brake,c.brake)
 }
 return {preset,auto,angle:r(angle*180/Math.PI),brake:r(brake),x:r(c.x),kmh:r(c.v*3.6)}
}
data.bends=[bend(0),bend(1),bend(2),bend(3),bend(1,true)];
// v9: EASY may slow for an over-speed corner, but never changes the wheel without input.
assert.equal(data.bends[0].angle,0);assert(data.bends[0].brake>.25);
for(const a of data.bends.slice(1,4)){assert.equal(a.angle,0);assert.equal(a.brake,0);assert(a.x< -6)}
assert(data.bends.at(-1).angle>0);
function mixed(hz){
 const {s,c}=track(44);const a=c.wheels[0];c.body.totalLoad=8800;c.wearRate=0;c.throttle=0;c.steer=.33;
 Object.assign(a,{load:2200,camber:-2.8,travel:0,grip:1,trackTemp:37,water:0,demand:-2600,wear:0,slip:0,angle:0});
 let y=0,x=0;
 for(let i=0;i<hz/2;i++){TirePhysics.forces(s,c,a,1/hz,i<hz/4?13000:-8200,false);x+=a.fx/hz;y+=a.fy/hz}
 return {hz,impulseX:r(x),impulseY:r(y)}
}
data.tires=[120,240,480,960].map(mixed);
function stop(hz){
 const {s,c,p}=track(300/3.6);let distance=0;
 for(let i=0;i<3*hz&&c.v>100/3.6;i++){
  const a=c.v;c.brake=1;c.throttle=0;VehicleDynamics.tick(s,c,1/hz,p,0,false,0,true,false);
  const f=c.v<100/3.6?(a-100/3.6)/(a-c.v):1;distance+=f*(a+(c.v-a)*f*.5)/hz;
  c.d=distance;s.time+=1/hz
 }
 assert(c.v<=100/3.6);return {hz,distance:r(distance)}
}
data.stops=[60,120,240,480,960].map(stop);
function wheelMeet(closing){
 const s=R.create(C.options(fresh(),'race')),a=s.me,b=s.cars.find(c=>c!==a);s.cars=[a,b];s.lights=0;
 Object.assign(a,{d:110,prevD:109.65,x:2,prevX:2.055,v:45,lateral:-4.421,cool:0});
 Object.assign(b,{d:113.6,prevD:113.25,x:0,prevX:0,v:45-closing,lateral:0,cool:0});
 CollisionSystem.contact(s);assert.equal(a.lastHit.material,'rubber');
 return {closing,vertical:a.airborne.v,omega:a.airborne.omega,damage:a.damage}
}
data.meets=[-27,0,27].map(wheelMeet);
assert(!data.meets[0].vertical&&!data.meets[1].vertical&&data.meets[2].vertical>0);
console.log(JSON.stringify(data));fs.writeFileSync(__dirname+'/results/works.json',JSON.stringify(data,null,2));
