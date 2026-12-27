// APEX SHIFT • 2023 race control
"use strict";
if(typeof require==='function'&&typeof document==='undefined'&&!globalThis.Sessions)for(const f of ['weekend','trackside','notebook','team'])require('./'+f+'.js');
if(typeof require==='function'&&typeof document==='undefined'&&!globalThis.Sport)require('./sport.js');
globalThis.Racing=(function(){
 const {course,clamp,mix,wrap,seeded,tires,spec}=Grid;
 const field=mode=>mode==='race'||mode==='sprint';
 const order=(a,b)=>a.dsq-b.dsq||a.out-b.out||(a.finish&&b.finish?b.completed-a.completed||a.finish-b.finish:b.d-a.d);
 const approach=(x,to,n)=>x+clamp(to-x,-n,n);
 const delta=(a,b,L)=>{let x=a-b;return Math.abs(x)<L*.5?x:x-Math.round(x/L)*L};
 const weatherAt=(sky,p)=>sky==='wet'?1:sky==='rain'?clamp((p-.34)*6,0,.82):sky==='drying'?clamp(.82-(p-.32)*6,0,.82):0;
 const gear=v=>v<22?1:v<32?2:v<42?3:v<51?4:v<62?5:v<73?6:v<85?7:8;
 const usesTwo=c=>!!(c.used&24)||!!(c.used&(c.used-1));
 const legal=(s,c)=>!s.requireTwo||usesTwo(c);
 const stintLimit=(t,mode,n)=>t.code==='QAT'&&mode==='race'&&n===t.laps?18:Infinity;
 const isLong=(t,n)=>n>=Math.ceil(t.laps*.2);
 function newCar(driver,i,opts,rand,t){
  const flying=!field(opts.mode),me=driver.id==='me',race=opts.mode==='race';
  const d=flying?0:t.offset-i*8;
  const level=driver.parts||[0,0,0,0],ai=opts.ai??1;
  const stat=(driver.skill*.45+driver.power*.55-86);
  const pace=1+stat*.0019+(me?0:(rand()-.5)*.009);
  const wet=weatherAt(opts.sky,0)>.5;
  const tire=me?opts.tire:wet?opts.sky==='wet'?4:3:(!race?rand()<.72?1:0:rand()<.16?0:rand()<.74?1:2);
  const setup=me?opts.setup||0:0;
  const fuel=flying?4:Math.min(110,2.7+1.89*opts.laps*t.length/5412);
  return {...driver,player:me,pace,start:i+1,rank:i+1,d,v:flying?Math.min(82,t.at(0).limit):0,
    x:flying?0:i%2?2.65:-2.65,lateral:0,steer:0,tire,tread:1,ers:flying?100:93,boost:false,drs:false,canDRS:false,
    used:1<<tire,stint:0,invalid:false,completed:0,dsq:0,dispensed:0,harvested:0,eligible:0,cut:0,
    fuel,startFuel:fuel,setup,wake:0,load:0,drag:0,air:t.air,boxAt:-1,
    brake:0,throttle:0,damage:0,penalty:0,off:0,warnings:0,hot:0,canBox:true,
    lap:1,lapStart:0,splits:[],last:0,best:0,sector:0,sectorT:0,sectorTimes:[],pit:0,pitClock:0,pitTire:-1,stops:0,
    finish:0,out:0,cool:0,flash:0,clock:0,awake:me?0:.09+rand()*.24,
    engine:(1+level[0]*.005)*(driver.engineLoss??1),grip:1+level[1]*.004,durability:level[2],hybrid:level[3],noise:rand()*6,side:i%2?1:-1};
 }
 function create(opts){
  const t=course(opts.track),race=field(opts.mode),rand=seeded(opts.seed??21);
  const roster=race||opts.timed?opts.grid:opts.grid.filter(d=>d.id==='me');
  const cars=roster.map((d,i)=>newCar(d,i,opts,rand,t)),me=cars.find(c=>c.player);
  const s={t,opts,race,rand,cars,me,time:0,lights:race?4.6+rand()*1.4:1.45,wet:weatherAt(opts.sky,0),events:[],sorted:cars.slice(),winner:null,
   flag:'green',flagTime:0,lastIncident:-10,laps:race?opts.laps:1,done:false,fastest:null,collisions:0,notify:null,pitTarget:opts.nextTire??2,
   detectors:t.drs.map(()=>-1000),requireTwo:opts.mode==='race'&&opts.laps>=5,
   maxStint:stintLimit(t,opts.mode,opts.laps),timeLimit:opts.mode==='sprint'?3600:7200,lastLap:0};
  s.debris=[];TrackSurface.build(s);
  if(opts.drill&&opts.mode==='time'){
   me.d=opts.drill-208;const start=t.at(me.d);
   me.v=Math.min(69,start.safe||start.limit)*(s.wet>.5?.79:1);
   me.sector=t.sectors.filter(v=>v<=me.d).length;
   s.segment={min:me.v,end:Math.min(opts.drill+193,t.length-1)}
  }
  for(const c of cars)VehicleDynamics.init(s,c);
  Officials.init(s);
  Radar.init(s);Comms.init(s);StartGrid.init(s);Notebook.init(s);
  if(opts.timed)Sessions.init(s);
  if(opts.scenario!=null)Sport.initialize(s);
  s.vision={};s.night=+(s.t.scene==='night');
  if(s.requireTwo&&opts.autoPit!==false)me.plan=opts.boxLap||Math.floor(s.laps*.44);
  return s;
 }
 function tell(s,text,kind='info',dur=3){
  if(s.silent)return;
  const priority=/실격|검정|적기|위험|방벽|사고|충돌/.test(text)?8:/세이프티|VSC|황기|재출발/.test(text)?7:kind==='warn'?6:kind==='pit'?4:kind==='good'?1:2;
  if(!s.notify||s.notify.until<=s.time||priority>=(s.notify.priority||0))s.notify={text,kind,priority,until:s.time+dur};
  if(s.events[0]?.text===text)s.events.shift();
  s.events.unshift({text,time:s.time});if(s.events.length>12)s.events.pop();
 }
 function pitOrder(s,tire){
  const c=s.me;
  if(!s.race||c.pit||c.finish||c.out||c.lap>=s.laps)return;
  if(c.pitTire<0)Notebook.save(s,'피트 요청');
  if(c.pitTire>=0){c.pitTire=-1;c.boxAt=c.lap;c.plan=0;tell(s,'피트 요청 취소 · 현재 타이어 유지');return}
  c.pitTire=tire;c.plan=0;tell(s,`BOX · 이번 랩 종료 시 ${tires[tire][1]} 장착`,'pit');
 }
 function checkPit(s,c,progress){
  if(!s.race||c.finish||c.out||c.pit||c.d<0)return;
  const L=s.t.length,loc=c.d-(c.lap-1)*L,remain=s.laps-c.lap;
  if(!remain||s.winner||s.lastLap&&c.lap>=s.lastLap)return;
  if(c.service.length&&c.pitTire<0&&(s.flag==='green'||c.service[0].lines>1))c.pitTire=c.tire;
  const managed=!c.player||s.opts.autoPit;
  if(loc>L*.49&&c.plan&&c.lap>=c.plan&&c.pitTire<0){
   c.pitTire=s.pitTarget;c.plan=0;
   tell(s,'피트 예정 · '+tires[s.pitTarget][1]+' 장착 / P로 취소','pit',4);
  }
  if(loc>L*.49&&managed&&c.pitTire<0&&c.boxAt!==c.lap){
   if(c.radarLap!==c.lap||s.time-(c.radarAt||0)>5){c.radarLap=c.lap;c.radarAt=s.time;c.rainChoice=Radar.tyre(s,c)}
    let rain=c.rainChoice>=3,change=(rain!==(c.tire>=3)||rain&&c.rainChoice!==c.tire)&&remain>=2;
   const required=c.lap-c.stint+(c.tyreLog?.at(-1)?.age||0)>=s.maxStint||(!legal(s,c)&&remain===1);
   const need=c.tread<.16&&remain>1;
   const strategy=!c.player&&s.requireTwo&&!c.stops&&c.tire<3&&c.lap>=Math.round(s.laps*([.31,.445,.59][c.tire]+.028*Math.sin(c.noise)));
   if(change||required||need||strategy){
    c.pitTire=rain?c.rainChoice:remain<.27*s.laps&&c.tire!==0?0:c.tire===2?1:2;
    if(c.player){c.plan=0;s.pitTarget=c.pitTire;tell(s,'전략 변경 · '+tires[c.pitTire][1]+' 교체 예정 / P 취소','pit',3.2)}
   }
  }
  if(c.player&&loc>L-600&&loc<L-210&&c.pitTire<0&&c.boxWarn!==c.lap&&(c.lap-c.stint+(c.tyreLog?.at(-1)?.age||0)>=s.maxStint||(!legal(s,c)&&remain===1))){
   c.boxWarn=c.lap;tell(s,'실격 주의 · P로 이번 랩에 타이어를 교체해','warn',5);
  }
  // A late request after passing the service road belongs to the next lap.
  if(c.pitTire>=0&&loc>=L-196&&loc<=L-180){
   if(c.unlimited&&c.v>s.t.pitLimit/3.6+.25)Officials.issue(s,c,'피트 과속',c.v>s.t.pitLimit/3.6+5?10:5);
   if(c.player){const v=Strategy.predict(s,c);s.forecast={rank:v.rank,loss:v.loss,traffic:v.traffic,flag:s.flag,time:s.time,entry:c.d,stack:c.stack||0,road:Strategy.pace(s,c)}}
   c.pit=1;c.pitEnd=c.lap*L+150;c.eligible=0;c.drs=false;c.boost=false;
   c.boxD=c.lap*L+PitLane.stall(s.t,c.team);c.boxEntry=c.x;c.boxEntryD=c.d;
   c.boxPass=c.service[0]?.kind==='DT';c.boxQueue=false;
   if(c.player)tell(s,'피트 레인 · '+s.t.pitLimit+' km/h 자동 제한','pit');
  }
 }
 // Every detection crossing is timed once, independently of the track distance to the car in front.
 function detect(s,c,old,dt){
  if(!s.race||c.pit||c.d<=old)return;
  const base=(c.lap-1)*s.t.length;
  for(let j=0;j<s.t.drs.length;j++){
   const mark=base+s.t.drs[j][0];
   if(old>=mark||c.d<mark)continue;
   const stamp=s.time-dt*(c.d-mark)/(c.d-old),gap=stamp-s.detectors[j],bit=1<<j;
   c.eligible=gap>=0&&gap<1?c.eligible|bit:c.eligible&~bit;
   c.cut&=~bit;s.detectors[j]=Math.max(stamp,s.detectors[j]);
  }
 }
 function herePit(s,c){return s.t.at(c.d).half-1.25}
 function drive(s,c,dt,input){
  const {t,opts}=s,L=t.length,me=c.player,auto=!me||input.auto||c.reserve||c.finish||c.pit,loc=wrap(c.d,L);
  c.prevD=c.d;c.prevX=c.x;c.prevV=c.v;
  if(c.out||c.finish)return;
  if(s.time<c.awake)return;
  if(c.pitStart&&c.d<s.t.offset+10){
   const last=s.cars.filter(a=>!a.pitStart&&!a.out).every(a=>a.d>=s.t.offset+6);
   if(!last&&s.time<22){c.v=0;return}
   c.pitStart=false;c.x=herePit(s,c);c.cool=1;
  }
  c.cool=Math.max(0,c.cool-dt);c.flash=Math.max(0,c.flash-dt);
  const here=t.at(c.d),onPit=c.pit>0;
  let line=here.line,gap=1e4,front=null;
  if((s.race||s.session)&&!onPit){
   for(let k=0;k<s.cars.length;k++){
    const b=s.cars[k];if(b===c||b.pit||b.out||b.finish||b.run==='garage'||b.run==='queue')continue;
    const dist=delta(b.d,c.d,L);
    if(dist>0&&dist<gap){front=b;gap=dist}
   }
  }
  const slip=front&&gap<80?clamp(front.v/Math.max(c.v,14),0,1)*clamp(1-gap/80,0,1)*clamp(1-Math.abs(c.x-front.x)/5,0,1):0;
  const rubber=tires[c.tire][3];
  const water=c.moist=s.skyState?.path?clamp((c.wheels[0].water+c.wheels[1].water)/3.3,0,1):s.wet;
  const rainCost=c.tire===4?.165*(1-water):c.tire===3?.09*(1-water)+.35*Math.max(0,water-.82):.3*water;
  if(s.session&&gap<18&&c.run==='fly')Sessions.mark(c,'교통');
  if(me&&gap<24&&front&&c.v<front.v+1.5&&!onPit)c.traffic=(c.traffic||0)+dt;
  const straight=Math.abs(here.bend)<.0028&&Math.abs(t.at(c.d+42).bend)<.0055;
  const bit=1<<here.zone;
  if(auto){c.manualGear=false;c.clutchHeld=false;c.driveMode=null}
  else if(opts.controls){opts.manualDRS=!opts.controls.drs;opts.clutch=!opts.controls.clutch}
  if(!s.race&&here.zone<0)c.cut=0;
  c.canDRS=here.zone>=0&&!(c.cut&bit)&&!onPit&&water<.23&&s.flag==='green'&&(!s.race||c.lap>=c.drsFrom&&!!(bit&c.eligible));
  c.drs=c.canDRS&&c.brake<=.01&&(!me||auto||!opts.manualDRS||!!c.drsRequest);
  if(!c.canDRS)c.drsRequest=false;
  if(c.health.drs<=.42)c.drs=c.canDRS=false;
  const mass=spec.dryMass+c.fuel;
  const aeroGrip=1+clamp((c.load/(mass*9.81)-.0004*c.v*c.v)*.115,-.16,.1);
  const grip=(rubber-rainCost-(1-c.tread)**2*.048-Math.max(0,.16-c.tread)*.6-.027*(2-c.health.wingL-c.health.wingR))*c.grip*aeroGrip*(1-c.fuel*.00032);
  let maxV=(94.3+4.7*c.drs+slip*3+9*(1-c.air))*c.pace*c.engine;
  // Convert the friction reserve into speed once. Keep straight-line power and rev limits unchanged.
  const waterLoss=1-clamp((c.wheels[0].hydro+c.wheels[1].hydro)*.14,0,.17);
  const horizon=t.at(c.d+clamp(c.v*.105,3,10));
  const limit=Math.min(here.safe??here.limit,horizon.safe??horizon.limit);
  const cold=clamp((TirePhysics.compounds[c.tire][0]-c.wheels[0].surface-28)*.0037,0,.17);
  const basicTarget=Math.min(102,limit*c.pace*grip*waterLoss*(1-cold)*(1-.03*water));
  const target=VehicleDynamics.wetTarget(s,c,basicTarget,water);
  c.margin=clamp(1-Math.abs(c.body.ay)/(Math.max(8,c.body.totalLoad/mass*2.05)),0,1);
  c.target=target;c.line=line;
  let gas=0,brake=0,steer=0,boost=false;
  let outOfWay=false,want=0;
  let pitMetric=1,approachCap=Infinity;
  if(onPit){
   pitMetric=PitLane.tick(s,c,dt,here)||1;
  }else{
   if(auto){
    let aim=Math.min(maxV,target)*(me?(.992+((input.pace??1)-1)*.012):.991+Math.sin(s.time*.6+c.noise)*.006);
    const focus=t.at(c.d+clamp(c.v*.31,7,22));
    line=clamp(mix(line,focus.line,.72)*.82,1.48-here.half,here.half-1.48);
    if(!me)aim*=[.951,.978,.993,1][opts.ai??1]??.993;
    if(s.flag==='vsc')aim=Math.min(aim,42);
   if(c.pitTire>=0&&loc>L-400&&c.d>0){
    aim=Math.min(aim,Math.sqrt((t.pitLimit/3.6)**2+Math.max(0,L-202-loc)*35));
    if(loc<L-180)line=mix(line,here.half-1.45,clamp((loc-L+302)/90,0,1));
   }
   // A queued car has already left normal race traffic, so "front" above
   // cannot see it. Reserve space on the converging pit approach as well.
   if(c.pitTire>=0&&loc>L-490&&loc<=L-190){
    for(const b of s.cars){
     if(b===c||b.out||b.finish||!b.pit&&b.pitTire<0)continue;
     const gap=delta(b.d,c.d,L);
     if(gap>0&&gap<64){
      aim=Math.min(aim,Math.sqrt(b.v*b.v+24*Math.max(0,gap-10)));
      approachCap=Math.min(approachCap,Math.max(0,b.v+(gap-8.3)*1.4),Math.max(0,(gap-6.9)/dt));
     }
    }
   }
    if(c.d<t.offset+45&&s.race)line=c.start%2?-2.45:2.45;
    if(front&&gap<Math.max(30,(c.v*c.v-front.v*front.v)/44+15)&&c.v-front.v>11&&Math.abs(c.x-front.x)<2.4){
     line=clamp(front.x+(front.x>0?-3.45:3.45),-here.half+.85,here.half-.85);
     aim=Math.min(aim,Math.sqrt(front.v*front.v+Math.max(0,gap-7)*40));
    }
    if(front&&gap<30){
     let side=c.side;
     if(Math.abs(front.x)>2.2)side=front.x>0?-1:1;
     if(gap<15&&Math.abs(front.x-c.x)>2.1)side=c.x<front.x?-1:1;
     if(gap<22&&c.v>=front.v-2){
      const pass=clamp(front.x+side*3.25,-t.width+1.8,t.width-1.8);
      line=mix(line,pass,clamp((26-gap)/12,0,1));
      if(gap<9&&Math.abs(front.x-c.x)<2.05)aim=Math.min(aim,front.v+Math.max(-4,gap-7));
     }
    }
    if(s.race)[line,aim]=Duel.steer(s,c,front,gap,here,line,aim,dt);
    if(!me&&s.race)[line,aim]=Sport.judgment(s,c,here,front,gap,line,aim,dt);
    if(c.pitTire>=0&&c.d>0&&loc>L-428){
     const fraction=clamp((loc-(L-428))/131,0,1);
     line=mix(line,here.half-1.22,fraction);
    }else if(front&&front.pitTire>=0&&loc>L-440&&gap<110){
     line=Math.min(-1.2,line)
    }
    if(s.session){
     aim*=c.run==='out'?.94:c.run==='cool'||c.run==='in'?.75:c.goal===3?.962:c.goal===2?.978:1;
     if(gap<14&&front&&Math.abs(front.x-c.x)<2.25)aim=Math.min(aim,Math.max(6,front.v+(gap-8)*.45));
    }
    if(s.race)for(let b of s.cars){
     if(b===c||b.pit||b.out||b.finish)continue;
     if(Math.abs(delta(b.d,c.d,L))<8.6&&Math.abs(c.x-b.x)<3.45){
      const side=c.x>b.x?1:-1;
      line=clamp(b.x+side*2.89,-here.half+1.25,here.half-1.25);
      outOfWay=true;
     }
    }
    // Lapping traffic yields a lane. The pace guard remains identical for manual drivers.
    if(c.local==='blue'&&c.v>10)line=clamp(line+3.1,-here.half+1.25,here.half-1.25);
    if(s.order)[line,aim]=Orders.lane(s,c,here,line,aim);
    if(s.race&&front&&gap<52){
     const dx=Math.abs(c.x-front.x),closing=c.v-front.v;
     if(dx<2.55&&gap<12+Math.max(0,closing)*.7){
      aim=Math.min(aim,Math.max(3,front.v+(gap-8.4)*.61));
      if(gap<10&&Math.abs(front.x)>1.45)line=clamp(-Math.sign(front.x)*2.8,-here.half+1.3,here.half-1.3);
     }
     if(gap<12&&dx>=2.3&&Math.sign(line-front.x)!==Math.sign(c.x-front.x))line=c.x;
    }
    const exit=t.at(c.d+Math.max(8,c.v*.24)).limit>here.limit;
    const feed=exit?.58+.36*c.margin:.4;
    if(front&&gap<108){
     const closing=c.v-front.v,clear=Math.abs(front.x-c.x);
     const stop=(c.v*c.v-front.v*front.v)/Math.max(21,46-20*water);
     if(closing>1.2&&clear<2.58&&gap<stop+9+closing*.41){
      aim=Math.min(aim,Math.max(front.v-1,Math.sqrt(front.v**2+Math.max(0,gap-9)*28)));
      if(gap>12&&front.pitTire>=0&&loc>L-430)line=Math.min(-1.4,line)
     }
    }
    // A car on the other line can become the first obstacle while we move across under braking.
    // Check every faster closing pair, including a second car obscured by the overtaking car.
    if(s.race&&c.v>24&&s.flag==='green'&&(!c.player||input.auto)){
     for(const b of s.cars){
      if(b===c||b.pit||b.out||b.finish||c.v-b.v<7.5)continue;
      const dz=delta(b.d,c.d,L);
      if(dz<3||dz>96)continue;
      const closing=c.v-b.v,tau=clamp((dz-5.5)/closing,.04,.92);
      const sep=c.x-b.x;
      if(Math.abs(sep)>5.7)continue;
      const predicted=sep+clamp((c.lateral-b.lateral)*tau,-4.9,4.9);
      const cross=sep*predicted<=0||sep*(line-b.x)<0;
      if(!cross&&Math.min(Math.abs(predicted),Math.abs(sep),Math.abs(line-b.x))>2.38)continue;
      if(dz>9+closing*.32+(c.v*c.v-b.v*b.v)/Math.max(22,59-20*water))continue;
      aim=Math.min(aim,b.v+Math.max(0,dz-9)*.33);
      if(Math.abs(sep)>1.58&&dz<10+closing*.91){
       line=clamp(b.x+Math.sign(sep)*2.94,1.25-here.half,here.half-1.25)
      }
     }
    }
    gas=clamp((aim-c.v)*.72+feed,0,1);
    brake=clamp((c.v-aim)*.52,0,1);
    boost=straight&&gas>.5&&c.v>28&&c.ers>12&&((me&&input.boost)||!me||input.pace===2||gap<34||input.pace===1);
    want=clamp((line-c.x)*(outOfWay?4.4:2.7),-7.4,7.4);
    steer=clamp(want/8+here.bend*8,-1,1);
   }else{
    ({gas,brake,steer,boost,want}=DriverInput.update(s,c,input,dt,here,target,line,straight));
   }
   if(s.handover&&me&&!auto){
    const h=s.handover,p=clamp((s.time-h.t)/.72,0,1);
    gas=mix(h.g,gas,p);brake=mix(h.b,brake,p);steer=clamp(steer+(h.roadAngle||0)/Math.max(.053,.038+.5/(1+(c.v/20)**2))*(1-p),-1,1);
    if(p>=1)s.handover=null;
   }
   if(auto&&s.session&&c.goal===2&&c.v>53&&t.at(c.d+65).limit<c.v)gas*=.24;
   if(auto&&s.session&&c.goal===3)gas*=.88;
   if(c.duel?.choice==='회복'&&gap<40)boost=false;
   if(me&&s.order?.yield===c.id&&s.order.safe&&gas<.97)gas*=.78;
   gas=StartGrid.engage(s,c,input,dt,gas);
   const paceCap=Officials.observe(s,c,dt,here,front,gap);
   if(c.v>=paceCap-1.2){gas=0;brake=Math.max(brake,clamp((c.v-paceCap)*.37,0,1));boost=false}
   else if(paceCap<80){gas=Math.min(.54,gas);boost=false}
   if(c.airborne.y>.125){gas=brake=0;boost=false}
   if(brake>.01){gas=0;if(c.drs){c.drs=false;c.drsRequest=false;c.cut|=bit}}
   // Lift and coast against a projected finish reserve. A manually under-fuelled car can still run dry.
   const km=Math.max(.05,(s.laps*L-c.d)/1000);
   c.fuelMap=s.race?clamp((c.fuel-.91)/km*2.78,.54,1):1;
   if(s.race&&gas>0){
    const tight=clamp((.388-(c.fuel-.91)/km)*6,0,1);
    if(auto&&c.v>44&&t.at(c.d+57*tight).limit<c.v-1)gas*=1-tight;
    gas*=c.fuelMap;
   }
   if(me&&c.fuelMap<.76&&!c.lowWarning){c.lowWarning=true;tell(s,'연료 부족 · 자동 절약 모드','warn')}
   if(!auto)c.steer=steer;
   c.throttle=gas;c.brake=brake;
   const f0=c.fuel;
   VehicleDynamics.tick(s,c,dt,here,slip,boost,want,auto||opts.assist===2,!!input.result);
   c.v=Math.min(c.v,approachCap);
   if(s.flag==='sc'||s.flag==='vsc'){c.neutralFuel+=f0-c.fuel;c.neutralDist+=c.v*dt}
   else{c.greenFuel+=f0-c.fuel;c.greenDist+=c.v*dt}
   c.off=Math.max(0,Math.abs(c.x)-here.half);
   Officials.limits(s,c,dt);
   const pitDivider=c.x>0&&(here.d>=L-180||here.d<=30)||t.code==='UAE'&&(c.x>0?loc>=156&&loc<231:loc>=354&&loc<444);
   if(CollisionSystem.wall(s,c,(pitDivider?here.half+.59:here.wall)-1.02)){
    if(me)tell(s,'방벽 접촉 · 차량 상태 확인','warn');
    if(s.session)Sessions.caution(s,c,c.out?'red':c.damage>25?'double':'yellow');
   }
   if(c.out&&me)tell(s,!c.fuel?'연료 소진 · 리타이어':'차량 손상 한계 · 리타이어','warn');
  }
  if(auto){c.steer=mix(c.steer,steer,1-Math.exp(-dt*12));c.brake=brake;c.throttle=gas;
   if(me&&c.input){c.input.gas=gas;c.input.brake=brake;c.input.rack=0}
  }
  const radiusBonus=clamp(c.x*here.bend*.44,-.038,.038);
  const old=c.d;
  c.d+=c.v*dt*(onPit?1/pitMetric:1+radiusBonus)*(c.body.spinRate?.28:1);
  StartGrid.log(s,c);if(s.session)return;
  if(s.segment){Sport.sample(s,old,dt);return}
  detect(s,c,old,dt);
  const split=(c.lap-1)*L+t.sectors[c.sector];
  if(c.d>=split){
   const stamp=s.time-(c.d-split)/Math.max(.1,(c.d-old)/dt);
   c.sectorTimes.push(stamp-c.sectorT);c.sectorT=stamp;c.sector++;
   if(c.sector===3){
    c.completed=c.lap;Officials.lap(s,c);
    c.last=stamp-c.lapStart;c.lapStart=stamp;c.splits.push(c.last);c.sector=0;
    if(!c.invalid){
     if(!c.best||c.best>c.last)c.best=c.last;
     if(!s.fastest||s.fastest.last>c.last)s.fastest={id:c.id,code:c.code,last:c.last};
    }
    Notebook.lap(s,c,!c.invalid);c.badLap=c.invalid;c.invalid=!!c.invalidateNext;c.invalidateNext=false;c.dispensed=0;c.harvested=0;
    if(c.lap>=s.laps||s.winner||s.lastLap&&c.lap>=s.lastLap){
     
     c.finish=stamp+c.penalty;
     if(!s.winner)s.winner=c;
    }else{
     c.lap++;
     if(c.lap-c.stint+(c.tyreLog?.at(-1)?.age||0)>s.maxStint){c.dsq=2;c.out=1;return}
     if(me)tell(s,(c.lap===s.laps||c.lap===s.lastLap?'파이널 랩':'LAP '+c.lap)+' · 직전 '+fmt(c.last),'good',2.4);
    }
   }
  }
 }
 function step(s,dt,input={}){
  if(input.auto&&!s.me.finish&&!s.me.out&&(s.opts.scenario!=null||s.opts.mode==='time'))s.usedAuto=true;
  if(dt>1/120+1e-8&&!input.result){
   const n=Math.ceil(dt*120);for(let j=0;j<n;j++)step(s,dt/n,input);return
  }
  if(s.done)return;
  if(s.session){Sessions.tick(s,dt,input,drive);Comms.tick(s);Notebook.tick(s,dt,input);return}
  if(s.control.formation>0){StartGrid.formation(s,dt,input);return}
  if(s.lights>0){
   if(s.race)StartGrid.lights(s,input,dt);
   if(s.race&&input.jump&&!s.me.jumped){s.me.jumped=true;s.me.d+=1;Officials.issue(s,s.me,'부정 출발','DT')}
   s.lights=Math.max(0,s.lights-dt);return
  }
  if(s.flag!=='green'&&s.race)Neutral.update(s,dt);
  if(!Officials.director(s,dt)){if(s.debris.length)CollisionSystem.debris(s,dt);return}
  s.time+=dt;
  if(!s.lastLap&&s.race&&s.time>=s.timeLimit){
   s.lastLap=Math.min(s.laps,s.sorted[0].lap+1);tell(s,'제한 시간 경과 · 선두의 다음 랩까지','warn',6);
  }
  let progress=clamp(s.sorted[0].d/(s.laps*s.t.length),0,1),wet=weatherAt(s.opts.sky,progress);
  if(s.wet<.35&&wet>=.35)tell(s,'비가 강해지고 있어 · 인터미디엇을 준비해','pit',4);
  if(s.wet>.6&&wet<=.6)tell(s,'노면이 마르고 있어 · 슬릭 타이어를 준비해','pit',4);
  s.wet=wet;Radar.update(s);TrackSurface.update(s,dt);
  for(let c of s.cars){checkPit(s,c,progress);drive(s,c,dt,input)}
  if(s.race)CollisionSystem.contact(s);
  if(s.debris.length)CollisionSystem.debris(s,dt);
  s.sorted.sort(order);s.sorted.forEach((c,i)=>c.rank=i+1);
  if(s.race){
   if(s.opts.scenario===0&&s.time>1&&s.me.rank>1)s.me.lostP1=true;
   Orders.tick(s);Comms.tick(s)
  }
  Notebook.tick(s,dt,input);
  s.done=s.closing?s.cars.every(c=>c.finish||c.out):!!(s.me.finish||s.me.out);
 }
 function settle(s){
  if(s.settled)return s.sorted;
  if(s.session){s.done=s.settled=true;return s.sorted}
  s.silent=true;
  if(s.done&&s.race&&s.cars.some(c=>!c.finish&&!c.out)){
   s.closing=true;s.done=false;
   while(!s.done)block(s,180);
  }
  s.sorted.sort(order);s.sorted.forEach((c,i)=>c.rank=i+1);
  s.provisional=s.sorted.slice().sort((a,b)=>b.completed-a.completed||((a.finish||1e8)-a.penalty)-((b.finish||1e8)-b.penalty)).map(c=>c.id);
  Officials.inspect(s);s.done=true;s.settled=true;return s.sorted;
 }
 // Result-only fast forward uses quasi-static suspension and the same strategy and contact model.
 function block(s,seconds=90,style=1){
  s.silent=true;
  const input={auto:true,pace:style,result:true};
  const end=s.time+seconds;
  while(!s.done&&s.time<end){
   step(s,1/18,input);
   if(s.time>s.timeLimit+600)throw Error('Race did not reach the chequered flag');
  }
  return s.done;
 }
 function simulate(s,style=1){
  while(!block(s,240,style)){}
  return settle(s);
 }
 const canOffload=typeof document!=='undefined'&&document.currentScript?.src&&/^https?:$/.test(location.protocol)&&typeof Worker!=='undefined';
 function forward(s,progress,finished,error){
  const go=()=>{
   try{
    s.closing=true;s.done=s.cars.every(c=>c.out||c.finish);
    let before=performance.now();
    while(!s.done&&performance.now()-before<32)block(s,6);
    if(s.done){settle(s);finished(s);return}
    progress(s);setTimeout(go,0);
   }catch(e){error(e)}
  };
  if(canOffload&&!s.session&&!s.opts.record){
   let worker,active=true;
   function fallback(){
    if(!active)return;
    active=false;worker?.terminate();setTimeout(go,0);
   }
   try{
    worker=new Worker(new URL('accelerate.js?v=2023-12b',document.baseURI));
    worker.onerror=e=>{e.preventDefault();fallback()};
    worker.onmessageerror=fallback;
    worker.onmessage=e=>{
     if(!active)return;
     if(!e.data.result){
      progress({time:e.data.time,sorted:[{lap:e.data.lap}],t:s.t,laps:s.laps,worker:true});return
     }
     if(!restore(s,e.data.result)){fallback();return}
     active=false;worker.terminate();s.done=s.settled=s.silent=true;finished(s);
    };
    worker.postMessage({opts:s.opts,state:capture(s)});return;
   }catch{fallback();return}
  }
  setTimeout(go,12);
 }
 const copy=x=>typeof structuredClone==='function'?structuredClone(x):JSON.parse(JSON.stringify(x));
 function capture(s){
  return {extension:copy({skyState:s.skyState,night:s.night,radio:s.radio,teamLog:s.teamLog,order:s.order,session:s.session,forecast:s.forecast,pitReport:s.pitReport,
    handover:s.handover,events:s.events,lastRank:s.lastRank,lastGoal:s.lastGoal,usedAuto:s.usedAuto,orderAt:s.orderAt,orderDone:s.orderDone,flagSeen:s.flagSeen,seenRain:s.seenRain,passed:s.passed}),
   track:s.t.i,mode:s.opts.mode,laps:s.laps,seed:s.opts.seed,time:s.time,lights:s.lights,rand:s.rand.state(),
   control:copy(s.control),inspected:s.inspected||false,shortened:s.shortened||false,noResume:s.noResume||false,cars:copy(s.cars),cells:copy(s.cells),surfaceTick:s.surfaceTick,debris:copy(s.debris),
   wet:s.wet,flag:s.flag,flagTime:s.flagTime,incident:s.lastIncident,order:s.sorted.map(c=>c.id),
   fastest:s.fastest,winner:s.winner?.id,detectors:s.detectors.slice(),pitTarget:s.pitTarget,lastLap:s.lastLap,collisions:s.collisions};
 }
 function restore(s,h){
  if(!h||s.t.i!==h.track||s.opts.mode!==h.mode||s.opts.seed!==h.seed||s.laps!==h.laps||!Array.isArray(h.cars)||
   h.cars.length!==s.cars.length||h.cars.some((c,i)=>c.id!==s.cars[i].id||!Number.isFinite(c.d)||!Number.isFinite(c.v)||!tires[c.tire]||!Array.isArray(c.splits)||!Array.isArray(c.sectorTimes))||
   !Array.isArray(h.order)||new Set(h.order).size!==s.cars.length||!h.order.every(id=>s.cars.some(c=>c.id===id))||
   !Array.isArray(h.detectors)||!Number.isFinite(h.time))return false;
  for(const k of ['time','lights','wet','flag','flagTime','fastest','pitTarget','lastLap','collisions'])s[k]=h[k];
  s.detectors=h.detectors.slice();s.lastIncident=h.incident;s.rand=seeded(h.rand);
  if(h.cells?.length===s.cells.length){s.cells=copy(h.cells);s.surfaceTick=h.surfaceTick??0}
  if(h.control)s.control=copy(h.control);
  for(const k of ['inspected','shortened','noResume'])s[k]=h[k]||false;
  s.debris=copy(h.debris||[]).filter(a=>a.mass);
  if(h.extension){for(const k of ['skyState','night','radio','teamLog','order','session','forecast','pitReport','handover','events','lastRank','lastGoal','usedAuto','orderAt','orderDone','flagSeen','seenRain','passed'])if(k in h.extension)s[k]=copy(h.extension[k])}
  WeatherSystem.update(s);
  s.cars.forEach((c,i)=>{
   const defaults=c.health,src=h.cars[i];
   Object.assign(c,copy(src));
   c.crew=s.opts.facilities?.[c.team]||null;
   if(c.cfg&&!c.design?.sections)c.design=Engineering.profile(c.team,s.t,c.cfg);
   if(!src.input&&c.cfg){c.design=Engineering.profile(c.team,s.t,c.cfg);c.input={gas:c.throttle,brake:c.brake,rack:c.steer};c.roadAngle=0;
    for(const [j,w]of c.wheels.entries())w.x=(j%2?1:-1)*(j<2?c.design.tf:c.design.tr)
   }
   if(!src.launch&&h.time>0)c.launch=null; // A resumed pre-v6 car has no start telemetry.
   if(!src.design&&src.body){
    c.health={...defaults,...c.health};c.design=Engineering.profile(c.team,s.t,c.cfg);
    c.lapFuel=c.fuel;c.greenDist=Math.max(0,c.d);c.greenFuel=Math.max(0,c.startFuel-c.fuel);
    if(c.pit===2&&!c.job)c.job={...PitLane.plan(s,c),hold:0,sg:false};
   }
   if(!h.cars[i].body){VehicleDynamics.init(s,c,true);c.health.wingL=c.health.wingR=1-c.damage*.008}
  });
  s.sorted=h.order.map(id=>s.cars.find(c=>c.id===id));s.winner=s.cars.find(c=>c.id===h.winner);
  s.notify=null;s.done=false;return true;
 }
 function fmt(x){
  if(!Number.isFinite(x)||x<=0)return '—';
  const ms=Math.round(x*1000);
  const hr=Math.floor(ms/3600000),minutes=Math.floor(ms/60000)%60;
  return `${hr?hr+':'+String(minutes).padStart(2,'0'):minutes}:${(ms%60000/1000).toFixed(3).padStart(6,'0')}`;
 }
 return {stintLimit,create,step,settle,simulate,field,legal,block,forward,capture,restore,tell,pitOrder,weatherAt,fmt,delta,gear};
})();


// 2023 sporting framework. Detection distances, time windows, pace and fault weights are simulation parameters.
globalThis.Officials=(()=>{
 const {clamp}=Grid;
 const levels=['green','yellow','double','vsc','sc','red'];
 const labels={green:'GREEN',yellow:'YELLOW',double:'DOUBLE YELLOW',vsc:'VSC',sc:'SAFETY CAR',red:'RED FLAG',blue:'BLUE',white:'WHITE',bw:'BLACK / WHITE',oil:'SLIPPERY',orange:'MECHANICAL',black:'BLACK'};
 function init(s){
  s.control={at:0,history:[],pen:[],boxes:{},scEnd:0,paused:0,restarts:0,unlap:false,formation:0,seen:[],redStart:0};
  for(const c of s.cars){
   Object.assign(c,{stewards:[],lapFuel:c.fuel,fuelHistory:[],fuelAvg:0,greenLaps:0,gridNext:0,points:0,served:0,order:0,lastBrake:-10,local:'green',limitCount:0,greenFuel:0,neutralFuel:0,neutralDist:0,greenDist:0,tyreD:0,service:[],drsFrom:s.opts.mode==='sprint'?2:3});
   if(s.race){
    c.rack=(s.opts.stock||[[0,0,0],[0,0],[0,0],[0,0,0,0],[0,0,0]]).map(a=>a.length?a.slice():[0]);
    c.tyreLog=[];PitLane.mount(s,c);
   }
   if(c.banned&&s.race){c.out=1;c.v=0}
   if(c.pitStart){c.d=s.t.offset-s.cars.length*8-12;c.x=s.t.at(c.d).half+1.2;c.awake=5}
  }
 }
 function issue(s,c,reason,action=0,pts=0,detail='',other=null){
  const record={time:s.time,lap:c.lap,id:c.id,reason,action,pts,detail};
  if(!/접촉 유발|밀어냄/.test(reason))Notebook.event(s,reason,c,other,record);
  s.control.pen.unshift(record);if(s.control.pen.length>80)s.control.pen.pop();
  c.stewards.push(record);c.points+=pts;
  if(action==='DSQ'){c.dsq=3;c.out=1;c.local='black'}
  else if(typeof action==='number')c.penalty+=action;
  else if(action==='DT'||action==='SG'){
   if(c.lap>=s.laps-2)c.penalty+=action==='DT'?20:30;
   else c.service.push({kind:action,lines:0});
  }else if(action==='GRID')c.gridNext+=3;
  if(c.player)Racing.tell(s,reason+' · '+(action?(typeof action==='number'?'+'+action+'초':action):'경고 / 기록'),'warn',4);
 }
 function incident(s,c,k){
  const r=s.control,h=s.t.at(c.d),on=Math.abs(c.x)<=h.half+1,heavy=s.debris.filter(x=>x.major&&Math.abs(x.x)<h.half&&Math.abs(Racing.delta(x.d,c.d,s.t.length))<65).length;
  const type=k>=2.45&&on||heavy>=6?'red':(c.out&&on||heavy>=3||k>=1.85&&on)?'sc':k>1.08&&on?'vsc':c.out||k>.64?'double':'yellow';
  if(levels.indexOf(type)<levels.indexOf(s.flag)||s.flag===type&&s.time-s.lastIncident<4)return;
  s.flag=type;s.lastIncident=s.time;r.at=c.d;s.flagTime={yellow:6,double:10,vsc:17,sc:34,red:9}[type];
  r.history.unshift({type,time:s.time,lap:s.sorted[0].lap,d:c.d});r.history.length=Math.min(24,r.history.length);
  if(type==='red')r.redStart=s.time;
  if(['red','sc','vsc'].includes(type))Neutral.start(s);
  if(type==='sc'||type==='vsc'||type==='red'){
   r.train=s.sorted.filter(x=>!x.out&&!x.finish&&!x.pit).map(x=>x.id);
   for(const a of s.cars){a.neutralised=true;a.unlap=false;a.order=r.train.indexOf(a.id)}
   r.unlap=false;
  }
  Racing.tell(s,labels[type]+' · '+(type==='red'?'경기 중단 · 트랙 정리':type==='sc'?'대열 유지':'사고 지점 감속'),'warn',4);
 }
 function director(s,dt){
  const r=s.control;
  if(s.flag==='green')return true;
  s.flagTime-=dt;
  if(s.flag==='red'){
   r.paused+=dt;
   if(s.flagTime>0)return false;
   s.debris=[];r.restarts++;
   if(s.time+r.paused>=(s.opts.mode==='sprint'?5400:10800)||s.sorted[0].lap===s.laps){
    s.shortened=true;s.noResume=true;s.done=true;
    for(const c of s.cars)if(!c.out)c.finish=c.lapStart+c.penalty||.001;
    return false;
   }
   s.flag='sc';s.flagTime=14;Neutral.start(s);r.rescue=null;r.standing=s.wet<.35;
   if(s.wet>.68)for(const c of s.cars)if(!c.out&&!c.finish&&c.tire!==4){
    c.tire=4;c.used|=16;c.tread=1;c.stint=c.completed;c.tyreD=c.d;
    TirePhysics.mount(c);if(c.rack)PitLane.mount(s,c)
   }
   Racing.tell(s,r.standing?'재개 준비 · 스탠딩 스타트':'재개 준비 · 롤링 스타트','warn',4);
  }
  if(s.flagTime<=0){
   const was=s.flag;
   for(const c of s.cars){
    if(was==='sc'){c.drsFrom=c.lap+(s.opts.mode==='sprint'?1:2);c.eligible=0;c.unlap=false}
    c.local='green';
   }
   if(r.standing){
    const line=s.sorted[0].d;
    let n=0;
    for(const c of s.sorted)if(!c.pit&&!c.out&&!c.finish){
     const target=line-8*n;
     c.v=c.lateral=0;c.x=n%2?2.45:-2.45;
     const d=target-Math.round((target-c.d)/s.t.length)*s.t.length;
     if(Math.floor(d/s.t.length)===Math.floor(c.d/s.t.length)&&Math.abs(d-c.d)<240)c.d=d;
     n++;
    }
    r.standing=false;s.lights=4.8;
   }
   s.flag='green';s.flagTime=0;Racing.tell(s,was==='sc'?'SC 복귀 · 계측선 통과 후 추월':'GREEN · 레이스 재개','good');
  }
  return true;
 }
 function contact(s,back,lead,along,speed,d){
  const overlap=clamp(1-d/4.9,0,1),closing=Math.max(0,back.prevV-lead.prevV),late=Number.isFinite(back.brakeD)&&Number.isFinite(back.lastBrake)&&s.time-back.lastBrake>.58&&back.prevV>back.target+2;
  const forcing=(a,b)=>Math.sign(b.prevX-a.prevX)*a.lateral>2.75&&Math.abs(b.prevX)>s.t.at(b.d).half-2;
  const blame=forcing(lead,back)?lead:forcing(back,lead)?back:along&&closing>5&&overlap<.45&&(late||back.throttle>.5||closing>14)?back:null;
  const info='중첩 '+Math.round(100*overlap)+'% · 접근 '+closing.toFixed(1)+' m/s · '+(late?'지연 제동':Number.isFinite(back.brakeD)?'경로 검토':'제동 시작 확인 불가');
  if(blame&&s.time-(blame.judged??-8)<4)return;
  Notebook.event(s,'접촉',back,lead,{detail:info,action:blame?speed>21?'DT':speed>10?10:5:0,id:blame?.id||'',reason:blame?(along?'접촉 유발':'트랙 밖으로 밀어냄'):'레이싱 인시던트'});
  if(!blame){s.control.pen.unshift({time:s.time,id:back.id,reason:'레이싱 인시던트',action:0,detail:info});s.control.pen.length=Math.min(80,s.control.pen.length);return}
  blame.judged=s.time;
  (blame===back?lead:back).victimAt=s.time;
  issue(s,blame,along?'접촉 유발':'트랙 밖으로 밀어냄',speed>21?'DT':speed>10?10:5,speed>12?2:1,info);
 }
 function observe(s,c,dt,here,front,gap){
  if(c.brake>.32&&!c.wasBraking){c.lastBrake=s.time;c.brakeD=c.d}c.wasBraking=c.brake>.32;
  const r=s.control,dist=Racing.delta(r.at,c.d,s.t.length),zone=dist<195&&dist>-26;
  const behind=s.race&&s.cars.find(v=>v!==c&&!v.pit&&!v.out&&c.d+s.t.length-v.d>0&&c.d+s.t.length-v.d<Math.max(12,v.v*1.2));
  const dangerous=!c.health.rear||c.wheels.some(w=>w.arm<.21||w.puncture);
  c.local=c.dsq?'black':dangerous?'orange':s.flag!=='green'&&(zone||['sc','vsc','red'].includes(s.flag))?s.flag:
   behind?'blue':front&&gap<110&&front.v<17&&s.time>12?'white':zone&&s.debris.some(a=>a.major)?'oil':c.warnings%5===3?'bw':'green';
  if(behind&&!c.pit&&s.flag==='green'){
   c.blue=(c.blue||0)+dt;if(c.blue>8){issue(s,c,'청색기 불이행',5,1);c.blue=0}
  }else c.blue=0;
  if(dangerous&&c.lap<s.laps&&c.pitTire<0){c.pitTire=c.tire;c.wingJob=1}
  // A change of direction only concerns defence against an actual pursuing car.
  if(s.race&&s.flag==='green'&&!c.pit&&Math.abs(c.lateral)>4.5&&Math.abs(here.bend)<.0015&&
     Math.abs(s.t.at(c.d+58).bend)<.0025&&(!front||gap>15)&&!c.off&&!c.brake){
   const rear=s.cars.find(a=>a!==c&&!a.pit&&!a.out&&!a.finish&&c.d-a.d>1&&c.d-a.d<24&&a.v>c.v-1&&Math.abs(a.x-c.x)<2.3);
   if(rear){
    const side=Math.sign(c.lateral);
    if(c.defId!==rear.id||s.time-c.defAt>1.1){c.defSide=side;c.defX=c.x;c.defChanges=0}
    if(side!==c.defSide&&Math.abs(c.x-c.defX)>1.1){
     c.defChanges++;c.defSide=side;c.defX=c.x;
     if(c.defChanges>=2&&s.time-(c.defPen??-11)>10){
      issue(s,c,'반복 진로 변경',5,1,rear.code+' 후방 '+(c.d-rear.d).toFixed(1)+'m · 직선에서 재차 진로 차단',rear);c.defPen=s.time;
     }
    }
    c.defId=rear.id;c.defAt=s.time;
   }
  }
  const neutral=['sc','vsc'].includes(s.flag)||c.holdLine>c.d;
  if(s.flag==='sc'&&s.wet>.68&&s.control.restarts&&c.tire!==4&&!c.wetOffence){c.wetOffence=true;issue(s,c,'우천 재출발 웨트 미장착','SG')}
  let cap=neutral&&!c.holdLine?(s.flag==='sc'?(c.unlap?53:34):Math.min(52,here.limit*.72)):zone&&s.flag==='double'?Math.min(39,here.limit*.65):zone&&s.flag==='yellow'?here.limit*.83:110;
  if(c.local==='blue')cap=Math.min(cap,here.limit*.86);
  if(front&&!front.pit&&!c.unlap&&(neutral||zone&&['yellow','double'].includes(s.flag))){
   if(gap<50)cap=Math.min(cap,Math.max(3,front.v+.42*(gap-10)));
   c.noPass={id:front.id,t:s.time,lap:front.lap};
  }
  if(c.noPass&&s.time-c.noPass.t<.6&&(s.flag!=='green'||c.holdLine>c.d)&&!c.unlap){
   const v=s.cars.find(x=>x.id===c.noPass.id);
   if(v&&!v.pit&&!v.out&&v.v>9&&Racing.delta(c.d,v.d,s.t.length)>1&&s.time-(c.flagPen??-6)>5){issue(s,c,'추월 금지 위반',10,2,'통제 구간에서 '+v.code+' 앞에 복귀',v);c.flagPen=s.time}
  }
  return Neutral.limit(s,c,front,gap,cap,dt,here);
 }
 function limits(s,c,dt){
  if(c.off>1.02&&!c.hot){
   Notebook.event(s,'트랙 이탈',c);c.hot=1.1;c.invalid=true;c.warnings++;c.limitCount++;
   c.exitRank=c.rank;c.exitV=c.v;
   const tail={AUT:225,GBR:215,QAT:330,LVG:370,UAE:325}[s.t.code];
   if(tail&&Grid.wrap(c.d,s.t.length)>s.t.length-tail)c.invalidateNext=true;
   const n=c.limitCount;
   if(s.race&&n>=4){issue(s,c,'트랙 리미트',n===4?5:10,0,'흰 선 이탈 누적 '+n+'회');if(n===5)c.limitCount=0}
   else if(c.player)Racing.tell(s,s.race?'트랙 리미트 · '+(n===3?'흑백기':'경고 '+n+'/3'):'랩 무효 · 트랙 리미트','warn',2);
  }
  if(!c.off&&c.hot>0){
   if(c.exitRank&&s.race){
    const near=s.cars.some(a=>a!==c&&!a.pit&&!a.out&&Math.abs(Racing.delta(c.d,a.d,s.t.length))<6&&Math.abs(c.x-a.x)<2.2);
    if(near&&Math.abs(c.lateral)>5.5)issue(s,c,'위험한 트랙 복귀',10,2,'인접 차 6m 이내 · 횡속도 '+Math.abs(c.lateral).toFixed(1)+' m/s');
    else if(c.rank<c.exitRank&&c.v>=c.exitV*.91)issue(s,c,'코스 이탈 후 이득',5,0,'복귀 시 '+(c.exitRank-c.rank)+'계단 상승 · 속도 유지');
    c.exitRank=0;
   }
   c.hot=Math.max(0,c.hot-dt);
  }
 }
 function lap(s,c){
  if(c.rack){
   const set=c.tyreLog.at(-1);
   if(c.pit&&c.stint===c.lap&&c.tyreLog.length>1){
    const prev=c.tyreLog.at(-2);prev.distance++;c.rack[prev.compound][prev.index]++;
   }else{set.distance++;c.rack[set.compound][set.index]++}
  }
  const sample=Math.max(0,c.lapFuel-c.fuel);c.lapFuel=c.fuel;
  c.fuelHistory.push(sample);c.fuelAvg=(c.startFuel-c.fuel)/c.completed;
  if(!c.neutralised)c.greenLaps++;
  c.neutralised=s.flag==='sc'||s.flag==='vsc';
  for(const p of c.service)if(!c.pit&&!c.neutralised&&++p.lines>2)issue(s,c,'페널티 미이행','DSQ');
 }
 function fuel(s,c){
  const L=s.t.length,rem=Math.max(0,(s.lastLap||s.laps)-c.d/L),arr=c.fuelHistory;
  const trend=arr.slice(-3).reduce((a,b)=>a+b,0)/Math.max(1,Math.min(3,arr.length));
  const clean=c.greenDist>450?c.greenFuel*L/c.greenDist:L*.000355;
  const per=Math.max(.01,arr.length?.63*clean+.22*trend+.15*c.fuelAvg:clean);
  const slow=['sc','vsc'].includes(s.flag)?Math.min(rem,s.flagTime*(s.flag==='sc'?34:42)/L):0;
  const needed=per*(rem-slow)+slow*(c.neutralDist>240?c.neutralFuel*L/c.neutralDist:per*.57);
  return {last:arr.at(-1),per,needed,finish:c.fuel-needed,margin:c.fuel-needed-.75,range:Math.max(0,(c.fuel-.75)/per)};
 }
 function inspect(s){
  if(!s.race||s.inspected)return;
  s.inspected=true;
  const laps=Math.max(0,...s.cars.map(a=>a.completed)),min=Math.floor(.9*laps);
  for(const c of s.cars){
   c.checks=[];
   if(c.finish){
    if(!Racing.legal(s,c)){
     if(s.noResume){c.penalty+=30;c.finish+=30;c.missingCompound=true}else{c.dsq=1;c.checks.push('드라이 2종 미사용')}
    }
    if(c.plank<9)c.checks.push('플랭크 '+c.plank.toFixed(2)+' mm');
    if(c.fuel<.75)c.checks.push('1 L 연료 샘플 부족');
    if((c.dryMass??Grid.spec.dryMass)<798)c.checks.push('최소 중량 미달');
    if(c.checks.length){c.dsq=c.dsq||4;c.out=1}
    for(const p of c.service){const time=p.kind==='DT'?20:30;c.finish+=time;c.penalty+=time}
   }
   if(c.dsq===2)c.checks.push('카타르 스틴트 한도 초과');
   c.classified=!c.dsq&&c.completed>=min&&c.completed>0;
  }
  s.sorted.sort((a,b)=>!!a.dsq-!!b.dsq||b.completed-a.completed||((a.finish||a.lapStart)-(b.finish||b.lapStart))||b.d-a.d);
  s.sorted.forEach((a,i)=>a.rank=i+1);
 }
 function scale(s){
  const lead=s.sorted[0],p=lead.completed/s.laps,sp=s.opts.mode==='sprint';
  if(p<1&&(lead.greenLaps<2||sp&&p<.5))return [];
  return sp?[8,7,6,5,4,3,2,1]:p<.25?[6,4,3,2,1]:p<.5?[13,10,8,6,5,4,3,2,1]:p<.75?[19,14,12,10,8,6,4,3,2,1]:Grid.points;
 }
 return {init,labels,issue,incident,director,contact,observe,limits,lap,fuel,inspect,scale};
})();


globalThis.PitLane=(()=>{
 const {clamp}=Grid;
 // 14 m pitch, one pair of drivers per physical bay. The ordering and offsets
 // are a simulation layout shared with the apron mesh, not surveyed coordinates.
 const stalls=[4,1,0,2,9,6,7,8,3,5];
 const stall=(t,team)=>-143+14*stalls[team]+(t.code==='GBR'?9:0);
 const blend=(a,b,x)=>{const u=clamp((x-a)/(b-a),0,1);return u*u*(3-2*u)};
 const idle=Object.freeze({progress:0,lift:0,detach:0,removed:false,newTyre:false,jack:0,gun:0});
 // Deterministic pose, driven by the same saved clock which commits repairs.
 // The service clock excludes any preceding penalty and post-service traffic.
 function animation(c){
  if(!c||c.out||c.pit!==2||!c.job||c.job.sg||c.job.hold||c.pitClock>c.job.time)return idle;
  const t=Math.max(0,c.job.time-c.pitClock),duration=c.job.time;
  const cycle=Math.max(1.4,Math.min(2.4,duration));
  // Longer work holds the car aloft without stretching a wheel exchange to 8 s.
  const q=Math.min(.80,t/cycle)+.20*(1-blend(0,.20*cycle,c.pitClock));
  const pulse=(a,b,d,e)=>blend(a,b,q)-blend(d,e,q);
  const removed=q>=.345&&q<.535,newTyre=q>=.535;
  const detach=.48*pulse(.205,.345,.535,.665);
  const retry=c.job.error&&c.pitClock<3.45&&c.pitClock>.55;
  const gun=pulse(.013,.083,.155,.224)+pulse(.622,.704,.76,.848);
  return {progress:q,lift:.105*pulse(.071,.161,.813,.906),jack:pulse(0,.075,.899,1),
   detach,removed,newTyre,gun:retry?1:gun};
 }
 // DT traffic stays in the fast lane. A second driver cannot turn across the
 // first driver's crew and approaching traffic cannot run through a queue.
 function approachBox(s,c,dt,max,here){
  const d=c.d,remaining=c.boxD-d,lane=here.half+2.30,service=here.half+6.65;
  const inbound=c.pit===1&&!c.boxPass,outbound=c.pit===3&&!c.boxPass;
  let target=lane,limit=max;
  if(inbound){
   const leader=s.cars.find(a=>a!==c&&!a.out&&a.team===c.team&&a.pit&&!a.boxPass&&
    (a.pit===2||a.pit===1&&(Racing.delta(a.d,d,s.t.length)>0||a.d===d&&a.start<c.start)||
     a.pit===3&&Racing.delta(a.d,c.boxD,s.t.length)<6.5));
   c.boxQueue=!!leader;
   const stop=Math.max(0,remaining-(leader?12:0));
   if(leader&&stop<.05){c.stack=(c.stack||0)+dt;c.jobText='더블스택 대기'}
   limit=Math.min(limit,Math.sqrt(2*14*stop),stop/dt);
   if(!leader)target=lane+(service-lane)*blend(10.5,1,remaining);
  }else if(c.pit===2)target=c.x;
  else if(outbound)target=lane+(service-lane)*(1-blend(1,10.5,-remaining));
  if(d<c.boxEntryD+15)target=c.boxEntry+(lane-c.boxEntry)*blend(c.boxEntryD,c.boxEntryD+15,d);
  const exit=d-c.pitEnd+150;
  if(exit>85)target=lane+(s.t.code==='UAE'?.35:-3.75)*blend(85,s.t.code==='UAE'?128:150,exit);
  if(c.pit!==2&&exit<150){
   for(const b of s.cars){
    if(b===c||!b.pit||b.out||b.pit===2)continue;
    const gap=Racing.delta(b.d,d,s.t.length);
    if(gap>0&&gap<26&&(d<c.boxEntryD+18||Math.abs(c.x-b.x)<2.65))
     limit=Math.min(limit,Math.max(0,b.v+(gap-8.3)*1.4),Math.max(0,(gap-6.9)/dt));
   }
   c.x=target;
  }
  return limit;
 }
 const plan=(s,c)=>{
  const h=c.health;
  const inspect=.86+(c.crew?.quality||0)*.045;
  const wing=c.wingJob===1||c.wingJob!==-1&&Math.min(h.wingL,h.wingR,h.wingC,h.nose)<inspect;
  const extra=c.flapDelta?1.2:0;
  return {wing,time:(c.crew?.pit||0)+Math.max(2.45,wing?7.4:2.45+extra)+(h.body<.78?1.5:0),retire:Math.min(h.crushF,h.crushR,h.cooling,h.gearbox,h.rear)<.13||c.wheels.some(w=>w.arm<.19)};
 };
 // Preview and release read the same set. Rendering never writes tyre history.
 function nextSet(s,c,compound){
  const bank=c.rack?.[compound],age=bank?.length?Math.min(...bank):0;
  const rate=age>0?Grid.tires[compound][4]*(s.laps>=s.t.laps*.2?1.31/s.laps:.045):0;
  return {index:bank?.indexOf(age)??0,age,tread:clamp(1-age*rate,.12,1)};
 }
 function mount(s,c){
  const {index:i,age,tread}=nextSet(s,c,c.tire);
  c.setIndex=i;
  c.tyreLog.push({compound:c.tire,index:i,distance:0,age});
  if(age>0){
   c.tread=tread;TirePhysics.mount(c)
  }
 }
 function tick(s,c,dt,here){
  const max=s.t.pitLimit/3.6,boxes=s.control.boxes,slot=c.team;
  const msg=(line)=>{if(c.player)Racing.tell(s,line,'pit',3)};
  const p=c.powertrain;
  p.power=p.torque=p.mguk=p.regen=0;p.flow=Math.min(.0009+.00009*c.v,c.fuel/dt);c.fuel-=p.flow*dt;
  p.gear=1;p.rpm=c.v?5600:4100;
  c.body.ax=c.body.ay=c.body.yaw=0;
  for(const w of c.wheels){w.spin=(w.spin+c.v*dt/.357)%6.283185;w.disc+=(s.ambient-w.disc)*dt*.034;w.slip=w.angle=0}
  // Legacy checkpoints which are already in the lane keep their stop position.
  const modern=Number.isFinite(c.boxD);
  const cap=modern?approachBox(s,c,dt,max,here):max;
  if(!modern)c.x+=clamp(here.half+2.65-c.x,-dt*10,dt*10);
  c.lateral=0;
  if(c.pit===1){
   c.v=Math.min(cap,c.v+dt*8);
   if(c.service[0]?.kind==='DT'){c.service.shift();c.pit=3;c.pitTire=-1;msg('드라이브 스루 이행');return}
   if(c.d>=(modern?c.boxD-.0001:c.pitEnd-183)){
    c.v=0;
    if(boxes[slot]&&boxes[slot]!==c.id){c.stack=(c.stack||0)+dt;c.jobText='더블스택 대기';return}
    boxes[slot]=c.id;c.pit=2;c.job=plan(s,c);
    c.job.previousTyre=c.tire;
    c.job.sg=c.service[0]?.kind==='SG';
    c.job.hold=c.job.sg?10:Math.min(10,c.penalty);
    c.job.error=!c.job.sg&&s.rand()<(c.crew?.error??.024);
    c.job.time+=s.rand()*.56-.26+(c.job.error?3.45:0);
    c.pitClock=c.job.hold+(c.job.sg?0:c.job.time);
    c.jobText=c.job.hold?'페널티 이행':c.job.wing?'노즈 / 윙 교체':'타이어 교체';
   }
  }else if(c.pit===2){
   c.v=0;const job=c.job;c.pitClock=Math.max(0,c.pitClock-dt);
   if(!job.sg&&c.pitClock<=job.time){
    if(job.hold){c.penalty-=job.hold;c.served+=job.hold;job.hold=0}
    c.jobText=job.error&&c.pitClock<3.45?'휠 너트 재체결':job.wing?'프론트윙 교체':'타이어 교체';
   }
   if(c.pitClock<=0){
    if(!job.sg&&job.retire){c.out=1;delete boxes[slot];msg('차고 복귀 · 안전상 리타이어');return}
    // Several teams may finish service in the same tick. Reserve an exit
    // slot even before a departing car has accelerated above 2 m/s.
    const unsafe=s.cars.find(a=>{
     if(a===c||a.out||!a.pit||a.pit===2||a.boxQueue&&a.team===c.team)return false;
     const gap=Racing.delta(a.d,c.d,s.t.length);
     return modern&&gap>-7&&gap<12&&a.x<s.t.at(a.d).half+4.96||
      (a.v>2&&gap<4&&gap>(modern?-Math.max(15,a.v*1.42):-13))||
      (modern||s.t.code==='UAE')&&a.pit===3&&gap>=-1.5&&gap<10.5;
    });
    if(unsafe&&!c.forceRelease){c.jobText='출차 대기';c.releaseWait=(c.releaseWait||0)+dt;return}
    if(unsafe)Officials.issue(s,c,'위험한 피트 출차',5);
    delete boxes[slot];c.pit=3;
    if(job.sg){c.service.shift();msg('10초 스톱 앤 고 완료')}
    else{
     c.tire=c.pitTire<0?c.tire:c.pitTire;
     c.stops++;DamageSystem.repair(c,job.wing,true);if(c.rack)mount(s,c);c.used|=1<<c.tire;c.stint=c.lap;c.tyreD=c.d;
     c.cfg.fw=clamp(c.cfg.fw+(c.flapDelta||0),10,34);
     c.flapDelta=0;c.wingJob=0;c.wingsUsed=(c.wingsUsed||0)+Number(job.wing);
     msg(job.wing?'프론트윙과 타이어 교체 완료':'타이어 교체 완료');
    }
    c.pitTire=-1;c.jobText='피트 출구';
   }
  }else{
   const yas=s.t.code==='UAE',d=c.d-c.pitEnd+150;
   // Keep the legacy service reference at +150 m. The exit is timed on
   // the loop's distance axis and traversed at the pit road's actual speed.
   if(yas&&d>=150&&d<YasExit.merge){
    const a=YasExit.sample(s.t,d);
    c.x=a.xPit;
    const cap=['sc','vsc','red'].includes(s.flag)?28:47;
    let target=d<375?Math.min(max,18.7+Math.max(0,Math.abs(d-330)-32)*.12):Math.min(cap,here.limit*.84);
    for(const b of s.cars){
     if(b===c||b.out||b.finish)continue;
     const gap=Racing.delta(b.d,c.d,s.t.length);
     if(b.pit&&gap>0&&gap<17)target=Math.min(target,Math.max(0,b.v+(gap-9)*1.8));
     if(!b.pit&&d>399&&d<485&&b.x<-2&&gap>-68&&gap<15&&b.v>c.v&&gap+(b.v-c.v)*(493-d)/Math.max(c.v,16)>-9)
      target=Math.min(target,Math.max(8,b.v*.45));
    }
    c.v+=clamp(target-c.v,-dt*13,dt*9.7);
    p.gear=c.v>42?3:c.v>29?2:1;p.rpm=clamp(4240+c.v*234/(1+.37*(p.gear-1)),3800,12500);
    c.jobText=d<376?'지하 피트 출구':'합류 중';
    return a.metric;
   }
   if(!yas||d<150)c.v=clamp(c.v+dt*12,0,cap);
   if(c.d>=c.pitEnd){c.pit=0;c.x=(yas?-1:1)*(here.half-1.45);c.lateral=yas?1:-2;c.cool=1;c.jobText='';if(c.player&&s.forecast){
     const p=s.forecast;const real=s.time-p.time-(c.d-p.entry)*p.road/s.t.length;
     s.pitReport={...p,actual:c.rank,real,error:real-p.loss,reason:p.flag!==s.flag?'중립화 변경':c.job?.error?'체결 지연':(c.stack||0)>p.stack?'더블스택':c.releaseWait?'출차 대기':'페이스·교통 편차'};
    }delete c.boxD;delete c.boxEntry;delete c.boxEntryD;delete c.boxPass;delete c.boxQueue;
    msg('출구 통과 · 조작 복귀')}
  }
 }
 return {tick,plan,mount,stall,animation,nextSet};
})();



