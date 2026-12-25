// APEX SHIFT • 2023 race control
"use strict";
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
  const pace=1+stat*.0019+(me?0:[-.046,-.013,0,.013][ai]+(rand()-.5)*.009);
  const wet=weatherAt(opts.sky,0)>.5;
  const tire=me?opts.tire:wet?opts.sky==='wet'?4:3:(!race?rand()<.72?1:0:rand()<.16?0:rand()<.74?1:2);
  const setup=me?opts.setup||0:0;
  const fuel=flying?4:Math.min(110,2+1.82*opts.laps*t.length/5412);
  return {...driver,player:me,pace,start:i+1,rank:i+1,d,v:flying?Math.min(82,t.at(0).limit):0,
    x:flying?0:i%2?2.65:-2.65,lateral:0,steer:0,tire,tread:1,ers:flying?100:93,boost:false,drs:false,canDRS:false,
    used:1<<tire,stint:0,invalid:false,completed:0,dsq:0,dispensed:0,harvested:0,eligible:0,cut:0,
    fuel,startFuel:fuel,setup,wake:0,load:0,drag:0,air:t.air,boxAt:-1,
    brake:0,throttle:0,damage:0,penalty:0,off:0,warnings:0,hot:0,canBox:true,
    lap:1,lapStart:0,splits:[],last:0,best:0,sector:0,sectorT:0,sectorTimes:[],pit:0,pitClock:0,pitTire:-1,stops:0,
    finish:0,out:0,cool:0,flash:0,clock:0,awake:me?0:.09+rand()*.24,
    engine:1+level[0]*.005,grip:1+level[1]*.004,durability:level[2],hybrid:level[3],noise:rand()*6,side:i%2?1:-1};
 }
 function create(opts){
  const t=course(opts.track),race=field(opts.mode),rand=seeded(opts.seed??21);
  const roster=race?opts.grid:opts.grid.filter(d=>d.id==='me');
  const cars=roster.map((d,i)=>newCar(d,i,opts,rand,t)),me=cars.find(c=>c.player);
  const s={t,opts,race,rand,cars,me,time:0,lights:race?4.6+rand()*1.4:1.45,wet:weatherAt(opts.sky,0),events:[],sorted:cars.slice(),winner:null,
   flag:'green',flagTime:0,lastIncident:-10,laps:race?opts.laps:1,done:false,fastest:null,collisions:0,notify:null,pitTarget:opts.nextTire??2,
   detectors:t.drs.map(()=>-1000),requireTwo:opts.mode==='race'&&opts.laps>=5,
   maxStint:stintLimit(t,opts.mode,opts.laps),timeLimit:opts.mode==='sprint'?3600:7200,lastLap:0};
  if(s.requireTwo&&opts.autoPit!==false)me.plan=opts.boxLap||Math.floor(s.laps*.44);
  return s;
 }
 function tell(s,text,kind='info',dur=3){
  if(s.silent)return;
  s.notify={text,kind,until:s.time+dur};s.events.unshift({text,time:s.time});if(s.events.length>12)s.events.pop();
 }
 function pitOrder(s,tire){
  const c=s.me;
  if(!s.race||c.pit||c.finish||c.out||c.lap>=s.laps)return;
  if(c.pitTire>=0){c.pitTire=-1;c.boxAt=c.lap;c.plan=0;tell(s,'피트 요청 취소 · 현재 타이어 유지');return}
  c.pitTire=tire;c.plan=0;tell(s,`BOX · 이번 랩 종료 시 ${tires[tire][1]} 장착`,'pit');
 }
 function checkPit(s,c,progress){
  if(!s.race||c.finish||c.out||c.pit||c.d<0)return;
  const L=s.t.length,loc=c.d-(c.lap-1)*L,remain=s.laps-c.lap;
  if(!remain||s.winner||s.lastLap&&c.lap>=s.lastLap)return;
  const managed=!c.player||s.opts.autoPit;
  if(loc>L*.49&&c.plan&&c.lap>=c.plan&&c.pitTire<0){
   c.pitTire=s.pitTarget;c.plan=0;
   tell(s,'피트 예정 · '+tires[s.pitTarget][1]+' 장착 / P로 취소','pit',4);
  }
  if(loc>L*.49&&managed&&c.pitTire<0&&c.boxAt!==c.lap){
   let rain=s.wet>.42,change=rain!==(c.tire>=3)&&remain>=2;
   const required=c.lap-c.stint>=s.maxStint||(!legal(s,c)&&remain===1);
   const need=c.tread<.16&&remain>1;
   const strategy=!c.player&&s.requireTwo&&!c.stops&&c.tire<3&&c.lap>=Math.round(s.laps*([.31,.445,.59][c.tire]+.028*Math.sin(c.noise)));
   if(change||required||need||strategy){
    c.pitTire=rain?s.wet>.9?4:3:remain<.27*s.laps&&c.tire!==0?0:c.tire===2?1:2;
    if(c.player){c.plan=0;s.pitTarget=c.pitTire;tell(s,'전략 변경 · '+tires[c.pitTire][1]+' 교체 예정 / P 취소','pit',3.2)}
   }
  }
  if(c.player&&loc>L-600&&loc<L-210&&c.pitTire<0&&c.boxWarn!==c.lap&&(c.lap-c.stint>=s.maxStint||(!legal(s,c)&&remain===1))){
   c.boxWarn=c.lap;tell(s,'실격 주의 · P로 이번 랩에 타이어를 교체해','warn',5);
  }
  if(c.pitTire>=0&&loc>=L-196&&loc<L-20){
   c.pit=1;c.pitEnd=c.lap*L+150;c.eligible=0;c.drs=false;c.boost=false;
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
 function aero(c,speed,slip,drs){
  const q=.5*1.225*c.air*speed*speed;
  const ground=3.45*(1-spec.floorRaise*.0024-spec.throatRaise*.0017);
  const wing=1.94+c.setup*.43-(drs?.66:0);
  c.wake=slip;
  c.load=q*(ground+wing)*(1-slip*.24)*c.grip;
  c.drag=q*(1.094+c.setup*.094-(drs?.214:0))*(1-slip*.28);
 }
 function drive(s,c,dt,input){
  const {t,opts}=s,L=t.length,me=c.player,auto=!me||input.auto||c.finish||c.pit,loc=wrap(c.d,L);
  if(c.out||c.finish)return;
  if(s.time<c.awake)return;
  c.cool=Math.max(0,c.cool-dt);c.flash=Math.max(0,c.flash-dt);
  const here=t.at(c.d),onPit=c.pit>0;
  let line=here.line,gap=1e4,front=null;
  if(s.race&&!onPit){
   for(let k=0;k<s.cars.length;k++){
    const b=s.cars[k];if(b===c||b.pit||b.out||b.finish)continue;
    const dist=delta(b.d,c.d,L);
    if(dist>0&&dist<gap){front=b;gap=dist}
   }
  }
  const slip=front&&gap<80?clamp(1-gap/80,0,1)*clamp(1-Math.abs(c.x-front.x)/5,0,1):0;
  const compound=tires[c.tire],rubber=compound[3];
  const rainCost=c.tire===4?.165*(1-s.wet):c.tire===3?.09*(1-s.wet)+.35*Math.max(0,s.wet-.82):.3*s.wet;
  const straight=Math.abs(here.bend)<.0028&&Math.abs(t.at(c.d+42).bend)<.0055;
  const bit=1<<here.zone;
  if(!s.race&&here.zone<0)c.cut=0;
  c.canDRS=here.zone>=0&&!(c.cut&bit)&&!onPit&&s.wet<.23&&s.flag==='green'&&(!s.race||c.lap>=(opts.mode==='sprint'?2:3)&&!!(bit&c.eligible));
  c.drs=c.canDRS&&c.brake<=.01;
  aero(c,c.v,slip,c.drs);
  const mass=spec.dryMass+c.fuel;
  const aeroGrip=1+clamp((c.load/(mass*9.81)-.0004*c.v*c.v)*.115,-.16,.1);
  const grip=(rubber-rainCost-(1-c.tread)**2*.048-Math.max(0,.16-c.tread)*.6-c.damage*.0016)*c.grip*aeroGrip*(1-c.fuel*.00032);
  let maxV=(92.5-2.8*c.setup+5.1*c.drs+slip*3.5+10*(1-c.air))*c.pace*c.engine*(1-c.damage*.0014);
  const target=Math.min(102,here.limit*c.pace*grip),corner=here.cap*c.pace*grip;
  c.target=target;c.line=line;
  let gas=0,brake=0,steer=0,boost=false;
  let outOfWay=false;
  if(onPit){
   c.x=approach(c.x,t.width+2.1,dt*10);c.lateral=0;
   if(c.pit===1){
    c.v=Math.min(t.pitLimit/3.6,c.v+dt*8);
    if(c.d>=c.lap*L-33){c.pit=2;c.v=0;c.pitClock=2.12+s.rand()*.72+c.damage*.036}
   }else if(c.pit===2){
    c.v=0;c.pitClock-=dt;
    if(c.pitClock<=0){
     c.pit=3;c.tire=c.pitTire;c.pitTire=-1;c.tread=1;c.stops++;c.damage=0;c.used|=1<<c.tire;c.stint=c.lap;
     if(me)tell(s,'교체 완료 · 피트 출구로 이동','pit');
    }
   }else{
    c.v=approach(c.v,t.pitLimit/3.6,dt*12);
    if(c.d>=c.pitEnd){c.pit=0;c.x=t.width-1.45;c.lateral=-2;c.cool=1;if(me)tell(s,'출구 통과 · 조작 복귀','good')}
   }
  }else{
   if(auto){
    let aim=Math.min(maxV,target)*(me?(.992+((input.pace??1)-1)*.012):.991+Math.sin(s.time*.6+c.noise)*.006);
    if(s.flag==='vsc')aim=Math.min(aim,42);
    if(c.pitTire>=0&&loc>L-282&&c.d>0)aim=Math.min(aim,52);
    if(c.d<t.offset+45&&s.race)line=c.start%2?-2.45:2.45;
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
    if(s.race)for(let b of s.cars){
     if(b===c||b.pit||b.out||b.finish)continue;
     if(Math.abs(delta(b.d,c.d,L))<5.9&&Math.abs(c.x-b.x)<3.2){
      const side=c.x>b.x?1:-1;
      line=clamp(b.x+side*2.75,-t.width+.95,t.width-.95);
      outOfWay=true;
     }
    }
    gas=clamp((aim-c.v)*.75+.4,0,1);brake=clamp((c.v-aim)*.57,0,1);
    boost=straight&&gas>.5&&c.v>28&&c.ers>12&&((me&&input.boost)||!me||input.pace===2||gap<34||input.pace===1);
    c.lateral=approach(c.lateral,clamp((line-c.x)*(outOfWay?4.4:2.7),-7.4,7.4),dt*26);
    steer=clamp(c.lateral/8,-1,1);
   }else{
    steer=(input.right?1:0)-(input.left?1:0);
    gas=input.gas||input.cruise?1:0;brake=input.brake?1:0;
    boost=input.boost&&c.ers>0&&gas>0;
    const assist=opts.assist??1;
    if(assist&&gas&&c.v>target*(assist===2?.995:1.033)){
     brake=Math.max(brake,clamp((c.v-target*(assist===2?.981:1.017))*.45,0,1));
    }
    const angle=clamp(here.bend*45,-1,1),excess=Math.max(0,c.v/Math.max(12,corner)-.92);
    const slide=-angle*(excess*15+Math.min(1,c.v/55)*(assist===2?1.16:assist?3.1:4.2));
    const centering=steer?0:clamp((line-c.x)*(assist===2?1.5:assist?.33:.1),-5,5);
    let lateral=steer*(8.3+Math.min(c.v,78)*.051)+slide+centering;
    c.lateral=approach(c.lateral,clamp(lateral,-21,21),dt*(s.wet>.45?25:37));
    if(s.flag==='vsc'&&c.v>42)brake=1;
    if(c.v>corner*1.13&&Math.abs(here.bend)>.016)c.v-=dt*(c.v-corner)*.62;
   }
   c.x+=c.lateral*dt*clamp(c.v/17,0,1);
   c.off=Math.max(0,Math.abs(c.x)-t.width);
   if(c.off>.35){
    c.v=Math.max(0,c.v-dt*(9+c.v*.22));c.tread-=dt*.012;
    if(me&&c.off>1.15&&c.hot===0){
     c.hot=2;c.warnings++;c.invalid=true;
     const n=c.warnings%5;
     if(s.race&&(n===4||!n)){
      const cost=n?5:10;c.penalty+=cost;tell(s,'트랙 이탈 · '+cost+'초 가산','warn');
     }else tell(s,s.race?'트랙 이탈 · '+(n===3?'흑백기, 다음 위반 시 페널티':'경고 '+n+'/3'):'트랙 이탈 · 랩 무효','warn',2);
    }
   }
   if(!c.off)c.hot=Math.max(0,c.hot-dt);
   const wall=t.width+(t.scene==='city'?1.3:4.2);
   if(Math.abs(c.x)>wall){
    c.x=Math.sign(c.x)*(wall-.25);c.lateral=-Math.sign(c.x)*4;
    if(c.cool<=0){c.damage=clamp(c.damage+(3+c.v*.115)*(1-.08*c.durability),0,100);c.v*=.78;c.cool=1;c.flash=.3;if(me)tell(s,'방벽 접촉 · 피트에서 수리 가능','warn')}
   }
   if(c.damage>=100){c.out=1;if(me)tell(s,'차량 손상 한계 · 리타이어','warn');return}
   if(brake>.01)gas=0;
   if(brake>.01&&c.drs){c.drs=false;c.cut|=bit;aero(c,c.v,slip,false)}
   const regen=Math.max(0,Math.min(spec.harvest-c.harvested,(100-c.ers)*.04,dt*.120*brake*(.82+c.hybrid*.032)));
   const deploy=boost&&gas>.4&&s.flag==='green'?Math.min(spec.deploy-c.dispensed,c.ers*.04,dt*spec.kw/1000):0;
   c.harvested+=regen;c.dispensed+=deploy;c.boost=deploy>0;
   c.ers=clamp(c.ers+(regen-deploy)*25,0,100);
   if(c.boost)maxV+=2.4;
   const traction=(15.3-.067*c.v)*c.engine*c.pace*spec.dryMass/mass;
   const add=deploy*1e6/(dt*mass*Math.max(35,c.v));
   let dv=(traction+add)*gas-.47-c.drag/mass-brake*(23.6+Math.min(16,c.load/mass*.81)-5*s.wet)-here.slope*9.81;
   if(c.v>maxV)dv=Math.min(dv,-(c.v-maxV)*2.4);
   c.v=clamp(c.v+dv*dt,0,106);
   const wear=compound[4]*(1-.043*c.durability)*(c.tire>=3&&s.wet<.3?2.6:1);
   const baseWear=!s.race?.022:opts.mode==='sprint'?.017:(isLong(t,s.laps)?1.68/s.laps:.183);
   c.tread=clamp(c.tread-dt*c.v/L*wear*baseWear*(.83+Math.abs(steer)*.14+(c.boost?.04:0)+Math.min(.6,Math.abs(here.bend)*13)),0,1);
  }
  c.steer=mix(c.steer,steer,1-Math.exp(-dt*12));c.brake=brake;c.throttle=gas;
  const radiusBonus=clamp(c.x*here.bend*.44,-.038,.038);
  const old=c.d;
  c.d+=c.v*dt*(1+(onPit?0:radiusBonus));
  c.fuel=Math.max(0,c.startFuel-(c.startFuel-1.35)*Math.max(0,c.d)/(s.laps*L));
  detect(s,c,old,dt);
  const split=(c.lap-1)*L+t.sectors[c.sector];
  if(c.d>=split){
   const stamp=s.time-(c.d-split)/Math.max(.1,(c.d-old)/dt);
   c.sectorTimes.push(stamp-c.sectorT);c.sectorT=stamp;c.sector++;
   if(c.sector===3){
    c.completed=c.lap;
    c.last=stamp-c.lapStart;c.lapStart=stamp;c.splits.push(c.last);c.sector=0;
    if(!c.invalid){
     if(!c.best||c.best>c.last)c.best=c.last;
     if(!s.fastest||s.fastest.last>c.last)s.fastest={id:c.id,code:c.code,last:c.last};
    }
    c.badLap=c.invalid;c.invalid=false;c.dispensed=0;c.harvested=0;
    if(c.lap>=s.laps||s.winner||s.lastLap&&c.lap>=s.lastLap){
     if(!legal(s,c)){c.out=1;c.dsq=1}
     c.finish=stamp+c.penalty;
     if(!s.winner)s.winner=c;
    }else{
     c.lap++;
     if(c.lap-c.stint>s.maxStint){c.dsq=2;c.out=1;return}
     if(me)tell(s,(c.lap===s.laps||c.lap===s.lastLap?'파이널 랩':'LAP '+c.lap)+' · 직전 '+fmt(c.last),'good',2.4);
    }
   }
  }
 }
 function contact(s){
  const a=s.cars,L=s.t.length;
  for(let i=0;i<a.length;i++){
   let u=a[i];if(u.pit||u.finish||u.out)continue;
   for(let j=i+1;j<a.length;j++){
    let v=a[j];if(v.pit||v.finish||v.out||Math.abs(u.x-v.x)>2.08)continue;
    let g=delta(u.d,v.d,L);if(Math.abs(g)>4.86)continue;
    let lead=g>=0?u:v,back=lead===u?v:u;
    const side=u.x>v.x?1:-1,hit=Math.abs(u.v-v.v);
    if(Math.abs(g)>3.2&&Math.abs(u.x-v.x)<1.55){
     back.d-=4.89-Math.abs(g);back.v=Math.min(back.v,Math.max(1,lead.v-.8));
    }else{
     let push=(2.1-Math.abs(u.x-v.x))*.5;
     u.x+=side*push;v.x-=side*push;
     if(u.lateral*side<0)u.lateral*=.3;
     if(v.lateral*side>0)v.lateral*=.3;
    }
    if((u.player||v.player)&&!u.cool&&!v.cool&&hit>3.5){
     s.collisions++;for(let c of [u,v]){c.damage=clamp(c.damage+(.85+hit*.24)*(1-.08*c.durability),0,100);c.cool=1.25;c.flash=.24}
     s.me.v*=.96;tell(s,'차량 접촉 · 옆 공간을 확보해','warn',1.65);
     if(hit>27&&s.time>s.lastIncident+15){s.flag='vsc';s.flagTime=5;s.lastIncident=s.time;tell(s,'VSC · 5초간 자동 감속','warn',4)}
    }
   }
  }
 }
 function step(s,dt,input={}){
  if(s.done)return;
  if(s.lights>0){s.lights=Math.max(0,s.lights-dt);return}
  s.time+=dt;
  if(s.flagTime>0&&(s.flagTime-=dt)<=0){s.flag='green';tell(s,'GREEN · 레이스 재개','good')}
  if(!s.lastLap&&s.race&&s.time>=s.timeLimit){
   s.lastLap=Math.min(s.laps,s.sorted[0].lap+1);tell(s,'제한 시간 경과 · 선두의 다음 랩까지','warn',6);
  }
  let progress=clamp(s.sorted[0].d/(s.laps*s.t.length),0,1),wet=weatherAt(s.opts.sky,progress);
  if(s.wet<.35&&wet>=.35)tell(s,'비가 강해지고 있어 · 인터미디엇을 준비해','pit',4);
  if(s.wet>.6&&wet<=.6)tell(s,'노면이 마르고 있어 · 슬릭 타이어를 준비해','pit',4);
  s.wet=wet;
  for(let c of s.cars){checkPit(s,c,progress);drive(s,c,dt,input)}
  if(s.race)contact(s);
  s.sorted.sort(order);s.sorted.forEach((c,i)=>c.rank=i+1);
  s.done=s.closing?s.cars.every(c=>c.finish||c.out):!!(s.me.finish||s.me.out);
 }
 function settle(s){
  if(s.settled)return s.sorted;
  s.silent=true;
  if(s.done&&s.race&&s.cars.some(c=>!c.finish&&!c.out)){
   s.closing=true;s.done=false;
   while(!s.done)block(s,180);
  }
  s.sorted.sort(order);s.sorted.forEach((c,i)=>c.rank=i+1);
  s.done=true;s.settled=true;return s.sorted;
 }
 // Use the same physics and strategy as live racing. Yield between chunks in the browser.
 function block(s,seconds=90,style=1){
  s.lights=0;s.silent=true;
  const input={auto:true,pace:style};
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
 function forward(s,progress,finished,error){
  const go=()=>{
   try{
    s.closing=true;s.done=s.cars.every(c=>c.out||c.finish);
    let before=performance.now();
    while(!s.done&&performance.now()-before<32)block(s,24);
    if(s.done){settle(s);finished(s);return}
    progress(s);setTimeout(go,0);
   }catch(e){error(e)}
  };
  setTimeout(go,12);
 }
 function capture(s){
  return {track:s.t.i,mode:s.opts.mode,laps:s.laps,seed:s.opts.seed,time:s.time,lights:s.lights,rand:s.rand.state(),
   cars:s.cars.map(c=>({...c,splits:c.splits.slice(),sectorTimes:c.sectorTimes.slice()})),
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
  s.cars.forEach((c,i)=>Object.assign(c,h.cars[i],{splits:h.cars[i].splits.slice(),sectorTimes:h.cars[i].sectorTimes.slice()}));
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

